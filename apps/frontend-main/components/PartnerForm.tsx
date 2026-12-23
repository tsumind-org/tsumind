import React, { useState } from 'react';
import { Button, Input } from '@tsumind/ui';
import { MESSAGE_MAX, MESSAGE_MIN, PARTNER_PRODUCTS, PARTNER_TOPICS } from '../lib/hopTac';
import { OPERATOR } from '../lib/legal';
import { Turnstile } from './Turnstile';

const focus =
  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const selectCls = `h-control w-full rounded-md border border-line-control bg-surface px-sp3 text-sm text-fg ${focus}`;
const labelCls = 'mb-1 text-sm font-medium text-fg-secondary';

/** Biểu mẫu hợp tác: gửi qua `/api/hop-tac` tới hộp thư liên hệ, không lưu vào cơ sở dữ liệu. */
export default function PartnerForm({ product = '' }: { product?: string }) {
  const [f, setF] = useState({
    product,
    topic: '',
    name: '',
    organization: '',
    email: '',
    phone: '',
    message: '',
  });
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState('');
  // Token Turnstile dùng một lần: gửi hỏng thì vẽ lại widget để lấy token mới.
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');

  const set =
    (k: keyof typeof f) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const { value } = e.target;
      setF((v) => ({ ...v, [k]: value }));
    };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const failed = (msg: string) => {
      setError(msg);
      setToken('');
      setAttempt((n) => n + 1);
    };
    try {
      const r = await fetch('/api/hop-tac', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...f, consent, turnstileToken: token }),
      });
      const data = (await r.json().catch(() => ({}))) as { code?: string; error?: string };
      if (r.ok && data.code) setCode(data.code);
      else failed(data.error || 'Chưa gửi được - hãy thử lại sau');
    } catch {
      failed('Chưa gửi được - hãy kiểm tra kết nối rồi thử lại');
    } finally {
      setBusy(false);
    }
  }

  if (code) {
    return (
      <div role="status" className="rounded-lg border border-line bg-surface p-6">
        <h3 className="text-lg font-semibold text-fg">Đã nhận đề nghị hợp tác</h3>
        <p className="mt-2 text-fg-secondary">
          Mã đề nghị của bạn: <strong className="font-mono text-fg">{code}</strong>. TsuMIND sẽ trả
          lời qua email <strong className="break-all text-fg">{f.email}</strong>.
        </p>
      </div>
    );
  }

  return (
    <form className="space-y-4 rounded-lg border border-line bg-surface p-6" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col">
          <label htmlFor="ht-san-pham" className={labelCls}>
            Sản phẩm
          </label>
          <select
            id="ht-san-pham"
            className={selectCls}
            value={f.product}
            onChange={set('product')}
          >
            <option value="">Toàn hệ sinh thái TsuMIND</option>
            {PARTNER_PRODUCTS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex min-w-0 flex-col">
          <label htmlFor="ht-nhu-cau" className={labelCls}>
            Nhu cầu
          </label>
          <select
            id="ht-nhu-cau"
            className={selectCls}
            value={f.topic}
            onChange={set('topic')}
            required
          >
            <option value="">Chọn nhu cầu…</option>
            {PARTNER_TOPICS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <Input
          id="ht-ten"
          label="Họ và tên"
          autoComplete="name"
          value={f.name}
          onChange={set('name')}
          minLength={2}
          maxLength={120}
          required
        />
        <Input
          id="ht-to-chuc"
          label="Tổ chức (không bắt buộc)"
          autoComplete="organization"
          value={f.organization}
          onChange={set('organization')}
          maxLength={200}
        />
        <Input
          id="ht-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={f.email}
          onChange={set('email')}
          maxLength={200}
          required
        />
        <Input
          id="ht-dien-thoai"
          label="Số điện thoại (không bắt buộc)"
          type="tel"
          autoComplete="tel"
          value={f.phone}
          onChange={set('phone')}
          maxLength={30}
        />
      </div>
      <div className="flex flex-col">
        <label htmlFor="ht-noi-dung" className={labelCls}>
          Nội dung đề nghị
        </label>
        <textarea
          id="ht-noi-dung"
          className={`min-h-36 w-full rounded-md border border-line-control bg-surface px-sp3 py-sp2 text-sm text-fg ${focus}`}
          value={f.message}
          onChange={set('message')}
          minLength={MESSAGE_MIN}
          maxLength={MESSAGE_MAX}
          required
          aria-describedby="ht-noi-dung-goi-y"
        />
        <p id="ht-noi-dung-goi-y" className="mt-1 text-xs text-fg-muted">
          Nêu mục đích, phạm vi, thời gian dự kiến. {f.message.trim().length}/{MESSAGE_MAX} ký tự
          (tối thiểu {MESSAGE_MIN}).
        </p>
      </div>
      <label className="flex items-start gap-2 text-sm text-fg-secondary">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          required
        />
        <span>
          Tôi đồng ý để TsuMIND dùng thông tin này để trả lời đề nghị, theo{' '}
          <a className="text-link underline" href="/privacy#lien-he-hop-tac">
            chính sách quyền riêng tư
          </a>
          .
        </span>
      </label>
      <Turnstile key={attempt} onToken={setToken} keyUrl="/api/report-site-key" />
      {error && (
        <p className="text-sm text-danger-ink" role="alert">
          {error}. Bạn cũng có thể viết thẳng tới{' '}
          <a className="underline" href={`mailto:${OPERATOR.email}`}>
            {OPERATOR.email}
          </a>
          .
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? 'Đang gửi…' : 'Gửi đề nghị'}
      </Button>
    </form>
  );
}
