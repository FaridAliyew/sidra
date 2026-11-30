import type { OrderStatus } from "./types";

import ring from "@/app/images/account/ring.jpg";
import hoops from "@/app/images/account/hoops.jpg";
import clover from "@/app/images/account/clover.jpg";

export interface OrderDetailItem {
  id: string;
  brand: string;
  name: string;
  attributes: string[]; 
  quantity: number;
  price: number;
  image: string;
}

export interface TimelineStep {
  label: string;
  at?: string; 
}

export interface OrderDetails {
  id: string;
  placedOn: string;
  status: OrderStatus;
  expectedDelivery: string;
  steps: TimelineStep[];
  currentStep: number; 
  items: OrderDetailItem[];
  address: { name: string; lines: string[] };
  delivery: { method: string; window: string; note?: string };
  payment: { brand: string; last4: string };
  summary: { subtotal: number; shipping: number; taxes: number; total: number };
}

const DETAILS: OrderDetails[] = [
  {
    id: "SID-284731",
    placedOn: "17 Sep 2026",
    status: "shipped",
    expectedDelivery: "25 – 28 Sep",
    currentStep: 2,
    steps: [
      { label: "Order confirmed", at: "17 Sep 10:24" },
      { label: "Preparing", at: "18 Sep 14:32" },
      { label: "Shipped", at: "19 Sep 09:15" },
      { label: "Out for delivery" },
      { label: "Delivered" },
    ],
    items: [
      { id: "1", brand: "Maison Éclat", name: "Solitaire Diamond Ring", attributes: ["18K Gold • Diamond", "Size: 7"], quantity: 1, price: 1250, image: ring.src },
      { id: "2", brand: "Maison Éclat", name: "Éclat Hoop Earrings", attributes: ["18K Gold", "One size"], quantity: 1, price: 1240, image: hoops.src },
      { id: "3", brand: "Veluna", name: "Clover Necklace", attributes: ["18K Gold • Malachite", "Length: 42 cm"], quantity: 1, price: 1420, image: clover.src },
    ],
    address: { name: "John Doe", lines: ["Yıldız Mah, Çırağan Cad. No:12 Daire:5", "Beşiktaş, Istanbul 34349, Türkiye"] },
    delivery: { method: "Standard Insured Delivery", window: "25 – 28 Sep • FREE", note: "Tracking included" },
    payment: { brand: "Mastercard", last4: "3456" },
    summary: { subtotal: 3910, shipping: 0, taxes: 312, total: 4222 },
  },
];

export function getOrderDetails(id: string): OrderDetails | undefined {
  return DETAILS.find((o) => o.id.toLowerCase() === id.toLowerCase());
}
