import React, { useCallback, useState } from 'react';
import { useSession } from 'next-auth/react';
import { RecordFooter } from '@tsumind/ui';
import type { PageMeta } from '@tsumind/types';

import { useUrlPaging, useUrlPagingSync } from '../../../frontend-main/lib/useUrlPaging';
import {
  SecurityEventList,
  type SecurityEvent,
} from '../../../frontend-main/components/SecurityEventList';
import { useLoader } from '../../../frontend-main/lib/useLoader';
import SettingsLayout, { Section } from '../../components/SettingsLayout';
import { post } from '../../lib/accountApi';

/** Hoạt động (TDD v2 mục 10.2, ST-05): nhật ký sự kiện bảo mật của chính mình, mới nhất trước. */
export default function ActivityPage() {
  const { status } = useSession();
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const paging = useUrlPaging('settings-security-events');
  const { page, setPage, pageSize, setPageSize, meta } = paging;
  useUrlPagingSync([paging]);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!paging.ready) return;
      setLoading(true);
      const { ok, data } = await post('security/events', { page, page_size: pageSize });
      if (signal?.aborted) return;
      setLoading(false);
      if (!ok) return;
      const body = data as unknown as { data?: SecurityEvent[]; meta?: PageMeta };
      if (Array.isArray(body?.data)) setEvents(body.data);
      if (body?.meta) paging.setMeta(body.meta);
    },
    // `paging` cố ý không nằm trong deps: nó là object mới mỗi lần dựng.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page, pageSize, paging.ready]
  );
  useLoader(load, status === 'authenticated');

  return (
    <SettingsLayout
      active="activity"
      title="Hoạt động"
      description="Thấy hoạt động lạ thì đổi mật khẩu ngay - nó sẽ đăng xuất mọi thiết bị khác."
    >
      <Section
        title="Sự kiện bảo mật"
        hint="Đăng nhập, đổi mật khẩu/email, 2FA, passkey của tài khoản này."
      >
        <SecurityEventList events={events} />
        <RecordFooter
          meta={meta}
          pageSize={pageSize}
          loading={loading}
          label="sự kiện"
          onPageSize={(size, nextPage) => {
            setPageSize(size);
            setPage(nextPage);
          }}
          onPage={setPage}
        />
      </Section>
    </SettingsLayout>
  );
}
