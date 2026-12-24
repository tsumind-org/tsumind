#!/usr/bin/env node
/**
 * test-cham.js - chạy ĐỦ test của mọi workspace bị nhánh này chạm, CỘNG workspace phụ thuộc vào nó, TRƯỚC khi đẩy.
 *
 * Vì sao (PR #455, 03/12/2026): đổi `website` trong `packages/ui/src/lib/ecosystem.ts`, chỉ chạy test của `packages/ui`
 * và vài test frontend theo tên ⇒ `apps/frontend-main/test/trustData.test.ts` (đọc danh bạ qua `@tsumind/ui`) đỏ trên CI.
 * Chọn test theo TÊN là đoán; chọn theo ĐỒ THỊ PHỤ THUỘC là đủ. Ba nguồn kéo workspace vào danh sách:
 *   1. có tệp đổi nằm trong workspace;
 *   2. workspace phụ thuộc vào một workspace ở (1) - lan truyền tới điểm cố định. Phụ thuộc đọc từ mã thật, không chỉ
 *      package.json, và tính cả tệp ngoài workspace mà mã nhắc tới (scripts/lib/do-thi-workspace.js);
 *   3. đổi `.standards/` ⇒ mọi workspace có test đọc `.standards/` (test so nguyên văn với bộ quy ước).
 *
 * Workspace cần Postgres (services/*, packages/db) mà không có DB dev dùng được ⇒ BỎ QUA có cảnh báo to (CI chạy),
 * không coi là xanh. Test ghi và xoá dữ liệu, nên chỉ chạy khi DATABASE_URL trỏ tới Postgres 5433 trên chính máy này.
 *
 * Cách dùng: `npm run test:cham` (so với origin/main) · `node scripts/test-cham.js --base <ref>` · `--dry` chỉ liệt kê.
 * Mã thoát: 0 mọi test chạy được đều xanh · 1 có test đỏ.
 */
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { docWorkspace, chonWorkspace } = require('./lib/do-thi-workspace');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const base = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'origin/main';
const dry = args.includes('--dry');

// Gọi git bằng mảng tham số, KHÔNG qua shell: `--base <ref>` đến từ dòng lệnh (CodeQL js/indirect-command-line-injection).
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
if (base.startsWith('-')) {
  console.error(`test-cham: --base không hợp lệ: ${base}`);
  process.exit(1);
}

// Tệp đổi: so với điểm rẽ nhánh + tệp chưa commit (kể cả chưa theo dõi).
const mergeBase = git('merge-base', base, 'HEAD');
const changed =
  `${git('diff', '--name-only', mergeBase)}\n${git('ls-files', '--others', '--exclude-standard')}`
    .split('\n')
    .filter(Boolean);

const ws = docWorkspace(ROOT);
const picked = chonWorkspace(ws, changed); // dir → lý do
if (changed.some((f) => f.startsWith('.standards/'))) {
  for (const w of ws) {
    if (picked.has(w.dir) || !fs.existsSync(path.join(ROOT, w.dir, 'test'))) continue;
    const hit = spawnSync('grep', ['-rlq', '.standards/', path.join(ROOT, w.dir, 'test')]);
    if (hit.status === 0) picked.set(w.dir, 'test đọc .standards/');
  }
}

const needsDb = (dir) => dir.startsWith('services/') || dir === 'packages/db';
// Nạp `.env` gốc như with-env.js (không ghi đè biến đã có), nhưng chỉ đưa cho workspace cần DB.
const dbEnv = Object.assign({}, process.env);
require('dotenv').config({ quiet: true, path: path.join(ROOT, '.env'), processEnv: dbEnv });
const dbTrenMay = () => {
  try {
    const u = new URL(dbEnv.DATABASE_URL);
    return ['localhost', '127.0.0.1'].includes(u.hostname) && u.port === '5433';
  } catch {
    return false;
  }
};
const dbOpen = () =>
  new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port: 5433, timeout: 1500 });
    s.on('connect', () => (s.destroy(), resolve(true)));
    s.on('error', () => resolve(false));
    s.on('timeout', () => (s.destroy(), resolve(false)));
  });

(async () => {
  const list = [...picked].filter(([d]) => ws.find((w) => w.dir === d).hasTest);
  if (list.length === 0) {
    console.log('test-cham: không workspace có test nào bị chạm.');
    return;
  }
  console.log('test-cham: workspace cần chạy test');
  for (const [d, why] of list) console.log(`  - ${d} (${why})`);
  if (dry) return;

  const thieuDb = !dbTrenMay()
    ? 'chưa có DATABASE_URL trỏ tới Postgres 5433 trên máy, xem .env.example'
    : (await dbOpen())
      ? null
      : 'Postgres 5433 không mở';
  const failed = [];
  const skipped = [];
  for (const [d] of list) {
    if (needsDb(d) && thieuDb) {
      skipped.push(d);
      continue;
    }
    console.log(`\n=== ${d} ===`);
    const r = spawnSync('npm', ['--workspace', d, 'test', '--', '--silent'], {
      cwd: ROOT,
      stdio: 'inherit',
      env: needsDb(d) ? dbEnv : process.env,
    });
    if (r.status !== 0) failed.push(d);
  }
  if (skipped.length)
    console.warn(
      `\n⚠ test-cham: BỎ QUA (${thieuDb} - CI sẽ chạy, CHƯA phải xanh): ${skipped.join(', ')}`
    );
  if (failed.length) {
    console.error(`\n✗ test-cham: ĐỎ ở ${failed.join(', ')}`);
    process.exit(1);
  }
  console.log('\n✓ test-cham: mọi workspace chạy được đều xanh.');
})();
