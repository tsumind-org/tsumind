'use strict';
// Realtime alerting for TsuMIND (TSD §4.2). Routes error/incident alerts to
// Telegram and email. Safe no-op when credentials are absent (local dev):
// it logs what *would* be sent so the wiring is verifiable without secrets.
//
// Activate in production by setting:
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID   (Telegram routing → @nguyentrangtinhsu)
//   ALERT_EMAIL_WEBHOOK                     (POST endpoint that emails the payload)
//                                           or ALERT_EMAIL_TO with an SMTP relay.

// Mọi nội dung đi qua `redact.js` trước khi rời máy chủ: Telegram và thư là dịch vụ ngoài
// (ADR-0054 của bộ quy ước). `test/alertRedaction.test.ts` của frontend-main canh.
const { redact, shortMessage, redactError } = require('./redact');

const LEVELS = { info: 'ℹ️', warning: '⚠️', error: '🚨', critical: '🔥' };

// Basic per-process rate limit so a crash loop doesn't flood channels.
const _recent = new Map();
function _throttled(key, windowMs = 60000) {
  const now = Date.now();
  const last = _recent.get(key) || 0;
  if (now - last < windowMs) return true;
  _recent.set(key, now);
  return false;
}

/** Bản đã che của báo động - từ đây trở đi không chỗ nào còn dữ liệu gốc. */
function _clean({ service, level, message, error, context }) {
  return {
    service: redact(service || 'unknown'),
    level: level || 'info',
    message: shortMessage(message) || '(no message)',
    context: context
      ? redact(typeof context === 'string' ? context : JSON.stringify(context))
      : undefined,
    error: error ? redactError(error) : undefined,
  };
}

function _format({ service, level, message, error, context }) {
  const emoji = LEVELS[level] || 'ℹ️';
  const lines = [
    `${emoji} *TsuMIND alert* - \`${service}\``,
    `*level:* ${level}`,
    `*message:* ${message}`,
  ];
  if (context) lines.push(`*context:* ${context}`);
  if (error) lines.push('```\n' + error + '\n```');
  lines.push(`*time:* ${new Date().toISOString()}`);
  return lines.join('\n');
}

async function _sendTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    // Một dòng: `text` mang message/context/stack do nơi gọi đặt, in nguyên khối
    // nhiều dòng thì giả được dòng log khác (CodeQL js/log-injection).
    console.log(
      '[alert] TELEGRAM not configured - would send: %s',
      text
        .split('\n')
        .join(' | ')
        .replace(/[\r\n]/g, '')
    );
    return { skipped: 'telegram' };
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' }),
  });
  return { telegram: res.status };
}

async function _sendEmail(payload) {
  const hook = process.env.ALERT_EMAIL_WEBHOOK;
  const to = process.env.ALERT_EMAIL_TO || 'devnguyentrangtinhsu@gmail.com';
  if (!hook) {
    console.log(`[alert] EMAIL not configured - would email ${to}`);
    return { skipped: 'email' };
  }
  const res = await fetch(hook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to,
      subject: `[TsuMIND] ${payload.level} · ${payload.service}`,
      text: payload.message,
      meta: payload,
    }),
  });
  return { email: res.status };
}

// Fire an alert. Non-blocking-friendly: never throws.
async function alert(raw) {
  try {
    const payload = _clean(raw);
    const key = `${payload.service}:${payload.message}`.slice(0, 120);
    if ((payload.level === 'error' || payload.level === 'critical') && _throttled(key)) {
      return { throttled: true };
    }
    const text = _format(payload);
    const [tg, em] = await Promise.allSettled([_sendTelegram(text), _sendEmail(payload)]);
    return { telegram: tg.value || tg.reason, email: em.value || em.reason };
  } catch (e) {
    console.error('[alert] failed to dispatch:', e && e.message);
    return { error: e && e.message };
  }
}

module.exports = { alert };
