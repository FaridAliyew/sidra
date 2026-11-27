import { applicationDate, type ApplicationStatusData, type ServerApplicationStatus, type VerificationState } from "./application-status-model";

export type ApplicationProgressData = { sellerId?: number; status?: ServerApplicationStatus; submittedAt?: string };
export type ApplicationLegalData = {
  legalName?: string; mersis?: string; vkn?: string; registeredAddress?: string; organizationType?: string;
  verificationStatus?: "DRAFT" | "SUBMITTED" | "APPROVED" | "ACTION_REQUIRED" | "REJECTED";
};
export type ApplicationProfileData = { displayName?: string; contactEmail?: string; supportPhone?: string };
export type ApplicationStoreData = { legalDisclosure?: { legalName?: string; mersis?: string } };

const labels: Record<ServerApplicationStatus, { heading: string; body: string; next: string; stage: number }> = {
  DRAFT: { heading: "Application Draft", body: "The seller service reports a draft application. Submission has not been confirmed.", next: "Complete the remaining application details before submitting.", stage: -1 },
  IN_PROGRESS: { heading: "Application In Progress", body: "The seller service reports that your application is in progress.", next: "Review the remaining application requirements before submitting.", stage: -1 },
  SUBMITTED: { heading: "Application Submitted", body: "The seller service has confirmed application submission.", next: "Check the application status for the current review result.", stage: 1 },
  ACTION_REQUIRED: { heading: "Action Required", body: "The seller service reports that action is required on your application.", next: "Review the available application details and required actions.", stage: 2 },
  APPROVED: { heading: "Application Approved", body: "The seller service reports that your application is approved.", next: "Application approval does not by itself confirm store publication or completion of other services.", stage: 3 },
  REJECTED: { heading: "Application Rejected", body: "The seller service reports that your application is rejected.", next: "Review the available application information before taking further action.", stage: 4 },
};

const text = (value: unknown) => typeof value === "string" ? value : "";
export function buildServerApplicationView(input: {
  progress: ApplicationProgressData | null; legal: ApplicationLegalData | null;
  profile: ApplicationProfileData | null; store: ApplicationStoreData | null; loading: boolean; error: string;
}) {
  const { progress, legal, profile, store } = input;
  const status = progress?.status && Object.hasOwn(labels, progress.status) ? progress.status : "unavailable";
  const timestamp = text(progress?.submittedAt);
  const submittedAt = timestamp && Number.isFinite(Date.parse(timestamp)) ? timestamp : "";
  const verification: Record<NonNullable<ApplicationLegalData["verificationStatus"]>, VerificationState> = {
    DRAFT: "not-submitted", SUBMITTED: "in-review", APPROVED: "approved", ACTION_REQUIRED: "action-required", REJECTED: "rejected",
  };
  const legalState = legal?.verificationStatus && Object.hasOwn(verification, legal.verificationStatus) ? verification[legal.verificationStatus] : "unavailable";
  const application: ApplicationStatusData = {
    kind: "server", status, submittedAt, applicationId: "",
    sellerId: typeof progress?.sellerId === "number" && Number.isSafeInteger(progress.sellerId) ? String(progress.sellerId) : "",
    legalName: text(legal?.legalName) || text(store?.legalDisclosure?.legalName), storeName: text(profile?.displayName),
    activity: "", taxNumber: text(legal?.vkn), mersis: text(legal?.mersis) || text(store?.legalDisclosure?.mersis),
    address: text(legal?.registeredAddress), businessType: text(legal?.organizationType), email: text(profile?.contactEmail),
    phone: text(profile?.supportPhone), branches: "", ktbsRequired: null,
    verification: { business: legalState, identity: "unavailable", payout: "unavailable", documents: "unavailable", shipping: "unavailable", store: "unavailable" },
    timeline: submittedAt ? [{ id: "submitted", at: submittedAt, title: "Application submitted", description: "Submission timestamp returned by the seller service.", source: "Seller service", tone: "neutral" }] : [],
  };
  const presentation = status === "unavailable" ? {
    heading: input.loading ? "Loading Application Status" : "Application Status Unavailable",
    body: input.error || (input.loading ? "Reading application status from the seller service." : "The service did not provide a recognized application status."),
    next: "Application details and status can only be confirmed from the seller service.", stage: -1,
  } : labels[status];
  const submittedDate = submittedAt ? applicationDate(submittedAt, true) : "Unavailable";
  const stages = [
    { title: "Submitted", description: submittedAt ? applicationDate(submittedAt) : status === "DRAFT" || status === "IN_PROGRESS" ? "Awaiting submission" : "Unavailable" },
    { title: "Under Review", description: status === "SUBMITTED" ? "In progress" : "Not current" },
    { title: "Action Required", description: status === "ACTION_REQUIRED" ? "Action required" : "Not current" },
    { title: "Approved", description: status === "APPROVED" ? "Approved" : "Not current" },
    { title: "Rejected", description: status === "REJECTED" ? "Rejected" : "Not current" },
  ];
  return { application, heading: presentation.heading, body: presentation.body, next: presentation.next,
    stage: presentation.stage, stages, submittedDate, estimate: "The seller service has not provided a review completion estimate." };
}
