import type { StaticImageData } from "next/image";
import { 
  GridIcon, 
  PackageIcon, 
  HeartIcon, 
  SlidersIcon, 
  MapPinIcon, 
  CreditCardIcon, 
  UserIcon, 
  LockIcon, 
  BellIcon, 
  HelpCircleIcon 
} from "@/components/Icons";
import type { Brand, NavItem, Order, Product } from "./types";

import ringImg from "@/app/images/account/ring.jpg";
import hoopsImg from "@/app/images/account/hoops.jpg";
import cloverImg from "@/app/images/account/clover.jpg";
import pendantImg from "@/app/images/account/pendant.jpg";
import dropsImg from "@/app/images/account/drops.jpg";
import brand1Img from "@/app/images/account/brand-1.jpg";
import brand2Img from "@/app/images/account/brand-2.jpg";
import brand3Img from "@/app/images/account/brand-3.jpg";
import recentRingImg from "@/app/images/account/recent-ring.jpg";
import recentHoopsImg from "@/app/images/account/recent-hoops.jpg";
import recentCloverImg from "@/app/images/account/recent-clover.jpg";
import recentInfinityImg from "@/app/images/account/recent-infinity.jpg";

export const navItems: NavItem[] = [
  { label: "Overview", href: "/account", icon: GridIcon },
  { label: "Orders", href: "/account/orders", icon: PackageIcon },
  { label: "Wishlist", href: "/account/wishlist", icon: HeartIcon },
  { label: "Followed Brands", href: "/account/brands", icon: SlidersIcon },
  { label: "Addresses", href: "/account/addresses", icon: MapPinIcon },
  { label: "Payment Methods", href: "/account/payments", icon: CreditCardIcon },
  { label: "Profile & Preferences", href: "/account/profile", icon: UserIcon },
  { label: "Security", href: "/account/security", icon: LockIcon },
  { label: "Notifications", href: "/account/notifications", icon: BellIcon },
  { label: "Help", href: "/account/help", icon: HelpCircleIcon },
];

export const user = { name: "John Doe", firstName: "John", email: "you@email.com" };

export const recentOrder: Order = {
  id: "SID-284731",
  status: "Shipped",
  placedOn: "17 Sep 2026",
  eta: "25 – 28 Sep",
  total: 4222,
  items: [
    { id: "1", name: "Solitaire ring", image: ringImg },
    { id: "2", name: "Hoop earrings", image: hoopsImg },
    { id: "3", name: "Clover necklace", image: cloverImg },
  ],
};

export const wishlistPreview = [
  { id: "w1", name: "Diamond ring", image: ringImg },
  { id: "w2", name: "Pendant", image: pendantImg },
  { id: "w3", name: "Drop earrings", image: dropsImg },
];

export const brands = [
  { id: "b1", name: "Maison Éclat", tagline: "Timeless Brilliance", image: brand1Img },
  { id: "b2", name: "Veluna", tagline: "Modern Elegance", image: brand2Img },
  { id: "b3", name: "Atelier Noor", tagline: "Rare by Design", image: brand3Img },
];

export const recentlyViewed = [
  { id: "p1", name: "Solitaire Diamond Ring", brand: "Maison Éclat", material: "18K Gold · Diamond", price: 1250, image: recentRingImg },
  { id: "p2", name: "Éclat Hoop Earrings", brand: "Maison Éclat", material: "18K Gold", price: 1240, image: recentHoopsImg },
  { id: "p3", name: "Clover Necklace", brand: "Veluna", material: "18K Gold · Malachite", price: 1420, image: recentCloverImg },
  { id: "p4", name: "Infinity Ring", brand: "Atelier Noor", material: "18K Gold · Diamond", price: 1680, image: recentInfinityImg },
];

export const fmt = (n: number) => `$${n.toLocaleString("en-US")}`;