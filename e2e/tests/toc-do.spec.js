const { test, expect, chromium } = require('@playwright/test');

// Cổng tốc độ (ECO-f, UX3-d): LCP ≤ 2,5 s, CLS ≤ 0,1, INP ≤ 200 ms (.standards TESTING_QUALITY.md mục 8).
//
// Chạy trên BẢN DỰNG PRODUCTION (`next build` + `next start`), không phải `next dev`: project `toc-do` trong
// playwright.config.js, bật bằng `npm run e2e:toc-do`. Đo trang thật đang chạy:
//   E2E_NO_WEBSERVER=1 E2E_MAIN_URL=https://tsumind.com npm run e2e:toc-do
//
// LCP và CLS lấy từ Lighthouse (điện thoại tầm trung, 4G chậm mô phỏng). Lighthouse KHÔNG đo INP khi chỉ tải trang,
// nên INP đo bằng Event Timing của trình duyệt trên các cú chạm thật.
const NGUONG = { lcp: 2500, cls: 0.1, inp: 200 };
const SO_LUOT = 3; // lấy trung vị: một lượt đơn lẻ dao động theo tải của máy CI

// Nút chạm ở mọi trang + nút riêng từng trang. Đổi nhãn trên giao diện thì sửa ở đây: không tìm thấy nút là ĐỎ.
const NUT_CHUNG = ['Menu', 'Tối', 'Sáng'];
const TRANG = [
  { path: '/', nut: [...NUT_CHUNG, 'Trò chơi kế tiếp'] },
  { path: '/apps', nut: [...NUT_CHUNG, 'Windows'] },
  { path: '/ung-ho', nut: [...NUT_CHUNG, '1 Ly cà phê đặc biệt'] },
];

// Lighthouse chấm CPU của máy (`benchmarkIndex`); điện thoại tầm trung khoảng 400. Hãm theo tỉ lệ đó thay vì hãm cố
// định 4 lần, để máy CI chậm không bị phạt hai lần và máy nhanh không được lợi.
const CPU_TAM_TRUNG = 400;
const mucHam = (bench) => Math.min(4, Math.max(1, bench / CPU_TAM_TRUNG));

const trungVi = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

async function doTaiTrang(url, port) {
  const { default: lighthouse } = await import('lighthouse');
  const kq = await lighthouse(url, { port, logLevel: 'error', onlyCategories: ['performance'] });
  const { lhr } = kq;
  if (lhr.runtimeError) throw new Error(`Lighthouse: ${lhr.runtimeError.message}`);
  const so = (id) => {
    const v = lhr.audits[id].numericValue;
    // Thiếu số đo phải là lỗi: `undefined > 2500` là false nên trang trắng sẽ lọt qua cổng.
    if (typeof v !== 'number') throw new Error(`Lighthouse không đo được ${id} ở ${url}`);
    return v;
  };
  const phanTu = JSON.stringify(lhr.audits['lcp-breakdown-insight']?.details ?? {}).match(
    /"selector":"([^"]+)"/
  );
  return {
    lcp: so('largest-contentful-paint'),
    cls: so('cumulative-layout-shift'),
    tbt: so('total-blocking-time'),
    bench: lhr.environment.benchmarkIndex,
    phanTuLcp: phanTu ? phanTu[1] : '?',
  };
}

async function doPhanHoi(browser, url, nut, rate) {
  const context = await browser.newContext({
    viewport: { width: 412, height: 823 },
    deviceScaleFactor: 1.75,
    hasTouch: true,
    isMobile: true,
    colorScheme: 'light', // khởi đầu Sáng để cú chạm "Tối" đầu tiên đổi màu thật
  });
  try {
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__tuongTac = [];
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (e.interactionId) window.__tuongTac.push(e.duration);
      }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    });
    await page.goto(url, { waitUntil: 'networkidle' });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    const kq = {};
    for (const ten of nut) {
      const loc = page
        .getByRole('button', { name: ten })
        .or(page.getByRole('radio', { name: ten }));
      await loc.first().scrollIntoViewIfNeeded();
      await page.waitForTimeout(1000); // hết cuộn và hiện dần: chỉ đo phản hồi của cú chạm
      await page.evaluate(() => window.__tuongTac.splice(0).length);
      await loc.first().tap();
      await page.waitForTimeout(600);
      kq[ten] = await page.evaluate(() => Math.max(0, ...window.__tuongTac.splice(0)));
      if (ten === 'Menu') {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
      }
    }
    return kq;
  } finally {
    await context.close();
  }
}

for (const { path, nut } of TRANG) {
  test(`tốc độ ${path}: LCP, CLS, INP trong ngưỡng`, async ({ baseURL }, info) => {
    test.setTimeout(300_000);
    const url = `${baseURL}${path}`;
    const port = 9400 + info.workerIndex;
    const browser = await chromium.launch({ args: [`--remote-debugging-port=${port}`] });
    try {
      // Bản dựng trong CI không có backend nên trang ISR ra khung rỗng; lượt đầu kích dựng lại, rồi mới đo.
      for (let i = 0; i < 2; i++) {
        const res = await fetch(url);
        expect(res.status, `${url} phải trả 200`).toBe(200);
        await new Promise((r) => setTimeout(r, 2500));
      }

      const tai = [];
      for (let i = 0; i < SO_LUOT; i++) tai.push(await doTaiTrang(url, port));
      const bench = trungVi(tai.map((t) => t.bench));
      const rate = mucHam(bench);

      const cham = [];
      for (let i = 0; i < SO_LUOT; i++) cham.push(await doPhanHoi(browser, url, nut, rate));
      const theoNut = Object.fromEntries(nut.map((n) => [n, trungVi(cham.map((c) => c[n]))]));
      const kq = {
        lcp: trungVi(tai.map((t) => t.lcp)),
        cls: trungVi(tai.map((t) => t.cls)),
        inp: Math.max(...Object.values(theoNut)),
      };

      console.log(
        `[toc-do] ${path} LCP ${Math.round(kq.lcp)} ms (${tai[0].phanTuLcp}) · CLS ${kq.cls.toFixed(3)} · ` +
          `INP ${kq.inp} ms ${JSON.stringify(theoNut)} · TBT ${Math.round(trungVi(tai.map((t) => t.tbt)))} ms · ` +
          `CPU ${Math.round(bench)}, hãm ${rate.toFixed(1)}x`
      );
      expect(kq.inp, 'không ghi được cú chạm nào: bộ đo INP hỏng').toBeGreaterThan(0);
      expect.soft(kq.lcp, 'LCP (ms)').toBeLessThanOrEqual(NGUONG.lcp);
      expect.soft(kq.cls, 'CLS').toBeLessThanOrEqual(NGUONG.cls);
      expect.soft(kq.inp, `INP (ms) ${JSON.stringify(theoNut)}`).toBeLessThanOrEqual(NGUONG.inp);
    } finally {
      await browser.close();
    }
  });
}
