// BCND: bộ lọc + trang báo cáo nội dung của trạm điều hành.
import { readFileSync } from 'fs';
import { join } from 'path';

import {
  REPORT_DEFAULT,
  isClosed,
  reportFilterFromQuery,
  reportFilterToQuery,
  targetPath,
} from '../lib/reportFilters';

describe('bộ lọc báo cáo trên URL', () => {
  test('giá trị lạ bị bỏ về mặc định', () => {
    expect(reportFilterFromQuery({ status: 'LA', reason: 'xyz', targetType: 'USER' })).toEqual(
      REPORT_DEFAULT
    );
  });
  test('đọc đủ trường và cắt từ khoá', () => {
    const f = reportFilterFromQuery({
      status: 'DA_XU_LY',
      reason: 'SPAM',
      targetType: 'DOC',
      q: ` ${'a'.repeat(150)} `,
    });
    expect(f).toMatchObject({ status: 'DA_XU_LY', reason: 'SPAM', targetType: 'DOC' });
    expect(f.q).toHaveLength(100);
  });
  test('ghi ngược bỏ giá trị mặc định', () => {
    expect(reportFilterToQuery(REPORT_DEFAULT)).toEqual({
      status: '',
      reason: '',
      targetType: '',
      q: '',
    });
    expect(reportFilterToQuery({ ...REPORT_DEFAULT, status: 'BAC_BO' }).status).toBe('BAC_BO');
  });
  test('chỉ trạng thái đã đóng bắt buộc ghi chú', () => {
    expect(isClosed('DA_XU_LY')).toBe(true);
    expect(isClosed('BAC_BO')).toBe(true);
    expect(isClosed('MOI')).toBe(false);
    expect(isClosed('DANG_XU_LY')).toBe(false);
  });
  test('đường dẫn công khai theo loại đích, slug được mã hoá', () => {
    expect(targetPath('POST', 'bai-viet')).toBe('/blog/bai-viet');
    expect(targetPath('DOC', 'a')).toBe('/docs/a');
    expect(targetPath('PROJECT', 'p')).toBe('/projects/p');
    expect(targetPath('APP', 'tsufiles')).toBe('/apps/tsufiles');
    expect(targetPath('PROFILE', 'x y')).toBe('/people/x%20y');
  });
});

describe('trang /moderation (quét nguồn)', () => {
  const s = readFileSync(join(__dirname, '..', 'pages', 'moderation.tsx'), 'utf8');
  test('gọi đúng đường quản lý và đóng báo cáo đòi ghi chú', () => {
    expect(s).toMatch(/\/api\/content\/admin\/reports/);
    expect(s).toMatch(/method: 'PATCH'/);
    expect(s).toMatch(/isClosed\(to\)/);
  });
  test('liên kết bằng chứng do người ngoài nhập: noopener noreferrer nofollow', () => {
    expect(s).toMatch(/rel="noopener noreferrer nofollow"/);
  });
  test('có đường sang Duyệt bài để gỡ/lưu trữ bài', () => {
    expect(s).toMatch(/href="\/review\?status=PUBLISHED"/);
  });
});
