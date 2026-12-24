/**
 * Tám mục của khu Cài đặt (TDD v2 mục 10.1-10.2, ST-01). MỘT nguồn cho thanh bên, trang `/settings` (danh sách mục ở
 * di động), bảng đường `GATE_PATHS` của `proxy.ts` và chuyển hướng ở site chính - test `settingsNav.test.ts` canh.
 *
 * `soon`: mục chưa có API thật ⇒ trang vẽ "Sắp có" vô hiệu, không dữ liệu giả (PR-08, ST-06).
 */
import type { Posture } from '../../frontend-main/lib/securityPosture';

export type SettingsKey =
  | 'profile'
  | 'account'
  | 'security'
  | 'sessions'
  | 'notifications'
  | 'privacy'
  | 'activity'
  | 'connected';

/// `home: 'main'` = trang nằm ở tsumind.com (ADR-0008 repo), không phải cổng `id.`.
export type SettingsItem = {
  key: SettingsKey;
  label: string;
  hint: string;
  soon?: boolean;
  home?: 'main';
};

export const SETTINGS_ITEMS: readonly SettingsItem[] = [
  {
    key: 'profile',
    label: 'Hồ sơ',
    hint: 'Tên hiển thị và giới thiệu công khai',
    home: 'main',
  },
  { key: 'account', label: 'Tài khoản', hint: 'Email, xác minh, tên đăng nhập, vai trò' },
  { key: 'security', label: 'Bảo mật', hint: 'Mật khẩu, passkey, xác thực hai bước' },
  { key: 'sessions', label: 'Phiên & thiết bị', hint: 'Đăng xuất khỏi mọi thiết bị khác' },
  { key: 'notifications', label: 'Thông báo', hint: 'Thư và thông báo bạn nhận', soon: true },
  { key: 'privacy', label: 'Quyền riêng tư', hint: 'Tải dữ liệu, vô hiệu hoá hoặc xoá tài khoản' },
  { key: 'activity', label: 'Hoạt động', hint: 'Nhật ký sự kiện bảo mật của bạn' },
  { key: 'connected', label: 'Ứng dụng kết nối', hint: 'Ứng dụng đã được bạn cấp quyền' },
];

export const settingsPath = (key: SettingsKey) => `/settings/${key}`;

/// Liên kết của một mục: tương đối trong cổng, hoặc tuyệt đối về tsumind.com cho mục `home: 'main'`.
export const settingsHref = (it: SettingsItem, mainUrl: string) =>
  it.home === 'main' ? `${mainUrl}${settingsPath(it.key)}` : settingsPath(it.key);

/** Dấu "!" ở Bảo mật khi tài khoản chưa có lớp bảo vệ thứ hai nào - không TOTP, không passkey (TDD 10.1). */
export const securityNeedsAttention = (p: Posture | null) => !!p && !p.totp && p.passkeys === 0;
