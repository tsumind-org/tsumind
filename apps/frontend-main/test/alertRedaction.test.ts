// ADR-0054 (bộ quy ước) mục 2 điểm 3: báo động gửi ra ngoài không mang dữ liệu cá nhân.
// Tệp này được khai ở `redaction_test` của network-egress.json - đổi tên thì sửa cả ở đó.
import { execFileSync } from 'child_process';
import { join } from 'path';
import { baoDong } from '../../../infrastructure/canh-site-cron/src/baoDong';
import { redact, redactError, shortMessage } from '../../../packages/observability/redact';

const ROOT = join(__dirname, '../../..');
// Dữ liệu giả, ghép lúc chạy để trình quét bí mật không nhầm là khoá thật.
const EMAIL = 'nguyen.van.a+thu@example.com';
const IP4 = '203.0.113.7';
const JWT = ['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiIxIn0', 'c2lnbmF0dXJl'].join('.');
const CUID = 'c' + 'm4x8k2p0q'.repeat(3).slice(0, 24);
const HEX = 'a1b2c3d4'.repeat(8);
const B64URL = 'Ab3_x-'.repeat(7);
const PHONE = '0912 345 678';
const NAME = 'Nguyễn Văn A';

const DIRTY = [
  `user ${EMAIL} từ ${IP4}`,
  `Bearer ${JWT}`,
  `phiên ${CUID} ${HEX} ${B64URL}`,
  `gọi ${PHONE}`,
  `GET /reset-password?token=${CUID}&email=${encodeURIComponent(EMAIL)}`,
].join(' · ');
const SECRETS = [EMAIL, encodeURIComponent(EMAIL), IP4, JWT, CUID, HEX, B64URL, PHONE];

function expectClean(s: string) {
  for (const x of SECRETS) expect(s).not.toContain(x);
}

describe('redact', () => {
  test.each([
    ['email', `lỗi ${EMAIL}`, 'lỗi [email]'],
    ['IPv4', `từ ${IP4}:443`, 'từ [IP]:443'],
    ['IPv4 cuối câu', `từ ${IP4}.`, 'từ [IP].'],
    ['IPv6 đầy đủ', 'từ 2001:db8:1:2:3:4:5:6 xong', 'từ [IP] xong'],
    ['IPv6 rút gọn', 'từ 2001:db8::1 xong', 'từ [IP] xong'],
    ['IPv6 kết thúc ::', 'từ 2001:db8:: xong', 'từ [IP] xong'],
    ['số điện thoại +84', 'gọi +84 912 345 678 nhé', 'gọi [số điện thoại] nhé'],
    ['số điện thoại 0', `gọi ${PHONE}`, 'gọi [số điện thoại]'],
    ['UUID', 'id 123e4567-e89b-12d3-a456-426614174000', 'id [mã]'],
    ['JWT', `x ${JWT}`, 'x [mã]'],
    ['cookie', 'cookie: a=1; b=2', 'cookie: [đã lọc]'],
    [
      'chuỗi kết nối',
      'postgresql://u:p@db.example.com/x',
      'postgresql://[đã lọc]@db.example.com/x',
    ],
    [
      'Postgres nêu giá trị',
      'invalid input syntax for type uuid: "abc"',
      'invalid input syntax for type uuid: "[đã lọc]"',
    ],
    ['Postgres nêu khoá', 'Key (name)=(An) already exists', 'Key (name)=([đã lọc]) already exists'],
    ['JSON', '{"displayName":"An Bình","n":1}', '{"displayName":[đã lọc],"n":1}'],
    [
      'JSON lồng',
      String.raw`{\"email\":\"An Bình\",\"n\":1}`,
      String.raw`{\"email\":[đã lọc],\"n\":1}`,
    ],
    ['trường name', '{"name":"An Bình"}', '{"name":[đã lọc]}'],
    ['khoá S3', 'S3_SECRET_KEY=abc', 'S3_SECRET_KEY=[đã lọc]'],
    ['mã một lần', 'code: 123456', 'code: [đã lọc]'],
    ['email mã hoá', '/users/nguyen.a%40gmail.com/x', '/users/[email]/x'],
    ['mật khẩu có / và @', 'postgresql://u:p/w@s@h.example/x', 'postgresql://[đã lọc]@h.example/x'],
    ['thân yêu cầu', `Unexpected token 'N', "{"hoTen":${NAME}"...`, 'Unexpected token [đã lọc]'],
    ['hàng Postgres', `Failing row contains (1, ${NAME}, null).`, 'Failing row contains [đã lọc]'],
    ['điện thoại có ngoặc', 'gọi 0912) 345 678', 'gọi [số điện thoại]'],
    ['điện thoại +84 (0)', 'gọi +84 (0)912 345 678', 'gọi [số điện thoại]'],
    ['điện thoại hai dấu cách', 'gọi 0912  345  678', 'gọi [số điện thoại]'],
    [
      'điện thoại dính chữ',
      'tel_0912345678 sdt0912345678',
      'tel_[số điện thoại] sdt[số điện thoại]',
    ],
    ['ip trong JSON', '{"ip":"x1"}', '{"ip":[đã lọc]}'],
  ])('che %s', (_ten, vao, ra) => {
    expect(redact(vao)).toBe(ra);
  });

  test('IPv6 dạng gói IPv4 không lộ địa chỉ', () => {
    expect(redact(`từ ::ffff:${IP4}`)).not.toContain(IP4);
  });

  test('email nằm ngay chỗ cắt không lọt nửa chừng', () => {
    for (let n = 15960; n <= 16005; n++)
      expect(redact('x '.repeat(n / 2) + EMAIL)).not.toContain('nguyen');
    expect(redact('a'.repeat(20000))).toBe('');
  });

  test('đầu vào cố tình xấu không làm treo máy chủ', () => {
    const t0 = Date.now();
    for (const x of [
      'a@',
      'a.',
      'a',
      '1.',
      '1:',
      '::',
      '0 ',
      'Aa1-',
      ': "',
      ')=(',
      'a://',
      'cookie ',
      '"ip":',
      '%40',
      '0(',
      'secret-',
    ])
      for (const cuoi of ['', '!', '@']) redact(x.repeat(4000) + cuoi);
    expect(Date.now() - t0).toBeLessThan(2000);
  });

  test('giữ phần cần để chẩn đoán', () => {
    for (const s of [
      'DB thiếu 1 migration: 20261201120000_add_release_channel_index. Chạy db:migrate',
      'at handler (/app/services/content-service/dist/index.js:1705:9)',
      'lúc 2026-12-24T10:20:30.123Z',
      'lúc 10:20:30 24/12/2026',
      'Unique constraint failed on the fields: (`slug`)',
      'zip: hỏng, script: dừng',
      'compute 97.5/100 giờ',
      'std::string',
    ])
      expect(redact(s)).toBe(s);
  });
});

test('lỗi nhiều dòng của Prisma: bỏ dữ liệu của lời gọi, giữ nguyên nhân', () => {
  const e = new Error(
    `\nInvalid \`prisma.user.create()\` invocation:\n{\n  data: {\n    bio: "${NAME}"\n  }\n}\n\nArgument \`role\` is missing.`
  );
  expect(shortMessage(e.message)).toBe('Argument `role` is missing.');
  const s = redactError(e);
  expect(s).not.toContain(NAME);
  expect(s).toMatch(/\n\s+at /);
});

describe('nơi gửi', () => {
  const env = { ...process.env };
  const calls: string[] = [];
  let logs: string[] = [];
  beforeEach(() => {
    calls.length = 0;
    logs = [];
    global.fetch = (async (_u: string, init: { body: string }) => {
      calls.push(init.body);
      return new Response('{}', { status: 200 });
    }) as never;
    for (const m of ['log', 'error'] as const)
      jest.spyOn(console, m).mockImplementation((...a: unknown[]) => void logs.push(a.join(' ')));
  });
  afterEach(() => {
    process.env = { ...env };
    jest.restoreAllMocks();
  });

  function loadNotify() {
    let m: { alert: (p: unknown) => Promise<unknown> } | undefined;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- nạp lại để xoá bộ nhớ chống lặp
      m = require('../../../packages/observability/notify');
    });
    return m!;
  }
  const err = Object.assign(new Error(`a\nb: "${NAME}"\n${DIRTY}`), { name: `Lỗi ${EMAIL}` });
  const payload = {
    service: 'content-service',
    level: 'error',
    message: `hỏng: ${DIRTY}`,
    context: { url: DIRTY, email: EMAIL },
    error: err,
  };

  test('notify.js: Telegram và thư đều đã che', async () => {
    Object.assign(process.env, {
      TELEGRAM_BOT_TOKEN: 't',
      TELEGRAM_CHAT_ID: '1',
      ALERT_EMAIL_WEBHOOK: 'https://example.com/hook',
      ALERT_EMAIL_TO: 'truc@example.org',
    });
    await loadNotify().alert(payload);
    expect(calls).toHaveLength(2);
    for (const c of calls) {
      expectClean(c);
      expect(c).not.toContain(NAME);
      expect(c).toContain('content-service');
    }
  });

  test('notify.js: chưa cấu hình thì dòng log cũng đã che', async () => {
    for (const k of ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID', 'ALERT_EMAIL_WEBHOOK'])
      delete process.env[k];
    await loadNotify().alert(payload);
    expect(calls).toHaveLength(0);
    expect(logs.join('\n')).toContain('would send');
    expectClean(logs.join('\n'));
  });

  test('Worker canh-site-cron: nội dung đã che', async () => {
    await baoDong({ TELEGRAM_BOT_TOKEN: 't', TELEGRAM_CHAT_ID: '1' }, `T ${EMAIL}`, DIRTY);
    expect(calls).toHaveLength(1);
    expectClean(calls.join());
  });

  test('không có nơi gửi Telegram thứ ba bỏ qua bộ lọc', () => {
    const out = execFileSync(
      'git',
      [
        'grep',
        '--untracked',
        '-l',
        'api.telegram.org',
        '--',
        '*.ts',
        '*.tsx',
        '*.js',
        '*.mjs',
        ':!*.test.*',
      ],
      { cwd: ROOT, encoding: 'utf8' }
    );
    expect(out.trim().split('\n').sort()).toEqual([
      'infrastructure/canh-site-cron/src/baoDong.ts',
      'packages/observability/notify.js',
    ]);
  });
});
