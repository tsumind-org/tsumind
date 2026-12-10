#!/usr/bin/env node
'use strict';
/**
 * eco:logo-kiem - dò logo app/game còn NỀN Ô (ECO-a0, chủ dự án 10/12/2026: logo trên thẻ trang chủ và /apps
 * KHÔNG nền). Quy tắc toàn hệ: phiếu HD-0092 (bộ quy ước).
 *
 *   npm run eco:logo-kiem
 *
 * Một logo bị coi là "còn nền" khi:
 *   - 4 góc ĐỀU đục (ảnh vuông nền đặc), hoặc
 *   - 4 điểm giữa cạnh (cách mép 3%) ĐỀU đục VÀ phủ đục >= 85% diện tích (ô bo góc: góc trong suốt nhưng
 *     phần còn lại là một mảng nền đặc - kiểu sáu trò chơi + TsuTramon trước ECO-a0).
 * Đo ở 128px (cỡ tệp ở public/eco), SVG rasterize cùng cỡ. Logo nền trong suốt thật hiếm khi chạm đủ 4 cạnh
 * VÀ phủ kín 85% - đo 10/12/2026: logo trong suốt cao nhất phủ 65% (Quly Thu Chi), ô nền thấp nhất 95%.
 *
 * Test `apps/frontend-main/test/ecoLogoTransparent.test.ts` gọi `kiem()` nên cổng này chạy trong CI.
 * Sửa logo còn nền: `packages/brand/build-eco-icons.js` mode 'cut-bg' (hoặc nguồn trong suốt từ repo sản phẩm).
 */
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'apps', 'frontend-main', 'public', 'eco');
const SIZE = 128;
const OPAQUE = 200;
const COVER_MAX = 0.85;

async function doLogo(sharp, file) {
  const { data, info } = await sharp(file, { density: 72 })
    .resize(SIZE, SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;
  const a = (fx, fy) => data[(Math.round(fy * (H - 1)) * W + Math.round(fx * (W - 1))) * 4 + 3];
  const corners = [a(0.02, 0.02), a(0.98, 0.02), a(0.02, 0.98), a(0.98, 0.98)];
  const mids = [a(0.5, 0.03), a(0.5, 0.97), a(0.03, 0.5), a(0.97, 0.5)];
  let solid = 0;
  for (let i = 0; i < W * H; i++) if (data[i * 4 + 3] > OPAQUE) solid++;
  const cover = solid / (W * H);
  const allOpaque = (v) => v.every((x) => x > OPAQUE);
  const reason = allOpaque(corners)
    ? 'nền vuông đặc (4 góc đục)'
    : allOpaque(mids) && cover >= COVER_MAX
      ? `ô nền bo góc (4 cạnh đục, phủ ${Math.round(cover * 100)}%)`
      : null;
  return { file: path.basename(file), cover, reason };
}

/** Trả danh sách mọi logo kèm `reason` (null = không nền). */
async function kiem(dir = DIR) {
  const sharp = require('sharp');
  const files = fs
    .readdirSync(dir)
    .filter((f) => /\.(webp|png|svg)$/.test(f))
    .sort();
  const out = [];
  for (const f of files) out.push(await doLogo(sharp, path.join(dir, f)));
  return out;
}

module.exports = { kiem };

if (require.main === module) {
  kiem()
    .then((rows) => {
      const bad = rows.filter((r) => r.reason);
      for (const r of rows)
        console.log(
          `${r.reason ? '✗' : '✓'} ${r.file.padEnd(36)} ${r.reason || `phủ ${Math.round(r.cover * 100)}%`}`
        );
      if (bad.length) {
        console.error(`\n${bad.length} logo còn nền - xem đầu tệp scripts/eco-logo-kiem.js`);
        process.exit(1);
      }
      console.log(`\n${rows.length} logo, không logo nào còn nền.`);
    })
    .catch((e) => {
      console.error(e);
      process.exit(2);
    });
}
