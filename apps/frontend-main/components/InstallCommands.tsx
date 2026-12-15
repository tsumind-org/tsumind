import React from 'react';
import { CommandStrip, installCommands } from '@tsumind/ui';
import type { Installable } from '@tsumind/ui';

/**
 * Phần HIỆN của một lệnh: bước cài cuối cùng (sau `;` / `&&`), có "… " khi phía trước còn
 * bước thêm nguồn. Ô hẹp chỉ chứa ~30 ký tự - trước 13/11/2026 nó hiện phần ĐẦU
 * ("scoop bucket add <nguồn> h…"), giống hệt nhau giữa các app nên không đọc được gì.
 * Nút Chép vẫn chép NGUYÊN lệnh; `title` hiện nguyên lệnh khi rê chuột.
 */
export function visiblePart(cmd: string): string {
  const parts = cmd.split(/\s*(?:;|&&)\s*/);
  const last = parts[parts.length - 1] ?? cmd;
  return parts.length > 1 ? `… ${last}` : last;
}

/** Lệnh hiện ra đã tự nói tên kênh (winget/scoop/apt …) - khỏi lặp nhãn. */
function selfNamed(channel: string, cmd: string): boolean {
  const word = channel.toLowerCase();
  return visiblePart(cmd).replace(/^… /, '').startsWith(`${word} `);
}

/**
 * Khối "Cài bằng lệnh" trên thẻ app/game - mỗi kênh một dòng, có nút chép.
 * Chỉ kênh ĐÃ có gói thật (PACKAGING.md mục 8): `installCommands` lấy từ dữ liệu
 * ecosystem.ts, sản phẩm không có kênh nào thì khối này không vẽ gì.
 */
export default function InstallCommands({
  name,
  item,
  note,
}: {
  name: string;
  item: Installable;
  /** Ghi chú ngắn cạnh khối (vd. "Linux x86-64"). */
  note?: string;
}) {
  const cmds = installCommands(item);
  if (cmds.length === 0) return null;

  return (
    <div className="mt-4">
      {note && <p className="mb-2 text-xs text-fg-muted">{note}</p>}
      <ul className="space-y-2" aria-label={`Lệnh cài ${name}`}>
        {cmds.map(({ channel, cmd }) => (
          <li key={channel}>
            {/* Nhãn kênh bỏ khi lệnh tự nói tên kênh ("winget install …"). */}
            <CommandStrip
              cmd={cmd}
              display={visiblePart(cmd)}
              label={selfNamed(channel, cmd) ? undefined : channel}
              copyLabel={`Sao chép lệnh ${channel} cài ${name}`}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
