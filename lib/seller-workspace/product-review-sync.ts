'use client'

import { saveLinkedCategory, saveLinkedInventory, saveLinkedJewellery, saveLinkedListing, type SupportedInventory } from './product-draft-link'

type ReviewDraft = {
  id: string; name: string; shortDescription: string; type: string; category?: string; subcategory?: string;
}
type ReviewDetails = { metal: string; purity: string; weight: string; gemstone: string; hallmark: string }

/** Earlier wizard steps precede the first valid price; sync them only on an explicit review save. */
export async function saveReviewServerDraft(actorId: number, basic: ReviewDraft, price: string, details: ReviewDetails, inventory: SupportedInventory) {
  const jewellery = basic.type === 'physical' || basic.type === 'custom'
  const listing = await saveLinkedListing(actorId, basic.id, {
    name: basic.name, description: basic.shortDescription, originalPrice: Number(price), jewellery,
  })
  const confirmed = ['name, description and selling price']
  const gaps: string[] = []
  if (basic.category && basic.subcategory) {
    try {
      const category = await saveLinkedCategory(actorId, basic.id, { category: basic.category, subcategory: basic.subcategory })
      if (category?.matched) confirmed.push('category and subcategory IDs')
      else gaps.push(category?.gap || 'Category saving was not confirmed.')
    } catch (error) { gaps.push(error instanceof Error ? error.message : 'Category saving was not confirmed.') }
  }
  // A partial failure must not conceal earlier successful writes, or repeat listing creation.
  if (jewellery) {
    try {
      await saveLinkedJewellery(actorId, basic.id, details)
      confirmed.push('supported jewellery attributes')
    } catch (error) { gaps.push(error instanceof Error ? error.message : 'Jewellery saving was not confirmed.') }
  }
  try {
    const result = await saveLinkedInventory(actorId, basic.id, inventory)
    if (result) {
      if (result.createdSkus + result.matchedSkus > 0) confirmed.push('verified variant/SKU rows')
      gaps.push(...result.gaps)
    }
  } catch (error) { gaps.push(error instanceof Error ? error.message : 'Inventory saving was not confirmed.') }
  return { listingId: listing.id, confirmed, gaps }
}
