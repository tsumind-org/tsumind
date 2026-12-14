import React from 'react';
import { Button, Input } from '@tsumind/ui';

// Lối thoát dưới trang lỗi (PG-13, UX3-c): ô tìm + vài đích phổ biến, thay cho câu "thử tìm kiếm" mà không có ô nào.
// Ô tìm là biểu mẫu GET thuần tới `/search?q=` - chạy cả khi JavaScript chưa nạp, không gửi dữ liệu đi đâu khác.
// Dùng chung cho `404.tsx` và `_error.tsx`; không chạm mã trạng thái (503 + `Retry-After` vẫn do `_error` quyết).
const LINKS: Array<[label: string, href: string]> = [
  ['Ứng dụng', '/apps'],
  ['Blog', '/blog'],
  ['Tài liệu', '/docs'],
  ['Trang chủ', '/'],
];

export default function ErrorHelp() {
  return (
    <div className="mx-auto mb-16 max-w-md">
      <form action="/search" method="get" role="search" className="flex items-end gap-2">
        <Input
          name="q"
          type="search"
          label="Tìm trên TsuMIND"
          placeholder="Tên ứng dụng, bài viết, tài liệu..."
          className="flex-1"
          autoComplete="off"
        />
        <Button type="submit" variant="secondary">
          Tìm
        </Button>
      </form>
      <nav aria-label="Đi tới" className="mt-6">
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
          {LINKS.map(([label, href]) => (
            <li key={href}>
              <a
                href={href}
                className="text-fg-secondary underline-offset-4 hover:text-fg hover:underline"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
