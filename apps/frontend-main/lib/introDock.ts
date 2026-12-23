/**
 * Phần tính toán thuần của khối giới thiệu trang chủ (`components/HomeIntro.tsx`) - tách riêng để có test.
 */

export type Box = { x: number; y: number; w: number; h: number };

/** Vị trí chữ TSUMIND trên emblem header (đo trên ảnh master: rộng ~78% cạnh, tâm 49% ngang / 74% dọc). */
const WORD_ON_EMBLEM = { width: 0.78, cx: 0.49, cy: 0.74 };

/** Khung đích của chữ TSUMIND khi emblem header chiếm khung `logo`; `ratio` = rộng / cao của ảnh chữ. */
export function wordTarget(logo: Box, ratio: number): Box {
  const w = logo.w * WORD_ON_EMBLEM.width;
  const h = w / ratio;
  return {
    x: logo.x + logo.w * WORD_ON_EMBLEM.cx - w / 2,
    y: logo.y + logo.h * WORD_ON_EMBLEM.cy - h / 2,
    w,
    h,
  };
}

/** Phép dời + thu nhỏ đưa khung `from` về khung `to` (gốc biến đổi ở góc trên trái). */
export function flight(from: Box, to: Box): { tx: number; ty: number; scale: number } {
  return { tx: to.x - from.x, ty: to.y - from.y, scale: from.w > 0 ? to.w / from.w : 1 };
}

/**
 * Hai ngưỡng cuộn (px): thu vào header khi qua `dock`, phóng ra lại khi về dưới `undock`. Hai số KHÁC nhau để
 * ngón tay rung quanh một điểm không làm logo bật tắt liên tục. `gap` = khoảng từ đáy chữ TSUMIND tới đáy khối:
 * khối đủ cao thì ngưỡng nhỏ hơn khoảng đó, nên phần "Sản phẩm" không trượt đè lên logo đang ghim.
 */
export function thresholds(gap: number): { dock: number; undock: number } {
  const dock = Math.min(64, Math.max(24, gap * 0.4));
  return { dock, undock: dock / 2 };
}

// Khối co thế nào khi logo vào header. `open` = chiều cao lúc mở, `rest` = chiều cao tối thiểu khi co.
// Còn nhìn thấy khối ⇒ co đúng tới quãng đã cuộn (`y + rest`), nên phần "Sản phẩm" dừng NGAY DƯỚI header chứ không
// chui vào dưới nó. Đã cuộn qua hết khối (kéo thanh cuộn, phím End) ⇒ co hết và trả `shift` để trừ vào vị trí cuộn,
// nội dung đang đọc đứng yên.
export function collapse(
  y: number,
  open: number,
  rest: number,
  slack: number
): { height: number; shift: number } {
  if (y >= open + slack) return { height: rest, shift: open - rest };
  return { height: Math.min(open, Math.max(0, y) + rest), shift: 0 };
}

/** Trạng thái kế tiếp theo vị trí cuộn (có trễ giữa hai ngưỡng). */
export function nextDocked(
  docked: boolean,
  y: number,
  at: { dock: number; undock: number }
): boolean {
  return docked ? y > at.undock : y > at.dock;
}

/**
 * Giữ trang đứng yên một lần cho MỖI lượt thu vào, khi phần "Sản phẩm" vừa lên sát header (chủ dự án 17/12/2026: lăn một hơi dài thì cả
 * lưới thẻ trôi mất). `quiet` = im bao lâu thì coi như đã dừng (nhấc ngón lăn đợt kế mất 200-400 ms); `min` đủ cho
 * khối co xong (480 ms); `max` là trần: người cố tình lăn tiếp không bị giữ lâu hơn; `tick` = nhịp kiểm.
 */
export const HOLD = { quiet: 400, min: 520, max: 1800, tick: 40 };

/**
 * Quãng im cộng dồn sau một nhịp, mỗi nhịp tối đa 2 `tick`. Máy khựng 500 ms thì các nấc lăn đang xếp hàng, chưa giao
 * cho trang: tính cả 500 ms là "đã dừng tay" thì thả sớm và cả chùm nấc đó cuộn một lượt (đo 17/12/2026).
 */
export function idleAfter(idle: number, elapsed: number, moved: boolean): number {
  return moved ? 0 : idle + Math.min(elapsed, HOLD.tick * 2);
}

/** Đã tới lúc thả trang chưa. */
export function holdDone(held: number, idle: number): boolean {
  return held >= HOLD.max || (held >= HOLD.min && idle >= HOLD.quiet);
}

/** Chỉ giữ khi đang lăn/vuốt XUỐNG: bấm neo, kéo thanh cuộn, phím End, khôi phục vị trí thì không. */
export function shouldHold(used: boolean, sinceInput: number): boolean {
  return !used && sinceInput < HOLD.quiet;
}
