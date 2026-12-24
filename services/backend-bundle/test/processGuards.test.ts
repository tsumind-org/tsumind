import { EventEmitter } from 'events'
import { readFileSync } from 'fs'
import { join } from 'path'
import { installProcessGuards } from '../src/processGuards'

describe('bộ bắt lỗi cấp tiến trình', () => {
  const proc = new EventEmitter()
  const exit = jest.fn()
  let log: jest.SpyInstance

  beforeAll(() => {
    log = jest.spyOn(console, 'error').mockImplementation(() => {})
    installProcessGuards(proc as unknown as NodeJS.Process, exit)
  })
  beforeEach(() => {
    exit.mockClear()
    log.mockClear()
  })
  afterAll(() => log.mockRestore())

  test('unhandledRejection: ghi log, KHÔNG thoát', () => {
    proc.emit('unhandledRejection', new Error('hong'))
    expect(log).toHaveBeenCalledTimes(1)
    expect(exit).not.toHaveBeenCalled()
  })

  test('uncaughtException: ghi log rồi thoát 1', () => {
    proc.emit('uncaughtException', new Error('hong'))
    expect(log).toHaveBeenCalledTimes(1)
    expect(exit).toHaveBeenCalledWith(1)
  })

  test('index.ts lắp bộ bắt lỗi TRƯỚC khi khởi động', () => {
    const src = readFileSync(join(__dirname, '..', 'src', 'index.ts'), 'utf8')
    const lap = src.indexOf('  installProcessGuards()')
    expect(lap).toBeGreaterThan(0)
    expect(lap).toBeLessThan(src.indexOf('  startServer().catch('))
  })
})
