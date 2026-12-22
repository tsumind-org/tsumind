#!/usr/bin/env node
'use strict';
// Phông tự host + favicon dùng chung với tsumind.com: NGUỒN ở apps/frontend-main/public, chép vào public/ của console
// lúc dựng (đã gitignore) - không giữ hai bản nhị phân trong git, không tải phông từ bên thứ ba (CSP `font-src 'self'`).
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '../../frontend-main/public');
const DST = path.resolve(__dirname, '../public');
fs.mkdirSync(path.join(DST, 'fonts'), { recursive: true });
let n = 0;
for (const f of fs.readdirSync(path.join(SRC, 'fonts'))) {
  // Kèm OFL-<Ho>.txt: mỗi host phát phông đều phải phát giấy phép cạnh nó (LO-0063).
  if (!/\.woff2$|^OFL-.*\.txt$/.test(f)) continue;
  fs.copyFileSync(path.join(SRC, 'fonts', f), path.join(DST, 'fonts', f));
  n++;
}
for (const f of ['favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png']) {
  fs.copyFileSync(path.join(SRC, f), path.join(DST, f));
  n++;
}
fs.mkdirSync(path.join(DST, 'brand'), { recursive: true });
for (const f of fs.readdirSync(path.join(SRC, 'brand'))) {
  if (!f.startsWith('tsumind-')) continue;
  fs.copyFileSync(path.join(SRC, 'brand', f), path.join(DST, 'brand', f));
  n++;
}
// Avatar mặc định (`Avatar` của @tsumind/ui trỏ `/avatars[/sm]/default-NN.webp` trên CHÍNH host). Thiếu ở đây ⇒ id. bị 307 sang
// tsumind.com rồi CSP `img-src 'self'` chặn, console. bị Cloudflare Access chuyển sang trang đăng nhập ⇒ ảnh vỡ (sửa 10/12/2026).
// Chép CẢ thư mục (gồm `sm/`); test `sharedAssets.test.ts` của apps/id canh mọi thư mục mà @tsumind/ui tham chiếu.
// `eco/`: logo app hệ sinh thái của `EcosystemMenu` ở header (`ecosystem.ts` trỏ `/eco/...`) - vỡ cùng cơ chế với avatar.
for (const d of ['avatars', 'eco']) {
  fs.cpSync(path.join(SRC, d), path.join(DST, d), { recursive: true });
  n += fs.readdirSync(path.join(DST, d), { recursive: true }).length;
}
console.log(`[console] đã chép ${n} tệp dùng chung từ frontend-main/public`);
