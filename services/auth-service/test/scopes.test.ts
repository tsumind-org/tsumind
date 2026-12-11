// UIF1: scope `tsumind.*` song song `tsudev.*` tới TM11 - cùng quyền, không cần sửa bảng OAuthClient.
import { CUSTOM_SCOPES, XD_SCOPES, expandClientScopes, hasScope } from '../src/scopes'

test('discovery công bố cả hai tên, tên mới trước', () => {
  expect(CUSTOM_SCOPES).toEqual(['tsumind.xd', 'tsudev.xd'])
})

test('client cấp tên cũ xin được tên mới và ngược lại; scope khác giữ nguyên', () => {
  expect(expandClientScopes(['profile', 'tsudev.xd'])).toEqual([
    'profile',
    'tsudev.xd',
    'tsumind.xd',
  ])
  expect(expandClientScopes(['tsumind.xd'])).toEqual(['tsumind.xd', 'tsudev.xd'])
  expect(expandClientScopes(['tsudev.xd', 'tsumind.xd'])).toEqual(['tsudev.xd', 'tsumind.xd'])
  expect(expandClientScopes([])).toEqual([])
})

test('scope đã gỡ (entitlements của Pro) không được công bố và không thuộc quyền nào', () => {
  expect(CUSTOM_SCOPES).not.toContain('tsumind.entitlements')
  expect(hasScope(['tsumind.entitlements', 'tsudev.entitlements'], XD_SCOPES)).toBe(false)
})
