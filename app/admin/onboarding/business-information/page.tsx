import type { Metadata } from "next";
import { BusinessInformation } from "../../_components/BusinessInformation";

export const metadata: Metadata = {
  title: "Business Information & KTBS Requirement | SIDRA",
};

export default function BusinessInformationPage() {
  return <BusinessInformation />;
}
