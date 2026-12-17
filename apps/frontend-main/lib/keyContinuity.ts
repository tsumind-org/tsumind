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
      // GHLINK-MAY: danh tính chứng thư Sigstore mà cosign kiểm - chữ trong khối lệnh, không phải liên kết
      'cosign verify-blob --bundle tsumind.json.sigstore.json --certificate-identity https://github.com/tsumind-org/tsumind/.github/workflows/ky-tuyen-bo.yml@refs/heads/main --certificate-oidc-issuer https://token.actions.githubusercontent.com tsumind.json',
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
    // Phiếu WEB-0045 (tsucwico, 17/12/2026): khoá updater Tauri (minisign), GIỮ NGUYÊN từ bản tsudev-cwico-v26.8.19. Chữ ký là
    // base64 của tệp minisign (kiểu Tauri) nên giải mã ra `.minisig` trước; khoá công khai gõ thẳng trong lệnh (đã thử: đạt với
    // tệp gốc, "Signature verification failed" khi sửa một byte) - test đối chiếu với `public_key` của tệp.
    product: 'tsucwico',
    name: 'TsuCwico - khoá ký bản cập nhật (minisign, id khoá 3A05978E868BE7CE)',
    keyId: 'tsucwico-updater',
    fingerprint: 'sha256:092445811607d920d0de6b8cd6e800074f1a70e659665c89bb9d9685a25c61e0',
    verify:
      'base64 -d tsucwico.json.tsucwico-updater.sig > tsucwico.json.minisig && minisign -Vm tsucwico.json -x tsucwico.json.minisig -P RWTO54uGjpcFOowQSuCo3mhc5wj/j74C58tBZUHBGMZ6DecDGV9KMQJQ',
  },
];
