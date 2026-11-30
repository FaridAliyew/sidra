"use client";

import Link from "next/link";
import { useEffect, useRef, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "../Logo";
import {
  fetchSearchSuggestionsApi,
  type SearchProductSnippet,
  type SearchSuggestionItem,
} from "@/lib/api/search";
import {
  BagIcon,
  ChevronRightIcon,
  CloseIcon,
  GlobeIcon,
  HeartIcon,
  MenuIcon,
  SearchIcon,
  UserIcon,
} from "../Icons";

import { useCartWishlist } from "@/context/CartWishlistContext";
import { useAuth } from "@/context/AuthContext";

const NAV_LINKS = [
  { label: "Jewellery", href: "/jewellery" },
  { label: "Category", href: "/category" },
  { label: "Brands", href: "/brands" },
  { label: "Gifts", href: "/gifts" },
  { label: "Stories", href: "/stories" },
];

function BagButton() {
  const { cartCount } = useCartWishlist();

  return (
    <Link
      href="/bag"
      aria-label={`Shopping bag, ${cartCount} items`}
      className="relative grid size-10 cursor-pointer place-items-center rounded-full text-ink transition-colors hover:bg-cream-200"
    >
      <BagIcon width={22} height={22} />
      {cartCount > 0 && (
        <span className="absolute top-1 right-1 grid min-w-4 h-4 px-1 place-items-center rounded-full bg-ink text-[10px] font-semibold text-white">
          {cartCount}
        </span>
      )}
    </Link>
  );
}

function SearchFieldInner({
  className = "",
  onSubmitted,
}: {
  className?: string;
  onSubmitted?: () => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestionItem[]>([]);
  const [products, setProducts] = useState<SearchProductSnippet[]>([]);
  const wrapperRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const q = searchParams.get("q") || "";
    setQuery(q);
  }, [searchParams]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setProducts([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetchSearchSuggestionsApi(trimmed, 6, controller.signal);
        if (!controller.signal.aborted) {
          setSuggestions(res.suggestions);
          setProducts(res.products);
        }
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          setSuggestions([]);
          setProducts([]);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setOpen(false);
    if (onSubmitted) onSubmitted();
    if (trimmed) {
      router.push(`/category?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push(`/category`);
    }
  };

  const handleClear = () => {
    setQuery("");
    setSuggestions([]);
    setProducts([]);
    setOpen(false);
    if (searchParams.get("q")) {
      router.push("/category");
    }
  };

  const showDropdown =
    open && query.trim().length >= 2 && (loading || suggestions.length > 0 || products.length > 0);

  return (
    <form ref={wrapperRef} role="search" onSubmit={handleSubmit} className={`relative ${className}`}>
      <SearchIcon
        width={16}
        height={16}
        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
      />
      <input
        type="text"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder="Search for jewellery, brands, or inspiration..."
        aria-label="Search"
        aria-expanded={showDropdown}
        aria-autocomplete="list"
        className="h-10 w-full rounded-full border border-transparent bg-cream-200 pr-9 pl-10 text-[12.5px] text-ink placeholder:text-muted/80 focus:border-sand-400 focus:bg-cream-50 focus:outline-none"
      />
      {query && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute top-1/2 right-3 -translate-y-1/2 text-muted hover:text-ink cursor-pointer p-0.5 rounded-full hover:bg-cream-300/60 transition-colors"
        >
          <CloseIcon width={13} height={13} />
        </button>
      )}

      {showDropdown && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border border-line bg-white shadow-lg">
          {loading && suggestions.length === 0 && products.length === 0 ? (
            <p className="px-4 py-3 text-xs text-muted">Searching...</p>
          ) : (
            <div className="max-h-96 overflow-y-auto divide-y divide-line/60">
              {suggestions.length > 0 && (
                <ul className="py-1.5">
                  {suggestions.map((s, idx) => (
                    <li key={`${s.label}-${idx}`}>
                      <Link
                        href={s.href}
                        onClick={() => {
                          setOpen(false);
                          if (onSubmitted) onSubmitted();
                        }}
                        className="flex items-center justify-between px-4 py-2 text-xs text-ink hover:bg-cream-100"
                      >
                        <span className="flex items-center gap-2">
                          <SearchIcon width={13} height={13} className="text-muted" />
                          {s.label}
                        </span>
                        {s.type && (
                          <span className="text-[10px] uppercase tracking-wider text-muted">
                            {s.type}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              {products.length > 0 && (
                <ul className="py-1.5">
                  {products.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/products/${p.id}`}
                        onClick={() => {
                          setOpen(false);
                          if (onSubmitted) onSubmitted();
                        }}
                        className="flex items-center gap-3 px-4 py-2 hover:bg-cream-100"
                      >
                        {p.image ? (
                          <img
                            src={p.image}
                            alt={p.name}
                            className="size-9 shrink-0 rounded object-cover bg-cream-200"
                          />
                        ) : (
                          <span className="size-9 shrink-0 rounded bg-cream-200" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-ink">{p.name}</p>
                          {p.subtitle && (
                            <p className="truncate text-[11px] text-muted">{p.subtitle}</p>
                          )}
                        </div>
                        {typeof p.price === "number" && (
                          <span className="shrink-0 text-xs font-semibold text-ink">
                            ${p.price.toLocaleString("en-US")}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </form>
  );
}

function SearchField(props: { className?: string; onSubmitted?: () => void }) {
  return (
    <Suspense
      fallback={
        <div className={`relative ${props.className || ""}`}>
          <div className="h-10 w-full rounded-full bg-cream-200" />
        </div>
      }
    >
      <SearchFieldInner {...props} />
    </Suspense>
  );
}

export function Header({ hideMobileTagline = false }: { hideMobileTagline?: boolean }) {
  const { wishlistCount } = useCartWishlist();
  const { currentUser, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b bg-cream-50/95 backdrop-blur transition-shadow ${
          scrolled ? "border-line shadow-[0_6px_24px_-18px_rgba(22,20,18,0.35)]" : "border-transparent"
        }`}
      >
        <div className="relative mx-auto flex h-16 max-w-360 items-center gap-4 px-4 sm:px-6 lg:h-18 lg:gap-8 lg:px-10">
          {/* Mobile / tablet: menu button */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className="-ml-2 grid size-10 cursor-pointer place-items-center rounded-full text-ink hover:bg-cream-200 lg:hidden"
          >
            <MenuIcon width={22} height={22} />
          </button>

          <Logo hideMobileTagline={hideMobileTagline} className="absolute left-1/2 -translate-x-1/2 lg:static lg:translate-x-0" />

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-7">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="relative cursor-pointer py-2 text-[13px] text-ink-soft transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-ink after:transition-transform hover:text-ink hover:after:scale-x-100"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <SearchField className="ml-auto hidden w-full max-w-85 xl:block" />

          <div className="ml-auto flex items-center gap-1 xl:ml-0">
            <Link
              href="/category"
              aria-label="Search"
              className="grid size-10 cursor-pointer place-items-center rounded-full text-ink hover:bg-cream-200 xl:hidden"
            >
              <SearchIcon width={21} height={21} />
            </Link>
            <Link
              href="/wishlist"
              className="relative hidden h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-[12.5px] text-ink hover:bg-cream-200 lg:flex"
            >
              <span className="relative inline-flex items-center justify-center">
                <HeartIcon width={18} height={18} />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 grid min-w-4 h-4 px-1 place-items-center rounded-full bg-ink text-[10px] font-semibold text-white">
                    {wishlistCount}
                  </span>
                )}
              </span>
              <span>Wishlist</span>
            </Link>

            {/* Desktop Auth Section */}
            {currentUser ? (
              <Link
                href="/return"
                title={currentUser.firstName}
                className="hidden h-10 items-center gap-2 rounded-full px-3.5 text-[12.5px] font-medium text-ink bg-cream-100/80 border border-line/60 hover:bg-cream-200 transition-colors lg:flex cursor-pointer shadow-2xs"
              >
                <UserIcon width={18} height={18} className="shrink-0 text-ink" />
                <span className="max-w-25 xl:max-w-35 truncate">
                  {currentUser.firstName}
                </span>
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="hidden h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12.5px] text-ink hover:bg-cream-200 lg:flex"
                >
                  <UserIcon width={18} height={18} />
                  Sign in
                </Link>
                <Link
                  href="/create-account"
                  className="mx-1 hidden h-10 cursor-pointer items-center rounded-full bg-ink px-5 text-[12.5px] font-medium text-white transition-colors hover:bg-ink-soft lg:flex"
                >
                  Join Sidra
                </Link>
              </>
            )}

            <BagButton />
          </div>
        </div>
      </header>

      {/* Rendered outside <header>: its backdrop-blur would trap position:fixed */}
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { wishlistCount } = useCartWishlist();
  const { currentUser, logout } = useAuth();

  return (
    <div
      className={`fixed inset-0 z-50 transition-[visibility] duration-300 lg:hidden ${open ? "visible" : "pointer-events-none invisible"}`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 cursor-pointer bg-ink/40 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
        className={`absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-cream-50 shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-cream-200"
          >
            <CloseIcon width={22} height={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5">
          <SearchField onSubmitted={onClose} />

          <nav aria-label="Mobile" className="mt-6">
            <ul className="divide-y divide-line border-y border-line">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={onClose}
                    className="flex cursor-pointer items-center justify-between py-4 font-serif text-xl text-ink"
                  >
                    {link.label}
                    <ChevronRightIcon width={18} height={18} className="text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <ul className="mt-6 space-y-1 text-sm text-ink-soft">
            <li>
              <Link href="/wishlist" onClick={onClose} className="flex cursor-pointer items-center justify-between py-2.5">
                <span className="flex items-center gap-3">
                  <HeartIcon width={18} height={18} /> Wishlist
                </span>
                {wishlistCount > 0 && (
                  <span className="grid min-w-5 h-5 px-1.5 place-items-center rounded-full bg-ink text-[10.5px] font-semibold text-white">
                    {wishlistCount}
                  </span>
                )}
              </Link>
            </li>
            <li>
              <Link href="/sell" onClick={onClose} className="flex cursor-pointer items-center gap-3 py-2.5">
                <BagIcon width={18} height={18} /> Sell on Sidra
              </Link>
            </li>
            <li>
              <button type="button" className="flex cursor-pointer items-center gap-3 py-2.5">
                <GlobeIcon width={18} height={18} /> English · EUR
              </button>
            </li>
          </ul>
        </div>

        {/* Mobile / Tablet Bottom Auth Buttons */}
        <div className="grid grid-cols-2 gap-3 border-t border-line p-4">
          {currentUser ? (
            <>
              {/* User Icon + Firstname with ellipsis if long */}
              <Link
                href="/return"
                onClick={onClose}
                className="flex h-11 items-center justify-center gap-2 rounded-full border border-line bg-white px-3 text-sm font-medium text-ink shadow-2xs hover:bg-cream-100 transition-colors cursor-pointer"
              >
                <UserIcon width={18} height={18} className="shrink-0 text-ink" />
                <span
                  className="max-w-21.25 sm:max-w-27.5 truncate"
                  title={currentUser.firstName}
                >
                  {currentUser.firstName}
                </span>
              </Link>

              {/* Logout Button in place of Join Sidra */}
              <button
                type="button"
                onClick={() => {
                  logout();
                  onClose();
                }}
                className="flex h-11 cursor-pointer items-center justify-center rounded-full bg-ink text-sm font-medium text-white transition-colors hover:bg-ink-soft active:scale-[0.99]"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/sign-in"
                onClick={onClose}
                className="flex h-11 cursor-pointer items-center justify-center rounded-full border border-ink text-sm text-ink"
              >
                Sign in
              </Link>
              <Link
                href="/create-account"
                onClick={onClose}
                className="flex h-11 cursor-pointer items-center justify-center rounded-full bg-ink text-sm text-white"
              >
                Join Sidra
              </Link>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
