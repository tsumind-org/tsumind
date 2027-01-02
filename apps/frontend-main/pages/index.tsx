import React from 'react';
import { useRecoverBuildPlaceholder } from '../lib/useRecoverBuildPlaceholder';
import Seo from '../components/Seo';
import DownloadSection from '../components/DownloadSection';
import EcoAppCard from '../components/EcoAppCard';
import HomeShowcase from '../components/HomeShowcase';
import HomeIntro from '../components/HomeIntro';
import { HomeGames, PlatformTiles, ReleasesAndTrust } from '../components/HomeSections';
import AuthorProfile from '../components/AuthorProfile';
import { useScrollReveal } from '../lib/useScrollReveal';
import RevealCell from '../components/RevealCell';
import {
  Layout,
  Button,
  Card,
  Badge,
  SectionHeading,
  EmptyState,
  ECOSYSTEM_APPS,
} from '@tsumind/ui';
import { api } from '../lib/api';
import { KIND_LABEL, STATUS_LABEL, copyrightMeta } from '../lib/projectLabels';
import type { Project, ProjectWithReleases } from '../lib/types';
import { keepStaleOnFailure } from '../lib/isr';
import { docBanKe, nhipPhienBan, phienBanTu } from '../lib/phienBan';
import type { PhienBanMap } from '../lib/phienBan';

type HomeProps = {
  projects: Project[];
  projectsFailed: boolean;
  downloads: ProjectWithReleases[];
  downloadsFailed: boolean;
  phienBan: PhienBanMap;
};

export default function Home({
  projects,
  projectsFailed,
  downloads,
  downloadsFailed,
  phienBan,
}: HomeProps) {
  const retrying = useRecoverBuildPlaceholder(projectsFailed);
  // Bật scroll-reveal cho các khối mang class `reveal` bên dưới. Hook này tự tắt
  // dưới `prefers-reduced-motion` và KHÔNG ẩn gì khi JavaScript không chạy -
  // xem lý do ở lib/useScrollReveal.ts.
  useScrollReveal();

  return (
    <Layout active="/" bare>
      <Seo
        path="/"
        description="TsuMIND - nền tảng cung cấp các giải pháp phần mềm cho người Việt: tìm, tải và cài ứng dụng Windows, Android, kèm mã SHA-256 và chữ ký số để tự kiểm tra tệp tải về."
      />

      {/* ---------- KHỐI GIỚI THIỆU ----------
          Chủ dự án 15/12/2026: màn đầu là cú lớn + chữ TSUMIND có gạch chân, cuộn thì thu về logo header
          (components/HomeIntro.tsx). 02/01/2027: thêm lại một câu mô tả + hai nút ngay dưới cú. Tìm app vẫn có ở
          Ctrl+K (header) và /apps. Nền vẫn là hoạ tiết `quang-sang` (tĩnh); KHÔNG hiệu ứng hiện dần (phiếu
          20261125-UX2). data-layout giữ để og-image và test nhận diện khối màn đầu. */}
      <section className="relative" data-layout="cong">
        <div className="tsu-quang-sang" aria-hidden="true" data-motif="quang-sang" />
        <HomeIntro />
      </section>

      <div className="max-w-6xl mx-auto px-4">
        {/* ---------- SẢN PHẨM ----------
            Mỗi thẻ mở WEBSITE RIÊNG của sản phẩm (*.tsumind.com) ở tab mới - đó là
            nơi giới thiệu đầy đủ và tải bản cài đặt của từng app. */}
        {/* Lưới 6 thẻ danh mục đã dời sang /apps (chủ dự án 25/11/2026) - trang chủ gọn: hero
            rồi tới thẳng sản phẩm. */}
        <section className="scroll-mt-16 pt-4 pb-6" id="he-sinh-thai">
          {/* Ghim dưới header khi cuộn qua lưới thẻ (globals.css .tsu-sticky-heading). */}
          <div className="tsu-sticky-heading" data-sticky-heading>
            <SectionHeading
              className="reveal"
              title="Sản phẩm của TsuMIND"
              action={
                <Button as="a" href="/apps" variant="ghost" size="sm">
                  Xem tất cả →
                </Button>
              }
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* 6 thẻ đầu ló ra ở cuối màn đầu ⇒ logo tải ngay, không lazy. */}
            {ECOSYSTEM_APPS.map((a, i) => (
              <RevealCell key={a.id}>
                <EcoAppCard app={a} ban={phienBan[a.id]} eager={i < 6} />
              </RevealCell>
            ))}
          </div>
        </section>

        {/* ---------- KHÁM PHÁ ỨNG DỤNG ----------
            Ô chọn theo nền tảng, rồi ba thẻ lớn xếp ziczac (chủ dự án yêu cầu 19/11/2026) - xem components/HomeShowcase.tsx. */}
        <section className="pt-16 pb-6">
          <SectionHeading className="reveal" title="Khám phá ứng dụng" />
          <PlatformTiles />
          <HomeShowcase />
        </section>

        <ReleasesAndTrust phienBan={phienBan} />
        <HomeGames phienBan={phienBan} />

        {/* ---------- TẢI VỀ ----------
            Đặt TRƯỚC khu "Dự án": thứ người lạ vào tsumind.com muốn làm được
            ngay là TẢI một thứ về dùng, không phải đọc mô tả dự án. Khu này tự
            ẩn khi chưa có bản phát hành nào - xem DownloadSection. */}
        <DownloadSection items={downloads} failed={downloadsFailed} />

        {/* ---------- PROJECTS ----------
            Chưa có dự án nào thì KHÔNG vẽ khối này (10/11/2026): một khối "Chưa có
            dự án nào" trên trang chủ chỉ là khoảng trống có tiêu đề. Lỗi tải thì
            VẪN vẽ để báo lỗi - im lặng khi backend chết là điều cấm ở repo này. */}
        {(projectsFailed || projects.length > 0) && (
          <section className="py-10 reveal">
            <SectionHeading
              eyebrow="Sản phẩm"
              title="Dự án của TsuMIND"
              action={
                <Button as="a" href="/projects" variant="ghost" size="sm">
                  Xem tất cả →
                </Button>
              }
            />
            <div className="grid md:grid-cols-3 gap-4">
              {/* `projectsFailed` phải được kiểm TRƯỚC `length === 0`: khi lượt gọi
                thất bại thì `projects` cũng rỗng, nên đảo thứ tự là nhánh lỗi
                không bao giờ chạy tới - đúng kiểu hỏng im lặng mà cả đợt này ra
                đời để chấm dứt. */}
              {projectsFailed ? (
                <div className="md:col-span-3">
                  <EmptyState
                    kind="failed"
                    icon="warning"
                    title={retrying ? 'Đang cập nhật nội dung…' : 'Không tải được danh sách dự án'}
                    explain="Máy chủ nội dung không trả lời. Danh sách dự án vẫn còn nguyên."
                    action={{ label: 'Mở trang dự án', href: '/projects' }}
                  />
                </div>
              ) : null}
              {projects.slice(0, 3).map((p: Project) => {
                const cr = copyrightMeta(p.copyrightStatus);
                return (
                  <Card
                    as="a"
                    hover
                    key={p.id}
                    href={`/projects/${p.slug}`}
                    className="p-5 flex flex-col group"
                  >
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      <Badge tone="neutral">{KIND_LABEL[p.kind] || p.kind}</Badge>
                      <Badge tone="outline">{STATUS_LABEL[p.status] || p.status}</Badge>
                    </div>
                    <h3 className="font-semibold text-fg text-lg leading-snug group-hover:text-link transition-colors text-balance">
                      {p.name}
                    </h3>
                    <p className="mt-2 text-sm text-fg-muted flex-1">{p.summary}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                      <Badge tone={cr.tone}>{cr.label}</Badge>
                      {p.license && <span className="font-mono">{p.license}</span>}
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        {/* ---------- Hồ sơ tác giả (ECO-c) ----------
            Thay khối hướng dẫn cảnh báo SmartScreen cũ - hướng dẫn đó nay ở
            /install#windows-canh-bao (DownloadModal trỏ tới). */}
        <AuthorProfile />
      </div>
    </Layout>
  );
}

export async function getStaticProps() {
  // Lấy đúng số mục trang này VẼ RA, không lấy cả danh sách chỉ để đếm.
  const [rProjects, rDownloads, rKe] = await Promise.all([
    api.projects(3),
    // Trần 6: trang chủ vẽ tối đa hai hàng ba thẻ. Lấy 20 rồi cắt ở client là
    // trả tiền băng thông cho thứ không hiện ra - đúng lỗi mà khối số liệu hero
    // cũ đã mắc (lấy 100 dự án chỉ để đếm).
    api.releases(6),
    docBanKe(),
  ]);

  // ISR (lib/isr.ts): dự án chết lúc dựng lại ⇒ GIỮ bản cache cũ. Khu tải về chết thì không chặn - trang vẫn có
  // giá trị, khu đó tự hiện trạng thái lỗi.
  const revalidate = nhipPhienBan(rKe.failed, keepStaleOnFailure(rProjects.failed, '/'));
  return {
    revalidate,
    props: {
      projects: rProjects.data,
      projectsFailed: rProjects.failed,
      downloads: rDownloads.data,
      downloadsFailed: rDownloads.failed,
      phienBan: phienBanTu(rKe.ke),
    },
  };
}
