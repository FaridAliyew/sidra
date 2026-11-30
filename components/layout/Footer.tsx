"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRightIcon,
  FacebookIcon,
  GlobeIcon,
  InstagramIcon,
  LinkedInIcon,
  YouTubeIcon,
} from "../Icons";

const NAV_LINKS = [
  { label: "About", href: "/about" },
  { label: "Careers", href: "/careers" },
  { label: "Press", href: "/press" },
  { label: "Sustainability", href: "/sustainability" },
  { label: "Help", href: "/help" },
];

const SOCIAL_LINKS = [
  { label: "Instagram", href: "https://instagram.com", icon: InstagramIcon },
  { label: "LinkedIn", href: "https://linkedin.com", icon: LinkedInIcon },
  { label: "YouTube", href: "https://youtube.com", icon: YouTubeIcon },
  { label: "Facebook", href: "https://facebook.com", icon: FacebookIcon },
];

export function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "already" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || status === "loading") return;

    setStatus("loading");
    setFeedback("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 200 || res.status === 201) {
        setStatus("success");
        setFeedback(data.message || "Bülletenimizə uğurla abunə oldunuz!");
        setEmail("");
      } else if (res.status === 409) {
        setStatus("already");
        setFeedback(data.message || "Bu e-poçt ünvanı artıq abunədir.");
      } else {
        setStatus("error");
        setFeedback(data.message || "Xəta baş verdi. Zəhmət olmasa yenidən yoxlayın.");
      }
    } catch {
      setStatus("error");
      setFeedback("Serverlə əlaqə qurularkən xəta baş verdi.");
    } finally {
      setTimeout(() => {
        setStatus((curr) => (curr === "loading" ? "idle" : curr));
      }, 5000);
    }
  };

  return (
    <footer className="border-t border-line/70 bg-cream-50 py-5 sm:py-6 lg:pt-10 lg:pb-8 text-ink">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Main Footer Row */}
        <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          {/* Navigation Links - Hidden on mobile/tablet (< 1024px) */}
          <nav aria-label="Footer" className="hidden flex-wrap items-center gap-6 sm:gap-8 lg:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="cursor-pointer text-[13px] font-medium text-ink-soft transition-colors hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Social Icons - Centered on mobile/tablet (< 1024px) */}
          <div className="flex items-center justify-center gap-5 text-ink-soft sm:gap-6 lg:justify-start">
            {SOCIAL_LINKS.map((social) => {
              const Icon = social.icon;
              return (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="cursor-pointer transition-colors hover:text-ink"
                >
                  <Icon width={18} height={18} />
                </a>
              );
            })}
          </div>

          {/* Newsletter Form - Hidden on mobile/tablet (< 1024px) */}
          <div className="hidden flex-wrap items-center gap-4 lg:flex">
            <span className="text-[12.5px] font-medium text-ink-soft">
              Subscribe to our newsletter
            </span>

            <div className="relative">
              <form
                onSubmit={handleSubscribe}
                className="relative flex items-center"
              >
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  required
                  disabled={status === "loading"}
                  className="h-10 w-52 rounded-full border border-line bg-cream-100 px-4 pr-11 text-[12px] text-ink placeholder:text-muted focus:border-sand-400 focus:bg-white focus:outline-none sm:w-60 disabled:opacity-70"
                />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  aria-label="Subscribe"
                  className="absolute right-1 grid size-8 cursor-pointer place-items-center rounded-full bg-ink text-white transition-colors hover:bg-ink-soft disabled:opacity-60"
                >
                  {status === "loading" ? (
                    <span className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : (
                    <ArrowRightIcon width={14} height={14} />
                  )}
                </button>
              </form>

              {/* Status message popover / inline feedback */}
              {status !== "idle" && feedback && (
                <div
                  className={`absolute left-2 top-full z-20 mt-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium shadow-sm ${
                    status === "success"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : status === "already"
                      ? "bg-amber-50 text-amber-800 border border-amber-200"
                      : "bg-red-50 text-red-700 border border-red-200"
                  }`}
                >
                  {feedback}
                </div>
              )}
            </div>

            <div className="hidden items-center gap-1.5 text-[11.5px] text-muted xl:flex">
              <GlobeIcon width={14} height={14} />
              <span>A global impact</span>
            </div>
          </div>
        </div>

        {/* Bottom Legal / Copyright Row */}
        <div className="mt-2.5 flex flex-col items-center justify-center gap-4 pt-0 text-[11.5px] text-muted sm:flex-row lg:mt-8 lg:justify-between lg:border-t lg:border-line/50 lg:pt-6">
          <p className="text-center text-[11px] text-muted sm:text-[11.5px]">
            © 2026 Sidra. All rights reserved.
          </p>

          <div className="hidden items-center gap-6 lg:flex">
            <Link href="/privacy" className="cursor-pointer transition-colors hover:text-ink">
              Privacy
            </Link>
            <Link href="/terms" className="cursor-pointer transition-colors hover:text-ink">
              Terms
            </Link>
            <Link href="/cookies" className="cursor-pointer transition-colors hover:text-ink">
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
