interface Props { page: number; pageCount: number; onPage: (p: number) => void }

export function Pagination({ page, pageCount, onPage }: Props) {
  if (pageCount <= 1) return null;
  const cell = "grid size-8 place-items-center rounded-full text-sm disabled:opacity-40";
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-2 pt-2">
      <button className={cell} disabled={page === 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
        {/* ChevronLeft SVG */}
        <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
      </button>

      {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
        <button key={p} onClick={() => onPage(p)} aria-current={p === page ? "page" : undefined}
          className={`${cell} ${p === page ? "bg-ink text-white" : "hover:bg-sand"}`}>
          {p}
        </button>
      ))}

      <button className={cell} disabled={page === pageCount} onClick={() => onPage(page + 1)} aria-label="Next page">
        {/* ChevronRight SVG */}
        <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </button>
    </nav>
  );
}