export interface CancellationStatus {
  requestedOn: string;    
  requestedShort: string; 
  response: string;
}

const STATUS: Record<string, CancellationStatus> = {
  sdr128459: {
    requestedOn: "14 September 2026, 14:32 (GMT+3)",
    requestedShort: "14 Sep 2026, 14:32",
    response: "Within 1–2 hours",
  },
};

export function getCancellationStatus(orderId: string): CancellationStatus {
  return STATUS[orderId.toLowerCase()] ?? STATUS.sdr128459;
}
