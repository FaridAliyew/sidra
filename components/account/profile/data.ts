import type { Prefs } from "./types";

export const INTERESTS = ["Rings", "Earrings", "Necklaces", "Bracelets", "Fine Jewellery", "Watches", "Accessories"];
export const MATERIALS = ["18K Gold", "White Gold", "Rose Gold", "Platinum"];
export const GEMSTONES = ["Diamond", "Emerald", "Sapphire", "Ruby", "Other"];
export const STYLES = ["Minimal", "Classic", "Statement", "Modern", "Vintage"];

export const LANGUAGES = [
  { value: "English", label: "English" },
  { value: "Azərbaycanca", label: "Azərbaycanca" },
  { value: "Türkçe", label: "Türkçe" },
];
export const COUNTRIES = ["Azerbaijan", "Türkiye", "Germany", "United Kingdom", "United States"].map((c) => ({ value: c, label: c }));
export const CURRENCIES = [
  { value: "USD", label: "USD – US Dollar" },
  { value: "EUR", label: "EUR – Euro" },
  { value: "AZN", label: "AZN – Azerbaijani Manat" },
  { value: "TRY", label: "TRY – Turkish Lira" },
];
export const RING_SIZES = ["4", "5", "6", "7", "8", "9", "10", "11", "12"].map((s) => ({ value: s, label: `${s} (US)` }));
export const NECKLACE_LENGTHS = [
  { value: "36", label: "36 cm (14 in)" },
  { value: "40", label: "40 cm (16 in)" },
  { value: "42", label: "42 cm (16 in)" },
  { value: "45", label: "45 cm (18 in)" },
  { value: "50", label: "50 cm (20 in)" },
  { value: "60", label: "60 cm (24 in)" },
];

export const INITIAL_PREFS: Prefs = {
  profile: { fullName: "John Doe", email: "john.doe@example.com", phone: "+994 50 123 45 67", dob: "1998-03-12" },
  interests: ["Rings", "Earrings", "Bracelets"],
  materials: ["18K Gold", "Rose Gold"],
  gemstones: ["Diamond"],
  styles: ["Classic"],
  comms: { offers: true, arrivals: true, priceDrops: true, brands: false },
  region: { language: "English", country: "Azerbaijan", currency: "USD" },
  personal: { ringSize: "7", necklace: "42", engraving: "" },
  shopping: { recentlyViewed: true, rememberSizes: true, recommendations: true },
};
