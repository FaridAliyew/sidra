import { isObject } from "@/lib/seller-workspace/validation";

export const agreementRecord = (value: unknown) => isObject(value) ? value : null;
export const agreementText = (value: unknown) => typeof value === "string" && value ? value : "—";
export function agreementDate(value: unknown, time = false) {
  if (typeof value !== "string" || !value || !Number.isFinite(Date.parse(value))) return "—";
  return new Date(value).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit" } as const : {}), timeZone: "UTC" });
}
export function agreementRecords(value: unknown) { return Array.isArray(value) ? value.filter(isObject) : []; }
export function agreementContent(value: Record<string, unknown> | null) {
  return value && typeof value.bodyText === "string" && value.bodyText ? [{ title: agreementText(value.title), summary: agreementText(value.versionCode), text: value.bodyText }] : [];
}
/** Rates are shown exactly as supplied; neither percent units nor a tax category are inferred. */
export function agreementFeeRows(value: Record<string, unknown> | null): [string, string][] {
  const fees = agreementRecords(value?.feeSchedules);
  const rates = (key: string) => fees.flatMap(row => typeof row[key] === 'number' && Number.isFinite(row[key])
    ? [agreementText(row.taxCategory) + ': ' + String(row[key]) + ' (rate as returned)'] : []).join('; ') || '—';
  return [['Marketplace Commission', rates('commissionRate')], ['Payment Processing Fee', rates('paymentFeeRate')], ['Shipping Service Fee', '—'], ['Optional Services', '—']];
}
export function agreementFeeDetails(value: Record<string, unknown> | null) {
  return agreementRecords(value?.feeSchedules).map(row => {
    const number = (key: string) => typeof row[key] === 'number' && Number.isFinite(row[key]) ? String(row[key]) : '—';
    return 'Tax category: ' + agreementText(row.taxCategory) + '\nCommission rate: ' + number('commissionRate') + '\nPayment fee rate: ' + number('paymentFeeRate') + '\nListing fee: ' + number('listingFeeAmount') + ' ' + agreementText(row.currency);
  }).join('\n\n') || 'The service has not supplied a fee schedule for this agreement.';
}
export function agreementReadState(current: unknown, accepted: unknown, restrictions: unknown) {
  const value = agreementRecord(current);
  const published = agreementRecord(value?.currentPublished);
  const acceptance = agreementRecord(value?.accepted);
  const history = agreementRecords(accepted);
  const previous = history.find(row => row.agreementVersionId === published?.previousVersionId) ?? null;
  const active = agreementRecords(restrictions).filter(row => row.status !== "REACTIVATED");
  return { published, acceptance, history, previous, previousVersion: agreementRecord(previous?.version),
    change: agreementRecord(value?.pendingAdverse), restriction: active.length === 1 ? active[0] : null, restrictionCount: active.length };
}
