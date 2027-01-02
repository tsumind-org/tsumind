import { appPath, ECOSYSTEM_APPS, ECO_GAMES, ECO_CATEGORY_LABEL } from '@tsumind/ui';

/** Trang "Liên hệ hợp tác" (chủ dự án 23/12/2026): `/hop-tac` chung và `/hop-tac/<id>` cho từng sản phẩm trong danh bạ. */
export type PartnerProduct = {
  id: string;
  name: string;
  tagline: string;
  kind: string;
  website?: string;
  /** Trang giới thiệu trên tsumind.com (chỉ ứng dụng có). */
  detail?: string;
  /** Kế thừa dự án của người khác: phần gốc giữ giấy phép gốc, TsuMIND không cấp quyền thay. */
  derived: boolean;
};

export const PARTNER_PRODUCTS: readonly PartnerProduct[] = [
  ...ECOSYSTEM_APPS.map((a) => ({
    id: a.id,
    name: a.name,
    tagline: a.tagline,
    kind: ECO_CATEGORY_LABEL[a.category],
    website: a.website,
    detail: appPath(a),
    derived: Boolean(a.upstream),
  })),
  ...ECO_GAMES.map((g) => ({
    id: g.id,
    name: g.name,
    tagline: g.tagline,
    kind: g.genre,
    website: g.website,
    derived: false,
  })),
];

export const partnerPath = (id: string): string => `/hop-tac/${id}`;

/** Nhu cầu hợp tác. `value` phải khớp `PARTNER_TOPICS` của auth-service (test/hopTac.test.ts canh). */
export const PARTNER_TOPICS = [
  {
    value: 'BAN_QUYEN',
    label: 'Đăng ký bản quyền, cấp phép sử dụng',
    text: 'Xin phép dùng tên, hình ảnh, mã hoặc nội dung thuộc TsuMIND ngoài phạm vi giấy phép kèm sản phẩm.',
  },
  {
    value: 'TICH_HOP',
    label: 'Tích hợp vào sản phẩm, hệ thống',
    text: 'Ghép sản phẩm hoặc một phần chức năng vào phần mềm, website hay quy trình của bạn.',
  },
  {
    value: 'TRIEN_KHAI',
    label: 'Triển khai cho tổ chức',
    text: 'Cài và dùng trong cơ quan, trường học, doanh nghiệp; điều chỉnh theo nhu cầu riêng.',
  },
  {
    value: 'PHAN_PHOI',
    label: 'Phân phối, giới thiệu',
    text: 'Đưa sản phẩm vào kho ứng dụng, thiết bị, khoá học hoặc bài giới thiệu.',
  },
  { value: 'KHAC', label: 'Nội dung khác', text: 'Đề xuất hợp tác không thuộc các mục trên.' },
] as const;

export const MESSAGE_MIN = 20;
export const MESSAGE_MAX = 3000;
