// Hồ sơ tác giả ở trang chủ (ECO-c, phiếu `20261125-ECO1`). Nguồn sự thật DUY NHẤT là `docs/ho-so-tac-gia.md`
// (chủ dự án đưa 10/12/2026): mọi chuỗi dưới đây chép NGUYÊN VĂN từ tệp đó, ô "Chờ cập nhật" không đưa vào.
// `test/hoSoTacGia.test.ts` canh: chuỗi nào không có trong tệp nguồn ⇒ đỏ. Đừng tự thêm thành tích, năm, con số.

export type HoSoLienKet = { label: string; href: string; external?: boolean };

export const HO_SO_TAC_GIA = {
  name: 'Nguyễn Trang Tình Sử',
  brand: 'TsuMIND (trước đây là TsuDEV)',
  title: 'Lập trình viên độc lập - xây dựng hệ sinh thái phần mềm mã nguồn mở TsuMIND',
  location: 'Việt Nam',
  intro: [
    'TsuMIND (trước đây là TsuDEV) là một thành viên trong cộng đồng lập trình của các dự án mã nguồn mở.',
    'Các sản phẩm TsuMIND ra đời từ nhu cầu thực tế hằng ngày, miễn phí, mã nguồn mở, không quảng cáo và giữ dữ liệu người dùng ngay trên thiết bị.',
  ],
  strengths: [
    'Phần mềm Windows và Android giữ dữ liệu trên thiết bị, không tài khoản, không telemetry',
    'Phát hành có chữ ký số và kiểm toàn vẹn (SHA-256 + Ed25519, bản kê phiên bản có ký)',
    'Website tĩnh/ISR tốc độ cao trên hạ tầng chi phí 0 đồng',
  ],
  tech: [
    { group: 'Ngôn ngữ', items: ['TypeScript', 'Rust', 'Dart', 'C#', 'C++'] },
    { group: 'Web', items: ['Next.js', 'React', 'Node.js', 'Express', 'Tailwind CSS'] },
    { group: 'Máy tính để bàn', items: ['Tauri', 'C#', 'C++/MFC'] },
    { group: 'Di động', items: ['Flutter (Android)'] },
    { group: 'Dữ liệu', items: ['PostgreSQL', 'Prisma'] },
    {
      group: 'Hạ tầng',
      items: ['Cloudflare Workers', 'Cloudflare R2', 'Render', 'Neon', 'GitHub Actions'],
    },
    {
      group: 'Bảo mật',
      items: ['Ed25519', 'Argon2id', 'TOTP/2FA', 'passkey (WebAuthn)', 'OpenID Connect'],
    },
  ],
  links: [
    { label: 'GitHub', href: 'https://github.com/tsumind-org', external: true },
    { label: 'contact@tsumind.com', href: 'mailto:contact@tsumind.com' },
  ] as HoSoLienKet[],
} as const;
