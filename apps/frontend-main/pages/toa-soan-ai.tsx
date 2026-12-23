import React from 'react';
import { Layout, MAIN_URL } from '@tsumind/ui';
import Seo from '../components/Seo';
import PageHeader from '../components/PageHeader';

// `/toa-soan-ai` (chủ dự án yêu cầu 23/12/2026): trang TĨNH ghi lại tính năng thử nghiệm Toà soạn AI đã tắt. KHÔNG dựng
// lại tính năng. Mốc và số liệu lấy từ lịch sử git + docs/refactor-tsudev-2026-q4.md §8 + phiếu 20261110-05 - đừng gõ
// thêm số nào không có nguồn ở đó.
const DESCRIPTION =
  'Toà soạn AI là tính năng thử nghiệm của TsuMIND, phát triển từ ngày 18/08/2026 đến ngày 29/10/2026, hiện tạm dừng.';

const AGENTS = [
  {
    title: 'Phóng viên',
    text: 'Quét các nguồn tin theo lịch, chỉ lấy tiêu đề, mô tả và liên kết để đề xuất chủ đề.',
  },
  {
    title: 'Biên tập viên',
    text: 'Nghiên cứu chủ đề, viết bản thảo mới và dẫn nguồn.',
  },
  {
    title: 'Tổng biên tập',
    text: 'Thẩm định bản thảo, duyệt đăng hoặc trả về kèm góp ý.',
  },
  {
    title: 'Chuyên viên SEO',
    text: 'Hoàn thiện tiêu đề, mô tả và thẻ để bài dễ tìm.',
  },
];

const TIMELINE = [
  {
    iso: '2026-08-18',
    time: '18/08/2026',
    text: 'Bắt đầu xây dựng: bốn agent, trang quản lý và lịch chạy tự động.',
  },
  {
    iso: '2026-10-29',
    time: '29/10/2026',
    text: 'Dừng toàn bộ việc viết và đăng bài tự động.',
  },
  { iso: '2026-11-04', time: '04/11/2026', text: 'Gỡ mã của tính năng khỏi website.' },
  {
    iso: '2026-11-10',
    time: '10/11/2026',
    text: 'Gỡ hơn 570 bài blog và khoảng 50 tài liệu cũ khỏi các trang công khai.',
  },
];

const LESSONS = [
  {
    title: 'Nhiều bài không có nghĩa là hữu ích',
    text: 'Phần lớn bài là tin công nghệ, đời sống viết lại, ít liên quan tới ứng dụng của TsuMIND.',
  },
  {
    title: 'Agent duyệt agent là chưa đủ',
    text: 'Vẫn có tài liệu trùng nhau và tiêu đề sai chính tả được đăng.',
  },
  {
    title: 'Chạy tự động vẫn tốn công',
    text: 'Hệ thống vẫn cần người theo dõi hạn mức, lỗi và chất lượng nội dung.',
  },
];

const h2 = 'text-xl font-semibold text-fg';
const link = 'text-link underline';

export default function ToaSoanAiPage() {
  return (
    <Layout active="/blog" bare>
      <Seo
        title="Toà soạn AI"
        path="/toa-soan-ai"
        description={DESCRIPTION}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: 'Toà soạn AI',
          description: DESCRIPTION,
          url: `${MAIN_URL}/toa-soan-ai`,
        }}
      />
      <PageHeader
        width="narrow"
        title="Toà soạn AI"
        description="Tính năng thử nghiệm để AI tự tìm tin, viết và duyệt bài cho website."
        crumbs={[
          { label: 'Trang chủ', href: '/' },
          { label: 'Blog', href: '/blog' },
          { label: 'Toà soạn AI' },
        ]}
      />
      <div className="mx-auto max-w-4xl space-y-12 px-4 py-8">
        <section
          aria-labelledby="trang-thai"
          className="rounded-lg border border-line bg-surface p-5 md:p-6"
        >
          <h2 id="trang-thai" className={h2}>
            Đang tạm dừng
          </h2>
          <p className="mt-3 text-fg-secondary">
            Tính năng thử nghiệm Toà soạn AI được xây dựng và phát triển từ ngày{' '}
            <time dateTime="2026-08-18">18/08/2026</time> đến ngày{' '}
            <time dateTime="2026-10-29">29/10/2026</time>. Hiện tại tính năng này được tạm dừng để
            tập trung phát triển các dự án khác của TsuMIND.
          </p>
        </section>

        <section aria-labelledby="cach-hoat-dong">
          <h2 id="cach-hoat-dong" className={h2}>
            Cách hoạt động
          </h2>
          <p className="mt-3 text-fg-secondary">
            Bốn agent chia việc với nhau, mỗi agent giữ một vai như trong một toà soạn thật.
          </p>
          <ul className="mt-4 grid gap-6 sm:grid-cols-2">
            {AGENTS.map((a) => (
              <li key={a.title} className="border-t border-line pt-4">
                <h3 className="font-medium text-fg">{a.title}</h3>
                <p className="mt-2 text-sm text-fg-secondary">{a.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="cac-moc">
          <h2 id="cac-moc" className={h2}>
            Các mốc chính
          </h2>
          <ol className="mt-4 space-y-5 border-l border-line pl-6">
            {TIMELINE.map((t) => (
              <li key={t.iso} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[1.8rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-primary bg-base"
                />
                <time dateTime={t.iso} className="font-mono text-sm text-fg-muted">
                  {t.time}
                </time>
                <p className="mt-1 text-fg-secondary">{t.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="bai-hoc">
          <h2 id="bai-hoc" className={h2}>
            Điều rút ra
          </h2>
          <dl className="mt-4 grid gap-6 sm:grid-cols-3">
            {LESSONS.map((l) => (
              <div key={l.title} className="border-t border-line pt-4">
                <dt className="font-medium text-fg">{l.title}</dt>
                <dd className="mt-2 text-sm text-fg-secondary">{l.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="hien-nay">
          <h2 id="hien-nay" className={h2}>
            Nội dung hiện nay
          </h2>
          <p className="mt-3 text-fg-secondary">
            Website không còn đăng bài tự động. Bài mới do tác giả đăng thủ công ở{' '}
            <a className={link} href="/blog">
              Blog
            </a>
            , hướng dẫn sử dụng nằm ở{' '}
            <a className={link} href="/docs">
              Tài liệu
            </a>
            , còn các dự án đang phát triển có ở{' '}
            <a className={link} href="/apps">
              danh sách ứng dụng
            </a>
            .
          </p>
        </section>
      </div>
    </Layout>
  );
}
