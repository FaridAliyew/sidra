import {isApiDetailOrder,initialApiOrderDetail,apiOrderBreakdown,type ApiDetailOrder} from "./order-detail-api-adapter";
import type { SellerOrder } from "./seller-orders-model";
import type { storeProductImages } from "./store-product-images";

export type DetailOrderInput = SellerOrder | ApiDetailOrder;
export type OrderDetailLine={name:string;description:string;sku:string;variant:string;price:number;quantity:number;image:keyof typeof storeProductImages | "";total?:number;rowKey?:string};
export type OrderBreakdown={total:number;shipping:number;discount:number;subtotal:number;vat:number;lines:OrderDetailLine[]};
export type OrderAddress = { name: string; street: string; city: string; postal: string; country: string };
export type DetailDraft = {
  address: OrderAddress; tags: string[]; customerNote: string; message: string;
  request: string; requestNote: string; activity: { id: string; at: string; title: string; detail: string }[];
};
export const orderDetailKey = (id: string) => `sidra-order-detail-v1:${id}`;
export function initialOrderDetail(order: DetailOrderInput): DetailDraft {
  if(isApiDetailOrder(order)) return initialApiOrderDetail();
  const german = order.country === "DE";
  return {
    address: { name: order.customer === "Elena K." ? "Elena Keller" : order.customer, street: german ? "Friedrichstraße 123" : "Sample Street 12", city: german ? "Berlin" : "Sample City", postal: german ? "10117" : "10000", country: order.country },
    tags: order.id === "SDR-10472" ? ["VIP Customer", "Engagement Ring"] : [],
    customerNote: order.id === "SDR-10472" ? "Please include a thank you card. This is a gift for our engagement." : "",
    message: "", request: "", requestNote: "", activity: [],
  };
}
export function parseOrderDetail(raw: string, order: DetailOrderInput): DetailDraft {
  const initial = initialOrderDetail(order);
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return initial;
    if (data.address && typeof data.address === "object") for (const key of Object.keys(initial.address) as (keyof OrderAddress)[]) if (typeof data.address[key] === "string") initial.address[key] = data.address[key].slice(0, 160);
    if (Array.isArray(data.tags)) initial.tags = [...new Set<string>(data.tags.filter((tag: unknown): tag is string => typeof tag === "string" && Boolean(tag.trim())).map((tag: string) => tag.trim().slice(0, 30)))].slice(0, 12);
    for (const key of ["customerNote", "message", "requestNote"] as const) if (typeof data[key] === "string") initial[key] = data[key].slice(0, 1000);
    if (["cancellation", "refund", ""].includes(data.request)) initial.request = data.request;
    if (Array.isArray(data.activity)) initial.activity = data.activity.slice(0, 50).flatMap((item: { id: string; at: string; title: string; detail: string }) => item && [item.id, item.at, item.title, item.detail].every((v) => typeof v === "string") && Number.isFinite(Date.parse(item.at)) ? [{ id: item.id.slice(0, 80), at: item.at, title: item.title.slice(0, 100), detail: item.detail.slice(0, 300) }] : []);
    return initial;
  } catch { return initial; }
}
export function orderBreakdown(order: SellerOrder):Omit<OrderBreakdown,"lines"> & {lines:(Omit<OrderDetailLine,"image"> & {image:keyof typeof storeProductImages})[]};
export function orderBreakdown(order: DetailOrderInput):OrderBreakdown;
export function orderBreakdown(order: DetailOrderInput):OrderBreakdown {
  if(isApiDetailOrder(order)) return apiOrderBreakdown(order);
  const total = Math.round(order.total * 100);
  const shipping = 2000;
  const discount = total > 100000 ? 10000 : 0;
  const subtotal = Math.round((total - shipping + discount) / 1.2);
  const vat = total - subtotal - shipping + discount;
  const firstQuantity = Math.max(1, order.items - 1);
  const firstPrice = order.items > 1 ? Math.floor(subtotal * .68 / firstQuantity) : subtotal;
  const lines: { name: string; description: string; sku: string; variant: string; price: number; quantity: number; image: keyof typeof storeProductImages }[] = [{ name: order.product, description: "18K Yellow Gold · Brilliant finish", sku: "RG-6-YG-100", variant: "Size 6", price: firstPrice, quantity: firstQuantity, image: order.image }];
  if (order.items > 1) lines.push({ name: "Diamond Stud Earrings", description: "18K White Gold · 0.50 ct (pair)", sku: "ER-1-WG-050", variant: "0.50 ct", price: subtotal - firstPrice * firstQuantity, quantity: 1, image: "gold-hoop-earrings" });
  return { total, shipping, discount, subtotal, vat, lines };
}
export function addressIssues(address: OrderAddress) {
  return Object.values(address).every((value) => value.trim()) ? [] : ["Complete every address field."];
}
