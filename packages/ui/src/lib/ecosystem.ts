/**
 * Danh mục sản phẩm của hệ sinh thái tsudev - các app có WEBSITE RIÊNG (*.tsudev.com)
 * hoặc trang phát hành riêng trên GitHub, nằm NGOÀI cơ sở dữ liệu của tsudev.com.
 *
 * Vì sao là dữ liệu tĩnh chứ không phải bảng `Project` trong DB:
 *  - Đây là danh bạ ĐIỀU HƯỚNG ra các website khác, không phải bản phát hành do
 *    tsudev.com niêm phong + ký. Bản phát hành có chữ ký vẫn đi qua `/projects`.
 *  - SiteFooter (packages/ui) cũng cần danh sách này, mà footer không gọi API.
 *
 * Mọi đường link dưới đây ĐÃ ĐO ngày 10/11/2026 (tên + logo đo lại 13/11/2026) (curl: website 200 kèm <title>
 * đúng sản phẩm; `releases/latest` có bản phát hành; gói winget có thư mục phiên
 * bản trong microsoft/winget-pkgs; gói Scoop / Homebrew được CI của bucket và tap
 * cài thử thật - đo 11/11/2026; gói `pkg` trong kho APT/RPM pkg.tsumind.com được CI
 * của tsumind-org/linux-packages cài thật trên Ubuntu, Debian, Fedora - đo 11/11/2026). Thêm mục mới thì đo lại như vậy - một nút
 * "Tải về" trỏ vào trang 404 tệ hơn không có nút.
 *
 * Repo nằm ở `tsumind-org` (tên cũ `tsudev-org` trước 30/11/2026) - KHÔNG BAO GIỜ trỏ về tên cũ dưới `tsudev-tsudev`
 * (xem CLAUDE.md: tên repo cũ là bất khả xâm phạm).
 */

import { PKG_CATALOG } from './pkgCatalog.generated';
import CONTRIBUTORS from './contributors.json';

export type EcoPlatform = 'windows' | 'android' | 'apple' | 'linux';

export const ECO_PLATFORM_LABEL: Record<EcoPlatform, string> = {
  windows: 'Windows',
  android: 'Android',
  apple: 'macOS / iOS',
  linux: 'Linux',
};

export type EcoCategory = 'system' | 'files' | 'network' | 'utility';

export const ECO_CATEGORY_LABEL: Record<EcoCategory, string> = {
  system: 'Hệ thống',
  files: 'Tệp & dữ liệu',
  network: 'Mạng & chia sẻ',
  utility: 'Tiện ích',
};

/** Một dòng trạng thái nền tảng chưa phát hành - xem `EcoApp.otherPlatforms`. */
export type EcoOtherPlatform = {
  /** Vd. "Linux, macOS". */
  label: string;
  /** Biểu tượng hiện trước nhãn, theo thứ tự. */
  icons: readonly EcoPlatform[];
  /**
   * `na` = không áp dụng (kèm `reason`); `soon` = đang phát triển, chưa có bản tải (phiếu `20261203-WEB2`
   * Tsu Tmy LINK). KHÔNG có trạng thái cho nền tảng đã dừng: giao diện không nhắc tới chúng (HD-0193).
   */
  status: 'na' | 'soon' | 'beta';
  /** Lý do (hiện ở `title`) - bắt buộc với `na`. */
  reason?: string;
};

/** Nhãn của nền tảng không áp dụng (vd. app quản lý phân vùng trên điện thoại). */
export const ECO_NA_LABEL = 'Không áp dụng';

/** Nhãn của nền tảng đang phát triển, chưa có bản tải (`EcoOtherPlatform.status = 'soon'`). */
export const ECO_SOON_LABEL = 'Sắp có';

/** Nhãn của nền tảng đã có bản thử nghiệm (Pre-release), chưa phải bản chính thức (`status = 'beta'`, WEB-0028). */
export const ECO_BETA_LABEL = 'Bản thử nghiệm';

export type EcoApp = {
  /** Khoá ổn định - dùng cho React key và tham số chọn nhiều. */
  id: string;
  name: string;
  /** Một dòng, hiện trên thẻ. */
  tagline: string;
  category: EcoCategory;
  platforms: EcoPlatform[];
  /**
   * Nền tảng CHƯA từng phát hành mà website sản phẩm vẫn nêu trạng thái (phiếu `20261203-WEB2` TsuDisk) - hiện sau
   * `platforms`. `na` = nền tảng không cho loại app này chạy, kèm `reason`.
   */
  otherPlatforms?: readonly EcoOtherPlatform[];
  /**
   * Website sản phẩm CHÍNH LÀ ứng dụng: mở là dùng, không cần cài - hiện nền tảng "Trình duyệt" (như trò chơi). Chỉ khai
   * khi đó là cách dùng chính; app có thêm bản web phụ vẫn chỉ ghi nền tảng cài đặt.
   */
  web?: true;
  /** Trang sản phẩm riêng - mở tab mới. */
  website?: string;
  /**
   * Tên miền CŨ của website vẫn sống (chuyển hướng về `website`). Chỉ để ghép gói ở kho
   * mà bản đã phát hành còn mang `homepage` cũ - kho APT/RPM chỉ dựng lại gói khi app có
   * phiên bản mới. Không hiện ra giao diện.
   */
  oldWebsites?: readonly string[];
  /**
   * Trang tải bản mới nhất trên miền TsuMIND (website sản phẩm) - mở tab mới. KHÔNG BAO GIỜ trỏ GitHub của hệ
   * (PRODUCT_POLICY 3.10, ADR-0036, HD-0220 - test `ecosystem.test.ts` canh); không có ⇒ trang `/apps/<id>` là trang tải.
   */
  releases?: string;
  /** Mã gói winget ĐÃ có trong microsoft/winget-pkgs. */
  winget?: string;
  /** Gói Scoop (bucket tsumind-org/scoop-bucket) - suy từ catalog của bucket, không gõ tay. */
  scoop?: string;
  /**
   * Gói trong kho APT/RPM `pkg.tsumind.com` - KHÔNG gõ tay: suy từ bản chụp
   * `pkgCatalog.generated.ts` (catalog.json của kho) theo `website` = `homepage`.
   */
  pkg?: string;
  /** Kiến trúc của gói `pkg` (vd. "Linux x86-64 · ARM64"), cùng nguồn với `pkg`. */
  pkgArch?: string;
  /**
   * Nhãn OPEN (true) / PRIVATE (false) - KHÔNG gõ tay (tsudev-standards PRODUCT_POLICY 3.7.7, phiếu ECO2):
   * suy từ `visibility` của `repo` trong bản chụp `contributors.json` (`npm run eco:contributors`, chạy
   * trong CI). Chỉ `public` mới là OPEN; không có `repo`, repo không đọc được hay private ⇒ PRIVATE.
   */
  openSource: boolean;
  /**
   * Repo GitHub chứa mã nguồn `<owner>/<tên>` (`tsumind-org/*`, hoặc repo còn sống dưới `tsudev-tsudev` như
   * La bàn) - nguồn của nhãn OPEN/PRIVATE và số contributors (`scripts/eco-contributors.js` đọc trường
   * này). KHÔNG BAO GIỜ trỏ tên cũ đã chuyển/đổi tên (test canh).
   */
  repo?: string;
  /**
   * Repo GỐC `<owner>/<tên>` của app fork (phiếu BQ1C, BQ1 mục 4: "đếm cả repo gốc") - số contributors cộng người
   * KHÁC NHAU của cả `repo` và `upstream`. PHẢI đặt ngay dòng sau `repo:` (script đọc theo cặp).
   */
  upstream?: string;
  /**
   * Số người đóng góp KHÁC chủ dự án (đã lọc bot + tài khoản TsuMIND) - KHÔNG gõ tay: suy từ bản chụp
   * `contributors.json` theo `repo`. Không có `repo` ⇒ 0.
   */
  contributors?: number;
  /**
   * LOGO THẬT của app (đường dẫn trên tsudev.com) - chỉ app có logo riêng; tự lưu vì CSP `img-src` của
   * tsudev.com chỉ cho 'self'. Hai loại:
   * - WebP vuông 128px, sinh bằng `packages/brand/build-eco-icons.js` (logo đã trong suốt, đọc được ở cả hai nền);
   * - SVG nền trong suốt cho nền Tối, sinh bằng `packages/brand/build-vector-marks.js` từ logo vẽ trên ô nền
   *   tối (24/11/2026) - LUÔN đi kèm `logoLight`.
   */
  logo?: string;
  /** Bản SVG cho nền Sáng (nét trắng đổi sang màu nền gốc của logo) - bắt buộc khi `logo` là SVG. */
  logoLight?: string;
  /**
   * Ô màu riêng [màu đầu, màu cuối] của dải chuyển sắc - nền của `icon` khi app
   * CHƯA có logo riêng (favicon của nó là con cú dùng chung, đặt lên danh bạ thì
   * mọi thẻ giống hệt nhau). Mỗi app một sắc độ khác nhau; glyph vẽ màu trắng nên
   * màu đầu phải đủ đậm (>= 3:1 với trắng - WCAG 1.4.11 cho đồ hoạ).
   */
  tint: readonly [string, string];
  /** Glyph SVG nét 1.6 trên lưới 24x24 (cùng ngữ pháp với `ICONS` của packages/ui). */
  icon: string;
};

/** Nhãn kiến trúc của catalog (`x64`, `arm64`) cho người đọc. */
const ARCH_LABEL: Record<string, string> = { x64: 'x86-64', arm64: 'ARM64' };
const ARCH_ORDER: string[] = ['x64', 'arm64'];

/** So website theo dạng không có `/` cuối. */
const sameSite = (a?: string, b?: string) =>
  Boolean(a && b) && a!.replace(/\/$/, '') === b!.replace(/\/$/, '');

/**
 * Ghép gói từ catalog của BA kho (APT/RPM, Scoop, Homebrew) vào một sản phẩm, theo
 * website = homepage. KHÔNG gõ tay `pkg`/`scoop`/`brew` ở dữ liệu bên dưới - bản chụp
 * `pkgCatalog.generated.ts` (`npm run pkg:catalog`) là nguồn duy nhất, nên đổi tên gói ở
 * kho không còn để lại tên cũ trên site. Sản phẩm không có gói ở kho nào thì giữ nguyên
 * (không hiện lệnh - PACKAGING.md mục 8). Riêng winget giữ trong dữ liệu: manifest nằm ở
 * microsoft/winget-pkgs, không có catalog của mình.
 */
function withCatalog<
  T extends {
    website?: string;
    oldWebsites?: readonly string[];
    pkg?: string;
    pkgArch?: string;
    scoop?: string;
  },
>(item: T): T {
  const sites = [item.website, ...(item.oldWebsites ?? [])];
  const find = (list: readonly { name: string; homepage: string; arch: readonly string[] }[]) =>
    list.find((p) => sites.some((w) => sameSite(p.homepage, w)));
  // Homebrew (macOS) không bao giờ hiện: macOS đã dừng (HD-0193). Gói APT/RPM chỉ hiện cho app có Linux đang làm.
  const pkg = ADR0009_CONTINUING[(item as { id?: string }).id ?? '']?.includes('linux')
    ? find(PKG_CATALOG.pkg)
    : undefined;
  const scoop = find(PKG_CATALOG.scoop);
  return {
    ...item,
    ...(pkg && {
      pkg: pkg.name,
      pkgArch: `Linux ${[...pkg.arch]
        .sort((a, b) => ARCH_ORDER.indexOf(a) - ARCH_ORDER.indexOf(b))
        .map((a) => ARCH_LABEL[a] ?? a)
        .join(' · ')}`,
    }),
    ...(scoop && { scoop: scoop.name }),
  };
}

/**
 * Thứ tự nền tảng tuyệt đối Website → Windows → Android (ADR-0009, chủ dự án chốt 02/12/2026): nền tảng dưới đây
 * DỪNG cho mọi sản phẩm. Giao diện KHÔNG hiện thẻ, tab, lệnh cài hay ghi chú nào của chúng (HD-0151/HD-0193,
 * 10/12/2026); bản đã phát hành giữ ở kho, không dẫn từ giao diện.
 */
export const ADR0009_STOPPED: readonly EcoPlatform[] = ['apple', 'linux'];

/**
 * Ngoại lệ ADR-0009 mục 4 - nền tảng chủ dự án đã ấn định cho phát triển tiếp. Thêm dòng ở đây CHỈ khi bảng mục 4
 * của ADR-0009 (`.standards/docs/adr/0009-*.md`) có dòng tương ứng; test `ecosystem.test.ts` đối chiếu.
 */
export const ADR0009_CONTINUING: Readonly<Record<string, readonly EcoPlatform[]>> = {
  lotus: ['linux'], // Lotus Share làm Linux song song (ngoại lệ trong yêu cầu gốc).
};

/** Dữ liệu khai tay của một app - nhãn và số contributors KHÔNG nằm ở đây (suy ra). */
type EcoAppInput = Omit<EcoApp, 'openSource' | 'contributors'>;

/**
 * Ghép từ bản chụp GitHub `contributors.json` (`npm run eco:contributors`) theo `repo`: nhãn OPEN khi và chỉ
 * khi repo `public` (PRODUCT_POLICY 3.7.7); repo không public thì 0 contributors. `repo` chỉ là khoá tra ở lớp máy -
 * giao diện KHÔNG BAO GIỜ dẫn tới nó (PRODUCT_POLICY 3.10, HD-0220).
 */
function withGithub(app: EcoAppInput): EcoApp {
  const visibility: Record<string, string> = CONTRIBUTORS.visibility;
  const counts: Record<string, number> = CONTRIBUTORS.repos;
  const open = Boolean(app.repo && visibility[app.repo] === 'public');
  if (open) return { ...app, openSource: true, contributors: counts[app.repo!] || 0 };
  return { ...app, openSource: false, contributors: 0 };
}

/** Tác giả của một app, dạng có cấu trúc để giao diện tự trình bày (Phase UX3-m, phiếu 20261203-LO1 mục 2C). */
export type EcoAuthorship = {
  /** Luôn là TsuMIND - mọi app trong danh bạ do chủ dự án xây dựng, sở hữu. */
  author: 'TsuMIND';
  /** Người đóng góp NGOÀI tác giả, từ bản chụp `contributors.json` (repo PRIVATE luôn 0). */
  contributors: number;
  /** Không có người đóng góp ngoài ⇒ nhãn "Độc lập" (chữ 👤 chốt 10/12/2026, ECO-h). */
  selfDeveloped: boolean;
};

export function ecoAuthorship(app: Pick<EcoApp, 'contributors'>): EcoAuthorship {
  const contributors = Math.max(0, app.contributors ?? 0);
  return { author: 'TsuMIND', contributors, selfDeveloped: contributors === 0 };
}

// Nhãn tác giả trên thẻ (ECO-h, chữ 👤 CHỐT 10/12/2026 theo ADR-0021 - chỉ tiếng Việt): "Độc lập" thay "Tự phát
// triển", "Cộng đồng: N người đóng góp" (chủ dự án đổi 15/12/2026, thay "Cộng đồng · N"). KHÔNG dùng
// "Self"/"Contributor".
export const ECO_SELF_LABEL = 'Độc lập';
export const ecoContributorsLabel = (n: number): string => `Cộng đồng: ${n} người đóng góp`;
/** Bản cho trình đọc màn hình - nay trùng nhãn hiển thị; giữ tên để không gãy chỗ nhập. */
export const ecoContributorsSrLabel = ecoContributorsLabel;

/**
 * Dòng tác giả dạng chữ trơn (đọc màn hình, mô tả, chỗ không vẽ được ảnh): "Tác giả: TsuMIND - Độc lập" hoặc
 * "Tác giả: TsuMIND - Cộng đồng: 3 người đóng góp". Thẻ app vẽ bằng ảnh chữ TSUMIND + nhãn, không dùng chuỗi này.
 */
export function ecoAuthorLine(app: Pick<EcoApp, 'contributors'>): string {
  const a = ecoAuthorship(app);
  return `Tác giả: ${a.author} - ${a.selfDeveloped ? ECO_SELF_LABEL : ecoContributorsSrLabel(a.contributors)}`;
}

export const ECOSYSTEM_APPS: EcoApp[] = (
  [
    {
      id: 'trafficmonitor',
      // Tên sản phẩm TsuTramon từ 24/11/2026 (repo tsumind-org/tsutramon, phiếu 20261124-TM1).
      // GIỮ: id `trafficmonitor` (data-product, logo). Gói Scoop `tsutramon` từ 04/12/2026 (phiếu WEB-0004).
      // winget CHƯA có: đích là `tsumind.TsuTramon` (HD-0217, NAMING_CONVENTION 21.4 - PR mã cũ
      // `tsudev.TrafficMonitor` #477193 đóng, nộp lại mã mới); đừng thêm trường `winget` trước khi gói vào kho.
      name: 'TsuTramon',
      tagline:
        'Theo dõi tốc độ mạng, CPU, RAM trên thanh tác vụ Windows - bản Việt hoá, gia cố bảo mật của TrafficMonitor.',
      category: 'system',
      platforms: ['windows'],
      // Tên miền tsumind.com từ TM10 (đo 03/12/2026: tramon.tsudev.com 301 sang đây).
      website: 'https://tramon.tsumind.com',
      repo: 'tsumind-org/tsutramon', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      upstream: 'zhongyang219/TrafficMonitor',
      logo: '/eco/trafficmonitor.webp',
      tint: ['#4f46e5', '#312e81'],
      icon: 'M4.5 17a7.5 7.5 0 1 1 15 0M12 17l3.6-5.2M7.6 13.4h.01M12 9.6v.01M16.4 13.4h.01',
    },
    {
      id: 'cwico',
      // Tên sản phẩm TsuCwico từ 16/11/2026 (repo tsumind-org/tsucwico, phiếu 20261116-90).
      // GIỮ: id `cwico`, cwico.tsudev.com, logo. winget `tsudev.cwico` đổi sang `tsumind.TsuCwico` khi gói mới vào kho (HD-0217).
      name: 'TsuCwico',
      tagline:
        'Rà quét sâu và gỡ phần mềm thừa trên Windows - chặn cứng thành phần hệ thống, tạo điểm khôi phục trước mỗi lần chạy.',
      category: 'system',
      platforms: ['windows'],
      website: 'https://cwico.tsumind.com', // đo 03/12/2026: cwico.tsudev.com 301 sang đây
      oldWebsites: ['https://cwico.tsudev.com'],
      winget: 'tsudev.cwico', // TMNC-EXCEPTION: tsumind.TsuCwico chưa có trong winget-pkgs (15/12/2026), hạn 31/01/2027
      repo: 'tsumind-org/tsucwico', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      // Logo riêng do chủ dự án giao 13/11/2026 (packages/brand/source/eco/) - repo cwico
      // nhận phiếu 20261113-01 để dùng nó cho app + website.
      logo: '/eco/cwico.webp',
      tint: ['#e11d48', '#881337'],
      icon: 'M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5.5M14 11v5.5',
    },
    {
      id: 'swico',
      // Tên sản phẩm TsuSwico từ 16/11/2026 (ADR-0001 repo tsumind-org/tsuswico, phiếu 20261116-S1).
      // GIỮ: id `swico`, swico.tsudev.com, lệnh swico.exe. winget `tsudev.SWICO` đổi sang `tsumind.TsuSwico` khi gói mới vào kho (HD-0217).
      name: 'TsuSwico',
      tagline:
        'Kiểm tra bản quyền Windows, Office và thu thập cấu hình phần cứng bằng một tệp .exe - dữ liệu không rời khỏi máy.',
      category: 'system',
      platforms: ['windows'],
      website: 'https://swico.tsumind.com', // đo 03/12/2026: swico.tsudev.com 301 sang đây
      oldWebsites: ['https://swico.tsudev.com'],
      winget: 'tsudev.SWICO', // TMNC-EXCEPTION: tsumind.TsuSwico chưa có trong winget-pkgs (15/12/2026), hạn 31/01/2027
      repo: 'tsumind-org/tsuswico', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      logo: '/eco/swico.webp',
      tint: ['#059669', '#064e3b'],
      icon: 'M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6zM8.8 12.2l2.2 2.2 4.4-4.4',
    },
    {
      id: 'disk',
      // Sản phẩm mới 16/11/2026 (phiếu 20261116-D1, repo tsumind-org/tsudisk); logo riêng 17/11/2026 (phiếu
      // 20261117-D2). Gói Scoop `tsudisk` từ 17/11/2026 (phiếu 20261117-D3) - tự lấy từ catalog, không khai tay.
      name: 'TsuDisk',
      tagline:
        'Quản lý phân vùng ổ cứng Windows an toàn: phân tích, lập kế hoạch, mở rộng ổ C: kể cả khi phân vùng Recovery chắn đường.',
      category: 'system',
      platforms: ['windows'],
      // Điện thoại không áp dụng (phiếu 20261203-WEB2, đo disk.tsumind.com 03/12/2026). Chỉ ghi Android: iOS thuộc nhóm
      // đã dừng (ADR-0009) nên giao diện không nhắc tới, kể cả ở dòng "không áp dụng" (ECO-g, HD-0193).
      otherPlatforms: [
        {
          label: 'Android',
          icons: ['android'],
          status: 'na',
          reason: 'Điện thoại không cho ứng dụng quản lý phân vùng ổ đĩa',
        },
      ],
      website: 'https://disk.tsumind.com', // phiếu 20261203-WEB1; tên cũ vẫn 200
      oldWebsites: ['https://disk.tsudev.com'],
      repo: 'tsumind-org/tsudisk', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      logo: '/eco/disk.svg',
      logoLight: '/eco/disk-light.svg',
      tint: ['#b45309', '#78350f'],
      icon: 'M4 13 6 5h12l2 8M4 13h16v6H4zM8 16h5M16.5 16h.01',
    },
    {
      id: 'tmylink',
      // Ra mắt website 03/12/2026 (phiếu 20261203-WEB1 dựng mới, 20261203-WEB2 ra mắt; đo tmylink.tsumind.com 200,
      // /en/ 200). Repo ở tổ chức RIÊNG `TsuTmyLINK` (ngoài tsumind-org), công khai. Release đầu v26.12.0401 (03/12/2026)
      // + gói Scoop `tsutmylink` (suy từ catalog) ⇒ Windows có bản tải (phiếu WEB-0002 3c/3d); winget chưa có (winget-pkgs
      // #496348 chờ duyệt). Android có bản tải từ v26.12.0803 (09/12/2026, phiếu WEB-0012: APK ký riêng trên Release, Google
      // Play sau). Danh mục "văn phòng / công việc" của phiếu
      // chưa có trong `EcoCategory` ⇒ xếp "Tiện ích". Logo mới 10/12/2026 (phiếu WEB-0021): hai SVG chép nguyên từ
      // `tmylink.tsumind.com/brand/`; `tint`/`icon` chỉ còn là dự phòng. Màu bản sắc mới 11/12/2026 (phiếu WEB-0025,
      // `tokens/products/tmylink` bộ quy ước >= 13.77.0: xanh coban #0148CB) và chỉ còn Windows + Android - gỡ dòng
      // nền tảng đã dừng (PRODUCT_POLICY 5.1 điểm 4a, HD-0193).
      name: 'Tsu Tmy LINK',
      tagline:
        'Bàn làm việc số cho cán bộ xã, phường: mọi hệ thống, văn bản và hạn xử lý ở một chỗ; dữ liệu chỉ ở trên máy.',
      category: 'utility',
      platforms: ['windows', 'android'],
      website: 'https://tmylink.tsumind.com',
      // Trang Release, không link thẳng tệp có số phiên bản (WEB-0002 3c).
      repo: 'TsuTmyLINK/tsutmylink', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      logo: '/eco/tmylink.svg',
      logoLight: '/eco/tmylink-light.svg',
      tint: ['#0148cb', '#012a7a'],
      icon: 'M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1',
    },
    {
      id: 'files',
      // Tên sản phẩm TsuFiles từ 12/11/2026 (ADR-0003 repo tsumind-org/tsufiles). Gói Scoop/Homebrew `tsufiles` từ
      // 04/12/2026 (WEB-0004, LO-0011); gói APT/RPM vẫn `tsudev-files` - suy từ catalog, đừng gõ tay.
      name: 'TsuFiles',
      tagline:
        'Chuyển đổi tệp ngoại tuyến bằng kéo thả - hơn 260 định dạng, không tải tệp lên mạng.',
      category: 'files',
      // Chỉ nền tảng đang làm (HD-0193, 11/12/2026): bản cuối của macOS/Linux vẫn ở Release, không dẫn từ giao diện.
      platforms: ['windows'],
      website: 'https://files.tsumind.com', // phiếu 20261202-WEB1
      repo: 'tsumind-org/tsufiles', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      upstream: 'KnifeLemon/Filee',
      // Phiếu WEB-0022 (10/12/2026): SVG nền trong suốt của files.tsumind.com, một tệp cho cả Sáng/Tối.
      logo: '/eco/files.svg',
      tint: ['#7c3aed', '#4c1d95'],
      icon: 'M6 3h7l5 5v4M6 3v18h6M13 3v5h5M14.5 17H21M18.5 14.5 21 17l-2.5 2.5',
    },
    {
      id: 'lotus',
      // Đổi tên thành Lotus Share 12/11/2026 (phiếu ~/projects/logs/handover/20261112-02_yeu-cau-dong-goi-
      // doi-ten-lotus-share.md): repo, gói APT/RPM, Scoop, Homebrew đều là `lotus-share`; gói cũ
      // `tsudev-lotus` chỉ còn là gói chuyển tiếp. Đo 12/11/2026. Đo 04/12/2026: lotus.tsumind.com 200 và cả hai tên
      // khai canonical tên mới (tên cũ vẫn 200, là homepage gói ở kho). Phiếu WEB-0014 (09/12/2026): tagline theo câu mô tả ngắn
      // của website (bỏ "giao diện tiếng Việt" - mọi sản phẩm chỉ tiếng Việt, ADR-0021); chỉ liệt kê nền tảng đang làm (HD-0193).
      name: 'Lotus Share',
      tagline:
        'Gửi tệp và tin nhắn giữa điện thoại, máy tính trong cùng mạng Wi-Fi, không cần Internet, mã hóa đầu cuối.',
      category: 'network',
      platforms: ['windows', 'android', 'linux'],
      website: 'https://lotus.tsumind.com',
      repo: 'tsumind-org/lotus-share', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      upstream: 'localsend/localsend',
      logo: '/eco/lotus.webp',
      tint: ['#db2777', '#831843'],
      icon: 'M20.5 3.5 3.5 10l6.5 2.8L13 20zM10 12.8 20.5 3.5',
    },
    {
      id: 'sounddb',
      // Sản phẩm mới 17/11/2026 (phiếu 20261117-SD1, repo tsumind-org/sound-db, Apache-2.0). Đăng nhập bằng tài khoản
      // tsudev qua OIDC (client `sounddb`). Logo riêng từ 20/11/2026 (phiếu LG1, lấy từ website app). Bản đầu v26.11.1704 (17/11/2026) vào cả ba kho gói ⇒ ngoại lệ C4 tạm đã gỡ.
      name: 'Sound Db',
      tagline: 'Máy đo âm thanh chính xác: dB, phổ FFT, octave, cao độ - có cả bản chạy trên web.',
      category: 'utility',
      platforms: ['android', 'windows'],
      // Tên miền đổi 20/11/2026 (sound-db ADR-0007, phiếu SDB2); tên cũ giữ vĩnh viễn qua chuyển hướng.
      website: 'https://sound.tsumind.com', // đo 12/12/2026: canonical đã là tên mới; tên cũ vẫn 200
      oldWebsites: ['https://sound.tsudev.com', 'https://sounddb.tsudev.com'],
      repo: 'tsumind-org/sound-db', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      logo: '/eco/sounddb.svg',
      logoLight: '/eco/sounddb-light.svg',
      tint: ['#0f766e', '#134e4a'],
      icon: 'M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2M21 12h0',
    },
    {
      id: 'qulythuchi',
      // Sản phẩm mới 18/11/2026 (phiếu 20261118-QT3, repo tsumind-org/qulythuchi, AGPL-3.0). Từ 05/12/2026 KHÔNG tài khoản,
      // không máy chủ - dữ liệu mã hoá chỉ ở trên máy (ADR-0025 của repo đó, ADR-0008 bộ quy ước; phiếu WEB-0007).
      // Logo riêng từ 20/11/2026 (phiếu LG1, lấy từ website app).
      // Bản web /app/ dùng được ngay; bản cài ra ở P10 của repo đó ⇒ ngoại lệ C4 tạm (test/installChannels).
      name: 'Quly Thu Chi',
      tagline:
        'Quản lý thu chi cá nhân, dữ liệu mã hóa và chỉ ở trên máy: không tài khoản, không máy chủ.',
      category: 'utility',
      platforms: ['android', 'windows'],
      website: 'https://qulythuchi.tsumind.com', // đo 03/12/2026: qulythuchi.tsudev.com 301 sang đây
      oldWebsites: ['https://qulythuchi.tsudev.com'],
      repo: 'tsumind-org/qulythuchi', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      logo: '/eco/qulythuchi.webp',
      tint: ['#0369a1', '#0c4a6e'],
      icon: 'M3 7h18v12H3zM3 7l3-3h12l3 3M16 13h2',
    },
    {
      id: 'compass',
      name: 'La bàn',
      tagline:
        'La bàn thông minh: bắc thực theo mô hình từ trường WMM, toạ độ, độ cao, thước thuỷ - không quảng cáo theo dõi.',
      category: 'utility',
      platforms: ['android'],
      website: 'https://compass.tsumind.com', // đo 15/12/2026: compass.tsudev.com 301 sang đây
      oldWebsites: ['https://compass.tsudev.com'],
      // Repo PUBLIC (đo 25/11/2026) ⇒ OPEN. Giữ nguyên chủ `tsudev-tsudev` - KHÔNG chuyển/đổi tên repo.
      repo: 'tsudev-tsudev/app-la-ban', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      logo: '/eco/compass.webp',
      tint: ['#2563eb', '#1e3a8a'],
      icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
    },
    {
      id: 'contact',
      // Tên sản phẩm TsuContact từ 16/11/2026 (repo tsumind-org/tsucontact, phiếu 20261116-C1).
      // GIỮ: id `contact`, contact.tsudev.com. Winget chưa phát hành ⇒ chưa khai; đích `tsumind.TsuContact` (HD-0217).
      name: 'TsuContact',
      tagline:
        'Chuyển danh bạ CSV sang vCard (.vcf) để nạp vào điện thoại, có xem trước từng trang.',
      category: 'files',
      platforms: ['windows'],
      // Website lên 10/11/2026 (phiếu 20261110-04 của repo tsudev-contact; đo 200 + <title>).
      website: 'https://contact.tsudev.com',
      repo: 'tsumind-org/tsucontact', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      logo: '/eco/contact.svg',
      logoLight: '/eco/contact-light.svg',
      tint: ['#0284c7', '#0c4a6e'],
      icon: 'M4 5h16v14H4zM9 11.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5.8 16.5a3.4 3.4 0 0 1 6.4 0M14 9.5h4M14 13h4',
    },
    {
      id: 'scan',
      // Phiếu WEB-0011 (08/12/2026, dựng mới) + WEB-0013 (09/12/2026, ra mắt): scan.tsumind.com đo 200 ⇒ khai `website`.
      // WEB-0028 (11/12/2026): Android có bản thử nghiệm 26.12.1101-beta.1 (Pre-release) ⇒ `platforms` vẫn rỗng,
      // Android "Bản thử nghiệm", Windows "Sắp có". Nút tải trỏ khối Tải về của website, không trỏ thẳng APK.
      // Logo riêng từ phiếu WEB-0003 (cú + tia quét), `build-eco-icons.js`.
      // WEB-0038 (14/12/2026, tsuscan ADR-0017): gỡ hẳn Windows - không "Sắp có", chỉ còn Android.
      // WEB-0036 (14/12/2026): màu bản sắc `xanh-tuoi` (bộ quy ước >= v13.90.0) ⇒ `tint` theo #0166D0.
      // WEB-0039 (15/12/2026): bản chính thức Android 26.12.1402 (Release 14/12, không Pre-release; website ghi
      // "Bản chính thức") ⇒ Android vào `platforms`, bỏ dòng "Bản thử nghiệm".
      name: 'TsuScan',
      tagline: 'Quét giấy tờ, nhận dạng chữ tiếng Việt ngay trên máy, dữ liệu được mã hóa.',
      category: 'files',
      platforms: ['android'],
      website: 'https://scan.tsumind.com',
      releases: 'https://scan.tsumind.com/#tai-ve',
      repo: 'tsumind-org/tsuscan', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      logo: '/eco/scan.webp',
      tint: ['#0166d0', '#0b2a5c'],
      icon: 'M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M4 12h16',
    },
    {
      id: 'lich',
      // Sản phẩm mới 16/12/2026 (phiếu WEB-U2KDN, repo tsumind-org/app-lich, MIT). Đo 16/12/2026: lich.tsumind.com 200,
      // <title> "TsuLich - Lịch âm dương Việt Nam". Lịch chạy ngay trên website (WebAssembly) ⇒ `web`; app Android đang làm,
      // chưa có bản tải ⇒ "Sắp có". Chưa có gói ở kho nào, chưa có Release. Logo: favicon.svg của website (mẫu D2 chủ dự án
      // chọn 12/12/2026), hai bản theo đúng hai màu chính Sáng/Tối của sản phẩm.
      name: 'TsuLich',
      tagline:
        'Lịch âm dương Việt Nam: xem lịch tháng, đổi ngày 1900-2100, can chi, tiết khí, giờ hoàng đạo - tính ngay trên máy bạn.',
      category: 'utility',
      platforms: [],
      web: true,
      otherPlatforms: [{ label: 'Android', icons: ['android'], status: 'soon' }],
      website: 'https://lich.tsumind.com',
      repo: 'tsumind-org/app-lich', // GHLINK-MAY: khoá tra bản chụp người đóng góp, không hiển thị
      logo: '/eco/lich.svg',
      logoLight: '/eco/lich-light.svg',
      tint: ['#b3261e', '#731712'],
      icon: 'M4 5.5h16v15H4zM4 10h16M8.5 3v4M15.5 3v4M14.5 17.4a3 3 0 1 1-1.6-4.6 2.6 2.6 0 0 0 1.6 4.6z',
    },
  ] as EcoAppInput[]
)
  .map(withCatalog)
  .map(withGithub);

/**
 * Trò chơi của hệ sinh thái (org GitHub `TsuGameLabs`) - chạy trên TRÌNH DUYỆT ở
 * `<id>.tsumind.com` (Cloudflare Pages; tên cũ `<id>.tsudev.com` vẫn 200 - đo 04/12/2026, trừ
 * Núi Cấm 3D còn khai canonical tên cũ): không bản cài, không GitHub Releases, repo
 * private. Tách khỏi `ECOSYSTEM_APPS` vì không có lệnh cài, không lọc theo hệ điều hành.
 *
 * Nguồn sự thật: `danh-muc.json` của repo `TsuGameLabs/tsumind-game-kit` (phiếu
 * 20261112-02). `tagline` chép NGUYÊN VĂN `mo_ta` của tệp đó. Đã đo 12/11/2026: trang
 * chủ 200 + `<title>` đúng tên, `og-image.png` 200.
 *
 * CHỈ LIÊN KẾT, không nhúng iframe: game đặt `X-Frame-Options: SAMEORIGIN` và
 * `frame-ancestors 'self'`. KHÔNG đưa link studio World Editor của Núi Cấm 3D (sau
 * Cloudflare Access).
 */
export type EcoGame = {
  id: string;
  name: string;
  /** Thể loại (`the_loai` trong danh-muc.json). */
  genre: string;
  tagline: string;
  website: string;
  /** Như `EcoApp.oldWebsites` - tên miền cũ còn sống, chỉ để ghép gói ở kho. */
  oldWebsites?: readonly string[];
  openSource: false;
  /**
   * Bản cài máy tính trong kho APT/RPM (Tauri, repo `TsuGameLabs/tsumind-<id>-releases`) -
   * suy từ catalog của kho như `EcoApp.pkg`, KHÔNG gõ tay.
   */
  pkg?: string;
  pkgArch?: string;
  /**
   * Logo riêng của game (WebP vuông trên tsudev.com) - như `EcoApp.logo`. Sinh bằng
   * `packages/brand/build-eco-icons.js` từ logo chủ dự án giao (13/11/2026). Từ ECO-a0 (10/12/2026) logo
   * KHÔNG còn ô nền: nét trắng/đen của logo có bản đổi màu riêng cho nền Sáng ở `logoLight`.
   */
  logo?: string;
  /** Như `EcoApp.logoLight` - bản cho nền Sáng khi nét của `logo` chìm vào nền trắng. */
  logoLight?: string;
  /** Như `EcoApp.tint` - nền ô khi chưa có `logo`. */
  tint: readonly [string, string];
  /** Đường vẽ SVG 24x24, nét 1.6 - cùng ngữ pháp với `EcoApp.icon`. */
  icon: string;
};

export const ECO_GAMES: EcoGame[] = (
  [
    {
      id: 'xin-chao-nui-cam',
      name: 'Xin Chào Núi Cấm',
      genre: 'Trò chơi khám phá',
      tagline:
        'Trò chơi khám phá vùng Núi Cấm (An Giang): ghép các ô cùng cấp trên lưới để nâng dần lên các biểu tượng của Núi Cấm. Phù hợp trẻ em, đồ hoạ tươi sáng, âm thanh nhẹ nhàng.',
      website: 'https://xin-chao-nui-cam.tsumind.com',
      oldWebsites: ['https://xin-chao-nui-cam.tsudev.com'],
      openSource: false,
      logo: '/eco/game-xin-chao-nui-cam.webp',
      logoLight: '/eco/game-xin-chao-nui-cam-light.webp',
      tint: ['#16a34a', '#14532d'],
      icon: 'M3 19 9.5 8l4 6.5 2-3L21 19zM16.5 6a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
    },
    {
      id: 'chu-chim-vo-canh',
      name: 'Chú Chim Vỗ Cánh',
      genre: 'Trò chơi hành động',
      tagline:
        'Điều khiển chú chim sáo vỗ cánh bay qua các vách đá Núi Cấm (An Giang), nhặt trái thốt nốt để thêm điểm. Sáu chặng từ Chân núi tới Vồ Bồ Hong, rèn tập trung và phản xạ.',
      website: 'https://chu-chim-vo-canh.tsumind.com',
      oldWebsites: ['https://chu-chim-vo-canh.tsudev.com'],
      openSource: false,
      logo: '/eco/game-chu-chim-vo-canh.webp',
      logoLight: '/eco/game-chu-chim-vo-canh-light.webp',
      tint: ['#d97706', '#78350f'],
      icon: 'M3 11c3-4 6-4 9 0 3-4 6-4 9 0M12 11v4.5M9.5 18.5h5',
    },
    {
      id: 'lat-manh-ghep',
      name: 'Lật Mảnh Ghép',
      genre: 'Trò chơi giải đố',
      tagline:
        'Lật thẻ tìm cặp hình giống nhau qua nhiều cấp độ và chủ đề - rèn trí nhớ, sự tập trung và tư duy logic.',
      website: 'https://lat-manh-ghep.tsumind.com',
      oldWebsites: ['https://lat-manh-ghep.tsudev.com'],
      openSource: false,
      logo: '/eco/game-lat-manh-ghep.webp',
      tint: ['#c026d3', '#701a75'],
      icon: 'M3.5 6h8v12h-8zM14.5 7.5 20 6l2 11.5-5.5 1.5M7.5 10.5v3',
    },
    {
      id: 'noi-hinh-giong-nhau',
      name: 'Nối Hình Giống Nhau',
      genre: 'Trò chơi trí tuệ',
      tagline:
        'Nối các cặp hình giống nhau bằng đường gấp khúc tối đa hai lần rẽ để xoá khỏi bảng; có điểm, combo và cấp độ tăng dần.',
      website: 'https://noi-hinh-giong-nhau.tsumind.com',
      oldWebsites: ['https://noi-hinh-giong-nhau.tsudev.com'],
      openSource: false,
      logo: '/eco/game-noi-hinh-giong-nhau.webp',
      tint: ['#0d9488', '#134e4a'],
      icon: 'M4 4h5v5H4zM15 15h5v5h-5zM6.5 9v8.5H15',
    },
    {
      id: 'luyen-go-phim',
      name: 'Luyện Gõ Phím',
      genre: 'Công cụ luyện tập',
      // Lệch NGUYÊN VĂN danh-muc.json có chủ ý (ECO2): thẻ PRIVATE không được có chữ "mã nguồn mở"
      // (PRODUCT_POLICY 3.7.7) - câu gốc nói về dự án thượng nguồn, dễ đọc thành chính trò chơi này.
      tagline:
        'Luyện gõ phím ngoại tuyến: đo WPM, độ chính xác, theo dõi tiến bộ cục bộ. Phát triển từ một dự án theo giấy phép MIT.',
      website: 'https://luyen-go-phim.tsumind.com',
      oldWebsites: ['https://luyen-go-phim.tsudev.com'],
      openSource: false,
      logo: '/eco/game-luyen-go-phim.webp',
      logoLight: '/eco/game-luyen-go-phim-light.webp',
      tint: ['#4f46e5', '#1e1b4b'],
      icon: 'M3 7h18v10H3zM6.5 10.5h.01M10 10.5h.01M13.5 10.5h.01M17 10.5h.01M8 14h8',
    },
    {
      id: 'nuicam3d',
      name: 'Núi Cấm 3D',
      genre: 'Trò chơi thế giới mở 3D',
      tagline:
        'Tham quan xã Núi Cấm trong thế giới 3D (three.js + Rapier), có studio World Editor riêng.',
      // Đo 15/12/2026: nuicam3d.tsudev.com 301 sang tên mới, tên mới 200.
      website: 'https://nuicam3d.tsumind.com',
      oldWebsites: ['https://nuicam3d.tsudev.com'],
      openSource: false,
      logo: '/eco/game-nuicam3d.webp',
      logoLight: '/eco/game-nuicam3d-light.webp',
      tint: ['#ea580c', '#7c2d12'],
      icon: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
    },
  ] as EcoGame[]
).map(withCatalog);

/**
 * Địa chỉ là repo/Org/tài khoản GitHub CỦA HỆ (PRODUCT_POLICY 3.10, ADR-0036, HD-0220) - giao diện ẩn mọi liên kết
 * như vậy kể cả khi chúng đến từ DỮ LIỆU (cột `repoUrl`/`externalUrl` trong DB do người quản trị nhập).
 */
const ECO_GITHUB_OWNERS = new Set(
  [
    'tsumind-org',
    'tsudev-org',
    'tsudev-tsudev',
    'tsumind-tsudev',
    'nguyentrangtinhsu',
    'TsuGameLabs',
    'TsuTmyLINK',
  ].map((o) => o.toLowerCase())
);
/** Miền GitHub mà đoạn đường dẫn đầu (sau `orgs/`, `users/`, `sponsors/`, `repos/`) là tên chủ. */
const GITHUB_HOSTS = new Set([
  'github.com',
  'www.github.com',
  'gist.github.com',
  'api.github.com',
  'raw.githubusercontent.com',
  'codeload.github.com',
  'objects.githubusercontent.com',
]);
const GITHUB_PREFIX = new Set(['orgs', 'users', 'sponsors', 'repos']);

export function isEcosystemGithubUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  let u: URL;
  try {
    // `//github.com/...` (không giao thức) trình duyệt vẫn mở - phân tích như https.
    u = new URL(url.trim(), 'https://tsumind.invalid');
  } catch {
    return false;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  // `URL` đã bỏ cổng mặc định, thông tin người dùng và chuẩn hoá chữ thường cho `hostname`.
  const host = u.hostname.replace(/\.$/, '');
  if (host.endsWith('.github.io'))
    return ECO_GITHUB_OWNERS.has(host.slice(0, -'.github.io'.length));
  if (!GITHUB_HOSTS.has(host)) return false;
  const parts = u.pathname.split('/').filter(Boolean);
  const owner = GITHUB_PREFIX.has(parts[0]?.toLowerCase() ?? '') ? parts[1] : parts[0];
  return Boolean(owner && ECO_GITHUB_OWNERS.has(owner.toLowerCase()));
}

/**
 * Kho APT/RPM `pkg.tsumind.com` (tsumind-standards PACKAGING.md mục 5; phiếu WEB-0005 - khoá trùng từng byte bản tên cũ). Khóa chính RSA-4096 giữ ngoại tuyến;
 * CI chỉ có khóa con ký. Vân tay này PHẢI khớp `keys/` của tsumind-org/linux-packages.
 */
export const PKG_REPO = {
  url: 'https://pkg.tsumind.com',
  keyring: 'https://pkg.tsumind.com/tsumind-archive-keyring.gpg',
  fingerprint: '3883 10F4 7FA8 224D 76C0  A9C7 9745 B6AF 3EA3 3C74',
} as const;

/** Lệnh thêm kho APT (dạng `signed-by`, không dùng `apt-key`) rồi cài gói. */
export function aptCommand(pkg: string): string {
  return (
    `curl -fsSL ${PKG_REPO.keyring} | sudo tee /usr/share/keyrings/tsumind.gpg >/dev/null && ` +
    `echo "deb [signed-by=/usr/share/keyrings/tsumind.gpg] ${PKG_REPO.url}/apt stable main" | ` +
    `sudo tee /etc/apt/sources.list.d/tsumind.list >/dev/null && sudo apt update && sudo apt install ${pkg}`
  );
}

/** Lệnh thêm kho RPM rồi cài gói (dnf kiểm chữ ký cả siêu dữ liệu lẫn gói). */
export function dnfCommand(pkg: string): string {
  return `sudo curl -fsSLo /etc/yum.repos.d/tsumind.repo ${PKG_REPO.url}/rpm/tsumind.repo && sudo dnf install ${pkg}`;
}

/** Các kênh gói một sản phẩm có thể có - dùng chung cho app và trò chơi. */
export type Installable = Partial<Pick<EcoApp, 'winget' | 'scoop' | 'pkg'>>;

/** Mọi lệnh cài bằng terminal của một app/game, theo thứ tự ưu tiên (tsudev-standards PACKAGING.md). */
export function installCommands(app: Installable): { channel: string; cmd: string }[] {
  const out: { channel: string; cmd: string }[] = [];
  if (app.winget) out.push({ channel: 'winget', cmd: `winget install --id ${app.winget} -e` });
  if (app.scoop)
    out.push({
      channel: 'Scoop',
      cmd: `scoop bucket add tsumind https://github.com/tsumind-org/scoop-bucket; scoop install tsumind/${app.scoop}`,
    });
  if (app.pkg) {
    out.push({ channel: 'APT', cmd: aptCommand(app.pkg) });
    out.push({ channel: 'DNF', cmd: dnfCommand(app.pkg) });
  }
  return out;
}

/**
 * Hệ điều hành đích của lệnh cài GỘP (khay "Đã chọn N" ở /apps). Mỗi đích một shell
 * và một nhóm kênh - lệnh winget KHÔNG BAO GIỜ nằm chung dòng với apt/brew, vì người
 * dùng chép cả dòng vào một terminal duy nhất.
 */
export type InstallTarget = 'windows' | 'debian' | 'fedora';

export const INSTALL_TARGETS: {
  id: InstallTarget;
  label: string;
  /** Shell mà lệnh gộp được viết cho - hiện cạnh lệnh. */
  shell: string;
  icon: 'windows' | 'linux';
}[] = [
  { id: 'windows', label: 'Windows', shell: 'PowerShell', icon: 'windows' },
  { id: 'debian', label: 'Ubuntu / Debian', shell: 'bash', icon: 'linux' },
  { id: 'fedora', label: 'Fedora / RHEL', shell: 'bash', icon: 'linux' },
];

export type InstallPlan = {
  /** MỘT dòng lệnh cho đúng shell của đích; '' khi không sản phẩm nào cài được. */
  cmd: string;
  /** Từng bước (đã gộp) - để hiện dạng nhiều dòng dễ đọc. `cmd` = các bước nối lại. */
  steps: string[];
  /** Sản phẩm có trong lệnh, kèm kênh đã chọn cho nó. */
  covered: { name: string; channel: string }[];
  /** Sản phẩm KHÔNG có kênh dòng lệnh nào trên đích này. */
  missing: string[];
};

type Named = Installable & { name: string };

/**
 * Lệnh cài GỘP mọi sản phẩm đã chọn cho MỘT hệ điều hành:
 *   - mỗi sản phẩm lấy kênh ưu tiên nhất có trên đích (Windows: winget rồi Scoop);
 *   - lệnh thêm nguồn (bucket, kho APT/RPM) chỉ xuất hiện MỘT lần;
 *   - trình quản lý gói nhận nhiều gói trong một lệnh (`scoop install a b`,
 *     `brew install --cask a b`, `apt install a b`) - winget thì mỗi gói một lệnh vì
 *     `winget install` chỉ nhận một gói trên các bản Windows 10 còn phổ biến;
 *   - nối bằng đúng toán tử của shell: PowerShell 5.1 không có `&&` nên dùng `;`,
 *     bash dùng `&&` để dừng ngay khi một bước lỗi (không cài tiếp trên kho chưa thêm).
 */
export function installPlan(items: Named[], target: InstallTarget): InstallPlan {
  const covered: InstallPlan['covered'] = [];
  const missing: string[] = [];
  const steps: string[] = [];

  if (target === 'windows') {
    const winget = items.filter((i) => i.winget);
    const scoop = items.filter((i) => !i.winget && i.scoop);
    for (const i of winget) {
      steps.push(
        `winget install --id ${i.winget} -e --accept-package-agreements --accept-source-agreements`
      );
      covered.push({ name: i.name, channel: 'winget' });
    }
    if (scoop.length) {
      steps.push('scoop bucket add tsumind https://github.com/tsumind-org/scoop-bucket');
      steps.push(`scoop install ${scoop.map((i) => `tsumind/${i.scoop}`).join(' ')}`);
      for (const i of scoop) covered.push({ name: i.name, channel: 'Scoop' });
    }
    for (const i of items) if (!i.winget && !i.scoop) missing.push(i.name);
    return { cmd: steps.join('; '), steps, covered, missing };
  }

  const pkgs = items.filter((i) => i.pkg);
  for (const i of items) if (!i.pkg) missing.push(i.name);
  if (pkgs.length) {
    const names = pkgs.map((i) => i.pkg).join(' ');
    if (target === 'debian') {
      steps.push(
        `curl -fsSL ${PKG_REPO.keyring} | sudo tee /usr/share/keyrings/tsumind.gpg >/dev/null`,
        `echo "deb [signed-by=/usr/share/keyrings/tsumind.gpg] ${PKG_REPO.url}/apt stable main" | sudo tee /etc/apt/sources.list.d/tsumind.list >/dev/null`,
        'sudo apt update',
        `sudo apt install -y ${names}`
      );
    } else {
      steps.push(
        `sudo curl -fsSLo /etc/yum.repos.d/tsumind.repo ${PKG_REPO.url}/rpm/tsumind.repo`,
        `sudo dnf install -y ${names}`
      );
    }
    const ch = target === 'debian' ? 'APT' : 'DNF';
    for (const i of pkgs) covered.push({ name: i.name, channel: ch });
  }
  return { cmd: steps.join(' && '), steps, covered, missing };
}

/** Đoán hệ điều hành của người xem từ User-Agent - CHỈ để chọn sẵn tab, người dùng đổi được. */
export function guessInstallTarget(ua: string): InstallTarget {
  if (/Windows/i.test(ua)) return 'windows';
  if (/Fedora|Red Hat|CentOS|Rocky|Alma/i.test(ua)) return 'fedora';
  if (/Linux|X11/i.test(ua) && !/Android/i.test(ua)) return 'debian';
  return 'windows';
}
