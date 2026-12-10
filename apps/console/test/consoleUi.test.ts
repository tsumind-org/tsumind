/**
 * Thành phần dùng chung console (CON1-c): logic sắp xếp/trạng thái + kết xuất tĩnh để canh các bất biến
 * DATA_TABLE.md (lỗi KHÔNG trông như rỗng, `aria-sort`, vùng cuộn tới được bằng bàn phím, xương đúng số dòng).
 */
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { ariaSort, nextSort, skeletonRows, tableView } from '../lib/table';
import { DataTable, type Column } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { Panel, StatCard } from '../components/ui/Panel';
import { StatusBadge } from '../components/ui/StatusBadge';
import { FilterSelect, SearchInput, Toolbar } from '../components/ui/Toolbar';

type Row = { id: string; name: string };
const columns: Column<Row>[] = [
  { key: 'name', header: 'Tên', cell: (r) => r.name, sortable: true },
  { key: 'at', header: 'Thời điểm', cell: () => '01/01/2026', sortable: true, firstDir: 'desc' },
];
const base = {
  label: 'Bảng thử',
  columns,
  rowKey: (r: Row) => r.id,
  empty: { explain: 'Chưa ai tạo bản ghi.' },
  onSort: () => {},
};
const render = (props: Partial<Parameters<typeof DataTable<Row>>[0]>) =>
  renderToStaticMarkup(h(DataTable<Row>, { ...base, rows: [], ...props }));

describe('logic bảng', () => {
  test('nextSort: cột mới theo chiều mặc định, cùng cột thì đảo, không có bước bỏ sắp', () => {
    expect(nextSort(null, 'a')).toEqual({ key: 'a', dir: 'asc' });
    expect(nextSort(null, 'at', 'desc')).toEqual({ key: 'at', dir: 'desc' });
    expect(nextSort({ key: 'a', dir: 'asc' }, 'a')).toEqual({ key: 'a', dir: 'desc' });
    expect(nextSort({ key: 'a', dir: 'desc' }, 'a')).toEqual({ key: 'a', dir: 'asc' });
    expect(nextSort({ key: 'a', dir: 'desc' }, 'b')).toEqual({ key: 'b', dir: 'asc' });
  });

  test('ariaSort chỉ đánh dấu cột đang sắp', () => {
    expect(ariaSort({ key: 'a', dir: 'asc' }, 'a')).toBe('ascending');
    expect(ariaSort({ key: 'a', dir: 'desc' }, 'a')).toBe('descending');
    expect(ariaSort({ key: 'a', dir: 'asc' }, 'b')).toBe('none');
    expect(ariaSort(null, 'a')).toBe('none');
  });

  test('tableView: lỗi thắng rỗng, chưa tải xong thắng rỗng', () => {
    const v = (o: Partial<Parameters<typeof tableView>[0]>) =>
      tableView({
        rowCount: 0,
        loading: false,
        hasLoaded: true,
        error: false,
        filtered: false,
        ...o,
      });
    expect(v({ error: true })).toBe('error');
    expect(v({ error: true, rowCount: 5 })).toBe('error');
    expect(v({ hasLoaded: false })).toBe('skeleton');
    expect(v({ loading: true })).toBe('skeleton');
    expect(v({ rowCount: 3, loading: true })).toBe('rows');
    expect(v({})).toBe('empty');
    expect(v({ filtered: true })).toBe('empty-filtered');
  });

  test('xương đúng mốc đang chọn', () => {
    expect(skeletonRows(50)).toBe(50);
    expect(skeletonRows(undefined)).toBe(10);
  });
});

describe('DataTable kết xuất', () => {
  test('có dòng: caption, vùng cuộn tabindex + nhãn, aria-sort ở cột sắp được', () => {
    const html = render({ rows: [{ id: '1', name: 'Một' }], sort: { key: 'name', dir: 'asc' } });
    expect(html).toContain('<caption class="sr-only">Bảng thử</caption>');
    expect(html).toMatch(/tabindex="0" role="region" aria-label="Bảng thử"/);
    expect(html).toContain('aria-sort="ascending"');
    expect(html).toContain('aria-sort="none"');
    expect(html).toContain('Một');
  });

  test('lỗi KHÁC rỗng: role=alert, chữ lỗi, Thử lại, mã lỗi', () => {
    const html = render({ error: { code: 503 }, onRetry: () => {} });
    expect(html).toContain('role="alert"');
    expect(html).toContain('Không tải được dữ liệu');
    expect(html).toContain('Thử lại');
    expect(html).toContain('Mã lỗi: 503');
    expect(html).not.toContain('Chưa có bản ghi nào');
  });

  test('rỗng thật nói lý do; rỗng do lọc có Xoá bộ lọc', () => {
    expect(render({})).toContain('Chưa ai tạo bản ghi.');
    const f = render({ filtered: true, onClearFilters: () => {} });
    expect(f).toContain('Không có kết quả khớp bộ lọc');
    expect(f).toContain('Xoá bộ lọc');
  });

  test('tải lần đầu: số dòng xương = mốc', () => {
    const html = render({
      hasLoaded: false,
      loading: true,
      footer: {
        meta: { page: 1, page_size: 20, total: 0, total_pages: 0 },
        pageSize: 20,
        onPage: () => {},
        onPageSize: () => {},
      },
    });
    expect(
      html.match(/<tr class="border-b border-line last:border-0" aria-hidden="true">/g)
    ).toHaveLength(20);
    expect(html).toContain('aria-busy="true"');
  });
});

describe('thành phần khác', () => {
  test('PageHeader có đúng một h1', () => {
    const html = renderToStaticMarkup(h(PageHeader, { title: 'Nhật ký', description: 'Mô tả' }));
    expect(html.match(/<h1/g)).toHaveLength(1);
  });

  test('StatCard null hiện "-" + lý do, không bao giờ hiện 0 giả', () => {
    const html = renderToStaticMarkup(h(StatCard, { label: 'Bài chờ duyệt', value: null }));
    expect(html).toContain('>-<');
    expect(html).toContain('Không đọc được số liệu');
    expect(renderToStaticMarkup(h(StatCard, { label: 'x', value: 1234 }))).toContain('1.234');
  });

  test('StatusBadge luôn kèm icon (màu không đứng một mình)', () => {
    for (const tone of ['success', 'warning', 'danger', 'info', 'neutral'] as const) {
      expect(renderToStaticMarkup(h(StatusBadge, { tone, children: 'x' }))).toContain('<svg');
    }
  });

  test('Panel có tiêu đề là section gắn nhãn', () => {
    const html = renderToStaticMarkup(h(Panel, { title: 'Phiên', children: 'x' }));
    expect(html.startsWith('<section ')).toBe(true);
    const id = /aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(html).toContain(`<h2 id="${id}"`);
  });

  test('Toolbar: ô tìm và bộ lọc đều có nhãn liên kết', () => {
    const html = renderToStaticMarkup(
      h(Toolbar, {
        children: [
          h(SearchInput, { key: 'q', label: 'Tìm tài khoản', value: '', onSearch: () => {} }),
          h(FilterSelect, {
            key: 'l',
            label: 'Loại',
            value: '',
            onChange: () => {},
            options: [{ value: '', label: 'Tất cả' }],
          }),
        ],
      })
    );
    expect(html.match(/<label for=/g)).toHaveLength(2);
    expect(html).toContain('type="search"');
  });

  test('không mã hex cứng trong components/ui', () => {
    const dir = join(__dirname, '..', 'components', 'ui');
    for (const f of readdirSync(dir)) {
      expect([f, /#[0-9a-fA-F]{3,8}\b/.test(readFileSync(join(dir, f), 'utf8'))]).toEqual([
        f,
        false,
      ]);
    }
  });
});
