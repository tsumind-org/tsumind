// Khối giới thiệu TsuMIND ở cuối trang chủ (ECO-c, phiếu `20261125-ECO1`; 02/01/2027: giới thiệu TsuMIND, không giới thiệu cá nhân). Nguồn sự thật DUY NHẤT là `docs/ho-so-tac-gia.md`
// (chủ dự án đưa 10/12/2026): mọi chuỗi dưới đây chép NGUYÊN VĂN từ tệp đó, ô "Chờ cập nhật" không đưa vào.
// Không liên kết GitHub (HD-0220, PRODUCT_POLICY 3.10) dù tệp nguồn có ghi.
// `test/hoSoTacGia.test.ts` canh: chuỗi nào không có trong tệp nguồn ⇒ đỏ. Đừng tự thêm thành tích, năm, con số.

export type HoSoLienKet = { label: string; href: string; external?: boolean };

export const HO_SO_TAC_GIA = {
  name: 'TsuMIND',
  title: 'Nền tảng cung cấp các giải pháp phần mềm cho người Việt',
  intro: [
    'TsuMIND phát triển các giải pháp phần mềm phục vụ công việc hằng ngày và tối ưu cho người Việt.',
    'Mỗi sản phẩm bắt đầu từ một nhu cầu thực tế và xử lý dữ liệu ngay trên thiết bị khi tính năng cho phép.',
  ],
  strengths: [
    'Phát triển ứng dụng Windows và Android, ưu tiên xử lý dữ liệu trên thiết bị',
    'Ký số và kiểm tra toàn vẹn bản phát hành bằng SHA-256 và Ed25519',
    'Xây dựng website tải nhanh, hiển thị tốt trên điện thoại và máy tính',
  ],
  tech: [
    { group: 'Ngôn ngữ', items: ['TypeScript', 'Rust', 'Dart', 'C#', 'C++'] },
    { group: 'Web', items: ['Next.js', 'React', 'Node.js', 'Express', 'Tailwind CSS'] },
    { group: 'Máy tính để bàn', items: ['Tauri', 'C#', 'C++/MFC'] },
    { group: 'Di động', items: ['Flutter (Android)'] },
    { group: 'Dữ liệu', items: ['PostgreSQL', 'Prisma'] },
    {
      group: 'Hạ tầng',
      items: ['Cloudflare Workers', 'Cloudflare R2', 'Render', 'Neon'],
    },
    {
      group: 'Bảo mật',
      items: ['Ed25519', 'Argon2id', 'TOTP/2FA', 'passkey (WebAuthn)', 'OpenID Connect'],
    },
  ],
  links: [{ label: 'contact@tsumind.com', href: 'mailto:contact@tsumind.com' }] as HoSoLienKet[],
} as const;
