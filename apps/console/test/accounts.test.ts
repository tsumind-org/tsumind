/** Logic trang Tài khoản & phân quyền (CON1-d2): bộ lọc/sắp xếp ↔ URL ↔ request, nhãn trạng thái. */
import { EMPTY_FILTER } from '../components/AccountFilters';
import {
  DEFAULT_SORT,
  accountBadges,
  accountFilterFromQuery,
  accountRequestFilter,
  accountSortFromQuery,
  accountUrlParams,
} from '../lib/accounts';

test('đọc bộ lọc từ URL: danh sách tách dấu phẩy, bỏ ngày sai khuôn', () => {
  const f = accountFilterFromQuery({ role: 'ADMIN,AUTHOR', createdFrom: '1/12', q: 'bob' });
  expect(f).toEqual({ ...EMPTY_FILTER, q: 'bob', role: ['ADMIN', 'AUTHOR'] });
});

test('sắp xếp: chỉ cột trong danh sách trắng, mặc định không ghi lên URL', () => {
  expect(accountSortFromQuery({ sort: 'passwordHash', order: 'asc' })).toEqual(DEFAULT_SORT);
  expect(accountSortFromQuery({ sort: 'username', order: 'asc' })).toEqual({
    key: 'username',
    dir: 'asc',
  });
  expect(accountUrlParams(EMPTY_FILTER, DEFAULT_SORT)).toMatchObject({ sort: '', order: '' });
});

test('khoảng ngày: cận trên lấy tới hết ngày địa phương, trường rỗng giữ rỗng', () => {
  const body = accountRequestFilter({ ...EMPTY_FILTER, createdTo: '2026-08-25' });
  expect(body.createdTo).toBe(new Date('2026-08-25T23:59:59.999').toISOString());
  expect(body.createdFrom).toBe('');
});

test('nhãn trạng thái: không có gì thì "Hoạt động"; tạm khoá mang lý do', () => {
  const base = {
    emailVerified: true,
    createdAt: '2026-01-01T00:00:00Z',
    lockedUntil: null,
    deactivatedAt: null,
    deletionScheduledAt: null,
  };
  expect(accountBadges(base).map((b) => b.label)).toEqual(['Hoạt động']);
  expect(
    accountBadges({ ...base, suspendedAt: '2026-02-01T00:00:00Z', suspendedReason: 'spam' })
  ).toEqual([{ tone: 'danger', label: 'Tạm khoá', title: 'spam' }]);
});
