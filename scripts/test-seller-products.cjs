const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')

const source = fs.readFileSync('lib/seller-products/product.ts', 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const moduleScope = { exports: {} }
const colors = ['GOLD', 'SILVER']
const genders = ['MALE', 'FEMALE', 'UNISEX']
vm.runInNewContext(compiled, { module: moduleScope, exports: moduleScope.exports, require: () => ({ sellerColors: colors, sellerGenders: genders }), FormData, Blob, File, JSON, Number, Object, Array, String })
const { positiveId, ownsProduct, parseProductRequest, productDetailMatches, productMultipart } = moduleScope.exports

assert.equal(positiveId('42'), 42)
for (const invalid of ['0','-1','1.2','1abc','9007199254740992']) assert.equal(positiveId(invalid), null)
assert.equal(ownsProduct({ productId: 42, sellerId: 6 }, 6, 42), true)
assert.equal(ownsProduct({ productId: 42, sellerId: 7 }, 6, 42), false)
assert.equal(ownsProduct({ productId: 43, sellerId: 6 }, 6, 42), false)

const request = { name: 'Ring', originalPrice: 15, discountedPrice: 12, subCategoryId: 3, gender: 'UNISEX', description: '', colorAndSizeRequests: [{ color: 'GOLD', photoCount: 1, stock: 5, sizeStockMap: { '7': 2, '8': 3 } }] }
assert.equal(parseProductRequest(JSON.stringify(request)).name, 'Ring')
assert.equal(parseProductRequest(JSON.stringify({ ...request, colorAndSizeRequests: [{ ...request.colorAndSizeRequests[0], stock: 4 }] })), null)
assert.equal(parseProductRequest(JSON.stringify({ ...request, sellerId: 7 })), null)
assert.equal(parseProductRequest(JSON.stringify({ ...request, colorAndSizeRequests: [{ ...request.colorAndSizeRequests[0], color: 'UNSUPPORTED' }] })), null)
const full = { ...request, pluses: [1, 2], specifications: { material: 'gold', stone: 'ruby' } }
assert.equal(parseProductRequest(JSON.stringify(full)).pluses.length, 2)
for (const invalid of [
  { ...full, pluses: [0] },
  { ...full, pluses: [1, 1] },
  { ...full, pluses: [1.5] },
  { ...full, pluses: ['1'] },
  { ...full, specifications: { material: 5 } },
  { ...full, specifications: { '': 'gold' } },
]) assert.equal(parseProductRequest(JSON.stringify(invalid)), null)
assert.equal(parseProductRequest(JSON.stringify({ name: 'Minimal' })).name, 'Minimal')

const detail = {
  productId: 42, sellerId: 6, productName: 'Ring', originalPrice: 15, discountPrice: 12,
  gender: 'UNISEX', description: '', colorAndSizes: [{ color: 'GOLD', photoCount: 1, stock: 5, sizeStockMap: { '7': 2, '8': 3 }, imageUrls: ['https://example.test/a.png'] }],
  pluses: [{ id: 2, header: 'Handmade' }, { id: 1, header: 'Gift box' }], specifications: { stone: 'ruby', material: 'gold' },
}
assert.equal(productDetailMatches(detail, full, 42, 6), true)
assert.equal(productDetailMatches({ ...detail, productName: 'Other' }, full, 42, 6), false)
assert.equal(productDetailMatches({ ...detail, sellerId: 7 }, full, 42, 6), false)
assert.equal(productDetailMatches({ ...detail, colorAndSizes: [{ ...detail.colorAndSizes[0], sizeStockMap: { '7': 1, '8': 4 } }] }, full, 42, 6), false)
assert.equal(productDetailMatches({ ...detail, specifications: { material: 'gold' } }, full, 42, 6), false)
const image = new File([new Uint8Array([1, 2, 3])], 'ring.png', { type: 'image/png' })
const create = productMultipart(request, [image], 'POST')
assert.equal(create.get('productRequest'), JSON.stringify(request))
assert.equal(create.get('request'), null)
assert.equal(create.getAll('images').length, 1)
const update = productMultipart(request, [image], 'PUT')
assert.equal(update.get('productRequest'), null)
assert.equal(update.get('request').type, 'application/json')
assert.equal(update.getAll('images').length, 1)
console.log('seller product adapter checks passed')
