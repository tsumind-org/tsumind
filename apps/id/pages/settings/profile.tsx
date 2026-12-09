import React, { useCallback, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Avatar, Input, StickyBar } from '@tsumind/ui';

import { Notice } from '../../../frontend-main/components/AuthShell';
import { ProRenewalBannerAuto } from '../../../frontend-main/components/ProRenewalBanner';
import { useLoader } from '../../../frontend-main/lib/useLoader';
import SettingsLayout, { Section } from '../../components/SettingsLayout';
import { post, saveError, type Msg } from '../../lib/accountApi';

/**
 * Hồ sơ CÔNG KHAI (TDD v2 mục 10.2, ST-03/ST-04): tên hiển thị + giới thiệu, hiện dưới mỗi bài viết. Email, mật khẩu,
 * tên đăng nhập, vai trò đã tách sang `/settings/account` và `/settings/security`.
 *
 * MỘT nút lưu cho cả trang (`StickyBar`, chỉ hiện khi form bẩn) thay "mỗi thẻ một nút" (F-10).
 */
type Profile = { username: string; displayName: string | null; bio: string | null };

const MAX_BIO = 500;

export default function ProfilePage() {
  const { status } = useSession();
  const [msg, setMsg] = useState<Msg>(null);
  const [saved, setSaved] = useState<{ displayName: string; bio: string } | null>(null);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    const { ok, data } = await post('profile/get');
    if (!ok || signal?.aborted) return;
    const p = data as unknown as Profile;
    const next = { displayName: p.displayName ?? '', bio: p.bio ?? '' };
    setUsername(p.username);
    setSaved(next);
    setDisplayName(next.displayName);
    setBio(next.bio);
  }, []);

  useLoader(load, status === 'authenticated');

  const dirty = !!saved && (displayName !== saved.displayName || bio !== saved.bio);

  const save = async () => {
    setSaving(true);
    const { ok, status: httpStatus } = await post('profile/update', { displayName, bio });
    setSaving(false);
    if (!ok) {
      setMsg({ kind: 'error', text: saveError(httpStatus) });
      return;
    }
    setSaved({ displayName, bio });
    setMsg({ kind: 'ok', text: 'Đã lưu hồ sơ.' });
  };

  const reset = () => {
    if (!saved) return;
    setDisplayName(saved.displayName);
    setBio(saved.bio);
  };

  const shown = displayName.trim() || username;

  return (
    <SettingsLayout
      active="profile"
      title="Hồ sơ"
      description="Thông tin này hiện CÔNG KHAI dưới mỗi bài viết bạn đăng."
    >
      <ProRenewalBannerAuto enabled={status === 'authenticated'} />
      {msg && (
        <div className="mb-4">
          <Notice kind={msg.kind}>{msg.text}</Notice>
        </div>
      )}
      <div className="space-y-6">
        <Section title="Thông tin công khai">
          <div className="space-y-4">
            <Input
              label="Tên hiển thị"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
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
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={4}
                maxLength={MAX_BIO}
                disabled={!saved}
                aria-describedby="bio-count"
                className="rounded-md border border-line-control bg-surface px-3 py-2.5 text-sm text-fg outline-hidden transition-colors placeholder:text-fg-muted focus:border-primary"
              />
              <p id="bio-count" className="mt-1 text-sm text-fg-muted">
                {bio.length}/{MAX_BIO} ký tự
              </p>
            </div>
          </div>
        </Section>

        <Section title="Xem trước thẻ tác giả" hint="Cách người đọc thấy bạn dưới bài viết.">
          <div className="flex items-start gap-3 rounded-md border border-line bg-base p-4">
            <Avatar name={username} size={48} />
            <div className="min-w-0">
              <p className="truncate font-semibold text-fg">{shown || '…'}</p>
              {username && <p className="text-xs text-fg-muted">@{username}</p>}
              <p className="mt-2 whitespace-pre-line break-words text-sm text-fg-secondary">
                {bio.trim() || 'Chưa có giới thiệu.'}
              </p>
            </div>
          </div>
        </Section>
      </div>
      <StickyBar dirty={dirty} saving={saving} onSave={save} onReset={reset} />
    </SettingsLayout>
  );
}
