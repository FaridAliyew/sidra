// Display only documented seller service fields in existing Settings dialogs.
type RecordData = Record<string, unknown>;
function records(value: unknown): RecordData[] {
  return Array.isArray(value) ? value.filter((item): item is RecordData => Boolean(item) && typeof item === 'object' && !Array.isArray(item)) : [];
}
const text = (value: unknown) => typeof value === 'string' && value.trim() ? value : 'Unavailable';
const id = (value: unknown) => Number.isSafeInteger(value) && Number(value) > 0 ? String(value) : 'Unavailable';
function state(value: unknown, loading: boolean, error: string): string | null {
  if (error) return error;
  if (loading) return 'Loading from the seller service. Close and reopen to refresh.';
  return Array.isArray(value) ? null : 'Service data is unavailable.';
}
export function settingsSupportHistory(value: unknown, loading: boolean, error: string, localDraft: string) {
  const status = state(value, loading, error);
  const rows = records(value).map(item => `${text(item.caseNumber)} · ${text(item.channel)} · ${text(item.status)}\n${text(item.subject)}\nUpdated: ${text(item.updatedAt)}`);
  return (status || rows.join('\n\n') || 'No support cases returned by the service.') + (localDraft.trim() ? '\n\nLocal draft (not submitted):\n' + localDraft : '');
}
export function settingsPrivacyHistory(value: unknown, loading: boolean, error: string) {
  const status = state(value, loading, error);
  if (status) return status;
  return records(value).map(item => `Request #${id(item.id)} · ${text(item.requestType)} · ${text(item.status)}\nCreated: ${text(item.createdAt)}\n${text(item.requestNote)}`).join('\n\n') || 'No privacy requests returned by the service. This history is not a security audit log.';
}
export function settingsRestrictionDetails(value: unknown, loading: boolean, error: string) {
  const status = state(value, loading, error);
  if (status) return status;
  return records(value).map(item => `${text(item.caseNumber)} · ${text(item.status)} · ${text(item.reasonCode)}: ${text(item.reasonText)}`).join('\n') || 'No account restrictions returned by the service.';
}
