/**
 * Tuyên bố liên tục khoá ký đã công bố ở `/.well-known/tsumind/key-continuity/` (DISTRIBUTION_TRUST 2.1, phiếu DP-0005).
 * Mỗi mục tới qua một phiếu `WEB` của repo sản phẩm. KHÔNG gõ vân tay theo trí nhớ: `test/keyContinuity.test.ts`
 * đối chiếu từng mục với chính tệp đã ký (vân tay, tên tệp chữ ký), và tệp chỉ được đặt khi `kiem-lien-tuc-khoa.py` thoát 0.
 */
export const KEY_CONTINUITY_PATH = '/.well-known/tsumind/key-continuity';

export type KeyContinuityEntry = {
  /** Trường `product` trong tệp - cũng là tên tệp `<product>.json`. */
  product: string;
  /** Tên hiển thị. */
  name: string;
  /** Mã khoá (`keys[].id`) ⇒ tệp chữ ký `<product>.json.<keyId>.sig`. */
  keyId: string;
  /** Vân tay ĐÚNG như trường `fingerprint` của khoá trong tệp. */
  fingerprint: string;
  /** Lệnh kiểm cho người dùng, chạy sau khi tải hai tệp. */
  verify: string;
};

export const KEY_CONTINUITY: readonly KeyContinuityEntry[] = [
  {
    // Phiếu WEB-0006 (linux-packages, 04/12/2026): ký trong GitHub Actions, Environment `packages`.
    product: 'linux-packages',
    name: 'Kho gói Linux (pkg.tsumind.com)',
    keyId: 'linux-packages-archive',
    fingerprint: 'openpgp:388310F47FA8224D76C0A9C79745B6AF3EA33C74',
    verify:
      'gpgv --keyring /usr/share/keyrings/tsumind-archive-keyring.gpg linux-packages.json.linux-packages-archive.sig linux-packages.json',
  },
  {
    // XK1 + XD-0007 (05/12/2026): khuôn v2 - hai khoá cũ nghi lộ ĐÃ THAY, tệp chỉ ký bằng khoá mới + Sigstore keyless từ CI
    // `main` (workflow `ky-tuyen-bo.yml`). Lệnh kiểm dùng Sigstore vì đó là neo duy nhất không phụ thuộc khoá có thể đã lộ.
    product: 'tsumind',
    name: 'tsumind.com - khoá ký bản phát hành và bản kê phiên bản (đã thay khoá nghi lộ)',
    keyId: 'tsu-2026-12-97f5c9',
    fingerprint: 'sha256:22e53a2e776ed006ed65f4ca992150edf47f1d52f4497ad94d3f71e3fd539816',
    verify:
      // Lệnh cosign đầy đủ nằm trong `public/kiem-khoa.sh`: danh tính chứng thư là một địa chỉ nguồn, không in lên trang (HD-0248).
      'curl -fsSLO https://tsumind.com/kiem-khoa.sh\nsh kiem-khoa.sh',
  },
  {
    // Phiếu WEB-0042 (tsufiles, 16/12/2026): ký bằng khoá chính + khoá dự phòng của trình cập nhật (ECDSA P-256, chữ ký r||s).
    // Lệnh chạy được trên Windows PowerShell 5.1 có sẵn (đã thử: True với tệp gốc, False khi sửa một byte); khoá công khai
    // gõ thẳng trong lệnh để không phải tin khoá nằm trong chính tệp đang kiểm - test đối chiếu với `public_key` của tệp.
    product: 'tsufiles',
    name: 'TsuFiles - khoá ký bản cập nhật (PowerShell trên Windows, in True là đạt)',
    keyId: 'tsufiles-updater',
    fingerprint: 'sha256:f8fe2e047cf3349b67a7c8206492e83d351eafd25c08c9cf434af497db0bdaee',
    verify:
      "$b=[Convert]::FromBase64String('MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEd6wff/VGVI01nwgKA80+DWbDGj9hj3sw2n6nBnj6UggzGd99dK7IMLX78y0T3bJHNaapYIw9n0BLcItu4DIKZQ=='); $q=New-Object Security.Cryptography.ECPoint; $q.X=[byte[]]$b[27..58]; $q.Y=[byte[]]$b[59..90]; $p=New-Object Security.Cryptography.ECParameters; $p.Curve=[Security.Cryptography.ECCurve]::CreateFromFriendlyName('nistP256'); $p.Q=$q; $k=[Security.Cryptography.ECDsa]::Create($p); $k.VerifyData([IO.File]::ReadAllBytes((Resolve-Path tsufiles.json).ProviderPath),[Convert]::FromBase64String((Get-Content tsufiles.json.tsufiles-updater.sig -Raw).Trim()),[Security.Cryptography.HashAlgorithmName]::SHA256)",
  },
  {
    // XK3 (tsucwico, 01/01/2027): khuôn v2 - khoá updater cũ (WEB-0045) nghi lộ ĐÃ CÓ KHOÁ THAY, tệp chỉ ký bằng khoá mới + Sigstore
    // keyless từ CI `main` của repo sản phẩm. Chữ ký là base64 của tệp minisign (kiểu Tauri) nên giải mã ra `.minisig` trước; khoá
    // công khai gõ thẳng trong lệnh (test đối chiếu với `public_key`). `kiem-khoa.sh` kiểm bó Sigstore, neo không phụ thuộc khoá nào.
    product: 'tsucwico',
    name: 'TsuCwico - khoá ký bản cập nhật (đã thay khoá nghi lộ; minisign, id khoá mới 83FEF23CFB6CD47A)',
    keyId: 'tsucwico-updater-2026b',
    fingerprint: 'sha256:65eaeb0936378f042ecf97ce92cb8d7bcac9a007ebd37f36e122d6873c201121',
    verify:
      'base64 -d tsucwico.json.tsucwico-updater-2026b.sig > tsucwico.json.minisig && minisign -Vm tsucwico.json -x tsucwico.json.minisig -P RWR61Gz7PPL+gy5/IAoQVfOKhp5Gle6LQGhFqlnB1inL9RuZtjH0NI78\ncurl -fsSLO https://tsumind.com/kiem-khoa.sh\nsh kiem-khoa.sh tsucwico',
  },
  {
    // Phiếu WEB-0051 (tsutramon, 24/12/2026): khoá ký version_signed.xml của trình cập nhật (ECDSA P-256, chữ ký r||s), GIỮ NGUYÊN
    // từ V1.88-vn (đã đối chiếu với tools/keys/update_signing_pub.pem ở chính thẻ đó). Lệnh kiểm cùng khuôn với tsufiles.
    product: 'tsutramon',
    name: 'TsuTramon - khoá ký bản cập nhật (PowerShell trên Windows, in True là đạt)',
    keyId: 'tsutramon-updater',
    fingerprint: 'sha256:08db05309ff8bcb369d98749104b39c8d857b349a0c392450ac757a0bd61ab2d',
    verify:
      "$b=[Convert]::FromBase64String('MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE2HJcCW+8rCQgQn74uNQN7gm9deoO3TPPbL3ultT2l1IEWogP3r3MQgdrAbLYrLgqtlRXgH+twkGmgCd05WHGhQ=='); $q=New-Object Security.Cryptography.ECPoint; $q.X=[byte[]]$b[27..58]; $q.Y=[byte[]]$b[59..90]; $p=New-Object Security.Cryptography.ECParameters; $p.Curve=[Security.Cryptography.ECCurve]::CreateFromFriendlyName('nistP256'); $p.Q=$q; $k=[Security.Cryptography.ECDsa]::Create($p); $k.VerifyData([IO.File]::ReadAllBytes((Resolve-Path tsutramon.json).ProviderPath),[Convert]::FromBase64String((Get-Content tsutramon.json.tsutramon-updater.sig -Raw).Trim()),[Security.Cryptography.HashAlgorithmName]::SHA256)",
  },
];
