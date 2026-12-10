import React from 'react';
import { Button, Icon, RecordFooter, type RecordFooterProps } from '@tsumind/ui';

import {
  ariaSort,
  nextSort,
  skeletonRows,
  tableView,
  type SortDir,
  type SortState,
} from '../../lib/table';

/**
 * Bảng dữ liệu console (CON1-c) theo DATA_TABLE.md: thanh công cụ ở trên, bộ chọn số bản ghi ở góc dưới TRÁI
 * (`RecordFooter`), năm trạng thái của mục 9 khác nhau cả về chữ lẫn hình - đặc biệt LỖI không bao giờ trông như
 * RỖNG. Phân trang và sắp xếp do máy chủ làm: bảng chỉ báo ý định qua `onSort`/`footer`, không tự cắt/sắp ở máy
 * khách (mục 4: tải sẵn rồi cắt thì mốc 10 không tiết kiệm được gì).
 */

export type Column<T> = {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  /** Có thì tiêu đề cột là nút sắp xếp. */
  sortable?: boolean;
  /** Chiều khi bấm lần đầu - cột thời điểm nên là `desc` (mới nhất trước). */
  firstDir?: SortDir;
  align?: 'left' | 'right' | 'center';
  /** Ẩn cột phụ ở màn hẹp để bảng không phải cuộn ngang quá xa. */
  hideBelow?: 'sm' | 'md' | 'lg';
  className?: string;
};

export type DataTableProps<T> = {
  /** Nhãn của vùng bảng (aria-label vùng cuộn + `<caption>` ẩn). Bắt buộc: một trang có thể có nhiều bảng. */
  label: string;
  columns: readonly Column<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  /** Đang gọi máy chủ (lần đầu hoặc lật trang/lọc). */
  loading?: boolean;
  /** Đã có ít nhất một phản hồi thành công - phân biệt "đang tải lần đầu" với "đang tải lại". */
  hasLoaded?: boolean;
  /** Lỗi gọi máy chủ: chữ mô tả + mã nhỏ (mục 9). `null`/thiếu = không lỗi. */
  error?: { message?: string; code?: string | number } | null;
  onRetry?: () => void;
  sort?: SortState;
  onSort?: (sort: SortState) => void;
  /** Đang có bộ lọc/từ khoá ⇒ rỗng là "không khớp bộ lọc", không phải "chưa có gì". */
  filtered?: boolean;
  onClearFilters?: () => void;
  /** Rỗng thật: một câu nói VÌ SAO vùng này trống (EmptyState.tsx) + hành động chính nếu có. */
  empty: { title?: string; explain: React.ReactNode; action?: React.ReactNode };
  toolbar?: React.ReactNode;
  /** Chân vùng bản ghi. Thiếu thì bảng không phân trang (danh sách ngắn có trần). */
  footer?: Omit<RecordFooterProps, 'loading' | 'label'>;
  /** Danh từ cho dòng tóm tắt/thông báo ("sự kiện", "tài khoản"). */
  noun?: string;
  /** Chỉ BỔ TRỢ cho chuột: ô đầu của hàng vẫn phải có liên kết/nút để bàn phím tới được. */
  onRowClick?: (row: T) => void;
};

const HIDE: Record<NonNullable<Column<unknown>['hideBelow']>, string> = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
};
const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' } as const;

function cellClass<T>(c: Column<T>) {
  return `${ALIGN[c.align ?? 'left']} ${c.hideBelow ? HIDE[c.hideBelow] : ''} ${c.className ?? ''}`;
}

function SortIcon({ state }: { state: 'ascending' | 'descending' | 'none' }) {
  if (state === 'none')
    return (
      <span className="inline-flex text-fg-muted opacity-60">
        <Icon name="sort" size={12} />
      </span>
    );
  return (
    <span className={`inline-flex ${state === 'descending' ? 'rotate-180' : ''}`}>
      <Icon name="arrow-up" size={12} />
    </span>
  );
}

export function DataTable<T>({
  label,
  columns,
  rows,
  rowKey,
  loading = false,
  hasLoaded = true,
  error = null,
  onRetry,
  sort = null,
  onSort,
  filtered = false,
  onClearFilters,
  empty,
  toolbar,
  footer,
  noun = 'bản ghi',
  onRowClick,
}: DataTableProps<T>) {
  const view = tableView({ rowCount: rows.length, loading, hasLoaded, error: !!error, filtered });
  const reloading = view === 'rows' && loading;
  // Mục 9: bộ chọn số bản ghi tắt khi tải/lỗi/rỗng thật; RỖNG DO LỌC thì vẫn bật.
  const footerLocked = loading || view === 'error' || view === 'empty';

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      {toolbar}
      <div
        // Vùng cuộn ngang phải tới được bằng bàn phím (mục 7).
        tabIndex={0}
        role="region"
        aria-label={label}
        aria-busy={loading || undefined}
        className="relative overflow-x-auto focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
      >
        {view === 'rows' || view === 'skeleton' ? (
          <table className={`w-full border-collapse text-sm ${reloading ? 'opacity-50' : ''}`}>
            <caption className="sr-only">{label}</caption>
            <thead>
              <tr className="border-b border-line bg-subtle">
                {columns.map((c) => {
                  const state = ariaSort(sort, c.key);
                  const canSort = c.sortable && onSort;
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={canSort ? state : undefined}
                      className={`h-10 whitespace-nowrap px-4 text-xs font-medium text-fg-secondary ${cellClass(c)}`}
                    >
                      {canSort ? (
                        <button
                          type="button"
                          onClick={() => onSort(nextSort(sort, c.key, c.firstDir))}
                          className="-mx-1 inline-flex items-center gap-1 rounded px-1 py-1 hover:text-fg focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-focus"
                        >
                          {c.header}
                          <SortIcon state={state} />
                        </button>
                      ) : (
                        c.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {view === 'skeleton'
                ? Array.from({ length: skeletonRows(footer?.pageSize) }, (_, i) => (
                    <tr key={i} className="border-b border-line last:border-0" aria-hidden="true">
                      {columns.map((c) => (
                        <td key={c.key} className={`h-12 px-4 ${cellClass(c)}`}>
                          <span className="inline-block h-3 w-3/4 animate-pulse rounded bg-subtle" />
                        </td>
                      ))}
                    </tr>
                  ))
                : rows.map((row) => (
                    <tr
                      key={rowKey(row)}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={`border-b border-line last:border-0 ${
                        onRowClick ? 'cursor-pointer hover:bg-hovered' : ''
                      }`}
                    >
                      {columns.map((c) => (
                        <td
                          key={c.key}
                          className={`h-12 px-4 py-2 align-middle text-fg ${cellClass(c)}`}
                        >
                          {c.cell(row)}
                        </td>
                      ))}
                    </tr>
                  ))}
            </tbody>
          </table>
        ) : (
          <StateBlock
            view={view}
            error={error}
            onRetry={onRetry}
            onClearFilters={onClearFilters}
            empty={empty}
          />
        )}
        {view === 'skeleton' && <span className="sr-only">Đang tải {noun}…</span>}
      </div>
      {footer && <RecordFooter {...footer} loading={footerLocked} label={noun} />}
    </div>
  );
}

function StateBlock({
  view,
  error,
  onRetry,
  onClearFilters,
  empty,
}: {
  view: 'error' | 'empty' | 'empty-filtered';
  error: DataTableProps<unknown>['error'];
  onRetry?: () => void;
  onClearFilters?: () => void;
  empty: DataTableProps<unknown>['empty'];
}) {
  // Cao tối thiểu 240px để chân vùng bản ghi không dính lên đầu (mục 9).
  const base = 'flex min-h-60 flex-col items-center justify-center gap-2 px-6 py-10 text-center';
  if (view === 'error')
    return (
      <div role="alert" className={`${base} border-l-2 border-warning bg-warning-tint`}>
        <span className="text-warning-ink">
          <Icon name="warning" size={24} />
        </span>
        <p className="font-semibold text-fg">Không tải được dữ liệu</p>
        <p className="max-w-prose text-sm text-fg-secondary">
          {error?.message ??
            'Lượt gọi máy chủ thất bại - đây KHÔNG phải "chưa có gì", dữ liệu có thể vẫn còn nguyên.'}
        </p>
        {onRetry && (
          <Button size="sm" variant="secondary" onClick={onRetry} className="mt-2">
            Thử lại
          </Button>
        )}
        {error?.code !== undefined && (
          <p className="mt-1 font-mono text-xs text-fg-muted">Mã lỗi: {error.code}</p>
        )}
      </div>
    );
  if (view === 'empty-filtered')
    return (
      <div role="status" className={base}>
        <span className="text-fg-muted">
          <Icon name="filter" size={24} />
        </span>
        <p className="font-semibold text-fg">Không có kết quả khớp bộ lọc</p>
        {onClearFilters && (
          <Button size="sm" variant="secondary" onClick={onClearFilters} className="mt-2">
            Xoá bộ lọc
          </Button>
        )}
      </div>
    );
  return (
    <div role="status" className={base}>
      <span className="text-fg-muted">
        <Icon name="list" size={24} />
      </span>
      <p className="font-semibold text-fg">{empty.title ?? 'Chưa có bản ghi nào'}</p>
      <div className="max-w-prose text-sm text-fg-secondary">{empty.explain}</div>
      {empty.action && <div className="mt-2">{empty.action}</div>}
    </div>
  );
}
