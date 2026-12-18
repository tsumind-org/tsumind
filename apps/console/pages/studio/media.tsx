import React, { useCallback, useState } from 'react';
import { Button } from '@tsumind/ui';
import { useSession } from '../../lib/session';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { useLoader } from '../../../frontend-main/lib/useLoader';
import { ACCEPT, uploadImage } from '../../lib/imageUpload';

export { getServerSideProps } from '../../lib/ssr';

type Item = { key: string; fileName: string; size: number; publicUrl: string };

/**
 * `/studio/media` - thư viện ảnh (ED-16). Lưới ảnh từ `GET /api/storage/files` (MEMBER thấy ảnh của mình,
 * MODERATOR trở lên thấy tất cả), nút chép Markdown để dán vào bài. Alt sống trong Markdown, không có bảng `media`.
 */
export default function StudioMedia() {
  const { data: session } = useSession();
  const [items, setItems] = useState<Item[]>([]);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const load = useCallback(async (signal?: AbortSignal) => {
    const r = await fetch('/api/storage/files?page_size=60', { signal });
    if (signal?.aborted) return;
    if (r.status === 403) return setDenied(true);
    const body = (await r.json().catch(() => ({}))) as { data?: Item[] };
    if (signal?.aborted) return;
    setItems(body.data ?? []);
  }, []);
  useLoader(load, !!session);

  const onPick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setNote('');
    try {
      await uploadImage(file);
      await load();
      setNote('Đã tải ảnh lên.');
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Không tải được ảnh');
    } finally {
      setBusy(false);
    }
  };

  const copy = async (it: Item) => {
    const md = `![Mô tả ảnh](${it.publicUrl})`;
    try {
      await navigator.clipboard.writeText(md);
      setNote('Đã chép Markdown - nhớ sửa phần mô tả ảnh.');
    } catch {
      setNote(md);
    }
  };

  return (
    <WorkspaceLayout section="media" title="Ảnh" path="/studio/media" denied={denied}>
      {session && (
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="media-file" className="text-sm font-medium">
              Tải ảnh lên (tối đa 5 MB)
            </label>
            <input
              id="media-file"
              type="file"
              accept={ACCEPT}
              disabled={busy}
              onChange={(e) => {
                void onPick(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
          {note && (
            <p role="status" className="text-sm text-fg-muted">
              {note}
            </p>
          )}
          {items.length === 0 ? (
            <p className="text-fg-muted">Chưa có ảnh nào.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((it) => (
                <li key={it.key} className="flex flex-col gap-2 rounded-lg border border-line p-2">
                  <img
                    src={it.publicUrl}
                    alt=""
                    loading="lazy"
                    className="aspect-video w-full rounded object-cover"
                  />
                  <Button variant="ghost" onClick={() => void copy(it)}>
                    Chép Markdown
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </WorkspaceLayout>
  );
}
