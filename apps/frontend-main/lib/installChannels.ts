import { PKG_REPO, SCOOP_BUCKET_URL } from '@tsumind/ui';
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
    cmd: 'irm https://tsumind.com/win/<tên-gói> | iex',
    script: '/install.ps1',
  },
  {
    os: 'Linux',
    shell: 'bash',
    prompt: '$',
    cmd: 'curl -fsSL https://tsumind.com/linux/<tên-gói> | sh',
    script: '/install.sh',
  },
];

/** Các kênh gói của hệ sinh thái - lệnh THÊM NGUỒN (một lần cho mỗi máy). */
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
      setup: `scoop bucket add tsumind ${SCOOP_BUCKET_URL}`,
      note: 'Cài không cần quyền quản trị; cập nhật: scoop update *.',
    },
    {
      name: 'APT',
      os: 'Ubuntu, Debian, Mint',
      icon: 'linux',
      setup: `curl -fsSL ${PKG_REPO.keyring} | sudo tee /usr/share/keyrings/tsumind.gpg >/dev/null && echo "deb [signed-by=/usr/share/keyrings/tsumind.gpg] ${PKG_REPO.url}/apt stable main" | sudo tee /etc/apt/sources.list.d/tsumind.list >/dev/null && sudo apt update`,
      note: 'Kho ký GPG, apt tự kiểm chữ ký. Sau đó: sudo apt install <tên-gói>.',
    },
    {
      name: 'DNF',
      os: 'Fedora, RHEL',
      icon: 'linux',
      setup: `sudo curl -fsSLo /etc/yum.repos.d/tsumind.repo ${PKG_REPO.url}/rpm/tsumind.repo`,
      note: 'Kho ký GPG, dnf tự kiểm chữ ký. Sau đó: sudo dnf install <tên-gói>.',
    },
  ];
