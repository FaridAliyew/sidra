export function TrustBar() {
  return (
    <ul className="mt-8 grid grid-cols-2 gap-6 border-t border-line py-6 lg:grid-cols-4">
      {/* 1. Secure Payments */}
      <li className="flex items-center gap-3 max-lg:flex-col max-lg:text-center">
        <svg className="size-6 shrink-0 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.25} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
        </svg>
        <div>
          <p className="text-xs font-semibold text-ink">Secure Payments</p>
          <p className="text-xs text-muted max-lg:hidden">Your information is encrypted</p>
        </div>
      </li>

      {/* 2. Global Delivery */}
      <li className="flex items-center gap-3 max-lg:flex-col max-lg:text-center">
        <svg className="size-6 shrink-0 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.25} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-9m18-11.25h-3.375c-.621 0-1.129.504-1.125 1.125v9.75m0-10.875l-3-3H6.75l-3 3M12 9.75h3.75m-3.75 3h3.75" />
        </svg>
        <div>
          <p className="text-xs font-semibold text-ink">Global Delivery</p>
          <p className="text-xs text-muted max-lg:hidden">Shipping to 100+ countries</p>
        </div>
      </li>

      {/* 3. Easy Returns */}
      <li className="flex items-center gap-3 max-lg:flex-col max-lg:text-center">
        <svg className="size-6 shrink-0 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.25} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
        </svg>
        <div>
          <p className="text-xs font-semibold text-ink">Easy Returns</p>
          <p className="text-xs text-muted max-lg:hidden">Hassle-free within 30 days</p>
        </div>
      </li>

      {/* 4. Authenticity Guaranteed */}
      <li className="flex items-center gap-3 max-lg:flex-col max-lg:text-center">
        <svg className="size-6 shrink-0 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.25} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
        </svg>
        <div>
          <p className="text-xs font-semibold text-ink">Authenticity Guaranteed</p>
          <p className="text-xs text-muted max-lg:hidden">Every piece is verified</p>
        </div>
      </li>
    </ul>
  );
}