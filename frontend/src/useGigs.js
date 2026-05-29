import { useState, useEffect, useCallback } from 'react';
import { useDebounce }    from './useDebounce';
import { usePagination }  from './usePagination';
import { apiGetGigs }     from './api';

/**
 * useGigs — single hook that handles:
 *   - Search with debounce (450ms)
 *   - Category / price / rating filters
 *   - Sort order
 *   - Pagination
 *   - Loading and error states
 *
 * Usage:
 *   const {
 *     gigs, loading, error,
 *     search, setSearch,
 *     activeCategory, setActiveCategory,
 *     priceRange, setPriceRange,
 *     filterRating, setFilterRating,
 *     sort, setSort,
 *     page, pagination, goToPage, nextPage, prevPage,
 *     refetch,
 *   } = useGigs();
 */
export function useGigs(defaultLimit = 12) {
  // Filter state
  const [search,         setSearch]         = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [priceRange,     setPriceRange]     = useState([0, 20000]);
  const [filterRating,   setFilterRating]   = useState('all');
  const [sort,           setSort]           = useState('newest');

  // Data state
  const [gigs,    setGigs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  // Debounced search — only fires API after 450ms of no typing
  const debouncedSearch = useDebounce(search, 450);

  // Pagination
  const { page, limit, pagination, setPagination, goToPage, nextPage, prevPage, reset } =
    usePagination(1, defaultLimit);

  // Fetch gigs
  const fetchGigs = useCallback(async (resetPage = false) => {
    setLoading(true);
    setError(null);

    const currentPage = resetPage ? 1 : page;
    if (resetPage) reset();

    try {
      const params = {
        page:  currentPage,
        limit,
        sort,
      };

      if (activeCategory !== 'all') params.category = activeCategory;
      if (debouncedSearch.trim())   params.search   = debouncedSearch.trim();
      if (priceRange[1] < 20000)    params.maxPrice = priceRange[1];
      if (priceRange[0] > 0)        params.minPrice = priceRange[0];
      if (filterRating !== 'all')   params.rating   = filterRating;

      const res = await apiGetGigs(params);
      setGigs(res.data.gigs || []);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load gigs.');
      setGigs([]);
    } finally {
      setLoading(false);
    }
  }, [page, limit, sort, activeCategory, debouncedSearch, priceRange, filterRating, reset, setPagination]);

  // Re-fetch when filters change (reset to page 1)
  useEffect(() => {
    fetchGigs(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, activeCategory, priceRange, filterRating, sort]);

  // Re-fetch when page changes (keep filters)
  useEffect(() => {
    if (page > 1) fetchGigs(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return {
    gigs, loading, error,
    search, setSearch,
    activeCategory, setActiveCategory,
    priceRange, setPriceRange,
    filterRating, setFilterRating,
    sort, setSort,
    page, pagination, goToPage, nextPage, prevPage,
    refetch: () => fetchGigs(false),
  };
}
