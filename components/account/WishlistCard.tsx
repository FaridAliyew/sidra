"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import { useCartWishlist } from "@/context/CartWishlistContext";
import { Card, btnOutline } from "./Card";
import Thumb from "./Thumb";

interface WishlistCardProps {
  backendCount?: number;
  loading?: boolean;
}

export default function WishlistCard({ backendCount, loading }: WishlistCardProps) {
  const { wishlist, wishlistCount } = useCartWishlist();
  const displayCount = wishlistCount > 0 ? wishlistCount : (backendCount ?? 0);
  const previewItems = wishlist.slice(0, 3);

  return (
    <Card title="Your Wishlist" href="/account/wishlist">
      {loading && wishlistCount === 0 ? (
        <div className="animate-pulse space-y-3 py-2">
          <div className="h-4 w-28 rounded bg-sand" />
          <div className="grid grid-cols-3 gap-3">
            <div className="aspect-square w-full rounded-md bg-sand" />
            <div className="aspect-square w-full rounded-md bg-sand" />
            <div className="aspect-square w-full rounded-md bg-sand" />
          </div>
        </div>
      ) : (
        <>
          <p className="text-sm font-semibold">
            {displayCount} {displayCount === 1 ? "saved piece" : "saved pieces"}
          </p>
          <p className="mt-1 hidden text-xs text-muted lg:block">
            Pieces that inspire your next chapter.
          </p>
          {previewItems.length > 0 ? (
            <ul className="mt-4 grid grid-cols-3 gap-3">
              {previewItems.map((w) => (
                <li key={w.id}>
                  <Thumb src={w.image} alt={w.name} className="aspect-square w-full" />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 flex h-24 items-center justify-center rounded-md border border-dashed border-line text-xs text-muted">
              No saved pieces yet
            </div>
          )}
          <Link href="/account/wishlist" className={`${btnOutline} mt-4 w-full`}>
            View Wishlist <ArrowRightIcon className="h-3 w-3" aria-hidden />
          </Link>
        </>
      )}
    </Card>
  );
}
