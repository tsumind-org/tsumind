import { getCloudflareContext } from '@opennextjs/cloudflare';

import { CONTENT, edgeHeaders } from './services';

// Cặp versions.json + chữ ký, lấy và đệm THEO CẶP. Dùng bởi route `/.well-known/tsudev/*` (chuyển byte nguyên văn)
// và `lib/phienBan.ts` (hiện phiên bản trên trang). Lý do của hai tầng đệm: chú thích đầu route `pages/api/versions/`.
export const FRESH_MS = 5 * 60_000;

type Pair = { body: Buffer; sig: Buffer; at: number };
let pair: Pair | null = null;

export const DURABLE_KEY = 'tsudev-durable/versions-pair.json'; // TMNC-EXCEPTION: khoá object đang có dữ liệu ở R2

type R2Like = {
  get(key: string): Promise<{ text(): Promise<string> } | null>;
  put(key: string, value: string, opts?: unknown): Promise<unknown>;
};

function durableBucket(): R2Like | null {
  try {
    return (
      (getCloudflareContext().env as { NEXT_INC_CACHE_R2_BUCKET?: R2Like })
        .NEXT_INC_CACHE_R2_BUCKET ?? null
    );
  } catch {
    return null; // next dev / test không có binding
  }
}

/** Chữ ký của cặp đã ghi bền gần nhất trong isolate này - chỉ ghi lại khi cặp đổi. */
let persistedSig: string | null = null;

async function persistPair(p: Pair): Promise<void> {
  const sig = p.sig.toString('base64');
  if (sig === persistedSig) return;
  const bucket = durableBucket();
  if (!bucket) return;
  try {
    await bucket.put(
      DURABLE_KEY,
      JSON.stringify({ body: p.body.toString('base64'), sig, at: p.at }),
      { httpMetadata: { contentType: 'application/json' } }
    );
    persistedSig = sig;
  } catch {
    // ghi bền hỏng không được làm hỏng lượt phục vụ
  }
}

async function loadDurablePair(): Promise<Pair | null> {
  const bucket = durableBucket();
  if (!bucket) return null;
  try {
    const obj = await bucket.get(DURABLE_KEY);
    if (!obj) return null;
    const d = JSON.parse(await obj.text()) as { body?: string; sig?: string; at?: number };
    if (typeof d.body !== 'string' || typeof d.sig !== 'string' || typeof d.at !== 'number')
      return null;
    persistedSig = d.sig;
    return { body: Buffer.from(d.body, 'base64'), sig: Buffer.from(d.sig, 'base64'), at: d.at };
  } catch {
    return null;
  }
}

export async function fetchBytes(file: string): Promise<Buffer> {
  const url = `${CONTENT}/.well-known/tsudev/${file}`;
  const r = await fetch(url, { headers: edgeHeaders('GET', url) });
  if (r.status !== 200) throw new Error(`upstream ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

export async function getPair(now: number): Promise<Pair | null> {
  if (pair && now - pair.at < FRESH_MS) return pair;
  try {
    // Lấy `.json` rồi `.sig`, kiểm lại `.json` không đổi giữa hai lượt (dựng lại đúng lúc đó).
    for (let i = 0; i < 2; i++) {
      const body = await fetchBytes('versions.json');
      const sig = await fetchBytes('versions.json.sig');
      const again = await fetchBytes('versions.json');
      if (again.equals(body)) {
        pair = { body, sig, at: now };
        await persistPair(pair);
        return pair;
      }
    }
  } catch {
    // rơi xuống bản cũ
  }
  if (pair) return pair;
  // Isolate mới + upstream hỏng: lấy cặp bền. Giữ `at` cũ để lượt sau vẫn thử upstream trước.
  pair = await loadDurablePair();
  return pair;
}

/** Bỏ cặp đang đệm: lượt đọc kế tiếp lấy bản kê mới. */
export function dropPair() {
  pair = null;
}

/** Chỉ cho test. */
export function resetPair() {
  pair = null;
  persistedSig = null;
}
