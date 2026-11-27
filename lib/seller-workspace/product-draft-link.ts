'use client'

import { WorkspaceClientError, workspaceRequest } from './client'
import { listingBody, type ListingWriteSource } from './listing-request'

export type LinkedJewellery = { metal: 'GOLD' | 'SILVER' | 'PLATINUM' | 'PALLADIUM' | 'OTHER'; karat?: string; weightGrams: number; gemstone?: string; hallmark: string }
export type LinkedVariant = { id: number; productId?: number; name?: string; color?: string | null; sizeLabel?: string | null }
export type LinkedMedia = { id: number; productId?: number; variantId?: number | null; mediaReference?: string; mediaType?: 'IMAGE' | 'VIDEO'; sortOrder?: number }
export type LinkedSku = { id: number; productId?: number; variantId?: number | null; skuCode?: string; color?: string | null; sizeLabel?: string | null; stockOnHand?: number; unitPrice?: number }
export type LinkedListing = ListingWriteSource & { id: number; sellerId: number; jewelleryAttributes?: LinkedJewellery | null; variants?: LinkedVariant[] | null; skus?: LinkedSku[] | null; media?: LinkedMedia[] | null; moderationStatus?: string; publishStatus?: string; buyerVisible?: boolean }
type DraftLink = { listingId?: number; state: 'confirmed' | 'uncertain' }
type SupportedDraft = { name: string; description: string; originalPrice: number; jewellery: boolean }
const activeSaves = new Set<string>()
const memoryLinks = new Map<string, DraftLink>()
const positiveId = (id: unknown): id is number => Number.isSafeInteger(id) && Number(id) > 0

function draftKey(actorId: number, localDraftId: string): string {
  if (!positiveId(actorId) || !/^[A-Za-z0-9_-]{1,80}$/.test(localDraftId)) throw new Error('Your local draft is saved. A verified seller and local draft ID are required for server saving.')
  return `sidra-canonical-draft-link-v1:${actorId}:${localDraftId}`
}
function readLink(key: string): DraftLink | null {
  const cached = memoryLinks.get(key)
  if (cached) return cached
  const raw = sessionStorage.getItem(key)
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (value && typeof value === 'object' && 'state' in value && (value.state === 'confirmed' || value.state === 'uncertain')) {
      const listingId = 'listingId' in value ? value.listingId : undefined
      if (listingId !== undefined && !positiveId(listingId)) throw new Error('Invalid listing ID')
      if (value.state === 'confirmed' && listingId === undefined) throw new Error('Missing listing ID')
      return { state: value.state, ...(listingId === undefined ? {} : { listingId }) }
    }
  } catch { /* Never replace a damaged mapping with a new listing. */ }
  throw new Error('Your local draft is saved. Its server link could not be verified; no new listing was created.')
}
function writeLink(key: string, value: DraftLink): void {
  memoryLinks.set(key, value)
  sessionStorage.setItem(key, JSON.stringify(value))
}
function validateListing(value: LinkedListing, actorId: number, expectedId?: number): LinkedListing {
  if (!value || !positiveId(value.id) || value.sellerId !== actorId || expectedId !== undefined && value.id !== expectedId || typeof value.name !== 'string' || typeof value.description !== 'string' || typeof value.originalPrice !== 'number' || !Number.isFinite(value.originalPrice)) {
    throw new Error('The server listing could not be verified. Refresh and check its result before retrying.')
  }
  return value
}

/** A local UUID is never used as a canonical numeric listing ID. Reads never create listings. */
export async function readLinkedListing(actorId: number, localDraftId: string, signal?: AbortSignal): Promise<LinkedListing | null> {
  const key = draftKey(actorId, localDraftId)
  const link = readLink(key)
  if (!link) return null
  if (!link.listingId) throw new Error('Your local draft is saved. An earlier listing creation is unconfirmed; reconcile that server result before trying to create another listing.')
  const listing = validateListing(await workspaceRequest<LinkedListing>('listing', { productId: link.listingId }, undefined, signal), actorId, link.listingId)
  // A known listing can be reread after an uncertain PUT. A create without an ID cannot.
  if (link.state === 'uncertain' && !activeSaves.has(key)) writeLink(key, { listingId: listing.id, state: 'confirmed' })
  return listing
}

/** Called only by the existing local Save Draft / Continue handlers. */
export async function saveLinkedListing(actorId: number, localDraftId: string, draft: SupportedDraft): Promise<LinkedListing> {
  const key = draftKey(actorId, localDraftId)
  if (activeSaves.has(key)) throw new Error('Your local draft is saved. A server save is already in progress.')
  const previous = readLink(key)
  if (previous?.state === 'uncertain') throw new Error('Your local draft is saved. The previous server save is unconfirmed; reread a known listing or reconcile an unknown creation before retrying.')
  if (!draft.name.trim() || !draft.description.trim() || !Number.isFinite(draft.originalPrice) || draft.originalPrice <= 0) throw new Error('Your local draft is saved. Server saving requires the actual product name, description and positive selling price.')
  activeSaves.add(key)
  let writeStarted = false
  try {
    const listing = previous?.listingId ? validateListing(await workspaceRequest<LinkedListing>('listing', { productId: previous.listingId }), actorId, previous.listingId) : null
    if (!listing && typeof draft.jewellery !== 'boolean') throw new Error('Your local draft is saved. The actual product type is required before creating a server listing.')
    // Persist the guard BEFORE sending a write so reloads cannot repeat an unconfirmed create.
    writeLink(key, { ...(listing ? { listingId: listing.id } : {}), state: 'uncertain' })
    writeStarted = true
    const changes = { name: draft.name.trim(), description: draft.description.trim(), originalPrice: draft.originalPrice }
    const saved = validateListing(await workspaceRequest<LinkedListing>(listing ? 'updateListing' : 'createListing', listing ? { productId: listing.id } : {}, listing ? listingBody(listing, changes) : { ...changes, jewellery: draft.jewellery }), actorId, listing?.id)
    writeLink(key, { listingId: saved.id, state: 'confirmed' })
    return saved
  } catch (error) {
    const rejected = error instanceof WorkspaceClientError && !error.uncertain && [400, 401, 403, 404, 409, 422].includes(error.status)
    if (writeStarted && rejected) {
      if (previous) writeLink(key, previous)
      else { memoryLinks.delete(key); sessionStorage.removeItem(key) }
    }
    throw error
  } finally { activeSaves.delete(key) }
}

/** The original details form keeps every field locally; only these contract fields are sent. */
export async function saveLinkedJewellery(actorId: number, localDraftId: string, fields: { metal: string; purity: string; weight: string; gemstone: string; hallmark: string }): Promise<LinkedListing | null> {
  const key = draftKey(actorId, localDraftId)
  const previous = readLink(key)
  if (!previous) return null // Pricing has not created a canonical listing yet.
  if (activeSaves.has(key)) throw new Error('Your local details are saved. A server save is already in progress.')
  if (previous.state === 'uncertain' || !previous.listingId) throw new Error('Your local details are saved. The previous server save is unconfirmed; reread the linked listing before retrying.')
  const metals: Record<string, LinkedJewellery['metal']> = { 'Yellow Gold': 'GOLD', 'White Gold': 'GOLD', 'Rose Gold': 'GOLD', Silver: 'SILVER', Platinum: 'PLATINUM', Palladium: 'PALLADIUM', 'Stainless Steel': 'OTHER', Other: 'OTHER' }
  const metal = metals[fields.metal]
  const weightGrams = Number(fields.weight)
  if (!metal || !fields.weight.trim() || !Number.isFinite(weightGrams) || weightGrams <= 0 || !fields.hallmark.trim()) throw new Error('Your local details are saved. Server saving requires a supported metal, positive item weight and actual hallmark.')
  activeSaves.add(key)
  let writeStarted = false
  try {
    validateListing(await workspaceRequest<LinkedListing>('listing', { productId: previous.listingId }), actorId, previous.listingId)
    writeLink(key, { listingId: previous.listingId, state: 'uncertain' })
    writeStarted = true
    const attributes: LinkedJewellery = { metal, weightGrams, hallmark: fields.hallmark.trim(), ...(fields.purity.trim() ? { karat: fields.purity.trim() } : {}), ...(fields.gemstone.trim() ? { gemstone: fields.gemstone.trim() } : {}) }
    const saved = validateListing(await workspaceRequest<LinkedListing>('jewellery', { productId: previous.listingId }, attributes), actorId, previous.listingId)
    writeLink(key, { listingId: saved.id, state: 'confirmed' })
    return saved
  } catch (error) {
    if (writeStarted && error instanceof WorkspaceClientError && !error.uncertain && [400, 401, 403, 404, 409, 422].includes(error.status)) writeLink(key, previous)
    throw error
  } finally { activeSaves.delete(key) }
}
export type LinkedOperator = { name?: string | null; address?: string | null; contact?: string | null }
export type LinkedCompliance = {
  productId: number; sellerId: number; jurisdiction?: 'AZERBAIJAN' | 'TURKEY' | 'FOREIGN' | null;
  manufacturerOutsideMarket?: boolean | null; manufacturer?: LinkedOperator | null; importer?: LinkedOperator | null; responsibleOperator?: LinkedOperator | null;
  traceabilityReference?: string | null; warnings?: string | null; conformityMarks?: string | null;
}
export type SupportedCompliance = {
  operatorApplicable: boolean; role: 'manufacturer' | 'importer' | 'other'; legalName: string; address: string; email: string;
  traceApplicable: boolean; productCode: string; safety: string; noWarnings: boolean; markings: string[]; changed?: readonly string[];
}
function validateCompliance(value: LinkedCompliance, actorId: number, listingId: number): LinkedCompliance {
  if (!value || value.sellerId !== actorId || value.productId !== listingId) throw new Error('The server compliance context could not be verified. Your local draft is unchanged.')
  return value
}

async function readComplianceContext(actorId: number, listingId: number, signal?: AbortSignal): Promise<LinkedCompliance> {
  try { return validateCompliance(await workspaceRequest<LinkedCompliance>('compliance', { productId: listingId }, undefined, signal), actorId, listingId) }
  catch (error) { if (error instanceof WorkspaceClientError && error.status === 404) throw new Error('Existing server market compliance context is unavailable. Operator country cannot establish the required jurisdiction; the local draft is retained.'); throw error }
}

/** Operator country is not market jurisdiction. This read never creates a profile. */
export async function readLinkedCompliance(actorId: number, localDraftId: string, signal?: AbortSignal): Promise<LinkedCompliance | null> {
  const listing = await readLinkedListing(actorId, localDraftId, signal)
  if (!listing) return null
  return readComplianceContext(actorId, listing.id, signal)
}

export async function saveLinkedCompliance(actorId: number, localDraftId: string, fields: SupportedCompliance): Promise<LinkedCompliance | null> {
  const key = draftKey(actorId, localDraftId)
  const previous = readLink(key)
  if (!previous) return null
  if (activeSaves.has(key)) throw new Error('Your local compliance draft is saved. A server save is already in progress.')
  if (previous.state === 'uncertain' || !previous.listingId) throw new Error('Your local compliance draft is saved. The previous server save is unconfirmed; reread the linked context before retrying.')
  activeSaves.add(key)
  let writeStarted = false
  try {
    validateListing(await workspaceRequest<LinkedListing>('listing', { productId: previous.listingId }), actorId, previous.listingId)
    const profile = await readComplianceContext(actorId, previous.listingId)
    if (!profile.jurisdiction || !['AZERBAIJAN', 'TURKEY', 'FOREIGN'].includes(profile.jurisdiction)) throw new Error('Server compliance was not saved: saved market jurisdiction is unavailable. Operator country does not establish that context.')
    const body: Record<string, unknown> = { jurisdiction: profile.jurisdiction }
    if (typeof profile.manufacturerOutsideMarket === 'boolean') body.manufacturerOutsideMarket = profile.manufacturerOutsideMarket
    for (const role of ['manufacturer', 'importer', 'responsibleOperator'] as const) {
      const operator = profile[role]
      if (operator) for (const [source, suffix] of [['name', 'Name'], ['address', 'Address'], ['contact', 'Contact']] as const) if (typeof operator[source] === 'string') body[role + suffix] = operator[source]
    }
    for (const key of ['traceabilityReference', 'warnings', 'conformityMarks'] as const) if (typeof profile[key] === 'string') body[key] = profile[key]
    if (fields.operatorApplicable) {
      // Original UI "other" explicitly means Authorized representative / Other Responsible Operator.
      const role = fields.role === 'manufacturer' ? 'manufacturer' : fields.role === 'importer' ? 'importer' : fields.role === 'other' ? 'responsibleOperator' : null
      if (!role) throw new Error('Server compliance was not saved: the operator role could not be mapped.')
      const existingContact = profile[role]?.contact
      const contact = typeof existingContact === 'string' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(existingContact) && !fields.changed?.includes('email') ? existingContact : fields.email.trim()
      if (!fields.legalName.trim() || !fields.address.trim() || !contact) throw new Error('Server compliance was not saved: provide the actual operator name, address and contact email. The local draft is retained.')
      body[role + 'Name'] = fields.legalName.trim()
      body[role + 'Address'] = fields.address.trim()
      body[role + 'Contact'] = contact
    }
    if (fields.traceApplicable && (fields.productCode || fields.changed?.includes('productCode'))) body.traceabilityReference = fields.productCode
    if (fields.noWarnings || fields.safety || fields.changed?.some(key => key === 'safety' || key === 'noWarnings')) body.warnings = fields.noWarnings ? '' : fields.safety
    if (fields.markings.length || fields.changed?.includes('markings')) body.conformityMarks = fields.markings.join(', ')
    writeLink(key, { listingId: previous.listingId, state: 'uncertain' })
    writeStarted = true
    const saved = validateCompliance(await workspaceRequest<LinkedCompliance>('saveCompliance', { productId: previous.listingId }, body), actorId, previous.listingId)
    writeLink(key, { listingId: previous.listingId, state: 'confirmed' })
    return saved
  } catch (error) {
    if (writeStarted && error instanceof WorkspaceClientError && !error.uncertain && [400, 401, 403, 404, 409, 422].includes(error.status)) writeLink(key, previous)
    throw error
  } finally { activeSaves.delete(key) }
}
export type SupportedInventory = {
  options: { name: string; values: string[] }[];
  variants: { id: string; values: string[]; sku: string; price: string; stock: Record<string, { onHand: number }> }[];
}
type InventoryRowLink = { variantId?: number; skuId?: number; name?: string; color?: string; sizeLabel?: string; skuCode?: string }
type InventoryLinks = { listingId: number; rows: Record<string, InventoryRowLink> }
export type InventorySyncResult = { listing: LinkedListing; createdSkus: number; matchedSkus: number; gaps: string[] }
function inventoryLinks(key: string, listingId: number): InventoryLinks {
  const raw = sessionStorage.getItem(key)
  if (!raw) return { listingId, rows: {} }
  try {
    const value = JSON.parse(raw) as InventoryLinks
    if (!value || value.listingId !== listingId || !value.rows || typeof value.rows !== 'object' || Array.isArray(value.rows)) throw new Error('Invalid inventory link')
    for (const [id, row] of Object.entries(value.rows)) if (!/^[A-Za-z0-9_-]{1,80}$/.test(id) || !row || row.variantId !== undefined && !positiveId(row.variantId) || row.variantId === undefined && !row.name || row.skuId !== undefined && !positiveId(row.skuId) || row.skuCode !== undefined && typeof row.skuCode !== 'string') throw new Error('Invalid inventory row link')
    return value
  } catch { throw new Error('Server inventory links could not be verified. The local inventory is retained; no replacement rows were created.') }
}
function verifiedInventory(listing: LinkedListing): { variants: LinkedVariant[]; skus: LinkedSku[] } {
  if (!Array.isArray(listing.variants) || !Array.isArray(listing.skus) || listing.variants.some(v => !positiveId(v.id) || v.productId !== undefined && v.productId !== listing.id) || listing.skus.some(s => !positiveId(s.id) || s.productId !== undefined && s.productId !== listing.id || typeof s.skuCode !== 'string' || typeof s.stockOnHand !== 'number' || typeof s.unitPrice !== 'number')) throw new Error('The server variant/SKU inventory could not be verified. Refresh before saving again.')
  return { variants: listing.variants, skus: listing.skus }
}
const sameOptionalLabel = (value: string | null | undefined, expected: string | undefined) => (value ?? '') === (expected ?? '')

/** Only new exact size/color rows are appended. Local warehouse allocation is never reconstructed from server totals. */
export async function saveLinkedInventory(actorId: number, localDraftId: string, draft: SupportedInventory): Promise<InventorySyncResult | null> {
  const key = draftKey(actorId, localDraftId)
  const previous = readLink(key)
  if (!previous) return null
  if (activeSaves.has(key)) throw new Error('The local inventory is saved. Another server save is already in progress.')
  if (previous.state === 'uncertain' || !previous.listingId) throw new Error('The previous server save is unconfirmed. Reread the linked listing before retrying; local inventory is retained.')
  activeSaves.add(key)
  let writeStarted = false
  try {
    let listing = validateListing(await workspaceRequest<LinkedListing>('listing', { productId: previous.listingId }), actorId, previous.listingId)
    verifiedInventory(listing)
    const result: InventorySyncResult = { listing, createdSkus: 0, matchedSkus: 0, gaps: [] }
    const kinds = draft.options.map(option => {
      const name = option.name.trim().toLowerCase()
      return ['size', 'ring size'].includes(name) ? 'size' : ['color', 'colour', 'metal color', 'metal colour'].includes(name) ? 'color' : null
    })
    const unsupported = draft.options.filter((_, index) => !kinds[index]).map(option => option.name)
    if (unsupported.length) { result.gaps.push('Option groups remain local because no exact size/color mapping exists: ' + unsupported.join(', ') + '.'); return result }
    if (kinds.filter(kind => kind === 'size').length > 1 || kinds.filter(kind => kind === 'color').length > 1) { result.gaps.push('More than one option group maps to the same size/color field; these rows remain local.'); return result }
    const linksKey = key + ':inventory'
    const links = inventoryLinks(linksKey, listing.id)
    const localIds = new Set(draft.variants.map(row => row.id))
    if (Object.keys(links.rows).some(id => !localIds.has(id))) result.gaps.push('Locally removed linked rows remain on the server; variant/SKU deletion has no documented operation.')
    const localCodes = new Set<string>()
    for (const row of draft.variants) {
      if (!/^[A-Za-z0-9_-]{1,80}$/.test(row.id) || row.values.length !== draft.options.length || !row.sku.trim() || localCodes.has(row.sku.trim().toLowerCase())) { result.gaps.push('Incomplete or duplicate local row/SKU remains local: ' + (row.sku || row.id) + '.'); continue }
      localCodes.add(row.sku.trim().toLowerCase())
      const skuCode = row.sku.trim()
      const unitPrice = row.price.trim() ? /^\d+(?:\.\d{1,2})?$/.test(row.price) ? Number(row.price) : NaN : listing.originalPrice
      const quantities = Object.values(row.stock).map(stock => stock.onHand)
      const stockOnHand = quantities.reduce((sum, quantity) => sum + quantity, 0)
      if (!Number.isFinite(unitPrice) || unitPrice <= 0 || !quantities.length || quantities.some(quantity => !Number.isSafeInteger(quantity) || quantity < 0) || !Number.isSafeInteger(stockOnHand) || stockOnHand > 1000000) { result.gaps.push('Actual positive price and whole aggregate on-hand stock are required; row remains local: ' + skuCode + '.'); continue }
      const sizeIndex = kinds.indexOf('size'), colorIndex = kinds.indexOf('color')
      const sizeLabel = sizeIndex < 0 ? undefined : row.values[sizeIndex]?.trim()
      const color = colorIndex < 0 ? undefined : row.values[colorIndex]?.trim()
      if (sizeIndex >= 0 && !sizeLabel || colorIndex >= 0 && !color) { result.gaps.push('Missing explicit size/color value; row remains local: ' + skuCode + '.'); continue }
      const name = row.values.length ? row.values.join(' / ') : skuCode
      let inventory = verifiedInventory(listing)
      const linkedRow = links.rows[row.id]
      const rowIntent = { name, skuCode, ...(color === undefined ? {} : { color }), ...(sizeLabel === undefined ? {} : { sizeLabel }) }
      if (linkedRow && (linkedRow.name !== undefined && linkedRow.name !== name || linkedRow.skuCode !== undefined && linkedRow.skuCode !== skuCode || linkedRow.color !== undefined && !sameOptionalLabel(linkedRow.color, color) || linkedRow.sizeLabel !== undefined && !sameOptionalLabel(linkedRow.sizeLabel, sizeLabel))) { result.gaps.push('Existing or pending linked row changes cannot be replaced with a new POST; row remains local: ' + skuCode + '.'); continue }
      const matchesVariant = (variant: LinkedVariant) => variant.name === name && sameOptionalLabel(variant.color, color) && sameOptionalLabel(variant.sizeLabel, sizeLabel)
      let variant = linkedRow ? inventory.variants.find(item => item.id === linkedRow.variantId) : undefined
      if (linkedRow?.variantId && (!variant || !matchesVariant(variant))) { result.gaps.push('Existing linked variant changes cannot be updated; row remains local: ' + skuCode + '.'); continue }
      const exactVariants = inventory.variants.filter(matchesVariant)
      if (!variant && exactVariants.length > 1) { result.gaps.push('Multiple exact server variants make identity ambiguous; row remains local: ' + skuCode + '.'); continue }
      variant ??= exactVariants[0]
      const byCode = inventory.skus.filter(sku => sku.skuCode === skuCode)
      const existingSku = linkedRow?.skuId ? inventory.skus.find(sku => sku.id === linkedRow.skuId) : byCode.length === 1 ? byCode[0] : undefined
      const collision = inventory.skus.some(sku => sku.skuCode?.toLowerCase() === skuCode.toLowerCase())
      if (linkedRow?.skuId || existingSku || collision) {
        if (existingSku && variant && existingSku.variantId === variant.id && existingSku.skuCode === skuCode && existingSku.stockOnHand === stockOnHand && existingSku.unitPrice === unitPrice && sameOptionalLabel(existingSku.color, color) && sameOptionalLabel(existingSku.sizeLabel, sizeLabel)) {
          links.rows[row.id] = { ...rowIntent, variantId: variant.id, skuId: existingSku.id }
          sessionStorage.setItem(linksKey, JSON.stringify(links))
          result.matchedSkus++
        } else result.gaps.push('Existing SKU changes or identity conflicts cannot be updated/stock-adjusted; no duplicate was created: ' + skuCode + '.')
        continue
      }
      // Storage must be writable before any append. Links remain separate from local UUIDs and SKU IDs.
      links.rows[row.id] = { ...rowIntent, ...(variant ? { variantId: variant.id } : {}) }
      sessionStorage.setItem(linksKey, JSON.stringify(links))
      if (!variant) {
        writeLink(key, { listingId: listing.id, state: 'uncertain' }); writeStarted = true
        listing = validateListing(await workspaceRequest<LinkedListing>('addVariant', { productId: listing.id }, { name, ...(color === undefined ? {} : { color }), ...(sizeLabel === undefined ? {} : { sizeLabel }) }), actorId, listing.id)
        inventory = verifiedInventory(listing)
        const confirmed = inventory.variants.filter(matchesVariant)
        if (confirmed.length !== 1) throw new Error('Variant creation is unconfirmed. Reread the server listing before retrying.')
        variant = confirmed[0]
      }
      links.rows[row.id] = { ...rowIntent, variantId: variant.id }
      sessionStorage.setItem(linksKey, JSON.stringify(links))
      writeLink(key, { listingId: listing.id, state: 'uncertain' }); writeStarted = true
      listing = validateListing(await workspaceRequest<LinkedListing>('addSku', { productId: listing.id }, { variantId: variant.id, skuCode, unitPrice, stockOnHand, ...(color === undefined ? {} : { color }), ...(sizeLabel === undefined ? {} : { sizeLabel }) }), actorId, listing.id)
      inventory = verifiedInventory(listing)
      const confirmed = inventory.skus.filter(sku => sku.skuCode === skuCode && sku.variantId === variant!.id && sku.stockOnHand === stockOnHand && sku.unitPrice === unitPrice && sameOptionalLabel(sku.color, color) && sameOptionalLabel(sku.sizeLabel, sizeLabel))
      if (confirmed.length !== 1) throw new Error('SKU creation is unconfirmed. Reread the server listing before retrying.')
      links.rows[row.id] = { ...rowIntent, variantId: variant.id, skuId: confirmed[0].id }
      sessionStorage.setItem(linksKey, JSON.stringify(links))
      writeLink(key, { listingId: listing.id, state: 'confirmed' })
      result.createdSkus++
    }
    result.listing = listing
    return result
  } catch (error) {
    if (writeStarted && error instanceof WorkspaceClientError && !error.uncertain && [400, 401, 403, 404, 409, 422].includes(error.status)) writeLink(key, previous)
    throw error
  } finally { activeSaves.delete(key) }
}
export type ListingCategorySelection = { category: string; subcategory: string }
type CategoryDirectory = { categories: { id: number; name: string }[]; subcategories: { id: number; name: string; categoryId?: number }[] }
export function resolveListingCategory(directory: CategoryDirectory, selection: ListingCategorySelection): { categoryId: number; subCategoryId: number } | { gap: string } {
  if (!Array.isArray(directory?.categories) || !Array.isArray(directory?.subcategories)) return { gap: 'The actual category directory could not be verified; category selection remains local.' }
  const categories = directory.categories.filter(category => positiveId(category.id) && category.name === selection.category)
  if (categories.length !== 1) return { gap: 'Category label has no unique exact directory match: ' + selection.category + '. Category selection remains local.' }
  const subcategories = directory.subcategories.filter(subcategory => positiveId(subcategory.id) && subcategory.name === selection.subcategory && subcategory.categoryId === categories[0].id)
  if (subcategories.length !== 1) return { gap: 'Subcategory label has no unique exact match under the selected directory category: ' + selection.subcategory + '. Category selection remains local.' }
  return { categoryId: categories[0].id, subCategoryId: subcategories[0].id }
}
async function readCategoryDirectory(): Promise<CategoryDirectory> {
  const response = await fetch('/api/seller/catalog', { cache: 'no-store' })
  const data = await response.json()
  if (!response.ok) throw new WorkspaceClientError(data.error || 'The actual category directory could not be read.', response.status)
  if (!Array.isArray(data.categories) || !Array.isArray(data.subcategories)) throw new Error('The actual category directory could not be verified.')
  return data as CategoryDirectory
}
/** Category labels are resolved atomically as an exact category/subcategory/parent pair, never guessed. */
export async function saveLinkedCategory(actorId: number, localDraftId: string, selection: ListingCategorySelection, basic?: { name: string; description: string }): Promise<{ listing: LinkedListing; matched: boolean; gap?: string } | null> {
  const key = draftKey(actorId, localDraftId)
  const previous = readLink(key)
  if (!previous) return null
  if (activeSaves.has(key)) throw new Error('Your local draft is saved. Another server save is already in progress.')
  if (previous.state === 'uncertain' || !previous.listingId) throw new Error('The previous server save is unconfirmed. Reread the known listing before saving category/basic fields.')
  activeSaves.add(key)
  let writeStarted = false
  try {
    let listing = validateListing(await workspaceRequest<LinkedListing>('listing', { productId: previous.listingId }), actorId, previous.listingId)
    if (basic && (!basic.name.trim() || !basic.description.trim())) throw new Error('Your local basic draft is saved. Actual name and description are required for a server update.')
    let mapping: ReturnType<typeof resolveListingCategory>
    try { mapping = resolveListingCategory(await readCategoryDirectory(), selection) }
    catch (error) { mapping = { gap: error instanceof Error ? error.message : 'The category directory could not be read.' } }
    const changes: Record<string, unknown> = basic ? { name: basic.name.trim(), description: basic.description.trim() } : {}
    if (!('gap' in mapping)) Object.assign(changes, mapping)
    const needsWrite = basic && (listing.name !== changes.name || listing.description !== changes.description) || !('gap' in mapping) && (listing.categoryId !== mapping.categoryId || listing.subCategoryId !== mapping.subCategoryId)
    if (needsWrite) {
      writeLink(key, { listingId: listing.id, state: 'uncertain' }); writeStarted = true
      listing = validateListing(await workspaceRequest<LinkedListing>('updateListing', { productId: listing.id }, listingBody(listing, changes)), actorId, listing.id)
      if (basic && (listing.name !== changes.name || listing.description !== changes.description) || !('gap' in mapping) && (listing.categoryId !== mapping.categoryId || listing.subCategoryId !== mapping.subCategoryId)) throw new Error('The requested basic/category update could not be confirmed. Reread the linked server listing before retrying.')
      writeLink(key, { listingId: listing.id, state: 'confirmed' })
    }
    return { listing, matched: !('gap' in mapping), ...('gap' in mapping ? { gap: mapping.gap } : {}) }
  } catch (error) {
    if (writeStarted && error instanceof WorkspaceClientError && !error.uncertain && [400, 401, 403, 404, 409, 422].includes(error.status)) writeLink(key, previous)
    throw error
  } finally { activeSaves.delete(key) }
}

/** Metadata read only. A canonical media reference is not proof that a local Blob was uploaded. */
export async function readLinkedMedia(actorId: number, localDraftId: string, signal?: AbortSignal): Promise<{ listing: LinkedListing; records: LinkedMedia[]; gap?: string } | null> {
  const listing = await readLinkedListing(actorId, localDraftId, signal)
  if (!listing) return null
  if (!Array.isArray(listing.media)) return { listing, records: [], gap: 'Canonical media metadata was not returned; local files are not confirmed uploads.' }
  const records = listing.media.filter(media => positiveId(media.id) && (media.productId === undefined || media.productId === listing.id) && typeof media.mediaReference === 'string' && (media.mediaType === 'IMAGE' || media.mediaType === 'VIDEO'))
  return { listing, records, ...(records.length !== listing.media.length ? { gap: 'Some returned canonical media metadata could not be verified.' } : {}) }
}
