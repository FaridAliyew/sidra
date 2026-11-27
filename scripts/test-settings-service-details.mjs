import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import test from 'node:test'
const scope = { exports: {} }
const code = ts.transpileModule(fs.readFileSync('app/admin/_components/settings-service-details.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
vm.runInNewContext(code, { module: scope, exports: scope.exports })
const api = scope.exports
test('failed or pending service reads never become an empty confirmed history', () => {
  assert.equal(api.settingsPrivacyHistory([], false, 'Denied'), 'Denied')
  assert.match(api.settingsSupportHistory(null, true, '', ''), /Loading/)
  assert.match(api.settingsRestrictionDetails(null, false, ''), /unavailable/)
})
test('actual support cases stay separate from an unsubmitted local draft', () => {
  const value = api.settingsSupportHistory([{ caseNumber: 'CASE-7', channel: 'SUPPORT_CASE', subject: 'Actual question', status: 'OPEN', updatedAt: '2026-11-21T10:00:00Z' }], false, '', 'Unsent text')
  assert.match(value, /CASE-7.*SUPPORT_CASE.*OPEN/)
  assert.match(value, /Local draft \(not submitted\):\nUnsent text/)
  assert.doesNotMatch(value, /Acknowledged|CLOSED/)
})
test('privacy types and lifecycle are displayed without claiming deletion or creating an audit log', () => {
  const value = api.settingsPrivacyHistory([{ id: 12, requestType: 'DELETION', status: 'OPEN', requestNote: 'Actual note' }], false, '')
  assert.match(value, /Request #12.*DELETION.*OPEN/)
  assert.doesNotMatch(value, /FULFILLED|deleted successfully/)
  assert.match(api.settingsPrivacyHistory([], false, ''), /not a security audit log/)
})
test('restriction reason and lifecycle come only from the service', () => {
  assert.match(api.settingsRestrictionDetails([{ caseNumber: 'R-2', status: 'REACTIVATED', reasonCode: 'OTHER', reasonText: 'Actual reason' }], false, ''), /R-2.*REACTIVATED.*OTHER: Actual reason/)
  assert.equal(api.settingsRestrictionDetails([], false, ''), 'No account restrictions returned by the service.')
  assert.match(api.settingsPrivacyHistory([null, { id: -1 }], false, ''), /#Unavailable/)
})
