import { readFileSync } from 'fs';
import { join } from 'path';
import { revalidateProfile } from '../pages/api/account/[...path]';

// 14/12/2026: bật hồ sơ công khai xong vẫn 404 + danh sách người đóng góp rỗng tới 1 giờ (bản ISR cũ). Lưu hồ sơ ⇒ dựng lại ngay.
describe('revalidateProfile', () => {
  const mkRes = (fail = false) => {
    const calls: string[] = [];
    const res = {
      revalidate: async (p: string) => {
        calls.push(p);
        if (fail) throw new Error('revalidate hỏng');
      },
    };
    return { res, calls };
  };

  test('dựng lại /people/<username> và /gioi-thieu', async () => {
    const { res, calls } = mkRes();
    await revalidateProfile(res, { username: 'tsumind', affectsPublicProfile: true });
    expect(calls.sort()).toEqual(['/gioi-thieu', '/people/tsumind']);
  });

  test('username lạ/thiếu ⇒ không gọi gì (không dựng đường do người gửi tự đặt)', async () => {
    for (const username of [undefined, '', '../admin', 'a/b', 'x?y=1', 42]) {
      const { res, calls } = mkRes();
      await revalidateProfile(res, { username, affectsPublicProfile: true });
      expect(calls).toEqual([]);
    }
  });

  test('hồ sơ không công khai trước lẫn sau ⇒ không dựng lại (tiết kiệm Neon)', async () => {
    for (const affectsPublicProfile of [false, undefined, 'true']) {
      const { res, calls } = mkRes();
      await revalidateProfile(res, { username: 'tsumind', affectsPublicProfile });
      expect(calls).toEqual([]);
    }
  });

  test('dựng lại lỗi KHÔNG làm hỏng lượt lưu', async () => {
    const { res } = mkRes(true);
    await expect(
      revalidateProfile(res, { username: 'tsumind', affectsPublicProfile: true })
    ).resolves.toBeUndefined();
  });

  test('handler chỉ dựng lại sau profile/update THÀNH CÔNG, username lấy từ phản hồi upstream', () => {
    const src = readFileSync(join(__dirname, '..', 'pages/api/account/[...path].ts'), 'utf8');
    expect(src).toContain(
      "if (action === 'profile/update' && upstream.ok) await revalidateProfile(res, data);"
    );
    expect(src).not.toMatch(/revalidateProfile\(res, req\.body/);
  });
});
