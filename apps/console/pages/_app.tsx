import '../styles/globals.css';
import type { AppProps } from 'next/app';

import { RoleGate } from '../components/RoleGate';
import { installSanitizer } from '../lib/sanitize';
import { ViewerProvider } from '../lib/session';
import type { Viewer } from '../lib/server';

// Gắn bộ lọc của chính sách Trusted Types TRƯỚC khi trang nào vẽ (nạp module là chạy).
installSanitizer();

// Không có SessionProvider: phiên đọc ở máy chủ cho từng trang (getServerSideProps, lib/ssr.ts).
// `RoleGate` gác MỌI trang theo bảng khu `lib/areas.ts` - thiếu quyền thì trang con không được gắn (AD-01).
export default function App({ Component, pageProps, router }: AppProps<{ viewer?: Viewer }>) {
  return (
    <ViewerProvider viewer={pageProps.viewer ?? null}>
      <RoleGate pathname={router.pathname}>
        <Component {...pageProps} />
      </RoleGate>
    </ViewerProvider>
  );
}
