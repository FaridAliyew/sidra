import React from "react";
import Image from "next/image";
import Link from "next/link";
import heroSecImg from "@/app/images/heroSecImg.jpeg";
import { ORDER_DATA } from "./startReturnData";

interface StartReturnHeroProps {
  title: string;
  subtitle?: string;
  badgeText?: string;
  stepName?: string;
  orderNumber?: string;
  onBack?: () => void;
}

export function StartReturnHero({
  title,
  subtitle,
  stepName,
  orderNumber,
  onBack,
}: StartReturnHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-sm bg-[#faf6f1] min-h-[260px] sm:min-h-[300px] md:min-h-[340px] flex w-full">
      {/* Background image (100%) */}
      <Image
        src={heroSecImg}
        alt="Sidra Fine Jewellery"
        fill
        priority
        className="object-cover object-right md:object-center"
      />

      {/* Overlay for text readability: #faf6f1 rənginə uyğunlaşdırılmış gradient */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#faf6f1] via-[#faf6f1]/85 to-transparent" />

      {/* Content */}
      <div className="relative z-10 flex-1 px-6 pt-6 pb-6 sm:px-8 sm:pt-8 sm:pb-8 lg:px-10 lg:pt-10 lg:pb-10 flex flex-col justify-center max-w-2xl">
        {/* Breadcrumb Navigation (AccountSidebar-ın yuxarı kənarı ilə eyni xətt/hündürlükdə) */}
        <nav
          aria-label="Breadcrumb"
          className="mb-4 sm:mb-5 text-xs text-muted flex flex-wrap items-center gap-1.5"
        >
          <Link href="/" className="hover:text-ink transition-colors">
            Home
          </Link>
          <span aria-hidden="true">&gt;</span>
          <Link href="/return" className="hover:text-ink transition-colors">
            My Account
          </Link>
          <span aria-hidden="true">&gt;</span>
          <Link href="/return" className="hover:text-ink transition-colors">
            Orders
          </Link>
          <span aria-hidden="true">&gt;</span>
          <span className="text-muted hover:text-ink transition-colors cursor-pointer">
            {orderNumber || ORDER_DATA.orderNumber}
          </span>
          <span aria-hidden="true">&gt;</span>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="text-muted hover:text-ink transition-colors cursor-pointer"
            >
              Start a Return
            </button>
          ) : (
            <span className={stepName ? "text-muted" : "text-ink font-medium"}>
              Start a Return
            </span>
          )}
          {stepName && (
            <>
              <span aria-hidden="true">&gt;</span>
              <span className="text-ink font-medium">{stepName}</span>
            </>
          )}
        </nav>

        {/* Hero Title & Subtitle */}
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-serif font-normal text-ink tracking-tight leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm sm:text-base font-normal text-muted max-w-xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
