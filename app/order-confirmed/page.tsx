import { Suspense } from "react";
import { Metadata } from "next";
import { OrderConfirmedPage } from "@/components/order-confirmed/OrderConfirmedPage";

export const metadata: Metadata = {
  title: "Order Confirmed — SIDRA",
  description: "Thank you for your order at SIDRA Fine Jewellery Marketplace.",
};

export default function OrderConfirmed() {
  return (
    <Suspense fallback={null}>
      <OrderConfirmedPage />
    </Suspense>
  );
}
