"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, CloseIcon, ShieldCheckIcon } from "../Icons";
import { useAuth } from "@/context/AuthContext";

type ServiceOption = {
  key: "POLISHING" | "STONE_SETTING" | "SIZE_ADJUSTMENT" | "GENERAL_REPAIR";
  title: string;
  subtitle: string;
};

const SERVICE_OPTIONS: ServiceOption[] = [
  {
    key: "POLISHING",
    title: "Professional Cleaning & Polishing",
    subtitle: "Restore brilliance, clean buildup, and remove fine surface scratches.",
  },
  {
    key: "SIZE_ADJUSTMENT",
    title: "Resizing & Fit Alteration",
    subtitle: "Custom resizing for rings, bracelets, and necklace lengths.",
  },
  {
    key: "STONE_SETTING",
    title: "Inspection & Prong Setting",
    subtitle: "Inspect gemstones, secure loose prongs, and check setting integrity.",
  },
  {
    key: "GENERAL_REPAIR",
    title: "General Jewellery Repair",
    subtitle: "Restoration of broken clasps, chains, and structural elements.",
  },
];

type Props = {
  isOpen: boolean;
  onClose: () => void;
  defaultServiceKey?: "POLISHING" | "STONE_SETTING" | "SIZE_ADJUSTMENT" | "GENERAL_REPAIR";
};

export function BookCareModal({ isOpen, onClose, defaultServiceKey = "POLISHING" }: Props) {
  const { currentUser } = useAuth();

  const [serviceType, setServiceType] = useState<
    "POLISHING" | "STONE_SETTING" | "SIZE_ADJUSTMENT" | "GENERAL_REPAIR"
  >(defaultServiceKey);
  const [itemDescription, setItemDescription] = useState("");
  const [storeLocation, setStoreLocation] = useState("Port Baku Mall");
  const [appointmentDate, setAppointmentDate] = useState(() => {
    // Tomorrow by default
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split("T")[0];
  });

  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [trackingCode, setTrackingCode] = useState<string | null>(null);
  const [errorText, setErrorText] = useState("");

  useEffect(() => {
    if (defaultServiceKey) {
      setServiceType(defaultServiceKey);
    }
  }, [defaultServiceKey]);

  useEffect(() => {
    if (!isOpen) {
      setStatus("idle");
      setErrorText("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemDescription.trim() || status === "submitting") return;

    const token =
      currentUser?.accessToken ||
      (typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null);

    if (!token) {
      // Prompt user or offer WhatsApp
      setStatus("error");
      setErrorText("Onlayn izləmə kodu ilə sifariş vermək üçün zəhmət olmasa daxil olun.");
      return;
    }

    setStatus("submitting");
    setErrorText("");

    try {
      const res = await fetch("/api/repairs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          serviceType,
          itemDescription: itemDescription.trim(),
          storeLocation,
          appointmentDate: new Date(`${appointmentDate}T12:00:00Z`).toISOString(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setStatus("success");
        setTrackingCode(data.trackingCode || `SID-REP-${data.id || Math.floor(1000 + Math.random() * 9000)}`);
      } else {
        setStatus("error");
        setErrorText(data.message || data.error || "Xidmət sifarişi yaradılarkən xəta baş verdi.");
      }
    } catch {
      setStatus("error");
      setErrorText("Serverlə əlaqə qurularkən xəta baş verdi.");
    }
  };

  const whatsappMessage = encodeURIComponent(
    `Salam, SIDRA zərgərlik qayğısı üçün müraciət etmək istəyirəm.\n\nXidmət: ${
      SERVICE_OPTIONS.find((s) => s.key === serviceType)?.title
    }\nMəmulat: ${itemDescription || "Zərgərlik əşyası"}\nFilial: ${storeLocation}\nTarix: ${appointmentDate}`
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-cream-50 p-6 shadow-2xl transition-all sm:p-8 text-ink">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute right-4 top-4 grid size-8 cursor-pointer place-items-center rounded-full text-ink-soft hover:bg-cream-200 hover:text-ink transition-colors"
        >
          <CloseIcon width={16} height={16} />
        </button>

        {status === "success" ? (
          /* Confirmation State */
          <div className="py-4 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-100 text-emerald-700">
              <ShieldCheckIcon width={32} height={32} />
            </div>

            <h3 className="mt-4 font-serif text-2xl text-ink">
              Sifarişiniz Qeydə Alındı!
            </h3>
            <p className="mt-2 text-xs text-ink-soft leading-relaxed max-w-sm mx-auto">
              Zərgərlik məmulatınızın qulluq və təmir xidməti rəsmi sistemə daxil edildi.
            </p>

            {/* Tracking Code Box */}
            <div className="mt-5 rounded-xl border border-line bg-white p-4 shadow-2xs">
              <span className="text-[11px] uppercase tracking-wider text-muted font-medium">
                Xidmət İzləmə Kodu
              </span>
              <p className="mt-1 font-mono text-xl font-bold tracking-wider text-ink">
                {trackingCode}
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-line/60 pt-3 text-[11.5px] text-ink-soft">
                <span>Təhvil nöqtəsi:</span>
                <span className="font-semibold text-ink">{storeLocation}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[11.5px] text-ink-soft">
                <span>Tarix:</span>
                <span className="font-semibold text-ink">{appointmentDate}</span>
              </div>
            </div>

            <p className="mt-4 text-[11.5px] text-muted">
              Butikimizdə təhvil verərkən bu kodu təqdim etməyiniz kifayətdir.
            </p>

            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full cursor-pointer rounded-full bg-ink py-3 text-xs font-semibold text-white transition-colors hover:bg-ink-soft"
            >
              Tamam
            </button>
          </div>
        ) : (
          /* Booking Form */
          <div>
            <div className="pr-6">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-gold-dark">
                SIDRA Atelier Concierge
              </span>
              <h3 className="mt-1 font-serif text-2xl text-ink">
                Book a Care Service
              </h3>
              <p className="mt-1 text-xs text-ink-soft leading-relaxed">
                Peşəkar zərgər ustalarımız tərəfindən təmizləmə, ölçü dəyişimi və bərpa xidməti.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {/* Service Type Selection */}
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Xidmət Növü
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SERVICE_OPTIONS.map((opt) => {
                    const isSelected = serviceType === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setServiceType(opt.key)}
                        className={`cursor-pointer rounded-xl border p-2.5 text-left transition-all ${
                          isSelected
                            ? "border-ink bg-white ring-1 ring-ink shadow-2xs"
                            : "border-line bg-white/70 hover:bg-white text-ink-soft"
                        }`}
                      >
                        <p className="text-xs font-semibold text-ink">{opt.title}</p>
                        <p className="mt-0.5 text-[10.5px] text-muted line-clamp-1">
                          {opt.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Item Description */}
              <div>
                <label
                  htmlFor="care-item-desc"
                  className="block text-xs font-semibold text-ink mb-1"
                >
                  Zərgərlik Məmulatı və İstəyiniz
                </label>
                <input
                  id="care-item-desc"
                  type="text"
                  required
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  placeholder="Məsələn: 18K Qızıl təkqaş üzük, ölçü 16.5 edilsin"
                  className="h-10 w-full rounded-xl border border-line bg-white px-3.5 text-xs text-ink placeholder:text-muted focus:border-ink focus:outline-none"
                />
              </div>

              {/* Location & Date */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="care-location"
                    className="block text-xs font-semibold text-ink mb-1"
                  >
                    Təhvil Butiki
                  </label>
                  <select
                    id="care-location"
                    value={storeLocation}
                    onChange={(e) => setStoreLocation(e.target.value)}
                    className="h-10 w-full rounded-xl border border-line bg-white px-3 text-xs text-ink focus:border-ink focus:outline-none"
                  >
                    <option value="Port Baku Mall">Port Baku Mall Butiki</option>
                    <option value="Boutique Courier">Sığortalı Kuryer Təhvili</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="care-date"
                    className="block text-xs font-semibold text-ink mb-1"
                  >
                    Randevu Tarixi
                  </label>
                  <input
                    id="care-date"
                    type="date"
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-line bg-white px-3 text-xs text-ink focus:border-ink focus:outline-none"
                  />
                </div>
              </div>

              {/* Error Alert */}
              {status === "error" && errorText && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  <p>{errorText}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <Link
                      href="/sign-in?redirect=/jewellery"
                      className="font-semibold underline hover:text-red-800"
                    >
                      Daxil olun
                    </Link>
                    <span>və ya</span>
                    <a
                      href={`https://wa.me/994502104420?text=${whatsappMessage}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-emerald-700 underline"
                    >
                      WhatsApp ilə göndərin
                    </a>
                  </div>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
                <button
                  type="submit"
                  disabled={status === "submitting"}
                  className="flex flex-1 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-ink py-2.5 text-xs font-medium text-white transition-colors hover:bg-ink-soft disabled:opacity-60"
                >
                  {status === "submitting" ? (
                    <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : (
                    <>
                      <span>Sifarişi Təsdiqlə</span>
                      <ArrowRightIcon width={13} height={13} />
                    </>
                  )}
                </button>

                <a
                  href={`https://wa.me/994502104420?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-full border border-line bg-white/80 px-4 py-2.5 text-xs font-medium text-ink transition-colors hover:bg-cream-100"
                >
                  <span>WhatsApp Concierge</span>
                </a>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
