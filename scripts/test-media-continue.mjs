import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'
import ts from 'typescript'
function evaluate(code, globals = {}) {
  const scope = { exports: {} }
  vm.runInNewContext(ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, { module: scope, exports: scope.exports, ...globals })
  return scope.exports
}
const model = evaluate(fs.readFileSync('app/admin/_components/product-media-model.ts', 'utf8'))
const images = views => views.map((view, i) => ({ id: String(i), kind: 'image', view, width: 500, height: 500 }))
test('five images with unassigned views identify missing views rather than claiming too few photos', () => {
  const result = model.mediaReadiness(images(Array(5).fill('Other')))
  assert.equal(result.ready, false)
  assert.equal(JSON.stringify(result.missing), JSON.stringify(['Front View (required)', 'Side View (required)', 'Macro / Close-up (required)']))
})
test('four images with the actual required views permit continue; video, 3D and recommended resolution are optional', () => {
  const result = model.mediaReadiness(images(['Front View', 'Side View', 'Macro / Close-up', 'Other']))
  assert.equal(result.ready, true); assert.equal(result.recommendations[1].ready, false)
  assert.equal(model.mediaReadiness(images(['Front View', 'Side View', 'Macro / Close-up'])).ready, false)
})
function handler({ ready = true, failedSave = false, preceding = true } = {}) {
  const source = fs.readFileSync('app/admin/_components/ProductMedia.tsx', 'utf8')
  const ast = ts.createSourceFile('ProductMedia.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let body
  function visit(node) { if (ts.isFunctionDeclaration(node) && node.name?.text === 'saveDraft') body = node.getText(ast); ts.forEachChild(node, visit) }
  visit(ast); assert.ok(body)
  const events = [], globals = { basic: { id: 'actual-draft' }, basicReady: preceding, initial: { detailsReady: preceding }, busy: false, saving: false, loaded: true,
    readiness: { ready, missing: ['Side View (required)'] }, generation: { current: 0 }, actor: { id: 7 }, items: [],
    setFeedback: message => events.push(['feedback', message]), setSaving: value => events.push(['saving', value]), setState: () => {},
    saveProductMedia: async () => { events.push(['saved']); if (failedSave) throw Error('Storage failed') },
    readLinkedMedia: () => { events.push(['metadata-read']); return new Promise(() => {}) }, router: { push: path => events.push(['navigation', path]) } }
  return { run: evaluate('export ' + body, globals).saveDraft, events }
}
test('Continue saves the actual local draft and navigates without waiting on optional service metadata', async () => {
  const e = handler(); await e.run(true)
  assert.ok(e.events.find(row => row[0] === 'saved'))
  assert.ok(e.events.find(row => row[0] === 'navigation' && row[1] === '/admin/products/new/variants-inventory'))
  assert.equal(e.events.some(row => row[0] === 'metadata-read'), false)
})
test('missing views, incomplete preceding steps and failed local persistence prevent navigation', async () => {
  for (const options of [{ ready: false }, { preceding: false }, { failedSave: true }]) {
    const e = handler(options); await e.run(true)
    assert.equal(e.events.some(row => row[0] === 'navigation'), false)
  }
  const e = handler({ ready: false }); await e.run(true)
  assert.match(e.events.find(row => row[0] === 'feedback')[1], /Side View.*Video and 3D models are optional/)
})
