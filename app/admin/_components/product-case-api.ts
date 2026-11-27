"use client";

import { useEffect, useState } from "react";
import { readLinkedListing, type LinkedListing } from "@/lib/seller-workspace/product-draft-link";
import { useSellerProfile } from "./SellerSessionBoundary";
import type { HoldDraft } from "./product-hold-model";

export type CaseListing = LinkedListing & { complianceStatus?: "ACTIVE" | "PENDING_REVIEW" | "HOLD" | "RECALL" | "CORRECTIVE_ACTION" | "CLEARED"; buyerVisible?: boolean };
export type CaseCompliance = {
  productId?: number; sellerId?: number; jurisdiction?: "AZERBAIJAN" | "TURKEY" | "FOREIGN"; manufacturerOutsideMarket?: boolean;
  manufacturer?: { name?: string; address?: string; contact?: string }; importer?: { name?: string; address?: string; contact?: string };
  responsibleOperator?: { name?: string; address?: string; contact?: string }; traceabilityReference?: string; warnings?: string; conformityMarks?: string;
};
export type IpCase = Record<string, unknown> & { id?: number; sellerId?: number; listingId?: number };
export function holdPrefill(base: HoldDraft, profile: CaseCompliance | null): HoldDraft {
  if (!profile) return base;
  const operator = base.role === "Manufacturer" ? profile.manufacturer : base.role === "Importer" ? profile.importer : base.role === "Authorized representative" ? profile.responsibleOperator : undefined;
  const contact = operator?.contact && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(operator.contact) ? operator.contact : "";
  return { ...base, legalName: base.legalName || operator?.name || "", address: base.address || operator?.address || "", email: base.email || contact,
    safety: base.safety || profile.warnings || "", markings: base.markings || profile.conformityMarks || "" };
}
export function holdComplianceBody(data: HoldDraft, profile: CaseCompliance) {
  if (!profile.jurisdiction || !["AZERBAIJAN", "TURKEY", "FOREIGN"].includes(profile.jurisdiction)) throw new Error("Existing market jurisdiction is required; operator address does not establish it.");
  const role = data.role === "Manufacturer" ? "manufacturer" : data.role === "Importer" ? "importer" : data.role === "Authorized representative" ? "responsibleOperator" : null;
  if (!role) throw new Error("The economic operator role could not be mapped.");
  const body: Record<string, unknown> = { jurisdiction: profile.jurisdiction };
  if (typeof profile.manufacturerOutsideMarket === "boolean") body.manufacturerOutsideMarket = profile.manufacturerOutsideMarket;
  for (const name of ["manufacturer", "importer", "responsibleOperator"] as const) for (const [field, suffix] of [["name", "Name"], ["address", "Address"], ["contact", "Contact"]] as const) {
    if (typeof profile[name]?.[field] === "string") body[name + suffix] = profile[name]![field];
  }
  if (typeof profile.traceabilityReference === "string") body.traceabilityReference = profile.traceabilityReference;
  body[role + "Name"] = data.legalName;
  body[role + "Address"] = data.address;
  body[role + "Contact"] = data.email;
  body.warnings = data.safety;
  body.conformityMarks = data.markings;
  return body;
}
export function useCaseListing(productId: string) {
  const actor = useSellerProfile()?.id ?? null;
  const [result, setResult] = useState<{ actor: number; productId: string; listing: CaseListing | null; error: string } | null>(null);
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId);
  useEffect(() => {
    if (!actor || !uuid) return;
    const controller = new AbortController();
    readLinkedListing(actor, productId, controller.signal).then((listing) => {
      if (!controller.signal.aborted) setResult({ actor, productId, listing, error: listing ? "" : "This local product has no verified canonical listing link." });
    }).catch((error) => { if (!controller.signal.aborted) setResult({ actor, productId, listing: null, error: error instanceof Error ? error.message : "The canonical listing link could not be verified." }); });
    return () => controller.abort();
  }, [actor, productId, uuid]);
  const current = result?.actor === actor && result?.productId === productId ? result : null;
  return { actor, listing: current?.listing ?? null, error: !uuid ? "This product route has no verified canonical identity. A legacy numeric ID is not a canonical listing ID." : current?.error ?? "", loading: Boolean(actor && uuid && !current) };
}
export const caseObject = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
export const caseText = (value: unknown) => typeof value === "string" && value ? value : "Unavailable";
export function caseDate(value: unknown) { return typeof value === "string" && Number.isFinite(Date.parse(value)) ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Baku" }).format(new Date(value)) : "Unavailable"; }
export function uniqueIpCase(cases: IpCase[] | null, listingId: number | undefined, actorId: number | null) {
  if (!Number.isSafeInteger(listingId) || !listingId || listingId <= 0 || !Number.isSafeInteger(actorId) || !actorId || actorId <= 0) return { selected: null, ambiguous: false };
  const matches = (Array.isArray(cases) ? cases : []).filter((item) => item && item.listingId === listingId && item.sellerId === actorId && typeof item.id === "number" && Number.isSafeInteger(item.id) && item.id > 0);
  return { selected: matches.length === 1 ? matches[0] : null, ambiguous: matches.length > 1 };
}
export function ipCaseDisplay(complaint: IpCase | null, localSavedAt: string) {
  const sla = caseObject(complaint?.sla), notice = caseObject(complaint?.notice), decision = caseObject(complaint?.authorizedDecision);
  const visibility = complaint?.listingRestrictedFromBuyers === true ? "Listing restricted from buyers" : complaint?.listingRestrictedFromBuyers === false ? "Listing not restricted from buyers" : "Unavailable";
  const details = [
    ["Complaint Status", caseText(complaint?.status)], ["Complaint Received", caseDate(complaint?.createdAt)],
    ["Restriction Applied", caseDate(sla.restrictedAt)], ["Rights Holder / Complainant", caseText(complaint?.complainantName)],
    ["Claimed Right Type", caseText(complaint?.complaintType)], ["Claimed Infringement Summary", caseText(complaint?.description)],
    ["Marketplace Action", visibility], ["Seller Notification", caseDate(notice.deliveredAt ?? sla.noticeDeliveredAt)],
  ];
  const times = [sla.intakeAt ?? complaint?.createdAt, sla.restrictedAt, notice.deliveredAt ?? sla.noticeDeliveredAt, sla.objectionSubmittedAt, sla.reviewStartedAt, decision.createdAt ?? sla.decisionAt];
  const titles = ["Complaint Received", "Listing Restricted", "Seller Notified", "Objection Draft", "Under Review", "Restored / Rejected"];
  const timeline = titles.map((title, index) => [title, index === 3 && caseDate(times[index]) === "Unavailable" && localSavedAt ? "Local draft: " + caseDate(localSavedAt) : caseDate(times[index])]);
  const steps = times.map((at) => caseDate(at) !== "Unavailable" ? "done" : "future");
  return { details, timeline, steps, reference: caseText(complaint?.caseNumber), restrictedAt: caseDate(sla.restrictedAt), visibility };
}
