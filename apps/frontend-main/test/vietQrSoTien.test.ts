import { readFileSync } from 'fs';
import { join } from 'path';
import { ECOSYSTEM_APPS } from '../../../packages/ui/src/lib/ecosystem';
import handler from '../pages/api/ung-ho/vietqr';
import {
  NAC_KEO,
  SO_TIEN_MAX,
  SO_TIEN_MIN,
  docNghin,
  docSoTien,
  kiemMaSoTien,
  laMaDoiSoat,
  noiDungChuyenKhoan,
  taoMaDoiSoat,
  taoMaSoTien,
  tenSanPham,
  viTriNac,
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
    const { maDoiSoat } = r.body as { maDoiSoat: string };
    expect(laMaDoiSoat(maDoiSoat)).toBe(true);
    const noiDung = `DONG HANH TSUFILES ${maDoiSoat}`;
    expect(r.body).toEqual({
      soTien: 20_000,
      noiDung,
      maDoiSoat,
      payload: taoMaSoTien(20_000, noiDung),
    });
    expect(r.headers['Cache-Control']).toBe('no-store');
    expect(goi({ soTien: '1' }).status).toBe(400);
    expect(goi({}, 'POST').status).toBe(405);
  });

  it('mã đối soát: ký tự kiểm bắt mọi lỗi sai một ký tự; bảng chữ không có 0/O/1/I', () => {
    for (let i = 0; i < 200; i++) expect(laMaDoiSoat(taoMaDoiSoat())).toBe(true);
    const ma = taoMaDoiSoat(new Uint8Array([3, 14, 15, 9, 26]));
    for (let i = 0; i < ma.length; i++)
      for (const c of '23456789ABCDEFGHJKLMNPQRSTUVWXYZ')
        if (c !== ma[i]) expect(laMaDoiSoat(ma.slice(0, i) + c + ma.slice(i + 1))).toBe(false);
    for (const x of ['', 'K7M2P', 'O0I1AB', null, 1]) expect(laMaDoiSoat(x)).toBe(false);
  });

  it('nội dung có mã: luôn tối đa 25 ký tự ASCII, mã còn nguyên ở cuối với MỌI sản phẩm', () => {
    const ma = taoMaDoiSoat();
    expect(noiDungChuyenKhoan(null, ma)).toBe(`DONG HANH TSUMIND ${ma}`);
    const ten = ECOSYSTEM_APPS.map((a) => a.name).concat('Một tên sản phẩm rất là dài đằng đẵng');
    for (const t of ten) {
      const nd = noiDungChuyenKhoan(t, ma);
      expect(nd).toMatch(/^(DONG HANH|DH) [A-Z0-9 ]+$/);
      expect(nd.length).toBeLessThanOrEqual(25);
      expect(nd.endsWith(` ${ma}`)).toBe(true);
    }
  });

  it('ô Tùy tâm: mọi chữ số là phần nghìn (gõ được cả 10-50 triệu); dán số tiền có đuôi đ thì bỏ ba số 0', () => {
    // Gõ từng phím như trên trang: ô hiện lại số đã định dạng rồi người dùng gõ tiếp.
    const go = (phim: string) => {
      let v: number | null = null;
      for (const c of phim) v = docNghin(`${v === null ? '' : v.toLocaleString('vi-VN')}${c}`);
      return v;
    };
    expect(docNghin('')).toBeNull();
    expect(docNghin('abc')).toBeNull();
    expect(docNghin('000')).toBeNull();
    expect(go('50')).toBe(50);
    expect(go('1500')).toBe(1500);
    expect(go('20000')).toBe(20_000); // 20 triệu, không rơi về 20.000đ
    expect(go('50000')).toBe(50_000);
    expect(docNghin('1.500.000đ')).toBe(1500);
    expect(docNghin('50.000 VND')).toBe(50);
    expect(docNghin('99999999999')).toBe(99_999_999); // cắt độ dài; ngoài khoảng do hopLe chặn
  });

  it('tên sản phẩm lọc xong rỗng ⇒ dùng TSUMIND, không hai dấu cách liền', () => {
    const ma = taoMaDoiSoat();
    expect(noiDungChuyenKhoan('***', ma)).toBe(`DONG HANH TSUMIND ${ma}`);
    expect(noiDungChuyenKhoan('Tsu   La', ma)).toBe(`DONG HANH TSU LA ${ma}`);
  });

  it('thanh kéo: vị trí 0 là chưa chọn; mọi nấc hợp lệ và khớp hai chiều', () => {
    expect(viTriNac(null)).toBe(0);
    NAC_KEO.forEach((n, i) => {
      expect(docSoTien(String(n))).toBe(n);
      expect(viTriNac(n)).toBe(i + 1);
    });
    expect(viTriNac(75_000)).toBe(NAC_KEO.indexOf(70_000) + 1);
  });

  it('trang: không còn nút "Cập nhật mã", tải về là JPG, không mức nào chọn sẵn', () => {
    const src = readFileSync(join(__dirname, '..', 'components', 'DongHanhQr.tsx'), 'utf8');
    expect(src).not.toMatch(/Cập nhật mã|\.svg/);
    expect(src).toContain('tsumind-dong-hanh-vietqr.jpg');
    expect(src).toContain("useState<number | 'tuy' | null>(null)");
  });
});
