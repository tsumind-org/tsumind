import React from 'react';
import { useSession } from 'next-auth/react';
import { Logo } from './Logo';
import { EcoMark } from './EcoMark';
import { UngHoLink } from './UngHoLink';
import { ECOSYSTEM_APPS } from '../lib/ecosystem';
import { ThemeToggle } from './ThemeToggle';
import { ID_URL } from '../lib/siteUrls';
import { NavBaseProvider, useNavBase, withBase } from '../lib/navBase';

// Riêng đăng nhập giữ đường dẫn tương đối: phiên next-auth thuộc về chính app
// đang mở, đẩy sang origin khác sẽ đăng nhập nhầm chỗ.
// Site chính: href tương đối. Origin khác (cổng `id.`) ⇒ `navBase` ghép gốc site chính (lib/navBase.tsx, phiếu LO1).
type FooterLink = [label: string, href: string, external?: boolean];

const eco = (label: string, path: string): FooterLink => [label, path];

type Col = { title: string; links: FooterLink[] };

// Thông tin chủ sở hữu (hồ sơ Bộ Công Thương, phiếu DK2). Nguồn: OPERATOR trong
// apps/frontend-main/lib/legal.ts; test/footerOperator.test.ts canh hai nơi khớp.
const OPERATOR_PARTS = [
  'Chủ sở hữu: Nguyễn Trang Tình Sử',
  'MST 8536310833',
  'An Giang, Việt Nam',
  'contact@tsumind.com',
  '0329577500',
];

const COLS: Col[] = [
  {
    title: 'Sản phẩm',
    links: [
      eco('Danh sách ứng dụng', '/apps'),
      eco('Hướng dẫn cài đặt', '/docs'),
      eco('Nhật ký phát hành', '/changelog'),
      // Trang Ủng hộ TRUNG TÂM của hệ sinh thái (phiếu 20261112-01).
      eco('Đồng hành', '/ung-ho'),
    ],
  },
  {
    title: 'Nội dung',
    links: [
      eco('Giới thiệu', '/gioi-thieu'),
      eco('Blog', '/blog'),
      // Lối vào DUY NHẤT tới /team (và từ đó /people/*): trước 14/12/2026 trang có từ #614 mà
      // không liên kết nào trỏ tới - chủ dự án "không thấy Profile trên website".
      eco('Người đóng góp', '/team'),
      eco('Tìm kiếm', '/search'),
    ],
  },
  // Cột "Tài khoản" KHÔNG nằm trong bảng tĩnh này: nó đổi theo phiên (AccountCol).
  {
    title: 'Pháp lý',
    links: [
      eco('Quyền riêng tư', '/privacy'),
      eco('Điều khoản', '/terms'),
      eco('Nội quy', '/rules'),
      // Trang bằng chứng an toàn tự kiểm chứng được (phiếu SEC2-e, 25/11/2026).
      eco('An toàn', '/security'),
    ],
  },
];

const FooterLinks = ({ links, className = '' }: { links: FooterLink[]; className?: string }) => {
  const base = useNavBase();
  return (
    <ul className={`mt-3 space-y-2 ${className}`}>
      {links.map(([label, href, external]) => (
        <li key={label}>
          {href === '/ung-ho' ? (
            <UngHoLink
              href={withBase(base, href)}
              label={label}
              className="text-sm text-fg-muted hover:text-fg transition-colors"
            />
          ) : (
            <a
              href={withBase(base, href)}
              {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="text-sm text-fg-muted hover:text-fg transition-colors"
            >
              {label}
              {external && (
                <>
                  <span aria-hidden="true"> ↗</span>
                  <span className="sr-only"> (mở tab mới)</span>
                </>
              )}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
};

const FooterCol = ({ col }: { col: Col }) => (
  <div>
    <h3 className="text-sm font-medium text-fg">{col.title}</h3>
    <FooterLinks links={col.links} />
  </div>
);

// Khách: lối vào tài khoản. Đã đăng nhập: "Đăng nhập" là lời mời vô nghĩa (chủ dự án
// báo 13/11/2026) - thay bằng hai trang của chính tài khoản, đứng đầu là Bảo mật.
const GUEST_LINKS: FooterLink[] = [
  // Cổng `id.` (CP4) - nơi DUY NHẤT có đăng nhập/đăng ký và trang tài khoản (chuẩn "một cổng đăng nhập").
  ['Đăng nhập', `${ID_URL}/login`],
  ['Tạo tài khoản', `${ID_URL}/signup`],
];
const MEMBER_LINKS: FooterLink[] = [
  ['Bảo mật tài khoản', `${ID_URL}/settings/security`],
  ['Hồ sơ tài khoản', '/settings/profile'],
];

/**
 * Cột "Tài khoản" theo phiên. Cùng khuôn chống nháy với SiteHeader: lúc phiên còn
 * `loading`, vẽ CẢ HAI danh sách và để CSS (`tsu-auth-in` / `tsu-auth-out`, theo
 * `data-auth` mà script ở _document.tsx đặt trước lần vẽ đầu) ẩn danh sách sai.
 * Chỉ để vẽ giao diện - hai trang /settings/* tự đòi phiên ở máy chủ.
 */
const AccountCol = () => {
  const { status } = useSession();
  const pending = status === 'loading';
  return (
    <div>
      <h3 className="text-sm font-medium text-fg">Tài khoản</h3>
      {(status === 'authenticated' || pending) && (
        <FooterLinks links={MEMBER_LINKS} className={pending ? 'tsu-auth-in' : ''} />
      )}
      {(status === 'unauthenticated' || pending) && (
        <FooterLinks links={GUEST_LINKS} className={pending ? 'tsu-auth-out' : ''} />
      )}
    </div>
  );
};

// Hàng biểu tượng hệ sinh thái (UI-07, thay cột 11 dòng - F-14). Website RIÊNG của từng sản phẩm mở tab mới
// (ECOSYSTEM_IDENTITY: mọi trang trong hệ liên kết qua lại); app chưa có website và trò chơi nằm ở /apps.
// Biểu tượng không có chữ kèm ⇒ tên sản phẩm là tên truy cập của liên kết (`sr-only`) và `title`.
// `EcoMark` vẽ logo thật của từng sản phẩm ở mọi origin (`id.`/`console.` có bản sao `eco/` riêng).
const EcoRow = () => {
  const base = useNavBase();
  const more = 'inline-flex min-h-11 items-center text-sm text-fg-muted hover:text-fg';
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-4">
      <h3 id="tsu-footer-eco" className="text-sm font-medium text-fg">
        Hệ sinh thái
      </h3>
      <ul className="flex flex-wrap" aria-labelledby="tsu-footer-eco">
        {ECOSYSTEM_APPS.filter((a) => a.website).map((a) => (
          <li key={a.id}>
            <a
              href={a.website}
              target="_blank"
              rel="noopener noreferrer"
              title={a.name}
              className="inline-flex h-11 w-11 items-center justify-center rounded-md transition-colors hover:bg-hovered"
            >
              <EcoMark item={a} />
              <span className="sr-only">{a.name} (mở tab mới)</span>
            </a>
          </li>
        ))}
      </ul>
      <div className="flex gap-x-4">
        <a href={withBase(base, '/apps#tro-choi')} className={more}>
          Trò chơi
        </a>
        <a href={withBase(base, '/apps')} className={more}>
          Xem tất cả →
        </a>
      </div>
    </div>
  );
};

// Chân trang kiểu supabase.com: CÙNG NỀN với trang (không dải nền riêng - dải
// nền khác màu ở cuối trang chính là "khung đứt đoạn" chủ dự án yêu cầu gỡ
// 10/11/2026), ngăn bằng một đường hairline. Hàng cuối: "© TsuMIND" bên trái, bộ
// chọn giao diện Sáng / Tối / Hệ thống bên phải - bố cục chung cho MỌI website
// trong hệ sinh thái (phiếu 20261110-05).
export const SiteFooter = ({ navBase }: { navBase?: string } = {}) => {
  const base = useNavBase(navBase);
  return (
    <NavBaseProvider base={base}>
      <footer className="mt-24 border-t border-line">
        <h2 className="sr-only">Liên kết chân trang</h2>
        <div className="max-w-6xl mx-auto px-4 pt-12 pb-10 grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-4 lg:grid-cols-[1.6fr_repeat(4,1fr)]">
          {/* Di động: lưới 2 cột cho các cột liên kết (trước 13/11/2026 là MỘT cột, chân
            trang dài hơn cả nội dung trang đăng nhập); khối giới thiệu chiếm trọn hàng. */}
          <div className="col-span-2 sm:col-span-4 lg:col-span-1">
            <Logo size={56} />
            {/*
            Câu mô tả hệ sinh thái do chủ dự án chốt 25/11/2026 - nay là BẢN MÔ TẢ CHUẨN, chép
            nguyên văn từ `.standards/docs/ECOSYSTEM_IDENTITY.md` mục 1 (v6.0.0). Đổi câu này thì đổi
            ở repo quy ước trung tâm trước, đừng sửa tại chỗ.
          */}
            <p className="mt-3 text-sm text-fg-muted max-w-xs leading-relaxed">
              <strong className="font-semibold text-fg-secondary">TsuMIND</strong> là hệ sinh thái
              ứng dụng, tiện ích và công cụ số đa nền tảng.
            </p>
          </div>
          {COLS.slice(0, 2).map((c) => (
            <FooterCol key={c.title} col={c} />
          ))}
          <AccountCol />
          {COLS.slice(2).map((c) => (
            <FooterCol key={c.title} col={c} />
          ))}
        </div>
        <div className="max-w-6xl mx-auto px-4 pb-10">
          <EcoRow />
          {/* MỘT hàng ở mọi khổ màn hình: "© TsuMIND" trái, bộ chọn giao diện phải - như
            trafficmonitor.tsudev.com. Trước 13/11/2026 khổ di động xếp cột ngược nên bộ chọn
            nằm TRÊN dòng bản quyền và giãn hết bề ngang. */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
            <span className="text-sm text-fg-muted">© TsuMIND</span>
            <ThemeToggle />
          </div>
          {/* Thông tin chủ sở hữu ở MỌI trang - hồ sơ thông báo website TMĐT với Bộ Công
            Thương đòi có ở chân trang (phiếu DK2). Nguồn: OPERATOR trong
            apps/frontend-main/lib/legal.ts; test/footerOperator.test.ts canh hai nơi khớp. */}
          {/* Ngăn cách bằng thanh đứng `|` có khoảng đệm rộng (chủ dự án yêu cầu 25/11/2026) để mắt
            tách từng mục. Khổ hẹp tự xuống dòng theo MỤC, không cắt giữa một mục. */}
          <p className="mt-4 flex flex-wrap items-center gap-y-1 text-xs leading-relaxed text-fg-muted">
            {OPERATOR_PARTS.map((part, i) => (
              <React.Fragment key={part}>
                {i > 0 && (
                  <span className="mx-3 text-line-strong select-none" aria-hidden="true">
                    |
                  </span>
                )}
                <span className="whitespace-nowrap">{part}</span>
              </React.Fragment>
            ))}
          </p>
        </div>
      </footer>
    </NavBaseProvider>
  );
};
