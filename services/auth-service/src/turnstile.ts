// Cloudflare Turnstile - bản gốc nay ở `@tsumind/auth` (BCND: content-service dùng chung, không chép).
// Giữ tệp này để mọi `import ... from './turnstile'` và test cũ không đổi.
export {
  assertTurnstileConfig,
  LOGIN_TURNSTILE_AFTER,
  turnstileBlocks,
  turnstileSecret,
  verifyTurnstile,
} from '@tsumind/auth'
export type { SiteVerifyFetcher, TurnstileResult } from '@tsumind/auth'
