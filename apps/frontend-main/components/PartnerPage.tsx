import React from 'react';
import { Badge, Button, Layout, ECOSYSTEM_APPS, ECO_GAMES } from '@tsumind/ui';
import Seo from './Seo';
import PageHeader from './PageHeader';
import EcoIcon from './EcoIcon';
import ExternalArrow from './ExternalArrow';
import PartnerForm from './PartnerForm';
import PlatformRow, { platformsOf } from './PlatformRow';
import { PARTNER_PRODUCTS, PARTNER_TOPICS, partnerPath } from '../lib/hopTac';
import { OPERATOR } from '../lib/legal';

const h2 = 'text-xl font-semibold text-fg';

const STEPS = [
  { title: 'Gửi đề nghị', text: 'Điền biểu mẫu ở trang này, nêu rõ mục đích và phạm vi sử dụng.' },
  { title: 'Trao đổi', text: 'TsuMIND trả lời qua email để làm rõ nhu cầu và cách thực hiện.' },
  {
    title: 'Thoả thuận bằng văn bản',
    text: 'Quyền sử dụng chỉ có hiệu lực khi hai bên đã xác nhận bằng văn bản.',
  },
];

/** Thân chung của `/hop-tac` và `/hop-tac/<id>`. */
export default function PartnerPage({ id }: { id?: string }) {
  const p = PARTNER_PRODUCTS.find((x) => x.id === id);
  const app = ECOSYSTEM_APPS.find((x) => x.id === id);
  const mark = app ?? ECO_GAMES.find((x) => x.id === id);
  return (
    <Layout active="/hop-tac" bare>
      <Seo
        title={p ? `Hợp tác về ${p.name}` : 'Liên hệ hợp tác'}
        path={p ? partnerPath(p.id) : '/hop-tac'}
        description={
          p
            ? `Liên hệ TsuMIND về bản quyền, tích hợp và triển khai ${p.name}. ${p.tagline}`
            : 'Liên hệ TsuMIND về bản quyền, tích hợp, triển khai và phân phối các sản phẩm trong hệ sinh thái.'
        }
      />
      <PageHeader
        crumbs={
          p
            ? [{ label: 'Liên hệ hợp tác', href: '/hop-tac' }, { label: p.name }]
            : [{ label: 'Liên hệ hợp tác' }]
        }
        eyebrow={
          mark && (
            <EcoIcon
              name={mark.name}
              logo={mark.logo}
              logoLight={mark.logoLight}
              tint={mark.tint}
              icon={mark.icon}
              size={56}
              eager
            />
          )
        }
        title={p ? `Hợp tác về ${p.name}` : 'Liên hệ hợp tác'}
        description={
          p
            ? p.tagline
            : 'Trao đổi trực tiếp với tác giả về bản quyền, tích hợp và triển khai sản phẩm TsuMIND.'
        }
        meta={p && <Badge tone="neutral">{p.kind}</Badge>}
        actions={
          p && (
            <>
              {p.website && (
                <Button
                  as="a"
                  href={p.website}
                  variant="ghost"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Website
                  <ExternalArrow />
                  <span className="sr-only"> (mở tab mới)</span>
                </Button>
              )}
              {p.detail && (
                <Button as="a" href={p.detail} variant="ghost">
                  Chi tiết và cài đặt
                </Button>
              )}
            </>
          )
        }
      />
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-10 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="min-w-0 space-y-10">
          {app && (
            <section aria-labelledby="ht-nen-tang">
              <h2 id="ht-nen-tang" className={h2}>
                Nền tảng hỗ trợ
              </h2>
              <PlatformRow
                className="mt-4"
                platforms={platformsOf(app)}
                other={app.otherPlatforms}
              />
            </section>
          )}
          <section aria-labelledby="ht-noi-dung-hop-tac">
            <h2 id="ht-noi-dung-hop-tac" className={h2}>
              Có thể hợp tác những gì
            </h2>
            <dl className="mt-4 space-y-4">
              {PARTNER_TOPICS.map((t) => (
                <div key={t.value}>
                  <dt className="font-medium text-fg">{t.label}</dt>
                  <dd className="mt-1 text-sm text-fg-secondary">{t.text}</dd>
                </div>
              ))}
            </dl>
            {p?.derived && (
              <p className="mt-4 text-sm text-fg-secondary">
                {p.name} kế thừa một dự án cộng đồng: phần gốc vẫn theo giấy phép của dự án gốc,
                TsuMIND chỉ trao đổi được về phần do mình phát triển.
              </p>
            )}
          </section>
          <section aria-labelledby="ht-cach-lam">
            <h2 id="ht-cach-lam" className={h2}>
              Cách làm việc
            </h2>
            <ol className="mt-4 space-y-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line-strong font-mono text-sm text-fg"
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-fg">{s.title}</p>
                    <p className="mt-1 text-sm text-fg-secondary">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <section aria-labelledby="ht-bieu-mau" className="min-w-0">
          <h2 id="ht-bieu-mau" className={`${h2} mb-4`}>
            Gửi đề nghị hợp tác
          </h2>
          <PartnerForm product={p?.id} />
          <p className="mt-4 text-sm text-fg-muted">
            Hoặc viết thẳng tới{' '}
            <a className="text-link underline" href={`mailto:${OPERATOR.email}`}>
              {OPERATOR.email}
            </a>
            .
          </p>
        </section>
      </div>
    </Layout>
  );
}
