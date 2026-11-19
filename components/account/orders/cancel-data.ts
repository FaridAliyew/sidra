import ring from "@/app/images/account/ring.jpg";
import clover from "@/app/images/account/clover.jpg";
import earings from "@/app/images/account/earings.png";

export interface CancelItem {
  id: string;
  brand: string;
  name: string;
  variant: string;
  quantity: number;
  price: number;
  image: string;
  eligibility: "eligible" | "limited";
}

export interface CancelOrder {
  id: string;
  placedOn: string;
  statusLabel: string;
  statusNote: string;
  currency: string;
  items: CancelItem[];
  summary: { subtotal: number; shipping: number; tax: number; total: number };
  payment: { brand: string; last4: string; refundDays: string };
}

export const REASONS = [
  { id: "mistake", label: "Ordered by mistake" },
  { id: "mind", label: "Changed my mind" },
  { id: "other-item", label: "Found another item" },
  { id: "slow", label: "Delivery timing is too long" },
  { id: "duplicate", label: "Duplicate order" },
  { id: "other", label: "Other (please specify)" },
] as const;

const ORDERS: CancelOrder[] = [
  {
    id: "SDR128459",
    placedOn: "14 September 2026",
    statusLabel: "Preparing your order",
    statusNote: "We're getting your items ready.",
    currency: "EUR",
    items: [
      { id: "1", brand: "Lunara", name: "Classic Solitaire Ring", variant: "18K Rose Gold • Size 54", quantity: 1, price: 1290, image: ring.src, eligibility: "eligible" },
      { id: "2", brand: "Almera", name: "Floral Diamond Necklace", variant: "18K Gold • 0.5 ct", quantity: 1, price: 1890, image: clover.src, eligibility: "eligible" },
      { id: "3", brand: "Velora", name: "Pearl Drop Earrings", variant: "14K Gold • White Pearl", quantity: 1, price: 690, image: earings.src, eligibility: "limited" },
    ],
    summary: { subtotal: 3870, shipping: 0, tax: 0, total: 3870 },
    payment: { brand: "Visa", last4: "4242", refundDays: "3–10" },
  },
  {
    id: "SID-279558",
    placedOn: "28 August 2026",
    statusLabel: "Preparing your order",
    statusNote: "We're getting your items ready.",
    currency: "USD",
    items: [
      { id: "6", brand: "Lumière", name: "Pear Drop Earrings", variant: "18K Gold • Diamond", quantity: 1, price: 2140, image: earings.src, eligibility: "eligible" },
    ],
    summary: { subtotal: 2140, shipping: 0, tax: 0, total: 2140 },
    payment: { brand: "Visa", last4: "4242", refundDays: "3–10" },
  },
];

export function getCancelOrder(id: string): CancelOrder | undefined {
  return ORDERS.find((o) => o.id.toLowerCase() === id.toLowerCase());
}
