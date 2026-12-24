'use strict';
// Đồ thị phụ thuộc giữa các workspace, đọc từ MÃ THẬT chứ không chỉ từ package.json.
//
// Vì sao (25/12/2026): `apps/frontend-main` dùng `@tsumind/ui` ở hàng chục tệp mà package.json không khai (npm workspaces
// vẫn nối được), nên `test:cham` bỏ sót cả bộ test website khi đổi `packages/ui`. `apps/console` và `apps/id` còn nhập
// thẳng `../../frontend-main/lib/...`, và nhiều test đọc tệp của workspace khác theo đường dẫn.
//
// Hai loại cạnh:
//   deps  - NHẬP mã: hành vi đi theo, nên lan truyền qua nhiều tầng;
//   reads - ĐỌC tệp theo đường dẫn (test quét nguồn): chỉ chạy test của chính nơi đọc, không lan truyền.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const CODE = /\.(?:[cm]?[jt]sx?|css)$/;
const PKG_REF = /['"](@tsumind\/[a-z0-9-]+)/g;
const IMPORT = /(?:\bfrom|\brequire\(|\bimport\(?|@import)\s*['"](\.[^'"]+)['"]/g;
const PATH_REF = /(?:^|[^a-z0-9-])((?:apps|packages|services)\/[a-z0-9-]+)(?![a-z0-9-])/g;

// Bỏ dòng chú thích: nhắc tên tệp trong lời giải thích không phải là phụ thuộc.
const boChuThich = (text) => text.replace(/^\s*(?:\/\/|\/?\*).*$/gm, '');
// join(ROOT, 'packages', 'ui') thành 'packages/ui'.
const noiDuongDan = (text) => text.replace(/['"]\s*,\s*['"]/g, '/');

const docJson = (tep) => JSON.parse(fs.readFileSync(tep, 'utf8'));
const trongWorkspace = (w, tep) => tep.startsWith(`${w.dir}/`);

// Danh sách workspace kèm `deps`, `reads`, `code`. `boQua`: tệp không tính - test của chính đồ thị này chứa đường dẫn
// mẫu nên sẽ tự thoả mãn.
function docWorkspace(root, boQua = []) {
  const rootPkg = docJson(path.join(root, 'package.json'));
  const globs = rootPkg.workspaces.packages || rootPkg.workspaces;
  const ws = globs
    .flatMap((g) => {
      if (!g.endsWith('/*')) return [g];
      const parent = g.slice(0, -2);
      return fs
        .readdirSync(path.join(root, parent), { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => `${parent}/${d.name}`);
    })
    .filter((d) => fs.existsSync(path.join(root, d, 'package.json')))
    .map((dir) => {
      const pkg = docJson(path.join(root, dir, 'package.json'));
      const declared = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
      return { dir, name: pkg.name, declared, hasTest: Boolean(pkg.scripts && pkg.scripts.test) };
    });

  const byName = new Map(ws.map((w) => [w.name, w.dir]));
  const dirs = new Set(ws.map((w) => w.dir));
  // `--others`: tệp mới chưa commit cũng tính, giống cách test-cham lấy danh sách tệp đổi.
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  }).split('\n');

  for (const w of ws) {
    const deps = new Set(w.declared.map((n) => byName.get(n)));
    const reads = new Set();
    w.code = '';
    for (const f of files) {
      if (!trongWorkspace(w, f) || !CODE.test(f) || boQua.includes(f)) continue;
      const abs = path.join(root, f);
      if (!fs.existsSync(abs)) continue; // đã xoá mà chưa commit
      const text = boChuThich(fs.readFileSync(abs, 'utf8'));
      const both = `${text}\n${noiDuongDan(text)}\n`;
      w.code += both;
      for (const m of text.matchAll(PKG_REF)) deps.add(byName.get(m[1]));
      for (const m of text.matchAll(IMPORT)) {
        const dich = path.posix.join(path.posix.dirname(f), m[1]);
        deps.add(dich.split('/').slice(0, 2).join('/'));
      }
      for (const m of both.matchAll(PATH_REF)) reads.add(m[1]);
    }
    const loc = (set) => Array.from(set).filter((d) => dirs.has(d) && d !== w.dir);
    w.deps = loc(deps);
    w.reads = loc(reads);
  }
  return ws;
}

// Tệp ngoài mọi workspace (render.yaml, config/, infrastructure/...) có được mã nhắc tới như một đường dẫn không.
function nhacTep(code, tep) {
  return [tep, tep.replace(/\.[^./]+$/, '')].some((t) =>
    ["'", '"', '`'].some((q) => code.includes(`/${t}${q}`) || code.includes(`${q}${t}${q}`))
  );
}

// Workspace phải chạy test khi `changed` đổi: Map thư mục → lý do.
function chonWorkspace(ws, changed) {
  const picked = new Map();
  const doi = ws.filter((w) => changed.some((f) => trongWorkspace(w, f))).map((w) => w.dir);
  const ngoai = changed.filter((f) => !ws.some((w) => trongWorkspace(w, f)));
  for (const d of doi) picked.set(d, 'tệp đổi');
  // Lan truyền theo phụ thuộc ngược tới điểm cố định.
  for (let grew = true; grew;) {
    grew = false;
    for (const w of ws) {
      const dep = picked.has(w.dir) ? undefined : w.deps.find((d) => picked.has(d));
      if (dep) {
        picked.set(w.dir, `phụ thuộc ${dep}`);
        grew = true;
      }
    }
  }
  for (const w of ws) {
    if (picked.has(w.dir)) continue;
    const doc = w.reads.find((d) => doi.includes(d)) || ngoai.find((f) => nhacTep(w.code, f));
    if (doc) picked.set(w.dir, `mã đọc ${doc}`);
  }
  return picked;
}

module.exports = { docWorkspace, chonWorkspace };
