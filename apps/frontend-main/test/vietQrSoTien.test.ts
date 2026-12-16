import handler from '../pages/api/ung-ho/vietqr';
import {
  SO_TIEN_MAX,
  SO_TIEN_MIN,
  docSoTien,
  kiemMaSoTien,
  noiDungChuyenKhoan,
  taoMaSoTien,
  tenSanPham,
} from '../lib/vietQrSoTien';
import { crc16, kiemVietQr } from '../lib/ungHo';

const goi = (query: Record<string, unknown>, method = 'GET') => {
  const out: { status: number; body: unknown; headers: Record<string, string> } = {
    status: 0,
    body: undefined,
    headers: {},
  };
  const res = {
    setHeader: (k: string, v: string) => void (out.headers[k] = v),
    status(c: number) {
      out.status = c;
      return this;
    },
    json(b: unknown) {
      out.body = b;
    },
    end() {},
  };
  handler({ method, query } as never, res as never);
  return out;
};

describe('VietQR kèm số tiền', () => {
  it('payload chuẩn: tài khoản ghim, số tiền, nội dung, CRC', () => {
    const p = taoMaSoTien(50_000, 'DONG HANH TSUMIND');
    const than =
      '00020101021238530010A0000007270123000697044101090564855060208QRIBFTTA' +
      '53037045405500005802VN62210817DONG HANH TSUMIND6304';
    expect(p).toBe(than + crc16(than));
    expect(() => kiemVietQr({ bin: '970441', soTaiKhoan: '056485506', payload: p })).not.toThrow();
  });

  it('đọc số tiền: chấp nhận dấu chấm/khoảng trắng, chặn hai đầu và chữ', () => {
    expect(docSoTien('50.000')).toBe(50_000);
    expect(docSoTien(' 1 000 000 ')).toBe(1_000_000);
    expect(docSoTien(String(SO_TIEN_MIN))).toBe(SO_TIEN_MIN);
    expect(docSoTien(String(SO_TIEN_MAX))).toBe(SO_TIEN_MAX);
    for (const x of [
      '',
      '9999',
      String(SO_TIEN_MAX + 1),
      '-50000',
      '5e4',
      '50,5',
      'abc',
      '100.00',
      '20.000.0',
      '50 00 0',
      ['50000'],
    ])
      expect(docSoTien(x)).toBeNull();
  });

  it('?app= chỉ nhận sản phẩm trong danh bạ', () => {
    expect(tenSanPham('files')).toBe('TsuFiles');
    expect(tenSanPham('tsufiles')).toBe('TsuFiles');
    for (const x of ['khong-co', '<script>', '', undefined, ['files']])
      expect(tenSanPham(x)).toBeNull();
  });

  it('nội dung chuyển khoản: ASCII, tối đa 25 ký tự', () => {
    expect(noiDungChuyenKhoan(null)).toBe('DONG HANH TSUMIND');
    expect(noiDungChuyenKhoan('La bàn')).toBe('DONG HANH LA BAN');
    expect(noiDungChuyenKhoan('Một tên sản phẩm rất là dài đằng đẵng')).toMatch(
      /^[A-Z0-9 ]{1,25}$/
    );
  });

  it('trình duyệt từ chối mã khác tài khoản, số tiền hay nội dung đã chọn', () => {
    const dung = taoMaSoTien(50_000, 'DONG HANH TSUMIND');
    expect(kiemMaSoTien(dung, 50_000, 'DONG HANH TSUMIND')).toBe(dung);
    const than = dung.slice(0, -4).replace('056485506', '056485507');
    for (const p of [than + crc16(than), taoMaSoTien(500_000, 'DONG HANH TSUMIND'), null])
      expect(() => kiemMaSoTien(p, 50_000, 'DONG HANH TSUMIND')).toThrow(/không khớp/);
  });

  it('API: nội dung do máy chủ sinh, bỏ qua mọi tham số tài khoản/nội dung từ client', () => {
    const r = goi({ soTien: '20000', app: 'files', noiDung: 'X', soTaiKhoan: '1' });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({
      soTien: 20_000,
      noiDung: 'DONG HANH TSUFILES',
      payload: taoMaSoTien(20_000, 'DONG HANH TSUFILES'),
    });
    expect(r.headers['Cache-Control']).toBe('no-store');
    expect(goi({ soTien: '1' }).status).toBe(400);
    expect(goi({}, 'POST').status).toBe(405);
  });
});
