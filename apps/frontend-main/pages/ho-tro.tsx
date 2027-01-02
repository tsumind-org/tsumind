import React from 'react';
import { Layout } from '@tsumind/ui';
import Seo from '../components/Seo';
import PageHeader from '../components/PageHeader';
import { OPERATOR } from '../lib/legal';

// `/ho-tro`: câu hỏi thường gặp, cách báo lỗi, ba địa chỉ liên hệ. Trang TĨNH. Thời hạn trả lời chỉ ghi khi đã cam kết ở
// trang gốc (/privacy, /security); địa chỉ contact@ chưa có cam kết nào thì không tự đặt số ngày.
const h2 = 'scroll-mt-24 text-xl font-semibold text-fg';
const card = 'rounded-lg border border-line bg-surface p-6 md:p-8';
const link = 'text-link underline';

const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: 'Windows báo "Windows đã bảo vệ PC của bạn", có nên cài tiếp không?',
    a: (
      <p>
        So mã SHA-256 của tệp trước. Mã khớp thì cài được, mã khác thì xoá tệp. Các bước nằm ở mục{' '}
        <a className={link} href="/install#windows-canh-bao">
          Khi Windows cảnh báo
        </a>
        .
      </p>
    ),
  },
  {
    q: 'Cài tệp APK trên Android như thế nào?',
    a: (
      <p>
        Tải APK từ website của ứng dụng, kiểm mã SHA-256, rồi cấp quyền cài cho trình duyệt hoặc
        trình quản lý tệp. Xem mục{' '}
        <a className={link} href="/install#android-canh-bao">
          Khi Android cảnh báo
        </a>
        .
      </p>
    ),
  },
  {
    q: 'Làm sao biết tệp tải về đúng là của TsuMIND?',
    a: (
      <p>
        Tính SHA-256 của tệp rồi so với mã công bố cùng bản phát hành. Lệnh cho Windows và Linux có
        sẵn ở mục{' '}
        <a className={link} href="/install#tu-kiem">
          Tự kiểm tệp
        </a>
        .
      </p>
    ),
  },
  {
    q: 'Cập nhật ứng dụng bằng cách nào?',
    a: (
      <>
        <p>
          Dùng đúng kênh bạn đã cài: <code className="font-mono">winget upgrade</code>,{' '}
          <code className="font-mono">scoop update</code>, hoặc lệnh cập nhật của APT, DNF. Nếu tải
          tệp thủ công, tải bản mới rồi cài đè lên bản cũ.
        </p>
        <p>
          Các bản mới được liệt kê ở{' '}
          <a className={link} href="/changelog">
            Nhật ký phát hành
          </a>
          .
        </p>
      </>
    ),
  },
  {
    q: 'Gỡ cài đặt ứng dụng như thế nào?',
    a: (
      <ul className="list-disc space-y-1 pl-5">
        <li>Windows: mở Cài đặt, chọn Ứng dụng, chọn ứng dụng cần gỡ rồi bấm Gỡ cài đặt.</li>
        <li>
          winget hoặc Scoop: <code className="font-mono">winget uninstall</code> hoặc{' '}
          <code className="font-mono">scoop uninstall</code>, kèm tên gói đã cài.
        </li>
        <li>Android: nhấn giữ biểu tượng ứng dụng, chọn Gỡ cài đặt.</li>
        <li>
          Linux: <code className="font-mono">sudo apt remove</code> hoặc{' '}
          <code className="font-mono">sudo dnf remove</code>, kèm tên gói. Bản AppImage thì xoá tệp.
        </li>
      </ul>
    ),
  },
  {
    q: 'Android báo "Ứng dụng chưa được cài đặt"?',
    a: (
      <p>
        Thường do tệp tải chưa đủ, APK không hợp với bộ xử lý của máy, máy hết chỗ trống, hoặc trên
        máy đang có bản ký bằng khoá khác. Kiểm SHA-256, tải đúng tệp cho thiết bị rồi thử lại.
        Trước khi gỡ bản cũ, hãy sao lưu dữ liệu trong ứng dụng vì gỡ có thể làm mất dữ liệu.
      </p>
    ),
  },
];

const CONTACTS = [
  {
    need: 'Hỏi cách dùng, báo lỗi, góp ý, hợp tác',
    email: OPERATOR.email,
    note: 'Ghi tên ứng dụng ở tiêu đề thư.',
  },
  {
    need: 'Dữ liệu cá nhân',
    email: OPERATOR.privacyEmail,
    note: 'Phản hồi trong 02 ngày làm việc.',
  },
  {
    need: 'Lỗ hổng bảo mật',
    email: 'security@tsumind.com',
    note: 'Phản hồi lần đầu trong 7 ngày.',
  },
];

export default function HoTroPage() {
  return (
    <Layout active="/ho-tro" bare>
      <Seo
        title="Hỗ trợ"
        path="/ho-tro"
        description="Giải đáp về cài đặt, cập nhật, gỡ cài đặt và kiểm tra tệp của ứng dụng TsuMIND; cách báo lỗi và địa chỉ liên hệ."
      />
      <PageHeader
        title="Hỗ trợ"
        description="Câu hỏi thường gặp, cách báo lỗi và địa chỉ liên hệ."
        crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'Hỗ trợ' }]}
      />
      <div className="mx-auto max-w-6xl space-y-10 px-4 pb-10 pt-4">
        <section aria-labelledby="cau-hoi">
          <h2 id="cau-hoi" className={h2}>
            Câu hỏi thường gặp
          </h2>
          <div className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
            {FAQ.map((f) => (
              <details key={f.q} className="px-5 md:px-6">
                <summary className="min-h-11 cursor-pointer py-3 font-medium text-fg">
                  {f.q}
                </summary>
                <div className="max-w-3xl space-y-2 pb-5 text-sm text-fg-secondary">{f.a}</div>
              </details>
            ))}
          </div>
        </section>

        <section className={card} aria-labelledby="bao-loi">
          <h2 id="bao-loi" className={h2}>
            Báo lỗi hoặc góp ý
          </h2>
          <p className="mt-3 text-sm text-fg-secondary">
            Gửi thư tới{' '}
            <a className={link} href={`mailto:${OPERATOR.email}`}>
              {OPERATOR.email}
            </a>{' '}
            và kèm các thông tin sau để tìm được nguyên nhân nhanh hơn:
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-fg-secondary">
            <li>Tên và phiên bản ứng dụng.</li>
            <li>Hệ điều hành và phiên bản.</li>
            <li>Các bước dẫn tới lỗi, kết quả bạn mong đợi và kết quả thực tế.</li>
            <li>Ảnh chụp màn hình hoặc nguyên văn thông báo lỗi, đã che thông tin riêng tư.</li>
          </ul>
        </section>

        <section className={card} aria-labelledby="lien-he">
          <h2 id="lien-he" className={h2}>
            Liên hệ
          </h2>
          <dl className="mt-4 grid gap-6 md:grid-cols-3">
            {CONTACTS.map((c) => (
              <div key={c.email} className="border-t border-line pt-4">
                <dt className="font-medium text-fg">{c.need}</dt>
                <dd className="mt-1 text-sm">
                  <a
                    className={`inline-flex min-h-11 items-center ${link}`}
                    href={`mailto:${c.email}`}
                  >
                    {c.email}
                  </a>
                </dd>
                <dd className="text-sm text-fg-secondary">{c.note}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </Layout>
  );
}
