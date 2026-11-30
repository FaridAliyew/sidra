import { Suspense } from "react";
import { Metadata } from "next";
import StartReturnPage from "@/components/return/start-return/StartReturnPage";

export const metadata: Metadata = {
  title: "Start a Return — SIDRA",
  description: "Select items and submit return requests on SIDRA.",
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#faf6f1]">
          <div className="size-8 rounded-full border-2 border-ink border-t-transparent animate-spin" />
        </div>
      }
    >
      <StartReturnPage />
    </Suspense>
  );
}
