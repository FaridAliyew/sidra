"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  fetchAccountOverviewApi,
  fetchFollowedBrandsApi,
  fetchLocalizationPreferencesApi,
  fetchSecuritySessionsApi,
  fetchUserOrdersApi,
  fetchUserWishlistApi,
  type AccountOverviewData,
  type FollowedBrandDto,
  type LocalizationPreferenceData,
} from "@/lib/api/account";
import { fetchPaymentMethodsApi, type SavedPaymentMethod } from "@/lib/api/checkout";
import { fetchProducts, mapBackendProductToRingProduct } from "@/lib/api/products";
import type { RingProduct } from "@/components/collections/data";
import ManagementGrid from "./ManagementGrid";
import OrderCard from "./OrderCard";
import { FollowedBrands, RecentlyViewed } from "./ProductStrips";
import WishlistCard from "./WishlistCard";
import type { Order } from "./types";

function formatOrderDate(raw?: string): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatStatusLabel(status?: string, label?: string): string {
  if (label) return label;
  if (!status) return "Processing";
  return status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function AccountOverviewClient() {
  const { currentUser, isReady } = useAuth();

  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<AccountOverviewData | null>(null);
  const [recentOrder, setRecentOrder] = useState<Order | null>(null);
  const [recentOrderItemCount, setRecentOrderItemCount] = useState<number | undefined>(undefined);
  const [wishlistCount, setWishlistCount] = useState<number | undefined>(undefined);
  const [brands, setBrands] = useState<FollowedBrandDto[]>([]);
  const [defaultPayment, setDefaultPayment] = useState<SavedPaymentMethod | null>(null);
  const [localization, setLocalization] = useState<LocalizationPreferenceData | null>(null);
  const [sessionsCount, setSessionsCount] = useState<number | undefined>(undefined);
  const [recentProducts, setRecentProducts] = useState<RingProduct[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);

  useEffect(() => {
    if (!isReady) return;

    const token =
      currentUser?.accessToken ||
      (typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null);

    let cancelled = false;

    async function loadAccountData() {
      if (!token) {
        // Still load public localization & recommended products for preview
        const [locRes] = await Promise.all([fetchLocalizationPreferencesApi()]);
        if (!cancelled) {
          if (locRes.ok && locRes.data) setLocalization(locRes.data);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      const [
        overviewRes,
        ordersRes,
        wishlistRes,
        brandsRes,
        paymentsRes,
        sessionsRes,
        locRes,
      ] = await Promise.all([
        fetchAccountOverviewApi(token),
        fetchUserOrdersApi(token),
        fetchUserWishlistApi(token),
        fetchFollowedBrandsApi(token),
        fetchPaymentMethodsApi(token),
        fetchSecuritySessionsApi(token),
        fetchLocalizationPreferencesApi(token),
      ]);

      if (cancelled) return;

      if (overviewRes.ok && overviewRes.data) {
        setOverview(overviewRes.data);
        if (typeof overviewRes.data.stats?.activeWishlistItems === "number") {
          setWishlistCount(overviewRes.data.stats.activeWishlistItems);
        }
      }

      // Prefer detailed order from /api/v1/user/orders, fall back to overview.recentOrders[0]
      const detailedOrders = ordersRes.ok ? ordersRes.data?.orders : undefined;
      if (Array.isArray(detailedOrders) && detailedOrders.length > 0) {
        const first = detailedOrders[0];
        setRecentOrder({
          id: first.orderNumber || String(first.orderId),
          status: formatStatusLabel(first.status, first.statusLabel),
          placedOn: formatOrderDate(first.orderDate),
          eta: first.shippingMethodName || "",
          total: Number(first.total ?? 0),
          items: (first.items || []).map((item) => ({
            id: String(item.productId),
            name: item.productName || "Jewellery Piece",
            image: item.imageUrl,
          })),
        });
        setRecentOrderItemCount(first.itemCount ?? first.items?.length);
      } else if (overviewRes.ok && overviewRes.data?.recentOrders?.length) {
        const first = overviewRes.data.recentOrders[0];
        setRecentOrder({
          id: first.orderNumber || String(first.orderId),
          status: formatStatusLabel(first.orderStatus),
          placedOn: formatOrderDate(first.orderDate),
          eta: "",
          total: Number(first.totalPrice ?? 0),
          items: [],
        });
        setRecentOrderItemCount(first.itemCount);
      } else {
        setRecentOrder(null);
      }

      if (wishlistRes.ok && wishlistRes.data) {
        setWishlistCount(wishlistRes.data.count);
      }

      if (brandsRes.ok && brandsRes.data?.brands) {
        setBrands(brandsRes.data.brands);
      }

      if (paymentsRes.success && paymentsRes.methods.length > 0) {
        const def =
          paymentsRes.methods.find((m) => m.defaultMethod) || paymentsRes.methods[0];
        setDefaultPayment(def);
      }

      if (sessionsRes.ok && Array.isArray(sessionsRes.data)) {
        setSessionsCount(sessionsRes.data.length);
      }

      if (locRes.ok && locRes.data) {
        setLocalization(locRes.data);
      }

      setLoading(false);
    }

    async function loadRecentProducts() {
      setRecentLoading(true);
      try {
        if (typeof window !== "undefined") {
          const saved = localStorage.getItem("sidra_recently_viewed");
          if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) {
              if (!cancelled) {
                setRecentProducts(parsed.slice(0, 4));
                setRecentLoading(false);
              }
              return;
            }
          }
        }
        const backendProducts = await fetchProducts();
        if (!cancelled) {
          setRecentProducts(
            backendProducts.slice(0, 4).map((p) => mapBackendProductToRingProduct(p))
          );
        }
      } catch (err) {
        console.error("Failed to load recently viewed products:", err);
      } finally {
        if (!cancelled) setRecentLoading(false);
      }
    }

    loadAccountData();
    loadRecentProducts();

    return () => {
      cancelled = true;
    };
  }, [isReady, currentUser?.accessToken]);

  const profileFullName = overview?.profile
    ? `${overview.profile.firstName || ""} ${overview.profile.lastName || ""}`.trim()
    : currentUser?.fullName ||
      `${currentUser?.firstName || ""} ${currentUser?.lastName || ""}`.trim();

  const profileEmail = overview?.profile?.email || currentUser?.email;

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <OrderCard
          order={recentOrder}
          itemCount={recentOrderItemCount}
          loading={loading}
        />
        <WishlistCard backendCount={wishlistCount} loading={loading} />
      </div>
      <ManagementGrid
        defaultAddress={overview?.defaultAddress}
        defaultPayment={defaultPayment}
        profile={{ fullName: profileFullName || undefined, email: profileEmail }}
        localization={localization}
        activeSessionsCount={sessionsCount}
      />
      <FollowedBrands brands={brands} loading={loading} />
      <RecentlyViewed products={recentProducts} loading={recentLoading} />
    </>
  );
}
