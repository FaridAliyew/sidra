import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, HelpCircleIcon } from "@/components/Icons";
import heroSecImg from "@/app/images/heroSecImg.jpeg";

export function ReturnHero() {
  return (
    <section className="relative overflow-hidden rounded-sm bg-[#faf6f1] min-h-[320px] md:min-h-[360px] flex w-full">
      {/* Background Image */}
      <Image
        src={heroSecImg}
        alt="Sidra Fine Jewellery Returns & Exchanges"
        fill
        priority
        className="object-cover object-right md:object-center"
      />

      {/* Overlay: Sol tərəfdən arxa fon rənginə (#faf6f1) tam uyğunlaşdırılmış gradient */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#faf6f1] via-[#faf6f1]/85 to-transparent" />

      {/* Content */}
      <div className="relative z-10 flex-1 px-6 pt-6 pb-6 sm:px-8 sm:pt-8 sm:pb-8 lg:px-10 lg:pt-10 lg:pb-10 flex flex-col justify-center max-w-2xl">
        {/* Breadcrumb (Hündürlüyü sol sidebar-ın başlanğıcı ilə eyni hizadadır) */}
        <nav
          aria-label="Breadcrumb"
          className="mb-4 sm:mb-5 text-xs text-muted flex flex-wrap items-center gap-1.5"
        >
          <Link href="/" className="hover:text-ink transition-colors">
            Home
          </Link>
          <span aria-hidden="true">&gt;</span>
          <Link href="/account" className="hover:text-ink transition-colors">
            My Account
          </Link>
          <span aria-hidden="true">&gt;</span>
          <span className="text-ink font-medium" aria-current="page">
            Returns &amp; Exchanges
          </span>
        </nav>

        <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-serif font-normal text-ink tracking-tight leading-tight">
          Returns &amp; Exchanges
        </h1>
        <p className="mt-2 text-sm sm:text-base font-medium text-ink">
          Easy and secure returns, with full transparency.
        </p>
        <p className="mt-2 text-xs sm:text-[13px] text-muted leading-relaxed">
          You can request a return or exchange for eligible items. Please check the item
          details and applicable policies before submitting a request.
        </p>

        {/* Buttons */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/return/start-return"
            className="rounded-full bg-ink px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-medium text-white flex items-center gap-2 hover:bg-ink-soft transition-colors cursor-pointer"
          >
            <span>Start a Return</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            className="rounded-full border border-line bg-white/90 px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-medium text-ink flex items-center gap-2 hover:bg-white transition-colors cursor-pointer"
          >
            <HelpCircleIcon className="w-4 h-4 text-muted" />
            <span>Contact Support</span>
          </button>
        </div>
      </div>
    </section>
  );
}
