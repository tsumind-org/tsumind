// Route nâng bản kê bằng OIDC phải bị giới hạn TRƯỚC khi kiểm token: mỗi lượt kiểm tốn CPU và có thể gọi GitHub.
// Bằng chứng cho RC-3 ở docs/THREAT_MODEL.md (CodeQL không nhận bộ giới hạn tự viết).
export {}
process.env.INTERNAL_IDENTITY_SECRET = 'khoa-test-du-dai-cho-hmac-256-bit!!'
process.env.INTERNAL_API_TOKEN = 'test-token'
process.env.RATE_LIMIT_VERSIONS_MAX = '3'

const request = require('supertest')
const oidc = require('../src/versionsRaiseOidc')
const { app } = require('../src/index')

afterAll(() => {
  delete process.env.RATE_LIMIT_VERSIONS_MAX
  delete process.env.INTERNAL_API_TOKEN
})

test('quá trần ⇒ 429 và KHÔNG kiểm token nữa, kể cả lưu lượng qua BFF', async () => {
  const kiem = jest.spyOn(oidc, 'checkRaiseOidc')
  const ma: number[] = []
  for (let i = 0; i < 6; i++) {
    const r = await request(app)
      .post('/api/pipeline/versions-oidc/tsudisk/github')
      .set({ 'x-internal-token': 'test-token', 'x-versions-oidc': 'a.b.c' })
      .send({})
    ma.push(r.status)
  }
  expect(ma).toEqual([401, 401, 401, 429, 429, 429])
  expect(kiem).toHaveBeenCalledTimes(3)
  kiem.mockRestore()
})
