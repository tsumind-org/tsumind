import React from 'react';
import { LegalDoc } from '../components/LegalDoc';
import { OPERATOR, DOC_DATES } from '../lib/legal';

const SECTIONS = [
  {
    id: 'tinh-than',
    heading: 'Tinh thần chung',
    body: (
      <>
        <p>
          TsuMIND là website phát hành các ứng dụng do TsuMIND tự phát triển. Nội quy này áp dụng
          cho mọi người khi dùng tài khoản, gửi báo cáo hoặc đề nghị hợp tác, tải và phân phối lại
          phần mềm TsuMIND.
        </p>
        <p>
          Nội quy này bổ sung cho <a href="/terms">Điều khoản sử dụng</a>. Các hành vi vi phạm pháp
          luật đã nêu trong Điều khoản luôn bị xử lý ở mức nghiêm khắc nhất, bất kể nội quy quy định
          thế nào.
        </p>
      </>
    ),
  },
  {
    id: 'nen-lam',
    heading: 'Nên làm',
    body: (
      <ul>
        <li>
          <strong>Tải đúng nguồn và tự kiểm tệp.</strong> Chỉ tải từ tsumind.com hoặc website của
          chính ứng dụng, rồi so mã SHA-256 theo <a href="/install#tu-kiem">Hướng dẫn cài đặt</a>.
        </li>
        <li>
          <strong>Bảo vệ tài khoản.</strong> Bật xác thực hai lớp hoặc khoá truy cập (passkey),
          không dùng chung tài khoản.
        </li>
        <li>
          <strong>Gửi thông tin chính xác.</strong> Khi báo cáo hoặc đề nghị hợp tác, nêu rõ sản
          phẩm, phiên bản, đường dẫn và cách liên hệ lại.
        </li>
        <li>
          <strong>Báo riêng lỗ hổng bảo mật</strong> cho chúng tôi trước khi công khai.
        </li>
      </ul>
    ),
  },
  {
    id: 'khong-lam',
    heading: 'Không được làm',
    body: (
      <ul>
        <li>
          <strong>Mạo danh bản phát hành chính thức:</strong> phân phối lại tệp cài đặt đã sửa đổi
          dưới tên TsuMIND, hoặc chỉnh sửa checksum, chữ ký đi kèm.
        </li>
        <li>
          <strong>Phát tán mã độc, phần mềm bẻ khóa</strong> hoặc tấn công, dò quét hệ thống mà bạn
          không có quyền kiểm thử.
        </li>
        <li>
          <strong>Lạm dụng tài khoản:</strong> chia sẻ, mua bán tài khoản, hoặc dùng tài khoản của
          người khác.
        </li>
        <li>
          <strong>Dùng tên, ảnh hoặc phần giới thiệu trên hồ sơ</strong> để mạo danh, xúc phạm,
          quảng cáo trá hình hoặc phân biệt đối xử.
        </li>
        <li>
          <strong>Công khai thông tin cá nhân</strong> của người khác khi chưa được họ đồng ý.
        </li>
        <li>
          <strong>Dùng AI để giả mạo</strong> hình ảnh, giọng nói hoặc video của người khác. Đây còn
          là hành vi bị cấm theo Luật An ninh mạng số 116/2025/QH15.
        </li>
        <li>
          <strong>Gửi thư rác</strong> qua biểu mẫu báo cáo hoặc hợp tác.
        </li>
      </ul>
    ),
  },
  {
    id: 'xu-ly',
    heading: 'Cách xử lý vi phạm',
    body: (
      <>
        <p>Chúng tôi xử lý theo mức độ tăng dần, tùy tính chất và mức độ lặp lại:</p>
        <ul>
          <li>
            <strong>Nhắc nhở và yêu cầu chỉnh sửa</strong> - với vi phạm nhẹ, lần đầu.
          </li>
          <li>
            <strong>Ẩn hoặc gỡ nội dung</strong> trên hồ sơ, kèm lý do.
          </li>
          <li>
            <strong>Tạm khóa tài khoản</strong> - khi tái phạm.
          </li>
          <li>
            <strong>Khóa tài khoản vĩnh viễn</strong> - với vi phạm nghiêm trọng: lừa đảo, phát tán
            mã độc, mạo danh bản phát hành, vi phạm pháp luật hình sự.
          </li>
        </ul>
        <p>
          Nội dung vi phạm pháp luật được gỡ bỏ ngay và có thể được chuyển tới cơ quan có thẩm quyền
          theo quy định.
        </p>
      </>
    ),
  },
  {
    id: 'bao-cao',
    heading: 'Báo cáo và khiếu nại',
    body: (
      <>
        <p>
          Trang dự án và nhiều trang ứng dụng có nút <strong>Báo cáo nội dung</strong>: bấm vào,
          chọn lý do và mô tả vấn đề. Người kiểm duyệt sẽ xem xét và bạn nhận một mã báo cáo để tra
          cứu. Cách khác, hoặc khi không dùng được nút này, hãy gửi thư.
        </p>
        <p>
          Gặp nội dung vi phạm hoặc một tệp cài đặt mạo danh TsuMIND, hãy gửi thư tới{' '}
          <strong>{OPERATOR.email}</strong>. Lỗ hổng bảo mật xin báo riêng tới{' '}
          <strong>{OPERATOR.securityEmail}</strong> trước khi công khai, để chúng tôi kịp phát hành
          bản sửa.
        </p>
        <p>
          Khi báo cáo, hãy nêu đường dẫn và mô tả ngắn gọn vấn đề. Báo cáo sai sự thật với mục đích
          quấy rối người khác cũng là hành vi vi phạm nội quy.
        </p>
        <p>
          Nếu cho rằng quyết định kiểm duyệt là không đúng, bạn có quyền khiếu nại tới{' '}
          <strong>{OPERATOR.email}</strong> trong vòng 30 ngày. Chúng tôi sẽ xem xét lại và trả lời
          bằng văn bản.
        </p>
      </>
    ),
  },
];

export default function RulesPage() {
  return (
    <LegalDoc
      active="/rules"
      eyebrow="Pháp lý"
      title="Nội quy TsuMIND"
      lead="Chuẩn mực khi sử dụng tài khoản, gửi thông tin, tải và phân phối phần mềm TsuMIND, cùng cách chúng tôi xử lý vi phạm."
      effective={DOC_DATES.effective}
      updated={DOC_DATES.updated}
      sections={SECTIONS}
      note={
        <>
          Nội quy này bổ sung cho <a href="/terms">Điều khoản sử dụng</a>. Khi có mâu thuẫn, Điều
          khoản sử dụng và pháp luật Việt Nam được ưu tiên áp dụng.
        </>
      }
    />
  );
}
