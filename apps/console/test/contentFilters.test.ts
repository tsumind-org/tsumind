import {
  MODERATION_DEFAULT,
  moderationFilterFromQuery,
  moderationFilterToQuery,
  reviewFilterFromQuery,
  reviewFilterToQuery,
} from '../lib/contentFilters';

describe('bộ lọc hàng chờ duyệt từ URL', () => {
  test('mặc định là bài chờ duyệt, không từ khoá', () => {
    expect(reviewFilterFromQuery({})).toEqual({ status: 'PENDING', q: '' });
  });

  test('nhận trạng thái hợp lệ, cắt khoảng trắng và trần 200 ký tự cho từ khoá', () => {
    const f = reviewFilterFromQuery({ status: 'PUBLISHED', q: `  ${'a'.repeat(300)} ` });
    expect(f.status).toBe('PUBLISHED');
    expect(f.q).toHaveLength(200);
  });

  test('bỏ trạng thái lạ và tham số lặp', () => {
    expect(reviewFilterFromQuery({ status: 'HACKED', q: ['a', 'b'] })).toEqual({
      status: 'PENDING',
      q: '',
    });
  });

  test('ghi ra URL bỏ giá trị mặc định', () => {
    expect(reviewFilterToQuery({ status: 'PENDING', q: '' })).toEqual({ status: '', q: '' });
    expect(reviewFilterToQuery({ status: 'ARCHIVED', q: 'x' })).toEqual({
      status: 'ARCHIVED',
      q: 'x',
    });
  });
});

describe('bộ lọc kiểm duyệt nội dung từ URL', () => {
  test('mặc định: tài liệu đang hiện do Toà soạn AI sinh', () => {
    expect(moderationFilterFromQuery({})).toEqual(MODERATION_DEFAULT);
  });

  test('nhận giá trị hợp lệ, bỏ giá trị lạ từng ô riêng', () => {
    expect(moderationFilterFromQuery({ kind: 'post', state: 'gone', origin: 'all' })).toEqual({
      kind: 'post',
      state: 'active',
      origin: 'all',
    });
  });

  test('ghi ra URL chỉ giữ ô khác mặc định, và đọc lại ra đúng bộ lọc', () => {
    const f = { kind: 'post', state: 'deleted', origin: 'agent' } as const;
    const q = moderationFilterToQuery(f);
    expect(q).toEqual({ kind: 'post', state: 'deleted', origin: '' });
    expect(moderationFilterFromQuery(q)).toEqual(f);
  });
});
