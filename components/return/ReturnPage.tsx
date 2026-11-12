"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AccountSidebar } from "./AccountSidebar";

// İç dizayn hissələri (Sections)
import { ReturnHero } from "./sections/ReturnHero";
import { ReturnEligibility } from "./sections/ReturnEligibility";
import { HowReturnsWork } from "./sections/HowReturnsWork";
import { ReturnInfoCards } from "./sections/ReturnInfoCards";
import { ReturnFaq } from "./sections/ReturnFaq";
import { ReturnTrustBar } from "./sections/ReturnTrustBar";

export default function ReturnPage() {
  const { currentUser, isReady } = useAuth();
  const router = useRouter();

  // Hər səhifə açıldıqda pəncərəni ən yuxarıya sürüşdürürük (scroll to top)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  // Əgər istifadəçi login olmayıbsa, birbaşa /sign-in səhifəsinə yönləndiririk
  useEffect(() => {
    if (isReady && !currentUser) {
      router.push("/sign-in");
    }
  }, [isReady, currentUser, router]);

  // Auth yoxlanışı bitənə qədər və ya login deyilsə səhifəni göstərmirik
  if (!isReady || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-100">
        <div className="size-8 rounded-full border-2 border-ink border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#faf6f1] text-ink font-sans">
      {/* 1. Global Header */}
      <Header />

      {/* 2. Main Content Area */}
      <main className="flex-1 w-full pt-0 pb-12 sm:pb-16 pl-0 pr-0 bg-[#faf6f1]">
        <div className="w-full">
          <div className="flex flex-col lg:flex-row items-stretch gap-6 lg:gap-8">
            
            {/* Sol Tərəfdə Account Sidebar: Sola tam bitişik (pl-0), yuxarıdan padding və tam hündürlük (self-stretch flex flex-col) */}
            <div className="w-full lg:w-72 xl:w-80 shrink-0 pt-6 sm:pt-8 lg:pt-10 self-stretch flex flex-col">
              <AccountSidebar variant="returns" activeTab="returns" />
            </div>

            {/* Sağ Tərəfdə Returns & Exchanges Məzmunu: Sağ tərəf tam sona qədər yapışır */}
            <div className="flex-1 w-full min-w-0 space-y-6 sm:space-y-8">
              <ReturnHero />
              
              {/* Digər bölmələr sağdan səliqəli məsafəni qoruyur */}
              <div className="space-y-6 sm:space-y-8 pr-4 sm:pr-6 lg:pr-12">
                <ReturnEligibility />
                <HowReturnsWork />
                <ReturnInfoCards />
                <ReturnFaq />
              </div>
            </div>

          </div>
        </div>
      </main>

      {/* 3. Value Propositions (Trust Bar) */}
      <ReturnTrustBar />

      {/* 4. Global Footer */}
      <Footer />
    </div>
  );
}
