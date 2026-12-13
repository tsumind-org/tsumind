import React, { useCallback, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Avatar, Button, Layout, MAIN_URL } from '@tsumind/ui';
import { isRole, ROLE_LABEL } from '@tsumind/types';

import Seo from '../../frontend-main/components/Seo';
import { Notice } from '../../frontend-main/components/AuthShell';
import { useLoader } from '../../frontend-main/lib/useLoader';
import type { Posture } from '../../frontend-main/lib/securityPosture';
import { post } from '../lib/accountApi';
import {
  SETTINGS_ITEMS,
  securityNeedsAttention,
  settingsHref,
  settingsPath,
  type SettingsKey,
} from '../lib/settingsNav';

/**
 * Khung chung của khu Cài đặt (TDD v2 mục 10.1, ST-01): thanh bên `nav aria-label="Cài đặt"` 8 mục + vùng nội dung có
 * đúng MỘT `h1`. Di động: thanh bên ẩn, trang con có nút "← Cài đặt" về `/settings` (danh sách mục).
 *
 * Gác phiên ở MỘT chỗ: nhánh đang tải / chưa đăng nhập vẽ ở đây và luôn mang `noindex` - trình thu thập KHÔNG BAO GIỜ
 * có phiên, nên hai nhánh này là thứ duy nhất nó thấy. Nội dung trang chỉ vẽ khi đã đăng nhập.
 *
 * Liên kết là `<a>` thường (không điều hướng phía client): `StickyBar` cảnh báo rời trang bằng `beforeunload`, chỉ phủ
 * được lần tải lại trang.
 */
type Props = {
  /** Mục đang mở; bỏ trống ở trang `/settings`. */
  active?: SettingsKey;
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
};

export default function SettingsLayout({ active, title, description, children }: Props) {
  const { data: session, status } = useSession();
  const [posture, setPosture] = useState<Posture | null>(null);
  const path = active ? settingsPath(active) : '/settings';

  const loadPosture = useCallback(async (signal?: AbortSignal) => {
    const { ok, data } = await post('security/posture');
    if (ok && !signal?.aborted) setPosture(data as unknown as Posture);
  }, []);
  useLoader(loadPosture, status === 'authenticated');

  if (status !== 'authenticated') {
    return (
      <Layout active="/settings">
        <Seo title={title} path={path} noindex />
        {status === 'loading' ? (
          <>
            <h1 className="sr-only">{title}</h1>
            <p className="text-sm text-fg-muted">Đang tải…</p>
          </>
        ) : (
          <div className="mx-auto max-w-md">
            <h1 className="mb-4 text-xl font-semibold text-fg">{title}</h1>
            <Notice kind="error">Bạn cần đăng nhập để mở trang này.</Notice>
            <Button as="a" href={`/login?callbackUrl=${path}`} className="mt-4 w-full">
              Đăng nhập
            </Button>
          </div>
        )}
      </Layout>
    );
  }

  const user = session?.user as { name?: string | null; role?: string } | undefined;
  const name = user?.name || '';
  const role = user?.role;
  const attention = securityNeedsAttention(posture);

  return (
    <Layout active="/settings">
      <Seo title={title} path={path} noindex />
      <div className="grid gap-8 md:grid-cols-[13.5rem_minmax(0,1fr)]">
        <aside className="hidden md:block">
          <div className="flex items-center gap-3 border-b border-line pb-4">
            <Avatar name={name} size={40} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-fg">@{name}</p>
              {isRole(role) && <p className="text-xs text-fg-muted">{ROLE_LABEL[role]}</p>}
            </div>
          </div>
          <nav aria-label="Cài đặt" className="mt-3">
            <ul className="flex flex-col gap-0.5">
              {SETTINGS_ITEMS.map((it) => {
                const current = it.key === active;
                return (
                  <li key={it.key}>
                    <a
                      href={settingsHref(it, MAIN_URL)}
                      aria-current={current ? 'page' : undefined}
                      className={`flex min-h-10 items-center justify-between gap-2 rounded-md px-3 text-sm transition-colors ${
                        current
                          ? 'bg-subtle font-semibold text-fg'
                          : 'text-fg-secondary hover:bg-hovered hover:text-fg'
                      }`}
                    >
                      <span>{it.label}</span>
                      {it.soon ? (
                        <span className="text-xs text-fg-muted">Sắp có</span>
                      ) : it.key === 'security' && attention ? (
                        <span
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-warning text-xs font-bold text-on-status"
                          title="Chưa bật lớp bảo vệ thứ hai"
                        >
                          !<span className="sr-only"> - chưa bật lớp bảo vệ thứ hai</span>
                        </span>
                      ) : null}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <div className="min-w-0">
          {active && (
            <a
              href="/settings"
              className="mb-4 inline-flex min-h-11 items-center text-sm text-fg-secondary hover:text-fg md:hidden"
            >
              ← Cài đặt
            </a>
          )}
          <h1 className="text-2xl font-semibold text-fg">{title}</h1>
          {description && <p className="mt-1 text-sm text-fg-muted">{description}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </Layout>
  );
}

/** Khối nội dung chuẩn của trang Cài đặt. */
export const Section = ({
  title,
  hint,
  id,
  tone,
  children,
}: {
  title: string;
  hint?: React.ReactNode;
  id?: string;
  tone?: 'danger';
  children: React.ReactNode;
}) => (
  <section
    id={id}
    className={`scroll-mt-24 rounded-lg border bg-surface p-5 sm:p-6 ${
      tone === 'danger' ? 'border-danger' : 'border-line'
    }`}
  >
    <h2 className={`text-base font-semibold ${tone === 'danger' ? 'text-danger' : 'text-fg'}`}>
      {title}
    </h2>
    {hint && <p className="mt-1 text-sm text-fg-muted">{hint}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

/** Mục chưa có API thật: vẽ "Sắp có" vô hiệu, không dữ liệu giả (PR-08, ST-06). */
export const ComingSoon = ({ children }: { children: React.ReactNode }) => (
  <div
    aria-disabled="true"
    className="rounded-lg border border-dashed border-line bg-surface p-5 text-sm text-fg-muted sm:p-6"
  >
    <span className="mb-2 inline-flex rounded-full bg-subtle px-2.5 py-1 text-xs font-medium text-fg-secondary">
      Sắp có
    </span>
    <div>{children}</div>
  </div>
);
