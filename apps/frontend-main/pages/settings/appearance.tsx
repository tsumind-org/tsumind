import React from 'react';
import { Layout, ThemeToggle } from '@tsumind/ui';
import Seo from '../../components/Seo';

/**
 * Cài đặt → Giao diện (.standards DESIGN_SYSTEM.md mục 1.3, ADR-0030).
 *
 * Chỉ còn chế độ Sáng / Tối / Hệ thống, MIỄN PHÍ cho mọi người, cùng bộ chọn với chân trang.
 * Chủ đề màu Pro đã gỡ cùng gói Pro (ECO-e).
 */
export default function AppearanceSettings() {
  return (
    <Layout active="/settings">
      <Seo title="Giao diện" path="/settings/appearance" noindex />
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-semibold text-fg">Giao diện</h1>
        <p className="mt-1 text-sm text-fg-muted">Lựa chọn lưu trên trình duyệt này.</p>

        <section
          className="mt-6 rounded-lg border border-line bg-surface p-5"
          aria-labelledby="che-do"
        >
          <h2 id="che-do" className="text-base font-semibold text-fg">
            Chế độ
          </h2>
          <p className="mt-1 text-sm text-fg-secondary">
            Sáng, Tối hoặc đi theo cài đặt của máy (Hệ thống).
          </p>
          <div className="mt-3">
            <ThemeToggle />
          </div>
        </section>
      </div>
    </Layout>
  );
}
