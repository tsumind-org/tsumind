import type { NextApiRequest, NextApiResponse } from 'next';
import {
  docSoTien,
  noiDungChuyenKhoan,
  taoMaDoiSoat,
  taoMaSoTien,
  tenSanPham,
} from '../../../lib/vietQrSoTien';

// GET /api/ung-ho/vietqr?soTien=50000&app=files - sinh VietQR có số tiền (Phase ECO-d).
// Mỗi lượt gọi cấp một mã đối soát mới ở cuối nội dung chuyển khoản; mã không được lưu lại.
// Hàm thuần: không DB, không ghi gì, không gọi ra ngoài. Website không xử lý thanh toán.
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }
  const soTien = docSoTien(req.query.soTien);
  if (soTien === null) return res.status(400).json({ error: 'INVALID_AMOUNT' });
  const maDoiSoat = taoMaDoiSoat();
  const noiDung = noiDungChuyenKhoan(tenSanPham(req.query.app), maDoiSoat);
  return res
    .status(200)
    .json({ payload: taoMaSoTien(soTien, noiDung), soTien, noiDung, maDoiSoat });
}
