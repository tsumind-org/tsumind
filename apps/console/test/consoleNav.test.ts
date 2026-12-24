/**
 * Thanh bên trái của console (CON1-a, chủ dự án chốt 10/12/2026): nhóm + icon lấy từ `lib/areas.ts`, thu gọn nhớ
 * ở localStorage và được script chống nháy áp TRƯỚC khi vẽ.
 */
import { readFileSync } from 'fs';
import { join } from 'path';

import { ICONS } from '../../../packages/ui/src/components/icons';
import { AREAS, GROUPS, groupedAreasFor } from '../lib/areas';

const read = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');

describe('thanh bên console', () => {
  test('mọi khu có nhóm thuộc GROUPS và icon có thật', () => {
    for (const a of AREAS) {
      expect([a.href, GROUPS.includes(a.group)]).toEqual([a.href, true]);
      expect([a.href, a.icon in ICONS]).toEqual([a.href, true]);
    }
  });

  test('nhóm theo đúng bảng đã chốt', () => {
    const by = (g: string) => AREAS.filter((a) => a.group === g).map((a) => a.href);
    expect(by('Nội dung')).toEqual(['/moderation']);
    expect(by('Phát hành')).toEqual(['/projects', '/release-security']);
    expect(by('Tài khoản')).toContain('/accounts');
    expect(by('An ninh')).toEqual(['/security']);
  });

  test('gom theo vai trò: nhóm rỗng bị bỏ, giữ thứ tự GROUPS', () => {
    expect(groupedAreasFor('AUTHOR')).toEqual([]);
    expect(groupedAreasFor('MODERATOR').map((g) => g.group)).toEqual(['Nội dung']);
    expect(groupedAreasFor('ADMIN').map((g) => g.group)).toEqual(['Nội dung', 'Phát hành']);
    expect(groupedAreasFor('OWNER').map((g) => g.group)).toEqual([...GROUPS]);
    expect(groupedAreasFor(undefined)).toEqual([]);
  });

  test('trạng thái thu gọn áp trước khi vẽ (không nháy)', () => {
    const doc = read('pages/_document.tsx');
    expect(doc).toContain("localStorage.getItem('tsu-console-nav')==='thu'");
    expect(doc).toContain("setAttribute('data-nav','thu')");
    const layout = read('components/ConsoleLayout.tsx');
    expect(layout).toContain("const NAV_KEY = 'tsu-console-nav'");
    const css = read('styles/globals.css');
    expect(css).toMatch(/html\[data-nav='thu'\] \.tsu-cnav \{\s*width: 4rem;/);
  });
});
