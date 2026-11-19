import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

function Icon({ children, ...p }: P) {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      {children}
    </svg>
  );
}

export const TruckIcon = (p: P) => (
  <Icon {...p}><path d="M3 6h11v10H3z" /><path d="M14 9h4l3 3v4h-7" /><circle cx="7.5" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" /></Icon>
);
export const DownloadIcon = (p: P) => (
  <Icon {...p}><path d="M12 4v11" /><path d="m7 11 5 5 5-5" /><path d="M5 20h14" /></Icon>
);
export const ArrowRightIcon = (p: P) => (
  <Icon {...p}><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></Icon>
);
export const ChevronRightIcon = (p: P) => (
  <Icon {...p}><path d="m9 6 6 6-6 6" /></Icon>
);
export const CheckIcon = (p: P) => (
  <Icon {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Icon>
);
export const BoxIcon = (p: P) => (
  <Icon {...p}><path d="M12 3 4 7v10l8 4 8-4V7z" /><path d="m4 7 8 4 8-4" /><path d="M12 11v10" /></Icon>
);
export const PinIcon = (p: P) => (
  <Icon {...p}><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></Icon>
);
export const CardIcon = (p: P) => (
  <Icon {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18" /></Icon>
);
export const BagIcon = (p: P) => (
  <Icon {...p}><path d="M6 8h12l1 12H5z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></Icon>
);
export const ReturnIcon = (p: P) => (
  <Icon {...p}><path d="M4 12a8 8 0 1 0 3-6.2" /><path d="M4 4v5h5" /></Icon>
);
export const ChatIcon = (p: P) => (
  <Icon {...p}><path d="M4 5h16v11H9l-5 4z" /><path d="M8.5 10.5h7" /></Icon>
);
export const MastercardIcon = (p: P) => (
  <svg width={28} height={18} viewBox="0 0 28 18" aria-hidden="true" {...p}>
    <circle cx="9" cy="9" r="7" fill="#EB001B" />
    <circle cx="19" cy="9" r="7" fill="#F79E1B" fillOpacity=".9" />
  </svg>
);
