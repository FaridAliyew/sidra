import { Suspense } from "react";
import { Metadata } from "next";
import { PaymentFailedPage } from "@/components/payment-failed/PaymentFailedPage";

export const metadata: Metadata = {
  title: "Payment Couldn't Be Completed — SIDRA",
  description: "Your payment could not be processed. Please try again or use another payment method.",
};

export default function PaymentFailed() {
  return (
    <Suspense fallback={null}>
      <PaymentFailedPage />
    </Suspense>
  );
}
