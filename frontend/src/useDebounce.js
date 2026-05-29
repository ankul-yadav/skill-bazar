import { useState, useEffect } from 'react';

/**
 * useDebounce — delays updating a value until the user stops typing.
 *
 * @param {any}    value  - The value to debounce (usually search input)
 * @param {number} delay  - Milliseconds to wait (default 450ms)
 * @returns debounced value
 *
 * Usage:
 *   const [search, setSearch] = useState('');
 *   const debouncedSearch     = useDebounce(search, 450);
 *
 *   useEffect(() => {
 *     fetchGigs({ search: debouncedSearch });
 *   }, [debouncedSearch]);
 */
export function useDebounce(value, delay = 450) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
