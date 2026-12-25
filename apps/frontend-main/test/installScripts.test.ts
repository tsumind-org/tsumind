/**
 * Script cài một dòng (tsumind-standards PACKAGING.md mục 6) - test quét NGUỒN, vì không bộ test
 * nào ở đây chạy được `curl | sh` thật (việc đó ở workflow install-scripts.yml, trong container).
 */
import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { execFileSync } from 'child_process';
import { scriptCai } from '../lib/lenhCai';
import { ECOSYSTEM_APPS, PKG_REPO } from '../../../packages/ui/src/lib/ecosystem';

const pub = (f: string) => join(__dirname, '..', 'public', f);
const sh = readFileSync(pub('install.sh'), 'utf8');
const ps = readFileSync(pub('install.ps1'), 'utf8');
const code = (src: string, comment: RegExp) =>
  src
    .split('\n')
    .filter((l) => !comment.test(l))
    .join('\n');

describe('install.sh / install.ps1', () => {
  test.each(['install.sh', 'install.ps1'])('%s.sha256 công bố đúng băm của script', (f) => {
    const sha = createHash('sha256')
      .update(readFileSync(pub(f)))
      .digest('hex');
    expect(readFileSync(pub(`${f}.sha256`), 'utf8')).toBe(`${sha}  ${f}\n`);
  });

  test('install.sh ghim vân tay khoá khớp PKG_REPO, kiểm SHA-256 khoá trước khi thêm kho', () => {
    expect(sh).toContain(`FINGERPRINT="${PKG_REPO.fingerprint}"`);
    expect(sh).toMatch(/PIN_GPG_SHA256="[0-9a-f]{64}"/);
    expect(sh).toMatch(/PIN_ASC_SHA256="[0-9a-f]{64}"/);
    expect(sh).toContain('set -eu');
    expect(sh).toContain("grep -Eq '^[a-z][a-z0-9-]+$'");
  });

  test('install.sh không chạy mã tải về (không eval, không pipe vào shell)', () => {
    // Bỏ chuỗi HƯỚNG DẪN cách gọi script (`curl ... install.sh | sh -s --`) - đó là văn bản in ra
    // cho người dùng, không phải lệnh script tự chạy.
    const body = code(sh, /^\s*#/).replace(/https:\/\/tsumind\.com\/linux\/\S+ \| sh/g, '');
    expect(body).not.toMatch(/\beval\b/);
    expect(body).not.toMatch(/\|\s*(ba)?sh\b/);
    expect(body).not.toMatch(/\bsource\b|^\s*\.\s/m);
  });

  test('C2: nhiều gói - kiểm MỌI tên trước khi thêm kho / cài (không cài dở một nửa)', () => {
    const body = code(sh, /^\s*#/);
    const check = body.indexOf('in_catalog "$pkg" "$CATALOG_PKG"');
    const add = body.indexOf('install_apt "$@"');
    expect(check).toBeGreaterThan(-1);
    expect(add).toBeGreaterThan(check);
    expect(body).toContain('$SUDO apt-get install -y "$@"');
    // install.ps1: lập kế hoạch cho cả danh sách rồi mới chạy vòng cài.
    expect(ps).toContain('ValueFromRemainingArguments = $true');
    expect(ps.indexOf('$plan = foreach')).toBeLessThan(ps.indexOf('foreach ($item in @($plan))'));
  });

  test.each([sh, ps])(
    'script không mở đầu bằng BOM (irm trên PowerShell 5.1 giữ BOM, dòng đầu thành lệnh lạ)',
    (src) => {
      expect(src.charCodeAt(0)).toBe('#'.charCodeAt(0));
    }
  );

  test('install.ps1 không có `exit` (đóng cửa sổ người dùng) và không Invoke-Expression', () => {
    // Bỏ chuỗi HƯỚNG DẪN (`irm https://tsumind.com/win/<gói> | iex`) - văn bản in ra, không phải lệnh script tự chạy.
    const body = code(ps, /^\s*#/).replace(/irm https:\/\/tsumind\.com\/win\/\S+ \| iex/g, '');
    expect(body).not.toMatch(/\bexit\b/i);
    expect(body).not.toMatch(/Invoke-Expression|\biex\b/i);
    expect(body).toContain("-cnotmatch '^[a-z][a-z0-9-]+$'");
  });

  test('mã winget trong install.ps1 = mã winget ĐÃ có trong danh bạ /apps', () => {
    const rows = [...ps.matchAll(/^\s*'(tsu[a-z0-9-]+)' = '([^']+)'/gm)];
    const inScript = rows.map((m) => m[2]).sort();
    // Tên gói (khoá) = tên gói Scoop của chính app đó (WEB-0004) - người dùng gõ cùng một tên cho cả hai kênh.
    for (const [, name, id] of rows) {
      expect(ECOSYSTEM_APPS.find((a) => a.winget === id)?.scoop).toBe(name);
    }
    const inData = ECOSYSTEM_APPS.map((a) => a.winget)
      .filter((x): x is string => Boolean(x))
      .sort();
    expect(inScript).toEqual(inData);
  });

  test('hai script không dẫn người dùng tới GitHub; kho Scoop cũ chỉ để nhận ra mà thay (HD-0248)', () => {
    const doc = (s: string) =>
      s.split('\n').filter((l) => l.split(/[\s'"/]+/).some((d) => d === 'github.com'));
    expect(doc(sh)).toEqual([]);
    expect(doc(ps).every((l) => /\$want = |\$old = /.test(l))).toBe(true);
    expect(ps).toContain('Set-ScoopBucketUrl $stale');
    expect(code(ps, /^\s*#/)).not.toMatch(/bucket rm/); // gỡ rồi thêm lại hỏng là máy mất nguồn cập nhật
    // Mọi lời gọi Scoop đi qua Invoke-Scoop (PowerShell 5.1 + 'Stop' coi cảnh báo stderr là lỗi).
    expect(
      code(ps, /^\s*#/).match(/(?<!Invoke-|Get-Command |bằng )\bscoop (bucket|install|update)/g)
    ).toBeNull();
    expect(ps).not.toMatch(/\$want = .*tsudev-org/); // TMNC-EXCEPTION: tên tổ chức cũ phải KHÔNG được tin
  });

  describe('địa chỉ ngắn /win/<gói> và /linux/<gói>', () => {
    test('chỉ gọi script gốc đã công bố SHA-256, tên gói điền sẵn', () => {
      expect(scriptCai('win', 'tsutramon')).toBe(
        '& ([scriptblock]::Create((irm https://tsumind.com/install.ps1))) tsutramon\n'
      );
      expect(scriptCai('win', 'a1+b1')).toContain('install.ps1))) a1 b1\n');
      expect(scriptCai('win', 'list')).toContain('install.ps1))) -List\n');
      expect(scriptCai('linux', 'list')).toMatch(/\ncai --list\n$/);
      expect(scriptCai('linux', 'lotus-share')).toMatch(/\ncai lotus-share\n$/);
    });

    test('script Linux đúng cú pháp sh', () => {
      expect(() =>
        execFileSync('sh', ['-n'], { input: scriptCai('linux', 'a1+b1') as string })
      ).not.toThrow();
    });

    test.each([
      'x;rm',
      'a b',
      'A1',
      '-List',
      '$(id)',
      '`id`',
      'a1+',
      '+a1',
      'a1\nb1',
      "a'b",
      '',
      'a1|b1',
    ])('từ chối tên gói %j', (goi) => {
      expect(scriptCai('win', goi)).toBeNull();
      expect(scriptCai('linux', goi)).toBeNull();
    });

    test('quá 20 gói, hệ lạ thì từ chối', () => {
      expect(scriptCai('win', Array(21).fill('ab').join('+'))).toBeNull();
      expect(scriptCai('mac', 'tsufiles')).toBeNull();
    });
  });

  test('_headers phục vụ hai script với no-cache + CSP', () => {
    const h = readFileSync(pub('_headers'), 'utf8');
    for (const f of ['/install.sh', '/install.ps1']) {
      const block = h
        .slice(h.indexOf(`${f}\n`))
        .split('\n')
        .slice(0, 5)
        .join('\n');
      expect(block).toContain('Cache-Control: no-cache');
      expect(block).toContain("Content-Security-Policy: default-src 'none'");
    }
  });
});
