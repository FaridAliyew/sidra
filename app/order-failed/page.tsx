import { Suspense } from "react";
import { Metadata } from "next";
import { OrderFailedPage } from "@/components/order-failed/OrderFailedPage";

export const metadata: Metadata = {
  title: "We Couldn't Place Your Order — SIDRA",
  description: "Something interrupted checkout. Your order has not been created.",
};

export default function OrderFailed() {
  return (
    <Suspense fallback={null}>
      <OrderFailedPage />
    </Suspense>
  );
}
