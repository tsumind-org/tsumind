import React from 'react';
import { Layout, ECOSYSTEM_APPS } from '@tsumind/ui';
import Seo from '../components/Seo';
import PageHeader from '../components/PageHeader';
import { formatDateVN } from '../lib/format';
import { OPERATOR, SECURITY_DOC_DATES } from '../lib/legal';
import trust from '../data/trust.json';
import { KEY_CONTINUITY, KEY_CONTINUITY_PATH } from '../lib/keyContinuity';

/**
 * Trang An toàn & bằng chứng tin cậy (phiếu SEC2-e, 25/11/2026).
 *
 * Nguyên tắc của phiếu SEC2 mục 0 (chủ dự án chốt): KHÔNG nhãn trang trí. Mỗi dòng ở bảng bằng chứng
 * có trạng thái THẬT + liên kết tới trang kết quả do bên thứ ba lưu trữ + ngày đo; không có liên
 * kết thì không hiện (ghi ở mục "Chưa có / không áp dụng" kèm lý do). Dữ liệu là `data/trust.json`
 * trong repo, đọc lúc build - trang không gọi dịch vụ ngoài khi người xem mở (CSP, ngân sách JS).
 * test/trustData.test.ts canh khuôn dữ liệu và tuổi số đo.
 */

type Evidence = { id: string; name: string; status: string; url: string; measured: string };
type Missing = { id: string; name: string; reason: string };

const EVIDENCE = trust.evidence as Evidence[];
const MISSING = trust.notApplicable as Missing[];
const PRODUCT_SECURITY = trust.products as Record<string, string>;
const RELEASE_KEY = trust.releaseKey;

const link = 'text-link underline-offset-2 hover:underline';
// Liên kết nằm giữa đoạn văn phải gạch chân sẵn, không chỉ phân biệt bằng màu (axe link-in-text-block).
const TEN_CU = 'TsuDEV'; // TMNC-EXCEPTION: tuyên bố đổi tên
const MIEN_CU = 'tsudev.com'; // TMNC-EXCEPTION: tên miền cũ còn phục vụ JWKS
const inText = 'text-link underline underline-offset-2';
const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

export default function SecurityPage() {
  return (
    <Layout active="/security" bare>
      <Seo
        title="An toàn & bằng chứng tin cậy"
        path="/security"
        description="Cách báo lỗ hổng cho TsuMIND và các bằng chứng an toàn tự kiểm chứng được: SSL Labs, Mozilla Observatory, OpenSSF, HSTS preload, chữ ký bản phát hành."
      />
      <PageHeader
        title="An toàn & bằng chứng tin cậy"
        description="Mỗi mục dưới đây dẫn tới trang kết quả do bên thứ ba lưu trữ để bạn tự kiểm tra."
        crumbs={[{ label: 'Trang chủ', href: '/' }, { label: 'An toàn' }]}
        meta={`Chủ thể: ${OPERATOR.owner} · Công bố ${SECURITY_DOC_DATES.effective} · Cập nhật ${SECURITY_DOC_DATES.updated}`}
      />

      <div className="mx-auto max-w-6xl px-4 py-10 space-y-12 [&>section]:max-w-4xl">
        <section aria-labelledby="bao-lo-hong">
          <h2 id="bao-lo-hong" className="text-xl font-semibold text-fg">
            Báo lỗ hổng
          </h2>
          <ul className="mt-3 space-y-2 text-fg-secondary">
            <li>
              Thư điện tử (kênh riêng tư):{' '}
              {/* Liên kết giữa dòng chữ phải gạch chân sẵn (axe link-in-text-block). */}
              <a className={inText} href="mailto:security@tsumind.com">
                security@tsumind.com
              </a>
            </li>
            <li>Phản hồi lần đầu trong 7 ngày. Vui lòng không công khai trước khi có bản vá.</li>
            <li>
              Tệp máy đọc:{' '}
              <a className={link} href="/.well-known/security.txt">
                /.well-known/security.txt
              </a>
            </li>
          </ul>
        </section>

        <section aria-labelledby="bang-chung">
          <h2 id="bang-chung" className="text-xl font-semibold text-fg">
            Bằng chứng tự kiểm chứng được - tsumind.com
          </h2>
          <div className="relative mt-4 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-subtle text-left text-fg">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Bằng chứng</th>
                  <th className="px-4 py-2.5 font-semibold">Kết quả</th>
                  <th className="px-4 py-2.5 font-semibold">Kiểm chứng</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Ngày đo</th>
                </tr>
              </thead>
              <tbody>
                {EVIDENCE.map((e) => (
                  <tr key={e.id} className="border-t border-line">
                    <td className="px-4 py-2.5 text-fg">{e.name}</td>
                    <td className="px-4 py-2.5 text-fg-secondary">{e.status}</td>
                    <td className="px-4 py-2.5">
                      <a className={`${link} whitespace-nowrap`} href={e.url} {...ext}>
                        Kiểm chứng ↗<span className="sr-only"> (mở tab mới)</span>
                      </a>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-fg-muted">
                      {formatDateVN(e.measured)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="tu-kiem">
          <h2 id="tu-kiem" className="text-xl font-semibold text-fg">
            Tự kiểm tệp tải về
          </h2>
          <p className="mt-3 text-fg-secondary">
            SHA-256 của mọi tệp phát hành qua tsumind.com do máy chủ tự tính lúc niêm phong (không
            nhận giá trị khai từ người tải lên) và được ký Ed25519. So mã băm in trên trang tải với
            kết quả:
          </p>
          <pre
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- vùng cuộn ngang cần focus được
            tabIndex={0}
            role="region"
            aria-label="Lệnh tính SHA-256"
            className="mt-3 overflow-x-auto rounded-md border border-line bg-subtle p-3 font-mono text-sm text-fg"
          >
            {`# Windows (PowerShell)\nGet-FileHash .\\tep-cai-dat.exe -Algorithm SHA256\n\n# macOS / Linux\nsha256sum tep-cai-dat`}
          </pre>
          <p className="mt-3 text-fg-secondary">
            Khoá công khai để kiểm chữ ký:{' '}
            <a className={inText} href="/.well-known/tsudev-release-jwks.json">
              /.well-known/tsudev-release-jwks.json
            </a>
            . Hướng dẫn chi tiết ở{' '}
            <a className={inText} href="/install#tu-kiem">
              Hướng dẫn cài đặt
            </a>
            .
          </p>
        </section>

        <section aria-labelledby="lien-tuc-khoa">
          <h2 id="lien-tuc-khoa" className="text-xl font-semibold text-fg">
            Tuyên bố liên tục khoá ký
          </h2>
          <p className="mt-3 text-fg-secondary">
            Hệ sinh thái đổi tên từ {TEN_CU} thành TsuMIND (tên miền <code>{MIEN_CU}</code> chuyển
            sang <code>tsumind.com</code>). Cùng đợt này khoá ký bản phát hành cũ{' '}
            <code>tsu-2026-08-efdb94</code> bị coi là <strong>có thể đã lộ</strong> và được THAY từ
            05/12/2026 bằng khoá dưới đây: chữ ký bằng khoá cũ kể từ ngày đó là không chính thức.
            Bản phát hành có chữ ký không khớp khoá nào trong danh sách công bố dưới đây thì đừng
            cài.
          </p>
          <dl className="mt-4 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
            <dt className="text-fg-muted">Khoá ký bản phát hành (kid)</dt>
            <dd className="font-mono text-fg break-all">{RELEASE_KEY.kid}</dd>
            <dt className="text-fg-muted">Thuật toán</dt>
            <dd className="text-fg">{RELEASE_KEY.alg}</dd>
            <dt className="text-fg-muted">Khoá công khai (x, base64url)</dt>
            <dd className="font-mono text-fg break-all">{RELEASE_KEY.x}</dd>
          </dl>
          <p className="mt-3 text-fg-secondary">
            Cách kiểm: mở{' '}
            <a className={inText} href="/.well-known/tsudev-release-jwks.json">
              /.well-known/tsudev-release-jwks.json
            </a>{' '}
            trên cả <code>tsumind.com</code> và <code>{MIEN_CU}</code> - hai nơi phải trả cùng{' '}
            <code>kid</code> và <code>x</code> như trên (kiểm ngày{' '}
            {formatDateVN(RELEASE_KEY.measured)}). Khi xoay khoá theo kế hoạch, khoá cũ vẫn ở lại
            danh sách để kiểm bản phát hành cũ; khoá nghi lộ thì bị gỡ khỏi danh sách ngay.
          </p>
          <h3 className="mt-6 font-semibold text-fg">Tuyên bố đã ký theo từng sản phẩm</h3>
          <p className="mt-2 text-fg-secondary">
            Mỗi sản phẩm công bố một tệp nói rõ khoá ký không đổi, ký bằng chính khoá đó. Tải tệp và
            chữ ký rồi kiểm bằng khoá công khai bạn đã có từ bản cũ. Sản phẩm đã thay khoá thì ghi
            rõ ở tên: tệp ký bằng khoá mới, kiểm thêm bằng Sigstore. Sản phẩm chưa có trong danh
            sách: tuyên bố đang chuẩn bị.
          </p>
          <ul className="mt-3 space-y-4">
            {KEY_CONTINUITY.map((k) => {
              const file = `${KEY_CONTINUITY_PATH}/${k.product}.json`;
              const sig = `${file}.${k.keyId}.sig`;
              return (
                <li key={k.product} className="rounded-lg border border-line px-4 py-3">
                  <p className="font-medium text-fg">{k.name}</p>
                  <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
                    <dt className="text-fg-muted">Vân tay khoá</dt>
                    <dd className="font-mono text-fg break-all">{k.fingerprint}</dd>
                    <dt className="text-fg-muted">Tệp</dt>
                    <dd className="break-all">
                      <a className={link} href={file}>
                        {k.product}.json
                      </a>{' '}
                      ·{' '}
                      <a className={link} href={sig}>
                        chữ ký
                      </a>
                    </dd>
                  </dl>
                  <pre
                    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- vùng cuộn ngang cần focus được
                    tabIndex={0}
                    role="region"
                    aria-label={`Lệnh kiểm tuyên bố khoá của ${k.name}`}
                    className="mt-2 overflow-x-auto rounded-md border border-line bg-subtle p-3 font-mono text-xs text-fg"
                  >
                    <code>{`curl -fsSLO ${new URL(file, 'https://tsumind.com')}
curl -fsSLO ${new URL(sig, 'https://tsumind.com')}
${k.verify}`}</code>
                  </pre>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="toan-he">
          <h2 id="toan-he" className="text-xl font-semibold text-fg">
            Các sản phẩm trong hệ sinh thái
          </h2>
          <p className="mt-2 text-sm text-fg-muted">
            Mỗi sản phẩm tự đo và công bố bằng chứng trên trang An toàn của mình. Trạng thái kiểm
            theo nội dung trang ngày {formatDateVN(trust.productsChecked)}.
          </p>
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
            {ECOSYSTEM_APPS.map((a) => {
              const page = PRODUCT_SECURITY[a.id];
              return (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                >
                  <span className="text-fg">{a.name}</span>
                  {page ? (
                    <a className={`${link} text-sm`} href={page} {...ext}>
                      Trang An toàn ↗<span className="sr-only"> (mở tab mới)</span>
                    </a>
                  ) : (
                    <span className="text-sm text-fg-muted">Chưa có trang An toàn</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="chua-co">
          <h2 id="chua-co" className="text-xl font-semibold text-fg">
            Chưa có / không áp dụng
          </h2>
          <ul className="mt-3 space-y-2 text-fg-secondary">
            {MISSING.map((m) => (
              <li key={m.id}>
                <strong className="font-medium text-fg">{m.name}:</strong> {m.reason}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Layout>
  );
}
