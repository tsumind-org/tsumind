// Thông tin của bên vận hành, dùng chung cho /terms, /privacy, /rules và các trang chính sách của ứng dụng.
//
// MỌI GIÁ TRỊ Ở ĐÂY ĐỀU HIỂN THỊ CÔNG KHAI. Chủ dự án chốt 02/01/2027: website chỉ ghi tên TsuMIND và các hộp
// thư chung, không ghi họ tên, mã số thuế, số điện thoại hay địa chỉ của cá nhân. Thông tin tổ chức chỉ bổ sung
// khi đã có giấy đăng ký; trước đó không ghi "công ty", "doanh nghiệp" hay mã số nào.
// `test/footerOperator.test.ts` canh: không trường cá nhân nào mọc lại ở đây hay ở chân trang.
export const OPERATOR = {
  name: 'TsuMIND',
  // Ba địa chỉ này chỉ nhận được thư khi Cloudflare Email Routing của zone
  // tương ứng đã bật và có route chuyển tiếp. Công bố địa chỉ chưa định tuyến
  // còn tệ hơn để trống: người dùng gửi khiếu nại và thư dội ngược trong im lặng.
  // CHỈ công bố contact@, security@, privacy@ (chủ dự án 24/12/2026, `.standards/docs/EMAIL.md` 3.1). abuse@ vẫn nhận thư
  // nhưng không công bố; info@, support@, hello@ không dùng. Cả ba địa chỉ dưới đã đo có route BẬT (15/12/2026).
  email: 'contact@tsumind.com',
  privacyEmail: 'privacy@tsumind.com',
  securityEmail: 'security@tsumind.com',
};

// Ngày ban hành/hiệu lực của chính các văn bản này trên website - không phải
// ngày hiệu lực của luật. Dùng cho /privacy, /rules.
export const DOC_DATES = {
  effective: '05/11/2026',
  updated: '24/12/2026',
};

/** Ngày của /terms - tách riêng. 11/12/2026: gỡ mục Gói TsuMIND Pro (ADR-0030, ECO-e); 15/12/2026: đổi email liên hệ;
 * 01/01/2027: nhãn OPEN nghĩa là công khai mã nguồn, quyền dùng theo giấy phép từng dự án; bỏ câu giới thiệu về giá;
 * 02/01/2027: viết lại câu về mã nguồn, không nhắc nhãn đã gỡ khỏi giao diện. */
export const TERMS_DOC_DATES = {
  effective: '05/11/2026',
  updated: '02/01/2027',
};

// /privacy: thêm mục "Đăng nhập tài khoản và dữ liệu trong ứng dụng" theo PRODUCT_POLICY 7.7
// (phiếu SYN1, 26/11/2026) - tách khỏi DOC_DATES để /rules không đổi ngày theo.
// 25/12/2026: nêu tên từng bên xử lý dữ liệu (phiếu NB1R, ADR-0010).
// 25/12/2026: bỏ hai cam kết chưa có hồ sơ chứng minh (hợp đồng với từng bên, đã nộp hồ sơ chuyển dữ liệu).
// 25/12/2026: thời hạn thực hiện quyền theo Điều 5 NĐ 356 (thay mốc 72 giờ của NĐ 13 đã hết hiệu lực); nhật ký 90 ngày.
// 25/12/2026: bảng mục Đăng nhập tách nhật ký bảo mật của tài khoản (90 ngày) khỏi nhật ký kiểm tra ứng dụng (12 tháng).
// 01/01/2027: câu về cookie bên thứ ba viết lại, không đổi cách xử lý dữ liệu.
// 02/01/2027: nêu ngoại lệ sao lưu tiến độ trò chơi vào Google Drive của người chơi (ADR-0070, ADR-0072);
// ghi rõ tên miền áp dụng và số liệu truy cập chỉ ở tầng hạ tầng mạng.
export const PRIVACY_DOC_DATES = {
  effective: '05/11/2026',
  updated: '02/01/2027',
};

// Cơ sở pháp lý được viện dẫn trong cả ba văn bản. Rà lại mỗi khi luật thay đổi:
// Luật An ninh mạng 2025 vừa thay thế Luật An ninh mạng 2018 từ 01/7/2026, và
// Nghị định 356/2025/NĐ-CP đã thay Nghị định 13/2023/NĐ-CP từ 01/01/2026.
export const LEGAL_BASIS = [
  {
    title: 'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
    note: 'Quốc hội thông qua ngày 26/6/2025, hiệu lực từ 01/01/2026.',
  },
  {
    title: 'Nghị định số 356/2025/NĐ-CP',
    note: 'Ban hành ngày 31/12/2025, hiệu lực từ 01/01/2026, thay thế Nghị định số 13/2023/NĐ-CP.',
  },
  {
    title: 'Nghị định số 392/2026/NĐ-CP',
    note: 'Ban hành ngày 20/10/2026, sửa đổi Nghị định số 356/2025/NĐ-CP từ 15/11/2026 về thủ tục hồ sơ đánh giá tác động.',
  },
  {
    title: 'Luật An ninh mạng số 116/2025/QH15',
    note: 'Quốc hội thông qua ngày 10/12/2025, hiệu lực từ 01/7/2026, thay thế Luật An ninh mạng 2018 và Luật An toàn thông tin mạng 2015.',
  },
  {
    title: 'Nghị định số 147/2024/NĐ-CP',
    note: 'Ban hành ngày 09/11/2024, hiệu lực từ 25/12/2024, về quản lý, cung cấp, sử dụng dịch vụ Internet và thông tin trên mạng.',
  },
  {
    title: 'Luật Giao dịch điện tử số 20/2023/QH15',
    note: 'Hiệu lực từ 01/7/2024.',
  },
  {
    title: 'Bộ luật Dân sự số 91/2015/QH13 và Luật Sở hữu trí tuệ (sửa đổi, bổ sung năm 2022)',
    note: 'Áp dụng cho quyền nhân thân, quyền tác giả và quyền liên quan.',
  },
];

/** Ngày của /security (trang có từ 25/11/2026). */
export const SECURITY_DOC_DATES = {
  effective: '25/11/2026',
  updated: '02/01/2027',
};
