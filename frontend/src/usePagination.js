import { useState, useCallback } from 'react';

/**
 * usePagination — manages page state and provides navigation helpers.
 *
 * @param {number} initialPage  - Starting page (default 1)
 * @param {number} initialLimit - Items per page (default 12)
 *
 * Usage:
 *   const { page, limit, pagination, setPagination, goToPage, nextPage, prevPage, reset } = usePagination();
 *
 *   // After API response:
 *   setPagination(res.data.pagination);
 *
 *   // In JSX:
 *   <Pagination pagination={pagination} onPageChange={goToPage} />
 */
export function usePagination(initialPage = 1, initialLimit = 12) {
  const [page,       setPage]       = useState(initialPage);
  const [limit]                     = useState(initialLimit);
  const [pagination, setPaginationState] = useState(null);

  const setPagination = useCallback((p) => setPaginationState(p), []);

  const goToPage = useCallback((p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const nextPage = useCallback(() => {
    if (pagination?.hasNext) goToPage(page + 1);
  }, [pagination, page, goToPage]);

  const prevPage = useCallback(() => {
    if (pagination?.hasPrev) goToPage(page - 1);
  }, [pagination, page, goToPage]);

  const reset = useCallback(() => {
    setPage(1);
    setPaginationState(null);
  }, []);

  return { page, limit, pagination, setPagination, goToPage, nextPage, prevPage, reset };
}
