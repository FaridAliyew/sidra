export type OrderStatus = "processing" | "shipped" | "delivered" | "returned" | "cancelled";

export type OrderTab = "all" | "in-progress" | "delivered" | "returns" | "cancelled";

export type OrderActionId =
  | "track" | "details" | "return-start" | "invoice"
  | "buy-again" | "review" | "return-item" | "cancel";

export interface OrderItem {
  id: string;
  brand: string;
  name: string;
  variant: string; // e.g. "18K Gold • Size 7"
  quantity: number;
  image: string;
}

export interface Order {
  id: string; // "SID-284731"
  placedOn: string; // ISO date
  status: OrderStatus;
  /** Label + value shown in the middle column, e.g. "Expected delivery" / "25 – 28 Sep 2026" */
  dateLabel: string;
  dateValue: string;
  total: number;
  currency: string;
  items: OrderItem[];
}

export interface OrderAction {
  id: OrderActionId;
  label: string;
  primary?: boolean;
}
