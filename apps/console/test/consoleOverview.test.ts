// Tổng quan console (CON1-b): số đọc không được là `null` (không phải 0), thẻ lọc theo vai trò, và "không có việc
// gì" không được nói khi có mục đọc lỗi.
import { STATS, statsFor, todosFor, type StatKey } from '../lib/overview';

const spec = (key: StatKey) => STATS.find((s) => s.key === key)!;

describe('số liệu Tổng quan', () => {
  test('theo vai trò', () => {
    expect(statsFor('AUTHOR')).toEqual([]);
    expect(statsFor('MODERATOR').map((s) => s.key)).toEqual(['pending', 'reports']);
    expect(statsFor('ADMIN').map((s) => s.key)).toEqual([
      'pending',
      'reports',
      'unsafe',
      'unsealed',
    ]);
    expect(statsFor('OWNER').map((s) => s.key)).toEqual(STATS.map((s) => s.key));
  });

  test('phản hồi sai khuôn ⇒ null, không phải 0', () => {
    for (const s of STATS) {
      for (const body of [null, {}, { error: 'x' }, { summary: {}, meta: {} }])
        expect([s.key, s.read(body)]).toEqual([s.key, null]);
    }
  });

  test('đọc đúng trường', () => {
    expect(spec('pending').read({ counts: { PENDING: 3 } })).toBe(3);
    expect(spec('pending').read({ counts: {} })).toBe(0);
    const summary = { CHUA_NIEM_PHONG: 2, LECH_TOAN_VEN: 1, NGHI_MA_DOC: 1, CHU_KY_LOI: 0 };
    expect(spec('unsealed').read({ summary })).toBe(2);
    expect(spec('unsafe').read({ summary })).toBe(2);
    expect(spec('events').read({ meta: { total: 7 } })).toBe(7);
  });

  test('mốc thời gian tính từ lúc đọc', () => {
    const now = new Date('2026-12-10T12:00:00Z');
    expect(spec('events').request(now).init?.body.createdFrom).toBe('2026-12-09T12:00:00.000Z');
    expect(spec('newAccounts').request(now).init?.body.createdFrom).toBe(
      '2026-12-03T12:00:00.000Z'
    );
  });

  test('việc cần làm: chỉ mục > 0; đọc lỗi thì đánh dấu failed', () => {
    const specs = statsFor('OWNER');
    expect(todosFor(specs, { pending: 2, reports: 0, unsafe: 0, unsealed: 0, events: 9 })).toEqual({
      items: [{ key: 'pending', href: '/review', text: 'Duyệt 2 bài đang chờ' }],
      failed: false,
    });
    expect(todosFor(specs, { pending: null, reports: 0, unsafe: 0, unsealed: 0 }).failed).toBe(
      true
    );
    // Báo cáo nội dung mở (BCND): số > 0 là việc cần làm, dẫn tới /moderation.
    expect(
      todosFor(specs, { pending: 0, reports: 3, unsafe: 0, unsealed: 0, events: 0 }).items
    ).toEqual([{ key: 'reports', href: '/moderation', text: 'Xem 3 báo cáo mới' }]);
  });
});
