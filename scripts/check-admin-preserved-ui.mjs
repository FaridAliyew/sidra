// Read-only comparison with the user-approved integration-only baseline.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import ts from 'typescript'
const baseline = process.argv.find(value => value.startsWith('--baseline='))?.slice(11)
if (!baseline) throw Error('Pass the approved baseline directory with --baseline=')
const manifest = JSON.parse(readFileSync(path.join(baseline, 'manifest.json'), 'utf8'))
const frozen = manifest.files.filter(item => item.file.endsWith('.css') || /SellerOnboardingFrame\.tsx$|SettingsNavigation\.tsx$|\/layout\.tsx$/.test(item.file))
const changed = frozen.filter(item => createHash('sha256').update(readFileSync(item.file)).digest('hex') !== item.sha256).map(item => item.file)
function tree(file) {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const nodes = []
  function visit(node) {
    // Support message count is service data: compare the existing container and all other UI.
    // Baseline had three hard-coded sample articles; live rendering repeats the same message style.
    if (file.endsWith('SupportNotices.tsx') && ts.isJsxElement(node) && node.openingElement.attributes.properties.some(item => ts.isJsxAttribute(item) && item.name.getText(source) === 'className' && item.initializer?.getText(source) === '{styles.messages}')) {
      visit(node.openingElement); return
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) nodes.push({
      tag: node.tagName.getText(source),
      attributes: node.attributes.properties.filter(item => ts.isJsxAttribute(item) && ['className', 'disabled', 'href'].includes(item.name.getText(source)))
        .map(item => item.getText(source)),
    })
    ts.forEachChild(node, visit)
  }
  visit(source)
  return JSON.stringify(nodes)
}
const components = ['PrepareShipment.tsx', 'ReturnDetail.tsx', 'ProductIpObjection.tsx', 'ProductReviewSubmit.tsx', 'SellerProducts.tsx', 'LiveProductEditor.tsx', 'StoreBrandProfile.tsx', 'SellerApiProfilePanel.tsx', 'BusinessInformation.tsx', 'SettingsSecurity.tsx', 'FinancePayouts.tsx', 'SellerAgreement.tsx', 'SupportNotices.tsx', 'ReviewSubmit.tsx']
const structureChanges = components.filter(name => {
  const file = 'app/admin/_components/' + name
  return tree(file) !== tree(path.join(baseline, file))
})
const unrelated = execFileSync('git', ['diff', '--name-only', '--', 'app/brands', 'app/api/brands', 'components', 'context', 'app/globals.css', 'app/layout.tsx'], { encoding: 'utf8' }).trim()
const result = { checkedAtUtc: new Date().toISOString(), protectedFiles: frozen.length, changed,
  checkedComponentStructures: components, dataDrivenRegions: ['SupportNotices.tsx: existing styles.messages container; sample articles replaced with actual repeated messages'], structureChanges, unrelatedChanges: unrelated ? unrelated.split('\n') : [] }
writeFileSync('docs/admin-api-integration-only/ui-preservation-check.json', JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result, null, 2))
if (changed.length || structureChanges.length || unrelated) process.exitCode = 1
