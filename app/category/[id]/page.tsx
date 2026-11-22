import { notFound } from "next/navigation";
import { Metadata } from "next";
import { RING_PRODUCTS } from "@/components/collections/data";
import { ProductDetailView } from "@/components/collections/ProductDetailView";
import { fetchProductById, mapBackendProductToRingProduct } from "@/lib/api/products";

// Force server-side rendering on every request so fetchProductById always runs fresh
// (avoids SSG 404s when generateStaticParams returns [] due to build-time API auth issues)
export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;

  // Try backend first
  const rawBackendProduct = await fetchProductById(id);
  if (rawBackendProduct) {
    const name = rawBackendProduct.productName || rawBackendProduct.name;
    return {
      title: `${name} — SIDRA Fine Jewellery`,
      description: rawBackendProduct.description || `Shop ${name} on SIDRA.`,
    };
  }

  // Fallback to local
  const product = RING_PRODUCTS.find((p) => p.id === id);
  if (!product) {
    return {
      title: "Product Not Found | SIDRA",
    };
  }

  return {
    title: `${product.name} — SIDRA Fine Jewellery`,
    description: `Shop ${product.name} crafted in ${product.material}. Ethical diamonds and timeless fine jewellery.`,
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { id } = await params;

  // 1. Try to fetch real product from backend
  const rawBackendProduct = await fetchProductById(id);
  if (rawBackendProduct) {
    const mapped = mapBackendProductToRingProduct(rawBackendProduct);
    return <ProductDetailView product={mapped} />;
  }

  // 2. Fallback to existing mock if backend has no record
  const product = RING_PRODUCTS.find((p) => p.id === id);
  if (!product) {
    notFound();
  }

  return <ProductDetailView product={product} />;
}
