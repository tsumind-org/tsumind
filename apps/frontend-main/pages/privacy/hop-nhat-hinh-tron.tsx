import React from 'react';
import { LegalDoc } from '../../components/LegalDoc';
import { OPERATOR } from '../../lib/legal';

// Chính sách riêng của Hợp Nhất Hình Tròn, địa chỉ khai ở màn hình xin quyền của Google (ADR-0070, ADR-0072 của bộ quy ước):
// KHÔNG đổi đường dẫn. Nội dung phải khớp mã đăng nhập, `network-egress.json` và `docs/adr/0003` của trò chơi; đã đối chiếu với
// TsuGameLabs/tsumind-hop-nhat-hinh-tron#23 ngày 02/01/2027. Mở xếp hạng trên máy chủ thì phải viết lại trang này trước.
// Địa chỉ của Google ghi bằng chữ, không đặt liên kết: các máy chủ đó chưa có ở bảng duyệt của ADR-0054.
const UPDATED = '02/01/2027';

const SECTIONS = [
  {
    id: 'tom-tat',
    heading: 'Tóm tắt',
    body: (
      <>
        <p>
          <strong>
            Điểm và tiến độ của bạn nằm trên máy. Nếu bạn chọn đăng nhập Google, một bản sao lưu
            được gửi thẳng vào Google Drive của chính bạn.
          </strong>{' '}
          TsuMIND không có máy chủ nhận dữ liệu này và không xem được nó.
        </p>
        <p>
          Chính sách này áp dụng cho trò chơi Hợp Nhất Hình Tròn trên Android, do{' '}
          {OPERATOR.legalName} phát triển dưới tên {OPERATOR.name}. Các phần nói về Google áp dụng
          cho phiên bản có nút &quot;Đăng nhập bằng Google&quot;. Phiên bản không có nút này không
          kết nối với Google Drive.
        </p>
      </>
    ),
  },
  {
    id: 'choi-khach',
    heading: 'Chơi với tư cách khách',
    body: (
      <>
        <p>
          Đăng nhập là tuỳ chọn. Chơi với tư cách khách vẫn có đủ nội dung. Khi đó điểm, kỷ lục, Hoa
          Núi, bộ sưu tập và cài đặt chỉ lưu trên máy của bạn, và trò chơi không gọi tới Google.
        </p>
        <p>Gỡ trò chơi là mất dữ liệu này, vì không có bản sao nào ở nơi khác.</p>
      </>
    ),
  },
  {
    id: 'dang-nhap-google',
    heading: 'Khi bạn đăng nhập bằng Google',
    body: (
      <>
        <p>
          Trò chơi chỉ kết nối tới Google sau khi bạn bấm đăng nhập và đồng ý. Từ đó, trò chơi tự
          sao lưu khi mở lên và khi xong ván, cho tới khi bạn đăng xuất, xoá bản sao lưu hoặc ngắt
          kết nối.
        </p>
        <h3>Dữ liệu được sao lưu</h3>
        <ul>
          <li>
            <strong>Kỷ lục:</strong> điểm, số sao, thời gian chơi, số lượt và thời điểm của các ván
            tốt nhất, kèm dấu cho biết ván đó chơi khi đã đăng nhập hay chưa.
          </li>
          <li>
            <strong>Hoa Núi:</strong> số Hoa đang có, số lần thay đổi và ngày nhận thưởng gần nhất.
          </li>
          <li>
            <strong>Bộ sưu tập:</strong> cấp cao nhất bạn đã tạo ra.
          </li>
          <li>
            <strong>Một mã ngẫu nhiên</strong> của bản sao lưu, để tách dữ liệu của từng người chơi
            trên cùng một máy. Mã này không chứa thông tin về bạn hay thiết bị.
          </li>
        </ul>
        <p>Cài đặt và âm lượng không được sao lưu.</p>
        <h3>Khi Drive trống mà máy còn tiến độ</h3>
        <p>
          Nếu trên máy còn tiến độ của một tài khoản từng đăng nhập, trò chơi hỏi bạn muốn dùng lại
          hay bắt đầu mới. Để bạn nhận ra tiến độ của mình, máy lưu ngày giờ dùng cuối của từng phần
          tiến độ. Thông tin này chỉ nằm trên máy và mất khi bạn bấm &quot;Xoá dữ liệu trên máy
          này&quot;.
        </p>
        <h3>Nơi lưu và quyền truy cập</h3>
        <p>
          Bản sao lưu nằm trong thư mục riêng của trò chơi ở Google Drive của bạn. Trò chơi chỉ xin
          một quyền là <code>drive.appdata</code>, tức là chỉ đọc và ghi được thư mục đó. Trò chơi
          không xem được tệp nào khác trong Drive và không xin email, tên hay ảnh của bạn.
        </p>
        <p>
          Dữ liệu đi thẳng từ máy của bạn tới Google qua kết nối mã hoá. Mã truy cập do dịch vụ
          Google trên máy giữ; trò chơi không ghi mã này ra tệp hay nhật ký. Google xử lý việc đăng
          nhập và lưu trữ theo chính sách quyền riêng tư của Google (
          <code>policies.google.com/privacy</code>), và có thể lưu dữ liệu ở ngoài Việt Nam.
        </p>
      </>
    ),
  },
  {
    id: 'su-dung-du-lieu-google',
    heading: 'Cách dùng dữ liệu nhận từ Google',
    body: (
      <>
        <p>
          Trò chơi chỉ dùng dữ liệu đọc từ Google Drive để khôi phục và ghép tiến độ của bạn giữa
          các máy. Dữ liệu này không được dùng vào mục đích nào khác, không được bán và không được
          chuyển cho bên nào khác.
        </p>
        <p>
          Việc sử dụng và chuyển thông tin nhận từ API của Google tuân theo Chính sách dữ liệu người
          dùng của Dịch vụ API Google (
          <code>developers.google.com/terms/api-services-user-data-policy</code>), gồm cả các yêu
          cầu về Sử dụng hạn chế (Limited Use).
        </p>
        <p lang="en">
          Hợp Nhất Hình Tròn&apos;s use and transfer to any other app of information received from
          Google APIs will adhere to the Google API Services User Data Policy, including the Limited
          Use requirements.
        </p>
      </>
    ),
  },
  {
    id: 'xoa-du-lieu',
    heading: 'Xoá dữ liệu và ngắt kết nối',
    body: (
      <>
        <p>
          Trong trò chơi, mở <strong>Cài đặt</strong>, mục <strong>Tài khoản và dữ liệu</strong>. Có
          ba việc tách riêng:
        </p>
        <ul>
          <li>
            <strong>Xoá bản sao lưu trên Drive:</strong> xoá tiến độ và kỷ lục đã sao lưu, rồi ngừng
            sao lưu. Tiến độ trên máy vẫn còn. Drive còn giữ mã ngẫu nhiên của bản sao lưu, không
            chứa thông tin về bạn, để lần đăng nhập sau mở đúng tiến độ trên máy. Chọn{' '}
            <strong>Xoá cả mã này</strong> trong hộp xác nhận thì Drive không còn gì của trò chơi.
          </li>
          <li>
            <strong>Ngắt kết nối Google:</strong> thu hồi quyền đã cấp cho trò chơi. Muốn xoá cả bản
            sao lưu thì hãy xoá trước khi ngắt.
          </li>
          <li>
            <strong>Xoá dữ liệu trên máy này:</strong> xoá tiến độ của khách và của mọi tài khoản
            trên máy. Bản sao lưu trên Drive, nếu có, vẫn còn.
          </li>
        </ul>
        <p>
          Đăng xuất chỉ làm ngừng sao lưu. Bản trên Drive và dữ liệu của tài khoản trên máy vẫn còn.
        </p>
        <h3>Khi không còn cài trò chơi</h3>
        <ul>
          <li>
            <strong>Xoá bản sao lưu:</strong> mở <code>drive.google.com</code> trên trình duyệt máy
            tính, vào Cài đặt &gt; Quản lý ứng dụng, tìm trò chơi rồi chọn xoá dữ liệu ẩn của ứng
            dụng.
          </li>
          <li>
            <strong>Thu hồi quyền:</strong> mở <code>myaccount.google.com/connections</code>, chọn
            trò chơi rồi xoá kết nối.
          </li>
        </ul>
        <p>
          TsuMIND không vào được Google Drive của bạn nên không thể xoá thay. Nếu cần hướng dẫn, hãy
          viết thư cho chúng tôi.
        </p>
      </>
    ),
  },
  {
    id: 'cap-nhat',
    heading: 'Kết nối để cập nhật',
    body: (
      <p>
        Dù bạn có đăng nhập hay không, trò chơi vẫn kết nối tới tsumind.com và game.tsumind.com để
        kiểm tra và tải bản mới. Như mọi kết nối internet, máy chủ thấy địa chỉ IP và thông tin kỹ
        thuật của yêu cầu. Trò chơi không gửi kèm điểm, tiến độ hay thông tin tài khoản. Cloudflare,
        nhà cung cấp hạ tầng, xử lý các yêu cầu này và có thể giữ dữ liệu vận hành theo thời hạn của
        họ.
      </p>
    ),
  },
  {
    id: 'tre-em',
    heading: 'Trẻ em',
    body: (
      <p>
        Trò chơi không hỏi tuổi và không cần đăng nhập để chơi. Với Tài khoản Google do cha mẹ quản
        lý, Google quyết định có cho phép kết nối hay không. Nếu không được phép, trẻ vẫn chơi được
        với tư cách khách.
      </p>
    ),
  },
  {
    id: 'lien-he',
    heading: 'Quyền của bạn và liên hệ',
    body: (
      <>
        <p>
          Bạn có quyền được biết, truy cập, chỉnh sửa, xoá, hạn chế xử lý, rút lại đồng ý và khiếu
          nại theo Luật Bảo vệ dữ liệu cá nhân (91/2025/QH15) và Nghị định 356/2025/NĐ-CP. Với dữ
          liệu của trò chơi, bạn tự thực hiện việc xoá và rút lại đồng ý theo mục{' '}
          <a href="#xoa-du-lieu">Xoá dữ liệu và ngắt kết nối</a>.
        </p>
        <p>
          Câu hỏi hoặc yêu cầu về quyền riêng tư:{' '}
          <a href={`mailto:${OPERATOR.privacyEmail}`}>{OPERATOR.privacyEmail}</a>. Website
          tsumind.com và tài khoản TsuMIND có <a href="/privacy">chính sách riêng</a>; trò chơi
          không dùng tài khoản đó. Khi cách xử lý dữ liệu thay đổi, chúng tôi cập nhật trang này
          trước khi phát hành phiên bản có thay đổi.
        </p>
      </>
    ),
  },
];

export default function HopNhatHinhTronPrivacyPage() {
  return (
    <LegalDoc
      active="/privacy/hop-nhat-hinh-tron"
      eyebrow="Pháp lý"
      title="Chính sách quyền riêng tư của Hợp Nhất Hình Tròn"
      lead="Điểm và tiến độ nằm trên máy của bạn. Đăng nhập Google là tuỳ chọn, để giữ một bản sao lưu trong Google Drive của chính bạn."
      effective={UPDATED}
      updated={UPDATED}
      sections={SECTIONS}
    />
  );
}
