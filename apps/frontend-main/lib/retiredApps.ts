// Ứng dụng đã bỏ tài khoản TsuMIND: thông báo trước khi máy chủ ngừng đăng nhập và xoá dữ liệu gắn với nó.
// Ngày phải khớp `retireAt` ở `services/auth-service/src/retiredClients.ts` (test canh).
// Xoá xong thì gỡ cả dòng ở đây; giữ dòng ở máy chủ để ứng dụng không được bật lại.
export type RetiredApp = { clientId: string; name: string; date: string };

export const RETIRED_APPS: RetiredApp[] = [
  { clientId: 'tsudisk', name: 'TsuDisk', date: '25/01/2027' },
  { clientId: 'sounddb', name: 'Sound Db', date: '25/01/2027' },
];

export const retiredAppNotice = (a: RetiredApp) =>
  `${a.name} không còn dùng tài khoản TsuMIND. Từ ngày ${a.date}, chúng tôi ngừng đăng nhập từ ${a.name} bản cũ và xoá quyền truy cập, mã cài đặt gắn với ứng dụng này. Tài khoản của bạn và các ứng dụng khác không thay đổi.`;
