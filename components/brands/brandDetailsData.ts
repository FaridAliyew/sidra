import { StaticImageData } from "next/image";

import about1 from "@/app/images/about1.png";
import craftedImg from "@/app/images/craftedImg.png";
import eclatLumiereImg from "@/app/images/eclatLumiereImg.png";
import signature1 from "@/app/images/signature1.png";
import signature2 from "@/app/images/signature2.png";
import signature3 from "@/app/images/signature3.png";

import ring1 from "@/app/images/ring1.png";
import ring2 from "@/app/images/ring2.png";
import ring3 from "@/app/images/ring3.png";
import ring4 from "@/app/images/ring4.png";
import ring5 from "@/app/images/ring5.png";
import ring6 from "@/app/images/ring6.png";
import pearis from "@/app/images/pearis.png";
import diamondsImg from "@/app/images/diamonds.png";
import gemstonesImg from "@/app/images/gemstones.png";
import img1 from "@/app/images/img1.png";
import img2 from "@/app/images/img2.png";
import img3 from "@/app/images/img3.png";
import img5 from "@/app/images/img5.png";
import img6 from "@/app/images/img6.png";

export type BrandDetailProduct = {
  id: string;
  name: string;
  specs: string;
  price: number;
  variants: number;
  image: StaticImageData;
  badge?: "Bestseller" | "New" | "Trending";
  category: "Rings" | "Earrings" | "Necklaces" | "Bracelets" | "Diamonds";
};

export type SignatureCollection = {
  id: string;
  title: string;
  subtitle: string;
  image: StaticImageData;
};

export type BrandDetail = {
  slug: string;
  name: string;
  initials: string;
  tagline: string;
  followers: string;
  rating: string;
  reviewsCount: number;
  foundedYear: string;
  city: string;
  designOrigin: string;
  aboutText: string;
  featureBanner: {
    title: string;
    tagline: string;
    description: string;
    image: StaticImageData;
  };
  signatureCollections: SignatureCollection[];
  products: BrandDetailProduct[];
};

export const BRAND_DETAILS: Record<string, BrandDetail> = {
  "maison-eclat": {
    slug: "maison-eclat",
    name: "Maison Éclat",
    initials: "ME",
    tagline: "Parisian-inspired fine jewellery for modern milestones.",
    followers: "12.8K",
    rating: "4.9",
    reviewsCount: 860,
    foundedYear: "2018",
    city: "Paris",
    designOrigin: "Paris-inspired design",
    aboutText:
      "Founded in 2018, Maison Éclat creates fine jewellery inspired by Parisian artistry and modern life. Each piece is designed to celebrate meaningful moments and crafted with responsibility for a brighter tomorrow.",
    featureBanner: {
      title: "Éclat Lumière",
      tagline: "Designed to catch the light.",
      description:
        "A celebration of brilliance and modern femininity, inspired by the beauty of everyday moments.",
      image: eclatLumiereImg,
    },
    signatureCollections: [
      {
        id: "sig-1",
        title: "Lumière",
        subtitle: "Everyday brilliance",
        image: signature1,
      },
      {
        id: "sig-2",
        title: "Éternité",
        subtitle: "Forever moments",
        image: signature2,
      },
      {
        id: "sig-3",
        title: "Atelier",
        subtitle: "Modern classics",
        image: signature3,
      },
    ],
    products: [
      {
        id: "me-prod-1",
        name: "Lumière Diamond Ring",
        specs: "18K Gold • Diamond",
        price: 1680,
        variants: 3,
        badge: "Bestseller",
        image: img1,
        category: "Rings",
      },
      {
        id: "me-prod-2",
        name: "Éclat Hoop Earrings",
        specs: "18K Gold",
        price: 1240,
        variants: 2,
        badge: "New",
        image: img3,
        category: "Earrings",
      },
      {
        id: "me-prod-3",
        name: "Celeste Pendant",
        specs: "18K Gold • Diamond",
        price: 1150,
        variants: 3,
        image: img2,
        category: "Necklaces",
      },
      {
        id: "me-prod-4",
        name: "Halo Tennis Bracelet",
        specs: "18K Gold • Diamond",
        price: 2900,
        variants: 2,
        image: img5,
        category: "Bracelets",
      },
      {
        id: "me-prod-5",
        name: "Sculpted Gold Ring",
        specs: "18K Gold",
        price: 980,
        variants: 2,
        image: ring3,
        category: "Rings",
      },
      {
        id: "me-prod-6",
        name: "Pavé Drop Earrings",
        specs: "18K Gold • Diamond",
        price: 1760,
        variants: 3,
        image: img6,
        category: "Earrings",
      },
      {
        id: "me-prod-7",
        name: "Signature Clover Pendant",
        specs: "18K Gold",
        price: 1220,
        variants: 3,
        image: gemstonesImg,
        category: "Necklaces",
      },
      {
        id: "me-prod-8",
        name: "Lumière Stack Ring",
        specs: "18K Gold • Diamond",
        price: 1450,
        variants: 3,
        image: ring6,
        category: "Rings",
      },
    ],
  },

  veluna: {
    slug: "veluna",
    name: "Veluna",
    initials: "VE",
    tagline: "Modern luxury for everyday elegance.",
    followers: "9.4K",
    rating: "4.8",
    reviewsCount: 280,
    foundedYear: "2019",
    city: "Milan",
    designOrigin: "Milan-inspired design",
    aboutText:
      "Veluna redefines modern elegance with sculptural contours and fluid silhouettes. Handcrafted in Italy using ethically sourced gold and conflict-free gemstones.",
    featureBanner: {
      title: "Veluna Aria",
      tagline: "Effortless Italian grace.",
      description:
        "Organic curves meet refined diamond accents designed for confident modern self-expression.",
      image: eclatLumiereImg,
    },
    signatureCollections: [
      {
        id: "sig-1",
        title: "Aria",
        subtitle: "Fluid elegance",
        image: signature1,
      },
      {
        id: "sig-2",
        title: "Luce",
        subtitle: "Radiant warmth",
        image: signature2,
      },
      {
        id: "sig-3",
        title: "Scultura",
        subtitle: "Modern shapes",
        image: signature3,
      },
    ],
    products: [
      {
        id: "ve-prod-1",
        name: "Veluna Solitaire Ring",
        specs: "18K Gold • Diamond",
        price: 1780,
        variants: 2,
        badge: "Bestseller",
        image: ring5,
        category: "Rings",
      },
      {
        id: "ve-prod-2",
        name: "Clover Malachite Pendant",
        specs: "18K Gold • Malachite",
        price: 1350,
        variants: 3,
        badge: "New",
        image: gemstonesImg,
        category: "Necklaces",
      },
      {
        id: "ve-prod-3",
        name: "Gold Wave Hoops",
        specs: "18K Gold",
        price: 940,
        variants: 2,
        image: ring4,
        category: "Earrings",
      },
      {
        id: "ve-prod-4",
        name: "Diamond Bar Bracelet",
        specs: "18K Gold • Diamond",
        price: 2450,
        variants: 2,
        image: ring2,
        category: "Bracelets",
      },
      {
        id: "ve-prod-5",
        name: "Pavé Curve Ring",
        specs: "18K Gold • Diamond",
        price: 1120,
        variants: 3,
        image: ring1,
        category: "Rings",
      },
      {
        id: "ve-prod-6",
        name: "Pearl Drop Huggies",
        specs: "18K Gold • Pearl",
        price: 880,
        variants: 2,
        image: pearis,
        category: "Earrings",
      },
      {
        id: "ve-prod-7",
        name: "Diamond Solstice Pendant",
        specs: "18K Gold • Diamond",
        price: 1540,
        variants: 2,
        image: diamondsImg,
        category: "Necklaces",
      },
      {
        id: "ve-prod-8",
        name: "Triple Band Ring",
        specs: "18K Gold",
        price: 1290,
        variants: 3,
        image: ring3,
        category: "Rings",
      },
    ],
  },

  "atelier-noor": {
    slug: "atelier-noor",
    name: "Atelier Noor",
    initials: "AN",
    tagline: "Timeless pieces, thoughtfully crafted.",
    followers: "15.2K",
    rating: "4.9",
    reviewsCount: 420,
    foundedYear: "2016",
    city: "Dubai",
    designOrigin: "Heritage-inspired artistry",
    aboutText:
      "Born from the cultural crossroads of the Middle East, Atelier Noor unites centuries-old gold crafting traditions with clean contemporary aesthetics.",
    featureBanner: {
      title: "Noor Celestial",
      tagline: "Inspired by midnight desert skies.",
      description:
        "Geometric gold fretwork intertwined with luminous diamond clusters that celebrate light and geometry.",
      image: eclatLumiereImg,
    },
    signatureCollections: [
      {
        id: "sig-1",
        title: "Noor",
        subtitle: "Luminous heritage",
        image: signature1,
      },
      {
        id: "sig-2",
        title: "Sahra",
        subtitle: "Desert warmth",
        image: signature2,
      },
      {
        id: "sig-3",
        title: "Qamar",
        subtitle: "Crescent light",
        image: signature3,
      },
    ],
    products: [
      {
        id: "an-prod-1",
        name: "Celestial Crown Ring",
        specs: "18K Gold • Diamond",
        price: 2150,
        variants: 3,
        badge: "Bestseller",
        image: ring3,
        category: "Rings",
      },
      {
        id: "an-prod-2",
        name: "Emerald Drop Pendant",
        specs: "18K Gold • Emerald",
        price: 1680,
        variants: 2,
        badge: "New",
        image: gemstonesImg,
        category: "Necklaces",
      },
      {
        id: "an-prod-3",
        name: "Diamond Heritage Ring",
        specs: "18K Gold • Diamond",
        price: 1890,
        variants: 2,
        image: ring1,
        category: "Rings",
      },
      {
        id: "an-prod-4",
        name: "Filigree Gold Bangle",
        specs: "18K Gold",
        price: 2750,
        variants: 2,
        image: ring4,
        category: "Bracelets",
      },
      {
        id: "an-prod-5",
        name: "Starlight Stud Earrings",
        specs: "18K Gold • Diamond",
        price: 1180,
        variants: 3,
        image: diamondsImg,
        category: "Earrings",
      },
      {
        id: "an-prod-6",
        name: "Lapis Lazuli Signet",
        specs: "18K Gold • Lapis",
        price: 1420,
        variants: 2,
        image: ring6,
        category: "Rings",
      },
      {
        id: "an-prod-7",
        name: "Diamond Orbit Pendant",
        specs: "18K Gold • Diamond",
        price: 1980,
        variants: 2,
        image: pearis,
        category: "Necklaces",
      },
      {
        id: "an-prod-8",
        name: "Twin Band Wedding Ring",
        specs: "18K Gold",
        price: 1350,
        variants: 3,
        image: ring2,
        category: "Rings",
      },
    ],
  },

  lumea: {
    slug: "lumea",
    name: "Lumea",
    initials: "LU",
    tagline: "Brilliance for a kinder tomorrow.",
    followers: "11.1K",
    rating: "4.7",
    reviewsCount: 310,
    foundedYear: "2020",
    city: "Istanbul",
    designOrigin: "Bosphorus-inspired design",
    aboutText:
      "Lumea was established in 2020 to bring conscious luxury to the jewellery world. Using 100% recycled metals and lab-grown stones, Lumea crafts pieces that reflect kindness and beauty.",
    featureBanner: {
      title: "Lumea Solis",
      tagline: "Solar warmth and modern light.",
      description:
        "Architectural forms designed with purposeful balance, echoing the timeless sunset over the Golden Horn.",
      image: eclatLumiereImg,
    },
    signatureCollections: [
      {
        id: "sig-1",
        title: "Solis",
        subtitle: "Solar light",
        image: signature1,
      },
      {
        id: "sig-2",
        title: "Mare",
        subtitle: "Coastal tides",
        image: signature2,
      },
      {
        id: "sig-3",
        title: "Terra",
        subtitle: "Earth elements",
        image: signature3,
      },
    ],
    products: [
      {
        id: "lu-prod-1",
        name: "Solis Diamond Band",
        specs: "18K Gold • Diamond",
        price: 1980,
        variants: 3,
        badge: "Bestseller",
        image: ring6,
        category: "Rings",
      },
      {
        id: "lu-prod-2",
        name: "Sunburst Huggies",
        specs: "18K Gold • Diamond",
        price: 1120,
        variants: 2,
        badge: "New",
        image: pearis,
        category: "Earrings",
      },
      {
        id: "lu-prod-3",
        name: "Pure Solitaire Ring",
        specs: "18K Gold • 1.00 ct",
        price: 2200,
        variants: 2,
        image: ring1,
        category: "Rings",
      },
      {
        id: "lu-prod-4",
        name: "Crescent Diamond Pendant",
        specs: "18K Gold • Diamond",
        price: 1390,
        variants: 3,
        image: diamondsImg,
        category: "Necklaces",
      },
      {
        id: "lu-prod-5",
        name: "Woven Gold Bracelet",
        specs: "18K Gold",
        price: 1850,
        variants: 2,
        image: ring4,
        category: "Bracelets",
      },
      {
        id: "lu-prod-6",
        name: "Emerald Halo Ring",
        specs: "18K Gold • Emerald",
        price: 1640,
        variants: 2,
        image: ring3,
        category: "Rings",
      },
      {
        id: "lu-prod-7",
        name: "Duo Gemstone Pendant",
        specs: "18K Gold • Sapphire",
        price: 1250,
        variants: 2,
        image: gemstonesImg,
        category: "Necklaces",
      },
      {
        id: "lu-prod-8",
        name: "Twin Stacking Band",
        specs: "18K Gold",
        price: 890,
        variants: 3,
        image: ring2,
        category: "Rings",
      },
    ],
  },

  orielle: {
    slug: "orielle",
    name: "Orielle",
    initials: "OR",
    tagline: "Meaningful jewellery for every chapter.",
    followers: "8.6K",
    rating: "4.8",
    reviewsCount: 245,
    foundedYear: "2017",
    city: "Stockholm",
    designOrigin: "Scandinavian minimalism",
    aboutText:
      "Rooted in Scandinavian purity and honest craftsmanship, Orielle creates understated jewellery that celebrates quiet moments and enduring love.",
    featureBanner: {
      title: "Orielle Nord",
      tagline: "Clarity in simplicity.",
      description:
        "Minimalist settings sculpted to maximize the natural scintillation of sustainably gathered diamonds.",
      image: eclatLumiereImg,
    },
    signatureCollections: [
      {
        id: "sig-1",
        title: "Nord",
        subtitle: "Pure clarity",
        image: signature1,
      },
      {
        id: "sig-2",
        title: "Vinter",
        subtitle: "Frost brilliance",
        image: signature2,
      },
      {
        id: "sig-3",
        title: "Lys",
        subtitle: "Gentle radiance",
        image: signature3,
      },
    ],
    products: [
      {
        id: "or-prod-1",
        name: "Nord Solitaire Ring",
        specs: "18K Gold • Diamond",
        price: 1450,
        variants: 2,
        badge: "Bestseller",
        image: ring1,
        category: "Rings",
      },
      {
        id: "or-prod-2",
        name: "Minimalist Bar Necklace",
        specs: "18K Gold • Diamond",
        price: 980,
        variants: 3,
        badge: "New",
        image: diamondsImg,
        category: "Necklaces",
      },
      {
        id: "or-prod-3",
        name: "Clean Curve Band",
        specs: "18K Gold",
        price: 720,
        variants: 3,
        image: ring2,
        category: "Rings",
      },
      {
        id: "or-prod-4",
        name: "Nordic Pearl Drops",
        specs: "18K Gold • Pearl",
        price: 1100,
        variants: 2,
        image: pearis,
        category: "Earrings",
      },
      {
        id: "or-prod-5",
        name: "Slim Diamond Bangle",
        specs: "18K Gold • Diamond",
        price: 2100,
        variants: 2,
        image: ring4,
        category: "Bracelets",
      },
      {
        id: "or-prod-6",
        name: "Diamond Petal Ring",
        specs: "18K Gold • Diamond",
        price: 1320,
        variants: 2,
        image: ring5,
        category: "Rings",
      },
      {
        id: "or-prod-7",
        name: "Geometric Clover Pendant",
        specs: "18K Gold",
        price: 890,
        variants: 2,
        image: gemstonesImg,
        category: "Necklaces",
      },
      {
        id: "or-prod-8",
        name: "Pavé Contour Ring",
        specs: "18K Gold • Diamond",
        price: 1250,
        variants: 3,
        image: ring6,
        category: "Rings",
      },
    ],
  },

  celeste: {
    slug: "celeste",
    name: "Celeste",
    initials: "CE",
    tagline: "Understated luxury, enduring beauty.",
    followers: "18.3K",
    rating: "5.0",
    reviewsCount: 512,
    foundedYear: "2015",
    city: "Geneva",
    designOrigin: "Swiss precision & elegance",
    aboutText:
      "Crafted with the meticulous precision of Swiss haute joaillerie, Celeste embodies timeless prestige and exceptional diamond mastery.",
    featureBanner: {
      title: "Celeste Étoile",
      tagline: "High jewellery perfection.",
      description:
        "Individually hand-set diamonds in feather-light platinum and 18K yellow gold settings of peerless quality.",
      image: eclatLumiereImg,
    },
    signatureCollections: [
      {
        id: "sig-1",
        title: "Étoile",
        subtitle: "Constellation glory",
        image: signature1,
      },
      {
        id: "sig-2",
        title: "Haute",
        subtitle: "High artistry",
        image: signature2,
      },
      {
        id: "sig-3",
        title: "Couronne",
        subtitle: "Regal brilliance",
        image: signature3,
      },
    ],
    products: [
      {
        id: "ce-prod-1",
        name: "Étoile Diamond Tennis Bracelet",
        specs: "18K Gold • 3.50 ct",
        price: 3200,
        variants: 2,
        badge: "Bestseller",
        image: ring2,
        category: "Bracelets",
      },
      {
        id: "ce-prod-2",
        name: "Royal Diamond Cluster Ring",
        specs: "18K Gold • 2.00 ct",
        price: 2850,
        variants: 3,
        badge: "New",
        image: ring1,
        category: "Rings",
      },
      {
        id: "ce-prod-3",
        name: "Chandelier Diamond Earrings",
        specs: "18K Gold • Diamond",
        price: 2400,
        variants: 2,
        image: pearis,
        category: "Earrings",
      },
      {
        id: "ce-prod-4",
        name: "Solitaire Diamond Pendant",
        specs: "18K Gold • 1.50 ct",
        price: 2650,
        variants: 2,
        image: diamondsImg,
        category: "Necklaces",
      },
      {
        id: "ce-prod-5",
        name: "Emerald-Cut Diamond Ring",
        specs: "18K Gold • Diamond",
        price: 3100,
        variants: 2,
        image: ring3,
        category: "Rings",
      },
      {
        id: "ce-prod-6",
        name: "Diamond Eternity Band",
        specs: "18K Gold • 2.20 ct",
        price: 2350,
        variants: 3,
        image: ring6,
        category: "Rings",
      },
      {
        id: "ce-prod-7",
        name: "Clover Diamond Pendant",
        specs: "18K Gold • Diamond",
        price: 1850,
        variants: 2,
        image: gemstonesImg,
        category: "Necklaces",
      },
      {
        id: "ce-prod-8",
        name: "Wide Paved Cuff Ring",
        specs: "18K Gold",
        price: 1950,
        variants: 2,
        image: ring4,
        category: "Rings",
      },
    ],
  },
};

export const BRAND_SLUG_MAP: Record<string, string> = {
  "maison éclat": "maison-eclat",
  "maison eclat": "maison-eclat",
  veluna: "veluna",
  "atelier noor": "atelier-noor",
  lumea: "lumea",
  orielle: "orielle",
  celeste: "celeste",
};

export function getBrandSlug(name: string): string {
  const key = name.trim().toLowerCase();
  return BRAND_SLUG_MAP[key] || key.replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}
