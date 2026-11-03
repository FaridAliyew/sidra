"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { user } from "./data";

interface HeroContent {
  title: string;
  description: string;
  crumb?: string; // breadcrumb-un son hissəsi (overview üçün yoxdur)
  welcome?: boolean;
}

const DEFAULT_CONTENT: HeroContent = {
  title: "My Account",
  description: "Manage your orders, wishlist and account settings all in one place.",
  welcome: true,
};

const CONTENT: Record<string, HeroContent> = {
  "/account/orders": {
    title: "My Orders",
    description: "View, track and manage your purchases.",
    crumb: "Orders",
  },
};

export default function Hero() {
  const pathname = usePathname();
  const content = CONTENT[pathname] ?? DEFAULT_CONTENT;

  return (
    <div className="relative flex min-h-[164px] items-center overflow-hidden bg-gradient-to-r from-sand via-[#EADFD2] to-[#D9C3AE] sm:min-h-[212px]">
      <div aria-hidden className="absolute inset-0 bg-[url('@/app/images/account/hero.jpg')] bg-cover bg-right" />
      <div className="relative mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <nav aria-label="Breadcrumb" className="hidden text-[10px] text-muted sm:block">
          <Link href="/">Home</Link> <span aria-hidden>›</span>{" "}
          {content.crumb ? (
            <>
              <Link href="/account">My Account</Link> <span aria-hidden>›</span>{" "}
              <span aria-current="page">{content.crumb}</span>
            </>
          ) : (
            <span aria-current="page">My Account</span>
          )}
        </nav>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl">{content.title}</h1>
        {content.welcome && (
          <p className="mt-1 font-serif text-lg sm:text-xl">Welcome back, {user.firstName}</p>
        )}
        <p className="mt-1 max-w-xs text-xs text-muted sm:max-w-sm sm:text-sm">{content.description}</p>
      </div>
    </div>
  );
}