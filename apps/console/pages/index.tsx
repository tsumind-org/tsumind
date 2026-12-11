import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Container, Icon } from '@tsumind/ui';

import { ConsoleLayout } from '../components/ConsoleLayout';
import Seo from '../components/Seo';
import { PageHeader } from '../components/ui/PageHeader';
import { Panel, StatCard } from '../components/ui/Panel';
import { areasFor } from '../lib/areas';
import { statsFor, todosFor, type StatSpec, type StatValues } from '../lib/overview';
import { useViewer } from '../lib/session';
import { MfaRequiredNotice } from '../../frontend-main/components/MfaRequiredNotice';
import { isMfaRequired } from '../../frontend-main/lib/mfa';
import { useLoader } from '../../frontend-main/lib/useLoader';

export { getServerSideProps } from '../lib/ssr';

type Snapshot = { values: StatValues; mfa: boolean };

/** Đọc mọi số liệu một lượt; hai thẻ cùng một URL GET chỉ gọi một lần. */
async function readStats(specs: StatSpec[], signal?: AbortSignal): Promise<Snapshot> {
  const now = new Date();
  const seen = new Map<string, Promise<{ status: number; body: unknown }>>();
  let mfa = false;
  const entries = await Promise.all(
    specs.map(async (spec) => {
      const { url, init } = spec.request(now);
      let pending = seen.get(url);
      if (!pending) {
        pending = fetch(url, {
          signal,
          ...(init && {
            method: init.method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(init.body),
          }),
        })
          .then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }))
          .catch(() => ({ status: 0, body: null }));
        seen.set(url, pending);
      }
      const r = await pending;
      if (isMfaRequired(r.status, r.body)) mfa = true;
      return [spec.key, r.status === 200 ? spec.read(r.body) : null] as const;
    })
  );
  return { values: Object.fromEntries(entries) as StatValues, mfa };
}

const rowLink =
  'flex items-center justify-between gap-3 px-5 py-3 text-sm text-fg hover:bg-hovered focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus';

export default function ConsoleHome() {
  const viewer = useViewer();
  const role = viewer?.role;
  const areas = areasFor(role);
  const specs = statsFor(role);
  // `null` = chưa đọc xong; đọc lại (nút Làm mới) thì giữ số cũ tới khi có số mới.
  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      const result = await readStats(statsFor(role), signal);
      if (signal?.aborted) return;
      setData(result);
      setLoading(false);
    },
    [role]
  );
  useLoader(load, specs.length > 0);

  const todos = data ? todosFor(specs, data.values) : null;

  return (
    <ConsoleLayout>
      <Seo title="Tổng quan" />
      <Container className="py-8">
        <PageHeader
          title="Trạm điều hành"
          description="Mọi thao tác ghi lên dữ liệu dùng chung của hệ TsuMIND đi qua đây, sau Cloudflare Access và tài khoản có 2FA."
          actions={
            specs.length > 0 && (
              <Button variant="secondary" size="sm" disabled={loading} onClick={() => load()}>
                Làm mới
              </Button>
            )
          }
        />
        {!viewer && (
          <p className="text-fg-secondary">
            <a href="/login" className="text-link hover:underline">
              Đăng nhập ở tsumind.com
            </a>{' '}
            rồi quay lại đây.
          </p>
        )}
        {viewer && areas.length === 0 && (
          <p className="text-fg-secondary">Tài khoản của bạn chưa có quyền vận hành khu nào.</p>
        )}

        {data?.mfa && (
          <div className="mb-6">
            <MfaRequiredNotice heading="h2" />
          </div>
        )}
        {specs.length > 0 && !data?.mfa && (
          <>
            <h2 className="sr-only">Số liệu</h2>
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy={loading}>
              {specs.map((s) => (
                <StatCard
                  key={s.key}
                  label={s.label}
                  icon={s.icon}
                  href={s.href}
                  value={data ? (data.values[s.key] ?? null) : '…'}
                  hint={data ? s.hint : 'Đang tải'}
                />
              ))}
            </div>
            <Panel title="Việc cần làm ngay" className="mb-6" flush>
              <div role="status">
                {!todos && <p className="px-5 py-4 text-sm text-fg-muted">Đang tải…</p>}
                {todos?.failed && (
                  <p className="px-5 py-4 text-sm text-fg-secondary">
                    Một số mục không đọc được - bấm Làm mới để thử lại.
                  </p>
                )}
                {todos && !todos.failed && todos.items.length === 0 && (
                  <p className="px-5 py-4 text-sm text-fg-muted">Không có việc gì đang chờ.</p>
                )}
              </div>
              {todos && todos.items.length > 0 && (
                <ul className="divide-y divide-line">
                  {todos.items.map((t) => (
                    <li key={t.key}>
                      <Link href={t.href} className={rowLink}>
                        <span>{t.text}</span>
                        <Icon name="arrow-right" size={16} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </>
        )}

        {areas.length > 0 && (
          <>
            <h2 className="mb-3 text-base font-semibold text-fg">Liên kết nhanh</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {areas.map((a) => (
                <Card
                  key={a.href}
                  as={Link}
                  href={a.href}
                  hover
                  className="block p-5 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <h3 className="mb-1 flex items-center gap-2 font-semibold text-fg">
                    <Icon name={a.icon} size={16} />
                    {a.label}
                  </h3>
                  <p className="text-sm text-fg-secondary">{a.desc}</p>
                </Card>
              ))}
            </div>
          </>
        )}
      </Container>
    </ConsoleLayout>
  );
}
