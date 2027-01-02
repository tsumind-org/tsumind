import React from 'react';
import { useSession } from 'next-auth/react';
import { Logo } from './Logo';
import { ECO_CATEGORY_LABEL, type EcoCategory } from '../lib/ecosystem';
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
const OPERATOR_PARTS: { label: string; value: string; href?: string }[] = [
  { label: 'Chủ sở hữu', value: 'Nguyễn Trang Tình Sử' },
  { label: 'Mã số thuế', value: '8536310833' },
  { label: 'Địa chỉ', value: 'An Giang, Việt Nam' },
  { label: 'Điện thoại', value: '0329 577 500', href: 'tel:0329577500' },
  { label: 'Email', value: 'contact@tsumind.com', href: 'mailto:contact@tsumind.com' },
];

const COLS: Col[] = [
  {
    title: 'Sản phẩm',
    links: [
      eco('Tất cả ứng dụng', '/apps'),
      ...(Object.keys(ECO_CATEGORY_LABEL) as EcoCategory[]).map((c) =>
        eco(ECO_CATEGORY_LABEL[c], `/apps?nhom=${c}`)
      ),
      eco('Trò chơi', '/apps#tro-choi'),
    ],
  },
  {
    title: 'Tài nguyên',
    links: [
      eco('Hướng dẫn cài đặt', '/install'),
      eco('Nhật ký phát hành', '/changelog'),
      eco('Hỗ trợ', '/ho-tro'),
      eco('Kiểm tra tệp tải về', '/install#tu-kiem'),
    ],
  },
  {
    title: 'TsuMIND',
    links: [
      eco('Giới thiệu', '/gioi-thieu'),
      // Lối vào tới hồ sơ người đóng góp (/people/*); trang /team đã gộp vào đây.
      eco('Người đóng góp', '/gioi-thieu#nguoi-dong-gop'),
      eco('Hợp tác', '/hop-tac'),
      eco('Liên hệ', '/ho-tro#lien-he'),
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
  // Cổng `id.` (CP4) - nơi DUY NHẤT có đăng nhập và trang tài khoản (chuẩn "một cổng đăng nhập").
  ['Đăng nhập', `${ID_URL}/login`],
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
        <div className="max-w-6xl mx-auto px-4 pt-12 pb-10 grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3 lg:grid-cols-[1.5fr_repeat(5,1fr)]">
          {/* Di động: lưới 2 cột cho các cột liên kết (trước 13/11/2026 là MỘT cột, chân
            trang dài hơn cả nội dung trang đăng nhập); khối giới thiệu chiếm trọn hàng. */}
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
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
          {COLS.map((c) => (
            <FooterCol key={c.title} col={c} />
          ))}
          <AccountCol />
        </div>
        <div className="max-w-6xl mx-auto px-4 pb-10">
          {/* MỘT hàng ở mọi khổ màn hình: "© TsuMIND" trái, bộ chọn giao diện phải - như
            tramon.tsumind.com. Trước 13/11/2026 khổ di động xếp cột ngược nên bộ chọn
            nằm TRÊN dòng bản quyền và giãn hết bề ngang. */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
            <span className="text-sm text-fg-muted">© TsuMIND</span>
            <ThemeToggle />
          </div>
          {/* Thông tin chủ sở hữu ở MỌI trang - hồ sơ thông báo website TMĐT với Bộ Công
            Thương đòi có ở chân trang (phiếu DK2). Nguồn: OPERATOR trong
            apps/frontend-main/lib/legal.ts; test/footerOperator.test.ts canh hai nơi khớp. */}
          {/* Ngăn cách bằng thanh đứng `|` có khoảng đệm rộng (chủ dự án yêu cầu 25/11/2026) để mắt
            tách từng mục. Dưới 640px bỏ thanh đứng (nó rơi lẻ ở đầu dòng), chỉ xuống dòng theo MỤC. */}
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:gap-x-0 leading-relaxed text-fg-muted">
            {OPERATOR_PARTS.map((part, i) => (
              <React.Fragment key={part.label}>
                {i > 0 && (
                  <span
                    className="mx-3 hidden text-line-strong select-none sm:inline"
                    aria-hidden="true"
                  >
                    |
                  </span>
                )}
                <span className="whitespace-nowrap">
                  {part.label}:{' '}
                  {part.href ? (
                    <a href={part.href} className="hover:text-fg transition-colors">
                      {part.value}
                    </a>
                  ) : (
                    part.value
                  )}
                </span>
              </React.Fragment>
            ))}
          </p>
        </div>
      </footer>
    </NavBaseProvider>
  );
};
