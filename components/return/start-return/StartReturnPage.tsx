"use client";

import React, { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

// 1. Shared (Ortaq) komponentlər
import { StartReturnHero } from "./components/StartReturnHero";
import { StepIndicator } from "./components/StepIndicator";
import { StartReturnPromoBanner } from "./components/StartReturnPromoBanner";
import { StartReturnTrustBar } from "./components/StartReturnTrustBar";

// 2. Addım (Step) komponentləri
import { Step1SelectItems } from "./steps/Step1SelectItems";
import { Step2Reason } from "./steps/Step2Reason";
import { Step3ReturnMethod } from "./steps/Step3ReturnMethod";
import { Step4ReviewConfirm } from "./steps/Step4ReviewConfirm";
import { Step5Confirmation } from "./steps/Step5Confirmation";
import { Step6Tracking } from "./steps/Step6Tracking";

export type ReturnStep = 1 | 2 | 3 | 4 | 5 | 6;

export default function StartReturnPage() {
  const [currentStep, setCurrentStep] = useState<ReturnStep>(1);
  const [selectedItems, setSelectedItems] = useState<string[]>(["item-ring"]);
  const [selectedMethod, setSelectedMethod] = useState("courier");
  const [pickupDate, setPickupDate] = useState("Fri, 12 Sep 2026");
  const [timeSlot, setTimeSlot] = useState("10:00 - 14:00");

  const toggleItem = (id: string) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Hər addıma uyğun başlıq və açıqlama konfiqurasiyası (Addım 1-4 üçün)
  const STEP_CONFIG = {
    1: {
      title: "Start a Return",
      subtitle: "Select the item(s) you want to return and tell us the reason.",
      stepName: undefined,
      onBack: undefined,
    },
    2: {
      title: "Tell us why you're returning it",
      subtitle: "Your feedback helps us improve and ensures a better experience for everyone.",
      stepName: "Return Reason",
      onBack: () => setCurrentStep(1),
    },
    3: {
      title: "Choose your return method",
      subtitle: "Select how you would like to return your item.",
      stepName: "Return Method",
      onBack: () => setCurrentStep(2),
    },
    4: {
      title: "Review & Confirm Return",
      subtitle: "One final check before you submit your return.",
      stepName: "Refund",
      onBack: () => setCurrentStep(3),
    },
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-cream-100 text-ink font-sans">
      {/* Global Header */}
      <Header />

      {/* Main Content Area */}
      <main className="flex-1 w-full py-5 sm:py-6 lg:py-8 px-4 sm:px-6 lg:px-12">
        <div className="max-w-[1240px] mx-auto space-y-6 sm:space-y-8">
          
          {/* Addım 1 - 4: Standart Hero və StepIndicator göstərilir */}
          {currentStep <= 4 && (
            <>
              <StartReturnHero
                title={STEP_CONFIG[currentStep as 1 | 2 | 3 | 4].title}
                subtitle={STEP_CONFIG[currentStep as 1 | 2 | 3 | 4].subtitle}
                stepName={STEP_CONFIG[currentStep as 1 | 2 | 3 | 4].stepName}
                onBack={STEP_CONFIG[currentStep as 1 | 2 | 3 | 4].onBack}
              />

              <StepIndicator currentStep={currentStep} />
            </>
          )}

          {/* Addım 1: Məhsul Seçimi */}
          {currentStep === 1 && (
            <Step1SelectItems
              selectedItems={selectedItems}
              onToggleItem={toggleItem}
              onContinue={() => setCurrentStep(2)}
            />
          )}

          {/* Addım 2: Qaytarma Səbəbi */}
          {currentStep === 2 && (
            <Step2Reason
              selectedItems={selectedItems}
              onBack={() => setCurrentStep(1)}
              onContinue={() => setCurrentStep(3)}
            />
          )}

          {/* Addım 3: Qaytarma Üsulu */}
          {currentStep === 3 && (
            <Step3ReturnMethod
              selectedItems={selectedItems}
              selectedMethod={selectedMethod}
              onSelectMethod={setSelectedMethod}
              pickupDate={pickupDate}
              onSelectDate={setPickupDate}
              timeSlot={timeSlot}
              onSelectTimeSlot={setTimeSlot}
              onBack={() => setCurrentStep(2)}
              onContinue={() => setCurrentStep(4)}
            />
          )}

          {/* Addım 4: Yekun Təsdiq */}
          {currentStep === 4 && (
            <Step4ReviewConfirm
              selectedItems={selectedItems}
              selectedMethod={selectedMethod}
              pickupDate={pickupDate}
              timeSlot={timeSlot}
              onEditStep={(step) => setCurrentStep(step as ReturnStep)}
              onBack={() => setCurrentStep(3)}
              onConfirm={() => setCurrentStep(5)}
            />
          )}

          {/* Addım 5: Təsdiq və QR Kod (Confirmation) */}
          {currentStep === 5 && (
            <Step5Confirmation
              onTrackReturn={() => setCurrentStep(6)}
              orderNumber="SID-281990"
              returnId="RET-219804"
            />
          )}

          {/* Addım 6: Canlı İzləmə və Tarixçə (Live Tracking) */}
          {currentStep === 6 && (
            <Step6Tracking
              onBackToConfirmation={() => setCurrentStep(5)}
              orderNumber="SID-281990"
              returnId="RET-219804"
            />
          )}

          {/* Ortaq Promo Banner */}
          <StartReturnPromoBanner
            title={
              currentStep >= 5
                ? "Every return helps a brighter tomorrow."
                : currentStep === 1
                ? "Every return brings a brighter tomorrow."
                : "A more meaningful tomorrow."
            }
            subtitle={
              currentStep >= 5
                ? "Sustainable choices make lasting beauty possible."
                : currentStep === 1
                ? "Because trust is a part of every piece."
                : "Jewellery lives further when trust lives longer."
            }
            buttonText={
              currentStep >= 5
                ? "Learn More →"
                : currentStep === 1
                ? "Learn More →"
                : "Discover Our Values →"
            }
          />

          {/* Ortaq Trust Bar */}
          <StartReturnTrustBar />
        </div>
      </main>

      {/* Global Footer */}
      <Footer />
    </div>
  );
}
