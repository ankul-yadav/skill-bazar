const STYLES = `
  .pag-wrap { display:flex; align-items:center; justify-content:center; gap:6px; padding:20px 0 8px; flex-wrap:wrap; }
  .pag-btn { background:#13131A; border:1px solid #2a2a3a; color:#aaa; width:36px; height:36px; border-radius:10px; cursor:pointer; font-family:'Sora',sans-serif; font-size:13px; font-weight:600; transition:all 0.2s; display:flex; align-items:center; justify-content:center; }
  .pag-btn:hover:not(:disabled) { border-color:#FF6B35; color:#FF6B35; background:rgba(255,107,53,0.08); }
  .pag-btn:disabled { opacity:0.35; cursor:not-allowed; }
  .pag-btn.active { background:linear-gradient(135deg,#FF6B35,#FF3D00); border-color:#FF6B35; color:white; }
  .pag-dots { color:#444; font-size:13px; padding:0 4px; user-select:none; }
  .pag-info { font-family:'Sora',sans-serif; font-size:11px; color:#555; text-align:center; margin-top:6px; }
`;

/**
 * Pagination component
 *
 * @param {Object}   pagination  - { total, totalPages, currentPage, hasNext, hasPrev, limit }
 * @param {Function} onPageChange - (page: number) => void
 */
export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;

  const { currentPage, totalPages, total, limit, hasNext, hasPrev } = pagination;

  // Build page number list with ellipsis
  const getPages = () => {
    const pages = [];
    const delta = 1; // pages around current

    const range = (start, end) => {
      for (let i = start; i <= end; i++) pages.push(i);
    };

    if (totalPages <= 7) {
      range(1, totalPages);
    } else {
      pages.push(1);
      if (currentPage > 3 + delta) pages.push('...');
      range(
        Math.max(2, currentPage - delta),
        Math.min(totalPages - 1, currentPage + delta)
      );
      if (currentPage < totalPages - 2 - delta) pages.push('...');
      pages.push(totalPages);
    }

    return pages;
  };

  const startItem = (currentPage - 1) * limit + 1;
  const endItem   = Math.min(currentPage * limit, total);

  return (
    <div>
      <style>{STYLES}</style>

      <div className="pag-wrap">
        {/* Previous */}
        <button
          className="pag-btn"
          disabled={!hasPrev}
          onClick={() => onPageChange(currentPage - 1)}
          title="Previous page">
          ‹
        </button>

        {/* Page numbers */}
        {getPages().map((p, i) =>
          p === '...' ? (
            <span key={`dot-${i}`} className="pag-dots">···</span>
          ) : (
            <button
              key={p}
              className={`pag-btn ${p === currentPage ? 'active' : ''}`}
              onClick={() => p !== currentPage && onPageChange(p)}>
              {p}
            </button>
          )
        )}

        {/* Next */}
        <button
          className="pag-btn"
          disabled={!hasNext}
          onClick={() => onPageChange(currentPage + 1)}
          title="Next page">
          ›
        </button>
      </div>

      <p className="pag-info">
        Showing {startItem}–{endItem} of {total} gigs
      </p>
    </div>
  );
}
