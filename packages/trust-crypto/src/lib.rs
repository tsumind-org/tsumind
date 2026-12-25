//! Ed25519 cho con dấu tín nhiệm TsuMIND, biên dịch sang WebAssembly.
//!
//! # Vì sao module này tồn tại
//!
//! Bản TypeScript dùng `node:crypto`, tức là OpenSSL - một bản cài đặt đã qua
//! kiểm toán. Module này **không** làm thuật toán an toàn hơn. Ba thứ nó mua
//! được, và chỉ ba thứ đó:
//!
//! 1. **Khoá riêng được xoá khỏi bộ nhớ tường minh.** `SigningKey` của
//!    ed25519-dalek cài `Drop` có zeroize, và mọi bộ đệm trung gian ở đây cũng
//!    được xoá tay. Trong Node, khoá đã phân giải nằm trong heap do V8 quản lý
//!    và chỉ biến mất khi GC thấy tiện.
//! 2. **Khoá riêng không bao giờ tồn tại dưới dạng giá trị JS đã phân giải.**
//!    Đây là lý do hàm `sign` nhận nguyên văn PEM chứ không nhận 32 byte hạt
//!    giống: bắt phía JS trích hạt giống ra để truyền vào sẽ vật chất hoá khoá
//!    thô thành một Buffer, tức là TỆ HƠN hiện trạng, nơi `crypto.KeyObject`
//!    giữ nó bên trong OpenSSL.
//! 3. **Dùng lại được ở edge.** Cùng một artifact chạy trên Node lẫn Cloudflare
//!    Workers, nơi `node:crypto` không có.
//!
//! Chuỗi PEM vẫn nằm trong `process.env.RELEASE_SIGNING_KEY` (tên cũ
//! `TRUST_SIGNING_*` không còn được đọc) ở cả hai thiết kế -
//! điều đó module này không sửa được, và đừng ai tưởng là nó sửa được.
//!
//! # Giao diện
//!
//! ABI thủ công, không wasm-bindgen: không thêm công cụ sinh mã vào chuỗi dựng,
//! và cùng một `.wasm` nạp được bằng `WebAssembly.instantiate` trần ở mọi
//! runtime. Mọi hàm trả `i32`: `0` là thành công, số âm là mã lỗi. Đầu ra có
//! kích thước CỐ ĐỊNH (chữ ký 64 byte, khoá công khai 32 byte) nên không cần
//! trả con trỏ kèm độ dài.
//!
//! # Ranh giới `unsafe`
//!
//! Crate `deny(unsafe_code)`. Lõi mật mã ([`crypto`]) `forbid(unsafe_code)` -
//! không gỡ được. Chỉ [`ffi`] (con trỏ thô của ABI) `allow` lại, kèm
//! `deny(unsafe_op_in_unsafe_fn)` và chú thích `// SAFETY:` ở từng khối.

#![deny(unsafe_code)]

mod crypto;
mod ffi;

pub use crypto::{
    ERR_BAD_BASE64, ERR_BAD_DER, ERR_BAD_SIGNATURE_LEN, ERR_BAD_UTF8, ERR_NULL_POINTER,
};
pub use ffi::{
    alloc, dealloc, public_key_from_private_pem, public_key_from_public_pem, sign, verify,
};

// ---------------------------------------------------------------------------
// Test chạy trên target máy chủ (`cargo test`), không phải wasm.
// ---------------------------------------------------------------------------
#[cfg(test)]
// Test gọi đúng ABI mà JS gọi, nên phải đi qua con trỏ thô như phía JS.
#[allow(unsafe_code)]
mod tests {
    use crate::crypto::*;
    use crate::ffi::*;
    use base64ct::{Base64, Encoding};

    /// Cùng hạt giống với khoá dev trong `signing.ts` - đúng 32 byte, công khai
    /// có chủ đích, không bao giờ dùng ngoài môi trường phát triển.
    const DEV_SEED: &[u8; 32] = b"tsudev-trust-dev-key-do-not-use!"; // TMNC-EXCEPTION: khoá dev, khớp releaseSigning.ts

    fn dev_private_pem() -> String {
        let mut der = Vec::from(PKCS8_PREFIX);
        der.extend_from_slice(DEV_SEED);
        let b64 = Base64::encode_string(&der);
        format!("-----BEGIN PRIVATE KEY-----\n{b64}\n-----END PRIVATE KEY-----\n")
    }

    fn call_sign(pem: &str, msg: &[u8]) -> Result<[u8; 64], i32> {
        let mut out = [0u8; 64];
        // SAFETY: mọi con trỏ lấy từ lát cắt/mảng Rust còn sống, đúng độ dài truyền kèm.
        let rc = unsafe {
            sign(
                pem.as_ptr(),
                pem.len(),
                msg.as_ptr(),
                msg.len(),
                out.as_mut_ptr(),
            )
        };
        if rc == 0 {
            Ok(out)
        } else {
            Err(rc)
        }
    }

    fn call_public(pem: &str) -> Result<[u8; 32], i32> {
        let mut out = [0u8; 32];
        // SAFETY: mọi con trỏ lấy từ lát cắt/mảng Rust còn sống, đúng độ dài truyền kèm.
        let rc = unsafe { public_key_from_private_pem(pem.as_ptr(), pem.len(), out.as_mut_ptr()) };
        if rc == 0 {
            Ok(out)
        } else {
            Err(rc)
        }
    }

    fn call_verify(pubkey: &[u8; 32], msg: &[u8], sig: &[u8]) -> i32 {
        // SAFETY: con trỏ lấy từ lát cắt Rust còn sống, đúng độ dài truyền kèm.
        unsafe {
            verify(
                pubkey.as_ptr(),
                msg.as_ptr(),
                msg.len(),
                sig.as_ptr(),
                sig.len(),
            )
        }
    }

    #[test]
    fn ky_roi_xac_minh_thanh_cong() {
        let pem = dev_private_pem();
        let msg = b"eyJhbGciOiJFZERTQSJ9.eyJzZXJpYWwiOiJUU1UtQ1YtMjAyNi0wMDAwMDEifQ";
        let sig = call_sign(&pem, msg).expect("ky duoc");
        let public = call_public(&pem).expect("rut duoc khoa cong khai");
        assert_eq!(call_verify(&public, msg, &sig), 1);
    }

    #[test]
    fn doi_mot_byte_trong_thong_diep_lam_chu_ky_hong() {
        let pem = dev_private_pem();
        let msg = b"noi dung goc";
        let sig = call_sign(&pem, msg).unwrap();
        let public = call_public(&pem).unwrap();
        assert_eq!(call_verify(&public, b"noi dung gocX", &sig), 0);
    }

    #[test]
    fn chu_ky_bi_sua_bi_tu_choi() {
        let pem = dev_private_pem();
        let msg = b"noi dung";
        let mut sig = call_sign(&pem, msg).unwrap();
        sig[0] ^= 0x01;
        let public = call_public(&pem).unwrap();
        assert_eq!(call_verify(&public, msg, &sig), 0);
    }

    #[test]
    fn chu_ky_sai_do_dai_la_loi_chu_khong_phai_khong_hop_le() {
        // Phân biệt này quan trọng: "chữ ký không khớp" và "đầu vào hỏng" phải
        // ra hai kết quả khác nhau để trang xác minh nói đúng lý do.
        let pem = dev_private_pem();
        let public = call_public(&pem).unwrap();
        // SAFETY: mọi con trỏ lấy từ lát cắt/mảng Rust còn sống, đúng độ dài truyền kèm.
        let rc = unsafe { verify(public.as_ptr(), b"x".as_ptr(), 1, b"ngan".as_ptr(), 4) };
        assert_eq!(rc, ERR_BAD_SIGNATURE_LEN);
    }

    #[test]
    fn pem_khong_phai_ed25519_bi_tu_choi_thay_vi_ky_bua() {
        // DER đúng base64 nhưng sai tiền tố: phải ra ERR_BAD_DER, tuyệt đối
        // không được im lặng ký bằng thứ gì đó.
        let der = vec![0u8; PKCS8_LEN];
        let b64 = Base64::encode_string(&der);
        let pem = format!("-----BEGIN PRIVATE KEY-----\n{b64}\n-----END PRIVATE KEY-----");
        assert_eq!(call_sign(&pem, b"x"), Err(ERR_BAD_DER));
    }

    #[test]
    fn pem_do_dai_sai_bi_tu_choi() {
        let der = vec![0u8; PKCS8_LEN + 1];
        let b64 = Base64::encode_string(&der);
        let pem = format!("-----BEGIN PRIVATE KEY-----\n{b64}\n-----END PRIVATE KEY-----");
        assert_eq!(call_sign(&pem, b"x"), Err(ERR_BAD_DER));
    }

    #[test]
    fn base64_hong_bi_tu_choi() {
        let pem = "-----BEGIN PRIVATE KEY-----\n!!!khong-phai-base64!!!\n-----END PRIVATE KEY-----";
        assert_eq!(call_sign(pem, b"x"), Err(ERR_BAD_BASE64));
    }

    #[test]
    fn khoa_cong_khai_spki_rut_ra_khop_voi_khoa_rieng() {
        let pem = dev_private_pem();
        let from_private = call_public(&pem).unwrap();

        let mut spki = Vec::from(SPKI_PREFIX);
        spki.extend_from_slice(&from_private);
        let b64 = Base64::encode_string(&spki);
        let public_pem = format!("-----BEGIN PUBLIC KEY-----\n{b64}\n-----END PUBLIC KEY-----");

        let mut out = [0u8; 32];
        // SAFETY: mọi con trỏ lấy từ lát cắt/mảng Rust còn sống, đúng độ dài truyền kèm.
        let rc = unsafe {
            public_key_from_public_pem(public_pem.as_ptr(), public_pem.len(), out.as_mut_ptr())
        };
        assert_eq!(rc, 0);
        assert_eq!(out, from_private);
    }

    #[test]
    fn thong_diep_rong_van_ky_va_xac_minh_duoc() {
        let pem = dev_private_pem();
        let sig = call_sign(&pem, b"").unwrap();
        let public = call_public(&pem).unwrap();
        assert_eq!(call_verify(&public, b"", &sig), 1);
    }

    fn hex(s: &str) -> Vec<u8> {
        (0..s.len())
            .step_by(2)
            .map(|i| u8::from_str_radix(&s[i..i + 2], 16).unwrap())
            .collect()
    }

    fn pem_from_seed(seed: &[u8]) -> String {
        let mut der = Vec::from(PKCS8_PREFIX);
        der.extend_from_slice(seed);
        let b64 = Base64::encode_string(&der);
        format!("-----BEGIN PRIVATE KEY-----\n{b64}\n-----END PRIVATE KEY-----\n")
    }

    /// Vector chuẩn RFC 8032 mục 7.1 (TEST 1 + TEST 2). Ed25519 tất định: cùng
    /// khoá + thông điệp ⇒ cùng 64 byte chữ ký. Canh việc nâng `ed25519-dalek`
    /// (2 → 3 ngày 09/12/2026, RUSTSEC-2026-0620) không đổi byte chữ ký nào -
    /// chữ ký bản phát hành đã công bố phải còn xác minh được.
    #[test]
    fn vector_rfc8032_ky_va_xac_minh_dung_tung_byte() {
        let cases = [
            (
                "9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60",
                "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a",
                "",
                "e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b",
            ),
            (
                "4ccd089b28ff96da9db6c346ec114e0f5b8a319f35aba624da8cf6ed4fb8a6fb",
                "3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c",
                "72",
                "92a009a9f0d4cab8720e820b5f642540a2b27b5416503f8fb3762223ebdb69da085ac1e43e15996e458f3613d0f11d8c387b2eaeb4302aeeb00d291612bb0c00",
            ),
        ];
        for (seed, public, msg, sig) in cases {
            let pem = pem_from_seed(&hex(seed));
            let msg = hex(msg);
            assert_eq!(call_public(&pem).unwrap().to_vec(), hex(public));
            assert_eq!(call_sign(&pem, &msg).unwrap().to_vec(), hex(sig));
            let mut pk = [0u8; 32];
            pk.copy_from_slice(&hex(public));
            assert_eq!(call_verify(&pk, &msg, &hex(sig)), 1);
        }
    }
}
