import ring1 from "@/app/images/ring1.png";
import ring2 from "@/app/images/ring2.png";

export const ORDER_DATA = {
  orderNumber: "Order #SID-281990",
  placedDate: "05 Sep 2026",
  deliveredDate: "09 Sep 2026",
  returnEligibleUntil: "09 Oct 2026 (30 days from delivery)",
  deliveryAddress: {
    name: "John Doe",
    line1: "Yıldız Mah, Çırağan Cad. No:12 Daire:5",
    line2: "Beşiktaş, Istanbul 34349, Türkiye",
  },
};

export const ORDER_ITEMS = [
  {
    id: "item-ring",
    brand: "Atelier Noor",
    name: "Infinity Ring",
    spec: "18K Gold • Size 6 • Qty: 1",
    price: 980,
    image: ring1,
    eligible: true,
  },
  {
    id: "item-bracelet",
    brand: "Maison Éclat",
    name: "Tennis Bracelet",
    spec: "18K Gold • One size • Qty: 1",
    price: 700,
    image: ring2,
    eligible: true,
  },
];

export const RETURN_REASONS = [
  {
    id: "size",
    title: "Size or fit issue",
    desc: "The item doesn't fit or is the wrong size.",
  },
  {
    id: "not_expected",
    title: "Not as expected",
    desc: "Looks different from the photos or description.",
  },
  {
    id: "changed_mind",
    title: "Changed my mind",
    desc: "I no longer want this item.",
  },
  {
    id: "damaged",
    title: "Damaged or defective",
    desc: "The item arrived damaged or has a manufacturing defect.",
  },
  {
    id: "wrong_item",
    title: "Wrong item received",
    desc: "I received a different item.",
  },
  {
    id: "quality",
    title: "Quality issue",
    desc: "The quality is not what I expected.",
  },
  {
    id: "other",
    title: "Other",
    desc: "Please specify your reason.",
  },
];

export const RETURN_METHODS = [
  {
    id: "courier",
    title: "Courier pickup",
    price: "FREE",
    desc: "We'll pick up your package from your address.",
    bullets: [
      "Convenient pickup from your address",
      "Insured shipping",
      "Choose your preferred date and time",
    ],
  },
  {
    id: "partner_point",
    title: "Drop off at a partner point",
    price: "FREE",
    desc: "Take your package to a nearby partner location.",
    bullets: [
      "No printer needed – show QR code",
      "Wide network of partner points",
      "Insured shipping",
    ],
  },
  {
    id: "partner_store",
    title: "Return at a partner jewellery store",
    price: "FREE",
    desc: "Bring the item to an eligible partner store.",
    bullets: [
      "Personal handover to our partner",
      "Get a confirmation in store",
      "Insured shipping",
    ],
  },
];

export const WHAT_HAPPENS_NEXT_STEPS = [
  {
    step: 1,
    title: "Pickup scheduled",
    desc: "We'll pick up your package on 12 Sep 2026.",
  },
  {
    step: 2,
    title: "Package in transit",
    desc: "Your return will be on its way to our facility.",
  },
  {
    step: 3,
    title: "Received & inspected",
    desc: "We'll inspect the item (3–7 business days).",
  },
  {
    step: 4,
    title: "Refund issued",
    desc: "You'll receive your refund to the original payment method.",
  },
];

export const FLOW_STEPS = [
  { step: 1, label: "Select Items" },
  { step: 2, label: "Reason" },
  { step: 3, label: "Return Method" },
  { step: 4, label: "Refund" },
];
