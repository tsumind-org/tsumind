import React from 'react';
import { LegalDoc } from '../../components/LegalDoc';
import { OPERATOR } from '../../lib/legal';

// Chính sách riêng của TsuLich, địa chỉ khai ở hồ sơ Google Play (phiếu XD-0099, STORE_SUBMISSION mục 1). Bản Play mở đúng
// địa chỉ này từ Cài đặt: KHÔNG đổi đường dẫn. Nội dung phải khớp `apps/web/src/pages/privacy.astro` của app-lich và tờ khai
// An toàn dữ liệu; đã đối chiếu với mã app ngày 25/12/2026 (manifest, TaiVe.kt, KhoAnToan.kt).
const UPDATED = '25/12/2026';

const SECTIONS = [
  {
    id: 'tom-tat',
    heading: 'Tóm tắt',
    body: (
      <>
        <p>
          <strong>TsuLich không thu thập và không chia sẻ dữ liệu cá nhân của bạn.</strong> Ứng dụng
          không có tài khoản, không quảng cáo và không thống kê sử dụng.
        </p>
        <p>
          Chính sách này áp dụng cho ứng dụng TsuLich trên Android, do {OPERATOR.legalName} phát
          triển dưới tên {OPERATOR.name}. Có hai bản: bản cài từ Google Play và bản tải trực tiếp từ{' '}
          <a href="https://lich.tsumind.com">lich.tsumind.com</a>. Chỗ nào hai bản khác nhau, chúng
          tôi ghi rõ.
        </p>
      </>
    ),
  },
  {
    id: 'ghi-chu',
    heading: 'Ghi chú và lời nhắc',
    body: (
      <>
        <p>
          Bạn có thể viết ghi chú và đặt lời nhắc trong sổ tay. Những nội dung này chỉ nằm trong máy
          bạn:
        </p>
        <ul>
          <li>
            Được mã hoá khi lưu, bằng khoá nằm trong kho khoá của hệ điều hành (Android Keystore).
          </li>
          <li>
            Không được gửi tới TsuMIND hay bên nào khác, không nằm trong bản sao lưu của Android và
            không tự chuyển sang máy mới.
          </li>
          <li>
            Chỉ rời khỏi máy khi chính bạn bấm Xuất dữ liệu. Tệp xuất ra không được mã hoá, nên hãy
            cất ở nơi chỉ mình bạn mở được.
          </li>
        </ul>
        <p>
          <strong>Xoá dữ liệu:</strong> xoá từng ghi chú ngay trong ứng dụng, hoặc gỡ ứng dụng để
          xoá tất cả. Tệp bạn đã xuất thì bạn tự xoá.
        </p>
      </>
    ),
  },
  {
    id: 'ket-noi-mang',
    heading: 'Khi nào ứng dụng dùng mạng',
    body: (
      <>
        <ul>
          <li>
            <strong>Kiểm tra bản mới (cả hai bản):</strong> ứng dụng tải danh sách phiên bản từ
            tsumind.com. Yêu cầu chỉ kèm tên ứng dụng, số phiên bản, kênh cài đặt và chữ
            &quot;android&quot;. Không có mã thiết bị, tên máy hay ghi chú của bạn.
          </li>
          <li>
            <strong>Tải bản cập nhật (chỉ bản tải trực tiếp):</strong> khi bạn bấm cập nhật, ứng
            dụng tải gói cài từ kho tệp của GitHub. Bản Google Play mở trang TsuLich trên Google
            Play thay cho việc này.
          </li>
        </ul>
        <p>
          Như mọi kết nối mạng, máy chủ nhận yêu cầu thấy địa chỉ IP của bạn. Chúng tôi không dùng
          địa chỉ đó để nhận dạng hay theo dõi bạn. Không có mạng thì bạn vẫn xem lịch bình thường.
        </p>
      </>
    ),
  },
  {
    id: 'quyen-tren-may',
    heading: 'Quyền ứng dụng xin trên máy',
    body: (
      <>
        <ul>
          <li>
            <strong>Thông báo:</strong> hiện lời nhắc bạn đã bật. Bạn từ chối thì chỉ không có thông
            báo, các phần khác vẫn dùng được.
          </li>
          <li>
            <strong>Chạy sau khi khởi động lại máy:</strong> đặt lại các lời nhắc mà hệ điều hành đã
            xoá khi tắt máy.
          </li>
          <li>
            <strong>Truy cập mạng:</strong> cho các việc nêu ở mục trên.
          </li>
          <li>
            <strong>Cài đặt ứng dụng (chỉ bản tải trực tiếp):</strong> cài bản mới của chính
            TsuLich. Bản Google Play không có quyền này.
          </li>
        </ul>
        <p>
          TsuLich không xin quyền vị trí, danh bạ, máy ảnh, micrô, tin nhắn, nhật ký cuộc gọi hay bộ
          nhớ.
        </p>
      </>
    ),
  },
  {
    id: 'lien-he',
    heading: 'Thay đổi và liên hệ',
    body: (
      <>
        <p>
          Nếu một bản sau của TsuLich xử lý dữ liệu khác đi, chúng tôi cập nhật trang này trước khi
          phát hành bản đó.
        </p>
        <p>
          Câu hỏi hoặc yêu cầu về quyền riêng tư:{' '}
          <a href={`mailto:${OPERATOR.privacyEmail}`}>{OPERATOR.privacyEmail}</a>. Website
          tsumind.com và tài khoản TsuMIND có <a href="/privacy">chính sách riêng</a>; TsuLich không
          dùng tài khoản đó.
        </p>
      </>
    ),
  },
];

export default function TsuLichPrivacyPage() {
  return (
    <LegalDoc
      active="/privacy/tsulich"
      eyebrow="Pháp lý"
      title="Chính sách quyền riêng tư của TsuLich"
      lead="TsuLich không thu thập dữ liệu cá nhân. Ghi chú của bạn được mã hoá và chỉ nằm trong máy bạn."
      effective={UPDATED}
      updated={UPDATED}
      sections={SECTIONS}
    />
  );
}
