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

// Trường 62.08 của EMVCo: tối đa 25 ký tự, chỉ ASCII. Có mã đối soát thì mã luôn còn NGUYÊN ở cuối: tên dài ⇒ rút
// `DONG HANH` thành `DH`, vẫn dài ⇒ cắt tên.
export function noiDungChuyenKhoan(ten: string | null, ma?: string): string {
  const t =
    (ten ?? 'TsuMIND')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[đĐ]/g, 'd')
      .replace(/[^A-Za-z0-9 ]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase() || 'TSUMIND';
  if (!ma) return `DONG HANH ${t}`.slice(0, 25).trim();
  const dai = `DONG HANH ${t} ${ma}`;
  if (dai.length <= 25) return dai;
  return `${`DH ${t}`.slice(0, 25 - ma.length - 1).trim()} ${ma}`;
}

// --- Mã đối soát (chủ dự án 17/12/2026) ---
// 5 ký tự ngẫu nhiên + 1 ký tự kiểm, bảng chữ bỏ 0/O/1/I để đọc và gõ lại không nhầm. Máy chủ cấp, KHÔNG lưu ở đâu
// và không gắn với người dùng: nó chỉ giúp tìm đúng một dòng sao kê khi người gửi báo mã in trên trang hay ảnh QR.
const BANG_MA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const DAI_MA = 6;

// Trọng số lẻ nên khả nghịch theo mod 32 ⇒ bắt MỌI lỗi sai một ký tự.
const kyTuKiem = (than: string): string => {
  let t = 0;
  for (let i = 0; i < than.length; i++) t += BANG_MA.indexOf(than[i]!) * (2 * i + 1);
  return BANG_MA[t % 32]!;
};

export function taoMaDoiSoat(
  ngauNhien: Uint8Array = crypto.getRandomValues(new Uint8Array(DAI_MA - 1))
): string {
  const than = Array.from(ngauNhien.slice(0, DAI_MA - 1), (b) => BANG_MA[b % 32]!).join('');
  return than + kyTuKiem(than);
}

export function laMaDoiSoat(v: unknown): v is string {
  return (
    typeof v === 'string' &&
    /^[2-9A-HJ-NP-Z]{6}$/.test(v) &&
    kyTuKiem(v.slice(0, -1)) === v.slice(-1)
  );
}

// --- Ô "Tùy tâm": người dùng gõ phần NGHÌN, đuôi `.000đ` có sẵn ---
// Mọi chữ số đều là phần nghìn - KHÔNG đoán "số lớn tròn nghìn là số đồng": đoán thế thì ô hiện `20.000` (20 triệu) sẽ
// tự rơi về 20.000đ ở lần gõ kế, và các mức 10-50 triệu không gõ được (rà độc lập PR #713). Số tiền luôn hiện bằng chữ
// ngay dưới mã nên người gửi thấy đúng số trước khi chuyển. Chỉ một trường hợp được nhận ra: dán NGUYÊN số tiền có
// đuôi `.000đ` hoặc `đ` (`1.500.000đ`) ⇒ bỏ ba số 0 cuối.
export function docNghin(raw: string): number | null {
  const dan = /^\s*\d{1,3}(\.\d{3})+\s*(đ|vnd|vnđ)\s*$/i.test(raw);
  let so = raw.replace(/\D/g, '');
  if (dan && so.endsWith('000')) so = so.slice(0, -3);
  so = so.replace(/^0+/, '').slice(0, 8);
  return so ? Number(so) : null;
}

// Nấc của thanh kéo (đồng). Vị trí 0 = chưa chọn (PRODUCT_POLICY 3.7 điểm 3: không chọn sẵn mức nào).
export const NAC_KEO = [
  10_000, 20_000, 30_000, 50_000, 70_000, 100_000, 150_000, 200_000, 300_000, 500_000, 1_000_000,
  2_000_000, 5_000_000,
] as const;

// Vị trí thanh kéo ứng với số tiền đang gõ: nấc cao nhất không vượt số tiền; chưa có số ⇒ 0.
export function viTriNac(soTien: number | null): number {
  return soTien === null ? 0 : NAC_KEO.filter((n) => n <= soTien).length;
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
