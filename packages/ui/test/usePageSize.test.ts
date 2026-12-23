import { readStoredPageSize } from '../src/lib/usePageSize';

/**
 * HD-0244: khoá nhớ số bản ghi đổi tên. Cách hỏng im lặng: người dùng mất lựa chọn đã lưu, bảng về 10 dòng mà
 * không có lỗi nào.
 */
const MOI = 'tsumind.pagesize.users';
const CU = 'tsudev.pagesize.users'; // TMNC-EXCEPTION: thử việc chuyển khoá cũ

function dung(ban: Record<string, string>, opts: { ghiLoi?: boolean } = {}) {
  const kho = new Map(Object.entries(ban));
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => kho.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (opts.ghiLoi) throw new Error('QuotaExceededError');
        kho.set(k, v);
      },
      removeItem: (k: string) => kho.delete(k),
    },
  };
  return kho;
}
afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

describe('readStoredPageSize', () => {
  test('chỉ có khoá cũ: giữ lựa chọn, chuyển sang khoá mới, xoá khoá cũ', () => {
    const kho = dung({ [CU]: '50' });
    expect(readStoredPageSize('users')).toBe(50);
    expect(Object.fromEntries(kho)).toEqual({ [MOI]: '50' });
    expect(readStoredPageSize('users')).toBe(50);
  });

  test('chỉ có khoá mới', () => {
    const kho = dung({ [MOI]: '100' });
    expect(readStoredPageSize('users')).toBe(100);
    expect(Object.fromEntries(kho)).toEqual({ [MOI]: '100' });
  });

  test('có cả hai: khoá mới thắng, khoá cũ bị xoá', () => {
    const kho = dung({ [MOI]: '20', [CU]: '200' });
    expect(readStoredPageSize('users')).toBe(20);
    expect(Object.fromEntries(kho)).toEqual({ [MOI]: '20' });
  });

  test('khoá cũ ngoài bộ mốc chuẩn: bỏ, không chép sang khoá mới', () => {
    const kho = dung({ [CU]: '37' });
    expect(readStoredPageSize('users')).toBeNull();
    expect(kho.size).toBe(0);
  });

  test('ghi khoá mới bị lỗi: vẫn dùng lựa chọn cũ và KHÔNG xoá nó', () => {
    const kho = dung({ [CU]: '50' }, { ghiLoi: true });
    expect(readStoredPageSize('users')).toBe(50);
    expect(kho.get(CU)).toBe('50');
  });

  test('chưa lưu gì, hoặc không có localStorage: null', () => {
    dung({});
    expect(readStoredPageSize('users')).toBeNull();
    (globalThis as { window?: unknown }).window = {};
    expect(readStoredPageSize('users')).toBeNull();
  });
});
