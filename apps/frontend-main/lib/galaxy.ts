/**
 * Nền thiên hà của tsumind.com (chủ dự án chọn 25/12/2026): thiên hà xoắn ốc xoay chậm, tinh vân, sao chớp, sao xẹt,
 * sao chổi, vụ nổ sao (siêu tân tinh).
 *
 * Chia ba lớp để nhẹ máy:
 *   - `sky`    tinh vân + sao nhỏ, vẽ MỘT lần;
 *   - `spiral` thiên hà, vẽ MỘT lần rồi CSS xoay (`tsu-sky-spin`, chỉ `transform` nên GPU lo);
 *   - `live`   thứ chuyển động, vẽ lại ~30 khung/giây, dừng hẳn khi chuyển sang tab khác.
 * Chạy ở luồng riêng (`galaxy.worker.ts`) nên KHÔNG đụng `window`/`document`.
 * `prefers-reduced-motion` ⇒ chỉ vẽ hai lớp tĩnh, không xoay, không vòng lặp.
 *
 * An toàn thị giác: vụ nổ sáng lên trong ~0,5 giây rồi tắt dần, cách nhau nhiều giây - không bao giờ quá 3 lần chớp
 * trong một giây (WCAG 2.3.1).
 */

export type SkyLayers = {
  sky: OffscreenCanvas;
  spiral: OffscreenCanvas;
  live: OffscreenCanvas;
};
/** `lite`: điện thoại - cùng cảnh, ít nét hơn để dựng nhanh. */
export type SkyOptions = { light: boolean; full: boolean; still: boolean; lite: boolean };
export type SkySize = { w: number; h: number; dpr: number };
/** Con trỏ chuột đang ở vùng trống (toạ độ khung nhìn); `null` = đang ở trên nội dung hoặc ra ngoài. */
export type SkyPointer = { x: number; y: number } | null;
export type Sky = {
  point: (at: SkyPointer) => void;
  resize: (size: SkySize) => void;
  run: (on: boolean) => void;
  stop: () => void;
};

type RGB = readonly [number, number, number];
type Palette = {
  star: RGB[];
  nebula: RGB[];
  core: RGB;
  arm: RGB[];
  flash: RGB;
  ring: RGB;
  /** Màu tàn dư vụ nổ: mỗi vụ lấy hai màu kề nhau. */
  ember: RGB[];
  gain: number;
};

const DARK: Palette = {
  star: [
    [255, 255, 255],
    [190, 220, 255],
    [255, 226, 190],
    [160, 205, 255],
  ],
  nebula: [
    [40, 120, 255],
    [110, 70, 230],
    [190, 60, 170],
    [30, 170, 200],
  ],
  core: [255, 232, 200],
  arm: [
    [120, 185, 255],
    [165, 150, 255],
    [255, 150, 200],
    [210, 232, 255],
  ],
  flash: [255, 246, 228],
  ring: [120, 195, 255],
  ember: [
    [255, 140, 70],
    [255, 90, 150],
    [90, 150, 255],
    [70, 215, 220],
  ],
  gain: 1,
};
/** Chế độ Sáng: trời ban ngày - cùng cảnh, vẽ bằng mực xanh/tím trên nền nhạt. */
const LIGHT: Palette = {
  star: [
    [4, 79, 136],
    [70, 80, 180],
    [10, 110, 190],
    [120, 70, 170],
  ],
  nebula: [
    [60, 140, 235],
    [130, 110, 235],
    [205, 120, 200],
    [60, 180, 215],
  ],
  core: [70, 110, 220],
  arm: [
    [20, 100, 190],
    [95, 85, 200],
    [185, 85, 160],
    [10, 120, 200],
  ],
  flash: [120, 110, 235],
  ring: [10, 110, 195],
  ember: [
    [235, 120, 60],
    [215, 70, 140],
    [50, 120, 230],
    [20, 160, 175],
  ],
  gain: 0.8,
};

const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)] as T;
const TAU = Math.PI * 2;

/** Đốm sáng mềm vẽ sẵn: đóng dấu bằng drawImage rẻ hơn tạo gradient mỗi khung hình. */
function glow(c: RGB): OffscreenCanvas {
  const s = new OffscreenCanvas(128, 128);
  const g = s.getContext('2d');
  if (!g) return s;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, rgba(c, 1));
  r.addColorStop(0.18, rgba(c, 0.55));
  r.addColorStop(0.5, rgba(c, 0.14));
  r.addColorStop(1, rgba(c, 0));
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return s;
}

const stamp = (
  g: OffscreenCanvasRenderingContext2D,
  s: OffscreenCanvas,
  x: number,
  y: number,
  r: number,
  a: number
) => {
  if (a <= 0 || r <= 0) return;
  g.globalAlpha = Math.min(1, a);
  g.drawImage(s, x - r, y - r, r * 2, r * 2);
};

/** Tinh vân + dải Ngân Hà + sao nhỏ đứng yên. */
function paintSky(cv: OffscreenCanvas, w: number, h: number, dpr: number, p: Palette) {
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const g = cv.getContext('2d');
  if (!g) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const big = Math.max(w, h);
  const clouds = p.nebula.map(glow);
  // Dải Ngân Hà chạy chéo màn hình: nhiều đốm nhỏ chồng nhau cho ra mây lổn nhổn thay vì một quầng tròn.
  for (let i = 0; i < 90; i++) {
    const t = rnd(-0.1, 1.1);
    const spread = (Math.random() + Math.random() - 1) * big * 0.2;
    const x = t * w + spread * 0.5;
    const y = h * (0.92 - t * 0.85) + spread;
    stamp(g, clouds[i % clouds.length]!, x, y, rnd(0.08, 0.26) * big, rnd(0.03, 0.085) * p.gain);
  }
  const n = Math.round(Math.min(900, (w * h) / 1500));
  for (let i = 0; i < n; i++) {
    const near = Math.random() < 0.45;
    const t = Math.random();
    const x = near ? t * w : Math.random() * w;
    const y = near
      ? h * (0.92 - t * 0.85) + (Math.random() + Math.random() - 1) * h * 0.3
      : Math.random() * h;
    const r = Math.pow(Math.random(), 4) * 1.1 + 0.35;
    g.globalAlpha = rnd(0.2, 0.75) * p.gain;
    g.fillStyle = rgba(pick(p.star), 1);
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
}

/** Thiên hà xoắn ốc hai nhánh chính, hai nhánh phụ. */
function paintSpiral(cv: OffscreenCanvas, light: boolean, lite: boolean, p: Palette) {
  const S = 900;
  const q = lite ? 0.55 : 1;
  cv.width = cv.height = Math.round(S * q);
  const g = cv.getContext('2d');
  if (!g) return;
  g.scale(q, q);
  g.translate(S / 2, S / 2);
  g.globalCompositeOperation = light ? 'source-over' : 'lighter';
  const R = S / 2 - 20;
  const mist = p.arm.map(glow);
  const at = (arm: number, k: number, jitter: number) => {
    const angle = arm * (TAU / 4) + 3.9 * Math.log(1 + k * 3.2) + jitter;
    return [Math.cos(angle) * k * R, Math.sin(angle) * k * R] as const;
  };
  for (let i = 0; i < (lite ? 200 : 420); i++) {
    const arm = i % 4;
    const k = Math.pow(Math.random(), 0.8);
    const [x, y] = at(arm, k, (Math.random() - 0.5) * 0.5);
    const weak = arm % 2 ? 0.55 : 1;
    stamp(
      g,
      mist[i % 2]!,
      x,
      y,
      rnd(26, 74) * (1.1 - k * 0.5),
      (lite ? 0.19 : 0.1) * weak * (1 - k * 0.75)
    );
  }
  for (let i = 0; i < (lite ? 2400 : 7000); i++) {
    const arm = i % 4;
    const k = Math.pow(Math.random(), 0.72);
    const [x, y] = at(arm, k, (Math.random() + Math.random() + Math.random() - 1.5) * 0.62);
    const weak = arm % 2 ? 0.6 : 1;
    g.globalAlpha = rnd(0.15, 0.9) * weak * (1 - k * 0.7) * p.gain;
    g.fillStyle = rgba(k < 0.16 ? p.core : pick(p.arm), 1);
    const r = Math.random() < 0.03 ? 1.7 : rnd(0.4, 1.05);
    g.fillRect(x - r / 2, y - r / 2, r * 1.4, r * 1.4);
  }
  const core = glow(p.core);
  stamp(g, core, 0, 0, 190, light ? 0.3 : 0.5);
  stamp(g, core, 0, 0, 80, light ? 0.45 : 0.85);
}

type Twinkle = { x: number; y: number; r: number; c: RGB; w: number; o: number; spike: boolean };
type Meteor = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  t: number;
  life: number;
};
type Nova = {
  x: number;
  y: number;
  t: number;
  size: number;
  hue: number;
  bits: [number, number, number][];
};
type Comet = { x: number; y: number; vx: number; vy: number; t: number };

/** Bụi sao rơi ra sau con trỏ. */
type Dust = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  t: number;
  life: number;
  hue: number;
};

const NOVA_LIFE = 6.5;
/** Con trỏ nối nét tới các ngôi sao trong tầm này, thành một chòm sao nhỏ đi theo tay. */
const LINK = 150;
const LINK_MAX = 6;
const DUST_MAX = 120;
const FRAME_MS = 31;

/** Dựng cảnh. Đứng yên tới khi `run(true)`. */
export function createSky(layers: SkyLayers, opt: SkyOptions, first: SkySize): Sky {
  const p = opt.light ? LIGHT : DARK;
  const g = layers.live.getContext('2d');
  if (!g) throw new Error('không mở được canvas 2D');
  const starGlow = glow(p.star[1]!);
  const flashGlow = glow(p.flash);
  const ringGlow = glow(p.ring);
  const embers = p.ember.map(glow);
  const mix: GlobalCompositeOperation = opt.light ? 'source-over' : 'lighter';

  /** Trang đọc chữ: ánh loé (sao chớp, tâm vụ nổ) chỉ còn một phần để không lấn chữ. */
  const calm = opt.full ? 1 : 0.4;

  let w = 0;
  let h = 0;
  let twinkles: Twinkle[] = [];
  let meteors: Meteor[] = [];
  let novae: Nova[] = [];
  let comet: Comet | null = null;
  let dust: Dust[] = [];
  let pointer: SkyPointer = null;
  let from: SkyPointer = null; // vị trí con trỏ ở khung trước
  let halo = 0; // độ sáng quầng quanh con trỏ, tăng giảm dần để không chớp
  let idle = 0;
  let trail = 0;
  const seen = { x: 0, y: 0 };
  // Lần đầu tới sớm để người xem thấy ngay; sau đó thưa ra. Trang đọc chữ (`full` = false) thưa hơn nhiều.
  let nextMeteor = opt.full ? 1.2 : 4;
  let nextNova = opt.full ? 2.5 : 12;
  let nextComet = opt.full ? 14 : 45;
  let last = 0;
  let gap = FRAME_MS;
  let cost = 0;
  let raf = 0;

  const resize = (size: SkySize) => {
    w = size.w;
    h = size.h;
    const { dpr } = size;
    paintSky(layers.sky, w, h, dpr, p);
    layers.live.width = Math.round(w * dpr);
    layers.live.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(110, Math.max(36, (w * h) / 13000)));
    twinkles = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: rnd(0.7, 1.6),
      c: pick(p.star),
      w: rnd(0.5, 1.9),
      o: Math.random() * TAU,
      spike: i % 8 === 0,
    }));
  };

  const addMeteor = () => {
    const speed = rnd(520, 900);
    const a = rnd(0.42, 0.72); // rơi chéo từ phải sang trái
    meteors.push({
      x: rnd(0.25, 1.15) * w,
      y: rnd(-0.08, 0.35) * h,
      vx: -Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      len: rnd(110, 230),
      t: 0,
      life: rnd(0.8, 1.4),
    });
  };
  const addNova = () => {
    // Tránh giữa màn hình (logo và chữ): nổ ở hai bên trên màn rộng, ở trên/dưới trên điện thoại.
    const wide = w > 760;
    const x = wide
      ? (Math.random() < 0.5 ? rnd(0.06, 0.27) : rnd(0.73, 0.94)) * w
      : rnd(0.12, 0.88) * w;
    const y = (wide ? rnd(0.16, 0.8) : Math.random() < 0.5 ? rnd(0.1, 0.2) : rnd(0.72, 0.9)) * h;
    novae.push({
      x,
      y,
      t: 0,
      hue: Math.floor(Math.random() * embers.length),
      size: (wide ? rnd(90, 160) : rnd(60, 95)) * (opt.full ? 1 : 0.6),
      bits: Array.from({ length: 54 }, () => [Math.random() * TAU, rnd(0.35, 1.15), rnd(0.6, 1.7)]),
    });
  };

  const spikes = (x: number, y: number, len: number, a: number, c: RGB) => {
    g.strokeStyle = rgba(c, 1);
    g.lineWidth = 1;
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
    ] as const) {
      for (const [k, f] of [
        [1, 0.35],
        [0.45, 0.8],
      ] as const) {
        g.globalAlpha = a * f;
        g.beginPath();
        g.moveTo(x - dx * len * k, y - dy * len * k);
        g.lineTo(x + dx * len * k, y + dy * len * k);
        g.stroke();
      }
    }
  };

  const drawStreak = (x: number, y: number, tx: number, ty: number, a: number, width: number) => {
    const grad = g.createLinearGradient(x, y, tx, ty);
    grad.addColorStop(0, rgba(p.flash, 1));
    grad.addColorStop(0.2, rgba(p.ring, 0.6));
    grad.addColorStop(1, rgba(p.ring, 0));
    g.globalAlpha = a;
    g.strokeStyle = grad;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(tx, ty);
    g.stroke();
  };

  const step = (dt: number, now: number) => {
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = mix;

    for (const s of twinkles) {
      const v = 0.5 + 0.5 * Math.sin(now * s.w + s.o);
      const a = (0.2 + 0.8 * v * v) * p.gain;
      g.globalAlpha = a;
      g.fillStyle = rgba(s.c, 1);
      g.beginPath();
      g.arc(s.x, s.y, s.r, 0, TAU);
      g.fill();
      if (!s.spike) continue;
      // Sao chớp: loé tia chữ thập ở đỉnh nhịp.
      const f = Math.pow(v, 7) * calm;
      stamp(g, starGlow, s.x, s.y, 9 + f * 13, 0.2 + f * 0.6);
      if (f > 0.04) spikes(s.x, s.y, 8 + f * 22, f * p.gain, s.c);
    }

    nextMeteor -= dt;
    if (nextMeteor <= 0) {
      addMeteor();
      // Thỉnh thoảng cả chùm, như mưa sao băng.
      if (opt.full && Math.random() < 0.18) for (let i = 0; i < 4; i++) addMeteor();
      nextMeteor = opt.full ? rnd(2.2, 5.5) : rnd(9, 18);
    }
    meteors = meteors.filter((m) => (m.t += dt) < m.life);
    for (const m of meteors) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const a = Math.sin((m.t / m.life) * Math.PI);
      const v = Math.hypot(m.vx, m.vy);
      drawStreak(m.x, m.y, m.x - (m.vx / v) * m.len, m.y - (m.vy / v) * m.len, a, 1.8);
      stamp(g, flashGlow, m.x, m.y, 9, a * 0.8);
    }

    nextComet -= dt;
    if (nextComet <= 0 && !comet) {
      comet = { x: -60, y: rnd(0.1, 0.4) * h, vx: w / rnd(13, 18), vy: h / rnd(70, 120), t: 0 };
      nextComet = opt.full ? rnd(35, 60) : rnd(80, 140);
    }
    if (comet) {
      const c = comet;
      c.t += dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      const a = Math.min(1, c.t / 1.5) * 0.75;
      // Hai đuôi: đuôi khí thẳng, đuôi bụi lệch và ngắn hơn.
      drawStreak(c.x, c.y, c.x - 230, c.y - 38, a * 0.8, 2);
      drawStreak(c.x, c.y, c.x - 165, c.y - 62, a * 0.35, 5);
      stamp(g, ringGlow, c.x, c.y, 26, a * 0.55);
      stamp(g, flashGlow, c.x, c.y, 10, a);
      if (c.x > w + 260) comet = null;
    }

    drawPointer(dt);

    nextNova -= dt;
    if (nextNova <= 0) {
      addNova();
      nextNova = opt.full ? rnd(8, 14) : rnd(28, 50);
    }
    novae = novae.filter((n) => (n.t += dt) < NOVA_LIFE);
    for (const n of novae) {
      const rise = Math.min(1, n.t / 0.5);
      const age = Math.max(0, n.t - 0.45);
      const k = 1 - Math.exp(-age * 0.75); // bung nhanh rồi chậm dần
      const fade = Math.pow(1 - n.t / NOVA_LIFE, 1.6);
      const flash = rise * Math.exp(-age * 1.7) * calm;
      // Tàn dư: hai màu lệch tâm cho ra mây khí thay vì một đĩa tròn.
      const outer = embers[n.hue]!;
      const inner = embers[(n.hue + 1) % embers.length]!;
      const cloud = fade * rise * p.gain;
      stamp(g, outer, n.x, n.y, n.size * (0.4 + k * 1.05), 0.5 * cloud);
      stamp(
        g,
        inner,
        n.x + n.size * 0.16 * k,
        n.y - n.size * 0.12 * k,
        n.size * (0.25 + k * 0.6),
        0.5 * cloud
      );
      stamp(
        g,
        outer,
        n.x - n.size * 0.3 * k,
        n.y + n.size * 0.18 * k,
        n.size * 0.45 * k,
        0.4 * cloud
      );
      stamp(g, flashGlow, n.x, n.y, n.size * (0.25 + flash * 0.55), flash);
      spikes(n.x, n.y, n.size * (0.25 + flash * 1.1), flash * 0.8, p.flash);
      if (age > 0) {
        g.strokeStyle = rgba(p.ember[n.hue]!, 1);
        g.globalAlpha = 0.55 * fade * fade;
        g.lineWidth = 0.6 + 2.4 * (1 - k);
        g.beginPath();
        g.ellipse(n.x, n.y, n.size * k * 1.05, n.size * k * 0.82, 0.5, 0, TAU);
        g.stroke();
        g.fillStyle = rgba(p.ember[n.hue]!, 1);
        for (const [i, [a, v, r]] of n.bits.entries()) {
          if (i === n.bits.length >> 1) g.fillStyle = rgba(p.flash, 1);
          g.globalAlpha = 0.85 * fade;
          const d = n.size * k * v;
          g.fillRect(n.x + Math.cos(a) * d, n.y + Math.sin(a) * d, r, r);
        }
      }
    }
    g.globalAlpha = 1;
  };

  const loop = (ms: number) => {
    raf = requestAnimationFrame(loop);
    if (ms - last < gap) return;
    const dt = Math.min(0.09, (ms - last) / 1000);
    last = ms;
    const t0 = performance.now();
    step(dt, ms / 1000);
    // Máy yếu (vẽ một khung mất hơn 9 ms): hạ xuống ~15 khung/giây thay vì giành CPU của trang.
    cost += (performance.now() - t0 - cost) * 0.05;
    gap = cost > 9 ? FRAME_MS * 2 : FRAME_MS;
  };
  const run = (on: boolean) => {
    cancelAnimationFrame(raf);
    if (!opt.still && on) raf = requestAnimationFrame(loop);
  };

  const drawPointer = (dt: number) => {
    if (pointer) {
      const x0 = from ? from.x : pointer.x;
      const y0 = from ? from.y : pointer.y;
      const moved = Math.hypot(pointer.x - x0, pointer.y - y0);
      idle = moved > 1 ? 0 : idle + dt;
      // Rải đều theo quãng đường, cộng dồn qua các khung (di chậm thì mỗi khung chỉ vài px); đứng yên thì không rơi bụi.
      trail += moved;
      const n = Math.min(9, Math.floor(trail / 6));
      trail = n === 9 ? 0 : trail - n * 6;
      for (let i = 0; i < n && dust.length < DUST_MAX; i++) {
        const k = (i + Math.random()) / n;
        dust.push({
          x: x0 + (pointer.x - x0) * k + rnd(-4, 4),
          y: y0 + (pointer.y - y0) * k + rnd(-4, 4),
          vx: rnd(-14, 14),
          vy: rnd(-6, 22),
          r: rnd(0.8, 2.3),
          t: 0,
          life: rnd(0.9, 1.9),
          hue: Math.floor(Math.random() * embers.length),
        });
      }
      seen.x = pointer.x;
      seen.y = pointer.y;
      from = pointer;
    } else from = null;

    const goal = pointer && idle < 1.5 ? 1 : 0;
    halo += (goal - halo) * Math.min(1, dt * 5);
    if (halo > 0.02) {
      stamp(g, ringGlow, seen.x, seen.y, 70, 0.2 * halo * p.gain);
      stamp(g, flashGlow, seen.x, seen.y, 16, 0.45 * halo * p.gain);
      const near = twinkles
        .map((s) => ({ s, d: Math.hypot(s.x - seen.x, s.y - seen.y) }))
        .filter((e) => e.d < LINK)
        .sort((a, b) => a.d - b.d)
        .slice(0, LINK_MAX);
      g.strokeStyle = rgba(p.ring, 1);
      g.lineWidth = 0.8;
      for (const { s, d } of near) {
        const a = (1 - d / LINK) * halo;
        g.globalAlpha = 0.55 * a;
        g.beginPath();
        g.moveTo(seen.x, seen.y);
        g.lineTo(s.x, s.y);
        g.stroke();
        stamp(g, starGlow, s.x, s.y, 10, 0.6 * a);
      }
    }
    dust = dust.filter((d) => (d.t += dt) < d.life);
    for (const d of dust) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      const a = 1 - d.t / d.life;
      stamp(g, embers[d.hue]!, d.x, d.y, d.r * 5, 0.65 * a);
      g.globalAlpha = a * p.gain;
      g.fillStyle = rgba(p.flash, 1);
      g.beginPath();
      g.arc(d.x, d.y, d.r * a, 0, TAU);
      g.fill();
    }
  };

  resize(first);
  paintSpiral(layers.spiral, opt.light, opt.lite, p);
  return {
    resize,
    point: (at) => {
      pointer = at;
    },
    run,
    stop: () => {
      cancelAnimationFrame(raf);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, layers.live.width, layers.live.height);
    },
  };
}
