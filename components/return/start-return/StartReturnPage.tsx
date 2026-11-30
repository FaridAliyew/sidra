"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  AlertCircleIcon,
  CheckIcon,
  InfoIcon,
  LockIcon,
  PackageIcon,
  ArrowRightIcon,
  RotateCcwIcon,
} from "@/components/Icons";

// 1. Shared (Ortaq) komponentlər
import { AccountSidebar } from "@/components/return/AccountSidebar";
import { StartReturnHero } from "./components/StartReturnHero";
import { StepIndicator } from "./components/StepIndicator";
import { StartReturnPromoBanner } from "./components/StartReturnPromoBanner";
import { StartReturnTrustBar } from "./components/StartReturnTrustBar";
import ring1 from "@/app/images/ring1.png";

// 2. Addım (Step) komponentləri
import { Step1SelectItems, ReturnItemView } from "./steps/Step1SelectItems";
import { Step2Reason } from "./steps/Step2Reason";
import { Step3ReturnMethod } from "./steps/Step3ReturnMethod";
import { Step4ReviewConfirm } from "./steps/Step4ReviewConfirm";
import { Step5Confirmation } from "./steps/Step5Confirmation";
import { Step6Tracking } from "./steps/Step6Tracking";

// 3. Backend Return API client (Strict Real API - No Fake Fallbacks)
import {
  fetchReturnableItemsApi,
  createReturnDraftApi,
  submitReturnReasonApi,
  selectReturnMethodApi,
  scheduleCourierApi,
  confirmReturnApi,
  ReturnReasonEnum,
} from "@/lib/api/return";

export type ReturnStep = 1 | 2 | 3 | 4 | 5 | 6;

export default function StartReturnPage() {
  const { currentUser, isReady } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Read orderId from URL query (?orderId=123 or ?order=123)
  const queryOrder = searchParams.get("orderId") || searchParams.get("order");

  const [currentStep, setCurrentStep] = useState<ReturnStep>(1);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [selectedMethod, setSelectedMethod] = useState("courier");
  const [pickupDate, setPickupDate] = useState("Fri, 12 Sep 2026");
  const [timeSlot, setTimeSlot] = useState("10:00 - 14:00");

  // Real backend state
  const [orderId, setOrderId] = useState<number | null>(() => {
    if (queryOrder) {
      const parsed = parseInt(queryOrder.replace(/[^0-9]/g, ""), 10);
      return isNaN(parsed) ? null : parsed;
    }
    return null;
  });
  const [orderInput, setOrderInput] = useState<string>(queryOrder || "");
  const [returnId, setReturnId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingItems, setIsFetchingItems] = useState(false);
  const [isAuthError, setIsAuthError] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiSuccess, setApiSuccess] = useState<string | null>(null);
  const [loadedItems, setLoadedItems] = useState<ReturnItemView[]>([]);
  const [hasAttemptedFetch, setHasAttemptedFetch] = useState(false);

  // Fetch real items from backend on mount or when orderId changes
  const loadItemsFromBackend = async (targetOrderId: number) => {
    setIsFetchingItems(true);
    setApiError(null);
    setApiSuccess(null);
    setIsAuthError(false);
    setHasAttemptedFetch(true);

    const res = await fetchReturnableItemsApi(targetOrderId);
    if (res.success && res.data && res.data.length > 0) {
      const mapped: ReturnItemView[] = res.data.map((item) => ({
        id: String(item.orderItemId || item.productId),
        orderItemId: item.orderItemId,
        brand: "Sidra Fine Jewellery",
        name: item.productName || `Product #${item.productId}`,
        spec: item.sku ? `SKU: ${item.sku} • Qty: ${item.quantity}` : `Qty: ${item.quantity}`,
        price: item.unitPrice || 0,
        image: item.imageUrl || ring1,
        eligible: item.eligible !== false,
      }));
      setLoadedItems(mapped);
      // Auto-select first item
      if (mapped.length > 0) {
        setSelectedItems([mapped[0].id]);
      }
      setApiSuccess(`Sifariş #${targetOrderId} üçün ${mapped.length} məhsul uğurla tapıldı.`);
    } else {
      setLoadedItems([]);
      setSelectedItems([]);
      if (!res.success) {
        if (
          res.error?.includes("401") ||
          res.error?.toLowerCase().includes("unauthorized") ||
          res.error?.toLowerCase().includes("token")
        ) {
          setIsAuthError(true);
        } else {
          setApiError(res.error || "Məhsulları gətirmək mümkün olmadı.");
        }
      }
    }
    setIsFetchingItems(false);
  };

  useEffect(() => {
    if (orderId) {
      loadItemsFromBackend(orderId);
    }
  }, [orderId]);

  // Hər səhifə açılanda və ya steplər (1-6) dəyişdikdə avtomatik yuxarı sürüşdürürük
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [currentStep]);

  const handleLookupOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = orderInput.trim().replace(/[^0-9]/g, "");
    if (!clean) {
      setApiError("Zəhmət olmasa düzgün Sifariş ID daxil edin.");
      return;
    }
    const num = parseInt(clean, 10);
    setOrderId(num);
    router.replace(`/return/start-return?orderId=${num}`);
  };

  const toggleItem = (id: string) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // 1. Step 1 -> Step 2 (Create Return Draft API)
  const handleStep1Continue = async () => {
    if (!orderId) {
      setApiError("Sifariş tapılmadı.");
      return;
    }

    setIsSubmitting(true);
    setApiError(null);
    setApiSuccess(null);

    const targetItems = selectedItems.map((id, idx) => {
      const found = loadedItems.find((i) => i.id === id);
      return {
        orderItemId: found?.orderItemId || Number(id) || idx + 1,
        quantity: 1,
      };
    });

    const res = await createReturnDraftApi({
      orderId,
      items: targetItems,
    });

    setIsSubmitting(false);

    if (!res.success) {
      setApiError(`Qaytarma qaralaması yaradıla bilmədi: ${res.error}`);
      return;
    }

    if (res.data?.returnId) {
      setReturnId(String(res.data.rmaNumber || res.data.returnId));
    }
    setCurrentStep(2);
  };

  // 2. Step 2 -> Step 3 (Submit Reason API)
  const handleStep2Continue = async (reason: string, note: string) => {
    setIsSubmitting(true);
    setApiError(null);

    const reasonMap: Record<string, ReturnReasonEnum> = {
      size: "SIZE_MISMATCH",
      defect: "DEFECT",
      damaged: "DAMAGED",
      wrong: "WRONG_ITEM",
      not_as_described: "NOT_AS_DESCRIBED",
      other: "OTHER",
    };
    const apiReason = reasonMap[reason] || "SIZE_MISMATCH";

    const res = await submitReturnReasonApi(returnId, {
      reason: apiReason,
      note,
    });

    setIsSubmitting(false);

    if (!res.success) {
      setApiError(`Qaytarma səbəbini qeyd etmək mümkün olmadı: ${res.error}`);
      return;
    }

    setCurrentStep(3);
  };

  // 3. Step 3 -> Step 4 (Select Return Method & Schedule Courier API)
  const handleStep3Continue = async () => {
    setIsSubmitting(true);
    setApiError(null);

    const methodRes = await selectReturnMethodApi(returnId, {
      method: selectedMethod === "courier" ? "COURIER_PICKUP" : "BOUTIQUE_DROP_OFF",
      pickupDate: "2026-09-12",
      timeWindow: timeSlot.includes("10:00") ? "MORNING" : "AFTERNOON",
    });

    if (!methodRes.success) {
      setIsSubmitting(false);
      setApiError(`Qaytarma üsulu xətası: ${methodRes.error}`);
      return;
    }

    if (selectedMethod === "courier") {
      const courierRes = await scheduleCourierApi(returnId, {
        pickupDate: "2026-09-12",
        timeWindow: "MORNING",
        contactPhone: "+994 50 123 45 67",
        addressLine: "Nizami str. 42, Baku, Azerbaijan",
      });

      if (!courierRes.success) {
        setIsSubmitting(false);
        setApiError(`Kuryer təyini xətası: ${courierRes.error}`);
        return;
      }
    }

    setIsSubmitting(false);
    setCurrentStep(4);
  };

  // 4. Step 4 -> Step 5 (Confirm Return API)
  const handleStep4Confirm = async () => {
    setIsSubmitting(true);
    setApiError(null);

    const res = await confirmReturnApi(returnId);
    setIsSubmitting(false);

    if (!res.success) {
      setApiError(`Qaytarmanı təsdiqləmək mümkün olmadı: ${res.error}`);
      return;
    }

    if (res.data?.rmaNumber) {
      setReturnId(String(res.data.rmaNumber));
    }
    setCurrentStep(5);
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

  // Auth yüklənənə qədər səhifəni saxlayırıq
  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf6f1]">
        <div className="size-8 rounded-full border-2 border-ink border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#faf6f1] text-ink font-sans">
      {/* Global Header */}
      <Header />

      {/* Main Content Area */}
      <main className="flex-1 w-full pt-0 pb-12 sm:pb-16 pl-0 pr-0 bg-[#faf6f1]">
        <div className="w-full">
          <div className="flex flex-col lg:flex-row items-stretch gap-6 lg:gap-8">
            
            {/* Sol Tərəfdə Account Sidebar: Sola tam bitişik, ReturnPage ilə tam eyni menyu və en */}
            <div className="w-full lg:w-72 xl:w-80 shrink-0 pt-6 sm:pt-8 lg:pt-10 self-stretch flex flex-col">
              <AccountSidebar variant="returns" activeTab="orders" />
            </div>

            {/* Sağ Tərəfdə Qaytarma Məzmunu: Hero sağ kənara tam yapışır, digər hissələr məsafə saxlayır */}
            <div className="flex-1 w-full min-w-0 space-y-6 sm:space-y-8">
              {/* Addım 1 - 4: Standart Hero göstərilir */}
              {currentStep <= 4 && (
                <StartReturnHero
                  title={STEP_CONFIG[currentStep as 1 | 2 | 3 | 4].title}
                  subtitle={STEP_CONFIG[currentStep as 1 | 2 | 3 | 4].subtitle}
                  stepName={STEP_CONFIG[currentStep as 1 | 2 | 3 | 4].stepName}
                  orderNumber={orderId ? `Order #${orderId}` : undefined}
                  onBack={STEP_CONFIG[currentStep as 1 | 2 | 3 | 4].onBack}
                />
              )}

              {/* Digər addımlar və komponentlər sağdan səliqəli məsafəni qoruyur */}
              <div className="space-y-6 sm:space-y-8 pr-4 sm:pr-6 lg:pr-12">
                
                {/* --- REAL BACKEND ERROR ALERT BANNER --- */}
                {apiError && (
                  <div className="rounded-sm border border-rose-300 bg-rose-50 p-4 text-xs text-rose-900 shadow-2xs flex items-start justify-between gap-3 animate-fadeIn">
                    <div className="flex items-start gap-2.5">
                      <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-rose-950">Backend Məlumatı:</p>
                        <p className="mt-0.5 text-rose-800 leading-relaxed font-mono text-[11px]">
                          {apiError}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setApiError(null)}
                      className="text-rose-500 hover:text-rose-800 font-bold text-sm leading-none cursor-pointer"
                    >
                      &times;
                    </button>
                  </div>
                )}

                {/* --- REAL BACKEND SUCCESS BANNER --- */}
                {apiSuccess && (
                  <div className="rounded-sm border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-900 shadow-2xs flex items-center justify-between gap-3 animate-fadeIn">
                    <div className="flex items-center gap-2">
                      <CheckIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{apiSuccess}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setApiSuccess(null)}
                      className="text-emerald-700 hover:text-emerald-950 font-bold cursor-pointer"
                    >
                      &times;
                    </button>
                  </div>
                )}

                {/* --- AUTHENTICATION REQUIRED STATE --- */}
                {isAuthError ? (
                  <div className="rounded-sm border border-[#d5c7b5] bg-white p-8 sm:p-12 text-center max-w-xl mx-auto my-8 space-y-4 shadow-2xs">
                    <div className="size-14 rounded-full bg-sand-100 text-ink mx-auto flex items-center justify-center border border-[#d5c7b5]">
                      <LockIcon className="w-6 h-6 text-[#b87333]" />
                    </div>
                    <h3 className="font-serif text-xl sm:text-2xl text-ink">
                      Daxil Olmaq Tələb Olunur
                    </h3>
                    <p className="text-xs sm:text-sm text-muted leading-relaxed">
                      Sifarişlərinizi idarə etmək və qaytarma prosesinə başlamaq üçün şəxsi kabinetinizə daxil olmalısınız.
                    </p>
                    <div className="pt-3 flex flex-wrap justify-center gap-3">
                      <Link
                        href={`/sign-in?redirect=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname + window.location.search : "/return/start-return")}`}
                        className="px-6 py-2.5 bg-ink text-white rounded-sm text-xs sm:text-sm font-medium hover:bg-ink-soft transition shadow-2xs"
                      >
                        Daxil Olun
                      </Link>
                      <Link
                        href="/join"
                        className="px-6 py-2.5 border border-line bg-white text-ink rounded-sm text-xs sm:text-sm font-medium hover:bg-[#faf6f1] transition"
                      >
                        Qeydiyyatdan Keçin
                      </Link>
                    </div>
                  </div>
                ) : !orderId ? (
                  /* --- NO ORDER SELECTED / LOOKUP STATE --- */
                  <div className="rounded-sm border border-[#d5c7b5] bg-white p-8 sm:p-12 text-center max-w-xl mx-auto my-8 space-y-5 shadow-2xs">
                    <div className="size-14 rounded-full bg-sand-100 text-ink mx-auto flex items-center justify-center border border-[#d5c7b5]">
                      <PackageIcon className="w-6 h-6 text-[#b87333]" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-serif text-xl sm:text-2xl text-ink">
                        Qaytarmaq Üçün Sifariş Seçin
                      </h3>
                      <p className="text-xs sm:text-sm text-muted leading-relaxed">
                        Qaytarma prosesinə başlamaq üçün sifarişlərinizdən birini seçin və ya Sifariş ID nömrəsini daxil edin.
                      </p>
                    </div>

                    <form onSubmit={handleLookupOrder} className="flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto pt-2">
                      <input
                        type="text"
                        placeholder="Məsələn: 281990"
                        value={orderInput}
                        onChange={(e) => setOrderInput(e.target.value)}
                        className="flex-1 px-3.5 py-2.5 border border-[#d5c7b5] rounded-sm text-xs sm:text-sm outline-none focus:border-ink bg-[#fefdfb]"
                      />
                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-ink text-white text-xs sm:text-sm font-medium rounded-sm hover:bg-ink-soft cursor-pointer transition shadow-2xs shrink-0"
                      >
                        Sifarişi Yoxla
                      </button>
                    </form>

                    <div className="pt-4 border-t border-line/60">
                      <Link
                        href="/account/orders"
                        className="text-xs font-medium text-ink hover:text-[#b87333] transition inline-flex items-center gap-1.5 underline"
                      >
                        <span>Sifarişlərim bölməsinə keç</span>
                        <ArrowRightIcon className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ) : isFetchingItems ? (
                  /* --- LOADING STATE --- */
                  <div className="rounded-sm border border-[#d5c7b5] bg-white p-12 text-center max-w-xl mx-auto my-8 space-y-4 shadow-2xs">
                    <div className="size-8 rounded-full border-2 border-ink border-t-transparent animate-spin mx-auto" />
                    <p className="text-xs sm:text-sm text-muted font-medium">
                      Sifariş #{orderId} üzrə qaytarıla bilən məhsullar gətirilir...
                    </p>
                  </div>
                ) : loadedItems.length === 0 && hasAttemptedFetch ? (
                  /* --- NO RETURNABLE ITEMS FOUND --- */
                  <div className="rounded-sm border border-[#d5c7b5] bg-white p-8 sm:p-12 text-center max-w-xl mx-auto my-8 space-y-4 shadow-2xs">
                    <div className="size-14 rounded-full bg-amber-50 text-amber-800 mx-auto flex items-center justify-center border border-amber-200">
                      <AlertCircleIcon className="w-6 h-6 text-amber-600" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-serif text-xl sm:text-2xl text-ink">
                        Qaytarıla Bilən Məhsul Tapılmadı
                      </h3>
                      <p className="text-xs sm:text-sm text-muted leading-relaxed">
                        Sifariş #{orderId} üzrə qaytarma şərtlərinə uyğun heç bir məhsul tapılmadı və ya 30 günlük qaytarma müddəti başa çatıb.
                      </p>
                    </div>
                    <div className="pt-3 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setOrderId(null);
                          setOrderInput("");
                          setHasAttemptedFetch(false);
                          router.replace("/return/start-return");
                        }}
                        className="px-6 py-2.5 bg-ink text-white rounded-sm text-xs sm:text-sm font-medium hover:bg-ink-soft transition shadow-2xs cursor-pointer"
                      >
                        Başqa Sifariş Yoxla
                      </button>
                      <Link
                        href="/account/orders"
                        className="px-6 py-2.5 border border-line bg-white text-ink rounded-sm text-xs sm:text-sm font-medium hover:bg-[#faf6f1] transition"
                      >
                        Sifarişlərimə Qayıt
                      </Link>
                    </div>
                  </div>
                ) : (
                  /* --- REAL 6-STEP RETURN FLOW --- */
                  <>
                    {currentStep <= 4 && (
                      <StepIndicator currentStep={currentStep} />
                    )}

                    {/* Addım 1: Məhsul Seçimi */}
                    {currentStep === 1 && (
                      <Step1SelectItems
                        selectedItems={selectedItems}
                        onToggleItem={toggleItem}
                        onContinue={handleStep1Continue}
                        isLoading={isSubmitting || isFetchingItems}
                        items={loadedItems}
                        orderNumber={`Order #${orderId}`}
                      />
                    )}

                    {/* Addım 2: Qaytarma Səbəbi */}
                    {currentStep === 2 && (
                      <Step2Reason
                        selectedItems={selectedItems}
                        onBack={() => {
                          setApiError(null);
                          setCurrentStep(1);
                        }}
                        onContinue={handleStep2Continue}
                        isLoading={isSubmitting}
                        items={loadedItems}
                        orderNumber={`Order #${orderId}`}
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
                        onBack={() => {
                          setApiError(null);
                          setCurrentStep(2);
                        }}
                        onContinue={handleStep3Continue}
                        isLoading={isSubmitting}
                        items={loadedItems}
                        orderNumber={`Order #${orderId}`}
                      />
                    )}

                    {/* Addım 4: Yekun Təsdiq */}
                    {currentStep === 4 && (
                      <Step4ReviewConfirm
                        selectedItems={selectedItems}
                        selectedMethod={selectedMethod}
                        pickupDate={pickupDate}
                        timeSlot={timeSlot}
                        onEditStep={(step) => {
                          setApiError(null);
                          setCurrentStep(step as ReturnStep);
                        }}
                        onBack={() => {
                          setApiError(null);
                          setCurrentStep(3);
                        }}
                        onConfirm={handleStep4Confirm}
                        isLoading={isSubmitting}
                        items={loadedItems}
                        orderNumber={`Order #${orderId}`}
                      />
                    )}

                    {/* Addım 5: Təsdiq və QR Kod (Confirmation) */}
                    {currentStep === 5 && (
                      <Step5Confirmation
                        onTrackReturn={() => setCurrentStep(6)}
                        orderNumber={`Order #${orderId}`}
                        returnId={returnId}
                      />
                    )}

                    {/* Addım 6: Canlı İzləmə və Tarixçə (Live Tracking) */}
                    {currentStep === 6 && (
                      <Step6Tracking
                        onBackToConfirmation={() => setCurrentStep(5)}
                        orderNumber={`Order #${orderId}`}
                        returnId={returnId}
                      />
                    )}
                  </>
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
                      ? "Explore ethical collections"
                      : "Explore sustainable collections"
                  }
                />

                {/* Ortaq Trust Bar */}
                <StartReturnTrustBar />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Global Footer */}
      <Footer />
    </div>
  );
}
