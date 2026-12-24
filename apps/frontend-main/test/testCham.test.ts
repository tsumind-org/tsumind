// `npm run test:cham` chọn test theo đồ thị phụ thuộc. Sót một cạnh thì bộ test đó không chạy trước khi đẩy mà KHÔNG có gì
// báo (25/12/2026: đổi `packages/ui` không kéo theo website). Mỗi ca dưới đây là một cạnh có thật trong mã.
import { join } from 'path';

type Workspace = { dir: string; deps: string[]; reads: string[]; code: string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { docWorkspace, chonWorkspace } = require('../../../scripts/lib/do-thi-workspace') as {
  docWorkspace: (root: string, boQua: string[]) => Workspace[];
  chonWorkspace: (ws: Workspace[], changed: string[]) => Map<string, string>;
};

// Bỏ qua chính tệp này: nó chứa các đường dẫn mẫu nên mọi ca sẽ tự thoả mãn.
const ws = docWorkspace(join(__dirname, '..', '..', '..'), [
  'apps/frontend-main/test/testCham.test.ts',
]);
const chon = (tep: string) => Array.from(chonWorkspace(ws, [tep]).keys());

describe('test:cham chọn đủ workspace', () => {
  test.each([
    ['packages/ui/src/lib/ecosystem.ts', 'apps/frontend-main', 'dùng @tsumind/ui mà không khai'],
    ['packages/ui/src/lib/ecosystem.ts', 'apps/id', 'khai trong package.json'],
    ['packages/auth/src/turnstile.ts', 'apps/frontend-main', 'dùng @tsumind/auth mà không khai'],
    ['apps/frontend-main/lib/services.ts', 'apps/console', 'nhập thẳng từ app khác'],
    ['services/auth-service/src/mailer.ts', 'apps/frontend-main', 'test đọc tệp của service'],
    ['render.yaml', 'apps/frontend-main', 'test đọc tệp ngoài workspace'],
  ])('đổi %s ⇒ chạy %s (%s)', (tep, workspace) => {
    expect(chon(tep)).toContain(workspace);
  });

  test('đổi trang đăng nhập không kéo theo content-service (đọc tệp không lan truyền)', () => {
    expect(chon('apps/id/pages/login.tsx')).not.toContain('services/content-service');
  });

  test('chỉ đổi nhật ký thì không chạy workspace nào', () => {
    expect(chon('logs/STATE.md')).toEqual([]);
  });
});
