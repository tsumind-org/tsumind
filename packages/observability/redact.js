'use strict';
// Lọc dữ liệu cá nhân và bí mật khỏi báo động trước khi gửi ra ngoài (Telegram, thư).
// Bắt buộc theo ADR-0054 mục 2 điểm 3 của bộ quy ước. Dùng chung cho `notify.js` (Render)
// và Worker `canh-site-cron`, nên chỉ dùng JavaScript thuần, không API của Node.
// Nghi ngờ thì che: mất một chi tiết chẩn đoán còn hơn gửi nhầm. Bản đầy đủ nằm ở log máy chủ.

// Giá trị: chuỗi JSON lồng (\\"...\\"), chuỗi trong nháy, hoặc một từ.
const VALUE = '(?:\\\\"[^"\\\\]*\\\\"|"[^"]*"|\'[^\']*\'|`[^`]*`|[^\\s,;}\\])]+)';
const RULES = [
  // Tên đăng nhập và mật khẩu trong URL (chuỗi kết nối cơ sở dữ liệu); mật khẩu có thể chứa `/` và `@`.
  [/\b([a-z][a-z0-9+.-]{0,30}:\/\/)[^\s"'`]{1,300}@/gi, '$1[đã lọc]@'],
  // Token của bot Telegram nằm trong đường dẫn.
  [/\bbot\d+:[\w-]+/gi, 'bot[đã lọc]'],
  // Tham số truy vấn: email, mã đặt lại mật khẩu, từ khoá tìm kiếm.
  [/\?[^\s"'`)]+/g, '?[đã lọc]'],
  // Tiêu đề HTTP mang bí mật: bỏ tới hết dòng.
  [/\b(authorization|(?:set-)?cookie)\b(["']?\s*[:=]).*/gi, '$1$2 [đã lọc]'],
  [/\b(bearer|basic)\s+[\w.~+/=-]{8,}/gi, '$1 [đã lọc]'],
  // Node chép một đoạn thân yêu cầu vào lỗi JSON hỏng; Postgres chép cả hàng bị từ chối.
  [/(unexpected token|failing row contains).*/gi, '$1 [đã lọc]'],
  [/(?<![a-z])(code["']?\s*[:=]\s*["']?)\d{6,8}(?!\d)/gi, '$1[đã lọc]'],
  // Trường nhạy cảm dạng khoá: giá trị, kể cả trong JSON.
  [
    new RegExp(
      `((?:e-?mail|(?:password|token|secret|session)[\\w-]{0,30}|mat_?khau|phone|(?:display|full|user)_?name|api_?key|(?<![a-z])(?:pass|sid|ip(?:_?address)?|name|address))\\\\?["']?\\s*[:=]\\s*)${VALUE}`,
      'gi'
    ),
    '$1[đã lọc]',
  ],
  // Cơ sở dữ liệu nêu giá trị bị từ chối: `invalid input syntax for type uuid: "..."`, `Key (email)=(...)`.
  [/: "[^"]*"/g, ': "[đã lọc]"'],
  [/\)=\([^)]*\)/g, ')=([đã lọc])'],
  // Độ dài từng phần có trần: không trần thì `a@a@a@...` trong một URL làm máy chủ treo hàng chục giây.
  [
    /[^\s<>()[\]/"'`,;:=@]{1,64}(?:@|%40)[^\s<>()[\]/"'`,;:=@.]{1,63}(?:\.[^\s<>()[\]/"'`,;:=@.]{1,63}){1,8}/g,
    '[email]',
  ],
  [/\beyJ[\w-]+(?:\.[\w-]+){1,4}/g, '[mã]'],
  [/\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, '[mã]'],
  // IPv4 trước, để IPv6 dạng gói IPv4 (`::ffff:[IP]`) được dọn ở dòng sau.
  [/(?<![\d.])\d{1,3}(?:\.\d{1,3}){3}(?!\.?\d)/g, '[IP]'],
  [/(?<![\w:])(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}(?![\w:])/gi, '[IP]'],
  [
    /(?<![\w:])(?=[0-9a-f:]*[0-9a-f])[0-9a-f]{0,4}(?::[0-9a-f]{1,4}){0,6}::(?:[0-9a-f]{1,4}:?){0,7}(?![\w:])/gi,
    '[IP]',
  ],
  // Số điện thoại Việt Nam: 0 hoặc 84 rồi 9-10 chữ số, có thể ngắt bằng dấu cách, chấm, gạch, ngoặc.
  [/(?<!\d)(?:\+?84|0)(?:[\s.()-]{0,3}\d){9,10}(?!\d)/g, '[số điện thoại]'],
  // Chuỗi ngẫu nhiên dài có cả chữ và số: mã phiên, token, cuid. Tên migration có `_` nên không dính.
  [/(?<![A-Za-z0-9])(?=[A-Za-z]*\d)(?=\d*[A-Za-z])[A-Za-z0-9]{20,}(?![A-Za-z0-9])/g, '[mã]'],
  [/(?<![\w-])(?=[\w-]*\d)(?=[\w-]*[a-z])(?=[\w-]*[A-Z])[\w-]{24,}(?![\w-])/g, '[mã]'],
];

const MAX_IN = 16000;
const MAX_OUT = 3500; // tin Telegram tối đa 4096 ký tự, chừa chỗ cho phần khung

/** Che email, IP, mã phiên, token, số điện thoại và tham số truy vấn trong một chuỗi. */
function redact(value) {
  let s = String(value ?? '');
  if (s.length > MAX_IN) {
    // Bỏ cả từ dở dang ở chỗ cắt: nửa email thì không mẫu nào nhận ra.
    s = s.slice(0, MAX_IN);
    s = s.slice(0, Math.max(s.lastIndexOf(' '), s.lastIndexOf('\n'), 0));
  }
  for (const [re, to] of RULES) s = s.replace(re, to);
  return s.slice(0, MAX_OUT); // cắt SAU khi che
}

/**
 * Thông điệp lỗi nhiều dòng (Prisma in nguyên dữ liệu của lời gọi: tên, email, nội dung) chỉ giữ dòng cuối -
 * dòng nêu nguyên nhân. Mẫu chữ không nhận ra được họ tên, nên không gửi phần đó đi.
 */
function shortMessage(value) {
  const lines = String(value ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return redact(lines[lines.length - 1] || '');
}

/** Lỗi thành: thông điệp ngắn + tối đa 5 khung ngăn xếp, đã che. */
function redactError(error) {
  if (!error || typeof error !== 'object') return shortMessage(error);
  const frames = String(error.stack || '')
    .split('\n')
    .filter((l) => /^\s+at /.test(l))
    .slice(0, 5)
    .map(redact);
  return [`${redact(error.name || 'Error')}: ${shortMessage(error.message)}`, ...frames].join('\n');
}

module.exports = { redact, shortMessage, redactError };
