import { readFileSync } from 'fs';
import { join } from 'path';
import { ECOSYSTEM_APPS } from '../../../packages/ui/src/lib/ecosystem';
import { PRODUCT_PRIMARY } from '../../../packages/ui/src/lib/productAccents.generated';

/**
 * Bản sắc TsuMIND theo tsumind-standards v5.0.0 (phiếu 20261121-STD50, PR 2): bố cục `cong`, hoạ
 * tiết `quang-sang`, dải màu sản phẩm ở thẻ /apps.
 *
 * Canh bằng quét NGUỒN: hoạ tiết hay bố cục trôi khỏi chuẩn không làm test hành vi nào đỏ - trang
 * vẫn 200, chỉ là "nhìn khác". Các điều kiện ở đây là ràng buộc CỨNG của DESIGN_SYSTEM.md mục 1.2.
 */
const ROOT = join(__dirname, '..');
const REPO = join(ROOT, '..', '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const product = JSON.parse(
  readFileSync(join(REPO, '.standards/tokens/products/tsumind.json'), 'utf8')
) as { layout: string; motif: string };

/** Thân một luật CSS (khối đầu tiên khớp bộ chọn chính xác). */
function rule(css: string, selector: string): string {
  const i = css.indexOf(`${selector} {`);
  if (i < 0) throw new Error(`thiếu luật ${selector}`);
  return css.slice(i, css.indexOf('}', i));
}

describe('bản sắc TsuMIND - bố cục cong + hoạ tiết quang-sang', () => {
  const css = read('styles/globals.css');
  const home = read('pages/index.tsx');

  it('tsumind.json vẫn khai cong + quang-sang (đổi ở bộ quy ước ⇒ phải dựng lại trang chủ)', () => {
    expect(product.layout).toBe('cong');
    expect(product.motif).toBe('quang-sang');
  });

  // 25/11/2026: chủ dự án dời lưới thẻ danh mục từ trang chủ sang ĐẦU /apps (trang chủ gọn).
  // Lệch bố cục `cong` của bộ quy ước - đề xuất đẩy ngược ở phiếu 20261125-UX2.
  it('hero trang chủ nằm trên hoạ tiết quang-sang, không hiệu ứng ẩn, rồi tới thẳng sản phẩm', () => {
    expect(home).toMatch(/data-layout="cong"/);
    expect(home).toMatch(/className="tsu-quang-sang"/);
    const hero = home.indexOf('data-layout="cong"');
    const products = home.indexOf('id="he-sinh-thai"');
    expect(hero).toBeGreaterThan(0);
    expect(products).toBeGreaterThan(hero);
    // Khối màn đầu không được bắt đầu ở opacity 0 (nháy mỗi lần tải trang).
    expect(home.slice(hero, home.indexOf('</section>', hero))).not.toMatch(/animate-fade|reveal/);
  });

  // 17/12/2026: tiêu đề "Sản phẩm của TsuMIND" + "Xem tất cả" cuộn mất ở scrollY 300 dù lưới thẻ còn trên màn hình.
  it('thanh tiêu đề khối Sản phẩm ghim dưới header (sticky, thấp hơn header z-40), chỉ trong khối của nó', () => {
    const at = home.indexOf('data-sticky-heading');
    expect(at).toBeGreaterThan(home.indexOf('id="he-sinh-thai"'));
    expect(home.slice(at, at + 400)).toMatch(/Sản phẩm của TsuMIND/);
    // Cha là <section id="he-sinh-thai"> (đóng sau lưới thẻ) ⇒ sticky tự nhả ở hết khối.
    const css = read('styles/globals.css');
    const rule = css.slice(
      css.indexOf('.tsu-sticky-heading {'),
      css.indexOf('.tsu-sticky-heading > div')
    );
    expect(rule).toMatch(/position:\s*sticky/);
    expect(rule).toMatch(/top:\s*4\.0625rem/); // 64 px header + 1 px viền
    expect(rule).toMatch(/z-index:\s*30/); // dưới header z-40
  });

  it('lưới danh mục nằm ở đầu /apps, nhiều cột ở màn rộng, thẻ nhóm là nút lọc', () => {
    const apps = read('pages/apps.tsx');
    expect(apps.indexOf('<CategoryTiles')).toBeGreaterThan(0);
    expect(apps.indexOf('<CategoryTiles')).toBeLessThan(apps.indexOf('role="search"'));
    const tiles = read('components/CategoryTiles.tsx');
    expect(tiles).toMatch(/lg:grid-cols-[4-9]/);
    expect(tiles).toMatch(/aria-pressed=\{on\}/);
    // Hàng chip nhóm trong thanh lọc đã gỡ (trùng chức năng với thẻ nhóm).
    expect(apps).not.toMatch(/CATEGORIES\.map/);
  });

  it('quang-sang vẽ bằng glow/accent của sản phẩm, phủ ≤ 15%, TĨNH', () => {
    const body = rule(css, '.tsu-quang-sang') + rule(css, '.tsu-quang-sang::after');
    expect(body).toMatch(/var\(--glow\)/);
    expect(body).toMatch(/var\(--accent\)/);
    // Không mã màu cứng: màu chỉ đến từ token của sản phẩm (#000 của mask chỉ là kênh alpha).
    const paint = body.replace(/^\s*(-webkit-)?mask-image:.*$/gm, '');
    expect(paint).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    for (const m of body.matchAll(/color-mix\(in srgb, var\(--accent\) (\d+)%/g))
      expect(Number(m[1])).toBeLessThanOrEqual(15);
    expect(body).not.toMatch(/animation|transition/);
  });

  it('og-image sinh từ tsumind.json, cùng hoạ tiết, trần 15%', () => {
    const src = readFileSync(join(REPO, 'packages/brand/build-assets.js'), 'utf8');
    expect(src).toMatch(/tokens', 'products', 'tsumind\.json'/);
    expect(src).toMatch(/motif !== 'quang-sang'/);
    expect(src).toMatch(/Math\.min\(Number\(m\[4\]\), 0\.15\)/);
  });

  // 25/11/2026: dải màu 3px trên đầu thẻ đã gỡ (chủ dự án) - màu sản phẩm chỉ còn ở viền khi rê.
  it('thẻ /apps mang màu sản phẩm theo chế độ ở viền khi rê, không dải trên đầu thẻ', () => {
    expect(css).not.toMatch(/\.tsu-sp-accent::before/);
    expect(css).toMatch(/\.tsu-sp-accent:hover,\s*\.tsu-sp-accent:focus-within \{[^}]*var\(--sp\)/);
    expect(rule(css, '.tsu-sp-accent')).toMatch(/--sp: var\(--sp-dark\)/);
    expect(rule(css, "[data-theme='light'] .tsu-sp-accent")).toMatch(/--sp: var\(--sp-light\)/);
    expect(css).not.toMatch(/\.tsu-sp-accent\s*\{[^}]*box-shadow/);
    expect(read('components/EcoAppCard.tsx')).toMatch(/PRODUCT_PRIMARY\[id\]/);
  });

  // `lich` trong danh bạ, `tsulich` trong token: lệch id thì thẻ mất màu mà không gì đỏ (23/12/2026).
  // App không cần màu riêng (chủ dự án 24/12/2026): thêm mã vào đây là đủ, thẻ dùng màu chung của TsuMIND.
  const DUNG_MAU_CHUNG = ['tsu2015'];
  it('mọi app trong danh bạ tra ra màu, hoặc khai rõ là dùng màu chung', () => {
    const thieu = ECOSYSTEM_APPS.filter(
      ({ id }) => !(PRODUCT_PRIMARY[id] ?? PRODUCT_PRIMARY[`tsu${id}`])
    ).map((a) => a.id);
    expect(thieu).toEqual(DUNG_MAU_CHUNG);
  });
});
