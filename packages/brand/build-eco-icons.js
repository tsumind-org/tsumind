#!/usr/bin/env node
'use strict';
/**
 * Lấy LOGO THẬT của từng app trong hệ sinh thái về tsumind.com.
 *
 *   node packages/brand/build-eco-icons.js            # mọi sản phẩm
 *   node packages/brand/build-eco-icons.js game-nuicam3d  # chỉ vài id
 *
 * Vì sao tự lưu chứ không nhúng thẳng URL của website app: CSP `img-src` của
 * tsumind.com chỉ cho 'self' (và nên giữ vậy - một site con hỏng/bị chiếm không
 * được phép vẽ lên trang chủ). Vì vậy logo được tải về, chuẩn hoá thành WebP
 * vuông 128px (hiển thị 48px, đủ cho màn 2x-2.5x) và commit vào
 * `apps/frontend-main/public/eco/<id>.webp`.
 *
 * Hai loại nguồn:
 *   - URL `https://...` - logo đang chạy trên website của app (nguồn sự thật khi
 *     app đã tự phát hành logo của nó);
 *   - tệp trong `source/eco/` - logo chủ dự án giao trực tiếp, CHƯA lên website app.
 *     Khi repo app đã dùng logo đó trên website của nó, đổi dòng sang URL và xoá tệp
 *     (cwico, SWICO, TsuContact đã chuyển 13/11/2026 - tsucwico#68, tsuswico#18,
 *     contact#23; bản trên website đã xử lý nền, nên dùng 'as-is').
 *
 * `mode` quyết định cách xử lý ảnh gốc:
 *   - 'as-is'  : giữ nguyên, chỉ đặt vào khung vuông (logo đã nền trong suốt);
 *   - 'tile'   : logo vẽ sẵn trên NỀN ĐẶC (ô app) - cắt vuông chính giữa, bo góc 22%
 *                như biểu tượng ứng dụng. KHÔNG xoá nền: nét trắng sẽ mất trên nền Sáng;
 *   - 'no-white': xoá nền TRẮNG bằng flood fill từ mép ảnh (lòng logo khép kín giữ
 *                nguyên), làm mềm biên + khử nhân với trắng, cắt sát rồi đặt vào khung vuông.
 *   - 'mark-tile': logo dạng "biểu tượng + chữ" trên nền đặc (sáu trò chơi, chủ dự án giao
 *                13/11/2026). Tìm khung bao của BIỂU TƯỢNG trong vùng `region` (tỉ lệ
 *                [x0, y0, x1, y1] của ảnh - loại dòng chữ tên game, không đọc được ở 48px,
 *                và dấu ✦ của công cụ tạo ảnh ở góc), cắt sát rồi đặt giữa ô vuông nền đặc
 *                cùng màu nền gốc (đệm 14% mỗi cạnh), bo góc 22% như biểu tượng ứng dụng.
 *                KHÔNG xoá nền: nét trắng (Xin Chào Núi Cấm, Luyện Gõ Phím) biến mất trên
 *                nền Sáng, chim đen (Chú Chim Vỗ Cánh) biến mất trên nền Tối - ô nền đặc
 *                là cách DUY NHẤT để cả sáu đọc được ở cả hai chế độ.
 *
 * Chạy lại khi một app đổi logo - script in SHA-256 của tệp nguồn để ghi vào nhật
 * ký phiên.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let sharp;
try {
  sharp = require('sharp');
} catch (e) {
  console.error('Thiếu `sharp`. Chạy: npm i --no-save sharp');
  process.exit(1);
}

const OUT = path.join(__dirname, '..', '..', 'apps', 'frontend-main', 'public', 'eco');
const SIZE = 128;

/** id (khớp `EcoApp.id`) → URL logo trên website CHÍNH THỨC của app. */
const SOURCES = {
  // WEB-0023 (10/12/2026, HD-0119): website phục vụ chú cú viền trắng nền trong suốt - không bo góc (cắt tai cú).
  trafficmonitor: { src: 'https://tramon.tsumind.com/brand/logo-tsutramon.png' },
  // WEB-0032 (12/12/2026): TsuSwico đổi sang chú cú xanh nền trong suốt (raster, vector hoá làm mất chi tiết) - một bản cho cả Sáng/Tối.
  swico: { src: 'https://swico.tsumind.com/brand/logo-swico-512.png' },
  lotus: { src: 'https://lotus.tsumind.com/android-chrome-512x512.png' },
  compass: { src: 'https://compass.tsumind.com/icon-512.png' },
  cwico: { src: 'https://cwico.tsumind.com/brand/logo-cwico.png' },
  // WEB-0053 (25/12/2026): Quly Thu Chi có logo không ô nền, nền Tối và nền Sáng là hai tệp riêng.
  // TsuSwico, TsuDisk, Sound dB, TsuContact (logo trên ô nền tối) chuyển sang SVG xoá nền 24/11/2026:
  // `build-vector-marks.js`.
  qulythuchi: { src: 'https://qulythuchi.tsumind.com/brand/logo-qulythuchi.png' },
  'qulythuchi-light': { src: 'https://qulythuchi.tsumind.com/brand/logo-qulythuchi-light.png' },
  // Phiếu WEB-0003 + WEB-0011 (08/12/2026): TsuScan có logo riêng (cú + tia quét) nhưng scan.tsumind.com CHƯA lên mạng ⇒
  // dùng tệp gốc = `assets/brand/dist/app-icon/tsuscan-app-icon-squircle-512.png` ở `main` repo tsuscan (ô navy bo góc sẵn,
  // góc trong suốt, đọc rõ ở cả Sáng/Tối). Website lên ⇒ đổi sang URL của nó và xoá tệp.
  // ECO-a0 (10/12/2026): dùng DẤU nền trong suốt repo tsuscan đã dựng sẵn (`assets/brand/dist/logo/tsuscan-mark-512.png`
  // ở `main`), thay ô navy bo góc. Website lên ⇒ đổi sang URL của nó và xoá tệp.
  scan: { src: 'source/eco/scan.png' },
  // ECO-a0 (chủ dự án 10/12/2026: logo KHÔNG nền trên thẻ): sáu trò chơi chỉ phục vụ ô nền đặc
  // bo góc ⇒ 'cut-bg' xoá ô ở kích thước gốc 512px; bản Sáng/Tối riêng khi nét chìm vào nền trang. Repo sản
  // phẩm có dấu trong suốt (phiếu HD-0092 + LO gửi từng repo) ⇒ đổi sang URL đó, bỏ 'cut-bg'.
  // 29/12/2026: năm địa chỉ /brand/mark-512.png dưới đây không còn trả ảnh (301 sang game.tsumind.com). Trước khi chạy lại, lấy
  // logo 512px từ repo game; logo WebP đang dùng trong /eco/ không bị ảnh hưởng.
  'game-xin-chao-nui-cam': {
    src: 'https://xin-chao-nui-cam.tsumind.com/brand/mark-512.png',
    mode: 'cut-bg',
  },
  'game-chu-chim-vo-canh': {
    src: 'https://chu-chim-vo-canh.tsumind.com/brand/mark-512.png',
    mode: 'cut-bg',
  },
  'game-lat-manh-ghep': {
    src: 'https://lat-manh-ghep.tsumind.com/brand/mark-512.png',
    mode: 'cut-bg',
  },
  'game-noi-hinh-giong-nhau': {
    src: 'https://noi-hinh-giong-nhau.tsumind.com/brand/mark-512.png',
    mode: 'cut-bg',
  },
  'game-luyen-go-phim': {
    src: 'https://luyen-go-phim.tsumind.com/brand/mark-512.png',
    mode: 'cut-bg',
  },
  // 01/01/2027: `brand/nguon/logo-goc.svg` của repo game, bỏ ô nền trời, cắt khung, bo góc núi; bản Sáng đổi viên trắng sang xanh nền gốc.
  'game-hop-nhat-hinh-tron': { src: 'source/eco/game-hop-nhat-hinh-tron.svg' },
  'game-hop-nhat-hinh-tron-light': { src: 'source/eco/game-hop-nhat-hinh-tron-light.svg' },
  // nuicam3d vẫn dùng tệp gốc (biểu tượng + chữ) tới khi website của nó có /brand/mark-512.png.
  'game-nuicam3d': {
    src: 'source/eco/game-nuicam3d.png',
    mode: 'cut-bg',
    region: [0.12, 0.08, 0.88, 0.585],
  },
};

/** Ô app: cắt vuông chính giữa rồi bo góc (mặt nạ SVG), cạnh ra = SIZE * 4 để thu nhỏ mượt. */
async function tile(buf) {
  const m = await sharp(buf).metadata();
  const side = Math.min(m.width, m.height);
  const big = SIZE * 4;
  const sq = await sharp(buf)
    .extract({
      left: Math.floor((m.width - side) / 2),
      top: Math.floor((m.height - side) / 2),
      width: side,
      height: side,
    })
    .resize(big, big, { kernel: 'lanczos3' })
    .png()
    .toBuffer();
  const r = Math.round(big * 0.22);
  const mask = Buffer.from(
    `<svg width="${big}" height="${big}"><rect width="${big}" height="${big}" rx="${r}" ry="${r}"/></svg>`
  );
  return sharp(sq)
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

/**
 * Ô biểu tượng từ logo "biểu tượng + chữ" trên nền đặc - xem mode 'mark-tile' ở đầu tệp.
 * Nền = trung vị 4 góc ảnh; điểm thuộc biểu tượng = lệch khỏi nền > 60 (tổng 3 kênh).
 */
async function markTile(buf, region) {
  const { data, info } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const at = (x, y) => {
    const i = (y * W + x) * 3;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const corners = [at(2, 2), at(W - 3, 2), at(2, H - 3), at(W - 3, H - 3)];
  const bg = [0, 1, 2].map((c) => corners.map((p) => p[c]).sort((a, b) => a - b)[1]);
  const [rx0, ry0, rx1, ry1] = region;
  let x0 = W,
    y0 = H,
    x1 = -1,
    y1 = -1;
  for (let y = Math.floor(ry0 * H); y < Math.ceil(ry1 * H); y++) {
    for (let x = Math.floor(rx0 * W); x < Math.ceil(rx1 * W); x++) {
      const p = at(x, y);
      if (Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]) > 60) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) throw new Error('mark-tile: không thấy biểu tượng trong vùng đã khai');
  // Cắt SÁT biểu tượng rồi đặt giữa một ô nền đặc cùng màu nền gốc. Không cắt ô vuông
  // thẳng từ ảnh gốc: biểu tượng bề ngang lớn (Xin Chào Núi Cấm) kéo ô vuông lấn xuống
  // dòng chữ tên game bên dưới.
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const side = Math.round(Math.max(w, h) / (1 - 2 * 0.14));
  const mark = await sharp(buf)
    .removeAlpha()
    .extract({ left: x0, top: y0, width: w, height: h })
    .png()
    .toBuffer();
  const ext = await sharp({
    create: {
      width: side,
      height: side,
      channels: 3,
      background: { r: bg[0], g: bg[1], b: bg[2] },
    },
  })
    .composite([{ input: mark, left: Math.round((side - w) / 2), top: Math.round((side - h) / 2) }])
    .png()
    .toBuffer();
  return tile(ext);
}

/** Xoá nền trắng nối liền mép ảnh; giữ mọi mảng trắng nằm TRONG logo. */
async function noWhite(buf, { inner = 12, outer = 40 } = {}) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const C = 4;
  // "Độ lệch khỏi trắng" = 255 - kênh NHỎ nhất (màu bão hoà hay tối đều lệch nhiều).
  const dev = (p) => 255 - Math.min(data[p * C], data[p * C + 1], data[p * C + 2]);
  const bg = new Uint8Array(W * H);
  const st = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const p = y * W + x;
    if (bg[p] || dev(p) > outer) return;
    bg[p] = 1;
    st.push(x, y);
  };
  for (let x = 0; x < W; x++) {
    push(x, 0);
    push(x, H - 1);
  }
  for (let y = 0; y < H; y++) {
    push(0, y);
    push(W - 1, y);
  }
  while (st.length) {
    const y = st.pop();
    const x = st.pop();
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  for (let p = 0; p < W * H; p++) {
    if (!bg[p]) continue;
    const d = dev(p);
    const a = d <= inner ? 0 : Math.round(((d - inner) / (outer - inner)) * 255);
    if (a > 0 && a < 255) {
      // Khử nhân với nền trắng: obs = a*c + (1-a)*255  ⇒  c = (obs - (1-a)*255) / a.
      const k = a / 255;
      for (let c = 0; c < 3; c++) {
        const v = (data[p * C + c] - (1 - k) * 255) / k;
        data[p * C + c] = Math.max(0, Math.min(255, Math.round(v)));
      }
    }
    data[p * C + 3] = a;
  }
  const png = await sharp(data, { raw: { width: W, height: H, channels: C } })
    .png()
    .toBuffer();
  return sharp(png).trim({ threshold: 1 }).png().toBuffer();
}

/**
 * Mode 'cut-bg' (ECO-a0, chủ dự án 10/12/2026: logo KHÔNG nền trên thẻ): xoá NỀN Ô của logo vẽ sẵn trên ô
 * bo góc (sáu trò chơi) ở KÍCH THƯỚC GỐC rồi mới thu nhỏ - không phóng to.
 * Nền = vùng lan từ MÉP ô (điểm đục giáp điểm trong suốt hoặc mép ảnh), mỗi bước chỉ sang điểm lệch màu
 * <= `local` so với điểm kề (đi được theo nền chuyển sắc) và <= `global` so với màu nền trung vị. Lòng logo
 * khép kín giữ nguyên. Viền một điểm ảnh: alpha theo độ lệch khỏi nền kề + khử nhân màu nền (khử răng cưa).
 * `region` [x0,y0,x1,y1] (tỉ lệ) cắt trước vùng biểu tượng - bỏ dòng chữ tên game (Núi Cấm 3D).
 * Trả { png, bg } - `bg` là màu nền gốc, dùng cho bản đổi màu theo chế độ (`variants`).
 */
async function cutBg(buf, { region, local = 22, global = 150, feather = 90 } = {}) {
  let img = sharp(buf).ensureAlpha();
  if (region) {
    const m = await sharp(buf).metadata();
    const [rx0, ry0, rx1, ry1] = region;
    img = img.extract({
      left: Math.floor(rx0 * m.width),
      top: Math.floor(ry0 * m.height),
      width: Math.floor((rx1 - rx0) * m.width),
      height: Math.floor((ry1 - ry0) * m.height),
    });
  }
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const N = W * H;
  const op = (p) => data[p * 4 + 3] >= 128;
  const dist = (p, c) =>
    Math.abs(data[p * 4] - c[0]) +
    Math.abs(data[p * 4 + 1] - c[1]) +
    Math.abs(data[p * 4 + 2] - c[2]);
  const near = (p) => {
    const x = p % W;
    return [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W].filter(
      (q) => q >= 0 && q < N
    );
  };
  const seeds = [];
  for (let p = 0; p < N; p++) {
    if (!op(p)) continue;
    const x = p % W;
    const y = (p - x) / W;
    const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1 || near(p).some((q) => !op(q));
    if (edge) seeds.push(p);
  }
  if (!seeds.length) throw new Error('cut-bg: không thấy ô nền');
  const bg = [0, 1, 2].map((c) => {
    const v = seeds.map((p) => data[p * 4 + c]).sort((a, b) => a - b);
    return v[v.length >> 1];
  });
  const isBg = new Uint8Array(N);
  const st = [];
  for (const p of seeds) {
    if (dist(p, bg) <= global) {
      isBg[p] = 1;
      st.push(p);
    }
  }
  while (st.length) {
    const p = st.pop();
    const c = [data[p * 4], data[p * 4 + 1], data[p * 4 + 2]];
    for (const q of near(p)) {
      if (isBg[q] || !op(q)) continue;
      if (dist(q, c) <= local && dist(q, bg) <= global) {
        isBg[q] = 1;
        st.push(q);
      }
    }
  }
  const out = Buffer.from(data);
  for (let p = 0; p < N; p++) {
    if (isBg[p] || !op(p)) {
      out[p * 4 + 3] = 0;
      continue;
    }
    // Viền: điểm logo giáp nền ⇒ alpha theo độ lệch khỏi trung bình nền kề, khử nhân màu nền đó.
    const nb = near(p).filter((q) => isBg[q]);
    if (!nb.length) continue;
    const lb = [0, 1, 2].map((c) => nb.reduce((s, q) => s + data[q * 4 + c], 0) / nb.length);
    const k = Math.min(1, dist(p, lb) / feather);
    if (k >= 1) continue;
    if (k < 0.08) {
      out[p * 4 + 3] = 0;
      continue;
    }
    for (let c = 0; c < 3; c++) {
      const v = (data[p * 4 + c] - (1 - k) * lb[c]) / k;
      out[p * 4 + c] = Math.max(0, Math.min(255, Math.round(v)));
    }
    out[p * 4 + 3] = Math.round(data[p * 4 + 3] * k);
  }
  const png = await sharp(out, { raw: { width: W, height: H, channels: 4 } })
    .png()
    .toBuffer();
  return { png: await sharp(png).trim({ threshold: 1 }).png().toBuffer(), bg };
}

/** Độ chói tương đối WCAG của một màu sRGB 0-255. */
function lum([r, g, b]) {
  const f = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
/** Nền trang hai chế độ (token `--bg` Tối `#0A0A0A`, Sáng trắng). */
const PAGE = { dark: [10, 10, 10], light: [255, 255, 255] };
/** Điểm logo lệch nền trang < MIN_RATIO coi là chìm; quá SINK_SHARE điểm chìm ⇒ cần bản riêng chế độ đó. */
const MIN_RATIO = 1.6;
const SINK_SHARE = 0.2;

/**
 * Logo bỏ nền ô rồi thì nét trắng chìm ở nền Sáng, nét đen chìm ở nền Tối (vì sao game-kit giữ ô nền).
 * Mỗi chế độ: nếu > SINK_SHARE điểm đục của logo chìm vào nền trang, đổi các điểm chìm đó sang MÀU NỀN Ô
 * GỐC - chính màu tương phản tác giả logo đã chọn cho nét đó (cùng cách `build-vector-marks.js` làm bản
 * Sáng của logo vector). Trả { dark, light, split } - `split` = hai bản khác nhau.
 */
async function variants(png, bg) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height;
  const res = { split: false };
  for (const mode of ['dark', 'light']) {
    const page = PAGE[mode];
    const sink = (p) => ratio([data[p * 4], data[p * 4 + 1], data[p * 4 + 2]], page) < MIN_RATIO;
    let solid = 0;
    let sunk = 0;
    for (let p = 0; p < n; p++) {
      if (data[p * 4 + 3] < 128) continue;
      solid++;
      if (sink(p)) sunk++;
    }
    if (sunk / solid <= SINK_SHARE || ratio(bg, page) < MIN_RATIO) {
      res[mode] = png;
      continue;
    }
    res.split = true;
    const out = Buffer.from(data);
    for (let p = 0; p < n; p++) {
      if (out[p * 4 + 3] && sink(p)) {
        out[p * 4] = bg[0];
        out[p * 4 + 1] = bg[1];
        out[p * 4 + 2] = bg[2];
      }
    }
    res[mode] = await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
      .png()
      .toBuffer();
  }
  return res;
}

async function load(src) {
  if (/^https:\/\//.test(src)) {
    const res = await fetch(src, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`${src} trả ${res.status}`);
    const type = res.headers.get('content-type') || '';
    if (!type.startsWith('image/')) throw new Error(`${src} không phải ảnh (${type})`);
    return Buffer.from(await res.arrayBuffer());
  }
  return fs.readFileSync(path.join(__dirname, src));
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const only = process.argv.slice(2);
  for (const [id, { src: from, mode = 'as-is', region }] of Object.entries(SOURCES)) {
    if (only.length && !only.includes(id)) continue;
    const raw = await load(from);
    const sha = crypto.createHash('sha256').update(raw).digest('hex');
    if (mode === 'cut-bg') {
      const { png, bg } = await cutBg(raw, { region });
      const v = await variants(png, bg);
      const outs = v.split
        ? [
            [id, v.dark],
            [`${id}-light`, v.light],
          ]
        : [[id, png]];
      for (const [name, buf] of outs) await write(name, buf, from, mode, sha);
      if (!v.split) fs.rmSync(path.join(OUT, `${id}-light.webp`), { force: true });
      continue;
    }
    const src =
      mode === 'tile'
        ? await tile(raw)
        : mode === 'no-white'
          ? await noWhite(raw)
          : mode === 'mark-tile'
            ? await markTile(raw, region)
            : raw;
    await write(id, src, from, mode, sha);
  }
}

/** Thu nhỏ (không phóng to) vào khung vuông SIZE rồi ghi WebP LOSSLESS - logo không nén mất dữ liệu (ECO-a0). */
async function write(name, src, from, mode, sha) {
  const out = await sharp(src)
    .resize(SIZE, SIZE, {
      fit: 'contain',
      kernel: 'lanczos3',
      withoutEnlargement: true,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ lossless: true, effort: 6 })
    .toBuffer();
  fs.writeFileSync(path.join(OUT, `${name}.webp`), out);
  console.log(
    `  eco/${name}.webp ${(out.length / 1024).toFixed(1)} kB  <- ${from} (${mode})  sha256:${sha.slice(0, 16)}`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
