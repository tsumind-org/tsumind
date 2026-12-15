// next-auth mặc định ghi ảnh hồ sơ GitHub/Google vào `token.picture` ⇒ `session.user.image` là URL bên thứ ba:
// cổng `id.` và `console.` chặn bằng CSP `img-src` (ảnh vỡ ở header, 15/12/2026), còn tsumind.com thì để trình
// duyệt gọi thẳng GitHub/Google. Avatar của hệ là ảnh tự host (`packages/ui` Avatar) - ĐỪNG nới CSP để chữa.

/** Gọi ở MỌI lượt của callback `jwt`, để cookie phát trước bản sửa cũng tự sạch. */
export function dropProviderPicture(token: { picture?: unknown }): void {
  delete token.picture;
}

/** Gọi ở callback `session`: cookie cũ chưa kịp phát lại vẫn không đưa ảnh ra giao diện. */
export function dropSessionImage(user: { image?: unknown }): void {
  delete user.image;
}
