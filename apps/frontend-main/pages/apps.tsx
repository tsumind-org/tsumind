import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { viNormalizeText } from '@tsumind/search';
import {
  Layout,
  Icon,
  EmptyState,
  ECOSYSTEM_APPS,
  ECO_GAMES,
  GAMES_HUB_URL,
  ECO_PLATFORM_LABEL,
  ECO_CATEGORY_LABEL,
  CommandStrip,
} from '@tsumind/ui';
import type { EcoPlatform, EcoCategory } from '@tsumind/ui';
import Seo from '../components/Seo';
import EcoAppCard from '../components/EcoAppCard';
import CategoryTiles from '../components/CategoryTiles';
import EcoGameCard from '../components/EcoGameCard';
import RevealCell from '../components/RevealCell';
import { useScrollReveal } from '../lib/useScrollReveal';
import { ONE_LINERS } from '../lib/installChannels';
import { docBanKe, nhipPhienBan, phienBanTu } from '../lib/phienBan';
import type { PhienBanMap } from '../lib/phienBan';
import { revalidateFor } from '../lib/isr';

/**
 * Danh sách ứng dụng của hệ sinh thái TsuMIND: tìm nhanh (bỏ dấu tiếng Việt, khớp tên + mô tả), lọc theo nhóm và
 * nền tảng, sắp xếp. Gộp nhiều ứng dụng vào MỘT lệnh cài là việc của bộ dựng lệnh ở `/install`.
 *
 * Danh mục là `ECOSYSTEM_APPS` trong @tsumind/ui; chỉ phiên bản đọc từ bản kê lúc dựng (lib/phienBan.ts) và thiếu nó
 * trang vẫn đủ nội dung, nên không có nhánh "máy chủ chết" (không ném lỗi, chỉ hẹn dựng lại sớm).
 * Mục "Cài bằng lệnh" (#cai-bang-lenh) là bản rút gọn; bản đầy đủ ở `/install`.
 *
 * Tham số `?q=` (ô tìm ở trang chủ gửi tới) được đọc từ router SAU hydrat; ô
 * nhập giữ giá trị riêng một khi người dùng gõ - không đồng bộ ngược bằng effect
 * (react-hooks 7 cấm set-state-in-effect).
 */

// Chỉ nền tảng đang làm (HD-0193). Thêm phần tử khi nền tảng mới bắt đầu được làm.
type NenTang = EcoPlatform | 'web';
const PLATFORMS: NenTang[] = ['windows', 'android', 'linux', 'web'];
const nhanNenTang = (p: NenTang) => (p === 'web' ? 'Trình duyệt' : ECO_PLATFORM_LABEL[p]);
type SapXep = '' | 'moi' | 'ten';
const SAP_XEP: [SapXep, string][] = [
  ['', 'Mặc định'],
  ['moi', 'Mới cập nhật'],
  ['ten', 'Tên A-Z'],
];
const CATEGORIES = Object.keys(ECO_CATEGORY_LABEL) as EcoCategory[];

const chip = (on: boolean) =>
  `inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors ${
    on
      ? 'border-primary bg-primary text-on-primary'
      : 'border-line bg-surface text-fg-secondary hover:border-line-strong hover:text-fg'
  }`;

export default function AppsPage({ phienBan }: { phienBan: PhienBanMap }) {
  const router = useRouter();
  // ECO-b: thẻ hiện dần khi cuộn (RevealCell). Thẻ mới sinh ra khi đổi bộ lọc do MutationObserver của hook nhận.
  useScrollReveal();
  const urlQ = typeof router.query.q === 'string' ? router.query.q : '';
  const [typed, setTypedRaw] = useState<string | null>(null);
  const q = typed ?? urlQ;
  // PG-05: bộ lọc nằm trong URL (`?q=`, `?nhom=`, `?nen-tang=`) - chép/chia sẻ/quay lại giữ đúng lựa chọn.
  const urlPlatform =
    typeof router.query['nen-tang'] === 'string' &&
    (PLATFORMS as string[]).includes(router.query['nen-tang'])
      ? (router.query['nen-tang'] as NenTang)
      : null;
  const [pickedPlatform, setPickedPlatform] = useState<NenTang | null | undefined>(undefined);
  const platform = pickedPlatform === undefined ? urlPlatform : pickedPlatform;
  // `?nhom=<nhóm>` (liên kết cũ từ trang chủ / bên ngoài) chọn sẵn thẻ nhóm. Như `q`: giá trị
  // URL chỉ là MẶC ĐỊNH, bấm chip thì lựa chọn của người dùng thắng (undefined = chưa bấm).
  const urlCat =
    typeof router.query.nhom === 'string' && (CATEGORIES as string[]).includes(router.query.nhom)
      ? (router.query.nhom as EcoCategory)
      : null;
  const [pickedCat, setPickedCat] = useState<EcoCategory | null | undefined>(undefined);
  const category = pickedCat === undefined ? urlCat : pickedCat;
  const urlSap = SAP_XEP.find(([v]) => v === router.query['sap-xep'])?.[0] ?? '';
  const [pickedSap, setPickedSap] = useState<SapXep | undefined>(undefined);
  const sapXep = pickedSap ?? urlSap;

  // Ghi bộ lọc vào URL bằng `replace` nông (không thêm mục lịch sử mỗi phím gõ, không chạy lại dữ liệu -
  // trang tĩnh). Ghép từ giá trị HIỆN TẠI + phần đổi, bỏ tham số rỗng.
  const writeUrl = (patch: {
    q?: string;
    nhom?: EcoCategory | null;
    'nen-tang'?: NenTang | null;
    'sap-xep'?: SapXep;
  }) => {
    const next: Record<string, string> = {};
    const merged = { q, nhom: category, 'nen-tang': platform, 'sap-xep': sapXep, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) next[k] = v;
    void router.replace({ pathname: '/apps', query: next }, undefined, {
      shallow: true,
      scroll: false,
    });
  };
  const setPlatform = (p: NenTang | null) => {
    setPickedPlatform(p);
    writeUrl({ 'nen-tang': p });
  };
  const setCategory = (c: EcoCategory | null) => {
    setPickedCat(c);
    writeUrl({ nhom: c });
  };
  const setTyped = (v: string) => {
    setTypedRaw(v);
    writeUrl({ q: v });
  };
  const setSapXep = (v: SapXep) => {
    setPickedSap(v);
    writeUrl({ 'sap-xep': v });
  };
  const xoaBoLoc = () => {
    setTypedRaw('');
    setPickedPlatform(null);
    setPickedCat(null);
    writeUrl({ q: '', nhom: null, 'nen-tang': null });
  };
  const dangLoc = Boolean(q || platform || category);

  const list = useMemo(() => {
    const nq = viNormalizeText(q);
    const loc = ECOSYSTEM_APPS.filter(
      (a) =>
        (!platform || (platform === 'web' ? a.web : a.platforms.includes(platform))) &&
        (!category || a.category === category) &&
        (!nq || viNormalizeText(`${a.name} ${a.tagline}`).includes(nq))
    );
    if (sapXep === 'ten') return [...loc].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    if (sapXep === 'moi') {
      // Chưa rõ ngày thì xuống cuối, giữ thứ tự danh mục.
      const ngay = (id: string) => phienBan[id]?.date ?? '';
      return [...loc].sort((a, b) => ngay(b.id).localeCompare(ngay(a.id)));
    }
    return loc;
  }, [q, platform, category, sapXep, phienBan]);

  // Trò chơi (bản cài hoặc chơi trên trình duyệt) - chỉ ô tìm áp lên mục này;
  // chip nền tảng / nhóm là bộ lọc của app cài đặt.
  const games = useMemo(() => {
    const nq = viNormalizeText(q);
    return ECO_GAMES.filter(
      (g) => !nq || viNormalizeText(`${g.name} ${g.genre} ${g.tagline}`).includes(nq)
    );
  }, [q]);

  return (
    <Layout active="/apps" bare>
      <Seo
        title="Danh sách ứng dụng"
        path="/apps"
        description="Mọi ứng dụng và trò chơi của hệ sinh thái TsuMIND ở một nơi: tìm, lọc theo nền tảng, mở website sản phẩm, tải bản mới nhất hoặc cài nhiều ứng dụng bằng một lệnh trên Windows, Linux."
      />
      {/* Đầu trang (vụn bánh mì, tiêu đề lớn, đoạn mô tả) gỡ 15/12/2026 theo yêu cầu chủ dự án - trang mở thẳng vào
          thẻ danh mục + ô lọc. Tiêu đề giữ cho trình đọc màn hình (mỗi trang một h1). */}
      <h1 className="sr-only">Danh sách ứng dụng TsuMIND</h1>

      <div className="max-w-6xl mx-auto px-4 pt-8 pb-16">
        {/* Sáu thẻ danh mục (dời từ trang chủ 25/11/2026). Bốn thẻ nhóm là bộ lọc nhóm DUY NHẤT -
            hàng chip nhóm trong thanh lọc đã gỡ vì trùng chức năng. */}
        <CategoryTiles active={category} onPick={setCategory} />

        {/* Bộ lọc. Là <form> để Enter không tải lại trang mà vẫn có ngữ nghĩa tìm kiếm. */}
        {/* Thanh lọc DÍNH ngay dưới header (h-16): lớp bọc nền trang phủ kín dải giữa header
            và ô lọc, nên khi cuộn nội dung không còn lộ qua khe hở (lỗi chủ dự án báo
            13/11/2026 - trước đó `top-20` để hở 16px). Cùng màu nền trang nên không tạo dải
            nền khác màu. */}
        <div className="sticky top-16 z-20 -mx-4 bg-canvas px-4 pb-3 pt-3">
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="tsu-glass rounded-lg border border-line p-3 md:p-4"
          >
            <label className="flex h-10 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-fg-muted focus-within:border-primary">
              <Icon name="search" size={18} />
              <input
                type="search"
                value={q}
                onChange={(e) => setTyped(e.target.value)}
                placeholder="Tìm ứng dụng: chuyển đổi tệp, theo dõi mạng, la bàn…"
                aria-label="Tìm ứng dụng"
                className="h-full flex-1 bg-transparent text-base text-fg outline-hidden placeholder:text-fg-muted"
              />
            </label>
            {/* Di động: chip cuộn NGANG một hàng - xuống dòng thì thanh dính chiếm nửa màn hình. */}
            <div
              className="-mx-3 mt-3 flex items-center gap-2 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
              role="group"
              aria-label="Lọc theo nền tảng"
            >
              <button
                type="button"
                className={chip(platform === null)}
                onClick={() => setPlatform(null)}
                aria-pressed={platform === null}
              >
                Mọi nền tảng
              </button>
              {PLATFORMS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={chip(platform === p)}
                  onClick={() => setPlatform(platform === p ? null : p)}
                  aria-pressed={platform === p}
                >
                  <Icon name={p === 'web' ? 'globe' : p} size={14} />
                  {nhanNenTang(p)}
                </button>
              ))}
              <label className="inline-flex shrink-0 items-center gap-2 text-sm text-fg-secondary sm:ml-auto">
                Sắp xếp
                <select
                  value={sapXep}
                  onChange={(e) => setSapXep(e.target.value as SapXep)}
                  className="h-9 rounded-md border border-line-strong bg-surface px-2 text-sm text-fg"
                >
                  {SAP_XEP.map(([v, nhan]) => (
                    <option key={v} value={v}>
                      {nhan}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </form>
        </div>

        <p className="mt-3 text-sm text-fg-muted" aria-live="polite">
          {dangLoc
            ? `${list.length} / ${ECOSYSTEM_APPS.length} ứng dụng`
            : `${ECOSYSTEM_APPS.length} ứng dụng · ${ECO_GAMES.length} trò chơi`}
          {category && (
            <>
              {' '}
              · nhóm <strong className="font-medium text-fg">
                {ECO_CATEGORY_LABEL[category]}
              </strong>{' '}
              <button
                type="button"
                onClick={() => setCategory(null)}
                className="ml-1 text-link underline-offset-2 hover:underline"
              >
                bỏ lọc nhóm
              </button>
            </>
          )}
        </p>

        {list.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon="search"
              title="Không có ứng dụng nào khớp"
              explain="Thử bỏ bớt bộ lọc hoặc gõ từ khoá ngắn hơn - gõ không dấu vẫn tìm được."
              action={{ label: 'Xoá bộ lọc', onClick: xoaBoLoc }}
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {list.map((a, i) => (
              <RevealCell key={a.id}>
                <EcoAppCard app={a} ban={phienBan[a.id]} eager={i < 3} />
              </RevealCell>
            ))}
          </div>
        )}

        <section id="tro-choi" className="mt-14 scroll-mt-24" aria-labelledby="tro-choi-tieu-de">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="tro-choi-tieu-de" className="text-xl font-semibold text-fg">
              Trò chơi
            </h2>
            <p className="text-sm text-fg-muted">
              {games.length} / {ECO_GAMES.length} trò chơi
            </p>
          </div>
          {games.length === 0 ? (
            <p className="mt-4 text-sm text-fg-secondary">Không có trò chơi nào khớp từ khoá.</p>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {games.map((g) => (
                <RevealCell key={g.id}>
                  <EcoGameCard game={g} ban={phienBan[g.id]} />
                </RevealCell>
              ))}
            </div>
          )}
          <a
            href={GAMES_HUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-11 items-center rounded-md text-sm font-medium text-link underline-offset-2 hover:underline"
          >
            Mở trang trò chơi TsuMIND
            <span className="sr-only"> (mở ở tab mới)</span>
            <span aria-hidden="true">&nbsp;→</span>
          </a>
        </section>

        {/* Bản RÚT GỌN của "Cài bằng lệnh" (bản đầy đủ + bộ dựng lệnh ở `/install`, PG-06). Giữ id `cai-bang-lenh`:
            liên kết cũ (trang chủ, mega-menu bản đã cache, chỗ ngoài site) vẫn tới đúng chỗ. */}
        <section
          id="cai-bang-lenh"
          className="mt-14 scroll-mt-24 rounded-lg border border-line bg-surface p-6 md:p-8"
          aria-labelledby="cai-bang-lenh-tieu-de"
        >
          <h2 id="cai-bang-lenh-tieu-de" className="text-xl font-semibold text-fg">
            Cài bằng lệnh
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-fg-secondary">
            Gói kiểm SHA-256 và chữ ký, cài và cập nhật qua winget, Scoop, APT hoặc DNF.
          </p>
          <ul className="mt-4 space-y-3">
            {ONE_LINERS.map((o) => (
              <li key={o.os}>
                <p className="mb-1 text-xs text-fg-muted">{o.os}</p>
                <CommandStrip
                  cmd={o.cmd}
                  prompt={o.prompt}
                  copyLabel={`Sao chép lệnh cài một dòng cho ${o.os}`}
                  wrap
                />
              </li>
            ))}
          </ul>
          <a
            href="/install"
            className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-link underline"
          >
            Dựng lệnh cho nhiều ứng dụng, thêm nguồn từng kênh, tự kiểm khoá →
          </a>
        </section>
      </div>
    </Layout>
  );
}

export async function getStaticProps() {
  const { ke, failed } = await docBanKe();
  return {
    revalidate: nhipPhienBan(failed, revalidateFor('/apps')),
    props: { phienBan: phienBanTu(ke) },
  };
}
