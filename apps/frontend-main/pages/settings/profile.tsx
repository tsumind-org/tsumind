import React, { useCallback, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Layout, Avatar, Input, StickyBar } from '@tsumind/ui';
import { hasAtLeastRole } from '@tsumind/types';

import Seo from '../../components/Seo';
import { Notice } from '../../components/AuthShell';
import { useLoader } from '../../lib/useLoader';
import { post, saveError, type Msg } from '../../../id/lib/accountApi';

// Hồ sơ CÔNG KHAI (ADR-0008 repo, phương án C): tên hiển thị, giới thiệu, liên kết, công tắc "Hiện hồ sơ công khai".
// KHÔNG chứa thao tác đổi thông tin xác thực (email, mật khẩu, 2FA, passkey) - những thứ đó ở `id.tsumind.com`.
type Profile = {
  username: string;
  displayName: string | null;
  bio: string | null;
  profilePublic: boolean;
  profileWebsite: string | null;
  /// Máy chủ tự quyết (ADR-0008 mục 4): AUTHOR+ hoặc người đóng góp GitHub đã xác minh. Đường ghi vẫn kiểm lại.
  profileEligible?: boolean;
  role?: string;
};
type Form = { displayName: string; bio: string; website: string; isPublic: boolean };

const MAX_BIO = 500;

export default function ProfileSettings() {
  const { status, update } = useSession();
  const [msg, setMsg] = useState<Msg>(null);
  const [saved, setSaved] = useState<Form | null>(null);
  const [form, setForm] = useState<Form>({
    displayName: '',
    bio: '',
    website: '',
    isPublic: false,
  });
  const [username, setUsername] = useState('');
  // Cờ `profileEligible` của auth-service (ADR-0008 mục 4): AUTHOR+ hoặc người đóng góp GitHub đã xác minh mới BẬT
  // được. Hồ sơ đang bật thì vẫn cho TẮT (mọi vai trò).
  const [eligible, setEligible] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    const { ok, data } = await post('profile/get');
    if (!ok || signal?.aborted) return;
    const p = data as unknown as Profile;
    const next: Form = {
      displayName: p.displayName ?? '',
      bio: p.bio ?? '',
      website: p.profileWebsite ?? '',
      isPublic: !!p.profilePublic,
    };
    setUsername(p.username);
    setEligible(p.profileEligible ?? hasAtLeastRole(p.role, 'AUTHOR'));
    setSaved(next);
    setForm(next);
  }, []);
  useLoader(load, status === 'authenticated');

  const dirty = !!saved && JSON.stringify(form) !== JSON.stringify(saved);
  const set = (k: keyof Form, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true);
    const {
      ok,
      status: httpStatus,
      data,
    } = await post('profile/update', {
      displayName: form.displayName,
      bio: form.bio,
      profileWebsite: form.website,
      profilePublic: form.isPublic,
    });
    setSaving(false);
    if (!ok) {
      const code = String(data.error ?? '');
      setMsg({
        kind: 'error',
        text:
          code === 'profile_not_eligible'
            ? 'Hiện chỉ tài khoản tác giả mới bật được hồ sơ công khai.'
            : code === 'invalid_website'
              ? 'Liên kết phải bắt đầu bằng https://'
              : saveError(httpStatus),
      });
      return;
    }
    setSaved(form);
    setMsg({ kind: 'ok', text: 'Đã lưu hồ sơ.' });
    // Làm mới phiên để menu tài khoản ở header hiện tên hiển thị mới ngay: callback `jwt` đọc lại TỪ DB
    // (session-state), không lấy tham số client truyền vào. Lỗi mạng ở đây chỉ làm tên cũ ở lại tới lần sau.
    void update().catch(() => undefined);
  };

  if (status === 'unauthenticated')
    return (
      <Layout active="/settings">
        <Seo title="Hồ sơ" path="/settings/profile" noindex />
        <p className="py-10 text-sm text-fg-secondary">
          Bạn cần{' '}
          <a className="text-link underline" href="/login?callbackUrl=/settings/profile">
            đăng nhập
          </a>{' '}
          để chỉnh hồ sơ.
        </p>
      </Layout>
    );

  const shown = form.displayName.trim() || username;
  return (
    <Layout active="/settings">
      <Seo title="Hồ sơ" path="/settings/profile" noindex />
      <div className="mx-auto max-w-2xl py-6">
        <h1 className="text-2xl font-semibold text-fg">Hồ sơ</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Email, mật khẩu, passkey và xác thực hai bước nằm ở{' '}
          <a className="text-link underline" href="/settings/security">
            Tài khoản TsuMIND (id.tsumind.com)
          </a>
          .
        </p>
        {msg && (
          <div className="mt-4">
            <Notice kind={msg.kind}>{msg.text}</Notice>
          </div>
        )}
        <div className="mt-6 space-y-6">
          <section className="space-y-4 rounded-lg border border-line bg-surface p-5">
            <Input
              label="Tên hiển thị"
              value={form.displayName}
              onChange={(e) => set('displayName', e.target.value)}
              placeholder={username}
              maxLength={60}
              disabled={!saved}
            />
            <div className="flex flex-col">
              <label htmlFor="bio" className="mb-1 text-sm font-medium text-fg-secondary">
                Giới thiệu
              </label>
              <textarea
                id="bio"
                value={form.bio}
                onChange={(e) => set('bio', e.target.value)}
                rows={4}
                maxLength={MAX_BIO}
                disabled={!saved}
                aria-describedby="bio-count"
                className="rounded-md border border-line-control bg-surface px-3 py-2.5 text-sm text-fg outline-hidden transition-colors placeholder:text-fg-muted focus:border-primary"
              />
              <p id="bio-count" className="mt-1 text-sm text-fg-muted">
                {form.bio.length}/{MAX_BIO} ký tự
              </p>
            </div>
            <Input
              label="Trang web (https)"
              value={form.website}
              onChange={(e) => set('website', e.target.value)}
              placeholder="https://"
              maxLength={200}
              disabled={!saved}
            />
          </section>

          <section className="rounded-lg border border-line bg-surface p-5">
            <div className="flex items-start gap-3 text-sm text-fg">
              <input
                id="ho-so-cong-khai"
                type="checkbox"
                className="mt-1"
                checked={form.isPublic}
                onChange={(e) => set('isPublic', e.target.checked)}
                disabled={!saved || (!eligible && !form.isPublic)}
                aria-describedby={!eligible ? 'ho-so-dieu-kien' : undefined}
              />
              <label htmlFor="ho-so-cong-khai">
                <span className="font-semibold">Hiện hồ sơ công khai</span>
                <span className="block text-fg-muted">
                  Mặc định tắt. Khi bật, tên hiển thị, giới thiệu, liên kết và GitHub đã xác minh
                  hiện ở /people/{username || '…'} và trang Đội ngũ. Tắt thì hồ sơ trả 404 sau tối
                  đa khoảng 1 giờ (bản lưu đệm của trang).
                </span>
                {saved && !eligible && (
                  <span id="ho-so-dieu-kien" className="mt-1 block text-fg-secondary">
                    Chỉ tài khoản tác giả, hoặc người đã đóng góp mã vào repo công khai của hệ sinh
                    thái (liên kết GitHub ở trang Bảo mật), mới bật được hồ sơ công khai.
                  </span>
                )}
              </label>
            </div>
          </section>

          <section
            aria-label="Xem trước thẻ hồ sơ"
            className="rounded-lg border border-line bg-surface p-5"
          >
            <p className="mb-3 text-sm font-medium text-fg-secondary">
              Xem trước {form.isPublic ? '(công khai)' : '(đang ẩn)'}
            </p>
            <div className="flex items-start gap-3 rounded-md border border-line bg-canvas p-4">
              <Avatar name={username} size={48} />
              <div className="min-w-0">
                <p className="truncate font-semibold text-fg">{shown || '…'}</p>
                {username && <p className="text-xs text-fg-muted">@{username}</p>}
                <p className="mt-2 whitespace-pre-line break-words text-sm text-fg-secondary">
                  {form.bio.trim() || 'Chưa có giới thiệu.'}
                </p>
              </div>
            </div>
          </section>
        </div>
        <StickyBar
          dirty={dirty}
          saving={saving}
          onSave={save}
          onReset={() => saved && setForm(saved)}
        />
      </div>
    </Layout>
  );
}
