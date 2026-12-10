/** Logic trang Nhật ký bảo mật (CON1-d): bộ lọc ↔ URL ↔ request, sắc nhãn. */
import {
  EMPTY_SECURITY_FILTER,
  isSecurityFiltered,
  securityEventTone,
  securityFilterFromQuery,
  securityRequestFilter,
} from '../lib/securityLog';
import { SECURITY_EVENT_LABELS } from '../../frontend-main/components/SecurityEventList';

test('đọc bộ lọc từ URL, bỏ ngày sai khuôn và tham số mảng', () => {
  expect(
    securityFilterFromQuery({ q: 'bob', type: ['a', 'b'], from: '2026-12-01', to: '1/12' })
  ).toEqual({ q: 'bob', type: '', from: '2026-12-01', to: '' });
  expect(isSecurityFiltered(EMPTY_SECURITY_FILTER)).toBe(false);
});

test('khoảng ngày: `to` lấy tới hết ngày địa phương, trường rỗng không gửi', () => {
  expect(securityRequestFilter(EMPTY_SECURITY_FILTER)).toEqual({});
  const body = securityRequestFilter({
    q: '',
    type: 'login',
    from: '2026-12-01',
    to: '2026-12-01',
  });
  expect(Date.parse(body.createdTo!) - Date.parse(body.createdFrom!)).toBe(24 * 3600 * 1000 - 1);
  expect(new Date(body.createdFrom!).getHours()).toBe(0);
  expect(body.type).toBe('login');
  expect(body.q).toBeUndefined();
});

test('sắc nhãn: loại lạ là neutral, loại có sắc danger đều có nhãn', () => {
  expect(securityEventTone('step_up_failed')).toBe('danger');
  expect(securityEventTone('khong_co')).toBe('neutral');
  const known = Object.keys(SECURITY_EVENT_LABELS);
  expect(known.filter((t) => securityEventTone(t) === 'danger')).toHaveLength(3);
});
