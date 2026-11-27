import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import vm from 'node:vm'

const require = createRequire(import.meta.url)
const ts = require('typescript')
const scope = { exports: {} }
vm.runInNewContext(ts.transpileModule(readFileSync('lib/seller-workspace/operations.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { module: scope, exports: scope.exports })
const spec = JSON.parse(readFileSync('docs/openapi/integration-only-2026-11-19/seller.json', 'utf8'))
const used = new Set()
function add(name) {
  if (!name || used.has(name)) return
  if (!spec.components.schemas[name]) throw Error('Schema missing: ' + name)
  used.add(name)
  for (const match of JSON.stringify(spec.components.schemas[name]).matchAll(/#\/components\/schemas\/([^"\s]+)/g)) add(match[1])
}
for (const [name, operation] of Object.entries(scope.exports.workspaceOperations)) {
  const path = '/api/v1/seller-center/' + operation.path
  const actual = spec.paths[path]?.[operation.method.toLowerCase()]
  if (!actual) throw Error('Operation missing: ' + name + ' ' + path)
  const request = actual.requestBody?.content?.['application/json']?.schema?.$ref?.split('/').at(-1)
  if (request !== operation.request) throw Error('Request contract mismatch: ' + name)
  const response = actual.responses?.['200']?.content?.['*/*']?.schema
  const responseName = (operation.list ? response?.items : response)?.$ref?.split('/').at(-1)
  if (responseName !== operation.response) throw Error('Response contract mismatch: ' + name)
  add(operation.request)
  add(operation.response)
}
const schemas = Object.fromEntries([...used].sort().map(name => [name, spec.components.schemas[name]]))
writeFileSync('lib/seller-workspace/schemas.ts', '// Generated from seller-api.sidra.gold/v3/api-docs snapshot 2026-11-18. Run scripts/generate-seller-workspace-contracts.mjs.\nimport type { Schema } from \'./validation\'\nexport const workspaceSchemas: Record<string, Schema> = ' + JSON.stringify(schemas, null, 2) + '\n')
console.log(JSON.stringify({ operations: Object.keys(scope.exports.workspaceOperations).length, schemas: used.size }))
