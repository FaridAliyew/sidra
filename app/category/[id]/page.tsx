import { Metadata } from "next";
import { RING_PRODUCTS } from "@/components/collections/data";
import { ProductDetailClient } from "@/components/collections/ProductDetailClient";
import { fetchProductById, mapBackendProductToRingProduct } from "@/lib/api/products";

// Server-side rendering per request
export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const rawBackendProduct = await fetchProductById(id);
    if (rawBackendProduct) {
      const name = rawBackendProduct.productName || rawBackendProduct.name;
      return {
        title: `${name} — SIDRA Fine Jewellery`,
        description: rawBackendProduct.description || `Shop ${name} on SIDRA.`,
      };
    }
  } catch {}

  const product = RING_PRODUCTS.find((p) => p.id === id);
  if (product) {
    return {
      title: `${product.name} — SIDRA Fine Jewellery`,
      description: `Shop ${product.name} crafted in ${product.material}. Ethical diamonds and timeless fine jewellery.`,
    };
  }

  return {
    title: "Product Details — SIDRA Fine Jewellery",
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { id } = await params;

  let initialProduct = null;

  try {
    // 1. Attempt SSR fetch from backend
    const rawBackendProduct = await fetchProductById(id);
    if (rawBackendProduct) {
      initialProduct = mapBackendProductToRingProduct(rawBackendProduct);
    }
  } catch {}

  // 2. Check local mock if backend didn't return anything
  if (!initialProduct) {
    const localMock = RING_PRODUCTS.find((p) => p.id === id);
    if (localMock) {
      initialProduct = localMock;
    }
  }

  // 3. Render client wrapper
  // Even if initialProduct is null on the server (e.g. Cloudflare WAF blocked Vercel server IP),
  // ProductDetailClient will seamlessly fetch it from the user's browser without throwing a hard 404!
  return <ProductDetailClient initialProduct={initialProduct} productId={id} />;
}
