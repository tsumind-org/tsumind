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

const TEN_CU = 'console.tsudev.com'; // TMNC-EXCEPTION: tên miền cũ còn phục vụ (ADR-0006)
const existing = {
  success: true,
  result: {
    id: 'app-1',
    aud: 'aud-1',
    name: 'TsuMIND console',
    domain: TEN_CU,
    type: 'self_hosted',
    destinations: [
      { type: 'public', uri: TEN_CU },
      { type: 'public', uri: 'console.tsumind.com' },
    ],
    policies: [{ id: 'pol-1', precedence: 1, name: 'Người điều hành', decision: 'allow' }],
    session_duration: '24h',
    self_hosted_domains: [TEN_CU],
    created_at: '2026-11-26T00:00:00Z',
  },
};

describe('access_app_body.py body - PUT phải giữ cả hai destinations', () => {
  test('giữ destinations + policy đang có, không gửi trường chỉ-đọc', () => {
    const r = run(['body', 'console.tsumind.com', 'otp-1'], existing);
    expect(r.status).toBe(0);
    const body = JSON.parse(r.stdout);
    expect(body.destinations.map((d: { uri: string }) => d.uri)).toEqual([
      TEN_CU,
      'console.tsumind.com',
    ]);
    expect(body.policies).toEqual([{ id: 'pol-1', precedence: 1 }]);
    expect(body.domain).toBe(TEN_CU);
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
        destinations: [{ type: 'public', uri: TEN_CU }],
      },
    };
    const body = JSON.parse(run(['body', 'console.tsumind.com', ''], one).stdout);
    expect(body.destinations.map((d: { uri: string }) => d.uri)).toEqual([
      TEN_CU,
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
      result: { ...existing.result, destinations: [{ type: 'public', uri: TEN_CU }] },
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

// Token Access tạm: chạy hàm thật với API giả - không mạng, không token thật.
describe('access_token_tam.py', () => {
  const TAM = join(ROOT, 'scripts', 'access_token_tam.py');
  const MA = `
import importlib.util, json, os, sys
s = importlib.util.spec_from_file_location("t", sys.argv[1]); t = importlib.util.module_from_spec(s); s.loader.exec_module(t)
nk, hong = [], sys.argv[4]
import signal; signal.signal(15, t.ghi_nhan)
os.environ["CLOUDFLARE_API_TOKEN"] = "goc"
def goi(tok, m, d, than=None):
    nk.append([tok, m, d, than])
    if hong == "tin-hieu" and m == "POST": os.kill(os.getpid(), 15)
    if hong == "da-xoa" and m == "DELETE": raise t.Loi("HTTP 404 ở DELETE")
    if hong == "mat-mang" and (m == "POST" or d.startswith("/tokens?")): raise t.Loi("gia")
    if m == hong or (hong == "tam" and tok == "con"): raise t.Loi("gia")
    if d.startswith("/tokens?"): return [{"id": "khac", "name": "khac"}, {"id": "tk2", "name": next(x[3]["name"] for x in nk if x[3])}]
    if "permission_groups" in d:
        return [{"id": n + q, "name": n + " " + q, "scopes": [p]}
                for n in t.NHOM for q in ("Read", "Write") for p in (t.PHAM_VI, t.PHAM_VI + ".zone")]
    return {"id": "tk1", "value": "con"}
try: ma = t.chay("goc", sys.argv[2], json.loads(sys.argv[3]), goi, lambda _: None)
except t.ChuaThuHoi: ma = "chua-thu-hoi"
except t.Loi: ma = "loi"
print(json.dumps({"ma": ma, "nk": nk}))`;
  type NhatKy = [string, string, string, { policies: { permission_groups: { id: string }[] }[] }][];
  const chay = (cheDo: string, lenh: string[], hong = '') => {
    const p = spawnSync('python3', ['-I', '-c', MA, TAM, cheDo, JSON.stringify(lenh), hong], {
      encoding: 'utf8',
    });
    const { ma, nk } = JSON.parse(p.stdout) as { ma: number | string; nk: NhatKy };
    const tao = nk.find((x) => x[1] === 'POST')?.[3];
    return {
      ma,
      err: p.stderr,
      xoa: nk.filter((x) => x[1] === 'DELETE').map((x) => x[2]),
      quyen: tao?.policies[0]?.permission_groups.map((g) => /(Read|Write)$/.exec(g.id)?.[0]),
    };
  };

  test('xem trước chỉ xin quyền đọc; lệnh con không thấy token gốc; xong thì thu hồi', () => {
    const kiem =
      '[ "$CLOUDFLARE_ACCESS_TOKEN" = con ] && [ -z "${CLOUDFLARE_API_TOKEN:-}" ] && exit 7';
    const kq = chay('doc', ['bash', '-c', kiem]);
    expect(kq.ma).toBe(7);
    expect(kq.quyen).toEqual(['Read', 'Read']);
    expect(kq.xoa).toEqual(['/tokens/tk1']);
  });
  test('--ap-dung xin quyền ghi', () => {
    expect(chay('ghi', ['true']).quyen).toEqual(['Write', 'Write']);
  });
  test('token tạm không dùng được ⇒ báo lỗi và vẫn thu hồi', () => {
    const kq = chay('doc', ['true'], 'tam');
    expect(kq.ma).toBe('loi');
    expect(kq.xoa).toEqual(['/tokens/tk1']);
  });
  test('thu hồi hỏng ⇒ thử lại, nói rõ tên token để xoá tay, mã thoát 3', () => {
    const kq = chay('doc', ['true'], 'DELETE');
    expect(kq.err).toMatch(/CHƯA thu hồi được tsumind-access-tam-doc-/);
    expect(kq.ma).toBe(3);
    expect(kq.xoa).toHaveLength(4);
  });
  test('tạo token mất phản hồi ⇒ tìm theo tên rồi thu hồi, không đụng token khác', () => {
    const kq = chay('doc', ['true'], 'POST');
    expect(kq.ma).toBe('loi');
    expect(kq.xoa).toEqual(['/tokens/tk2']);
  });
  test('mất mạng cả lúc tạo lẫn lúc tìm lại ⇒ nói rõ tên token cần kiểm', () => {
    const kq = chay('doc', ['true'], 'mat-mang');
    expect(kq.ma).toBe('chua-thu-hoi');
    expect(kq.err).toMatch(/CHƯA chắc đã thu hồi tsumind-access-tam-doc-/);
  });
  test('xoá trả 404 ⇒ coi là đã thu hồi, không thử lại', () => {
    const kq = chay('doc', ['true'], 'da-xoa');
    expect(kq.ma).toBe(0);
    expect(kq.xoa).toHaveLength(1);
  });
  test('bị SIGTERM lúc đang tạo ⇒ không chạy lệnh con, vẫn thu hồi', () => {
    const kq = chay('ghi', ['bash', '-c', 'echo DA-CHAY >&2'], 'tin-hieu');
    expect(kq.ma).toBe(143);
    expect(kq.err).not.toContain('DA-CHAY');
    expect(kq.xoa).toEqual(['/tokens/tk1']);
  });
  test('bị SIGTERM lúc lệnh con đang chạy ⇒ đợi lệnh con xong rồi thu hồi', () => {
    const kq = chay('ghi', ['bash', '-c', 'kill -TERM $PPID; sleep 0.3; echo XONG-CON >&2']);
    expect(kq.ma).toBe(143);
    expect(kq.err).toMatch(/XONG-CON[\s\S]*đã thu hồi/);
  });
  test('script console tự xin đúng mức quyền theo --ap-dung', () => {
    const src = readFileSync(SCRIPT, 'utf8');
    expect(src).toMatch(/CHE_DO=doc\n\s*\[ \$APPLY = 0 \] \|\| CHE_DO=ghi/);
  });
});
