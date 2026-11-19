import type { OrderStatus } from "./types";

const STYLES: Record<OrderStatus, { label: string; svg: React.ReactNode; cls: string }> = {
  shipped: { 
    label: "Shipped", 
    svg: (
      <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-9m18-11.25h-3.375c-.621 0-1.129.504-1.125 1.125v9.75m0-10.875l-3-3H6.75l-3 3M12 9.75h3.75m-3.75 3h3.75" />
      </svg>
    ), 
    cls: "bg-[#D6EEE1] text-[#1F5E45]" 
  },
  delivered: { 
    label: "Delivered", 
    svg: (
      <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ), 
    cls: "bg-[#E8E8E6] text-[#3A3A3A] max-lg:bg-[#D6EEE1] max-lg:text-[#1F5E45]" 
  },
  processing: { 
    label: "Processing", 
    svg: (
      <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ), 
    cls: "bg-[#F6DDC4] text-[#7A4E20]" 
  },
  returned: { 
    label: "Returned", 
    svg: (
      <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
      </svg>
    ), 
    cls: "bg-[#F9D3DB] text-[#9C2C48]" 
  },
  cancelled: { 
    label: "Cancelled", 
    svg: (
      <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ), 
    cls: "bg-[#EDEDED] text-[#555]" 
  },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { label, svg, cls } = STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${cls}`}>
      {svg}
      {label}
    </span>
  );
}