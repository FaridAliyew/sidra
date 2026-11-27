import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import test from 'node:test'

const require = createRequire(import.meta.url), ts = require('typescript')
function load(file, imports = {}) {
  const scope = { exports: {} }
  const code = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  vm.runInNewContext(code, { module: scope, exports: scope.exports, URL, require: key => {
    if (!Object.hasOwn(imports, key)) throw Error('Unexpected import ' + key)
    return imports[key]
  } })
  return scope.exports
}
const request = load('lib/seller-workspace/listing-request.ts')
const fields = { name: 'Edited actual name', description: 'Actual description', originalPrice: '90', gender: 'UNISEX', categoryId: '5', subCategoryId: '9' }
const directory = { categories: [{ id: 5 }, { id: 6 }], subcategories: [{ id: 9, categoryId: 5 }, { id: 10, categoryId: 6 }] }
function environment() {
  const calls = [], state = { listing: { id: 42, sellerId: 7, name: 'Old actual name', description: 'Actual description', originalPrice: 65,
    categoryId: 5, subCategoryId: 9, gender: null, jewellery: false, brand: 'Fresh server brand', media: [] }, failPersist: false }
  const api = load('lib/seller-workspace/canonical-editor.ts', { './listing-request': request, './client': {
    workspaceRequest: async (operation, params, body) => {
      calls.push({ operation, params: structuredClone(params), body: structuredClone(body) })
      if (operation === 'listing') return structuredClone(state.listing)
      if (operation === 'updateListing') {
        if (!state.failPersist) Object.assign(state.listing, body)
        return { ...structuredClone(state.listing), ...body }
      }
      throw Error('Unexpected operation ' + operation)
    },
  } })
  return { api, calls, state, writes: () => calls.filter(call => call.operation === 'updateListing') }
}
test('editor targets keep canonical and legacy identifiers separate and reject malformed namespaces', () => {
  const { api } = environment()
  assert.equal(api.productEditorTarget().source, 'create')
  assert.equal(api.productEditorTarget('42').source, 'legacy')
  assert.equal(api.productEditorTarget('listing-42').source, 'listing')
  assert.equal(api.productEditorTarget('listing-42').id, 42)
  for (const id of ['', '0', '00', 'listing-0', 'listing-042', 'listing--1', '../42', 'listing-42?other=1', '9007199254740992', 'listing-9007199254740992']) assert.equal(api.productEditorTarget(id).source, 'invalid')
})
test('canonical editing uses GET/PUT/GET on the canonical resource, with exact persisted fields', async () => {
  const env = environment()
  const result = await env.api.saveCanonicalEdit(7, 42, fields, [], directory)
  assert.equal(result.name, fields.name); assert.equal(result.originalPrice, 90)
  assert.equal(env.calls.map(call => call.operation).join(','), 'listing,updateListing,listing')
  assert.ok(env.calls.every(call => call.params.productId === 42))
  assert.equal(env.writes()[0].body.brand, 'Fresh server brand')
  assert.equal(env.writes()[0].body.jewellery, false)
  assert.equal(Object.hasOwn(env.writes()[0].body, 'gender'), false, 'Untouched UNISEX display default must not overwrite an absent server gender')
})
test('foreign and mismatched listings cannot authorize an edit', async () => {
  for (const patch of [{ sellerId: 8 }, { id: 43 }]) {
    const env = environment(); Object.assign(env.state.listing, patch)
    await assert.rejects(env.api.saveCanonicalEdit(7, 42, fields, [], directory), /could not be verified/)
    assert.equal(env.writes().length, 0)
  }
  const env = environment()
  await assert.rejects(env.api.readCanonicalEdit(7, 0))
  assert.equal(env.calls.length, 0)
})
test('category edits require the actual exact parent/child pair; untouched UI values do not overwrite server context', async () => {
  const env = environment()
  const body = env.api.canonicalEditBody(env.state.listing, { ...fields, categoryId: '6', subCategoryId: '10' }, [], directory)
  assert.equal(body.categoryId, 5); assert.equal(body.subCategoryId, 9)
  const changed = env.api.canonicalEditBody(env.state.listing, { ...fields, categoryId: '6', subCategoryId: '10' }, ['category'], directory)
  assert.equal(changed.categoryId, 6); assert.equal(changed.subCategoryId, 10)
  for (const patch of [{ categoryId: '', subCategoryId: '' }, { categoryId: '6', subCategoryId: '9' }, { categoryId: '999' }]) {
    await assert.rejects(env.api.saveCanonicalEdit(7, 42, { ...fields, ...patch }, ['category'], directory))
    assert.equal(env.writes().length, 0)
  }
})
test('explicit gender is validated; missing gender is preserved and cannot silently clear a provided value', () => {
  const env = environment()
  assert.equal(env.api.canonicalEditBody(env.state.listing, fields, ['gender'], directory).gender, 'UNISEX')
  assert.equal(Object.hasOwn(env.api.canonicalEditBody(env.state.listing, { ...fields, gender: '' }, ['gender'], directory), 'gender'), false)
  assert.throws(() => env.api.canonicalEditBody({ ...env.state.listing, gender: 'FEMALE' }, { ...fields, gender: '' }, ['gender'], directory))
})
test('zero and an empty optional description are sent faithfully; invalid prices stop before a PUT', async () => {
  const env = environment()
  const body = env.api.canonicalEditBody(env.state.listing, { ...fields, originalPrice: '0', description: '' }, [], directory)
  assert.equal(body.originalPrice, 0); assert.equal(body.description, '')
  for (const originalPrice of ['', '-1', 'NaN', '1e999']) {
    await assert.rejects(env.api.saveCanonicalEdit(7, 42, { ...fields, originalPrice }, [], directory))
    assert.equal(env.writes().length, 0)
  }
})
test('optimistic save responses without persistence are not reported as a saved edit', async () => {
  const env = environment(); env.state.failPersist = true
  await assert.rejects(env.api.saveCanonicalEdit(7, 42, fields, [], directory), /did not match on readback/)
  assert.equal(env.writes().length, 1)
})
test('unmapped choices remain actor-scoped local data and cannot hydrate core fields as server data', () => {
  const { api } = environment()
  assert.notEqual(api.canonicalEditorDraftKey(7, 42), api.canonicalEditorDraftKey(8, 42))
  const local = api.parseCanonicalEditorLocal(JSON.stringify({ name: 'Untrusted core name', discountedPrice: '40', specifications: [{ key: 'Actual key', value: 'Local value' }], pluses: [1, '2', 0], variants: [{ color: 'GOLD', sizes: [{ size: '7', stock: '2' }] }] }))
  assert.equal(local.discountedPrice, '40'); assert.equal(local.specifications.length, 1); assert.equal(local.pluses.length, 1)
  assert.equal(Object.hasOwn(local, 'name'), false)
  assert.equal(api.parseCanonicalEditorLocal('{"variants":null}'), null)
})
test('existing image references are displayed only as actual HTTP image URLs, without inventing upload references', () => {
  const { api } = environment()
  const urls = api.canonicalEditorImages({ media: [{ mediaType: 'IMAGE', mediaReference: 'https://example.test/actual.png' },
    { mediaType: 'VIDEO', mediaReference: 'https://example.test/video.mp4' }, { mediaType: 'IMAGE', mediaReference: 'private-file:123' }, { mediaType: 'IMAGE', mediaReference: 'javascript:alert(1)' }] })
  assert.equal(urls.length, 1); assert.equal(urls[0], 'https://example.test/actual.png')
})
