import { readFileSync } from 'fs';
import { join } from 'path';

/*
 * Sự cố 12/12/2026: bấm biểu tượng 3 gạch ở màn hẹp chỉ hiện ngăn kéo cao 64px với chữ "Menu", mất hết mục.
 * Nguyên nhân: Drawer được vẽ BÊN TRONG `SiteHeader` (`backdrop-blur-md` ⇒ `backdrop-filter` tạo khối chứa cho phần tử
 * `fixed`), nên `fixed inset-0` chỉ phủ đúng chiều cao thanh header. Lỗi này chỉ lộ ở trình duyệt thật - test render
 * chuỗi không thấy - nên canh bằng quét NGUỒN: Drawer phải vẽ ra `document.body` bằng portal.
 */
const read = (p: string) => readFileSync(join(__dirname, '..', 'src', p), 'utf8');

describe('Drawer vẽ ra document.body (menu di động)', () => {
  const drawer = read('components/Drawer.tsx');

  it('dùng createPortal tới document.body', () => {
    expect(drawer).toMatch(/import \{ createPortal \} from 'react-dom'/);
    expect(drawer).toMatch(/createPortal\(node, document\.body\)/);
  });

  it('header vẫn có backdrop-blur (lý do phải portal) và Drawer nằm trong header', () => {
    const header = read('components/SiteHeader.tsx');
    expect(header).toMatch(/tsu-site-header[^"]*backdrop-blur/);
    expect(header).toMatch(/<Drawer /);
  });
});
