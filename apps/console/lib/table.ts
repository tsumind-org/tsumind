/**
 * Logic thuần của bảng dữ liệu console (CON1-c) - tách khỏi `components/ui/DataTable.tsx` để test không cần DOM.
 */

export type SortDir = 'asc' | 'desc';
export type SortState = { key: string; dir: SortDir } | null;

/**
 * Bấm tiêu đề cột: cột khác ⇒ sắp theo cột đó với chiều mặc định của cột; cùng cột ⇒ đảo chiều. Không có bước
 * "bỏ sắp xếp": bảng của máy chủ luôn có một thứ tự, và trạng thái "không sắp" chỉ làm người dùng đoán thứ tự đó.
 */
export function nextSort(current: SortState, key: string, firstDir: SortDir = 'asc'): SortState {
  if (!current || current.key !== key) return { key, dir: firstDir };
  return { key, dir: current.dir === 'asc' ? 'desc' : 'asc' };
}

/** Giá trị `aria-sort` cho `<th>` - chỉ cột ĐANG sắp mang ascending/descending, cột sắp được khác là "none". */
export function ariaSort(current: SortState, key: string): 'ascending' | 'descending' | 'none' {
  if (!current || current.key !== key) return 'none';
  return current.dir === 'asc' ? 'ascending' : 'descending';
}

/**
 * Vùng bản ghi đang ở trạng thái nào (DATA_TABLE.md mục 9). Thứ tự ưu tiên có chủ đích: lỗi THẮNG rỗng - gộp hai
 * thứ đó là đúng lỗi "trang 200 rỗng" (EmptyState.tsx); đang tải lần đầu THẮNG rỗng - chưa có dữ liệu chưa phải
 * là không có dữ liệu.
 */
export type TableView = 'skeleton' | 'error' | 'empty' | 'empty-filtered' | 'rows';

export function tableView(opts: {
  rowCount: number;
  loading: boolean;
  hasLoaded: boolean;
  error: boolean;
  filtered: boolean;
}): TableView {
  if (opts.error) return 'error';
  if (!opts.hasLoaded) return 'skeleton';
  if (opts.rowCount > 0) return 'rows';
  if (opts.loading) return 'skeleton';
  return opts.filtered ? 'empty-filtered' : 'empty';
}

/** Số dòng xương = ĐÚNG mốc đang chọn (DATA_TABLE.md mục 9: vẽ 3 dòng xương rồi hiện 50 dòng là giật bố cục). */
export function skeletonRows(pageSize: number | undefined): number {
  return pageSize && pageSize > 0 ? pageSize : 10;
}
