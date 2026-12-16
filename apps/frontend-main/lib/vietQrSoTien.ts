// VietQR có số tiền cho trang /ung-ho (Phase ECO-d).
//
// Mã động được DẪN XUẤT từ kênh đã ghim (`KENH`, data/ung-ho.json): BIN và số tài khoản không
// bao giờ đến từ request. Người gọi chỉ chọn được số tiền (trong khoảng) và mã sản phẩm (trong
// danh bạ); nội dung chuyển khoản do máy chủ sinh từ tên trong danh bạ, không nhận chữ tự do.
// Trình duyệt kiểm lại phản hồi bằng `kiemMaSoTien` trước khi vẽ QR.
import { ECOSYSTEM_APPS } from '../../../packages/ui/src/lib/ecosystem';
import { KENH, crc16, kiemVietQr, type KenhUngHo } from './ungHo';

export const SO_TIEN_MIN = 10_000;
export const SO_TIEN_MAX = 50_000_000;
export const MUC_GOI_Y = [20_000, 50_000, 100_000] as const;
// Tên mức là lời mời, không phải hàng bán (PRODUCT_POLICY 3.7.4, ADR-0038 mục 2.2).
export const MUC_NHAN: Record<(typeof MUC_GOI_Y)[number], string> = {
  20_000: '1 Ly cà phê sữa',
  50_000: '1 Ly cà phê đặc biệt',
  100_000: 'Tiếp sức duy trì Server',
};

const gon = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

// `?app=<slug>` -> tên sản phẩm trong danh bạ; lạ ⇒ null. App gửi cả `files` lẫn `tsufiles`.
export function tenSanPham(slug: unknown): string | null {
  if (typeof slug !== 'string' || !/^[a-z0-9-]{1,40}$/.test(slug)) return null;
  const s = gon(slug);
  const app = ECOSYSTEM_APPS.find(
    (a) => gon(a.id) === s || `tsu${gon(a.id)}` === s || gon(a.name) === s
  );
  return app?.name ?? null;
}

// Trường 62.08 của EMVCo: tối đa 25 ký tự, chỉ ASCII.
export function noiDungChuyenKhoan(ten: string | null): string {
  const t = (ten ?? 'TsuMIND')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .toUpperCase();
  return `DONG HANH ${t}`.slice(0, 25).trim();
}

// Chuỗi người dùng gõ (`50.000`, `50 000`, `50000`) -> số đồng hợp lệ, hoặc null.
export function docSoTien(raw: unknown): number | null {
  if (typeof raw !== 'string' || raw.length > 20) return null;
  // Dấu chấm/khoảng trắng chỉ nhận ở đúng vị trí hàng nghìn: `100.00` không được thành 10.000.
  const t = raw.trim();
  if (!/^(\d+|\d{1,3}(\.\d{3})+|\d{1,3}( \d{3})+)$/.test(t)) return null;
  const n = Number(t.replace(/[ .]/g, ''));
  return n >= SO_TIEN_MIN && n <= SO_TIEN_MAX ? n : null;
}

const truong = (tag: string, v: string) => tag + String(v.length).padStart(2, '0') + v;

export function taoMaSoTien(soTien: number, noiDung: string, kenh: KenhUngHo = KENH[0]!): string {
  const { bin, soTaiKhoan } = kenh.vietqr;
  const nhan = truong('00', bin) + truong('01', soTaiKhoan);
  const than =
    truong('00', '01') +
    truong('01', '12') +
    truong('38', truong('00', 'A000000727') + truong('01', nhan) + truong('02', 'QRIBFTTA')) +
    truong('53', '704') +
    truong('54', String(soTien)) +
    truong('58', 'VN') +
    truong('62', truong('08', noiDung)) +
    '6304';
  return than + crc16(than);
}

// Phản hồi phải TRÙNG TỪNG KÝ TỰ với mã dựng từ kênh đã ghim trong bản dựng; lệch ⇒ ném.
export function kiemMaSoTien(payload: unknown, soTien: number, noiDung: string): string {
  if (typeof payload !== 'string' || payload !== taoMaSoTien(soTien, noiDung))
    throw new Error('Mã QR trả về không khớp tài khoản đã công bố');
  const { bin, soTaiKhoan } = KENH[0]!.vietqr;
  kiemVietQr({ bin, soTaiKhoan, payload });
  return payload;
}
