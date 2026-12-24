import React, { useCallback, useEffect, useRef, useState } from 'react';
import Seo from '../components/Seo';
import ReleaseManager from '../components/ReleaseManager';
import { MfaRequiredNotice } from '../../frontend-main/components/MfaRequiredNotice';
import { useSession, signIn } from '../lib/session';
import { Card, Button, Input, Badge, Icon } from '@tsumind/ui';
import { Layout } from '../components/Layout';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DataTable, type Column } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { Panel } from '../components/ui/Panel';
import { StatusBadge } from '../components/ui/StatusBadge';
import {
  KIND_LABEL,
  STATUS_LABEL,
  COPYRIGHT,
  KINDS,
  STATUSES,
  COPYRIGHT_STATUSES,
  copyrightMeta,
} from '../../frontend-main/lib/projectLabels';
import type { Project } from '../../frontend-main/lib/types';
import type { PageMeta } from '@tsumind/types';

import { useUrlPaging, useUrlPagingSync } from '../../frontend-main/lib/useUrlPaging';
import { isMfaRequired } from '../../frontend-main/lib/mfa';
import { useLoader } from '../../frontend-main/lib/useLoader';

export { getServerSideProps } from '../lib/ssr';

/** Thông báo hiện cho người quản trị, kèm tông màu. */
type AdminMessage = { tone: string; text: string };

/**
 * Trạng thái của biểu mẫu. Mọi ô nhập là CHUỖI kể cả khi cột trong DB là số
 * hoặc ngày - đó là cách <input> hoạt động, và giả vờ ngược lại chỉ đẩy việc ép
 * kiểu sang chỗ khác. `sortOrder` được parse một lần lúc gửi đi.
 */
type ProjectForm = {
  slug: string;
  name: string;
  summary: string;
  descriptionMd: string;
  kind: string;
  status: string;
  version: string;
  releasedAt: string;
  repoUrl: string;
  homepageUrl: string;
  downloadUrl: string;
  license: string;
  copyrightStatus: string;
  copyrightNo: string;
  copyrightAt: string;
  copyrightOwner: string;
  featured: boolean;
  published: boolean;
  sortOrder: number | string;
};

const EMPTY: ProjectForm = {
  slug: '',
  name: '',
  summary: '',
  descriptionMd: '',
  kind: 'TOOL',
  status: 'WIP',
  version: '',
  releasedAt: '',
  repoUrl: '',
  homepageUrl: '',
  downloadUrl: '',
  license: '',
  copyrightStatus: 'NONE',
  copyrightNo: '',
  copyrightAt: '',
  copyrightOwner: '',
  featured: false,
  // AD-03 (F-P1-08): dự án mới mặc định chưa công bố.
  published: false,
  sortOrder: 0,
};

const dateInput = (d: string | Date | null | undefined): string =>
  d ? new Date(d).toISOString().slice(0, 10) : '';

type SelectProps = {
  id: string;
  label: React.ReactNode;
  value: string;
  onChange: React.ChangeEventHandler<HTMLSelectElement>;
  options: string[];
  /** Nhãn hiển thị: hoặc chuỗi trực tiếp, hoặc object có `.label`. */
  labels?: Record<string, string | { label: string }>;
};

function Select({ id, label, value, onChange, options, labels }: SelectProps) {
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="text-sm font-medium text-fg-secondary mb-1">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={onChange}
        className="rounded-md border border-line bg-canvas px-3 py-2.5 text-sm text-fg outline-hidden focus:border-primary"
      >
        {options.map((o) => {
          const raw = labels?.[o];
          const text = typeof raw === 'string' ? raw : (raw?.label ?? o);
          return (
            <option key={o} value={o}>
              {text}
            </option>
          );
        })}
      </select>
    </div>
  );
}

export default function AdminProjects() {
  const { data: session, status } = useSession();
  const [projects, setProjects] = useState<Project[]>([]);
  const [form, setForm] = useState<ProjectForm>(EMPTY);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [msg, setMsg] = useState<AdminMessage | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  // Lỗi tải danh sách - bảng phải nói "không tải được", không được trông như rỗng.
  const [error, setError] = useState<{ code?: number } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  // Dự án đang mở khối bản phát hành. Chỉ MỘT, và chỉ gọi API khi mở (database tính tiền theo giờ thức).
  const [releasesOf, setReleasesOf] = useState<Project | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Project | null>(null);
  /// Backend trả 403 MFA_REQUIRED: thay cả trang bằng hướng dẫn bật 2FA và
  /// DỪNG gọi API - mọi lời gọi tiếp theo cũng sẽ bị chặn y hệt.
  const [mfaRequired, setMfaRequired] = useState(false);
  const paging = useUrlPaging('admin-projects');
  const { page, setPage, pageSize, setPageSize, meta } = paging;
  useUrlPagingSync([paging]);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!paging.ready || mfaRequired) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/content/admin/projects?page=${page}&page_size=${pageSize}`, {
          signal,
        });
        if (!res.ok) {
          if (isMfaRequired(res.status, await res.json().catch(() => null))) {
            setMfaRequired(true);
            return;
          }
          setError({ code: res.status });
          return;
        }
        const body = (await res.json()) as { data?: Project[]; meta?: PageMeta };
        if (signal?.aborted) return;
        setProjects(Array.isArray(body?.data) ? body.data : []);
        if (body?.meta) paging.setMeta(body.meta);
        setLoaded(true);
      } catch {
        if (signal?.aborted) return;
        setError({});
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    // `paging` cố ý không nằm trong deps: nó là object mới mỗi lần dựng.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page, pageSize, paging.ready, mfaRequired]
  );

  useLoader(load, !!session);

  const set =
    (k: keyof ProjectForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const target = e.target as HTMLInputElement;
      const v = target.type === 'checkbox' ? target.checked : target.value;
      setForm((f) => ({ ...f, [k]: v }));
    };

  const startEdit = (p: Project) => {
    setEditingSlug(p.slug);
    // `...p` mang theo cả những trường KHÔNG thuộc biểu mẫu (id, createdAt…).
    // Trước đây chúng lặng lẽ nằm trong state rồi được gửi ngược lên API lúc
    // lưu. Ép về ProjectForm ở đây khiến phần thừa bị bỏ đi ngay tại nguồn.
    const merged: ProjectForm = {
      ...EMPTY,
      ...(p as Partial<ProjectForm>),
      version: p.version || '',
      releasedAt: dateInput(p.releasedAt),
      copyrightAt: dateInput(p.copyrightAt),
      repoUrl: p.repoUrl || '',
      homepageUrl: p.homepageUrl || '',
      downloadUrl: p.downloadUrl || '',
      license: p.license || '',
      copyrightNo: p.copyrightNo || '',
      copyrightOwner: p.copyrightOwner || '',
      descriptionMd: p.descriptionMd || '',
    };
    setForm(merged);
    setMsg(null);
    setFormOpen(true);
  };

  const startCreate = () => {
    setEditingSlug(null);
    setForm(EMPTY);
    setMsg(null);
    setFormOpen(true);
  };

  const reset = () => {
    setEditingSlug(null);
    setForm(EMPTY);
    setMsg(null);
    setFormOpen(false);
  };

  // Khối vừa mở nằm xa nút đã bấm: đưa con trỏ tới đó để bàn phím và mắt cùng theo.
  const formRef = useRef<HTMLDivElement>(null);
  const releasesRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!formOpen) return;
    formRef.current?.focus({ preventScroll: true });
    formRef.current?.scrollIntoView({ block: 'start' });
  }, [formOpen, editingSlug]);
  const releasesSlug = releasesOf?.slug;
  useEffect(() => {
    if (!releasesSlug) return;
    releasesRef.current?.focus({ preventScroll: true });
    releasesRef.current?.scrollIntoView({ block: 'start' });
  }, [releasesSlug]);

  // Tham chiếu ổn định: `ReleaseManager` nạp lại khi `onMessage` đổi định danh.
  const onReleaseMessage = useCallback((tone: string, text: string) => setMsg({ tone, text }), []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const url = editingSlug
      ? `/api/content/admin/projects/${editingSlug}`
      : '/api/content/admin/projects';
    const res = await fetch(url, {
      method: editingSlug ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      if (isMfaRequired(res.status, data)) return setMfaRequired(true);
      setMsg({ tone: 'error', text: data.error || 'Lưu không thành công.' });
      return;
    }
    reset();
    setMsg({ tone: 'success', text: editingSlug ? 'Đã cập nhật.' : 'Đã tạo dự án.' });
    load();
  };

  const remove = async (slug: string) => {
    setPendingDelete(null);
    const res = await fetch(`/api/content/admin/projects/${slug}`, { method: 'DELETE' });
    if (!res.ok) {
      if (isMfaRequired(res.status, await res.json().catch(() => null))) {
        setMfaRequired(true);
        return;
      }
      setMsg({ tone: 'error', text: 'Xoá không thành công.' });
      return;
    }
    if (editingSlug === slug) reset();
    if (releasesOf?.slug === slug) setReleasesOf(null);
    setMsg({ tone: 'success', text: `Đã xoá dự án ${slug}.` });
    load();
  };

  // `noindex` phải có ở CẢ hai nhánh chưa-đăng-nhập. Trình thu thập của công cụ
  // tìm kiếm KHÔNG BAO GIỜ có phiên, nên trạng thái duy nhất nó nhìn thấy chính
  // là hai nhánh này - đặt thẻ ở nhánh đã đăng nhập là đặt đúng chỗ không ai đọc.
  if (status === 'loading')
    return (
      <Layout>
        <Seo title="Quản lý dự án" path="/projects" noindex />
        <Card className="p-8 text-center text-fg-muted">Đang tải…</Card>
      </Layout>
    );

  if (!session)
    return (
      <Layout>
        <Seo title="Quản lý dự án" path="/projects" noindex />
        <div className="max-w-md mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-fg mb-2">Quản lý dự án</h1>
          <p className="text-fg-muted mb-4">Cần đăng nhập bằng tài khoản quản trị.</p>
          <Button onClick={() => signIn()}>Đăng nhập</Button>
        </div>
      </Layout>
    );

  if (mfaRequired)
    return (
      <Layout bare>
        <Seo title="Quản lý dự án" path="/projects" noindex />
        <div className="px-4 py-16">
          <MfaRequiredNotice />
        </div>
      </Layout>
    );

  const columns: Column<Project>[] = [
    {
      key: 'name',
      header: 'Dự án',
      className: 'sm:min-w-56',
      cell: (p) => (
        <div className="py-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-fg">{p.name}</span>
            {p.featured && <Badge tone="brand">Nổi bật</Badge>}
          </div>
          <div className="break-all font-mono text-xs text-fg-muted">{p.slug}</div>
          {/* Màn hẹp ẩn cột "Công bố": nói trạng thái ở đây để cột thao tác còn nằm trong khung. */}
          {!p.published && (
            <div className="mt-1 sm:hidden">
              <StatusBadge tone="warning">Chưa công bố</StatusBadge>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'kind',
      header: 'Loại',
      hideBelow: 'md',
      className: 'whitespace-nowrap',
      cell: (p) => KIND_LABEL[p.kind] || p.kind,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      hideBelow: 'sm',
      className: 'whitespace-nowrap',
      cell: (p) => <Badge tone="outline">{STATUS_LABEL[p.status] || p.status}</Badge>,
    },
    {
      key: 'copyright',
      header: 'Bản quyền',
      hideBelow: 'lg',
      cell: (p) => {
        const cr = copyrightMeta(p.copyrightStatus);
        return (
          <div className="flex flex-col items-start gap-1">
            <Badge tone={cr.tone}>{cr.label}</Badge>
            {p.copyrightNo && (
              <span className="font-mono text-xs text-fg-muted">{p.copyrightNo}</span>
            )}
          </div>
        );
      },
    },
    {
      key: 'published',
      header: 'Công bố',
      hideBelow: 'sm',
      className: 'whitespace-nowrap',
      cell: (p) =>
        p.published ? (
          <StatusBadge tone="success">Công khai</StatusBadge>
        ) : (
          <StatusBadge tone="warning">Chưa công bố</StatusBadge>
        ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      align: 'right',
      className: 'whitespace-nowrap',
      cell: (p) => (
        <div className="inline-flex gap-1">
          <Button
            size="sm"
            variant="secondary"
            aria-pressed={releasesOf?.slug === p.slug}
            aria-label={`Bản phát hành của ${p.name}`}
            onClick={() => setReleasesOf((cur) => (cur?.slug === p.slug ? null : p))}
          >
            <Icon name="download" size={14} />
            <span className="hidden sm:inline">Bản phát hành</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Sửa ${p.name}`}
            onClick={() => startEdit(p)}
          >
            <Icon name="edit" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Xoá ${p.name}`}
            onClick={() => setPendingDelete(p)}
          >
            <Icon name="trash" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Layout>
      <Seo title="Quản lý dự án" path="/projects" noindex />
      <PageHeader
        eyebrow="Phát hành"
        title="Dự án & bản quyền"
        description="Thông tin dự án, tình trạng bản quyền và các bản phát hành đã ký."
        actions={
          <Button onClick={startCreate}>
            <Icon name="plus" size={14} />
            Thêm dự án
          </Button>
        }
      />

      {msg && (
        <Card
          role="status"
          className={`mb-4 p-4 text-sm ${
            msg.tone === 'success' ? 'text-success-ink' : 'text-danger-ink'
          }`}
        >
          {msg.text}
        </Card>
      )}

      {formOpen && (
        <div ref={formRef} tabIndex={-1} className="mb-6 outline-hidden">
          <Panel title={editingSlug ? `Sửa: ${editingSlug}` : 'Thêm dự án mới'}>
            <form onSubmit={submit} className="grid md:grid-cols-2 gap-4">
              <Input id="slug" label="Slug" value={form.slug} onChange={set('slug')} required />
              <Input id="name" label="Tên" value={form.name} onChange={set('name')} required />
              <Input
                id="summary"
                label="Tóm tắt"
                value={form.summary}
                onChange={set('summary')}
                required
                className="md:col-span-2"
              />

              <div className="flex flex-col md:col-span-2">
                <label
                  htmlFor="descriptionMd"
                  className="text-sm font-medium text-fg-secondary mb-1"
                >
                  Mô tả (Markdown)
                </label>
                <textarea
                  id="descriptionMd"
                  rows={6}
                  value={form.descriptionMd}
                  onChange={set('descriptionMd')}
                  className="rounded-md border border-line bg-canvas px-3 py-2.5 text-sm text-fg font-mono outline-hidden focus:border-primary"
                />
              </div>

              <Select
                id="kind"
                label="Loại"
                value={form.kind}
                onChange={set('kind')}
                options={KINDS}
                labels={KIND_LABEL}
              />
              <Select
                id="status"
                label="Trạng thái"
                value={form.status}
                onChange={set('status')}
                options={STATUSES}
                labels={STATUS_LABEL}
              />

              <Input
                id="version"
                label="Phiên bản"
                value={form.version}
                onChange={set('version')}
                placeholder="1.0.0"
              />
              <Input
                id="releasedAt"
                label="Ngày phát hành"
                type="date"
                value={form.releasedAt}
                onChange={set('releasedAt')}
              />
              <Input
                id="license"
                label="Giấy phép (SPDX)"
                value={form.license}
                onChange={set('license')}
                placeholder="MIT"
              />
              <Input id="repoUrl" label="Mã nguồn" value={form.repoUrl} onChange={set('repoUrl')} />
              <Input
                id="homepageUrl"
                label="Trang giới thiệu"
                value={form.homepageUrl}
                onChange={set('homepageUrl')}
              />
              <Input
                id="downloadUrl"
                label="Tải về"
                value={form.downloadUrl}
                onChange={set('downloadUrl')}
              />

              <Select
                id="copyrightStatus"
                label="Bản quyền"
                value={form.copyrightStatus}
                onChange={set('copyrightStatus')}
                options={COPYRIGHT_STATUSES}
                labels={COPYRIGHT}
              />
              <Input
                id="copyrightNo"
                label="Số giấy chứng nhận"
                value={form.copyrightNo}
                onChange={set('copyrightNo')}
                required={form.copyrightStatus === 'REGISTERED'}
              />
              <Input
                id="copyrightAt"
                label="Ngày cấp bản quyền"
                type="date"
                value={form.copyrightAt}
                onChange={set('copyrightAt')}
              />
              <Input
                id="copyrightOwner"
                label="Chủ sở hữu"
                value={form.copyrightOwner}
                onChange={set('copyrightOwner')}
              />
              <Input
                id="sortOrder"
                label="Thứ tự"
                type="number"
                value={form.sortOrder}
                onChange={set('sortOrder')}
              />

              <div className="flex items-center gap-6 md:col-span-2">
                <label className="flex items-center gap-2 text-sm text-fg-secondary">
                  <input type="checkbox" checked={form.featured} onChange={set('featured')} />
                  Nổi bật
                </label>
                <label className="flex items-center gap-2 text-sm text-fg-secondary">
                  <input type="checkbox" checked={form.published} onChange={set('published')} />
                  Công bố
                </label>
              </div>

              <div className="flex gap-3 md:col-span-2">
                <Button type="submit" disabled={busy}>
                  {busy ? 'Đang lưu…' : editingSlug ? 'Cập nhật' : 'Tạo dự án'}
                </Button>
                <Button type="button" variant="ghost" onClick={reset}>
                  Huỷ
                </Button>
              </div>
            </form>
          </Panel>
        </div>
      )}

      <DataTable
        label="Danh sách dự án"
        noun="dự án"
        columns={columns}
        rows={projects}
        rowKey={(p) => p.id}
        loading={loading}
        hasLoaded={loaded}
        error={error}
        onRetry={() => load()}
        empty={{ explain: 'Chưa có dự án nào. Thêm một dự án để nó xuất hiện trên tsumind.com.' }}
        footer={{
          meta,
          pageSize,
          onPageSize: (size, nextPage) => {
            setPageSize(size);
            setPage(nextPage);
          },
          onPage: setPage,
        }}
      />

      {releasesOf && (
        <div ref={releasesRef} tabIndex={-1} className="mt-6 outline-hidden">
          <Panel
            title={`Bản phát hành · ${releasesOf.name}`}
            actions={
              <Button size="sm" variant="ghost" onClick={() => setReleasesOf(null)}>
                Đóng
              </Button>
            }
          >
            <ReleaseManager
              key={releasesOf.slug}
              slug={releasesOf.slug}
              onMessage={onReleaseMessage}
              onMfaRequired={() => setMfaRequired(true)}
            />
          </Panel>
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Xoá dự án"
        confirmLabel="Xoá dự án"
        danger
        onConfirm={() => pendingDelete && remove(pendingDelete.slug)}
        onCancel={() => setPendingDelete(null)}
      >
        Xoá dự án &quot;{pendingDelete?.name}&quot; ({pendingDelete?.slug})?
      </ConfirmDialog>
    </Layout>
  );
}
