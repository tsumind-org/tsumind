import React, { useState } from 'react';
import { Button, Input, Modal } from '@tsumind/ui';

import { Turnstile } from './Turnstile';

export type ReportTargetType = 'POST' | 'DOC' | 'PROJECT' | 'APP' | 'PROFILE';

export const REPORT_REASONS: { value: string; label: string; hint: string }[] = [
  {
    value: 'SPAM',
    label: 'Spam hoặc quảng cáo',
    hint: 'Liên kết, mời chào không liên quan tới nội dung.',
  },
  { value: 'SAI_SU_THAT', label: 'Sai sự thật', hint: 'Thông tin sai hoặc gây hiểu nhầm.' },
  {
    value: 'VI_PHAM_BAN_QUYEN',
    label: 'Vi phạm bản quyền',
    hint: 'Sao chép nội dung của người khác khi chưa được phép.',
  },
  {
    value: 'NOI_DUNG_DOC_HAI',
    label: 'Nội dung độc hại',
    hint: 'Thù ghét, quấy rối, bạo lực hoặc mã độc.',
  },
  { value: 'LUA_DAO', label: 'Lừa đảo', hint: 'Giả mạo, chiếm đoạt tài sản hoặc thông tin.' },
  {
    value: 'DU_LIEU_CA_NHAN',
    label: 'Lộ dữ liệu cá nhân',
    hint: 'Đăng thông tin riêng tư của người khác.',
  },
  { value: 'KHAC', label: 'Lý do khác', hint: 'Hãy mô tả rõ ở ô bên dưới.' },
];

const DETAIL_MIN = 10;
const DETAIL_MAX = 2000;

type Props = {
  open: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetSlug: string;
  targetTitle: string;
};

const selectCls =
  'h-control w-full rounded-md border border-line-control bg-surface px-sp3 text-sm text-fg focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

export default function ReportDialog({
  open,
  onClose,
  targetType,
  targetSlug,
  targetTitle,
}: Props) {
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [truthful, setTruthful] = useState(false);
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [done, setDone] = useState(false);

  const hint = REPORT_REASONS.find((r) => r.value === reason)?.hint;
  const valid = reason !== '' && detail.trim().length >= DETAIL_MIN && truthful;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          targetType,
          targetSlug,
          reason,
          detail,
          evidenceUrl,
          contactEmail,
          truthful,
          turnstileToken: token,
        }),
      });
      const data = (await r.json().catch(() => ({}))) as { code?: string; error?: string };
      if (r.ok) {
        // 200 trùng báo cáo không kèm mã: vẫn là thành công với người gửi.
        setCode(data.code || '');
        setDone(true);
      } else {
        setError(data.error || 'Chưa gửi được báo cáo - hãy thử lại sau');
      }
    } catch {
      setError('Chưa gửi được báo cáo - hãy kiểm tra kết nối rồi thử lại');
    } finally {
      setBusy(false);
    }
  }
  if (done) {
    return (
      <Modal open={open} onClose={onClose} title="Đã nhận báo cáo">
        <p className="text-fg-secondary">
          Cảm ơn bạn. Người kiểm duyệt sẽ xem xét nội dung này.
          {code && (
            <>
              {' '}
              Mã báo cáo của bạn: <strong className="font-mono text-fg">{code}</strong> (hãy giữ lại
              nếu cần tra cứu).
            </>
          )}
        </p>
      </Modal>
    );
  }

  return (
    <Modal open={open} onClose={onClose} title="Báo cáo nội dung" closeButton={false}>
      <form className="space-y-4" onSubmit={submit} noValidate>
        <div>
          <p className="text-sm font-medium text-fg-secondary">Nội dung được báo cáo</p>
          <p className="mt-1 rounded-md border border-line bg-surface-sunken px-sp3 py-sp2 text-fg">
            {targetTitle}
          </p>
        </div>
        <div className="flex flex-col">
          <label htmlFor="report-reason" className="mb-1 text-sm font-medium text-fg-secondary">
            Lý do
          </label>
          <select
            id="report-reason"
            className={selectCls}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
            aria-describedby="report-reason-hint"
          >
            <option value="">Chọn lý do…</option>
            {REPORT_REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <p id="report-reason-hint" className="mt-1 text-xs text-fg-muted">
            {hint || 'Chọn lý do gần nhất với vấn đề bạn gặp.'}
          </p>
        </div>
        <div className="flex flex-col">
          <label htmlFor="report-detail" className="mb-1 text-sm font-medium text-fg-secondary">
            Mô tả chi tiết
          </label>
          <textarea
            id="report-detail"
            className="min-h-28 w-full rounded-md border border-line-control bg-surface px-sp3 py-sp2 text-sm text-fg focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            value={detail}
            maxLength={DETAIL_MAX}
            onChange={(e) => setDetail(e.target.value)}
            required
            aria-describedby="report-detail-count"
          />
          <p id="report-detail-count" className="mt-1 text-xs text-fg-muted">
            {detail.trim().length}/{DETAIL_MAX} ký tự (tối thiểu {DETAIL_MIN})
          </p>
        </div>
        <Input
          id="report-evidence"
          label="Liên kết bằng chứng (không bắt buộc)"
          type="url"
          inputMode="url"
          value={evidenceUrl}
          onChange={(e) => setEvidenceUrl(e.target.value)}
          placeholder="https://"
        />
        <Input
          id="report-email"
          label="Email liên hệ (không bắt buộc)"
          type="email"
          autoComplete="email"
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          hint="Chỉ dùng để người kiểm duyệt hỏi thêm. Không bắt buộc."
        />
        <label className="flex items-start gap-2 text-sm text-fg-secondary">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4"
            checked={truthful}
            onChange={(e) => setTruthful(e.target.checked)}
          />
          <span>Tôi xác nhận thông tin báo cáo này là trung thực.</span>
        </label>
        <Turnstile onToken={setToken} keyUrl="/api/report-site-key" />
        {error && (
          <p className="text-sm text-danger-ink" role="alert">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button type="submit" disabled={!valid || busy}>
            {busy ? 'Đang gửi…' : 'Gửi báo cáo'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
