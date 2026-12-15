import { execFileSync, spawnSync } from 'child_process';
import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Phiếu LO-0042 (15/12/2026): `scripts/cloudflare-access-console.sh` từng PUT ứng dụng Access bằng thân dựng mới
 * thiếu `destinations` ⇒ Cloudflare THAY danh sách đích bằng mỗi `domain` ⇒ tên miền thứ hai của trạm điều hành
 * rơi khỏi Access. Thân nay dựng bằng ĐỌC-SỬA-GHI (`scripts/access_app_body.py`), sau khi ghi GET lại đối chiếu.
 * Test chạy helper thật bằng dữ liệu giả - không mạng, không token.
 */
const ROOT = join(__dirname, '..', '..', '..');
const HELPER = join(ROOT, 'scripts', 'access_app_body.py');
const SCRIPT = join(ROOT, 'scripts', 'cloudflare-access-console.sh');

const run = (args: string[], input: unknown) =>
  spawnSync('python3', ['-I', HELPER, ...args], { input: JSON.stringify(input), encoding: 'utf8' });

const existing = {
  success: true,
  result: {
    id: 'app-1',
    aud: 'aud-1',
    name: 'TsuMIND console',
    domain: 'console.tsudev.com',
    type: 'self_hosted',
    destinations: [
      { type: 'public', uri: 'console.tsudev.com' },
      { type: 'public', uri: 'console.tsumind.com' },
    ],
    policies: [{ id: 'pol-1', precedence: 1, name: 'Người điều hành', decision: 'allow' }],
    session_duration: '24h',
    self_hosted_domains: ['console.tsudev.com'],
    created_at: '2026-11-26T00:00:00Z',
  },
};

describe('access_app_body.py body - PUT phải giữ cả hai destinations', () => {
  test('giữ destinations + policy đang có, không gửi trường chỉ-đọc', () => {
    const r = run(['body', 'console.tsumind.com', 'otp-1'], existing);
    expect(r.status).toBe(0);
    const body = JSON.parse(r.stdout);
    expect(body.destinations.map((d: { uri: string }) => d.uri)).toEqual([
      'console.tsudev.com',
      'console.tsumind.com',
    ]);
    expect(body.policies).toEqual([{ id: 'pol-1', precedence: 1 }]);
    expect(body.domain).toBe('console.tsudev.com');
    // `self_hosted_domains` lỗi thời: gửi lại có thể đè `destinations`.
    for (const k of ['id', 'aud', 'created_at', 'self_hosted_domains'])
      expect(body).not.toHaveProperty(k);
    expect(body.allowed_idps).toEqual(['otp-1']);
    expect(body.http_only_cookie_attribute).toBe(true);
  });

  test('ứng dụng chỉ có một đích ⇒ thêm tên miền được yêu cầu, không bớt cái cũ', () => {
    const one = {
      result: {
        ...existing.result,
        destinations: [{ type: 'public', uri: 'console.tsudev.com' }],
      },
    };
    const body = JSON.parse(run(['body', 'console.tsumind.com', ''], one).stdout);
    expect(body.destinations.map((d: { uri: string }) => d.uri)).toEqual([
      'console.tsudev.com',
      'console.tsumind.com',
    ]);
  });

  test('tạo mới (stdin `{}`) ⇒ tên mặc định "TsuMIND console", đích là tên miền yêu cầu', () => {
    const body = JSON.parse(run(['body', 'console.tsumind.com', ''], {}).stdout);
    expect(body.name).toBe('TsuMIND console');
    expect(body.domain).toBe('console.tsumind.com');
    expect(body.destinations).toEqual([{ type: 'public', uri: 'console.tsumind.com' }]);
    expect(body).not.toHaveProperty('policies');
  });
});

describe('access_app_body.py verify - lệch sau khi ghi thì thoát 1', () => {
  test('giữ nguyên ⇒ 0', () => {
    expect(
      run(['verify', 'console.tsumind.com'], { before: existing, after: existing }).status
    ).toBe(0);
  });

  test('mất một destination (đúng lỗi cũ) ⇒ 1 và nói rõ', () => {
    const after = {
      result: { ...existing.result, destinations: [{ type: 'public', uri: 'console.tsudev.com' }] },
    };
    const r = run(['verify', 'console.tsumind.com'], { before: existing, after });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('mất destinations: console.tsumind.com');
  });

  test('AUD đổi hoặc mất policy ⇒ 1', () => {
    const after = { result: { ...existing.result, aud: 'aud-2', policies: [] } };
    const r = run(['verify', 'console.tsumind.com'], { before: existing, after });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('AUD đổi');
    expect(r.stderr).toContain('mất policy: pol-1');
  });
});

describe('cloudflare-access-console.sh', () => {
  const src = readFileSync(SCRIPT, 'utf8');
  test('tên miền mặc định là console.tsumind.com; mặc định chỉ đọc', () => {
    expect(src).toMatch(/^DOMAIN=console\.tsumind\.com$/m);
    expect(src).toMatch(/^APPLY=0$/m);
  });
  test('thân PUT đi qua helper đọc-sửa-ghi và được đối chiếu sau khi ghi', () => {
    expect(src).toContain('python3 -I "$HELPER" body "$DOMAIN" "$OTP"');
    expect(src).toContain('python3 -I "$HELPER" verify "$DOMAIN"');
    expect(src).not.toMatch(/"name": "TsuMIND console", "domain": dom/);
  });
  test('GET danh sách/đọc lại lỗi ⇒ dừng (không POST ứng dụng trùng); nhiều ứng dụng khớp ⇒ dừng', () => {
    expect(src).toMatch(/echo "\$APPS" \| ok \|\| \{/);
    expect(src).toMatch(/echo "\$AFTER" \| ok \|\| \{/);
    expect(src).toContain('Nhiều ứng dụng Access khớp');
  });
  test('cú pháp bash hợp lệ', () => {
    expect(() => execFileSync('bash', ['-n', SCRIPT])).not.toThrow();
  });
});
