export const payoutPeriods = [
  { id: "oct", label: "1–14 Oct 2026", due: "2026-10-22", gross: 34260000, shipping: 235000, refunds: 1210000, taxPeriod: "Oct 2026" },
  { id: "sep", label: "15–30 Sep 2026", due: "2026-10-08", gross: 27120000, shipping: 190000, refunds: 845000, taxPeriod: "Sep 2026" },
] as const;
export function payoutBreakdown(id: string) {
  const period = payoutPeriods.find((item) => item.id === id) || payoutPeriods[0];
  const net = Math.round(period.gross / 1.2);
  const vat = period.gross - net;
  const commission = Math.round(net * .08);
  const processing = Math.round(net * .018);
  const withholding = Math.round(net * .01);
  return { period, net, vat, commission, processing, withholding, payable: net - commission - processing + period.shipping - period.refunds - withholding };
}
export type FinanceTransaction = { id: string; at: string; type: string; related: string; status: string; amount: number };
export const financeTransactions: FinanceTransaction[] = [
  { id: "ORD-2026-001248", at: "2026-10-14T14:32:00Z", type: "Order settlement (sale)", related: "SD-2026-001248", status: "Completed", amount: 2499900 },
  { id: "FEE-2026-001248", at: "2026-10-14T14:32:00Z", type: "Sidra commission", related: "SD-2026-001248", status: "Completed", amount: -199900 },
  { id: "PAYF-2026-001248", at: "2026-10-14T14:32:00Z", type: "Payment processing fee", related: "SD-2026-001248", status: "Completed", amount: -45000 },
  { id: "TAX-2026-001248", at: "2026-10-15T10:21:00Z", type: "E-commerce withholding", related: "SD-2026-001248", status: "Completed", amount: -28500 },
  { id: "REF-2026-000976", at: "2026-10-16T09:15:00Z", type: "Refund adjustment", related: "SD-2026-000976", status: "Completed", amount: -1210000 },
  { id: "DSP-2026-000882", at: "2026-10-18T16:40:00Z", type: "Dispute hold", related: "SD-2026-000882", status: "On Hold", amount: -1825000 },
  { id: "PAY-2026-001123", at: "2026-10-22T09:11:00Z", type: "Payout transfer", related: "", status: "Paid", amount: -19642000 },
  { id: "ORD-2026-000801", at: "2026-09-23T11:10:00Z", type: "Order settlement (sale)", related: "SD-2026-000801", status: "Completed", amount: 1899000 },
];
export type FinanceFilters = { query: string; type: string; status: string; month: string };
export const defaultFinanceFilters: FinanceFilters = { query: "", type: "All", status: "All", month: "2026-10" };
export function filterFinanceTransactions(filters: FinanceFilters) { return financeTransactions.filter((item) => (!filters.query.trim() || [item.id, item.related, item.type].join(" ").toLowerCase().includes(filters.query.trim().toLowerCase())) && (filters.type === "All" || item.type === filters.type) && (filters.status === "All" || item.status === filters.status) && (filters.month === "All" || item.at.startsWith(filters.month))); }
export function financeStatementCSV(rows: FinanceTransaction[]) {
  const cell = (value: string | number) => `"${(typeof value === "number" ? value.toFixed(2) : value.replace(/^[=+@\-\t\r]/, "'$&")).replaceAll('"', '""')}"`;
  return [["Sample Seller Statement — TRY", "Not a bank or tax statement"], ["Date (UTC)", "Reference", "Type", "Related Reference", "Status", "Amount (TRY)"], ...rows.map((item) => [item.at, item.id, item.type, item.related, item.status, item.amount / 100])].map((row) => row.map(cell).join(",")).join("\r\n");
}
export const FINANCE_BANK_DRAFT_KEY = "sidra-finance-bank-draft-v1";
export type FinanceBankDraft = { holder: string; bank: string; iban: string };
export function parseFinanceBankDraft(raw: string): FinanceBankDraft | null { try { const data = JSON.parse(raw); return data && [data.holder, data.bank, data.iban].every((value) => typeof value === "string") ? { holder: data.holder.slice(0, 120), bank: data.bank.slice(0, 120), iban: data.iban.slice(0, 34) } : null; } catch { return null; } }
