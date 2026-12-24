import React from 'react';
import { EmptyState } from '@tsumind/ui';

import { areaFor, gateFor } from '../lib/areas';
import { signIn, useViewer } from '../lib/session';
import { Layout } from './Layout';
import Seo from './Seo';

/**
 * Cổng giao diện của MỌI trang điều hành (IA-01, AD-01 - TDD v2 mục 5 + 11), gắn một lần ở `_app.tsx` theo bảng khu
 * `lib/areas.ts`. Thiếu quyền ⇒ trang con KHÔNG được gắn, nên không form nào hiện và không lời gọi API nào đi
 * (trước đây mỗi trang tự gác, 3/7 trang có màn "Không có quyền" - F-P1-02).
 *
 * Phiên đã có từ máy chủ (lib/ssr.ts) nên không có trạng thái chờ. Đây CHỈ là dọn giao diện: cổng quyền thật là
 * `requireAdmin`/`requireOwner` ở backend, đọc `User.role` trong DB, fail closed.
 */
export function RoleGate({ pathname, children }: { pathname: string; children: React.ReactNode }) {
  const viewer = useViewer();
  const gate = gateFor(pathname, viewer?.role);
  if (gate === 'ok') return <>{children}</>;
  const area = areaFor(pathname);
  const label = area?.label ?? 'Trạm điều hành';
  return (
    <Layout>
      <Seo title={label} noindex />
      {gate === 'unauthenticated' ? (
        <EmptyState
          headingAs="h1"
          icon="lock"
          title="Cần đăng nhập"
          explain="Đăng nhập bằng tài khoản TsuMIND có 2FA rồi quay lại trang này."
          action={{ label: 'Đăng nhập', onClick: signIn }}
          className="mx-auto max-w-md"
        />
      ) : (
        <EmptyState
          headingAs="h1"
          icon="lock"
          title="Không có quyền"
          explain={
            <>
              Khu &quot;{label}&quot; cần vai trò <span className="font-mono">{area?.min}</span> trở
              lên; tài khoản <span className="font-mono">{viewer?.username}</span> đang là{' '}
              <span className="font-mono">{viewer?.role}</span>. Vừa được cấp quyền thì đăng xuất
              rồi đăng nhập lại.
            </>
          }
          action={{ label: 'Về Tổng quan', href: '/' }}
          className="mx-auto max-w-md"
        />
      )}
    </Layout>
  );
}
