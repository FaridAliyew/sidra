import { Metadata } from "next";
import StartReturnPage from "@/components/return/start-return/StartReturnPage";

export const metadata: Metadata = {
  title: "Start a Return — SIDRA",
  description: "Select items and submit return requests on SIDRA.",
};

export default function Page() {
  return <StartReturnPage />;
}
