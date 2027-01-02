import React from 'react';
import { LegalDoc } from '../components/LegalDoc';
import { ID_URL } from '@tsumind/ui';
import { OPERATOR, PRIVACY_DOC_DATES, LEGAL_BASIS } from '../lib/legal';
import { RETIRED_APPS, retiredAppNotice } from '../lib/retiredApps';

const SECTIONS = [
  {
    id: 'pham-vi',
    heading: 'Phạm vi và bên kiểm soát dữ liệu',
    body: (
      <>
        <p>
          Chính sách này mô tả cách TsuMIND thu thập, sử dụng, lưu trữ, chia sẻ và bảo vệ dữ liệu cá
          nhân của bạn khi bạn truy cập và sử dụng các dịch vụ tại TsuMIND: trang dự án và tải phần
          mềm, hướng dẫn cài đặt và tài khoản người dùng.
        </p>
        <p>
          Chính sách áp dụng cho <strong>tsumind.com</strong> và <strong>id.tsumind.com</strong>.
          Website sản phẩm hoặc ứng dụng có chính sách riêng thì theo chính sách đó; không có thì
          theo văn bản này.
        </p>
        <p>
          Bên Kiểm soát dữ liệu cá nhân là <strong>{OPERATOR.legalName}</strong> (mã số{' '}
          {OPERATOR.taxCode}), địa chỉ {OPERATOR.address}
          {OPERATOR.owner !== OPERATOR.legalName ? `, do ${OPERATOR.owner} đại diện` : ''}. Mọi yêu
          cầu liên quan đến dữ liệu cá nhân xin gửi tới <strong>{OPERATOR.privacyEmail}</strong>.
        </p>
        <p>
          Chính sách được xây dựng trên cơ sở Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (hiệu lực
          từ 01/01/2026) và Nghị định số 356/2025/NĐ-CP ngày 31/12/2025 quy định chi tiết thi hành
          Luật này.
        </p>
      </>
    ),
  },
  {
    id: 'du-lieu-thu-thap',
    heading: 'Dữ liệu cá nhân chúng tôi xử lý',
    body: (
      <>
        <p>
          Chúng tôi phân loại dữ liệu theo đúng cách phân loại của pháp luật: dữ liệu cá nhân cơ bản
          và dữ liệu cá nhân nhạy cảm.
        </p>
        <h3>Dữ liệu cá nhân cơ bản</h3>
        <ul>
          <li>
            <strong>Dữ liệu tài khoản:</strong> họ tên hoặc tên hiển thị, tên đăng nhập, địa chỉ thư
            điện tử, ảnh đại diện, mô tả hồ sơ. Nhận từ nhà cung cấp bạn chọn (Google hoặc GitHub) ở
            lần đăng nhập đầu tiên, và từ những gì bạn tự khai trong hồ sơ.
          </li>
          <li>
            <strong>Dữ liệu xác thực:</strong> địa chỉ thư điện tử đã xác minh. Chúng tôi{' '}
            <strong>không</strong> yêu cầu số điện thoại hay số định danh cá nhân khi bạn tạo và
            dùng tài khoản, theo nguyên tắc chỉ thu thập dữ liệu cần thiết cho mục đích xử lý. Số
            điện thoại chỉ có khi bạn tự nhập ở{' '}
            <a href="#lien-he-hop-tac">biểu mẫu liên hệ hợp tác</a>.
          </li>
          <li>
            <strong>Nội dung bạn gửi:</strong> báo cáo nội dung. Bài viết và tài liệu mà tài khoản
            tác giả đã đăng trước ngày 24/12/2026 không còn trang nào hiển thị nhưng vẫn được lưu.
            Muốn xoá, hãy gửi thư cho chúng tôi.
          </li>
          <li>
            <strong>Dữ liệu bảo mật tài khoản:</strong> thiết lập xác thực hai lớp, khoá truy cập
            passkey (chỉ phần khoá công khai) và lịch sử đăng nhập phục vụ cảnh báo bảo mật.
          </li>
          <li>
            <strong>Lượt tải phần mềm:</strong> chỉ được đếm thành con số tổng cho từng bản phát
            hành; chúng tôi không ghi lại ai đã tải tệp nào.
          </li>
          <li>
            <strong>Dữ liệu kỹ thuật:</strong> địa chỉ IP, loại trình duyệt và thiết bị, hệ điều
            hành, thời điểm truy cập, trang giới thiệu, nhật ký lỗi và nhật ký bảo mật.
          </li>
        </ul>
        <h3>Dữ liệu cá nhân nhạy cảm</h3>
        <p>
          Lịch sử đăng nhập và nhật ký bảo mật của tài khoản có thể thuộc nhóm này, vì pháp luật xếp
          dữ liệu theo dõi hoạt động sử dụng dịch vụ trên không gian mạng là dữ liệu nhạy cảm (điểm
          l khoản 1 Điều 4 Nghị định số 356/2025/NĐ-CP). Chúng tôi chỉ dùng chúng để bảo vệ tài
          khoản, giới hạn người được xem và xóa sau 90 ngày.
        </p>
        <p>
          Ngoài ra TsuMIND không chủ động thu thập dữ liệu cá nhân nhạy cảm. Nếu một tính năng cụ
          thể cần đến loại dữ liệu này, chúng tôi sẽ thông báo riêng và chỉ xử lý sau khi có sự đồng
          ý rõ ràng, tách bạch của bạn cho đúng mục đích đó. Bạn không nên đăng dữ liệu nhạy cảm của
          mình hoặc của người khác vào nội dung công khai.
        </p>
        <h3>Dữ liệu của trẻ em</h3>
        <p>
          Dịch vụ không dành cho người dưới 16 tuổi. Việc xử lý dữ liệu cá nhân của trẻ em chỉ được
          thực hiện khi có sự đồng ý của cha, mẹ hoặc người giám hộ theo quy định của pháp luật. Nếu
          phát hiện đã thu thập dữ liệu trẻ em không đúng quy định, chúng tôi sẽ ngừng xử lý và xóa
          dữ liệu đó.
        </p>
      </>
    ),
  },
  {
    id: 'dang-nhap',
    heading: 'Đăng nhập tài khoản và dữ liệu trong ứng dụng TsuMIND',
    body: (
      <>
        <p>
          Dữ liệu bạn tạo trong các ứng dụng TsuMIND <strong>chỉ nằm trên thiết bị của bạn</strong>.
          Chúng tôi không tải dữ liệu, tệp, ảnh, danh bạ hay vị trí của bạn lên máy chủ TsuMIND hoặc
          dịch vụ lưu trữ của bên thứ ba. Muốn mang dữ liệu sang máy khác, bạn đồng bộ trực tiếp
          giữa hai thiết bị trong cùng mạng Wi-Fi/Bluetooth sau khi ghép đôi bằng mã QR, hoặc xuất
          ra tệp sao lưu do chính bạn giữ.
        </p>
        <p>
          Có hai ngoại lệ, đều do bạn tự chọn. Thứ nhất, trò chơi có nút &quot;Đăng nhập bằng
          Google&quot; lưu một bản sao tiến độ vào thư mục riêng của trò chơi trong Google Drive của
          chính bạn. Dữ liệu đi thẳng từ máy của bạn tới Google, TsuMIND không nhận và không xem
          được. Xem <a href="/privacy/hop-nhat-hinh-tron">chính sách của Hợp Nhất Hình Tròn</a>.
        </p>
        <p>
          Thứ hai là những gì bạn chủ động gửi để đăng công khai trên website sản phẩm. Ví dụ, sổ
          lưu bút của Tsu 2015 hiện tên và lời bạn gửi qua thư, theo chính sách riêng đăng tại
          website đó.
        </p>
        <p>
          Đăng nhập tài khoản TsuMIND (trực tiếp hoặc qua Google/GitHub) là tuỳ chọn và chỉ phục vụ:
          (1) định danh bạn; (2) ghi nhận đóng góp; (3) ghi nhận sản phẩm TsuMIND bạn đã dùng; (4)
          chống lạm dụng, tấn công và truy cập trái phép. Với Google và GitHub, tài khoản TsuMIND
          chỉ xin quyền đọc định danh cơ bản (tên, email, ảnh đại diện) - không xin quyền truy cập
          Drive, ảnh, danh bạ hay kho mã của bạn. Đăng nhập Google trong trò chơi là việc riêng,
          không tạo tài khoản TsuMIND.
        </p>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th scope="col">Dữ liệu</th>
                <th scope="col">Mục đích</th>
                <th scope="col">Hạn lưu</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Mã tài khoản, email đã xác minh, tên hiển thị, ảnh đại diện (bạn sửa được)</td>
                <td>(1), (2)</td>
                <td>Tới khi xoá tài khoản</td>
              </tr>
              <tr>
                <td>
                  Bằng chứng đồng ý: phiên bản Điều khoản và Chính sách này, thời điểm, cách đăng
                  nhập
                </td>
                <td>(1)</td>
                <td>Tới khi xoá tài khoản</td>
              </tr>
              <tr>
                <td>
                  Liên kết nhà cung cấp đăng nhập (mã định danh của Google/GitHub, không giữ token
                  truy cập dữ liệu)
                </td>
                <td>(1)</td>
                <td>Tới khi gỡ liên kết</td>
              </tr>
              <tr>
                <td>
                  Sản phẩm đã dùng: mã ứng dụng, mã cài đặt đã băm, nền tảng, phiên bản, lần cuối
                  thấy
                </td>
                <td>(3), (4)</td>
                <td>Xoá sau 90 ngày không hoạt động</td>
              </tr>
              <tr>
                <td>
                  Nhật ký bảo mật của tài khoản: lượt đăng nhập, thay đổi bảo mật, địa chỉ IP, quốc
                  gia, loại trình duyệt
                </td>
                <td>(4)</td>
                <td>90 ngày</td>
              </tr>
              <tr>
                <td>
                  Nhật ký kiểm tra ứng dụng: yêu cầu bị từ chối vì phiên bản cũ hoặc không qua được
                  kiểm tra, địa chỉ IP rút gọn
                </td>
                <td>(4)</td>
                <td>Tối đa 12 tháng</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Bạn tự xoá tài khoản bất cứ lúc nào ở{' '}
          <a href={`${ID_URL}/settings/privacy#xoa-tai-khoan`}>
            Cài đặt → Quyền riêng tư → Xoá tài khoản
          </a>
          : tài khoản được hẹn xoá sau 30 ngày (đăng nhập lại trước hạn để huỷ), quá hạn thì xoá
          vĩnh viễn.
        </p>
      </>
    ),
  },
  {
    id: 'lien-he-hop-tac',
    heading: 'Biểu mẫu liên hệ hợp tác',
    body: (
      <p>
        Khi bạn gửi biểu mẫu ở trang <a href="/hop-tac">Liên hệ hợp tác</a>, họ tên, tổ chức, email,
        số điện thoại và nội dung bạn nhập được chuyển thành một email tới hộp thư liên hệ của
        TsuMIND, chỉ để trả lời và theo dõi đề nghị đó. Thư đi qua nhà cung cấp dịch vụ gửi thư nêu
        ở mục chia sẻ dữ liệu. Website không lưu các thông tin này vào cơ sở dữ liệu; thư nằm trong
        hộp thư cho tới khi TsuMIND xoá hoặc bạn yêu cầu xoá. Bạn có thể yêu cầu xoá thư bất cứ lúc
        nào qua <a href={`mailto:${OPERATOR.privacyEmail}`}>{OPERATOR.privacyEmail}</a>.
      </p>
    ),
  },
  {
    id: 'muc-dich',
    heading: 'Mục đích và căn cứ xử lý',
    body: (
      <>
        <p>
          Chúng tôi chỉ xử lý dữ liệu cho các mục đích đã thông báo dưới đây, không mở rộng sang mục
          đích khác nếu chưa thông báo và chưa có căn cứ hợp pháp mới.
        </p>
        <ul>
          <li>
            <strong>Cung cấp dịch vụ:</strong> tạo và quản lý tài khoản, đăng nhập, xử lý báo cáo
            nội dung, phân phối tệp cài đặt và đếm lượt tải.
          </li>
          <li>
            <strong>Bảo đảm an toàn:</strong> phát hiện và ngăn chặn truy cập trái phép, gian lận,
            thư rác, tấn công hệ thống; điều tra sự cố; lưu nhật ký phục vụ kiểm tra bảo mật.
          </li>
          <li>
            <strong>Kiểm duyệt nội dung:</strong> tiếp nhận báo cáo vi phạm, gỡ bỏ nội dung vi phạm
            pháp luật và xử lý tài khoản vi phạm Nội quy.
          </li>
          <li>
            <strong>Cải thiện sản phẩm:</strong> xem số liệu truy cập tổng hợp, không gắn với từng
            người, ở tầng hạ tầng mạng (Cloudflare) nhằm nâng cao chất lượng dịch vụ.
          </li>
          <li>
            <strong>Liên lạc:</strong> gửi thông báo về tài khoản, thay đổi điều khoản, cảnh báo bảo
            mật. Thư quảng bá chỉ gửi khi bạn đã đồng ý và luôn kèm cách từ chối nhận.
          </li>
          <li>
            <strong>Tuân thủ pháp luật:</strong> thực hiện yêu cầu hợp pháp của cơ quan nhà nước có
            thẩm quyền và các nghĩa vụ lưu trữ theo quy định.
          </li>
        </ul>
        <p>
          Phần lớn hoạt động xử lý dựa trên sự đồng ý của bạn khi tạo tài khoản và trên việc thực
          hiện hợp đồng cung cấp dịch vụ. Một số trường hợp được pháp luật cho phép xử lý không cần
          sự đồng ý, chẳng hạn để bảo vệ tính mạng, sức khỏe của cá nhân, phục vụ quốc phòng, an
          ninh quốc gia, hoặc theo yêu cầu của cơ quan có thẩm quyền.
        </p>
      </>
    ),
  },
  {
    id: 'quyen-cua-ban',
    heading: 'Quyền của bạn với tư cách chủ thể dữ liệu',
    body: (
      <>
        <p>
          Theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, bạn có các quyền sau và chúng tôi có
          nghĩa vụ tạo điều kiện, không được cản trở việc thực hiện các quyền này:
        </p>
        <ul>
          <li>
            <strong>Quyền được biết</strong> về hoạt động xử lý dữ liệu cá nhân của mình.
          </li>
          <li>
            <strong>Quyền đồng ý hoặc không đồng ý</strong> cho phép xử lý dữ liệu cá nhân.
          </li>
          <li>
            <strong>Quyền rút lại sự đồng ý</strong> bất kỳ lúc nào. Việc rút lại phải dễ dàng như
            khi bạn đã đồng ý và không làm ảnh hưởng tới tính hợp pháp của hoạt động xử lý đã thực
            hiện trước đó.
          </li>
          <li>
            <strong>Quyền truy cập,</strong> xem, chỉnh sửa hoặc yêu cầu chỉnh sửa dữ liệu cá nhân
            của mình.
          </li>
          <li>
            <strong>Quyền yêu cầu cung cấp</strong> dữ liệu cá nhân mà chúng tôi đang giữ.
          </li>
          <li>
            <strong>Quyền yêu cầu xóa</strong> dữ liệu cá nhân, trừ trường hợp pháp luật có quy định
            khác về lưu trữ.
          </li>
          <li>
            <strong>Quyền yêu cầu hạn chế xử lý</strong> dữ liệu cá nhân.
          </li>
          <li>
            <strong>Quyền phản đối</strong> hoạt động xử lý dữ liệu cá nhân.
          </li>
          <li>
            <strong>Quyền khiếu nại, tố cáo, khởi kiện</strong> và{' '}
            <strong>yêu cầu bồi thường thiệt hại</strong> theo quy định của pháp luật.
          </li>
          <li>
            <strong>Quyền yêu cầu cơ quan có thẩm quyền</strong> áp dụng biện pháp bảo vệ dữ liệu cá
            nhân của mình.
          </li>
        </ul>
        <h3>Cách thực hiện quyền</h3>
        <p>
          Bạn có thể tự chỉnh sửa phần lớn thông tin ngay trong trang hồ sơ cá nhân, và tự tải dữ
          liệu của mình hoặc xoá tài khoản ở mục Quyền riêng tư trong phần cài đặt tài khoản. Với
          các yêu cầu khác, hãy gửi thư tới <strong>{OPERATOR.privacyEmail}</strong> kèm thông tin
          đủ để xác minh bạn là chủ tài khoản. Chúng tôi phản hồi{' '}
          <strong>trong 02 ngày làm việc</strong> kể từ khi nhận được yêu cầu hợp lệ và thực hiện
          trong thời hạn sau:
        </p>
        <ul>
          <li>
            <strong>10 ngày:</strong> xem, chỉnh sửa hoặc cung cấp dữ liệu (15 ngày nếu cần bên xử
            lý dữ liệu chỉnh sửa).
          </li>
          <li>
            <strong>15 ngày:</strong> rút lại sự đồng ý, hạn chế hoặc phản đối xử lý (20 ngày nếu
            cần bên xử lý dữ liệu ngừng xử lý).
          </li>
          <li>
            <strong>20 ngày:</strong> xóa dữ liệu (30 ngày nếu cần bên xử lý dữ liệu xóa).
          </li>
        </ul>
        <p>
          Yêu cầu phức tạp có thể được gia hạn một lần trong giới hạn pháp luật cho phép; chúng tôi
          sẽ báo lý do trước. Nếu từ chối, chúng tôi sẽ nêu rõ lý do bằng văn bản.
        </p>
        <p>
          Xin lưu ý: với tài khoản tác giả, việc xóa tài khoản không đương nhiên xóa bài viết, tài
          liệu và tệp đã tải lên. Muốn xóa cả những nội dung đó, hãy gửi yêu cầu tới địa chỉ trên
          trước khi xóa tài khoản.
        </p>
      </>
    ),
  },
  {
    id: 'chia-se',
    heading: 'Chia sẻ dữ liệu và chuyển ra nước ngoài',
    body: (
      <>
        <p>
          Chúng tôi <strong>không mua, bán</strong> dữ liệu cá nhân dưới mọi hình thức. Pháp luật
          nghiêm cấm hành vi này và áp dụng mức phạt lên tới 10 lần khoản thu có được từ vi phạm.
        </p>
        <p>Dữ liệu chỉ được chia sẻ trong các trường hợp sau:</p>
        <ul>
          <li>
            <strong>Bên Xử lý dữ liệu:</strong> các nhà cung cấp hạ tầng, lưu trữ, gửi thư và giám
            sát mà chúng tôi dùng để vận hành dịch vụ. Họ xử lý dữ liệu theo điều khoản dịch vụ của
            họ. Tên từng bên có ở <a href="#ben-xu-ly">danh sách bên dưới</a>.
          </li>
          <li>
            <strong>Nội dung bạn chủ động công khai:</strong> tên hiển thị, ảnh đại diện và phần
            giới thiệu trên hồ sơ công khai mà bạn tự bật; mọi người truy cập đều xem được, kể cả
            người chưa đăng nhập.
          </li>
          <li>
            <strong>Cơ quan nhà nước có thẩm quyền:</strong> khi có yêu cầu hợp pháp bằng văn bản.
          </li>
        </ul>
        <h3 id="ben-xu-ly">Các bên xử lý dữ liệu cho chúng tôi</h3>
        <ul>
          <li>
            <strong>Cloudflare:</strong> phân phối trang web, lưu trữ tệp, chống bot (Turnstile) và
            chuyển tiếp thư. Nhận địa chỉ IP, thông tin trình duyệt và nội dung yêu cầu bạn gửi.
          </li>
          <li>
            <strong>Render:</strong> chạy máy chủ ứng dụng. Xử lý dữ liệu tài khoản và nội dung bạn
            gửi.
          </li>
          <li>
            <strong>Neon:</strong> cơ sở dữ liệu. Lưu dữ liệu tài khoản, dữ liệu bảo mật tài khoản
            và báo cáo nội dung.
          </li>
          <li>
            <strong>Resend:</strong> gửi thư điện tử. Nhận địa chỉ người nhận và nội dung thư, gồm
            cả thông tin bạn điền ở biểu mẫu liên hệ hợp tác.
          </li>
          <li>
            <strong>Telegram:</strong> chuyển cảnh báo lỗi hệ thống tới người vận hành. Địa chỉ thư
            điện tử, địa chỉ IP, số điện thoại và mã đăng nhập được lọc tự động trước khi gửi.
          </li>
        </ul>
        <p>
          Cloudflare, Render, Neon và Resend công bố điều khoản xử lý dữ liệu áp dụng cho khách hàng
          của họ, trong đó có chúng tôi.
        </p>
        <p>
          Các bên sau hoạt động độc lập theo chính sách riêng của họ: <strong>Google</strong> và{' '}
          <strong>GitHub</strong> khi bạn chọn đăng nhập bằng tài khoản ở đó;{' '}
          <strong>YouTube</strong> và <strong>Vimeo</strong> khi trang bạn xem có nhúng video. Ảnh
          đặt ở máy chủ khác được trình duyệt tải trực tiếp, nên máy chủ đó thấy địa chỉ IP của bạn.
        </p>
        <p>Các bên nêu trên có thể lưu hoặc xử lý dữ liệu ở ngoài lãnh thổ Việt Nam.</p>
        <p>
          Luật Bảo vệ dữ liệu cá nhân 2025 và Nghị định số 356/2025/NĐ-CP yêu cầu bên chuyển dữ liệu
          cá nhân ra nước ngoài lập hồ sơ đánh giá tác động và nộp cho cơ quan có thẩm quyền trong
          thời hạn 60 ngày kể từ ngày bắt đầu chuyển. Bạn có thể hỏi chúng tôi về việc thực hiện
          nghĩa vụ này qua thông tin liên hệ ở cuối trang.
        </p>
      </>
    ),
  },
  {
    id: 'luu-tru-bao-mat',
    heading: 'Lưu trữ và biện pháp bảo mật',
    body: (
      <>
        <p>
          Chúng tôi chỉ lưu dữ liệu trong thời gian cần thiết cho mục đích đã nêu. Cụ thể: dữ liệu
          tài khoản được lưu trong suốt thời gian tài khoản còn hoạt động; nhật ký bảo mật của tài
          khoản được lưu 90 ngày; nhật ký kỹ thuật được lưu tối đa 12 tháng; nhật ký thao tác của
          quản trị viên (có thể ghi tên đăng nhập của tài khoản bị tác động, thao tác và lý do) được
          lưu 24 tháng để làm bằng chứng; dữ liệu phục vụ nghĩa vụ pháp lý được lưu theo đúng thời
          hạn mà pháp luật chuyên ngành yêu cầu. Các dữ liệu có thời hạn được xóa hoặc ẩn danh hóa
          khi hết hạn.
        </p>
        <p>
          <strong>Báo cáo nội dung:</strong> khi bạn gửi báo cáo, chúng tôi lưu nội dung báo cáo, lý
          do và (nếu bạn điền) địa chỉ thư điện tử liên hệ cùng liên kết bằng chứng. Chúng tôi{' '}
          <strong>không</strong> lưu địa chỉ IP gốc: chỉ lưu một giá trị băm có muối đổi theo ngày,
          dùng riêng để chống spam và báo cáo trùng. Báo cáo đã xử lý hoặc bác bỏ bị xóa sau 180
          ngày.
        </p>
        <p>Các biện pháp bảo vệ đang áp dụng:</p>
        <ul>
          <li>Mã hóa đường truyền bằng TLS cho toàn bộ kết nối tới dịch vụ.</li>
          <li>
            Người dùng không tạo mật khẩu riêng tại TsuMIND: đăng nhập qua Google, GitHub hoặc
            passkey. Mật khẩu đặt từ trước (nếu có) chỉ được lưu dưới dạng băm Argon2id và không còn
            dùng để đăng nhập, trừ tài khoản quản trị của chủ sở hữu. Có xác thực hai lớp, khoá của
            nó được mã hoá khi lưu; phiên làm việc có thời hạn và thu hồi được.
          </li>
          <li>
            Phân quyền theo vai trò, giới hạn nhân sự được tiếp cận dữ liệu theo nguyên tắc tối
            thiểu.
          </li>
          <li>Ghi nhật ký truy cập quản trị và giám sát bất thường.</li>
          <li>Sao lưu định kỳ và kiểm thử khôi phục.</li>
        </ul>
        <p>
          Khi xảy ra sự cố xâm phạm dữ liệu cá nhân, chúng tôi thông báo cho cơ quan có thẩm quyền
          và cho bạn theo đúng thời hạn và trình tự mà pháp luật quy định, kèm mô tả sự cố, hậu quả
          có thể xảy ra và biện pháp khắc phục.
        </p>
      </>
    ),
  },
  {
    id: 'cookie',
    heading: 'Cookie và công nghệ tương tự',
    body: (
      <>
        <p>TsuMIND sử dụng cookie ở mức tối thiểu cần thiết:</p>
        <ul>
          <li>
            <strong>Cookie thiết yếu:</strong> duy trì phiên đăng nhập và chống giả mạo yêu cầu
            (CSRF); ghi nhớ tối đa 30 phút rằng bạn vừa đồng ý với hai văn bản khi đăng nhập. Không
            thể tắt vì dịch vụ sẽ không hoạt động.
          </li>
          <li>
            <strong>Cookie tùy chọn giao diện:</strong> ghi nhớ lựa chọn hiển thị của bạn.
          </li>
        </ul>
        <p>
          Chúng tôi không đặt cookie tiếp thị của bên thứ ba và không theo dõi bạn trên các trang
          web khác. Bạn có thể xóa hoặc chặn cookie trong trình duyệt, nhưng khi đó chức năng đăng
          nhập sẽ không dùng được.
        </p>
        <p>
          Website không gắn công cụ phân tích truy cập của bên thứ ba. Chúng tôi chỉ xem số liệu
          tổng hợp do hạ tầng mạng Cloudflare cung cấp.
        </p>
      </>
    ),
  },
  {
    id: 'thay-doi',
    heading: 'Thay đổi chính sách và liên hệ',
    body: (
      <>
        <p>
          Khi sửa đổi chính sách, chúng tôi cập nhật ngày hiệu lực ở đầu trang. Với thay đổi ảnh
          hưởng đáng kể đến quyền của bạn, chúng tôi thông báo trước ít nhất 15 ngày qua thư điện tử
          hoặc thông báo trong sản phẩm, và xin lại sự đồng ý nếu pháp luật yêu cầu.
        </p>
        <p>
          Đầu mối bảo vệ dữ liệu cá nhân: <strong>{OPERATOR.privacyEmail}</strong> - điện thoại{' '}
          {OPERATOR.phone} - địa chỉ {OPERATOR.address}.
        </p>
        <p>
          Nếu cho rằng quyền của mình bị xâm phạm, bạn có quyền khiếu nại trực tiếp với chúng tôi,
          tố cáo tới cơ quan chuyên trách bảo vệ dữ liệu cá nhân thuộc Bộ Công an, hoặc khởi kiện
          theo quy định của pháp luật.
        </p>
        <h3>Cơ sở pháp lý</h3>
        <ul>
          {LEGAL_BASIS.map((l) => (
            <li key={l.title}>
              <strong>{l.title}</strong> - {l.note}
            </li>
          ))}
        </ul>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalDoc
      active="/privacy"
      eyebrow="Pháp lý"
      title="Chính sách quyền riêng tư và bảo vệ dữ liệu cá nhân"
      lead="Cách TsuMIND thu thập, sử dụng và bảo vệ dữ liệu cá nhân của bạn, cùng các quyền bạn có thể thực hiện bất cứ lúc nào theo Luật Bảo vệ dữ liệu cá nhân 2025."
      effective={PRIVACY_DOC_DATES.effective}
      updated={PRIVACY_DOC_DATES.updated}
      sections={SECTIONS}
      notice={
        RETIRED_APPS.length > 0 && (
          <>
            {RETIRED_APPS.map((a) => (
              <p key={a.clientId}>{retiredAppNotice(a)}</p>
            ))}
            <p>
              Trước ngày đó, bạn có thể tải dữ liệu của mình ở mục{' '}
              <a href={`${ID_URL}/settings/privacy`}>Quyền riêng tư</a> trong phần cài đặt tài
              khoản.
            </p>
          </>
        )
      }
      note={
        <>
          Văn bản này được soạn theo pháp luật Việt Nam hiện hành tại thời điểm cập nhật. Bản tiếng
          Việt là bản có giá trị áp dụng.
        </>
      }
    />
  );
}
