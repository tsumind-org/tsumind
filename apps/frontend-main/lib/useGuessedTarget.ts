import { useSyncExternalStore } from 'react';
import { guessInstallTarget } from '@tsumind/ui';
import type { InstallTarget } from '@tsumind/ui';

// Đích cài đoán theo User-Agent (TDD v2 mục 7.3-7.4; KHÔNG đọc User-Agent Client Hints). Máy chủ và lượt hydrat
// luôn ra "windows" (đích chính theo ADR-0009), trình duyệt đổi sau hydrat qua `useSyncExternalStore` - không lệch
// hydrat, không setState trong effect. Dùng chung cho `/install` và `/apps/[slug]`.
const noop = () => () => {};

export const useGuessedTarget = () =>
  useSyncExternalStore<InstallTarget>(
    noop,
    () => guessInstallTarget(navigator.userAgent),
    () => 'windows'
  );
