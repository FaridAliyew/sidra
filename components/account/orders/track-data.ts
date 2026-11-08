import { getOrderDetails, type OrderDetails } from "./details-data";

export interface TrackStep { label: string; date?: string; time?: string }
export interface TrackEvent {
  date?: string;
  time?: string;
  location?: string;
  title: string;
  description: string;
  done: boolean;
}
export interface Carrier { name: string; trackingNumber: string; url: string }

export interface TrackingView {
  order: OrderDetails;
  steps: TrackStep[];
  currentStep: number;
  events: TrackEvent[]; 
  carrier: Carrier;
}

const TRACKING: Record<string, Omit<TrackingView, "order">> = {
  "SID-284731": {
    currentStep: 2,
    steps: [
      { label: "Order confirmed", date: "17 Sep 2026", time: "10:24" },
      { label: "Preparing", date: "18 Sep 2026", time: "14:32" },
      { label: "Shipped", date: "19 Sep 2026", time: "09:15" },
      { label: "Out for delivery" },
      { label: "Delivered" },
    ],
    events: [
      { date: "19 Sep 2026", time: "09:15", location: "İstanbul, Türkiye", title: "Shipped", description: "Your package has left our facility and is on its way.", done: true },
      { date: "18 Sep 2026", time: "14:32", location: "İstanbul, Türkiye", title: "Preparing", description: "Your order is being prepared for shipment.", done: true },
      { date: "17 Sep 2026", time: "10:24", location: "İstanbul, Türkiye", title: "Order confirmed", description: "We've received your order and are processing it.", done: true },
      { title: "Out for delivery", description: "Your package is out for delivery.", done: false },
      { title: "Delivered", description: "Your order has been delivered.", done: false },
    ],
    carrier: { name: "FedEx", trackingNumber: "TRK789456123", url: "https://www.fedex.com/fedextrack/?trknbr=TRK789456123" },
  },
};

export function getTrackingView(id: string): TrackingView | undefined {
  const order = getOrderDetails(id);
  if (!order) return undefined;
  const tracking = TRACKING[order.id];
  return tracking ? { order, ...tracking } : undefined;
}