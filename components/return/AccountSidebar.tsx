"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  UserIcon,
  BagIcon,
  RefreshArrowsIcon,
  HeartIcon,
  MapPinIcon,
  CreditCardIcon,
  BellIcon,
  HelpCircleIcon,
  CompassIcon,
  LockIcon,
} from "@/components/Icons";

// Çıxış ikonkası (Şəkildəki qapı/ox ikonkası)
function LogOutIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={18}
      height={18}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

interface AccountSidebarProps {
  activeTab?: string;
  variant?: "returns" | "start-return";
}

export function AccountSidebar({
  activeTab,
  variant = "returns",
}: AccountSidebarProps) {
  const { currentUser, logout } = useAuth();

  // Avatar hərfləri (məs: Asildar Haciyev -> AH)
  const getInitials = () => {
    if (!currentUser?.firstName) return "";
    const first = currentUser.firstName.charAt(0).toUpperCase();
    const last = currentUser.lastName ? currentUser.lastName.charAt(0).toUpperCase() : "";
    return `${first}${last}` || first;
  };

  const fullName = currentUser
    ? `${currentUser.firstName} ${currentUser.lastName || ""}`.trim()
    : "";

  // Variant 1: Sizin şəkildə göndərdiyiniz sol menyu (Return səhifəsində)
  const RETURNS_PAGE_NAV = [
    { id: "account", label: "My Account", icon: UserIcon, href: "#" },
    { id: "orders", label: "Orders", icon: BagIcon, href: "#" },
    {
      id: "returns",
      label: "Returns & Exchanges",
      icon: RefreshArrowsIcon,
      href: "/return",
      isHighlighted: true,
    },
    { id: "saved", label: "Saved Items", icon: HeartIcon, href: "/wishlist" },
    { id: "addresses", label: "Addresses", icon: MapPinIcon, href: "#" },
    { id: "payment", label: "Payment Methods", icon: CreditCardIcon, href: "#" },
    { id: "notifications", label: "Notifications", icon: BellIcon, href: "#" },
    { id: "support", label: "Support", icon: HelpCircleIcon, href: "#" },
  ];

  // Variant 2: Start-return (PDF-dəki) addımlarında görünən menyu
  const START_RETURN_NAV = [
    { id: "overview", label: "Overview", icon: CompassIcon, href: "#" },
    {
      id: "orders",
      label: "Orders",
      icon: BagIcon,
      href: "/return/start-return",
      isHighlighted: true,
    },
    { id: "wishlist", label: "Wishlist", icon: HeartIcon, href: "/wishlist" },
    { id: "brands", label: "Followed Brands", icon: UserIcon, href: "#" },
    { id: "addresses", label: "Addresses", icon: MapPinIcon, href: "#" },
    { id: "payment", label: "Payment Methods", icon: CreditCardIcon, href: "#" },
    { id: "profile", label: "Profile & Preferences", icon: UserIcon, href: "#" },
    { id: "security", label: "Security", icon: LockIcon, href: "#" },
    { id: "notifications", label: "Notifications", icon: BellIcon, href: "#" },
    { id: "help", label: "Help", icon: HelpCircleIcon, href: "#" },
  ];

  const items = variant === "returns" ? RETURNS_PAGE_NAV : START_RETURN_NAV;
  const currentActive = activeTab || (variant === "returns" ? "returns" : "orders");

  return (
    <aside className="w-full h-full shrink-0 font-sans self-stretch flex flex-col flex-1">
      <div className="rounded-sm bg-cream-50 p-5 sm:p-6 flex-1 space-y-6 flex flex-col">
        
        {/* Şəkildəki İstifadəçi Avatarı və Ünvanı */}
        <div className="flex items-center gap-3 pb-4 border-b border-line/50">
          <div className="size-12 rounded-full bg-[#ecd9c7] flex items-center justify-center text-ink font-sans font-medium text-sm tracking-wide shrink-0">
            {getInitials()}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-ink truncate" title={fullName}>
              {fullName}
            </h3>
            <p className="text-xs text-muted truncate">
              Baku, Azerbaijan
            </p>
          </div>
        </div>

        {/* Menyu elementləri */}
        <nav className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = currentActive === item.id;

            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-sm text-xs transition-colors ${
                  isActive
                    ? "bg-[#faf0e6] border-l-2 border-[#b87333] text-ink font-semibold"
                    : "text-muted hover:text-ink hover:bg-cream-100 font-normal"
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? "text-[#b87333]" : "text-muted"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Log Out (Orijinal ardıcıllıqda: menyunun dərhal altında) */}
        <div className="pt-3 border-t border-line/50">
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2 text-xs font-normal text-muted hover:text-ink hover:bg-cream-100 rounded-sm transition-colors cursor-pointer text-left"
          >
            <LogOutIcon className="w-4 h-4 text-muted shrink-0" />
            <span>Log Out</span>
          </button>
        </div>

      </div>
    </aside>
  );
}
