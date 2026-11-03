import type { Order, OrderAction, OrderStatus, OrderTab } from "./types";

import ring from "@/app/images/account/ring.jpg";
import hoops from "@/app/images/account/hoops.jpg";
import clover from "@/app/images/account/clover.jpg";
import infinity from "@/app/images/account/infinity.png";
import tennis from "@/app/images/account/tennis.png";
import earings from "@/app/images/account/earings.png";
import bracelet from "@/app/images/account/bracelet.png";

export const ORDERS: Order[] = [
  {
    id: "SID-284731", placedOn: "2026-09-17", status: "shipped",
    dateLabel: "Expected delivery", dateValue: "25 – 28 Sep 2026", total: 4222, currency: "USD",
    items: [
      { id: "1", brand: "Maison Éclat", name: "Solitaire Diamond Ring", variant: "18K Gold • Size 7", quantity: 1, image: ring.src },
      { id: "2", brand: "Maison Éclat", name: "Éclat Hoop Earrings", variant: "18K Gold • One size", quantity: 1, image: hoops.src },
      { id: "3", brand: "Velune", name: "Clover Necklace", variant: "18K Gold • Malachite", quantity: 1, image: clover.src },
    ],
  },
  {
    id: "SID-281990", placedOn: "2026-09-05", status: "delivered",
    dateLabel: "Delivered on", dateValue: "09 Sep 2026", total: 1680, currency: "USD",
    items: [
      { id: "4", brand: "Atelier Noor", name: "Infinity Ring", variant: "18K Gold • Size 6", quantity: 1, image: infinity.src },
      { id: "5", brand: "Maison Éclat", name: "Tennis Bracelet", variant: "18K Gold • One size", quantity: 1, image: tennis.src },
    ],
  },
  {
    id: "SID-279558", placedOn: "2026-08-28", status: "processing",
    dateLabel: "Estimated delivery", dateValue: "02 – 06 Sep 2026", total: 2140, currency: "USD",
    items: [{ id: "6", brand: "Lumière", name: "Pear Drop Earrings", variant: "18K Gold • Diamond", quantity: 1, image: earings.src }],
  },
  {
    id: "SID-276221", placedOn: "2026-08-14", status: "returned",
    dateLabel: "Refunded on", dateValue: "20 Aug 2026", total: 980, currency: "USD",
    items: [{ id: "7", brand: "Velune", name: "Clover Bracelet", variant: "18K Gold • Malachite", quantity: 1, image: bracelet.src }],
  },
];
export const TAB_STATUSES: Record<OrderTab, OrderStatus[] | null> = {
  all: null,
  "in-progress": ["processing", "shipped"],
  delivered: ["delivered"],
  returns: ["returned"],
  cancelled: ["cancelled"],
};

export const STATUS_ACTIONS: Record<OrderStatus, OrderAction[]> = {
  shipped: [
    { id: "track", label: "Track Order", primary: true },
    { id: "details", label: "View Details" },
    { id: "return-start", label: "Start Return" },
    { id: "invoice", label: "Download Invoice" },
  ],
  delivered: [
    { id: "buy-again", label: "Buy Again", primary: true },
    { id: "review", label: "Write Review" },
    { id: "return-item", label: "Return Item" },
    { id: "invoice", label: "Download Invoice" },
  ],
  processing: [
    { id: "details", label: "View Details", primary: true },
    { id: "cancel", label: "Cancel Order" },
  ],
  returned: [
    { id: "details", label: "View Details", primary: true },
    { id: "buy-again", label: "Buy Again" },
  ],
  cancelled: [
    { id: "details", label: "View Details", primary: true },
    { id: "buy-again", label: "Buy Again" },
  ],
};