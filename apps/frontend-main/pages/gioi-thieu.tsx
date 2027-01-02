import React from 'react';
import { Layout, Card, Avatar, ECOSYSTEM_APPS, MAIN_URL } from '@tsumind/ui';
import Seo from '../components/Seo';
import PageHeader from '../components/PageHeader';
import { api } from '../lib/api';
import { keepStaleOnFailure } from '../lib/isr';
import { OPERATOR } from '../lib/legal';
import { useRecoverBuildPlaceholder } from '../lib/useRecoverBuildPlaceholder';
import type { PublicProfile } from '../lib/types';

// `/gioi-thieu` (chủ dự án yêu cầu 15/12/2026): TsuMIND là ai, các tên gọi trước đây, mốc đổi tên. Nội dung về
// danh tính do chủ dự án cung cấp (bản 15/12/2026 tối: `gioi-thieu-tsumind.txt`) - đừng tự thêm thành tích, năm
// hoạt động hay tên cộng đồng. Số ứng dụng suy từ `ecosystem.ts`, không gõ tay.
// Trang ISR từ 02/01/2027: mục "Người đóng góp" (trước là trang /team riêng) đọc hồ sơ công khai từ máy chủ.
const FORMER_NAMES = ['tsudev', 'b4djl1h', 'yiaoling', 'Bảo Di Linh']; // TMNC-EXCEPTION: tên gọi trước đây

const DESCRIPTION =
  'TsuMIND xây dựng hệ sinh thái phần mềm phục vụ công việc hằng ngày, tối ưu cho người Việt, kết hợp 10 năm kinh nghiệm với trí tuệ nhân tạo (AI).';

// Lịch sử các tên gọi và đóng góp - đúng thứ tự, đúng chữ chủ dự án gửi (bổ sung 24/12/2026).
const HISTORY: { name: string; items: { time: string; text: string }[] }[] = [
  {
    name: 'YiaoLing',
    items: [
      {
        time: '2016',
        text: 'Nhân viên thiết kế đồ hoạ 2D-3D (PouYuen Vietnam); thành viên Food4Rhino (food4rhino.com).',
      },
      {
        time: '2017 - 2019',
        text: 'Nhân viên lập trình Macro/Plugin Rhino 3D (PouYuen Vietnam - POUCHEN GROUP).',
      },
      {
        time: '2017',
        text: 'Thành viên dự án HUTECH IT Open Day: Hệ thống quản lý bãi xe thông minh eParking.',
      },
    ],
  },
  {
    name: 'TsuDEV và Bảo Di Linh', // TMNC-EXCEPTION: tên gọi trước đây
    items: [
      {
        time: '2018 - 2020',
        text: 'Thành viên dự án HCMC FloodWatch (với tên gọi Bảo Di Linh): Hệ thống giám sát, cảnh báo ngập lụt đô thị theo thời gian thực và gợi ý lộ trình né ngập cho TP.HCM.',
      },
      {
        time: '2018 - 2021',
        text: 'Tham gia phát triển các dự án phi lợi nhuận phục vụ cộng đồng, song song với các dự án có doanh thu dành cho doanh nghiệp nhỏ tại TP.HCM, Bình Dương và Đồng Nai.',
      },
    ],
  },
  {
    name: 'B4djl1h',
    items: [
      {
        time: '2020 - 06/2026',
        text: 'Thành viên thường xuyên của Hugging Face, GitLab, Midjourney.',
      },
    ],
  },
  {
    name: 'TsuMIND',
    items: [{ time: '06/2026 - nay', text: 'Tên gọi chính thức hiện tại.' }],
  },
];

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

const h2 = 'text-xl font-semibold text-fg';
const link = 'text-link underline';

type Props = { people: PublicProfile[]; failed: boolean };

export default function GioiThieuPage({ people, failed }: Props) {
  const retrying = useRecoverBuildPlaceholder(failed);
  const facts: [string, React.ReactNode][] = [
    ['Tên gọi chính thức', 'TsuMIND'],
    ['Người sáng lập', OPERATOR.owner],
    ['Ngày công bố tên gọi', '01/06/2026'],
    ['Kinh nghiệm', '10 năm, từ thiết kế đồ hoạ 2D-3D đến lập trình phần mềm'],
    ['Nơi hoạt động', OPERATOR.address],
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
            '@type': 'Person',
            name: 'TsuMIND',
            alternateName: ['TsuDEV', ...FORMER_NAMES], // TMNC-EXCEPTION: tên gọi trước đây
            description: DESCRIPTION,
            url: MAIN_URL,
          },
        }}
      />
      <PageHeader
        width="narrow"
        title="Giới thiệu TsuMIND"
        description="Hệ sinh thái phần mềm phục vụ công việc hằng ngày, tối ưu cho người Việt."
        crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Giới thiệu' }]}
      />
      <div className="mx-auto max-w-4xl space-y-12 px-4 py-8">
        <section aria-labelledby="ten-goi">
          <h2 id="ten-goi" className={h2}>
            Về TsuMIND
          </h2>
          <div className="mt-3 space-y-4 text-fg-secondary">
            <p>
              <strong className="font-semibold text-fg">TsuMIND</strong> xây dựng hệ sinh thái phần
              mềm phục vụ công việc hằng ngày và tối ưu cho người Việt.
            </p>
            <p>
              Mỗi sản phẩm bắt đầu từ một nhu cầu thực tế và được phát triển bằng 10 năm kinh nghiệm
              kết hợp với trí tuệ nhân tạo (AI). Tệp cài đặt trên website có chữ ký số để người dùng
              tự kiểm chứng.
            </p>
            <p>
              Tên gọi TsuMIND được công bố chính thức ngày{' '}
              <time dateTime="2026-06-01">01/06/2026</time> và thay cho các tên gọi đã dùng trước
              đó:
            </p>
          </div>
          <ul className="mt-4 flex flex-wrap gap-2">
            {FORMER_NAMES.map((n) => (
              <li
                key={n}
                className="rounded-md border border-line bg-surface px-3 py-1 text-sm text-fg-secondary"
              >
                {n}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-fg-muted">
            Một số địa chỉ và mã gói phần mềm cũ vẫn hoạt động để bản đã cài tiếp tục cập nhật được.
          </p>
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

        <section aria-labelledby="lich-su">
          <h2 id="lich-su" className={h2}>
            Lịch sử các tên gọi và những đóng góp
          </h2>
          <ol className="mt-4 space-y-6 border-l border-line pl-6">
            {HISTORY.map((g) => (
              <li key={g.name} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[1.8rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-primary bg-canvas"
                />
                <p className="font-medium text-fg">{g.name}</p>
                <dl className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-[8rem_1fr]">
                  {g.items.map((it) => (
                    <React.Fragment key={`${it.time}-${it.text}`}>
                      <dt className="font-mono text-sm text-fg-muted">{it.time}</dt>
                      <dd className="mb-2 text-fg-secondary sm:mb-0">{it.text}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-fg-secondary">
            Một thử nghiệm đã khép lại trong giai đoạn này là{' '}
            <a className={link} href="/toa-soan-ai">
              Toà soạn AI
            </a>
            .
          </p>
        </section>

        <section aria-labelledby="nguon-goc">
          <h2 id="nguon-goc" className={h2}>
            Nguồn gốc ứng dụng
          </h2>
          <p className="mt-3 text-fg-secondary">
            Hệ sinh thái hiện có {ECOSYSTEM_APPS.length} ứng dụng ở{' '}
            <a className={link} href="/apps">
              danh sách ứng dụng
            </a>
            . Một số ứng dụng kế thừa từ dự án cộng đồng và vẫn theo giấy phép của dự án gốc.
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
