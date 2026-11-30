"use client";

import Link from "next/link";
import { ArrowRightIcon, HeartIcon } from "@/components/Icons";
import { useCartWishlist } from "@/context/CartWishlistContext";
import type { FollowedBrandDto } from "@/lib/api/account";
import type { RingProduct } from "@/components/collections/data";
import Thumb from "./Thumb";
import { fmt } from "./data";

const ViewAll = ({ href }: { href: string }) => (
  <Link href={href} className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink">
    View all <ArrowRightIcon className="h-3 w-3" aria-hidden />
  </Link>
);

export function FollowedBrands({
  brands,
  loading,
}: {
  brands: FollowedBrandDto[];
  loading?: boolean;
}) {
  return (
    <section aria-labelledby="brands" className="mt-6">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="brands" className="font-serif text-xl">Followed Brands</h2>
        <ViewAll href="/account/brands" />
      </div>
      {loading ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <li
              key={i}
              className={`h-24 animate-pulse rounded-lg bg-sand sm:h-28 ${i === 2 ? "hidden sm:block" : ""}`}
            />
          ))}
        </ul>
      ) : brands.length === 0 ? (
        <div className="flex items-center justify-between rounded-lg border border-dashed border-line bg-white px-4 py-5 text-xs text-muted">
          <span>You are not following any brands yet.</span>
          <Link href="/collections" className="font-medium text-ink hover:underline">
            Discover Brands
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {brands.slice(0, 3).map((b, i) => (
            <li key={b.brandId ?? b.id ?? i} className={i === 2 ? "hidden sm:block" : ""}>
              <Link
                href={`/brands/${b.slug || b.brandId}`}
                className="relative flex h-24 items-center justify-end overflow-hidden rounded-lg bg-sand p-3 sm:h-28"
              >
                <div className="absolute inset-0">
                  <Thumb src={b.logoUrl} alt={b.name} className="h-full w-full rounded-none" />
                </div>
                <span className="relative rounded bg-white/80 px-2 py-1 text-right font-serif text-base leading-tight backdrop-blur-xs">
                  {b.name}
                  {b.country && (
                    <span className="hidden text-[10px] text-muted lg:block">{b.country}</span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function RecentlyViewed({
  products,
  loading,
}: {
  products: RingProduct[];
  loading?: boolean;
}) {
  const { isInWishlist, toggleWishlist } = useCartWishlist();

  return (
    <section aria-labelledby="recent" className="mt-6 hidden lg:block">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="recent" className="font-serif text-xl">Recently Viewed</h2>
        <ViewAll href="/collections" />
      </div>
      {loading ? (
        <ul className="grid grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="h-56 animate-pulse rounded-lg bg-sand" />
          ))}
        </ul>
      ) : products.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line bg-white px-4 py-6 text-center text-xs text-muted">
          Explore our collections to see your recently viewed pieces here.
        </div>
      ) : (
        <ul className="grid grid-cols-4 gap-3">
          {products.slice(0, 4).map((p) => {
            const saved = isInWishlist(p.id);
            return (
              <li key={p.id} className="relative rounded-lg border border-line bg-white p-2">
                <button
                  type="button"
                  aria-label={saved ? `Remove ${p.name} from wishlist` : `Save ${p.name}`}
                  onClick={() =>
                    toggleWishlist({
                      id: p.id,
                      name: p.name,
                      brand: p.category || "Sidra",
                      metal: p.material,
                      specs: p.materialDetail || p.material,
                      price: p.price,
                      image: p.image,
                    })
                  }
                  className={`absolute right-3 top-3 z-10 transition-colors ${
                    saved ? "text-copper" : "text-ink/70 hover:text-copper"
                  }`}
                >
                  <HeartIcon className="h-4 w-4" fill={saved ? "currentColor" : "none"} />
                </button>
                <Link href={`/products/${p.id}`} className="block">
                  <Thumb src={p.image} alt={p.name} className="aspect-[4/3] w-full" />
                  <div className="p-1 pt-2 text-[10px] text-muted">
                    <p>{p.category}</p>
                    <p className="truncate text-xs text-ink">{p.name}</p>
                    <p className="truncate">{p.materialDetail || p.material}</p>
                    <p className="mt-1 text-sm font-semibold text-ink">{fmt(p.price)}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
