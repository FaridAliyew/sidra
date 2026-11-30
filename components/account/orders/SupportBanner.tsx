export function SupportBanner() {
  return (
    <section 
      aria-labelledby="support-title"
      className="flex flex-col gap-4 rounded-xl border border-line bg-sand/60 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-4">
        {/* Headphones SVG İkonu */}
        <svg className="size-9 shrink-0 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.25} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 12.364a7.5 7.5 0 00-14.228 0m14.228 0a9.005 9.005 0 01-14.228 0m14.228 0V15a2.25 2.25 0 01-2.25 2.25H16.5a2.25 2.25 0 01-2.25-2.25v-3.75m0 0a3.75 3.75 0 10-7.5 0v3.75m7.5 0h-7.5m10.5 4.5V18a3 3 0 00-3-3h-4.5a3 3 0 00-3 3v1.5m12 0a2.25 2.25 0 01-2.25 2.25h-10.5A2.25 2.25 0 012.25 19.5" />
        </svg>
        <div>
          <h2 id="support-title" className="text-sm font-semibold text-ink">Need help with an order?</h2>
          <p className="text-xs text-muted">
            Our support team is here to help you with tracking, returns, refunds or any other questions.
          </p>
        </div>
      </div>
      <a 
        href="/support"
        className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-ink/80 bg-white px-5 text-sm font-medium hover:bg-sand sm:min-w-44"
      >
        Contact Support 
        {/* ArrowRight SVG İkonu */}
        <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
        </svg>
      </a>
    </section>
  );
}