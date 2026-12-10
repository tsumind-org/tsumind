import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { signOut, useSession } from 'next-auth/react';
import { Button, CONSOLE_URL, ID_URL, MAIN_URL } from '@tsumind/ui';

import { AuthShell } from '../../frontend-main/components/AuthShell';
import { safeReturn } from '../../frontend-main/lib/safeNext';

/**
 * Đăng xuất từ một origin KHÔNG chạy NextAuth (console - CON1-a, menu avatar). Thay trang mặc định
 * `/api/auth/signout` của next-auth: trang đó tiếng Anh và không theo giao diện hệ (chỉ tiếng Việt - ADR-0021).
 *
 * Không tự đăng xuất khi mở (GET): một liên kết/ảnh nhúng ở site khác không được phép đăng xuất người dùng; chỉ nút
 * bấm mới gọi `signOut()` (POST kèm CSRF của next-auth). Đích quay về lọc như trang đăng nhập (`safeReturn`, ba
 * origin của hệ) - chống chuyển hướng mở.
 */
export default function SignOutPage() {
  const router = useRouter();
  const { data } = useSession();
  const [busy, setBusy] = useState(false);
  const next = safeReturn(
    router.query.callbackUrl,
    [MAIN_URL, CONSOLE_URL, ID_URL],
    `${MAIN_URL}/`
  );

  return (
    <AuthShell noindex title="Đăng xuất">
      <p className="mb-4 text-sm text-fg-secondary">
        {data?.user?.name ? (
          <>
            Đăng xuất tài khoản <span className="font-mono text-fg">{data.user.name}</span> khỏi
            tsumind.com, trạm điều hành và cổng tài khoản trên trình duyệt này?
          </>
        ) : (
          'Đăng xuất khỏi tsumind.com, trạm điều hành và cổng tài khoản trên trình duyệt này?'
        )}
      </p>
      <Button
        className="w-full"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void signOut({ callbackUrl: next });
        }}
      >
        {busy ? 'Đang đăng xuất…' : 'Đăng xuất'}
      </Button>
      <Button as="a" href={next} variant="secondary" className="mt-3 w-full">
        Quay lại
      </Button>
    </AuthShell>
  );
}
