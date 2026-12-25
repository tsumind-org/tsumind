# Cài ứng dụng TsuMIND bằng một lệnh (Windows 10/11, PowerShell 5.1+).
#
#   irm https://tsumind.com/win/<tên-gói> | iex          (nhiều gói: <gói>+<gói>)
#   irm https://tsumind.com/win/list | iex               (liệt kê gói)
#
# Địa chỉ ngắn trên gọi đúng tệp này với tên gói điền sẵn. Gọi thẳng:
#   & ([scriptblock]::Create((irm https://tsumind.com/install.ps1))) <tên-gói> [tên-gói ...]
#
# Nhiều gói: MỌI tên được kiểm trước (đúng dạng + có ở winget hoặc Scoop) rồi mới cài cái đầu
# tiên - một tên sai không để lại máy cài dở một nửa.
#
# Tệp KHÔNG có BOM: `irm` trên PowerShell 5.1 giữ BOM trong chuỗi và script vỡ ngay dòng đầu. Đã tải về máy thì chạy bằng:
#   & ([scriptblock]::Create((Get-Content -Raw -Encoding UTF8 install.ps1))) <tên-gói>
#
# Kiểm trước khi chạy: https://tsumind.com/install.ps1.sha256 (SHA-256 của chính tệp này).
#
# Script CHỈ chuyển sang trình quản lý gói (tsumind-standards PACKAGING.md mục 6):
#   1. winget (có sẵn trong Windows) nếu gói có mã winget - `winget` tự kiểm SHA-256 của bản cài;
#   2. nếu không: Scoop, CHỈ khi máy đã có Scoop và gói có trong catalog.json của bucket tsumind
#      (script KHÔNG tự cài Scoop - như vậy là chạy mã tải về khác);
#   3. còn lại: chỉ đường tải tay ở https://tsumind.com/apps (kiểm SHA-256).
#
# Hướng dẫn: https://tsumind.com/install
param(
  [Parameter(Position = 0, ValueFromRemainingArguments = $true)][string[]]$Package,
  [switch]$List
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

# Mã winget ĐÃ có trong microsoft/winget-pkgs (đối chiếu packaging/package.json của từng repo; chỉ thêm
# khi gói đã được Microsoft duyệt - mã "dự kiến" không được đưa vào đây).
$Winget = [ordered]@{
  # Tên gói theo tên sản phẩm (WEB-0004); MÃ winget giữ tên cũ tới khi kho winget đổi (B10).
  'tsucwico' = 'tsudev.cwico' # TMNC-EXCEPTION: mã winget đang có thật
  'tsuswico' = 'tsudev.SWICO' # TMNC-EXCEPTION: mã winget đang có thật
}
$ScoopCatalog = 'https://raw.githubusercontent.com/tsumind-org/scoop-bucket/main/catalog.json'
$ScoopBucket = 'https://tsumind.com/git/scoop-bucket'

function Say([string]$m) { Write-Host "tsumind: $m" }
# KHÔNG dùng `exit`: script chạy bằng `irm | iex` / `& ([scriptblock]...)` NGAY TRONG cửa sổ
# PowerShell của người dùng, và `exit` ở đó đóng luôn cửa sổ. Lỗi thì `throw` (dừng script, giữ
# cửa sổ), xong thì `return`.
function Fail([string]$m) { throw "tsumind: LỖI - $m" }

# PowerShell 5.1 + 'Stop' coi MỌI dòng git/scoop in ra stderr (kể cả cảnh báo) là lỗi và dừng script giữa chừng. Trong
# lời gọi Scoop chỉ xét mã thoát.
function Invoke-Scoop {
  $ErrorActionPreference = 'Continue'
  & scoop @args
}

function Add-ScoopBucket([string]$name) {
  Invoke-Scoop bucket add $name $ScoopBucket
  if ($LASTEXITCODE -ne 0) { Fail "không thêm được bucket $name ($ScoopBucket) - scoop trả mã $LASTEXITCODE" }
}

function Set-ScoopBucketUrl([string]$name) {
  $ErrorActionPreference = 'Continue'
  $root = if ($env:SCOOP) { $env:SCOOP } else { Join-Path $env:USERPROFILE 'scoop' }
  $dir = Join-Path (Join-Path $root 'buckets') $name
  # Không sửa được thì vẫn cài tiếp bằng bucket đang có.
  if (Test-Path (Join-Path $dir '.git')) { & git -C $dir remote set-url origin $ScoopBucket }
  else { Say "không tìm thấy thư mục bucket $name - giữ nguyên địa chỉ cũ" }
}

function Get-ScoopNames {
  try {
    $cat = Invoke-RestMethod -Uri $ScoopCatalog -UseBasicParsing
    if ($cat.schema -ne 1) { Fail "catalog Scoop schema $($cat.schema) - script chỉ hiểu schema 1" }
    return @($cat.packages | Where-Object { -not $_.replacedBy } | ForEach-Object { $_.name })
  } catch {
    Fail "không tải được catalog Scoop ($ScoopCatalog): $($_.Exception.Message)"
  }
}

function Invoke-TsumindInstall {
if ($List) {
  $names = @($Winget.Keys) + (Get-ScoopNames) | Sort-Object -Unique
  $names | ForEach-Object { Write-Host "  $_" }
  return
}
$Package = @($Package | Where-Object { $_ })
if ($Package.Count -eq 0) {
  Write-Host 'Cài ứng dụng TsuMIND:  irm https://tsumind.com/win/<tên-gói> | iex'
  Write-Host 'Liệt kê gói:           irm https://tsumind.com/win/list | iex'
  return
}
# Trần 20 gói: đủ cho cả danh bạ, chặn một dòng lệnh dán nhầm thành hàng trăm tham số.
if ($Package.Count -gt 20) { Fail 'tối đa 20 gói mỗi lần' }
foreach ($p in $Package) {
  if ($p -cnotmatch '^[a-z][a-z0-9-]+$') { Fail "tên gói không hợp lệ: $p" }
}

$hasWinget = [bool](Get-Command winget -ErrorAction SilentlyContinue)
$scoopNames = $null
$needScoop = @()
# Lên kế hoạch cho MỌI gói trước khi cài bất cứ thứ gì.
$plan = foreach ($p in $Package) {
  if ($Winget.Contains($p) -and $hasWinget) {
    [pscustomobject]@{ Name = $p; Via = 'winget' }
    continue
  }
  if ($Winget.Contains($p)) { Say "máy không có winget (App Installer) - thử Scoop cho $p" }
  if ($null -eq $scoopNames) { $scoopNames = Get-ScoopNames }
  if ($scoopNames -contains $p) {
    if (-not (Get-Command scoop -ErrorAction SilentlyContinue)) {
      # Thiếu Scoop không phải gõ sai: vẫn cài các gói winget, cuối cùng báo rõ gói nào còn thiếu.
      $needScoop += $p
      continue
    }
    [pscustomobject]@{ Name = $p; Via = 'scoop' }
    continue
  }
  Fail "gói '$p' chưa có ở winget hay Scoop - xem: irm https://tsumind.com/win/list | iex - hoặc tải bản cài tại https://tsumind.com/apps"
}

foreach ($item in @($plan)) {
  if ($item.Via -eq 'winget') {
    # 1. winget
    $id = $Winget[$item.Name]
    Say "cài bằng winget: $id"
    winget install --id $id -e --source winget --accept-package-agreements --accept-source-agreements
    if ($LASTEXITCODE -ne 0) { Fail "winget trả mã $LASTEXITCODE" }
  } else {
    # 2. Scoop. Tìm kho đã thêm THEO URL (PACKAGING.md 1.1, bộ quy ước 13.6.0): tên cục bộ chuẩn `tsumind` từ 03/12/2026
    # (phiếu 20261203-WEB2), máy cũ có thể đã thêm cùng kho dưới tên cũ hay tên khác - dùng tiếp tên đó, KHÔNG
    # thêm bản sao thứ hai. Kho thêm bằng tên tổ chức CŨ thì trỏ lại về địa chỉ TsuMIND, GIỮ tên cục bộ: tên cũ
    # không còn là nơi phát hành nên máy không nên tiếp tục lấy gói qua đó. Chỉ sửa địa chỉ, KHÔNG gỡ bucket: gỡ rồi
    # thêm lại mà mất mạng giữa chừng thì máy mất nguồn cập nhật.
    # Bản mới trả đối tượng có .Name/.Source, bản cũ trả chuỗi tên - StrictMode cấm đọc .Name trên chuỗi.
    $want = @('tsumind.com/git/scoop-bucket', 'github.com/tsumind-org/scoop-bucket')
    $old = 'github.com/tsudev-org/scoop-bucket' # TMNC-EXCEPTION: nhận ra kho cũ để thay
    $stale = $null
    $local = $null
    $names = @()
    foreach ($b in @(Invoke-Scoop bucket list)) {
      if ($b.PSObject.Properties['Name']) {
        $names += $b.Name
        if ($b.PSObject.Properties['Source']) {
          $src = ("$($b.Source)".Trim().ToLower() -replace '^https?://', '' -replace '\.git$', '').TrimEnd('/')
          if ($want -contains $src -and -not $local) { $local = $b.Name }
          if ($src -eq $old) { $stale = $b.Name }
        }
      } else {
        $names += "$b".Trim()
      }
    }
    if ($stale -and -not $local) {
      Say "đổi địa chỉ bucket $stale sang $ScoopBucket"
      Set-ScoopBucketUrl $stale
      $local = $stale
    }
    if (-not $local) {
      # Scoop cũ không trả URL: đoán theo tên chuẩn rồi tên cũ.
      if ($names -contains 'tsumind') { $local = 'tsumind' }
      elseif ($names -contains 'tsudev') { $local = 'tsudev' } # TMNC-EXCEPTION: tên bucket trên máy cũ
    }
    if (-not $local) {
      $local = 'tsumind'
      Say "thêm bucket tsumind ($ScoopBucket)"
      Add-ScoopBucket 'tsumind'
    }
    Invoke-Scoop install "$local/$($item.Name)"
    if ($LASTEXITCODE -ne 0) { Fail "scoop trả mã $LASTEXITCODE" }
  }
  Say "đã cài $($item.Name)"
}
if ($needScoop.Count -gt 0) {
  Fail "chưa cài $($needScoop -join ', '): cần Scoop mà máy chưa có. Cài Scoop theo https://scoop.sh rồi chạy lại, hoặc tải bản cài tại https://tsumind.com/apps"
}
}

Invoke-TsumindInstall
