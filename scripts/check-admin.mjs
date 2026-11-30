/* Run with a local dev server: node scripts/check-admin.mjs [base URL] */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const modelRoot = path.join(root, "app/admin/_components");
const modules = new Map();
let passed = 0;
const failures = [];

function loadModel(name) {
  const file = path.resolve(modelRoot, name.endsWith(".ts") ? name : `${name}.ts`);
  if (modules.has(file)) return modules.get(file).exports;
  const loaded = { exports: {} };
  modules.set(file, loaded);
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("module", "exports", "require", code)(loaded, loaded.exports, (request) => {
    if (!request.startsWith(".")) throw new Error(`Unexpected model dependency: ${request}`);
    return loadModel(path.resolve(path.dirname(file), request));
  });
  return loaded.exports;
}

async function check(name, run) {
  try { await run(); passed++; }
  catch (error) { failures.push({ name, error: error.message }); console.error(`FAIL ${name}: ${error.message}`); }
}

async function models() {
  const products = loadModel("seller-products-model");
  const orders = loadModel("seller-orders-model");
  const returns = loadModel("seller-returns-model");
  const product = products.sampleProducts()[0];
  const order = orders.sampleOrders[0];
  const item = returns.sampleReturns[0];
  const specialArgs = {
    parseOrderDetail: [order], parseShipment: [order], parseReturnInspection: [item],
    parseEditRecord: [product], parseCompliance: [product.id], parseInventory: [product.id],
    parseJewelleryDraft: [product.id], parsePricing: [product.id], parsePublishChoice: [product.id],
  };
  let parsers = 0;
  for (const file of fs.readdirSync(modelRoot).filter((name) => name.endsWith("-model.ts"))) {
    const model = loadModel(file);
    for (const [name, parse] of Object.entries(model)) {
      if (!/^parse/.test(name) || typeof parse !== "function" || ["parseStory", "parseHoldDraft"].includes(name)) continue;
      parsers++;
      for (const raw of ["", "invalid-json", "null", "[]", "{}", "42", '"text"', '{"productId":null}', '{"history":[null],"drafts":null}']) {
        await check(`${file}/${name} handles ${raw || "empty storage"}`, () => assert.doesNotThrow(() => parse(raw, ...(specialArgs[name] || []))));
      }
    }
  }
  console.log(`Checked malformed storage recovery in ${parsers} parsers.`);
  await check("Sample product, order and return IDs are unique", () => {
    for (const rows of [products.sampleProducts(), orders.sampleOrders, returns.sampleReturns]) assert.equal(new Set(rows.map((row) => row.id)).size, rows.length);
    assert.equal(products.sampleProducts().length, 128);
    assert.equal(orders.sampleOrders.length, 42);
    assert.equal(returns.sampleReturns.length, 24);
  });
  await check("Order filters and sorting preserve the source", () => {
    const before = JSON.stringify(orders.sampleOrders);
    assert.equal(orders.filterOrders(orders.sampleOrders, orders.defaultOrderFilters, "All").length, 42);
    assert.equal(orders.filterOrders(orders.sampleOrders, { ...orders.defaultOrderFilters, query: order.id }, "All").length, 1);
    assert.equal(JSON.stringify(orders.sampleOrders), before);
  });
  await check("Return filters and references", () => {
    assert.equal(returns.filterReturns(returns.sampleReturns, returns.defaultReturnFilters).length, 24);
    assert.equal(returns.filterReturns(returns.sampleReturns, { ...returns.defaultReturnFilters, query: item.id }).length, 1);
    assert.ok(returns.sampleReturns.every((entry) => orders.sampleOrders.some((source) => source.id === entry.orderId)));
  });
  await check("Stock adjustment cannot consume reserved inventory", () => {
    const inventory = loadModel("inventory-management-model");
    const row = { onHand: 10, reserved: 4, tracking: true };
    assert.ok(inventory.stockAdjustmentResult(row, "remove", "7").error);
    assert.ok(inventory.stockAdjustmentResult(row, "set", "3").error);
    assert.equal(inventory.stockAdjustmentResult(row, "remove", "6").onHand, 4);
    for (const quantity of ["-1", "1.5", "NaN", "Infinity", "1000001"]) assert.ok(inventory.stockAdjustmentResult(row, "add", quantity).error);
    assert.equal(row.onHand, 10);
  });
  await check("Variant generation respects the 100 variant limit", () => {
    const inventory = loadModel("product-inventory-model");
    const data = inventory.emptyInventory("test");
    assert.equal(inventory.optionCombinations(data.options).length, 45);
    const overflow = [{ id: "a", name: "A", values: Array.from({ length: 101 }, (_, index) => String(index)) }];
    assert.deepEqual(inventory.optionCombinations(overflow), []);
  });
  await check("Price precision and campaign dates", () => {
    const pricing = loadModel("product-pricing-model");
    assert.equal(pricing.moneyCents("12.34"), 1234);
    for (const invalid of ["-1", "1.001", "Infinity", "1e3", "10000001"]) assert.equal(pricing.moneyCents(invalid), null);
    assert.equal(pricing.localDateTime("2026-02-30T12:00"), null);
    const data = { ...pricing.emptyPricing("test"), price: "120", cost: "50", vatRate: 20 };
    assert.equal(pricing.pricingCalculations(data).net, 10000);
    assert.equal(pricing.pricingCalculations(data).profit, 5000);
    assert.deepEqual(pricing.pricingIssues(data), []);
    assert.ok(pricing.pricingIssues({ ...data, discountEnabled: true, discountPrice: "120", start: "2026-10-26T12:00", end: "2026-10-25T12:00" }).length >= 2);
    assert.equal(pricing.parsePricing(JSON.stringify(data), "another-product").price, "");
  });
  await check("Actual document upload validation", () => {
    const { shipmentFileIssue } = loadModel("prepare-shipment-model");
    assert.equal(shipmentFileIssue({ name: "invoice.pdf", type: "application/pdf", size: 1024 }, "invoice"), "");
    for (const file of [{ name: "empty.pdf", type: "application/pdf", size: 0 }, { name: "big.pdf", type: "application/pdf", size: 11 * 1024 * 1024 }, { name: "wrong.exe", type: "application/pdf", size: 10 }]) assert.ok(shipmentFileIssue(file, "invoice"));
  });
  await check("Account password validation", () => {
    const { passwordIssues } = loadModel("settings-security-model");
    assert.deepEqual(passwordIssues("OldPassword1", "NewPassword2", "NewPassword2"), []);
    assert.ok(passwordIssues("", "short", "different").length >= 3);
    assert.ok(passwordIssues("OldPassword1", "OldPassword1", "OldPassword1").length);
  });
  await check("Objections require explanation, evidence and confirmation", () => {
    const model = loadModel("product-ip-objection-model");
    assert.equal(model.ipObjectionIssues(model.parseIpObjection(""), []).length, 5);
    const files = model.ipEvidence.filter((entry) => entry.required);
    assert.deepEqual(model.ipObjectionIssues({ reason: "Authorized original design.", note: "", confirmed: true }, files), []);
  });
  await check("Public store legal data keeps automatic disclosure enabled", () => {
    const { parseStoreProfile } = loadModel("store-brand-profile-model");
    assert.equal(parseStoreProfile('{"disclosure":false}').disclosure, true);
  });
  await check("Support drafts do not become submitted cases", () => {
    const model = loadModel("support-notices-model");
    const counts = model.supportCounts(model.sampleSupportCases);
    assert.equal(counts.All, 12);
    assert.equal(counts.Open, 3);
    assert.equal(counts.Closed, 9);
    assert.ok(model.supportCaseIssues({ title: "", category: "invalid", priority: "invalid", message: "" }).length === 4);
  });
}

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(path.join(directory, entry.name)) : [path.join(directory, entry.name)]);
}

async function routes() {
  const base = process.argv[2] || "http://localhost:3000";
  const pages = walk(path.join(root, "app/admin")).filter((file) => path.basename(file) === "page.tsx").map((file) => `/${path.relative(path.join(root, "app"), path.dirname(file)).split(path.sep).filter((part) => !part.startsWith("(")).join("/")}`.replace("[productId]", "sample-1").replace("[orderId]", "SDR-10472").replace("[returnId]", "RTR-10024"));
  const urls = [...pages, ...["notices", "applications", "agreements"].map((section) => `/admin/support?section=${section}`)];
  const links = new Set();
  const assets = new Set();
  async function get(url) { return fetch(new URL(url, base), { signal: AbortSignal.timeout(90000) }); }
  for (const url of urls) await check(`GET ${url}`, async () => {
    const response = await get(url);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.ok(!html.includes("data-next-error-message") && !html.includes("NEXT_HTTP_ERROR_FALLBACK;500"));
    assert.ok(html.includes("AdminInteractions-module__"), "Shared admin layout missing");
    for (const match of html.matchAll(/href="([^"#]+)"/g)) if (match[1].startsWith("/admin")) links.add(match[1].replaceAll("&amp;", "&"));
    for (const match of html.matchAll(/(?:src|href)="([^" ]+)"/g)) if (match[1].startsWith("/_next/static/") && !match[1].endsWith(".js")) assets.add(match[1].replaceAll("&amp;", "&"));
  });
  for (const url of links) if (!urls.includes(url)) await check(`Internal link ${url}`, async () => assert.equal((await get(url)).status, 200));
  for (const url of assets) await check(`Asset ${url}`, async () => assert.equal((await get(url)).status, 200));
  for (const version of ["current", "previous"]) await check(`Agreement PDF ${version}`, async () => {
    const response = await get(`/admin/settings/agreement/document?version=${version}`);
    assert.equal(response.status, 200);
    assert.ok(response.headers.get("content-type").includes("application/pdf"));
    assert.ok((await response.text()).startsWith("%PDF-"));
  });
  console.log(`Checked ${urls.length} pages, ${links.size} internal links and ${assets.size} static assets.`);
}

(async () => {
  await models();
  await routes();
  console.log(JSON.stringify({ passed, failures }, null, 2));
  if (failures.length) process.exitCode = 1;
})().catch((error) => { console.error(error); process.exitCode = 1; });
