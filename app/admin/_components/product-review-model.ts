import { productBasicIssues, type ProductBasicData } from "./product-basic-model";
import { jewelleryIssues, type ProductJewelleryData } from "./product-jewellery-model";
import { inventoryIssues, type ProductInventoryData } from "./product-inventory-model";
import { mediaReadiness, type ProductMediaAsset } from "./product-media-model";
import { localDateTime, pricingIssues, type ProductPricingData } from "./product-pricing-model";
import { shippingIssues, type ShippingData } from "./shipping-returns-model";

export const productReviewKey = (id: string) => `sidra-product-review-v1:${id}`;
export type PublishChoice = { productId: string; mode: "now" | "schedule" | "draft"; schedule: string };
export const emptyPublishChoice = (productId: string): PublishChoice => ({ productId, mode: "now", schedule: "" });

export function parsePublishChoice(raw: string, productId: string): PublishChoice {
  const result = emptyPublishChoice(productId);
  try {
    const saved = JSON.parse(raw);
    if (!saved || saved.productId !== productId) return result;
    if (["now", "schedule", "draft"].includes(saved.mode)) result.mode = saved.mode;
    if (typeof saved.schedule === "string") result.schedule = saved.schedule.slice(0, 16);
  } catch { /* Use the default publish choice. */ }
  return result;
}

export function publishChoiceIssues(choice: PublishChoice, now = Date.now()): string[] {
  if (choice.mode !== "schedule") return [];
  const date = localDateTime(choice.schedule);
  return date === null || date <= now ? ["Choose a future publish date and time."] : [];
}

export function productReviewValidation(input: { basic: ProductBasicData; details: ProductJewelleryData; detailsProof: string; inventory: ProductInventoryData; pricing: ProductPricingData; media: ProductMediaAsset[]; mediaLoaded: boolean; shipping: ShippingData; shippingSaved: boolean }) {
  const { basic, details, inventory, pricing, media, shipping } = input;
  const shippingRequired = basic.type !== "digital";
  const detailIssues = jewelleryIssues(details, basic, Boolean(details.certificate));
  if (!basic.id || details.productId !== basic.id || !input.detailsProof || input.detailsProof !== JSON.stringify(details)) detailIssues.push("Complete and continue from the product details step.");
  const mediaChecks = mediaReadiness(media);
  const mediaIssues = !input.mediaLoaded ? ["Wait for saved media to load."] : mediaChecks.required.filter((check) => !check.ready).map((check) => `Complete media requirement: ${check.title}.`);
  const inventoryErrors = inventoryIssues(inventory);
  if (!basic.id || inventory.productId !== basic.id) inventoryErrors.push("Save inventory for this product.");
  const pricingErrors = pricingIssues(pricing);
  if (!basic.id || pricing.productId !== basic.id) pricingErrors.push("Save pricing for this product.");
  const deliveryIssues = shippingRequired ? input.shippingSaved ? shippingIssues(shipping) : ["Save your shipping settings."] : [];
  const sections = [
    { title: "Basic Information", href: "/admin/products/new", issues: [...productBasicIssues(basic), ...(!basic.id ? ["Save Basic Info first."] : [])] },
    { title: basic.type === "physical" || basic.type === "custom" ? "Jewellery Details" : "Product Details", href: "/admin/products/new/jewellery-details", issues: detailIssues },
    { title: "Media", href: "/admin/products/new/media", issues: mediaIssues },
    { title: "Variants & Inventory", href: "/admin/products/new/variants-inventory", issues: inventoryErrors },
    { title: "Pricing & Shipping", href: "/admin/products/new/pricing-discount", issues: [...pricingErrors, ...deliveryIssues] },
  ];
  const recommendations = [
    ...(!media.some((asset) => asset.kind === "video") ? [{ title: "Consider adding a video", description: "Show your product in motion with an optional product video.", action: "Add Video", href: "/admin/products/new/media" }] : []),
    ...(media.filter((asset) => asset.kind === "image").length < 6 ? [{ title: "Add more images", description: "We recommend at least six product images to show more details.", action: "Add More Images", href: "/admin/products/new/media" }] : []),
    ...(media.some((asset) => asset.kind === "image" && !asset.alt.trim()) ? [{ title: "Add descriptive image alt text", description: "Describe each product image to improve accessibility.", action: "Edit Alt Text", href: "/admin/products/new/media" }] : []),
  ];
  return { sections, ready: sections.every((section) => !section.issues.length) && basic.status !== "archived", completeCount: sections.filter((section) => !section.issues.length).length, shippingRequired, recommendations, optionalComplete: [Boolean(basic.seoTitle.trim() && basic.seoDescription.trim()), Boolean(pricing.cost), Boolean(basic.tags.length)].filter(Boolean).length };
}
