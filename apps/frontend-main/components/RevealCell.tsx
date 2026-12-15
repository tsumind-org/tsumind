import React from 'react';

/**
 * Ô lưới hiện dần khi cuộn (Phase ECO-b) - bọc MỘT thẻ.
 *
 * `className` ở đây là HẰNG SỐ, và phải giữ như vậy. `useScrollReveal` gắn `is-in` bằng `classList`, còn
 * React GHI ĐÈ cả thuộc tính `class` mỗi khi chuỗi `className` đổi ⇒ `is-in` mất, ô đã unobserve nên về
 * `opacity: 0` VĨNH VIỄN. Hai cách đã làm hỏng đúng như vậy (đo 15/12/2026 trên /apps):
 *  - đặt `reveal` thẳng lên thẻ: viền thẻ đổi khi được chọn ⇒ thẻ biến mất ngay dưới con trỏ;
 *  - bậc thang `reveal-${index % 3}`: đổi bộ lọc làm đổi vị trí ⇒ thẻ TsuContact kẹt ở opacity 0.
 * Bậc thang trễ theo cột vì thế làm bằng CSS `:nth-child` (`.tsu-reveal-cell` ở globals.css).
 * `grid` một ô ⇒ thẻ con giãn đủ cao như cũ. `test/sitePattern.test.ts` canh.
 */
export default function RevealCell({ children }: { children: React.ReactNode }) {
  return <div className="reveal tsu-reveal-cell grid min-w-0">{children}</div>;
}
