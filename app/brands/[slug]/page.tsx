import type { Metadata } from "next";
import { BrandDetailPage } from "@/components/brands/BrandDetailPage";
import { BRAND_DETAILS } from "@/components/brands/brandDetailsData";

export async function generateStaticParams() {
  return [
    { slug: "cartier" },
    { slug: "bvlgari" },
    { slug: "tiffany-co" },
    { slug: "chopard" },
    { slug: "van-cleef-arpels" },
    { slug: "maison-eclat" },
    { slug: "veluna" },
    { slug: "atelier-noor" },
    { slug: "lumea" },
    { slug: "orielle" },
    { slug: "celeste" },
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const brand = BRAND_DETAILS[slug];
  const brandName = brand ? brand.name : "Brand";
  return {
    title: `${brandName} | SIDRA`,
    description:
      brand?.tagline ||
      "Discover extraordinary fine jewellery brands and collections on SIDRA.",
  };
}

export default async function BrandPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <BrandDetailPage slug={slug} />;
}
