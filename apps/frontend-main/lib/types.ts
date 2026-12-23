// Hình dạng dữ liệu mà các service trả về, nhìn từ phía app.
//
// Đây là HỢP ĐỒNG ĐỌC, không phải bản sao schema Prisma: chỉ khai những trường
// app thực sự dùng tới. Service thêm trường mới thì file này không cần đổi;
// service ĐỔI hoặc BỎ một trường đang được khai ở đây thì trang dùng nó thành
// lỗi biên dịch - đúng lúc cần biết.
//
// Trước đây mọi thứ đi qua `getJSON()` đều là `any`, nên một lần đổi tên trường
// ở service chỉ lộ ra dưới dạng "undefined" hiện trên trang thật.

export type Author = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
};

/** Nền tảng của một bản phát hành. Khớp enum `ReleasePlatform` của Prisma. */
export type ReleasePlatform = 'ANDROID' | 'WINDOWS' | 'MACOS' | 'LINUX' | 'WEB' | 'SOURCE';

export type ReleaseChannel = 'STABLE' | 'BETA' | 'ALPHA';

/**
 * Một bản phát hành tải về được, ở dạng mà API công khai trả ra.
 *
 * ⚠️ KHÔNG có `storageKey` ở đây, và đó là CỐ Ý: khoá object trong R2 không bao
 * giờ ra khỏi content-service. Đường tải đối ngoại duy nhất là `downloadPath`
 * (đi qua route đếm) hoặc `externalUrl` (nền tảng WEB/SOURCE). Thêm `storageKey`
 * vào đây là mời người ta gọi thẳng bucket và vô hiệu hoá bộ đếm.
 */
export type ProjectRelease = {
  id: string;
  version: string;
  channel: ReleaseChannel;
  platform: ReleasePlatform;
  arch?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  /** Thập lục phân 64 ký tự. Người tải đối chiếu bằng `sha256sum`. */
  sha256?: string | null;
  /** Ed25519 base64url của `sha256`. Kiểm bằng khoá công khai ở JWKS. */
  signature?: string | null;
  signingKid?: string | null;
  releaseNotesMd?: string;
  minOsVersion?: string | null;
  downloadCount?: number;
  publishedAt?: string | null;
  externalUrl?: string | null;
  /** Đường tải qua route đếm. Null khi bản này không có tệp (WEB/SOURCE). */
  downloadPath?: string | null;
};

/** Một dự án kèm toàn bộ bản phát hành của nó - hình dạng của `GET /api/releases`. */
export type ProjectWithReleases = {
  project: Project;
  releases: ProjectRelease[];
};

export type Project = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  kind: string;
  status: string;
  version?: string | null;
  releasedAt?: string | null;
  license?: string | null;
  copyrightStatus?: string | null;
  copyrightNo?: string | null;
  copyrightAt?: string | null;
  copyrightOwner?: string | null;
  repoUrl?: string | null;
  homepageUrl?: string | null;
  downloadUrl?: string | null;
  descriptionMd?: string | null;
  featured?: boolean;
  published?: boolean;
  sortOrder?: number;
};

/// Hồ sơ CÔNG KHAI (Phase TEAM). Không có email, vai trò hay id - chỉ trường người dùng chủ động bật.
export type PublicProfile = {
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  website: string | null;
  /// Tên đăng nhập GitHub do OAuth xác minh (không tự khai); null nếu chưa liên kết.
  github: string | null;
  /// Repo hệ sinh thái `<owner>/<tên>` mà liên kết GitHub đã xác minh (theo ID số) đã đóng góp - máy chủ suy ra.
  repos: string[];
};
