// Bộ bắt lỗi CẤP TIẾN TRÌNH của backend gộp. Trước 24/12/2026 hai bộ này nằm nhờ trong storage-service và phủ cả tiến
// trình mà không ai biết; gỡ service đó mà không chuyển chúng thì mặc định của Node là MỘT promise bị bỏ quên giết luôn
// cả content lẫn đăng nhập.
type Proc = Pick<NodeJS.Process, 'on'>

const chiTiet = (e: unknown): unknown => (e instanceof Error ? e.stack || e.message : e)

export function installProcessGuards(
  proc: Proc = process,
  exit: (code: number) => void = (code) => process.exit(code)
): void {
  // Một lời hứa hỏng chỉ thuộc về một request: ghi log, tiến trình chạy tiếp.
  proc.on('unhandledRejection', (reason) => {
    console.error('[bundle] unhandledRejection', chiTiet(reason))
  })
  // Ngoại lệ đồng bộ không ai bắt: trạng thái không còn tin được (gồm lỗi `listen` mà index.ts cố ý ném). Chết ồn ào để
  // Render dựng lại; bản cũ nuốt lỗi này nên tiến trình có thể sống mà không nghe cổng nào.
  proc.on('uncaughtException', (err) => {
    console.error('[bundle] uncaughtException', chiTiet(err))
    exit(1)
  })
}
