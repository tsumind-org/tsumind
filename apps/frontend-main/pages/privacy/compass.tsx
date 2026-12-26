import React from 'react';
import { LegalDoc } from '../../components/LegalDoc';
import { OPERATOR } from '../../lib/legal';

// Chính sách riêng của La bàn, địa chỉ khai ở hồ sơ Google Play (phiếu XD-0105, STORE_SUBMISSION mục 1): KHÔNG đổi đường dẫn.
// Nội dung phải khớp `web/landing/src/i18n/noi-dung.ts` mục `rieng` của app-la-ban và tờ khai An toàn dữ liệu; đã đối chiếu
// với bản đó, network-egress.json và các AndroidManifest.xml ngày 26/12/2026.
const UPDATED = '26/12/2026';

const SECTIONS = [
  {
    id: 'tom-tat',
    heading: 'Tóm tắt',
    body: (
      <>
        <p>
          <strong>
            La bàn không có tài khoản, không quảng cáo, không thống kê sử dụng và không giám sát
            thiết bị.
          </strong>{' '}
          Điểm mốc và toạ độ chính xác của bạn nằm trong máy bạn.
        </p>
        <p>
          Chính sách này áp dụng cho ứng dụng La bàn trên Android, do {OPERATOR.legalName} phát
          triển dưới tên {OPERATOR.name}. Một số bản thử nghiệm cũ có gửi dữ liệu bảo mật kỹ thuật,
          xem mục <a href="#ban-thu-cu">Các bản thử nghiệm cũ</a>. Website của ứng dụng có{' '}
          <a href="https://compass.tsumind.com/privacy/">chính sách đầy đủ</a>, gồm cả phần dành cho
          website đó.
        </p>
      </>
    ),
  },
  {
    id: 'du-lieu-tren-may',
    heading: 'Dữ liệu trên máy của bạn',
    body: (
      <>
        <ul>
          <li>
            <strong>Điểm mốc</strong> lưu trong cơ sở dữ liệu được mã hoá, khoá được bảo vệ bằng
            Android Keystore.
          </li>
          <li>
            <strong>Cài đặt và vị trí gần nhất</strong> nằm trong vùng riêng của ứng dụng.
          </li>
          <li>
            <strong>Vị trí:</strong> Toạ độ chính xác chỉ được xử lý trên máy để tính bắc thực, toạ
            độ và dẫn đường; chỉ rời khỏi máy khi chính bạn chia sẻ một điểm mốc. Khi bạn mở bản đồ,
            ứng dụng tải các ô bản đồ quanh vùng đang xem, có thể là nơi bạn đang đứng, nên máy chủ
            bản đồ biết vị trí gần đúng của vùng đó (ô nhỏ nhất khoảng 5 km²). Không mở bản đồ thì
            không có yêu cầu này.
          </li>
        </ul>
        <p>
          Điểm mốc, cài đặt và toạ độ chính xác không được gửi về máy chủ của chúng tôi và không nằm
          trong bản sao lưu tự động.
        </p>
        <p>
          <strong>Xuất và xoá dữ liệu:</strong> vào Cài đặt &gt; Quyền riêng tư để xuất dữ liệu ra
          tệp hoặc xoá toàn bộ dữ liệu trên máy. Gỡ ứng dụng cũng xoá toàn bộ dữ liệu trên máy.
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
            <strong>Kiểm tra bản mới</strong> tại tsumind.com.
          </li>
          <li>
            <strong>Tải ô bản đồ</strong> của vùng bạn xem từ máy chủ bản đồ riêng của chúng tôi,
            thuộc tsumind.com.
          </li>
        </ul>
        <p>
          Máy chủ bản đồ thấy địa chỉ IP của bạn, vùng bản đồ được yêu cầu và thông tin kỹ thuật mà
          thư viện bản đồ gửi kèm, như phiên bản thư viện và hệ điều hành. Máy chủ này không nhận
          toạ độ chính xác hay điểm mốc của bạn, và chúng tôi không lưu nhật ký các yêu cầu này.
        </p>
        <p>
          Cloudflare, nhà cung cấp hạ tầng, chuyển các yêu cầu đó và có thể giữ dữ liệu vận hành, sự
          kiện bảo mật (gồm địa chỉ IP và ô bản đồ) theo thời hạn của họ.
        </p>
        <p>
          Ứng dụng không tự gửi báo cáo lỗi. Khi có lỗi, bạn tự xuất tệp báo lỗi và tự gửi nếu muốn.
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
            <strong>Vị trí:</strong> chỉ hỏi khi bạn dùng tính năng cần vị trí, để tính bắc thực,
            toạ độ, dẫn đường và hiện vị trí của bạn trên bản đồ.
          </li>
          <li>
            <strong>Máy ảnh:</strong> chỉ hỏi khi bạn mở tính năng xem hướng trên hình máy ảnh. Hình
            chỉ hiển thị trên màn hình.
          </li>
          <li>
            <strong>Truy cập mạng:</strong> cho các việc nêu ở mục trên.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'ban-thu-cu',
    heading: 'Các bản thử nghiệm cũ',
    body: (
      <>
        <p>
          Các bản phát hành sau 0.1.0-beta.17 không gửi dữ liệu bảo mật kỹ thuật hay báo cáo sự cố.
          Riêng các bản từ 0.1.0-beta.5 đến 0.1.0-beta.17 có gửi:
        </p>
        <ul>
          <li>
            Mã cài đặt ngẫu nhiên (không phải định danh phần cứng), loại máy, phiên bản Android và
            ứng dụng, ngôn ngữ của máy, kết quả xác thực thiết bị của Google, địa chỉ IP.
          </li>
          <li>
            Từ 0.1.0-beta.7: thêm tín hiệu môi trường, ví dụ máy đã root, trình gỡ lỗi, công cụ can
            thiệp, nguồn cài đặt. Thư viện freeRASP của Talsec (Cộng hoà Séc) cũng gửi về Talsec
            thông tin kỹ thuật về môi trường: loại máy, phiên bản hệ điều hành và ứng dụng, tên gói,
            kết quả kiểm tra bảo mật. Thông tin đó không gồm vị trí, điểm mốc hay nội dung của bạn.
          </li>
        </ul>
        <p>
          Từ 0.1.0-beta.10, ứng dụng chỉ gửi khi bạn bấm &quot;Đồng ý và bắt đầu&quot;, và chỉ gửi
          báo cáo sự cố nếu bạn bật riêng. Các bản từ 0.1.0-beta.5 đến 0.1.0-beta.9 chưa có bước hỏi
          này.
        </p>
        <p>
          <strong>Thời hạn lưu dữ liệu các bản đó đã gửi:</strong> sự kiện bảo mật chi tiết 180
          ngày; địa chỉ IP chi tiết được rút gọn sau 90 ngày nếu không liên quan vi phạm; báo cáo sự
          cố 90 ngày; nhật ký kiểm toán 24 tháng.
        </p>
        <p>
          <strong>Yêu cầu xoá:</strong> gửi tới{' '}
          <a href={`mailto:${OPERATOR.privacyEmail}`}>{OPERATOR.privacyEmail}</a>, kèm mã thiết bị
          hiện ở màn Quyền riêng tư của bản cũ. Hãy chép mã này trước khi cập nhật. Chúng tôi phản
          hồi trong 72 giờ làm việc.
        </p>
      </>
    ),
  },
  {
    id: 'lien-he',
    heading: 'Quyền của bạn và liên hệ',
    body: (
      <>
        <p>
          Chúng tôi không bán dữ liệu và không dùng dữ liệu để quảng cáo. Bạn có quyền được biết,
          truy cập, chỉnh sửa, xoá, hạn chế xử lý, rút lại đồng ý và khiếu nại theo Luật Bảo vệ dữ
          liệu cá nhân (91/2025/QH15) và Nghị định 356/2025/NĐ-CP. Ứng dụng dành cho người từ 13
          tuổi trở lên.
        </p>
        <p>
          Câu hỏi hoặc yêu cầu về quyền riêng tư:{' '}
          <a href={`mailto:${OPERATOR.privacyEmail}`}>{OPERATOR.privacyEmail}</a>. Website
          tsumind.com và tài khoản TsuMIND có <a href="/privacy">chính sách riêng</a>; La bàn không
          dùng tài khoản đó.
        </p>
      </>
    ),
  },
];

export default function CompassPrivacyPage() {
  return (
    <LegalDoc
      active="/privacy/compass"
      eyebrow="Pháp lý"
      title="Chính sách quyền riêng tư của La bàn"
      lead="Điểm mốc và toạ độ chính xác của bạn nằm trong máy bạn. Ứng dụng chỉ dùng mạng để kiểm tra bản mới và tải bản đồ."
      effective={UPDATED}
      updated={UPDATED}
      sections={SECTIONS}
    />
  );
}
