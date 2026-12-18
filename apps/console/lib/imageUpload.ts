// Tải ảnh bài viết (UX3-e, ED-07): nén WebP ở trình duyệt (cạnh dài <= 2000 px, chất lượng 0,82) → xin URL PUT →
// PUT thẳng lên R2 → xác nhận để máy chủ kiểm byte thật. Máy chủ vẫn là bên quyết (loại, trần 5 MB, khoá).

export const MAX_EDGE = 2000;
export const WEBP_QUALITY = 0.82;
export const MAX_BYTES = 5 * 1024 * 1024;
export const ACCEPT = 'image/webp,image/png,image/jpeg,image/gif,image/avif';

/** Kích thước sau khi thu nhỏ: giữ tỉ lệ, không phóng to. */
export function fitWithin(w: number, h: number, max = MAX_EDGE): { w: number; h: number } {
  const long = Math.max(w, h);
  if (long <= max) return { w, h };
  const k = max / long;
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/** GIF giữ nguyên (nén lại làm mất hoạt ảnh); mọi ảnh khác qua canvas ra WebP. */
export async function compressToWebp(file: File): Promise<Blob> {
  if (file.type === 'image/gif') return file;
  const bmp = await createImageBitmap(file);
  try {
    const { w, h } = fitWithin(bmp.width, bmp.height);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không vẽ được ảnh');
    ctx.drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((ok) =>
      canvas.toBlob(ok, 'image/webp', WEBP_QUALITY)
    );
    if (!blob || blob.type !== 'image/webp') throw new Error('Trình duyệt không nén được WebP');
    return blob;
  } finally {
    bmp.close();
  }
}

async function call(path: string, body: unknown): Promise<Record<string, unknown>> {
  const r = await fetch(`/api/storage/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!r.ok) throw new Error(String(data.error || `Lỗi ${r.status}`));
  return data;
}

/** Tải một ảnh lên, trả URL công khai (miền media). Ném Error có thông điệp tiếng Việt khi hỏng. */
export async function uploadImage(file: File): Promise<string> {
  const blob = await compressToWebp(file);
  if (blob.size > MAX_BYTES) throw new Error('Ảnh vẫn lớn hơn 5 MB sau khi nén');
  const signed = await call('presign', { contentType: blob.type, size: blob.size });
  const put = await fetch(String(signed.url), {
    method: 'PUT',
    headers: { 'Content-Type': blob.type },
    body: blob,
  });
  if (!put.ok) throw new Error('Kho ảnh từ chối tệp tải lên');
  const done = await call('presign/confirm', { key: signed.key });
  return String(done.publicUrl);
}
