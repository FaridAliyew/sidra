import { GlobeIcon } from "./icons";

export function Flag({ code, className = "h-4 w-6" }: { code: string; className?: string }) {
  const common = { viewBox: "0 0 24 16", className: `${className} rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,.08)]`, "aria-hidden": true } as const;
  switch (code) {
    case "TR":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#E30A17" />
          <circle cx="9" cy="8" r="4" fill="#fff" />
          <circle cx="10.2" cy="8" r="3.2" fill="#E30A17" />
          <polygon fill="#fff" points="13.5,6.1 13.94,7.39 15.31,7.41 14.21,8.23 14.62,9.54 13.5,8.75 12.38,9.54 12.79,8.23 11.69,7.41 13.06,7.39" />
        </svg>
      );
    case "AZ":
      return (
        <svg {...common}>
          <rect width="24" height="5.34" fill="#00B5E2" />
          <rect y="5.33" width="24" height="5.34" fill="#EF3340" />
          <rect y="10.66" width="24" height="5.34" fill="#509E2F" />
          <circle cx="11.5" cy="8" r="2.3" fill="#fff" />
          <circle cx="12.3" cy="8" r="1.85" fill="#EF3340" />
        </svg>
      );
    case "DE":
      return (
        <svg {...common}>
          <rect width="24" height="5.34" fill="#000" />
          <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
          <rect y="10.66" width="24" height="5.34" fill="#FFCE00" />
        </svg>
      );
    default:
      return <GlobeIcon width={18} height={18} className="text-muted" />;
  }
}
