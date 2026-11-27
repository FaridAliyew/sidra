/** Fixed operations from the 18 Nov 2026 seller OpenAPI. Never accept upstream URLs from the browser. */
export type WorkspaceOperation = {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  path: string
  request?: string
  response?: string
  list?: boolean
  public?: boolean
  recheck?: string
}
const read = (path: string, response: string, list = false): WorkspaceOperation => ({ method: 'GET', path, response, list })
const write = (method: 'POST' | 'PUT' | 'DELETE', path: string, request?: string, response?: string, recheck?: string): WorkspaceOperation => ({ method, path, request, response, recheck })

export const workspaceOperations: Record<string, WorkspaceOperation> = {
  profile: read('profile', 'SellerProfileResponse'),
  saveProfile: write('PUT', 'profile', 'SellerProfileRequest', 'SellerProfileResponse', 'profile'),
  legal: read('verification', 'LegalEntityResponse'),
  saveLegal: write('PUT', 'verification', 'LegalEntityRequest', 'LegalEntityResponse', 'legal'),
  addDocument: write('POST', 'verification/documents', 'DocumentEvidenceRequest', 'DocumentEvidenceResponse'),
  bank: read('finance', 'SellerFinanceResponse'),
  saveBank: write('PUT', 'finance', 'SellerFinanceRequest', 'SellerFinanceResponse', 'bank'),
  store: read('store', 'StoreProfileOwnerResponse'),
  saveStore: write('PUT', 'store', 'StorePublicProfileRequest', 'StoreProfileOwnerResponse', 'store'),
  storePreview: read('store/preview', 'StorePublicProfileResponse'),
  onboarding: read('onboarding', 'OnboardingProgressResponse'),
  saveOnboarding: write('PUT', 'onboarding/draft', 'OnboardingDraftRequest', 'OnboardingProgressResponse', 'onboarding'),
  submitOnboarding: write('POST', 'onboarding/submit', undefined, 'OnboardingProgressResponse', 'onboarding'),
  account: read('accounts/me', 'SellerAccountResponse'),
  branches: read('branches', 'BranchResponse', true),
  addBranch: write('POST', 'branches', 'BranchRequest', 'BranchResponse'),
  orders: read('fulfillment', 'FulfillmentResponse', true),
  order: read('fulfillment/{sellerOrderId}', 'FulfillmentResponse'),
  workflow: read('fulfillment/{sellerOrderId}/workflow', 'FulfillmentWorkflowResponse'),
  processOrder: write('POST', 'fulfillment/{sellerOrderId}/processing', undefined, 'FulfillmentResponse', 'order'),
  pickOrder: write('POST', 'fulfillment/{sellerOrderId}/pick', undefined, 'FulfillmentWorkflowResponse', 'workflow'),
  savePackage: write('PUT', 'fulfillment/{sellerOrderId}/package', 'FulfillmentPackageRequest', 'FulfillmentWorkflowResponse', 'workflow'),
  packOrder: write('POST', 'fulfillment/{sellerOrderId}/pack', undefined, 'FulfillmentWorkflowResponse', 'workflow'),
  saveSeal: write('PUT', 'fulfillment/{sellerOrderId}/seal', 'FulfillmentSealRequest', 'FulfillmentWorkflowResponse', 'workflow'),
  saveCarrier: write('PUT', 'fulfillment/{sellerOrderId}/carrier-service', 'FulfillmentCarrierServiceRequest', 'FulfillmentWorkflowResponse', 'workflow'),
  saveShipping: write('PUT', 'fulfillment/{sellerOrderId}/shipping', 'AttachShippingRequest', 'FulfillmentResponse', 'order'),
  shipOrder: write('POST', 'fulfillment/{sellerOrderId}/ship', 'ShipFulfillmentRequest', 'FulfillmentResponse', 'order'),
  deliverOrder: write('POST', 'fulfillment/{sellerOrderId}/deliver', undefined, 'FulfillmentResponse', 'order'),
  addShippingEvidence: write('POST', 'fulfillment/{sellerOrderId}/evidence', 'FulfillmentEvidenceRequest', 'FulfillmentEvidenceResponse'),
  packingSlip: read('fulfillment/{sellerOrderId}/packing-slip', 'FulfillmentDocumentResponse'),
  shippingLabel: read('fulfillment/{sellerOrderId}/label', 'FulfillmentDocumentResponse'),
  returns: read('orders/{sellerOrderId}/returns', 'ReturnCaseResponse', true),
  return: read('orders/{sellerOrderId}/returns/{returnId}', 'ReturnCaseResponse'),
  returnEvents: read('orders/{sellerOrderId}/returns/{returnId}/events', 'ReturnCaseEventResponse', true),
  reviewReturn: write('POST', 'orders/{sellerOrderId}/returns/{returnId}/actions', 'ReturnReviewRequest', 'ReturnCaseResponse', 'return'),
  routeReturn: write('POST', 'orders/{sellerOrderId}/returns/{returnId}/routing', 'ReturnRouteRequest', 'ReturnCaseResponse', 'return'),
  receiveReturn: write('POST', 'orders/{sellerOrderId}/returns/{returnId}/receive', 'ReturnReceiveRequest', 'ReturnCaseResponse', 'return'),
  inspectReturn: write('POST', 'orders/{sellerOrderId}/returns/{returnId}/inspection', 'ReturnInspectRequest', 'ReturnCaseResponse', 'return'),
  resolveReturn: write('POST', 'orders/{sellerOrderId}/returns/{returnId}/resolution', 'ReturnDecisionRequest', 'ReturnCaseResponse', 'return'),
  exchange: read('orders/{sellerOrderId}/returns/{returnId}/exchange', 'ExchangeFulfilmentResponse'),
  openExchange: write('POST', 'orders/{sellerOrderId}/returns/{returnId}/exchange', 'OpenExchangeRequest', 'ExchangeFulfilmentResponse', 'exchange'),
  fulfillExchange: write('POST', 'orders/{sellerOrderId}/returns/{returnId}/exchange/fulfilment', 'ExchangeFulfilmentRequest', 'ExchangeFulfilmentResponse', 'exchange'),
  balance: read('ledger/balance', 'SellerBalanceResponse'),
  statement: read('ledger/statement', 'SellerLedgerStatementResponse'),
  journals: read('ledger/journals', 'LedgerJournalResponse', true),
  payouts: read('payouts', 'PayoutResponse', true),
  requestPayout: write('POST', 'payouts', 'ManualPayoutRequest', 'PayoutResponse'),
  payout: read('payouts/{payoutId}', 'PayoutResponse'),
  payoutStatement: read('payout-statements/{payoutId}', 'VendorPayoutStatementResponse'),
  payoutDestinations: read('payout-destinations', 'PayoutDestinationResponse', true),
  addPayoutDestination: write('POST', 'payout-destinations', 'PayoutDestinationRequest', 'PayoutDestinationResponse'),
  tax: read('tax-profile', 'SellerTaxProfileResponse'),
  saveTax: write('PUT', 'tax-profile', 'SellerTaxProfileRequest', 'SellerTaxProfileResponse', 'tax'),
  taxPolicies: read('tax-profile/policies', 'WithholdingPolicyResponse', true),
  taxDeductions: read('tax-profile/deductions', 'WithholdingDeductionAuditResponse', true),
  communications: read('communications', 'SellerCommunicationHistoryItemResponse', true),
  communication: read('communications/{caseId}', 'SellerCommunicationCaseResponse'),
  openCommunication: write('POST', 'communications', 'SellerCommunicationOpenRequest', 'SellerCommunicationCaseResponse'),
  sendMessage: write('POST', 'communications/{caseId}/messages', 'SellerCommunicationMessageRequest', 'SellerCommunicationCaseResponse', 'communication'),
  acknowledgeCommunication: write('POST', 'communications/{caseId}/acknowledge', 'SellerCommunicationAcknowledgeRequest', 'SellerCommunicationCaseResponse', 'communication'),
  notices: read('communications/notices', 'SellerOfficialNoticeResponse', true),
  agreements: read('agreements', 'SellerAgreementVersionResponse', true),
  currentAgreement: read('agreements/current', 'SellerAgreementCurrentResponse'),
  agreement: read('agreements/{versionId}', 'SellerAgreementVersionResponse'),
  acceptAgreement: write('POST', 'agreements/{versionId}/accept', 'SellerAgreementAcceptRequest', 'SellerAgreementAcceptanceResponse', 'currentAgreement'),
  acceptedAgreements: read('agreements/accepted', 'SellerAgreementAcceptanceResponse', true),
  restrictions: read('account-restrictions', 'SellerAccountRestrictionResponse', true),
  privacyRequests: read('privacy/requests', 'PrivacyAccessRequestResponse', true),
  createPrivacyRequest: write('POST', 'privacy/requests', 'PrivacyAccessRequestCreate', 'PrivacyAccessRequestResponse'),
  privacyRequest: read('privacy/requests/{requestId}', 'PrivacyAccessRequestResponse'),
  restriction: read('account-restrictions/{restrictionId}', 'SellerAccountRestrictionResponse'),
  appealRestriction: write('POST', 'account-restrictions/{restrictionId}/appeal', 'SellerAccountRestrictionAppealRequest', 'SellerAccountRestrictionResponse', 'restriction'),
  staff: read('staff/members', 'SellerStaffMembershipResponse', true),
  inviteStaff: write('POST', 'staff/invitations', 'InviteSellerStaffRequest', 'SellerStaffMembershipResponse'),
  changeStaffRole: write('PUT', 'staff/members/{membershipId}/role', 'ChangeSellerStaffRoleRequest', 'SellerStaffMembershipResponse'),
  deactivateStaff: write('POST', 'staff/members/{membershipId}/deactivate', undefined, 'SellerStaffMembershipResponse'),
  removeStaff: write('POST', 'staff/members/{membershipId}/remove', undefined, 'SellerStaffMembershipResponse'),
  listings: read('listings', 'SellerListingResponse', true),
  skuCatalog: read('catalog', 'CatalogProductResponse', true),
  listing: read('listings/{productId}', 'SellerListingResponse'),
  createListing: write('POST', 'listings', 'CreateListingRequest', 'SellerListingResponse'),
  updateListing: write('PUT', 'listings/{productId}', 'UpdateListingRequest', 'SellerListingResponse', 'listing'),
  jewellery: write('PUT', 'listings/{productId}/jewellery-attributes', 'JewelleryAttributeRequest', 'SellerListingResponse', 'listing'),
  addVariant: write('POST', 'listings/{productId}/variants', 'ListingVariantRequest', 'SellerListingResponse', 'listing'),
  addSku: write('POST', 'listings/{productId}/skus', 'ListingSkuRequest', 'SellerListingResponse', 'listing'),
  addMedia: write('POST', 'listings/{productId}/media', 'ListingMediaRequest', 'SellerListingResponse', 'listing'),
  addCertificate: write('POST', 'listings/{productId}/certificates', 'CertificateEvidenceRequest', 'SellerListingResponse', 'listing'),
  compliance: read('listings/{productId}/compliance', 'ProductComplianceResponse'),
  saveCompliance: write('PUT', 'listings/{productId}/compliance', 'ProductComplianceRequest', 'ProductComplianceResponse', 'compliance'),
  addComplianceEvidence: write('POST', 'listings/{productId}/compliance/evidence', 'ComplianceEvidenceRequest', 'ProductComplianceResponse', 'compliance'),
  submitListing: write('POST', 'listings/{productId}/submit', undefined, 'SellerListingResponse', 'listing'),
  publishListing: write('POST', 'listings/{productId}/publish', undefined, 'SellerListingResponse', 'listing'),
  unpublishListing: write('POST', 'listings/{productId}/unpublish', undefined, 'SellerListingResponse', 'listing'),
  ipComplaints: read('ip-complaints', 'IpComplaintResponse', true),
  ipComplaint: read('ip-complaints/{complaintId}', 'IpComplaintResponse'),
  objectIpComplaint: write('POST', 'ip-complaints/{complaintId}/objection', 'IpComplaintObjectionRequest', 'IpComplaintResponse', 'ipComplaint'),
  requestOtp: { ...write('POST', 'recovery/otp', 'SellerOtpIssueRequest', 'RecoveryMessageResponse'), public: true },
  verifyOtp: { ...write('POST', 'recovery/otp/verify', 'SellerOtpVerifyRequest', 'SellerOtpVerifyResponse'), public: true },
  resetPassword: { ...write('POST', 'recovery/reset', 'SellerPasswordResetRequest', 'RecoveryMessageResponse'), public: true },
}

export function operationPath(operation: WorkspaceOperation, params: Record<string, unknown>): `/api/v1/${string}` {
  const keys = [...operation.path.matchAll(/\{(\w+)\}/g)].map(match => match[1])
  for (const key of Object.keys(params)) if (!keys.includes(key)) throw new Error('Unexpected resource parameter')
  const path = operation.path.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = String(params[key] ?? '')
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) throw new Error('Choose a valid resource')
    return value
  })
  return `/api/v1/seller-center/${path}`
}
