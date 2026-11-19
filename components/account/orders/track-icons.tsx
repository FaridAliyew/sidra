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

export const ArrowLeftIcon = (p: P) => <Icon {...p}><path d="M19 12H5" /><path d="m11 6-6 6 6 6" /></Icon>;
export const ChevronDownIcon = (p: P) => <Icon {...p}><path d="m6 9 6 6 6-6" /></Icon>;
export const ExternalLinkIcon = (p: P) => (
  <Icon {...p}><path d="M14 4h6v6" /><path d="M20 4 10 14" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></Icon>
);
export const ShieldIcon = (p: P) => <Icon {...p}><path d="M12 3 5 6v6c0 4.2 2.9 7.4 7 9 4.1-1.6 7-4.8 7-9V6z" /><path d="m9 12 2 2 4-4" /></Icon>;
export const RefreshIcon = (p: P) => (
  <Icon {...p}><path d="M20 11a8 8 0 0 0-14-4.5L4 9" /><path d="M4 4v5h5" /><path d="M4 13a8 8 0 0 0 14 4.5l2-2.5" /><path d="M20 20v-5h-5" /></Icon>
);
export const GemIcon = (p: P) => <Icon {...p}><path d="M6 4h12l3 5-9 11L3 9z" /><path d="M3 9h18" /><path d="m9 4-2 5 5 11 5-11-2-5" /></Icon>;

export const FedExLogo = (p: P) => (
  <svg width={66} height={24} viewBox="0 0 66 24" role="img" aria-label="FedEx" {...p}>
    <text x="0" y="19" fontFamily="Arial, Helvetica, sans-serif" fontWeight="800" fontSize="22" fill="#4D148C">Fed</text>
    <text x="37" y="19" fontFamily="Arial, Helvetica, sans-serif" fontWeight="800" fontSize="22" fill="#FF6600">Ex</text>
  </svg>
);
