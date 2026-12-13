//! Lõi mật mã: phân giải PEM + ký/xác minh Ed25519, KHÔNG một dòng `unsafe` nào.
//!
//! Mọi thao tác trên con trỏ thô nằm ở [`crate::ffi`]; mô-đun này chỉ nhận lát
//! cắt Rust đã được kiểm, nên `forbid` (không gỡ được bằng `allow`) đặt ở đây.
//! Thêm `unsafe` vào lõi là lỗi biên dịch - muốn chạm con trỏ thì làm ở `ffi`.

#![forbid(unsafe_code)]

use base64ct::{Base64, Encoding};
use ed25519_dalek::{Signature, Signer, SigningKey, Verifier, VerifyingKey};
use zeroize::Zeroize;

/// PKCS#8 của Ed25519 có tiền tố DER cố định, rồi tới đúng 32 byte hạt giống.
/// Cùng hằng số này đã có trong `signing.ts` - Ed25519 không có tham số nào để
/// thương lượng, nên đây là toàn bộ việc "phân giải".
pub(crate) const PKCS8_PREFIX: [u8; 16] = [
    0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20,
];
pub(crate) const PKCS8_LEN: usize = PKCS8_PREFIX.len() + 32;

/// SubjectPublicKeyInfo của Ed25519: tiền tố cố định + 32 byte khoá công khai.
pub(crate) const SPKI_PREFIX: [u8; 12] = [
    0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00,
];
const SPKI_LEN: usize = SPKI_PREFIX.len() + 32;

pub const ERR_BAD_UTF8: i32 = -1;
pub const ERR_BAD_BASE64: i32 = -2;
pub const ERR_BAD_DER: i32 = -3;
pub const ERR_BAD_SIGNATURE_LEN: i32 = -4;
pub const ERR_NULL_POINTER: i32 = -5;

// ---------------------------------------------------------------------------
// Phân giải PEM
// ---------------------------------------------------------------------------

fn pem_str(pem: &[u8]) -> Result<&str, i32> {
    std::str::from_utf8(pem).map_err(|_| ERR_BAD_UTF8)
}

/// Bóc vỏ PEM và giải mã base64. Bộ đệm trung gian được xoá trước khi trả về
/// nếu có lỗi - PEM khoá riêng không được phép nằm lại trong bộ nhớ đã giải phóng.
fn der_from_pem(pem: &str) -> Result<Vec<u8>, i32> {
    let mut body = String::with_capacity(pem.len());
    for line in pem.lines() {
        let line = line.trim();
        if line.is_empty() || line.starts_with("-----") {
            continue;
        }
        body.push_str(line);
    }
    let decoded = Base64::decode_vec(&body);
    body.zeroize();
    decoded.map_err(|_| ERR_BAD_BASE64)
}

/// Trích 32 byte hạt giống từ PKCS#8. `der` bị xoá trước khi hàm trả về.
fn seed_from_pkcs8(mut der: Vec<u8>) -> Result<[u8; 32], i32> {
    let ok = der.len() == PKCS8_LEN && der[..PKCS8_PREFIX.len()] == PKCS8_PREFIX;
    if !ok {
        der.zeroize();
        return Err(ERR_BAD_DER);
    }
    let mut seed = [0u8; 32];
    seed.copy_from_slice(&der[PKCS8_PREFIX.len()..]);
    der.zeroize();
    Ok(seed)
}

fn public_from_spki(der: &[u8]) -> Result<[u8; 32], i32> {
    if der.len() != SPKI_LEN || der[..SPKI_PREFIX.len()] != SPKI_PREFIX {
        return Err(ERR_BAD_DER);
    }
    let mut raw = [0u8; 32];
    raw.copy_from_slice(&der[SPKI_PREFIX.len()..]);
    Ok(raw)
}

/// Dựng khoá ký từ PEM. Hạt giống được xoá ngay sau khi `SigningKey` nhận nó;
/// bản thân `SigningKey` cũng zeroize khi bị drop (feature `zeroize` của
/// ed25519-dalek).
fn signing_key_from_pem(pem: &str) -> Result<SigningKey, i32> {
    let der = der_from_pem(pem)?;
    let mut seed = seed_from_pkcs8(der)?;
    let key = SigningKey::from_bytes(&seed);
    seed.zeroize();
    Ok(key)
}

// ---------------------------------------------------------------------------
// API an toàn - `ffi` chỉ dịch con trỏ sang lát cắt rồi gọi xuống đây.
// ---------------------------------------------------------------------------

/// Ký `msg` bằng khoá riêng PEM (PKCS#8). `key` tự zeroize khi bị drop.
pub(crate) fn sign_with_pem(pem: &[u8], msg: &[u8]) -> Result<[u8; 64], i32> {
    let key = signing_key_from_pem(pem_str(pem)?)?;
    Ok(key.sign(msg).to_bytes())
}

/// Khoá công khai (32 byte thô) rút từ PEM khoá riêng.
pub(crate) fn public_from_private_pem(pem: &[u8]) -> Result<[u8; 32], i32> {
    let key = signing_key_from_pem(pem_str(pem)?)?;
    Ok(key.verifying_key().to_bytes())
}

/// Khoá công khai (32 byte thô) rút từ PEM khoá CÔNG KHAI (SPKI).
pub(crate) fn public_from_public_pem(pem: &[u8]) -> Result<[u8; 32], i32> {
    let der = der_from_pem(pem_str(pem)?)?;
    public_from_spki(&der)
}

/// `1` hợp lệ, `0` không hợp lệ, `ERR_BAD_DER` nếu khoá công khai không phải điểm
/// hợp lệ. Độ dài chữ ký đã được `ffi` kiểm TRƯỚC khi đọc bộ nhớ.
pub(crate) fn verify_raw(public: &[u8; 32], msg: &[u8], sig: &[u8; 64]) -> i32 {
    let verifying = match VerifyingKey::from_bytes(public) {
        Ok(k) => k,
        Err(_) => return ERR_BAD_DER,
    };
    let signature = Signature::from_bytes(sig);
    match verifying.verify(msg, &signature) {
        Ok(()) => 1,
        Err(_) => 0,
    }
}
