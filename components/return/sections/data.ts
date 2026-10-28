import {
  PackageIcon,
  MessageCircleIcon,
  TruckIcon,
  FileTextIcon,
  RotateCcwIcon,
  RefreshArrowsIcon,
  ClockIcon,
  GiftBoxIcon,
  GlobeIcon,
  ShieldCheckIcon,
  CreditCardIcon,
  ReturnBoxIcon,
  HelpCircleIcon,
} from "@/components/Icons";

// 1. "How Returns Work" 5 Addımlı Proses Məlumatları (İkonlar birbaşa components/Icons.tsx-dən)
export const RETURN_STEPS = [
  {
    number: 1,
    title: "Select Eligible Item",
    mobileTitle: "Select Item",
    desc: "Choose the item from your orders.",
    icon: PackageIcon,
  },
  {
    number: 2,
    title: "Choose Reason",
    mobileTitle: "Choose Reason",
    desc: "Tell us the reason for return or exchange.",
    icon: MessageCircleIcon,
  },
  {
    number: 3,
    title: "Choose Return Method",
    mobileTitle: "Return Method",
    desc: "See available options (e.g. courier).",
    icon: TruckIcon,
  },
  {
    number: 4,
    title: "Review & Submit",
    mobileTitle: "Review & Submit",
    desc: "Confirm your request and get instructions.",
    icon: FileTextIcon,
  },
  {
    number: 5,
    title: "Track & Refund",
    mobileTitle: "Track & Refund",
    desc: "Track your return and receive your refund or exchange.",
    icon: RotateCcwIcon,
  },
];

// 2. Yuxarı sıra: 3 Məlumat Kartı
export const TOP_CARDS = [
  {
    id: "methods",
    title: "Return Methods",
    icon: TruckIcon,
    desc: "Available return methods depend on the seller, product type and your location.",
    bullets: [
      "Courier pickup (where available)",
      "Drop-off at partner locations",
      "Follow return instructions provided after approval",
    ],
    linkText: "Learn more",
  },
  {
    id: "refunds",
    title: "Refunds & Exchanges",
    icon: RefreshArrowsIcon,
    desc: "Once we receive and review your return, we will process your refund or exchange according to the applicable policy.",
    bullets: [
      "Refund to original payment method",
      "Exchange for another size or product (where available)",
      "Processing time may vary by seller.",
    ],
    linkText: "View details",
  },
  {
    id: "timeline",
    title: "Return Timeline",
    icon: ClockIcon,
    desc: "The return and refund timeline depends on the seller, product type and shipping method.",
    bullets: [
      "Return approval: 1–3 business days",
      "Item received and inspected: 2–5 days",
      "Refund processing: 3–7 business days (after approval)",
    ],
    linkText: "See timeline",
  },
];

// 3. Aşağı sıra: 2 Məlumat Kartı
export const BOTTOM_CARDS = [
  {
    id: "gift",
    title: "Gift Returns",
    icon: GiftBoxIcon,
    desc: "Received a gift? You can return eligible items using the order number or contact our support team.",
    linkText: "Gift returns",
    mobileDesc: "Information for gift purchases.",
  },
  {
    id: "international",
    title: "International Returns",
    icon: GlobeIcon,
    desc: "For international orders, return options and costs may vary by country and seller. Please check the item details or contact our support team.",
    linkText: "International returns",
    mobileDesc: "Options for international orders",
  },
];

// 4. Tez-tez Verilən Suallar (FAQ)
export const FAQ_COL_1 = [
  {
    id: "faq-1",
    question: "Which items are eligible for return or exchange?",
    answer:
      "Most items in their original, unworn condition with security tags and luxury packaging intact are eligible within 14 days of delivery. Excluded items include custom pieces, engraved jewellery, and opened pierced earrings.",
  },
  {
    id: "faq-2",
    question: "How long do refunds take?",
    answer:
      "Once your item is received and inspected (typically 2–5 business days), approved refunds are processed within 3–7 business days back to your original payment method.",
  },
  {
    id: "faq-3",
    question: "Can I exchange my item for a different size or product?",
    answer:
      "Yes! Size exchanges are available if the seller has stock. You can choose 'Exchange' during the return request process.",
  },
  {
    id: "faq-4",
    question: "Do I have to pay for return shipping?",
    answer:
      "Standard domestic returns are covered by SIDRA and partner sellers. International returns or special courier requests may incur shipping fees depending on the destination and seller.",
  },
];

export const FAQ_COL_2 = [
  {
    id: "faq-5",
    question: "Are custom-made or personalized items returnable?",
    answer:
      "Custom-made, bespoke, and personalized engraved jewellery cannot be returned or exchanged unless there is a confirmed manufacturing defect.",
  },
  {
    id: "faq-6",
    question: "Can I return earrings?",
    answer:
      "For hygiene and safety reasons, pierced earrings can only be returned if the protective tamper-evident seal is completely unopened and intact.",
  },
  {
    id: "faq-7",
    question: "What if my item is damaged or defective?",
    answer:
      "If you receive a damaged or flawed piece, please notify our support team within 48 hours of delivery with photos for an immediate replacement or full refund.",
  },
  {
    id: "faq-8",
    question: "How do I track my return?",
    answer:
      "Once your return request is approved, you will receive a tracking link via email. You can also monitor real-time parcel progress in your account under My Account > Returns.",
  },
];

// 5. Alt Dəyər Təklifləri (Trust Bar)
export const TRUST_BAR_ITEMS = [
  {
    title: "Authentic Jewellery",
    subtitle: "Verified suppliers",
    icon: ShieldCheckIcon,
  },
  {
    title: "Secure Payments",
    subtitle: "PCI-DSS compliant",
    icon: CreditCardIcon,
  },
  {
    title: "Easy Returns",
    subtitle: "Support assured",
    icon: ReturnBoxIcon,
  },
  {
    title: "Global Shipping",
    subtitle: "Tracked worldwide",
    icon: GlobeIcon,
  },
  {
    title: "Dedicated Support",
    subtitle: "We're here to help",
    icon: HelpCircleIcon,
  },
];
