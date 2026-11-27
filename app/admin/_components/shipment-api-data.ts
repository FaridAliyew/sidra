import type { DetailOrderInput } from './order-detail-model';
import { parseShipment, shipmentCarriers } from './prepare-shipment-model';

export type ShipmentWorkflow = {
  sellerOrderId: number; sellerId: number; weightGrams?: number; lengthMm?: number;
  widthMm?: number; heightMm?: number; sealNumber?: string; declaredValue?: number;
  declaredCurrency?: string; carrierName?: string; trackingNumber?: string; missingRequiredGates?: string[];
};

/** API measurements are converted explicitly; an authored local shipment draft always wins. */
export function shipmentDraftFromApi(raw: string, order: DetailOrderInput, workflow: ShipmentWorkflow | null) {
  const draft = parseShipment(raw, order);
  if (raw || !workflow || String(workflow.sellerOrderId) !== order.id) return draft;
  for (const [field, value, divisor] of [
    ['weight', workflow.weightGrams, 1000], ['length', workflow.lengthMm, 10],
    ['width', workflow.widthMm, 10], ['height', workflow.heightMm, 10],
  ] as const) if (typeof value === 'number' && Number.isFinite(value) && value > 0) draft[field] = String(value / divisor);
  if (typeof workflow.declaredCurrency === 'string' && workflow.declaredCurrency.trim()) {
    draft.declaredCurrency = workflow.declaredCurrency;
    if (typeof workflow.declaredValue === 'number' && Number.isFinite(workflow.declaredValue)) draft.declared = String(workflow.declaredValue);
  }
  if (typeof workflow.sealNumber === 'string') draft.seal = workflow.sealNumber;
  if (typeof workflow.trackingNumber === 'string') draft.tracking = workflow.trackingNumber;
  const carrier = shipmentCarriers.find(item => item.name === workflow.carrierName);
  if (carrier) draft.carrier = carrier.id;
  return draft;
}
