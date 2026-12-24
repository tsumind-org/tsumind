/**
 * Gửi báo động, và SUY GIẢM ỒN ÀO khi chưa cấu hình.
 *
 * Khi chưa có secret (`npm run cron:secret-telegram`) thì `console.error` toàn bộ nội dung, nên
 * `npm run cron:tail` vẫn đọc được. Im lặng là thứ duy nhất không được phép: một cổng canh mà hỏng
 * đường báo cũng im lặng thì nó chỉ là một cổng chết đang chạy.
 *
 * Nơi DUY NHẤT của Worker gọi Telegram; nội dung luôn qua `redact` (ADR-0054 của bộ quy ước).
 */
import { redact } from '../../../packages/observability/redact';

export interface BaoDongEnv {
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
}

export async function baoDong(env: BaoDongEnv, tieuDe: string, than: string): Promise<void> {
  const text = redact(`🚨 *TsuMIND* - ${tieuDe}\n\n${than}`);
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
    console.error('[cron] CHƯA cấu hình Telegram - báo động chỉ nằm ở log này:\n' + text);
    return;
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text,
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    // Log CẢ KHI thành công: không có nó thì không phân biệt được "đã gửi" với
    // "chưa bao giờ chạy tới đây".
    console.log(`[cron] báo động → Telegram ${res.status}`);
    if (!res.ok) console.error('[cron] Telegram từ chối:\n' + text);
  } catch (err) {
    console.error(
      '[cron] gửi báo động thất bại:',
      redact(err instanceof Error ? err.message : String(err)),
      '\n' + text
    );
  }
}
