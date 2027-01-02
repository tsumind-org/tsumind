import React from 'react';
import { Layout, Card, Avatar, ECOSYSTEM_APPS, ECO_GAMES, MAIN_URL } from '@tsumind/ui';
import Seo from '../components/Seo';
import PageHeader from '../components/PageHeader';
import { api } from '../lib/api';
import { keepStaleOnFailure } from '../lib/isr';
import { OPERATOR } from '../lib/legal';
import { useRecoverBuildPlaceholder } from '../lib/useRecoverBuildPlaceholder';
import type { PublicProfile } from '../lib/types';

// `/gioi-thieu`: TsuMIND là gì, làm sản phẩm theo nguyên tắc nào. Chủ dự án chốt 02/01/2027: trang chỉ giới thiệu
// TsuMIND bằng MỘT tên, không nêu tên gọi khác, tiểu sử hay thông tin cá nhân (`test/gioiThieu.test.ts` canh).
// Đừng tự thêm thành tích, năm hoạt động hay tên cộng đồng. Số ứng dụng suy từ `ecosystem.ts`, không gõ tay.
// Trang ISR từ 02/01/2027: mục "Người đóng góp" (trước là trang /team riêng) đọc hồ sơ công khai từ máy chủ.
const DESCRIPTION =
  'TsuMIND là nền tảng cung cấp các giải pháp phần mềm phục vụ công việc hằng ngày, tối ưu cho người Việt: ứng dụng, tiện ích và công cụ số đa nền tảng.';

const PRINCIPLES = [
  {
    title: 'Ưu tiên xử lý trên thiết bị',
    text: 'Ứng dụng xử lý dữ liệu ngay trên máy của bạn khi tính năng cho phép.',
  },
  {
    title: 'Kiểm chứng được',
    text: 'Tệp cài đặt phát hành trên website có mã SHA-256 và chữ ký số để bạn tự đối chiếu trước khi cài.',
  },
  {
    title: 'Ghi công rõ ràng',
    text: 'Ứng dụng phát triển từ dự án khác ghi rõ dự án gốc và những người đã đóng góp.',
  },
];

const LUU_TRU = ECOSYSTEM_APPS.filter((a) => a.category === 'archive').length;

const h2 = 'text-xl font-semibold text-fg';
const link = 'text-link underline';

type Props = { people: PublicProfile[]; failed: boolean };

export default function GioiThieuPage({ people, failed }: Props) {
  const retrying = useRecoverBuildPlaceholder(failed);
  const facts: [string, React.ReactNode][] = [
    ['Tên gọi', 'TsuMIND'],
    ['Lĩnh vực', 'Phần mềm cho Windows, Android và nền tảng web'],
    [
      'Sản phẩm',
      `${ECOSYSTEM_APPS.length - LUU_TRU} ứng dụng đang phát triển, ${ECO_GAMES.length} trò chơi`,
    ],
    ['Website', 'tsumind.com'],
    [
      'Liên hệ',
      <a key="mail" className={link} href={`mailto:${OPERATOR.email}`}>
        {OPERATOR.email}
      </a>,
    ],
  ];

  return (
    <Layout active="/gioi-thieu" bare>
      <Seo
        title="Giới thiệu"
        path="/gioi-thieu"
        description={DESCRIPTION}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          url: `${MAIN_URL}/gioi-thieu`,
          mainEntity: {
            '@type': 'Organization',
            name: 'TsuMIND',
            description: DESCRIPTION,
            url: MAIN_URL,
          },
        }}
      />
      <PageHeader
        width="narrow"
        title="Giới thiệu TsuMIND"
        description="Nền tảng cung cấp các giải pháp phần mềm phục vụ công việc hằng ngày, tối ưu cho người Việt."
        crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Giới thiệu' }]}
      />
      <div className="mx-auto max-w-4xl space-y-12 px-4 py-8">
        <section aria-labelledby="ten-goi">
          <h2 id="ten-goi" className={h2}>
            Về TsuMIND
          </h2>
          <div className="mt-3 space-y-4 text-fg-secondary">
            <p>
              <strong className="font-semibold text-fg">TsuMIND</strong> là nền tảng cung cấp các
              giải pháp phần mềm phục vụ công việc hằng ngày và tối ưu cho người Việt: ứng dụng,
              tiện ích và công cụ số cho Windows, Android và nền tảng web.
            </p>
            <p>
              Mỗi sản phẩm bắt đầu từ một nhu cầu thực tế. Tệp cài đặt phát hành trên website có mã
              SHA-256 và chữ ký số để người dùng tự kiểm chứng trước khi cài.
            </p>
          </div>
        </section>

        <section aria-labelledby="thong-tin">
          <h2 id="thong-tin" className={h2}>
            Thông tin chung
          </h2>
          <dl className="mt-4 grid gap-x-8 gap-y-1 border-t border-line pt-4 sm:grid-cols-[auto_1fr] sm:gap-y-3">
            {facts.map(([k, v]) => (
              <React.Fragment key={k}>
                <dt className="text-sm text-fg-muted">{k}</dt>
                <dd className="mb-3 text-fg sm:mb-0">{v}</dd>
              </React.Fragment>
            ))}
          </dl>
        </section>

        <section aria-labelledby="nguon-goc">
          <h2 id="nguon-goc" className={h2}>
            Nguồn gốc ứng dụng
          </h2>
          <p className="mt-3 text-fg-secondary">
            TsuMIND hiện có {ECOSYSTEM_APPS.length} ứng dụng ở{' '}
            <a className={link} href="/apps">
              danh sách ứng dụng
            </a>
            . Một số ứng dụng kế thừa từ dự án cộng đồng và vẫn theo giấy phép của dự án gốc.
          </p>
          <p className="mt-3 text-fg-secondary">
            Một thử nghiệm đã khép lại là{' '}
            <a className={link} href="/toa-soan-ai">
              Toà soạn AI
            </a>
            .
          </p>
        </section>

        <section aria-labelledby="nguyen-tac">
          <h2 id="nguyen-tac" className={h2}>
            Nguyên tắc làm sản phẩm
          </h2>
          <dl className="mt-4 grid gap-6 sm:grid-cols-3">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="border-t border-line pt-4">
                <dt className="font-medium text-fg">{p.title}</dt>
                <dd className="mt-2 text-sm text-fg-secondary">{p.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        {(failed || people.length > 0) && (
          <section aria-labelledby="nguoi-dong-gop">
            <h2 id="nguoi-dong-gop" className={`scroll-mt-24 ${h2}`}>
              Người đóng góp
            </h2>
            <p className="mt-3 text-fg-secondary">
              Tác giả và người đóng góp mã, kể cả người đóng góp cho dự án gốc (ghi rõ ở từng hồ
              sơ). Chỉ hiện người đã bật hồ sơ công khai.
            </p>
            {failed ? (
              <p role="status" className="mt-4 text-sm text-fg-muted">
                {retrying
                  ? 'Đang cập nhật nội dung…'
                  : 'Chưa tải được danh sách người đóng góp. Vui lòng thử lại sau ít phút.'}
              </p>
            ) : (
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {people.map((p) => (
                  <li key={p.username}>
                    <a href={`/people/${encodeURIComponent(p.username)}`} className="block h-full">
                      <Card className="h-full">
                        <div className="flex items-start gap-3">
                          <Avatar name={p.username} size={48} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-fg">{p.displayName}</p>
                            <p className="text-xs text-fg-muted">@{p.username}</p>
                            {p.bio && (
                              <p className="mt-2 line-clamp-3 break-words text-sm text-fg-secondary">
                                {p.bio}
                              </p>
                            )}
                          </div>
                        </div>
                      </Card>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </Layout>
  );
}

export async function getStaticProps() {
  const r = await api.people();
  const revalidate = keepStaleOnFailure(r.failed, '/gioi-thieu');
  return { revalidate, props: { people: r.data, failed: r.failed } };
}
