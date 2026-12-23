#!/usr/bin/env node
'use strict';
/**
 * Chụp trạng thái GitHub của repo từng app hệ sinh thái và ghi `packages/ui/src/lib/contributors.json`:
 *   - `visibility` (phiếu 20261125-ECO2, tsudev-standards PRODUCT_POLICY 3.7.7) - nguồn DUY NHẤT của nhãn
 *     OPEN (repo `public`) / PRIVATE. Repo không đọc được (404/403 - private mà token không có quyền) ghi
 *     `private`: không bao giờ đoán OPEN;
 *   - số CONTRIBUTORS (phiếu 20261125-ECO1, phase ECO1-a) - dòng "Author: TsuMIND + N Contributors". Repo
 *     không public thì KHÔNG đếm (không lộ gì từ repo private) - ghi 0.
 *
 *   npm run eco:contributors              # tải + ghi bản chụp (in danh sách login để người duyệt PR đối chiếu)
 *   npm run eco:contributors -- --check   # chỉ báo bản chụp có lệch GitHub không (exit 1 nếu lệch)
 *
 * Vì sao BẢN CHỤP đã commit chứ không gọi GitHub lúc chạy (giống pkg-catalog-sync.js): trang chủ + /apps là
 * trang tĩnh/ISR, CSP `connect-src` không mở api.github.com, giới hạn 60 lượt/giờ cho IP ẩn danh, và bản dựng
 * không được phụ thuộc mạng. Action `.github/workflows/eco-contributors.yml` chạy hằng tuần, đổi thì mở PR.
 *
 * Danh sách repo đọc từ trường `repo: '<owner>/<name>'` trong `packages/ui/src/lib/ecosystem.ts` - KHÔNG khai
 * lại ở đây (test `ecosystem.test.ts` canh mọi `repo` đều có số trong JSON và ngược lại).
 *
 * App fork khai thêm `upstream: '<owner>/<tên>'` ngay sau `repo:` (phiếu BQ1C): số đếm = người KHÁC NHAU của cả
 * hai repo (BQ1 mục 4 "đếm cả repo gốc"), cùng bộ lọc. Repo gốc phải public, không thì dừng (không đoán).
 *
 * Lọc (chỉ đếm NGƯỜI ĐÓNG GÓP KHÁC chủ dự án - chủ dự án đã nằm trong chữ "TsuMIND"):
 *   - bot: `type === 'Bot'` hoặc login đuôi `[bot]`;
 *   - tài khoản của chủ dự án (TsuMIND): OWNER_LOGINS;
 *   - tài khoản tự động/AI không phải người: AUTOMATION_LOGINS.
 * Có `GITHUB_TOKEN` thì dùng (CI); không có vẫn chạy (60 lượt/giờ là đủ cho ~10 repo).
 *
 * Phase TEAM (ADR-0008 mục 4): ghi thêm `packages/auth/src/eco-contributors.json` - người đóng góp đã lọc của repo
 * PUBLIC, khoá theo ID SỐ GitHub (không theo login: login đổi được và người khác chiếm lại được tên cũ). auth-service
 * và content-service đối chiếu ID này với liên kết GitHub đã xác minh qua OAuth (`OAuthAccount.providerAccountId`)
 * để mở hồ sơ công khai cho người đóng góp + hiện "Ứng dụng đã đóng góp". Tệp này KHÔNG vào bundle trình duyệt.
 *
 * Phase ECO-h: ghi thêm danh sách người đóng góp THEO REPO cho modal "Cộng đồng · N" của thẻ app -
 * `apps/frontend-main/public/nguoi-dong-gop/<owner>--<tên>.json` (login, ID số, số đóng góp; trang nạp LƯỜI khi bấm
 * nhãn, không vào bundle) + avatar tải về lúc chụp, thu về WebP 48 px tự host ở `public/nguoi-dong-gop/a/<id>.webp`:
 * trình duyệt KHÔNG gọi GitHub (riêng tư người xem + CSP `img-src`). Avatar không còn ai dùng thì xoá. Cần `sharp`
 * (devDependency gốc, ghim chính xác 0.35.5: đổi bản libvips là mã hoá lại cả trăm WebP - workflow chạy `npm ci` trước).
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ECOSYSTEM = path.join(ROOT, 'packages', 'ui', 'src', 'lib', 'ecosystem.ts');
const OUT = path.join(ROOT, 'packages', 'ui', 'src', 'lib', 'contributors.json');
const OUT_PEOPLE = path.join(ROOT, 'packages', 'auth', 'src', 'eco-contributors.json');
/** Danh sách theo repo + avatar tự host cho modal người đóng góp (ECO-h). */
const OUT_LIST_DIR = path.join(ROOT, 'apps', 'frontend-main', 'public', 'nguoi-dong-gop');
const OUT_AVATAR_DIR = path.join(OUT_LIST_DIR, 'a');
const AVATAR_PX = 48;
/** Login GitHub đi vào href `https://github.com/<login>` - chỉ ký tự GitHub cho phép, không đoán. */
const LOGIN_RE = /^[A-Za-z0-9-]{1,39}$/;
const AVATAR_HOST = 'https://avatars.githubusercontent.com/';

/** Tài khoản GitHub của chủ dự án - hiện chung một chữ "TsuMIND", không tính là contributor. */
// `tsumind-dev`: tài khoản làm việc (HD-0249). Tên cũ của nó KHÔNG ở đây: API trả tên mới, tên cũ không còn là người của hệ.
// Tmy156: tài khoản của chủ dự án, người tạo repo gốc TsuTmyLINK/tsutmylink (chủ dự án xác nhận 03/12/2026).
const OWNER_LOGINS = ['nguyentrangtinhsu', 'tsudev-tsudev', 'tsumind-dev', 'b4djl1h', 'Tmy156'];
/** Tài khoản tự động không phải người (GitHub không gắn `type: Bot` cho chúng). */
const AUTOMATION_LOGINS = [
  'claude',
  'copilot',
  'github-actions',
  'web-flow',
  'actions-user',
  'weblate',
  // Kiểu `User` nhưng là dịch vụ nén ảnh tự động (repo gốc TrafficMonitor, phiếu BQ1C).
  'imgbotapp',
];
const SKIP = new Set([...OWNER_LOGINS, ...AUTOMATION_LOGINS].map((l) => l.toLowerCase()));

// tsumind-org/* hoặc repo còn sống dưới tài khoản cũ tsudev-tsudev (vd. app-la-ban) - nhưng KHÔNG BAO GIỜ một
// tên đã chuyển/đổi tên (chỉ sống nhờ chuyển hướng của GitHub, ~/.claude/CLAUDE.md).
const REPO_RE = /^(tsumind-org|tsudev-tsudev)\/[A-Za-z0-9._-]+$/;
// Repo sản phẩm ở tổ chức RIÊNG của hệ (ngoài tsumind-org) - liệt kê TỪNG repo, không mở cả tổ chức. Thêm dòng chỉ
// khi tài khoản tsumind-dev là admin của tổ chức đó (`gh api user/memberships/orgs/<tổ chức>`, đo 03/12/2026
// TsuTmyLINK: admin, active). Đồng bộ với test packages/ui/test/ecosystem.test.ts.
const EXTRA_REPOS = new Set(['TsuTmyLINK/tsutmylink']); // GHLINK-MAY: repo hỏi API GitHub khi chụp người đóng góp
const OLD_NAMES = new Set([
  'tsudev',
  'tsudev-files',
  'tsudev-contact',
  'tsudev-swico',
  'swico',
  'tsudev-cwico',
  'tsudev-trafficmonitor',
  'tsudev-standards',
]);
// Repo gốc của app fork: bất kỳ chủ sở hữu nào, chỉ ký tự hợp lệ của GitHub.
const UPSTREAM_RE = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;
const MAX_PAGES = 20; // 2000 contributors - trần an toàn, vượt là dừng chứ không lặp mãi

function fail(msg) {
  console.error(`eco-contributors: ${msg}`);
  process.exit(1);
}

/** Đọc mọi `repo: '...'` trong ecosystem.ts (chỉ chấp nhận repo trong tsumind-org + EXTRA_REPOS). */
function readRepos() {
  const src = fs.readFileSync(ECOSYSTEM, 'utf8');
  const repos = [...src.matchAll(/^\s*repo:\s*'([^']+)'/gm)].map((m) => m[1]);
  if (repos.length === 0) fail('không thấy trường `repo:` nào trong ecosystem.ts');
  for (const r of repos) {
    if (!REPO_RE.test(r) && !EXTRA_REPOS.has(r))
      fail(`repo không hợp lệ (phải tsumind-org/*, tsudev-tsudev/* hoặc trong EXTRA_REPOS): ${r}`);
    const [owner, name] = r.split('/');
    if (owner === 'tsudev-tsudev' && OLD_NAMES.has(name)) fail(`repo mang tên cũ đã chuyển: ${r}`);
  }
  return [...new Set(repos)].sort();
}

/** `repo` → `upstream` cho app fork (`upstream:` ngay dòng sau `repo:` trong ecosystem.ts). */
function readUpstreams() {
  const src = fs.readFileSync(ECOSYSTEM, 'utf8');
  const map = {};
  for (const m of src.matchAll(/^\s*repo:\s*'([^']+)',[^\n]*\n\s*upstream:\s*'([^']+)'/gm)) {
    if (!UPSTREAM_RE.test(m[2])) fail(`upstream không hợp lệ: ${m[2]}`);
    map[m[1]] = m[2];
  }
  // `upstream:` lạc chỗ (không ngay sau `repo:`) sẽ bị bỏ qua im lặng - chặn ở đây.
  const all = [...src.matchAll(/^\s*upstream:\s*'([^']+)'/gm)].length;
  if (all !== Object.keys(map).length) fail('mọi `upstream:` phải nằm NGAY dòng sau `repo:`');
  return map;
}

/** Có phải người đóng góp được tính không. */
function counts(c) {
  const login = String(c.login || '');
  if (!login) return false;
  if (c.type === 'Bot' || /\[bot\]$/i.test(login)) return false;
  return !SKIP.has(login.toLowerCase());
}

function ghHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'tsudev-eco-contributors',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return headers;
}

/** `public` | `private` | `internal`; 404/403 (không đọc được) ⇒ `private` - không đoán OPEN. */
async function fetchVisibility(repo) {
  const res = await fetch(`https://api.github.com/repos/${repo}`, {
    headers: ghHeaders(),
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 404 || res.status === 403) return 'private';
  if (!res.ok) fail(`${repo}: GitHub trả ${res.status} (${(await res.text()).slice(0, 200)})`);
  const body = await res.json();
  const v = String(body.visibility || (body.private === false ? 'public' : 'private'));
  return v === 'public' ? 'public' : 'private';
}

async function fetchContributors(repo) {
  const headers = ghHeaders();
  const all = [];
  let url = `https://api.github.com/repos/${repo}/contributors?per_page=100`;
  for (let page = 0; url; page++) {
    if (page >= MAX_PAGES) fail(`${repo}: quá ${MAX_PAGES} trang contributors`);
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
    // 204 = repo rỗng (chưa commit) - không có contributor nào.
    if (res.status === 204) break;
    if (!res.ok) fail(`${repo}: GitHub trả ${res.status} (${(await res.text()).slice(0, 200)})`);
    const body = await res.json();
    if (!Array.isArray(body)) fail(`${repo}: phản hồi không phải mảng`);
    all.push(...body);
    const next = /<([^>]+)>;\s*rel="next"/.exec(res.headers.get('link') || '');
    url = next ? next[1] : null;
  }
  return all
    .filter(counts)
    .map((c) => {
      // ID số là khoá đối chiếu với OAuth - thiếu/sai kiểu thì dừng, không đoán.
      if (!Number.isSafeInteger(c.id) || c.id <= 0)
        fail(`${repo}: contributor ${c.login} thiếu id số`);
      if (!LOGIN_RE.test(String(c.login))) fail(`${repo}: login lạ ${JSON.stringify(c.login)}`);
      const contributions =
        Number.isSafeInteger(c.contributions) && c.contributions > 0 ? c.contributions : 0;
      return {
        id: String(c.id),
        login: String(c.login),
        contributions,
        avatar: String(c.avatar_url || ''),
      };
    })
    .sort((a, b) => a.login.localeCompare(b.login));
}

/** Tên tệp danh sách của một repo: `<owner>--<tên>.json` (ký tự đã qua REPO_RE/EXTRA_REPOS). */
const listName = (repo) => `${repo.replace('/', '--')}.json`;

/**
 * Nội dung tệp danh sách theo repo: xếp theo số đóng góp giảm dần rồi login - người đóng góp nhiều nhất ở trang
 * đầu. Không ghi URL avatar GitHub (trang chỉ dùng bản tự host theo `id`).
 */
function listFiles(lists) {
  const out = {};
  for (const repo of Object.keys(lists).sort()) {
    const people = [...lists[repo]]
      .sort((a, b) => b.contributions - a.contributions || a.login.localeCompare(b.login))
      .map((c) => ({ id: c.id, login: c.login, contributions: c.contributions }));
    // Không ghi `repo` vào tệp phục vụ công khai (PRODUCT_POLICY 3.10, HD-0220) - tên tệp đã là khoá.
    out[listName(repo)] = JSON.stringify({ total: people.length, people }, null, 2) + '\n';
  }
  return out;
}

/** Mọi ID cần avatar - lấy từ chính nội dung danh sách (một nguồn). */
const avatarIds = (files) =>
  new Set(Object.values(files).flatMap((txt) => JSON.parse(txt).people.map((p) => p.id)));

/** `--check`: danh sách khớp từng byte, avatar đủ (không tải lại - chỉ kiểm có tệp), không thừa tệp. */
function checkLists(files) {
  const have = fs.existsSync(OUT_LIST_DIR)
    ? fs.readdirSync(OUT_LIST_DIR).filter((f) => f.endsWith('.json'))
    : [];
  for (const f of new Set([...have, ...Object.keys(files)])) {
    let prev = '';
    try {
      prev = fs.readFileSync(path.join(OUT_LIST_DIR, f), 'utf8');
    } catch {
      /* thiếu ⇒ lệch */
    }
    if (prev !== (files[f] ?? null))
      fail(`nguoi-dong-gop/${f} lệch GitHub - chạy \`npm run eco:contributors\``);
  }
  const ids = avatarIds(files);
  const avatars = fs.existsSync(OUT_AVATAR_DIR) ? fs.readdirSync(OUT_AVATAR_DIR) : [];
  for (const id of ids)
    if (!avatars.includes(`${id}.webp`)) fail(`thiếu avatar nguoi-dong-gop/a/${id}.webp`);
  for (const f of avatars)
    if (!ids.has(f.replace(/\.webp$/, ''))) fail(`avatar thừa nguoi-dong-gop/a/${f}`);
}

/** Tải avatar GitHub rồi thu về WebP 48 px (cắt vuông). Host lạ ⇒ dừng, không tải. */
async function fetchAvatar(sharp, url) {
  if (!url.startsWith(AVATAR_HOST)) fail(`avatar ngoài ${AVATAR_HOST}: ${url}`);
  const u = new URL(url);
  u.searchParams.set('s', String(AVATAR_PX * 2));
  // `redirect: 'error'`: không đi theo chuyển hướng sang host khác. Thử 3 lần cho lỗi mạng/5xx thoáng qua.
  let last = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(u, { redirect: 'error', signal: AbortSignal.timeout(20000) });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        return sharp(buf)
          .resize(AVATAR_PX, AVATAR_PX, { fit: 'cover' })
          .webp({ quality: 80, effort: 6 })
          .toBuffer();
      }
      last = `HTTP ${res.status}`;
      if (res.status < 500 && res.status !== 429) break;
    } catch (e) {
      last = String(e && e.message ? e.message : e);
    }
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
  return { error: `avatar ${url}: ${last}` };
}

/** Ghi danh sách + avatar; xoá danh sách/avatar không còn dùng. */
async function writeLists(files, lists) {
  let sharp;
  try {
    sharp = require('sharp');
  } catch {
    fail('thiếu `sharp` (devDependency gốc) - chạy `npm ci` trước');
  }
  fs.mkdirSync(OUT_AVATAR_DIR, { recursive: true });
  for (const f of fs.readdirSync(OUT_LIST_DIR))
    if (f.endsWith('.json') && !(f in files)) fs.rmSync(path.join(OUT_LIST_DIR, f));
  for (const [f, txt] of Object.entries(files)) fs.writeFileSync(path.join(OUT_LIST_DIR, f), txt);
  const urls = new Map();
  for (const people of Object.values(lists)) for (const c of people) urls.set(c.id, c.avatar);
  for (const f of fs.readdirSync(OUT_AVATAR_DIR))
    if (!urls.has(f.replace(/\.webp$/, ''))) fs.rmSync(path.join(OUT_AVATAR_DIR, f));
  // 8 luồng song song: đủ nhanh cho vài trăm ảnh, không dồn dập máy chủ avatar.
  const queue = [...urls.entries()];
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const [id, url] = job;
      const out = path.join(OUT_AVATAR_DIR, `${id}.webp`);
      const got = await fetchAvatar(sharp, url);
      if (Buffer.isBuffer(got)) fs.writeFileSync(out, got);
      // Tải lỗi mà đã có bản cũ ⇒ giữ bản cũ (không làm cả job tuần dừng); chưa có bản nào ⇒ dừng.
      else if (fs.existsSync(out)) console.warn(`eco-contributors: giữ avatar cũ - ${got.error}`);
      else fail(got.error);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  console.log(`eco-contributors: ${Object.keys(files).length} danh sách, ${urls.size} avatar`);
}

async function main() {
  const check = process.argv.includes('--check');
  const repos = readRepos();
  const upstreams = readUpstreams();
  const result = {};
  const visibility = {};
  // id GitHub → { login, repos } (chỉ repo PUBLIC của hệ; người của repo gốc tính vào app fork).
  const people = {};
  // repo → người đóng góp (chỉ repo public có người) - nguồn danh sách modal ECO-h.
  const lists = {};
  for (const repo of repos) {
    visibility[repo] = await fetchVisibility(repo);
    // Repo không public: không đếm, không in login (không lộ gì từ repo private).
    let logins = visibility[repo] === 'public' ? await fetchContributors(repo) : [];
    const up = upstreams[repo];
    if (up && visibility[repo] === 'public') {
      if ((await fetchVisibility(up)) !== 'public') fail(`${repo}: repo gốc ${up} không public`);
      const byId = new Map(logins.map((c) => [c.id, { ...c }]));
      const upList = await fetchContributors(up);
      const extra = upList.filter((c) => !byId.has(c.id));
      // Người có mặt ở cả hai repo: cộng số đóng góp (modal hiện tổng).
      for (const c of upList) {
        const have = byId.get(c.id);
        if (have) have.contributions += c.contributions;
      }
      console.log(`  + repo gốc ${up}: ${extra.length} người khác`);
      logins = [...byId.values(), ...extra].sort((a, b) => a.login.localeCompare(b.login));
    }
    result[repo] = logins.length;
    if (logins.length > 0) lists[repo] = logins;
    for (const c of logins) {
      const p = (people[c.id] ||= { login: c.login, repos: [] });
      if (!p.repos.includes(repo)) p.repos.push(repo);
    }
    const names = logins.map((c) => c.login);
    console.log(
      `${repo} [${visibility[repo]}]: ${names.length}${names.length ? ` - ${names.join(', ')}` : ''}`
    );
  }
  // Chỉ số đếm vào JSON (tệp này vào bundle trình duyệt của / và /apps - giữ nhỏ); danh sách login
  // in ra stdout để workflow đưa vào thân PR cho người duyệt đối chiếu.
  const next = JSON.stringify({ repos: result, visibility }, null, 2) + '\n';
  const sortedPeople = {};
  for (const id of Object.keys(people).sort((a, b) => Number(a) - Number(b))) {
    sortedPeople[id] = { login: people[id].login, repos: [...people[id].repos].sort() };
  }
  const nextPeople = JSON.stringify({ contributors: sortedPeople }, null, 2) + '\n';
  const nextLists = listFiles(lists);
  if (check) {
    // Chỉ ĐỌC ở chế độ kiểm; chế độ ghi thì ghi thẳng (git diff cho biết có đổi không) - không
    // "kiểm rồi ghi" trên cùng tệp (CodeQL js/file-system-race).
    let prev = '';
    try {
      prev = fs.readFileSync(OUT, 'utf8');
    } catch {
      /* chưa có bản chụp ⇒ coi như lệch */
    }
    if (prev !== next) fail('contributors.json lệch GitHub - chạy `npm run eco:contributors`');
    let prevPeople = '';
    try {
      prevPeople = fs.readFileSync(OUT_PEOPLE, 'utf8');
    } catch {
      /* chưa có ⇒ lệch */
    }
    if (prevPeople !== nextPeople)
      fail('eco-contributors.json lệch GitHub - chạy `npm run eco:contributors`');
    checkLists(nextLists);
    console.log('eco-contributors: khớp');
    return;
  }
  fs.writeFileSync(OUT, next);
  fs.writeFileSync(OUT_PEOPLE, nextPeople);
  await writeLists(nextLists, lists);
  console.log(
    `eco-contributors: đã ghi ${path.relative(ROOT, OUT)}, ${path.relative(ROOT, OUT_PEOPLE)}`
  );
}

main().catch((e) => fail(e && e.stack ? e.stack : String(e)));
