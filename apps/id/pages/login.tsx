import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { signIn, useSession } from 'next-auth/react';
import { rememberConsent } from '../../frontend-main/lib/consent';
import type { GetServerSideProps } from 'next';
import { startAuthentication } from '@simplewebauthn/browser';
import { Button, Input, Icon } from '@tsumind/ui';

import { AuthShell, Notice } from '../../frontend-main/components/AuthShell';
import { QrLogin } from '../../frontend-main/components/QrLogin';
import { Turnstile } from '../../frontend-main/components/Turnstile';
import { safeReturn } from '../../frontend-main/lib/safeNext';
import { BRIDGE_NAMES, OAUTH_VIA_MAIN, startOAuth } from '../../frontend-main/lib/oauthBridge';
import { authOptions } from '../../frontend-main/pages/api/auth/[...nextauth]';
import { CONSOLE_URL, ID_URL, LEGACY_MAIN_URLS, MAIN_URL } from '@tsumind/ui';

/**
 * Đăng nhập.
 *
 * Thay trang mặc định của next-auth (`/api/auth/signin`), thứ vốn liệt kê mọi
 * provider đang bật dưới dạng một danh sách nút không có nhãn tiếng Việt.
 *
 * KHÔNG có "đăng nhập bằng bất kỳ username nào với devpass" ở đây, kể cả ở dev.
 * Tài khoản dev do `npm run db:seed:dev` đặt và đi qua đúng đường này.
 */

type OAuthProvider = { id: string; name: string };

type LoginProps = {
  /** Chỉ các provider OAuth ĐÃ cấu hình đủ biến môi trường. */
  oauth: OAuthProvider[];
};

/**
 * Thông điệp lỗi.
 *
 * next-auth trả về mã lỗi qua query `?error=`. Mọi mã liên quan tới thông tin
 * đăng nhập đều gộp về MỘT câu - không phân biệt "không có tài khoản" với "sai
 * mật khẩu", vì phân biệt được nghĩa là dò được ai có tài khoản ở đây.
 */
const ERROR_TEXT: Record<string, string> = {
  turnstile_required:
    'Chưa qua được bước kiểm tra chống bot. Hãy đợi ô kiểm tra hiện dấu xác nhận rồi thử lại.',
  CredentialsSignin: 'Tên đăng nhập hoặc mật khẩu không đúng.',
  totp_invalid: 'Mã xác thực không đúng hoặc đã hết hạn. Hãy thử mã mới nhất.',
  OAuthAccountNotLinked:
    'Địa chỉ email này đã có tài khoản đăng nhập bằng cách khác. Hãy đăng nhập theo cách đó rồi liên kết trong phần cài đặt.',
  AccountDeleted:
    'Tài khoản này đã quá hạn hẹn xoá nên không đăng nhập được nữa và đang được xoá vĩnh viễn.',
  InviteExpired:
    'Tài khoản này được cấp đã quá 7 ngày mà chưa đăng nhập nên không nhận được nữa. Hãy nhờ người cấp tạo lại.',
  SessionRequired: 'Bạn cần đăng nhập để mở trang đó.',
};

const GITHUB_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 1.5a10.5 10.5 0 0 0-3.32 20.47c.52.1.71-.23.71-.5v-1.76c-2.92.64-3.54-1.4-3.54-1.4-.48-1.22-1.17-1.55-1.17-1.55-.95-.65.07-.64.07-.64 1.06.08 1.61 1.09 1.61 1.09.94 1.6 2.46 1.14 3.06.87.1-.68.37-1.14.67-1.4-2.33-.27-4.78-1.17-4.78-5.19 0-1.15.41-2.09 1.08-2.83-.11-.27-.47-1.34.1-2.79 0 0 .88-.28 2.88 1.08a10 10 0 0 1 5.24 0c2-1.36 2.88-1.08 2.88-1.08.57 1.45.21 2.52.1 2.79.67.74 1.08 1.68 1.08 2.83 0 4.03-2.46 4.92-4.8 5.18.38.33.72.97.72 1.96v2.9c0 .28.19.61.72.5A10.5 10.5 0 0 0 12 1.5Z" />
  </svg>
);

// Bốn mã hex dưới đây là NGOẠI LỆ có chủ đích với luật "chỉ dùng token": đó là
// màu thương hiệu của Google trong logo chính thức của họ, và điều kiện sử dụng
// nhãn hiệu không cho phép tô lại. Chúng cố định ở cả ba chế độ - đúng như logo
// Google xuất hiện ở mọi nơi khác. Đừng thay bằng token.
const GOOGLE_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M21.6 12.23c0-.71-.06-1.4-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.24c1.89-1.74 2.98-4.3 2.98-7.35Z"
    />
    <path
      fill="#34A853"
      d="M12 22c2.7 0 4.96-.9 6.62-2.42l-3.24-2.5c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.06v2.59A10 10 0 0 0 12 22Z"
    />
    <path fill="#FBBC05" d="M6.41 13.92a6 6 0 0 1 0-3.84V7.49H3.06a10 10 0 0 0 0 9.02l3.35-2.59Z" />
    <path
      fill="#EA4335"
      d="M12 5.96c1.47 0 2.79.5 3.83 1.5l2.87-2.87A10 10 0 0 0 3.06 7.49l3.35 2.59C7.2 7.72 9.4 5.96 12 5.96Z"
    />
  </svg>
);

const ICONS: Record<string, React.ReactNode> = { github: GITHUB_ICON, google: GOOGLE_ICON };

/** rpID cũ (TM5b): passkey đăng ký trước khi đổi tên vẫn buộc vào tên này - lối phụ dưới nút passkey chính. */
const LEGACY_RP_IDS = LEGACY_MAIN_URLS.map((u) => new URL(u).hostname);

/** Lối vào người dùng vừa bấm - để bước đồng ý nói đúng tên và biểu tượng của nó. */
type Method = { title: string; hint: string; icon: React.ReactNode };

const labelFor = (p: OAuthProvider): Method => ({
  title: `Tiếp tục với ${p.name}`,
  hint: `Bạn sẽ được chuyển sang trang đăng nhập của ${p.name}, rồi quay lại TsuMIND.`,
  icon: ICONS[p.id],
});
const PASSWORD: Method = {
  title: 'Đăng nhập bằng mật khẩu',
  hint: 'Thông tin bạn vừa nhập được giữ nguyên.',
  icon: <Icon name="lock" size={20} />,
};
const PASSKEY: Method = {
  title: 'Đăng nhập bằng khoá truy cập',
  hint: 'Thiết bị sẽ hỏi vân tay, khuôn mặt hoặc mã khoá màn hình.',
  icon: <Icon name="passkey" size={20} />,
};
const QR: Method = {
  title: 'Đăng nhập bằng mã QR',
  hint: 'Dùng thiết bị đã đăng nhập TsuMIND để quét mã.',
  icon: <Icon name="shield" size={20} />,
};

/**
 * Bước con THAY biểu mẫu đăng nhập (15/12/2026). Trước đó bảng đồng ý chèn thêm bên dưới biểu mẫu: người dùng bấm nút ở
 * đầu thẻ mà nội dung mới hiện ở cuối thẻ, ngoài màn hình.
 */
type Step =
  // `oauth`: bước mở từ `?idp=` - lệnh mở nhà cung cấp chỉ dựng lúc người dùng bấm Đồng ý (CodeQL
  // js/user-controlled-bypass: giá trị trong URL không được trực tiếp dẫn tới lệnh đăng nhập).
  | { kind: 'consent'; method: Method; run?: () => void; oauth?: OAuthProvider }
  | { kind: 'redirect'; provider: OAuthProvider }
  | { kind: 'qr' };

const TermsLinks = () => (
  <>
    <a
      className="text-link underline"
      href={`${MAIN_URL}/terms`}
      target="_blank"
      rel="noopener noreferrer"
    >
      Điều khoản dịch vụ
    </a>{' '}
    và{' '}
    <a
      className="text-link underline"
      href={`${MAIN_URL}/privacy`}
      target="_blank"
      rel="noopener noreferrer"
    >
      Chính sách quyền riêng tư
    </a>
  </>
);

export default function LoginPage({ oauth }: LoginProps) {
  const router = useRouter();
  const { status } = useSession();
  const [identifier, setIdentifier] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [totp, setTotp] = useState('');
  // P1.7: hiện widget chống bot khi máy chủ đòi (sau 3 lần sai).
  const [needTurnstile, setNeedTurnstile] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  // Ô nhập mã 2FA chỉ hiện SAU khi mật khẩu đã đúng. Hỏi trước là tiết lộ tài
  // khoản nào có bật 2FA cho bất kỳ ai gõ tên đăng nhập vào.
  const [needTotp, setNeedTotp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const totpRef = useRef<HTMLInputElement>(null);
  // AUTH_AND_ACCOUNT 13.4: ô đồng ý KHÔNG tích sẵn (NĐ 356/2025 Điều 6); bấm lối vào khi chưa tích ⇒ bước
  // "Đồng ý và tiếp tục" thay biểu mẫu, rồi chạy tiếp đúng lối vào đã bấm.
  const [agreed, setAgreed] = useState(false);
  const [step, setStep] = useState<Step | null>(null);
  // Passkey gắn tên miền cũ: chỉ mời thử SAU khi lượt passkey thường không thành.
  const [offerOldPasskey, setOfferOldPasskey] = useState(false);
  const guard = (method: Method, run: () => void) => {
    if (!agreed) return setStep({ kind: 'consent', method, run });
    rememberConsent();
    run();
  };
  // Bước đổi ⇒ đưa tiêu điểm vào nội dung mới để bàn phím và trình đọc màn hình không kẹt ở nút đã biến mất.
  const stepRef = useRef<HTMLDivElement>(null);
  const stepKind = step?.kind;
  useEffect(() => {
    if (stepKind) stepRef.current?.focus();
  }, [stepKind]);

  // Chuyển tiêu điểm sang ô mã KHI VÀ CHỈ KHI bước hai vừa xuất hiện. Dùng
  // `autoFocus` sẽ giành tiêu điểm ở mọi lần vẽ lại - kể cả khi người dùng đang
  // gõ ở ô khác - và quy tắc a11y chặn nó vì đúng lý do đó.
  useEffect(() => {
    if (needTotp) totpRef.current?.focus();
  }, [needTotp]);

  // CHỈ chấp nhận đường dẫn trong cổng hoặc URL tuyệt đối của ba origin của hệ (CP4: tsumind.com, console.,
  // id.). `callbackUrl` đến từ URL, nên một giá trị như `https://ke-tan-cong.example` (hay
  // `/\ke-tan-cong.example`) biến trang đăng nhập thành bàn đạp chuyển hướng mở. Xem lib/safeNext.ts.
  // Không có đích ⇒ về trang chủ tsumind.com (người dùng bấm "Đăng nhập" từ đó).
  const next = safeReturn(
    router.query.callbackUrl,
    [MAIN_URL, CONSOLE_URL, ID_URL],
    `${MAIN_URL}/`
  );
  const go = (to: string) => {
    if (to.startsWith('/')) void router.push(to);
    else window.location.assign(to);
  };

  const queryError = typeof router.query.error === 'string' ? router.query.error : '';

  // `?idp=google|github` (đặt bởi /oidc/interaction khi RP gửi `idp_hint`, phiếu QT4): mở
  // thẳng provider đó MỘT lần. Chỉ provider đã cấu hình thật; có lỗi trả về thì KHÔNG tự mở
  // lại (tránh vòng lặp) - người dùng thấy trang đăng nhập đầy đủ.
  const idp = typeof router.query.idp === 'string' ? router.query.idp : '';
  // Ô đồng ý không bao giờ tích sẵn ⇒ `?idp=` cũng đi qua bước đồng ý như nút bấm (AUTH_AND_ACCOUNT 13.4); trước
  // 15/12/2026 nó mở thẳng nhà cung cấp. Chỉnh state trong render (một lần), không trong effect.
  const [idpDone, setIdpDone] = useState(false);
  const idpProvider = oauth.find((p) => p.id === idp);
  if (!idpDone && idpProvider && status === 'unauthenticated' && !queryError) {
    setIdpDone(true);
    setStep({ kind: 'consent', method: labelFor(idpProvider), oauth: idpProvider });
  }

  // Quay lại từ trang Google/GitHub (bfcache): đưa về biểu mẫu thay vì đứng im ở "Đang chuyển tới".
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setStep((s) => (s?.kind === 'redirect' ? null : s));
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);
  const shown =
    error || (queryError ? (ERROR_TEXT[queryError] ?? 'Đăng nhập không thành công.') : '');

  if (status === 'authenticated') {
    // Đã đăng nhập rồi thì trang này không còn việc gì.
    if (typeof window !== 'undefined') {
      if (next.startsWith('/')) void router.replace(next);
      else window.location.replace(next);
    }
    return null;
  }

  /**
   * Đăng nhập bằng passkey.
   *
   * Không hỏi tên đăng nhập trước: khoá khám phá được (`residentKey`) cho phép
   * trình duyệt tự chọn danh tính. Một bước bấm, không có gì để gõ, và không có
   * gì để gõ nhầm vào trang giả mạo.
   */
  const onPasskey = async (rpHint?: string) => {
    setBusy(true);
    setError('');
    try {
      // TM5b (ADR-0006): `rp` hỏi rõ rpID cũ cho passkey tạo trước khi đổi tên - trình duyệt dùng được nhờ Related
      // Origin Requests (`https://<tên cũ>/.well-known/webauthn`). auth-service chỉ nhận tên trong danh sách của nó.
      const optRes = await fetch('/api/identity/passkey/login-options', {
        method: 'POST',
        ...(rpHint
          ? {
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ rp: rpHint }),
            }
          : {}),
      });
      if (!optRes.ok) throw new Error('options');
      const { options, challengeId } = await optRes.json();
      const assertion = await startAuthentication({ optionsJSON: options });
      const res = await signIn('passkey', {
        challengeId,
        response: JSON.stringify(assertion),
        redirect: false,
      });
      if (res?.error) {
        setError('Passkey không được chấp nhận. Hãy thử lại hoặc dùng mật khẩu.');
        return;
      }
      go(next);
    } catch (err) {
      // Người dùng bấm huỷ trên hộp thoại của hệ điều hành cũng rơi vào đây.
      // Đó KHÔNG phải lỗi, nên không hiện thông báo đỏ cho nó.
      const name = (err as { name?: string })?.name;
      if (!rpHint) setOfferOldPasskey(LEGACY_RP_IDS.length > 0);
      if (name !== 'NotAllowedError' && name !== 'AbortError') {
        setError('Không dùng được passkey trên thiết bị này.');
      }
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    guard(PASSWORD, () => void submitPassword());
  };

  const submitPassword = async () => {
    setBusy(true);
    setError('');
    const res = await signIn('credentials', {
      identifier,
      password,
      totp,
      turnstileToken,
      redirect: false,
    });
    setBusy(false);

    if (res?.error) {
      // next-auth gói thông điệp của authorize() vào chuỗi lỗi; tìm mã trong đó
      // thay vì so khớp nguyên văn, vì phần bao quanh khác nhau giữa các bản.
      if (res.error.includes('totp_required')) {
        setNeedTotp(true);
        setError('');
        return;
      }
      if (res.error.includes('turnstile_required')) {
        setNeedTurnstile(true);
        setError(ERROR_TEXT.turnstile_required as string);
        return;
      }
      if (res.error.includes('totp_invalid')) {
        setNeedTotp(true);
        setError(ERROR_TEXT.totp_invalid as string);
        return;
      }
      setError(ERROR_TEXT.CredentialsSignin as string);
      return;
    }
    go(next);
  };

  const openOAuth = (p: OAuthProvider) => {
    setError('');
    setStep({ kind: 'redirect', provider: p });
    Promise.resolve(startOAuth(p.id, next)).catch(() => {
      setStep(null);
      setError(`Không mở được trang đăng nhập của ${p.name}. Hãy thử lại.`);
    });
  };

  const back = (label: string) => (
    <Button variant="secondary" className="w-full" onClick={() => setStep(null)}>
      {label}
    </Button>
  );

  if (step?.kind === 'consent') {
    const { method, run, oauth: provider } = step;
    return (
      <AuthShell key="consent" compact title={method.title} description={method.hint}>
        <div
          ref={stepRef}
          tabIndex={-1}
          role="group"
          aria-labelledby="tsu-auth-title"
          className="outline-none"
          data-step="consent"
        >
          <div className="flex items-start gap-3 rounded-lg border border-line bg-subtle p-4 text-sm text-fg-secondary">
            <span className="mt-0.5 shrink-0 text-fg">{method.icon}</span>
            <p>
              TsuMIND chỉ dùng tài khoản của bạn để đăng nhập các sản phẩm của hệ sinh thái, không
              bán dữ liệu, không quảng cáo.
            </p>
          </div>
          <p className="mt-4 text-sm text-fg-muted">
            Bấm “Đồng ý và tiếp tục” nghĩa là bạn đã đọc và chấp nhận <TermsLinks />.
          </p>
          <div className="mt-5 grid gap-2">
            <Button
              className="w-full"
              onClick={() => {
                setAgreed(true);
                rememberConsent();
                setStep(null);
                if (provider) openOAuth(provider);
                else run?.();
              }}
            >
              Đồng ý và tiếp tục
            </Button>
            {back('Huỷ')}
          </div>
        </div>
      </AuthShell>
    );
  }

  if (step?.kind === 'redirect')
    return (
      <AuthShell key="redirect" compact title={`Đang chuyển tới ${step.provider.name}`}>
        <div
          ref={stepRef}
          tabIndex={-1}
          role="group"
          aria-labelledby="tsu-auth-title"
          className="outline-none"
          data-step="redirect"
        >
          <p role="status" className="flex items-center gap-3 text-sm text-fg-secondary">
            <span className="shrink-0 text-fg">{ICONS[step.provider.id]}</span>
            Hoàn tất đăng nhập ở trang của {step.provider.name}, bạn sẽ được đưa về TsuMIND.
          </p>
          <div className="mt-5">{back('Chọn cách khác')}</div>
        </div>
      </AuthShell>
    );

  if (step?.kind === 'qr')
    return (
      <AuthShell key="qr" compact title={QR.title} description={QR.hint}>
        <div
          ref={stepRef}
          tabIndex={-1}
          role="group"
          aria-labelledby="tsu-auth-title"
          className="outline-none"
          data-step="qr"
        >
          <QrLogin callbackUrl={next} />
          <div className="mt-5">{back('Chọn cách khác')}</div>
        </div>
      </AuthShell>
    );

  return (
    <AuthShell
      key="form"
      title="Đăng nhập"
      description="Dùng tài khoản Google hoặc GitHub sẵn có. Lần đầu đăng nhập, tài khoản TsuMIND được tạo tự động."
    >
      {shown && <Notice kind="error">{shown}</Notice>}

      {oauth.length > 0 && (
        <>
          <div className="flex flex-col gap-2">
            {oauth.map((p) => (
              <Button
                key={p.id}
                variant="secondary"
                className="w-full"
                onClick={() => guard(labelFor(p), () => openOAuth(p))}
              >
                {ICONS[p.id]}
                Tiếp tục với {p.name}
              </Button>
            ))}
          </div>
          <div className="my-5 flex items-center gap-3 text-xs text-fg-muted">
            <span className="h-px flex-1 bg-line" />
            hoặc
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}

      <div className="flex flex-col gap-2">
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => guard(PASSKEY, () => void onPasskey())}
          disabled={busy}
        >
          {/* Icon passkey nằm TRONG hệ thống (`@tsumind/ui`); logo GitHub/Google ở trên CỐ Ý inline vì là nhãn hiệu
              bên thứ ba và logo Google nhiều màu. */}
          <Icon name="passkey" size={16} />
          Tiếp tục với khoá truy cập (passkey)
        </Button>
        {offerOldPasskey &&
          LEGACY_RP_IDS.map((rpId) => (
            <Button
              key={rpId}
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => guard(PASSKEY, () => void onPasskey(rpId))}
              disabled={busy}
            >
              Thử khoá truy cập đã tạo trước đây
            </Button>
          ))}
        <Button
          variant="ghost"
          className="w-full"
          onClick={() => guard(QR, () => setStep({ kind: 'qr' }))}
        >
          Đăng nhập bằng mã QR
        </Button>
      </div>
      <label className="mt-4 flex items-start gap-2 text-sm text-fg-muted">
        <input
          type="checkbox"
          name="consent"
          className="mt-0.5 h-4 w-4 shrink-0 accent-(--primary)"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        <span>
          Tôi đã đọc và chấp nhận <TermsLinks />.
        </span>
      </label>

      {/* Mật khẩu CHỈ còn cho tài khoản chủ sở hữu (auth-service `loginGate.ts` quyết ở máy chủ); ô này gập lại để
          người dùng thường không gõ vào chỗ không dành cho họ. */}
      <div className="mt-5 border-t border-line pt-4 text-center">
        <button
          type="button"
          className="text-sm text-fg-muted underline-offset-4 hover:text-link hover:underline"
          aria-expanded={showPassword}
          aria-controls="tsu-quan-tri"
          onClick={() => setShowPassword((v) => !v)}
        >
          Đăng nhập dành cho quản trị viên
        </button>
      </div>
      {showPassword && (
        <div id="tsu-quan-tri" className="mt-4">
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <Input
              id="identifier"
              name="identifier"
              label="Tên đăng nhập hoặc email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username"
              required
            />
            <div>
              <Input
                id="password"
                name="password"
                type="password"
                label="Mật khẩu"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <div className="mt-1.5 text-right">
                <a className="text-sm text-fg-muted hover:text-link" href="/forgot-password">
                  Quên mật khẩu?
                </a>
              </div>
            </div>
            {needTotp && (
              <Input
                id="totp"
                name="totp"
                label="Mã xác thực hai bước"
                value={totp}
                onChange={(e) => setTotp(e.target.value)}
                // one-time-code để trình duyệt và iOS tự điền mã từ tin nhắn/ứng dụng.
                autoComplete="one-time-code"
                inputMode="numeric"
                placeholder="6 chữ số, hoặc một mã dự phòng"
                inputRef={totpRef}
                required
              />
            )}
            {needTurnstile && <Turnstile onToken={setTurnstileToken} />}
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? 'Đang kiểm tra…' : needTotp ? 'Xác nhận' : 'Đăng nhập'}
            </Button>
          </form>
        </div>
      )}
    </AuthShell>
  );
}

/**
 * Danh sách provider lấy phía SERVER.
 *
 * Đọc ở client cũng làm được, nhưng khi đó nút OAuth xuất hiện trễ
 * một nhịp sau khi form đã hiện - người dùng bấm "Đăng nhập" trước khi thấy nút
 * "Tiếp tục với GitHub" mà họ vẫn dùng.
 */
export const getServerSideProps: GetServerSideProps<LoginProps> = async () => {
  // CP4: đọc thẳng mảng provider của NextAuth ở chính Worker này (không tự gọi HTTP vào mình), cộng provider đi qua
  // cầu OAuth ở tsumind.com (lib/oauthBridge.ts) tới khi callback của Google/GitHub trỏ về cổng.
  const own = authOptions.providers.map((p) => ({ id: p.id, name: p.name, type: p.type }));
  const bridged = OAUTH_VIA_MAIN.filter((id) => !own.some((p) => p.id === id)).map((id) => ({
    id,
    name: BRIDGE_NAMES[id] ?? id,
    type: 'oauth',
  }));
  const providers = [...own, ...bridged];
  // Thứ tự BẮT BUỘC của AUTH_AND_ACCOUNT mục 3: Google, (Apple), GitHub - không theo thứ tự khai provider.
  const ORDER = ['google', 'apple', 'github'];
  const rank = (id: string) => (ORDER.includes(id) ? ORDER.indexOf(id) : ORDER.length);
  const oauth = providers
    .filter((p) => p.type === 'oauth')
    .map((p) => ({ id: p.id, name: p.name }))
    .sort((a, b) => rank(a.id) - rank(b.id));
  return { props: { oauth } };
};
