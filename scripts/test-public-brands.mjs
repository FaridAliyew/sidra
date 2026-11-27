import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import test from 'node:test'
import ts from 'typescript'
function load(file, imports = {}) {
  const scope = { exports: {} }
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, {
    module: scope, exports: scope.exports, URL, require: key => { if (!Object.hasOwn(imports, key)) throw Error(key); return imports[key] },
  })
  return scope.exports
}
const projection = load('lib/brands/projection.ts')
const page = (brands, number = 0, total = brands.length) => ({ brands, totalElements: total, totalPages: Math.ceil(total / 60), page: number, size: 60 })
function directory(read) { return load('lib/brands/directory.ts', { 'server-only': {}, '@/lib/api/http': { apiRequest: read }, './projection': projection }) }
test('public brand projection exposes only its actual ID and name, without seller identity or private fields', () => {
  const result = projection.projectPublicBrandPage(page([{ id: 91, name: ' Actual Brand ', sellerId: 4, email: 'private@example.test', slug: 'actual' }]), 0)
  assert.equal(JSON.stringify(result.brands), JSON.stringify([{ id: 91, name: 'Actual Brand' }]))
})
test('public empty response is valid; malformed data, duplicates and invalid IDs are failures', () => {
  assert.equal(projection.projectPublicBrandPage(page([]), 0).brands.length, 0)
  for (const value of [null, { brands: [] }, page([{ id: 0, name: 'Bad' }]), page([{ id: 1, name: ' ' }]), page([{ id: 2, name: 'A' }, { id: 2, name: 'B' }]), { ...page([]), page: 9 }, { ...page([]), totalPages: 1 }]) assert.throws(() => projection.projectPublicBrandPage(value, 0))
})
test('all directory pages come only from the unauthenticated public user API', async () => {
  const calls = [], first = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, name: `Brand ${i}` }))
  const api = directory(async request => { calls.push(request); return request.query.page === 0 ? page(first, 0, 61) : page([{ id: 100, name: 'Last Brand' }], 1, 61) })
  assert.equal((await api.getPublicBrands()).length, 61)
  assert.equal(calls.length, 2)
  for (const call of calls) { assert.equal(call.service, 'user'); assert.equal(call.method, 'GET'); assert.equal(call.path, '/api/v1/brands'); assert.equal(call.bearerToken, undefined) }
})
test('partial, changing and failed directory pages never become a successful incomplete list', async () => {
  for (const read of [async () => page([{ id: 1, name: 'Only one' }], 0, 2), async () => { throw Error('Unavailable') }, async request => request.query.page === 0 ? page([{ id: 1, name: 'One' }], 0, 61) : page([], 1, 0)]) {
    await assert.rejects(directory(read).getPublicBrands(), error => error.code === 'source')
  }
})

test('featured cards use actual public metadata, never fabricated badges, filters or sample pictures', () => {
  const result = projection.projectPublicBrandPage(page([{id:71,name:'Actual',featured:true,description:'Actual description',coverImageUrl:'https://cdn.example.test/actual.png',price:1234,region:'Invented',badge:'Trending',email:'private@example.test'}]),0).brands[0]
  assert.equal(result.featured,true);assert.equal(result.image,'https://cdn.example.test/actual.png');assert.equal(result.description,'Actual description')
  for(const key of ['price','region','badge','email'])assert.equal(Object.hasOwn(result,key),false)
  const unsafe=projection.projectPublicBrandPage(page([{id:72,name:'Other',coverImageUrl:'javascript:alert(1)'}]),0).brands[0]
  assert.equal(unsafe.image,undefined);assert.equal(unsafe.featured,undefined)
})
