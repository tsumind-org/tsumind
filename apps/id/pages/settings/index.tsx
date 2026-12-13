import React from 'react';

import SettingsLayout from '../../components/SettingsLayout';
import { MAIN_URL } from '@tsumind/ui';
import { SETTINGS_ITEMS, settingsHref } from '../../lib/settingsNav';

/**
 * `/settings` - danh sách mục (TDD v2 mục 10.1 "Di động: `/settings` là danh sách mục"). Cố ý là trang thật thay cho
 * chuyển hướng sang `/settings/profile` (ST-01): máy chủ không biết khổ màn hình, và chuyển hướng thì người dùng di động
 * bấm "← Cài đặt" sẽ bị đẩy ngược về Hồ sơ, không bao giờ thấy danh sách.
 */
export default function SettingsIndex() {
  return (
    <SettingsLayout
      title="Cài đặt"
      description="Quản lý hồ sơ, đăng nhập và quyền riêng tư của bạn."
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {SETTINGS_ITEMS.map((it) => (
          <li key={it.key}>
            <a
              href={settingsHref(it, MAIN_URL)}
              className="flex h-full min-h-11 flex-col rounded-lg border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-hovered"
            >
              <span className="flex items-center justify-between gap-2 text-sm font-semibold text-fg">
                {it.label}
                {it.soon && <span className="text-xs font-normal text-fg-muted">Sắp có</span>}
              </span>
              <span className="mt-1 text-sm text-fg-muted">{it.hint}</span>
            </a>
          </li>
        ))}
      </ul>
    </SettingsLayout>
  );
}
