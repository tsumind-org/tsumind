//! ABI thủ công cho WebAssembly - nơi DUY NHẤT của crate được dùng `unsafe`.
//!
//! Mỗi hàm chỉ làm ba việc: kiểm con trỏ null, dựng lát cắt từ (con trỏ, độ dài)
//! theo hợp đồng ghi ở `# Safety`, rồi gọi lõi an toàn ở [`crate::crypto`] và
//! chép kết quả kích thước cố định ra `out`. Không logic mật mã nào ở đây.
//!
//! `unsafe_op_in_unsafe_fn` bị cấm: thân hàm `unsafe fn` KHÔNG tự thành khối
//! unsafe, nên mỗi thao tác thô phải có khối riêng kèm chú thích `// SAFETY:`.

#![allow(unsafe_code)]
#![deny(unsafe_op_in_unsafe_fn)]

use crate::crypto::{self, ERR_BAD_SIGNATURE_LEN, ERR_NULL_POINTER};
use std::alloc::{alloc as sys_alloc, dealloc as sys_dealloc, Layout};

/// Lát cắt chỉ đọc từ bộ nhớ của người gọi; `len == 0` cho lát rỗng mà không
/// chạm con trỏ (con trỏ có thể null khi độ dài bằng 0).
///
/// # Safety
/// Khi `len != 0`: `ptr` khác null, trỏ tới `len` byte khởi tạo, đọc được và
/// không bị ghi trong suốt thời gian dùng lát cắt. Lifetime `'a` do người gọi chọn: lát cắt
/// CHỈ được dùng trong lời gọi `extern` hiện tại - không lưu, không trả ra ngoài (lõi chỉ trả mảng sở hữu).
unsafe fn input<'a>(ptr: *const u8, len: usize) -> &'a [u8] {
    if len == 0 {
        return &[];
    }
    // SAFETY: hợp đồng của hàm này (được hàm `extern "C"` gọi chuyển tiếp nguyên
    // văn từ `# Safety` của chính nó); `len != 0` nên `ptr` đã được kiểm khác null.
    unsafe { std::slice::from_raw_parts(ptr, len) }
}

/// Chép đúng `N` byte ra `out`.
///
/// # Safety
/// `out` khác null và trỏ tới ít nhất `N` byte ghi được, không chồng lên `src`.
unsafe fn write_out<const N: usize>(src: &[u8; N], out: *mut u8) {
    // SAFETY: hợp đồng của hàm; `src` là mảng Rust riêng trên ngăn xếp nên không
    // thể chồng lên vùng nhớ của người gọi.
    unsafe { std::ptr::copy_nonoverlapping(src.as_ptr(), out, N) }
}

// ---------------------------------------------------------------------------
// Cấp phát bộ nhớ - phía JS gọi `alloc`, ghi dữ liệu vào, gọi hàm, rồi `dealloc`.
// ---------------------------------------------------------------------------

/// # Safety
/// Người gọi phải trả lại con trỏ này cho [`dealloc`] với ĐÚNG `len` đã cấp.
#[no_mangle]
pub unsafe extern "C" fn alloc(len: usize) -> *mut u8 {
    if len == 0 {
        return std::ptr::null_mut();
    }
    match Layout::from_size_align(len, 1) {
        // SAFETY: `layout` có kích thước khác 0 (đã loại `len == 0` ở trên), đúng
        // điều kiện duy nhất của `GlobalAlloc::alloc`; null khi hết bộ nhớ được
        // trả nguyên cho người gọi.
        Ok(layout) => unsafe { sys_alloc(layout) },
        Err(_) => std::ptr::null_mut(),
    }
}

/// # Safety
/// `ptr` phải đến từ [`alloc`] với cùng `len`, và chưa từng được giải phóng.
#[no_mangle]
pub unsafe extern "C" fn dealloc(ptr: *mut u8, len: usize) {
    if ptr.is_null() || len == 0 {
        return;
    }
    if let Ok(layout) = Layout::from_size_align(len, 1) {
        // Xoá trước khi trả về bộ cấp phát: vùng này có thể vừa chứa PEM khoá
        // riêng, và bộ cấp phát không có nghĩa vụ dọn hộ.
        // SAFETY: theo hợp đồng, `ptr` do `alloc` cấp với đúng `len` byte và còn
        // sống, nên ghi `len` byte nằm trọn trong vùng đó.
        unsafe { std::ptr::write_bytes(ptr, 0, len) };
        // SAFETY: `ptr` cấp bởi `sys_alloc` với cùng `layout` (cùng `len`, căn 1)
        // và chưa giải phóng - đúng điều kiện của `GlobalAlloc::dealloc`.
        unsafe { sys_dealloc(ptr, layout) };
    }
}

// ---------------------------------------------------------------------------
// ABI công khai - mọi hàm trả `i32`: `0` thành công, số âm là mã lỗi.
// ---------------------------------------------------------------------------

/// # Safety
/// Mọi con trỏ phải hợp lệ với độ dài tương ứng; `out` phải trỏ tới 64 byte ghi được.
#[no_mangle]
pub unsafe extern "C" fn sign(
    pem_ptr: *const u8,
    pem_len: usize,
    msg_ptr: *const u8,
    msg_len: usize,
    out: *mut u8,
) -> i32 {
    if pem_ptr.is_null() || out.is_null() || (msg_ptr.is_null() && msg_len != 0) {
        return ERR_NULL_POINTER;
    }
    // SAFETY: `pem_ptr` khác null (đã kiểm); hợp lệ cho `pem_len` byte theo hợp đồng.
    let pem = unsafe { input(pem_ptr, pem_len) };
    // SAFETY: `msg_ptr` khác null khi `msg_len != 0` (đã kiểm); hợp lệ theo hợp đồng.
    let msg = unsafe { input(msg_ptr, msg_len) };
    match crypto::sign_with_pem(pem, msg) {
        Ok(sig) => {
            // SAFETY: `out` khác null (đã kiểm) và trỏ tới 64 byte ghi được theo hợp đồng.
            unsafe { write_out(&sig, out) };
            0
        }
        Err(e) => e,
    }
}

/// Rút khoá công khai (32 byte thô) từ PEM khoá riêng.
///
/// # Safety
/// `pem_ptr` hợp lệ cho `pem_len` byte; `out` phải trỏ tới 32 byte ghi được.
#[no_mangle]
pub unsafe extern "C" fn public_key_from_private_pem(
    pem_ptr: *const u8,
    pem_len: usize,
    out: *mut u8,
) -> i32 {
    if pem_ptr.is_null() || out.is_null() {
        return ERR_NULL_POINTER;
    }
    // SAFETY: `pem_ptr` khác null (đã kiểm); hợp lệ cho `pem_len` byte theo hợp đồng.
    let pem = unsafe { input(pem_ptr, pem_len) };
    match crypto::public_from_private_pem(pem) {
        Ok(public) => {
            // SAFETY: `out` khác null (đã kiểm) và trỏ tới 32 byte ghi được theo hợp đồng.
            unsafe { write_out(&public, out) };
            0
        }
        Err(e) => e,
    }
}

/// Rút khoá công khai (32 byte thô) từ PEM khoá CÔNG KHAI (SPKI).
///
/// # Safety
/// `pem_ptr` hợp lệ cho `pem_len` byte; `out` phải trỏ tới 32 byte ghi được.
#[no_mangle]
pub unsafe extern "C" fn public_key_from_public_pem(
    pem_ptr: *const u8,
    pem_len: usize,
    out: *mut u8,
) -> i32 {
    if pem_ptr.is_null() || out.is_null() {
        return ERR_NULL_POINTER;
    }
    // SAFETY: `pem_ptr` khác null (đã kiểm); hợp lệ cho `pem_len` byte theo hợp đồng.
    let pem = unsafe { input(pem_ptr, pem_len) };
    match crypto::public_from_public_pem(pem) {
        Ok(public) => {
            // SAFETY: `out` khác null (đã kiểm) và trỏ tới 32 byte ghi được theo hợp đồng.
            unsafe { write_out(&public, out) };
            0
        }
        Err(e) => e,
    }
}

/// Xác minh chữ ký. Trả `1` nếu hợp lệ, `0` nếu không, số âm nếu đầu vào hỏng.
///
/// Phân biệt `0` với số âm là có chủ đích: "chữ ký sai" và "không đọc nổi khoá"
/// là hai chuyện khác nhau, và trang xác minh phải nói được sự khác nhau đó.
///
/// # Safety
/// `pub_ptr` trỏ tới 32 byte đọc được; `sig_ptr` tới `sig_len` byte; `msg_ptr` tới
/// `msg_len` byte (được null khi `msg_len == 0`).
#[no_mangle]
pub unsafe extern "C" fn verify(
    pub_ptr: *const u8,
    msg_ptr: *const u8,
    msg_len: usize,
    sig_ptr: *const u8,
    sig_len: usize,
) -> i32 {
    if pub_ptr.is_null() || sig_ptr.is_null() || (msg_ptr.is_null() && msg_len != 0) {
        return ERR_NULL_POINTER;
    }
    // Kiểm độ dài TRƯỚC khi đọc: chữ ký ngắn hơn 64 byte không được đọc tràn.
    if sig_len != 64 {
        return ERR_BAD_SIGNATURE_LEN;
    }
    let mut public = [0u8; 32];
    // SAFETY: `pub_ptr` khác null (đã kiểm) và trỏ tới 32 byte đọc được theo hợp đồng.
    public.copy_from_slice(unsafe { input(pub_ptr, 32) });
    let mut sig = [0u8; 64];
    // SAFETY: `sig_ptr` khác null (đã kiểm), `sig_len == 64` (đã kiểm), hợp lệ theo hợp đồng.
    sig.copy_from_slice(unsafe { input(sig_ptr, 64) });
    // SAFETY: `msg_ptr` khác null khi `msg_len != 0` (đã kiểm); hợp lệ theo hợp đồng.
    let msg = unsafe { input(msg_ptr, msg_len) };
    crypto::verify_raw(&public, msg, &sig)
}
