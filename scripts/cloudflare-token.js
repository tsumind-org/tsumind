'use strict';
// Token Cloudflare cho deploy (ADR-0003, ADR-0058 bộ quy ước).
//
//   1. `CLOUDFLARE_API_TOKEN` đã có trong môi trường (CI, hoặc lệnh đang chạy dưới `tsu-kv chay`) ⇒ dùng luôn.
//   2. Chưa có ⇒ `chayLaiQuaKho()` chạy lại đúng lệnh này dưới `tsu-kv`: token nhóm `workers` đi thẳng từ kho vào môi
//      trường tiến trình con, không ghi đĩa. Kho không truy cập được thì DỪNG, không lùi về tệp hay OAuth.
//
// Token hạ tầng (Zone/DNS/Access) là bó khác, ADR-0003 cấm dùng để deploy. Giá trị token không bao giờ được in.
const { spawnSync } = require('child_process');

const TAI_KHOAN = 'may-agent-ghi';
const BO = 'cloudflare-tsumind-workers';
const DA_CHAY_LAI = 'TSU_KV_DA_CHAY_LAI';
const API = 'https://api.cloudflare.com/client/v4';

// Quyền cần theo Worker (khớp binding trong `apps/<app>/wrangler.jsonc`).
const CAN = {
  'frontend-main': ['scripts', 'r2'], // r2: cache ISR `tsudev-next-cache`
  console: ['scripts'],
  id: ['scripts'],
};

async function goi(token, duong) {
  try {
    const r = await fetch(`${API}/${duong}`, { headers: { Authorization: `Bearer ${token}` } });
    const body = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok && body.success !== false, body };
  } catch (e) {
    return { status: 0, ok: false, body: { errors: [{ message: String(e && e.message) }] } };
  }
}

// Kiểm CHỈ ĐỌC: token sống, đúng tài khoản ghim, đủ quyền cho app. Không ghi gì lên Cloudflare.
async function kiemToken({ token, account, app }) {
  const thieu = [];
  let v = await goi(token, `accounts/${account}/tokens/verify`); // Account API token
  if (!v.ok) v = await goi(token, 'user/tokens/verify'); // user token (cũ)
  if (!v.ok || (v.body.result && v.body.result.status !== 'active')) {
    return { ok: false, lyDo: `token không còn hiệu lực (HTTP ${v.status})`, thieu };
  }
  const tham = {
    scripts: `accounts/${account}/workers/scripts`,
    r2: `accounts/${account}/r2/buckets/tsudev-next-cache`,
  };
  for (const q of CAN[app] || ['scripts']) {
    const r = await goi(token, tham[q]);
    if (!r.ok) thieu.push(`${q} (HTTP ${r.status})`);
  }
  return thieu.length
    ? { ok: false, lyDo: `token thiếu quyền: ${thieu.join(', ')}`, thieu }
    : { ok: true, thieu };
}

// Token trong môi trường, hoặc `null`. Ném lỗi khi môi trường ghim sai tài khoản.
function chonToken(accountGhim, env = process.env) {
  if (!env.CLOUDFLARE_API_TOKEN) return null;
  const acc = env.CLOUDFLARE_ACCOUNT_ID;
  if (acc && acc !== accountGhim) {
    throw new Error(
      `CLOUDFLARE_ACCOUNT_ID trong môi trường (${acc.slice(0, 8)}…) khác tài khoản ghim`
    );
  }
  return env.CLOUDFLARE_API_TOKEN;
}

// Chạy lại lệnh Node hiện tại dưới `tsu-kv chay`, trả mã thoát. Không ném. Chỉ chạy lại MỘT lần: kho thiếu biến thì dừng,
// không lồng tiến trình vô hạn.
function chayLaiQuaKho(argv = process.argv, chay = spawnSync, env = process.env) {
  if (env[DA_CHAY_LAI]) {
    console.error(
      `✘ bó ${BO} trong kho thiếu CLOUDFLARE_API_TOKEN - xem docs/cloudflare-tokens.md`
    );
    return 1;
  }
  const doi = ['--tai-khoan', TAI_KHOAN, 'chay', BO, '--', process.execPath, ...argv.slice(1)];
  const kq = chay('tsu-kv', doi, { stdio: 'inherit', env: { ...env, [DA_CHAY_LAI]: '1' } });
  if (kq.error) {
    console.error(
      `✘ Không gọi được tsu-kv (${kq.error.code}). Cài: scripts/kv/cai-kv.sh trong tsumind-standards.`
    );
    return 1;
  }
  return kq.status ?? 1;
}

module.exports = { chonToken, kiemToken, chayLaiQuaKho, CAN, BO };
