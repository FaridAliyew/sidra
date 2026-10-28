import React from "react";
import Image from "next/image";
import heroSecImg from "@/app/images/heroSecImg.jpeg";

interface StartReturnPromoBannerProps {
  title?: string;
  subtitle?: string;
  buttonText?: string;
}

export function StartReturnPromoBanner({
  title = "A more meaningful tomorrow.",
  subtitle = "Jewellery lives further when trust lives longer.",
  buttonText = "Discover Our Values →",
}: StartReturnPromoBannerProps) {
  return (
    <div className="relative overflow-hidden border border-line/60 bg-[#f4ebe1]">
      {/* Background image (100%) */}
      <Image
        src={heroSecImg}
        alt="Sidra Fine Jewellery"
        fill
        className="object-cover object-center"
      />

      {/* Overlay for text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#f4ebe1]/95 via-[#f4ebe1]/70 to-transparent" />

      {/* Content */}
      <div className="relative z-10 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <h3 className="font-serif text-xl sm:text-2xl text-ink font-normal">
            {title}
          </h3>
          <p className="text-xs sm:text-sm text-muted mt-1">{subtitle}</p>
          <button
            type="button"
            className="mt-4 rounded-sm border px-8 py-2 text-xs font-medium text-ink hover:bg-white cursor-pointer"
          >
            {buttonText}
          </button>
        </div>
      </div>
    </div>
  );
}
