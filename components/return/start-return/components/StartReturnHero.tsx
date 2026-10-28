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
  onBack?: () => void;
}

export function StartReturnHero({
  title,
  subtitle,
  stepName,
  onBack,
}: StartReturnHeroProps) {
  return (
    <section className="relative overflow-hidden border border-line/70 bg-[#ecd9c7]">
      {/* Background image (100%) */}
      <Image
        src={heroSecImg}
        alt="Sidra Fine Jewellery"
        fill
        priority
        className="object-cover object-center"
      />

      {/* Overlay for text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#f4ebe1]/95 via-[#f4ebe1]/70 to-transparent" />

      {/* Content */}
      <div className="relative z-10 px-6 py-5 sm:px-8 sm:py-6 lg:px-10 flex flex-col gap-6 max-w-2xl">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="text-xs text-muted flex flex-wrap items-center gap-1.5"
        >
          <Link href="/" className="hover:text-ink transition-colors">
            Home
          </Link>
          <span>&gt;</span>
          <span className="hover:text-ink transition-colors cursor-pointer">
            My Account
          </span>
          <span>&gt;</span>
          <span className="hover:text-ink transition-colors cursor-pointer">
            Orders
          </span>
          <span>&gt;</span>
          <span className="text-muted hover:text-ink transition-colors cursor-pointer">
            {ORDER_DATA.orderNumber}
          </span>
          <span>&gt;</span>
          {onBack ? (
            <span
              onClick={onBack}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              Start a Return
            </span>
          ) : (
            <span className={stepName ? "text-muted" : "text-ink font-medium"}>
              Start a Return
            </span>
          )}
          {stepName && (
            <>
              <span>&gt;</span>
              <span className="text-ink font-medium">{stepName}</span>
            </>
          )}
        </nav>

        {/* Hero Title & Subtitle */}
        <div>
          <h1 className="text-3xl sm:text-4xl font-serif font-normal text-ink tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 text-xs sm:text-[13px] text-muted max-w-lg leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
