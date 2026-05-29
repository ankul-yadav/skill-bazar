const STYLES = `
  .sort-select { background:#13131A; border:1px solid #2a2a3a; color:#aaa; font-family:'Sora',sans-serif; font-size:12px; padding:8px 12px; border-radius:10px; outline:none; cursor:pointer; transition:border 0.2s; appearance:none; padding-right:28px; background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath fill='%23666' d='M5 6L0 0h10z'/%3E%3C/svg%3E"); background-repeat:no-repeat; background-position:right 10px center; }
  .sort-select:focus,.sort-select:hover { border-color:#FF6B35; color:#FF6B35; }
`;

const SORT_OPTIONS = [
  { value: 'newest',     label: '🕐 Newest First' },
  { value: 'trending',   label: '🔥 Trending' },
  { value: 'rating',     label: '⭐ Top Rated' },
  { value: 'price_asc',  label: '💰 Price: Low to High' },
  { value: 'price_desc', label: '💰 Price: High to Low' },
  { value: 'orders',     label: '📦 Most Ordered' },
];

export default function SortDropdown({ value, onChange }) {
  return (
    <>
      <style>{STYLES}</style>
      <select className="sort-select" value={value} onChange={e => onChange(e.target.value)}>
        {SORT_OPTIONS.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </>
  );
}
