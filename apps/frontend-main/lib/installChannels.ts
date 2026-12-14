import { PKG_REPO } from '@tsumind/ui';
import type { IconName } from '@tsumind/ui';

// Dữ liệu "Cài bằng lệnh" dùng chung cho `/install` (bản đầy đủ) và `/apps#cai-bang-lenh` (bản rút gọn) - UX3-c2, PG-06.
// Lệnh một dòng (PACKAGING.md mục 6): script chỉ chuyển sang trình quản lý gói, khoá ký ghim SHA-256, có tệp `.sha256`
// công bố để tự kiểm trước khi chạy. URL lấy đúng như dòng hướng dẫn trong chính `public/install.sh`/`install.ps1`.
export const ONE_LINERS: {
  os: string;
  shell: string;
  prompt: string;
  cmd: string;
  script: string;
}[] = [
  {
    os: 'Windows',
    shell: 'PowerShell',
    prompt: 'PS>',
    cmd: '& ([scriptblock]::Create((irm https://tsumind.com/install.ps1))) <tên-gói>',
    script: '/install.ps1',
  },
  {
    os: 'Linux',
    shell: 'bash',
    prompt: '$',
    cmd: 'curl -fsSL https://tsumind.com/install.sh | sh -s -- <tên-gói>',
    script: '/install.sh',
  },
];

/** Ba kênh gói của hệ sinh thái - lệnh THÊM NGUỒN (một lần cho mỗi máy). */
export const CHANNELS: { name: string; os: string; icon: IconName; setup: string; note: string }[] =
  [
    {
      name: 'winget',
      os: 'Windows 10/11',
      icon: 'windows',
      setup: 'winget install --id <mã gói> -e',
      note: 'Có sẵn trong Windows, không cần thêm nguồn. Mã gói ghi trên thẻ từng app.',
    },
    {
      name: 'Scoop',
      os: 'Windows',
      icon: 'windows',
      setup: 'scoop bucket add tsumind https://github.com/tsumind-org/scoop-bucket',
      note: 'Cài không cần quyền quản trị; cập nhật: scoop update *.',
    },
    {
      name: 'APT / DNF',
      os: 'Ubuntu, Debian, Fedora',
      icon: 'linux',
      setup: `curl -fsSL ${PKG_REPO.keyring} | sudo tee /usr/share/keyrings/tsumind.gpg >/dev/null`,
      note: 'Kho pkg.tsumind.com ký GPG; apt/dnf tự kiểm chữ ký. Hiện dành cho Lotus Share.',
    },
  ];

export const SOURCES: [string, string][] = [
  ['tsumind-org/scoop-bucket', 'https://github.com/tsumind-org/scoop-bucket'],
  ['tsumind-org/linux-packages', PKG_REPO.source],
];
