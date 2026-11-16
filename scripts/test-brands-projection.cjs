const assert = require('node:assert/strict')
const test = require('node:test')
const { DirectoryError, projectBrands } = require('../lib/brands/projection.ts')

test('only stable ID and named brand cross the public boundary', () => {
  const rows = [
    { id: 3, brandName: '  B Brand  ', fullName: 'Private Person', brandEmail: 'private@example.test', finCode: 'private' },
    { id: 2, brandName: 'A Brand', brandVOEN: 'private', fatherName: 'private', brandPhone: 'private' },
    { id: 3, brandName: 'Duplicate ID' },
    { id: 4, brandName: null, fullName: 'Must not become brand name' },
    { id: 5, brandName: '   ' },
    { id: null, brandName: 'No stable ID' },
  ]
  assert.deepEqual(projectBrands(rows), [
    { id: 2, name: 'A Brand' },
    { id: 3, name: 'B Brand' },
  ])
  assert.equal(JSON.stringify(projectBrands(rows)).includes('private'), false)
})

test('empty directory and source failure stay distinct', () => {
  assert.deepEqual(projectBrands([{ id: 1, brandName: null }]), [])
  assert.throws(() => projectBrands({ sellers: [] }), (error) => error instanceof DirectoryError && error.code === 'source')
})
