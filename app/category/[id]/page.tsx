import { notFound } from "next/navigation";
import { Metadata } from "next";
import { RING_PRODUCTS } from "@/components/collections/data";
import { ProductDetailView } from "@/components/collections/ProductDetailView";
import { fetchProductById, fetchProducts, mapBackendProductToRingProduct } from "@/lib/api/products";

type PageProps = {
  params: Promise<{ id: string }>;
};

// Generate static params for existing products, with dynamic fallback for any new ID
export async function generateStaticParams() {
  const [backendProducts] = await Promise.all([fetchProducts()]);
  const ids = backendProducts.length
    ? backendProducts.map((p) => ({ id: String(p.id) }))
    : RING_PRODUCTS.map((p) => ({ id: p.id }));

  return ids;
}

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
