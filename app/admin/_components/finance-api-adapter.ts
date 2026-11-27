import type { FinanceFilters, FinanceTransaction } from './finance-payouts-model';

export type FinanceBank = { bankName?: string; iban?: string; accountHolder?: string };
export type FinanceBalance = { currency?: string; sellerPayable?: number; payoutInTransit?: number; fundsHold?: number };
export type FinancePayout = { id: number; status?: string; amount?: number; currency?: string };
export type FinanceStatement = {
  payoutId?: number; currency?: string; status?: string; lifecycle?: string; dueAt?: string;
  gross?: number; commercialTax?: number; commission?: number; withholding?: number;
  amount?: number; net?: number; overdueReason?: string; blockReason?: string;
};
export type FinanceLedger = { currency?: string; lines?: {
  ledgerEntryId: number; journalId?: number; journalType?: string; reference?: string;
  postedAt?: string; amount?: number; side?: string; accountCode?: string;
}[] };
export type LiveFinanceTransaction = FinanceTransaction & { currency?: string; side?: string; account?: string; sign: string };

export const cents = (value?: number) => typeof value === 'number' && Number.isFinite(value) ? value * 100 : NaN;
export function financeMoney(value: number, currency?: string) {
  if (!Number.isFinite(value) || !currency) return '—';
  try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(value / 100); }
  catch { return '—'; }
}
export function financeDate(value?: string, time = false) {
  if (!value || !Number.isFinite(Date.parse(value))) return '—';
  return new Date(value).toLocaleString('en-GB', time
    ? { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }
    : { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
export function ledgerTransactions(ledger: FinanceLedger | null): LiveFinanceTransaction[] {
  return (ledger?.lines || []).map(line => ({
    id: String(line.ledgerEntryId), at: line.postedAt || '', type: line.journalType || '—',
    related: line.reference || '', status: '—', amount: cents(line.amount),
    currency: ledger?.currency, side: line.side, account: line.accountCode, sign: '',
  }));
}
export function filterLiveFinance(rows: LiveFinanceTransaction[], filters: FinanceFilters) {
  return rows.filter(item => (!filters.query.trim() || [item.id, item.related, item.type].join(' ').toLowerCase().includes(filters.query.trim().toLowerCase()))
    && (filters.type === 'All' || item.type === filters.type)
    && (filters.status === 'All' || item.status === filters.status)
    && (filters.month === 'All' || item.at.startsWith(filters.month)));
}
export function statementBreakdown(statement: FinanceStatement | null) {
  // The contract does not identify commercialTax as VAT or net as VAT-excluded gross.
  return { period: { due: statement?.dueAt || '', label: '—', taxPeriod: '—', gross: NaN, shipping: NaN, refunds: NaN },
    vat: NaN, net: NaN, commission: cents(statement?.commission), processing: NaN,
    withholding: cents(statement?.withholding), payable: cents(statement?.amount) };
}
export function liveFinanceCSV(rows: LiveFinanceTransaction[]) {
  const cell = (value: string | number) => '"' + String(value).replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""') + '"';
  return [['Date (UTC)', 'Reference', 'Type', 'Related Reference', 'Account', 'Side', 'Amount', 'Currency'],
    ...rows.map(item => [item.at || '—', item.id, item.type, item.related || '—', item.account || '—', item.side || '—', Number.isFinite(item.amount) ? item.amount / 100 : '—', item.currency || '—'])]
    .map(row => row.map(cell).join(',')).join('\r\n');
}
