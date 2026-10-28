import React from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

// İç dizayn hissələri (Sections)
import { ReturnHero } from "./sections/ReturnHero";
import { ReturnEligibility } from "./sections/ReturnEligibility";
import { HowReturnsWork } from "./sections/HowReturnsWork";
import { ReturnInfoCards } from "./sections/ReturnInfoCards";
import { ReturnFaq } from "./sections/ReturnFaq";
import { ReturnTrustBar } from "./sections/ReturnTrustBar";

export default function ReturnPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-cream-100 text-ink font-sans">
      {/* 1. Global Header */}
      <Header />

      {/* 2. Main Content Area */}
      <main className="flex-1 w-full py-5 sm:py-6 lg:py-8 px-4 sm:px-6 lg:px-12">
        <div className="max-w-[1240px] mx-auto space-y-6 sm:space-y-8">
          <ReturnHero />
          <ReturnEligibility />
          <HowReturnsWork />
          <ReturnInfoCards />
          <ReturnFaq />
        </div>
      </main>

      {/* 3. Value Propositions (Trust Bar) */}
      <ReturnTrustBar />

      {/* 4. Global Footer */}
      <Footer />
    </div>
  );
}
