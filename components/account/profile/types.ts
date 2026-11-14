export interface Prefs {
  profile: { fullName: string; email: string; phone: string; dob: string }; // dob = ISO (YYYY-MM-DD) or ""
  interests: string[];
  materials: string[];
  gemstones: string[];
  styles: string[];
  comms: { offers: boolean; arrivals: boolean; priceDrops: boolean; brands: boolean };
  region: { language: string; country: string; currency: string };
  personal: { ringSize: string; necklace: string; engraving: string };
  shopping: { recentlyViewed: boolean; rememberSizes: boolean; recommendations: boolean };
}

export type ObjKey = "profile" | "comms" | "region" | "personal" | "shopping";
export type ChipKey = "interests" | "materials" | "gemstones" | "styles";
