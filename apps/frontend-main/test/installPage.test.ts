import { readFileSync } from 'fs';
import { join } from 'path';

// PG-06 (UX3-c2): `/install` là trang TĨNH đầy đủ; `/apps#cai-bang-lenh` chỉ còn bản rút gọn + liên kết.
const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');

describe('/install', () => {
  const page = src('pages/install.tsx');

  test('trang tĩnh: không getStaticProps/getServerSideProps, không gọi backend', () => {
    expect(page).not.toMatch(/getStaticProps|getServerSideProps|fetch\(/);
  });

  test('bộ dựng lệnh dùng installPlan + INSTALL_TARGETS; đoán đích không đọc navigator lúc dựng ở máy chủ', () => {
    expect(page).toContain('installPlan(');
    expect(page).toContain('INSTALL_TARGETS.map');
    expect(page).toContain('useGuessedTarget()');
    expect(src('lib/useGuessedTarget.ts')).toMatch(
      /useSyncExternalStore<InstallTarget>\(\s*noop,[\s\S]*?\(\) => 'windows'/
    );
  });

  test('có mục tự kiểm khoá + SHA-256 và đã vào sitemap', () => {
    expect(page).toContain('PKG_REPO.fingerprint');
    expect(page).toContain('Get-FileHash');
    expect(page).toContain('sha256sum');
    expect(src('pages/sitemap.xml.ts')).toContain("path: '/install'");
  });

  test('lệnh một dòng khớp dòng hướng dẫn trong chính script', () => {
    // Quét nguồn (jest của app không nạp được `@tsumind/ui` mà lib/installChannels.ts import).
    const lib = src('lib/installChannels.ts');
    const pairs = Array.from(
      lib.matchAll(/cmd: '([^']+) <tên-gói>',\s*script: '\/(install\.(?:sh|ps1))'/g)
    );
    expect(pairs).toHaveLength(2);
    for (const m of pairs) {
      expect(src(`public/${m[2]}`)).toContain(`${m[1]} <tên-gói>`);
    }
  });
});

test('/apps giữ id cai-bang-lenh (liên kết cũ) và trỏ sang /install', () => {
  const apps = src('pages/apps.tsx');
  expect(apps).toContain('id="cai-bang-lenh"');
  expect(apps).toContain('href="/install"');
});
