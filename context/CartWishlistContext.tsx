"use client";

import React, { createContext, useContext, useEffect, useState, useMemo, useRef } from "react";
import { toggleFavoriteApi, fetchFavoriteProductsApi } from "@/lib/api/products";
import { fetchCartApi, addToCartApi, removeCartItemApi } from "@/lib/api/cart";
import type { BackendProduct } from "@/lib/api/types";
import ring1 from "@/app/images/ring1.png";
import ring2 from "@/app/images/ring2.png";
import ring3 from "@/app/images/ring3.png";
import ring4 from "@/app/images/ring4.png";
import ring5 from "@/app/images/ring5.png";
import ring6 from "@/app/images/ring6.png";
import diamondsImg from "@/app/images/diamonds.png";
import gemstonesImg from "@/app/images/gemstones.png";

export type ProductItem = {
  id: string;
  name: string;
  price: number;
  oldPrice?: number;
  image: any;
  category?: "Rings" | "Necklaces" | "Earrings" | "Bracelets" | string;
  specs?: string;
  metal?: string;
  carat?: string;
  brand?: string;
  rating?: number;
  reviewsCount?: number;
  stockStatus?: "in_stock" | "low_stock" | "price_dropped";
  stockText?: string;
};

export type CartItem = ProductItem & {
  quantity: number;
  selectedSize?: string;
  selectedMaterial?: string;
};

export type ToastInfo = {
  id: string;
  title: string;
  message: string;
  type: "bag" | "wishlist";
  image?: any;
};

type CartWishlistContextType = {
  wishlist: ProductItem[];
  cart: CartItem[];
  isLoaded: boolean;
  addToWishlist: (item: ProductItem) => void;
  removeFromWishlist: (id: string) => void;
  toggleWishlist: (item: ProductItem) => void;
  isInWishlist: (id: string) => boolean;
  clearWishlist: () => void;
  addToCart: (item: ProductItem, qty?: number, size?: string, material?: string) => void;
  removeFromCart: (id: string) => void;
  updateCartQty: (id: string, qty: number) => void;
  clearCart: () => void;
  moveAllWishlistToBag: () => void;
  moveToWishlist: (item: CartItem) => void;
  cartCount: number;
  wishlistCount: number;
  toast: ToastInfo | null;
  dismissToast: () => void;
};

const INITIAL_WISHLIST_ITEMS: ProductItem[] = [
  {
    id: "wl-1",
    name: "Solitaire Diamond Ring",
    price: 1250,
    image: ring1,
    category: "Rings",
    metal: "18K Gold",
    carat: "0.70 ct",
    brand: "Lumière",
    rating: 5,
    reviewsCount: 128,
    stockStatus: "in_stock",
    stockText: "In Stock",
  },
  {
    id: "wl-2",
    name: "Malachite Clover Necklace",
    price: 980,
    image: gemstonesImg,
    category: "Necklaces",
    metal: "18K Gold",
    carat: "Natural Gem",
    brand: "Lumea",
    rating: 5,
    reviewsCount: 64,
    stockStatus: "low_stock",
    stockText: "Only 2 left",
  },
  {
    id: "wl-3",
    name: "Gold Hoop Earrings",
    price: 1420,
    image: ring3,
    category: "Earrings",
    metal: "18K Gold",
    brand: "Vélofa",
    rating: 5,
    reviewsCount: 89,
    stockStatus: "in_stock",
    stockText: "In Stock",
  },
  {
    id: "wl-4",
    name: "Classic Tennis Bracelet",
    price: 2300,
    image: ring4,
    category: "Bracelets",
    metal: "18K Gold",
    carat: "2.0 ct",
    brand: "Maison Lumière",
    rating: 5,
    reviewsCount: 73,
    stockStatus: "in_stock",
    stockText: "In Stock",
  },
  {
    id: "wl-5",
    name: "Heart Diamond Pendant",
    price: 860,
    image: diamondsImg,
    category: "Necklaces",
    metal: "18K Gold",
    brand: "Éclat",
    rating: 5,
    reviewsCount: 51,
    stockStatus: "in_stock",
    stockText: "In Stock",
  },
  {
    id: "wl-6",
    name: "Emerald Statement Ring",
    price: 1980,
    image: ring2,
    category: "Rings",
    metal: "18K Gold",
    carat: "2.5 ct",
    brand: "Royal Gem",
    rating: 5,
    reviewsCount: 40,
    stockStatus: "price_dropped",
    stockText: "Price dropped",
  },
  {
    id: "wl-7",
    name: "Pearl Drop Earrings",
    price: 720,
    image: ring5,
    category: "Earrings",
    metal: "18K Gold",
    brand: "Lune Atelier",
    rating: 5,
    reviewsCount: 67,
    stockStatus: "in_stock",
    stockText: "In Stock",
  },
  {
    id: "wl-8",
    name: "Stackable Ring Set",
    price: 1150,
    image: ring6,
    category: "Rings",
    metal: "18K Gold",
    brand: "Nora Fine Jewellery",
    rating: 5,
    reviewsCount: 92,
    stockStatus: "low_stock",
    stockText: "Only 3 left",
  },
];

const INITIAL_CART_ITEMS: CartItem[] = [
  {
    id: "cart-1",
    name: "Solitaire Diamond Ring",
    brand: "Maison Éclat",
    price: 1250,
    image: ring1,
    specs: "18K Gold • Diamond",
    category: "Rings",
    quantity: 1,
    selectedSize: "7",
    stockText: "Ready to ship",
    stockStatus: "in_stock",
  },
  {
    id: "cart-2",
    name: "Éclat Hoop Earrings",
    brand: "Maison Éclat",
    price: 1240,
    image: ring4,
    specs: "18K Gold",
    category: "Earrings",
    quantity: 1,
    selectedSize: "One size",
    stockStatus: "in_stock",
  },
  {
    id: "cart-3",
    name: "Clover Necklace",
    brand: "Veluna",
    price: 1420,
    image: gemstonesImg,
    specs: "18K Gold • Malachite",
    category: "Necklaces",
    quantity: 1,
    selectedSize: "42 cm",
    stockStatus: "in_stock",
  },
];

const CartWishlistContext = createContext<CartWishlistContextType | undefined>(undefined);

export function CartWishlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<ProductItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [toast, setToast] = useState<ToastInfo | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on client mount
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("sidra_cart");
      if (savedCart) {
        try {
          setCart(JSON.parse(savedCart));
        } catch {
          setCart([]);
        }
      } else {
        setCart([]);
      }

      const savedWishlist = localStorage.getItem("sidra_wishlist");
      if (savedWishlist) {
        try {
          setWishlist(JSON.parse(savedWishlist));
        } catch {
          setWishlist([]);
        }
      } else {
        setWishlist([]);
      }
    } catch (e) {
      console.error("Failed to load cart/wishlist from localStorage", e);
      setCart([]);
      setWishlist([]);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Persist cart to localStorage whenever it changes after initial load
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem("sidra_cart", JSON.stringify(cart));
    } catch (e) {
      console.error("Failed to save cart to localStorage", e);
    }
  }, [cart, isLoaded]);

  // Persist wishlist to localStorage whenever it changes after initial load
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem("sidra_wishlist", JSON.stringify(wishlist));
    } catch (e) {
      console.error("Failed to save wishlist to localStorage", e);
    }
  }, [wishlist, isLoaded]);

  // Sync favorites from backend if user is authenticated
  useEffect(() => {
    const syncBackendFavorites = async () => {
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null;
        if (!token) return;
        const favProducts = await fetchFavoriteProductsApi(token);
        if (Array.isArray(favProducts) && favProducts.length > 0) {
          setWishlist((prev) => {
            const existingIds = new Set(prev.map((p) => String(p.id)));
            const newItems: ProductItem[] = [];
            favProducts.forEach((bp: BackendProduct) => {
              const id = String(bp.id);
              if (!existingIds.has(id)) {
                const img = bp.colorAndSizes?.[0]?.imageUrls?.[0] || ring1;
                const price = bp.discountedPrice || bp.originalPrice || 0;
                newItems.push({
                  id,
                  name: bp.name,
                  price: Math.round(price),
                  image: img,
                  brand: "SIDRA",
                  metal: bp.specifications?.purity
                    ? `${bp.specifications.purity} ${bp.specifications.material || "Gold"}`
                    : "18K Gold",
                  rating: 5,
                  reviewsCount: 124,
                  stockStatus: "in_stock",
                  stockText: "In Stock",
                });
              }
            });
            return [...newItems, ...prev];
          });
        }
      } catch (err) {
        console.warn("Failed to sync backend favorites", err);
      }
    };

    const syncBackendCart = async () => {
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null;
        if (!token) return;
        const res = await fetchCartApi(token);
        if (res.success && res.cart && Array.isArray(res.cart.items) && res.cart.items.length > 0) {
          setCart((prev) => {
            const existingIds = new Set(prev.map((p) => String(p.id)));
            const newCartItems: CartItem[] = [];
            res.cart!.items.forEach((bi) => {
              const id = String(bi.productId);
              if (!existingIds.has(id)) {
                newCartItems.push({
                  id,
                  name: bi.productName || "Fine Jewellery",
                  price: Math.round(bi.discountedPrice || bi.unitPrice || 0),
                  image: bi.imageUrl || ring1,
                  quantity: bi.quantity || 1,
                  selectedSize: bi.size || "7",
                  selectedMaterial: bi.goldKarat || "18K Gold",
                });
              }
            });
            return [...newCartItems, ...prev];
          });
        }
      } catch (err) {
        console.warn("Failed to sync backend cart:", err);
      }
    };

    if (isLoaded) {
      syncBackendFavorites();
      syncBackendCart();
    }

    const onAuthChange = () => {
      syncBackendFavorites();
      syncBackendCart();
    };

    window.addEventListener("sidra-auth-change", onAuthChange);
    return () => {
      window.removeEventListener("sidra-auth-change", onAuthChange);
    };
  }, [isLoaded]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (title: string, message: string, type: "bag" | "wishlist", image?: any) => {
    setToast({
      id: String(Date.now()),
      title,
      message,
      type,
      image,
    });
  };

  const dismissToast = () => setToast(null);

  const isInWishlist = (id: string) => {
    return wishlist.some((item) => String(item.id) === String(id));
  };

  const addToWishlist = (item: ProductItem) => {
    setWishlist((prev) => {
      if (prev.some((p) => String(p.id) === String(item.id))) return prev;
      return [item, ...prev];
    });
    showToast(item.name, "Added to your Wishlist", "wishlist", item.image);

    const token = typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null;
    if (token && item.id) {
      toggleFavoriteApi(item.id, token).catch(() => {});
    }
  };

  const removeFromWishlist = (id: string) => {
    const item = wishlist.find((p) => String(p.id) === String(id));
    setWishlist((prev) => prev.filter((p) => String(p.id) !== String(id)));
    showToast(item ? item.name : "Item", "Removed from your Wishlist", "wishlist", item?.image);

    const token = typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null;
    if (token && id) {
      toggleFavoriteApi(id, token).catch(() => {});
    }
  };

  const toggleWishlist = (item: ProductItem) => {
    if (isInWishlist(item.id)) {
      removeFromWishlist(item.id);
    } else {
      addToWishlist(item);
    }
  };

  const clearWishlist = () => setWishlist([]);

  const addToCart = (item: ProductItem, qty = 1, size?: string, material?: string) => {
    setCart((prev) => {
      const existing = prev.find((p) => p.id === item.id);
      if (existing) {
        return prev.map((p) =>
          p.id === item.id ? { ...p, quantity: p.quantity + qty } : p
        );
      }
      return [
        ...prev,
        {
          ...item,
          quantity: qty,
          selectedSize: size || "7",
          selectedMaterial: material || item.metal || "18K Rose Gold",
        },
      ];
    });
    showToast(item.name, `Added to your Shopping Bag (${qty})`, "bag", item.image);

    // Call backend API if user is authenticated
    const token = typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null;
    const numericId = parseInt(String(item.id), 10);
    if (token && !isNaN(numericId)) {
      addToCartApi(
        {
          productId: numericId,
          quantity: qty,
          ringSize: size || "7",
          goldKarat: material || "18K",
          color: "GOLD",
        },
        token
      ).catch((err) => {
        console.warn("Backend addToCartApi notice:", err);
      });
    }
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((p) => p.id !== id));

    const token = typeof window !== "undefined" ? localStorage.getItem("sidra_access_token") : null;
    const numericId = parseInt(String(id), 10);
    if (token && !isNaN(numericId)) {
      removeCartItemApi(numericId, "GOLD", undefined, token).catch(() => {});
    }
  };

  const updateCartQty = (id: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(id);
      return;
    }
    setCart((prev) =>
      prev.map((p) => (p.id === id ? { ...p, quantity: qty } : p))
    );
  };

  const clearCart = () => setCart([]);

  const moveAllWishlistToBag = () => {
    if (wishlist.length === 0) return;
    wishlist.forEach((item) => {
      addToCart(item, 1);
    });
    showToast("All Items", `Moved ${wishlist.length} items to Shopping Bag`, "bag");
  };

  const moveToWishlist = (cartItem: CartItem) => {
    removeFromCart(cartItem.id);
    addToWishlist({
      ...cartItem,
      id: cartItem.id.startsWith("cart-") ? `wl-${cartItem.id}` : cartItem.id,
    });
  };

  const cartCount = useMemo(() => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  }, [cart]);

  const wishlistCount = wishlist.length;

  return (
    <CartWishlistContext.Provider
      value={{
        wishlist,
        cart,
        isLoaded,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        isInWishlist,
        clearWishlist,
        addToCart,
        removeFromCart,
        updateCartQty,
        clearCart,
        moveAllWishlistToBag,
        moveToWishlist,
        cartCount,
        wishlistCount,
        toast,
        dismissToast,
      }}
    >
      {children}
    </CartWishlistContext.Provider>
  );
}

export function useCartWishlist() {
  const context = useContext(CartWishlistContext);
  if (!context) {
    throw new Error("useCartWishlist must be used within a CartWishlistProvider");
  }
  return context;
}
