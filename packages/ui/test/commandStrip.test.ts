import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { CommandStrip } from '../src/components/CommandStrip';

// DS-05 (UX3-c2): dải lệnh dùng chung - dấu nhắc trang trí ẩn với trình đọc màn hình, nút Chép có tên + vùng báo trạng thái.
const render = (props: React.ComponentProps<typeof CommandStrip>) =>
  renderToStaticMarkup(React.createElement(CommandStrip, props));

describe('CommandStrip', () => {
  test('dấu nhắc aria-hidden, nút Chép có tên truy cập và aria-live', () => {
    const html = render({ cmd: 'scoop install a', prompt: 'PS>', copyLabel: 'Sao chép lệnh A' });
    expect(html).toMatch(/aria-hidden="true"[^>]*>PS&gt;</);
    expect(html).toContain('aria-label="Sao chép lệnh A"');
    expect(html).toContain('aria-live="polite"');
  });

  test('display chỉ đổi phần hiện; title giữ nguyên lệnh khi cắt một dòng', () => {
    const html = render({
      cmd: 'a; scoop install b',
      display: '… scoop install b',
      copyLabel: 'x',
    });
    expect(html).toContain('title="a; scoop install b"');
    expect(html).toContain('>… scoop install b</code>');
  });

  test('wrap: xuống dòng, không title', () => {
    const html = render({ cmd: 'x', copyLabel: 'x', wrap: true });
    expect(html).toContain('whitespace-pre-wrap');
    expect(html).not.toContain('title=');
  });
});
