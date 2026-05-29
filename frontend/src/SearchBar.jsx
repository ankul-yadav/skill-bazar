import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useDebounce } from './useDebounce';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const CATEGORY_ICONS = {
  design:'🎨', dev:'💻', writing:'✍️', marketing:'📣', video:'🎬', music:'🎵',
};

const STYLES = `
  .search-wrap { position:relative; flex:1; }
  .search-input { background:#13131A; border:1px solid #2a2a3a; color:#F0EDE8; font-family:'Sora',sans-serif; font-size:14px; padding:12px 14px 12px 42px; border-radius:14px; outline:none; width:100%; transition:all 0.2s; }
  .search-input:focus { border-color:#FF6B35; box-shadow:0 0 0 3px rgba(255,107,53,0.08); }
  .search-icon { position:absolute; left:14px; top:50%; transform:translateY(-50%); font-size:16px; color:#555; pointer-events:none; }
  .clear-btn { position:absolute; right:12px; top:50%; transform:translateY(-50%); background:none; border:none; color:#555; cursor:pointer; font-size:16px; padding:2px; line-height:1; }
  .clear-btn:hover { color:#FF6B35; }
  .spinner { position:absolute; right:12px; top:50%; transform:translateY(-50%); width:16px; height:16px; border:2px solid #2a2a3a; border-top-color:#FF6B35; border-radius:50%; animation:spin 0.7s linear infinite; }
  @keyframes spin { to { transform:translateY(-50%) rotate(360deg); } }
  .suggestions { position:absolute; top:calc(100% + 6px); left:0; right:0; background:#13131A; border:1px solid #2a2a3a; border-radius:14px; overflow:hidden; z-index:200; box-shadow:0 16px 48px rgba(0,0,0,0.5); }
  .sugg-item { display:flex; align-items:center; gap:10px; padding:10px 14px; cursor:pointer; transition:background 0.15s; font-family:'Sora',sans-serif; }
  .sugg-item:hover { background:#1a1a24; }
  .sugg-text { font-size:13px; color:#E8E4DF; }
  .sugg-category { font-size:10px; color:#555; margin-left:auto; }
  .sugg-section { font-size:10px; color:#444; padding:8px 14px 4px; text-transform:uppercase; letter-spacing:0.5px; }
  .highlight { color:#FF6B35; font-weight:700; }
`;

function highlightMatch(text, query) {
  if (!query) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="highlight">{text.slice(idx, idx + query.length)}</span>
      {text.slice(idx + query.length)}
    </>
  );
}

export default function SearchBar({ value, onChange, onSuggestionSelect, placeholder = 'Search skills, services...' }) {
  const [focused,     setFocused]     = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [skills,      setSkills]      = useState([]);
  const [loadingSugg, setLoadingSugg] = useState(false);
  const wrapRef = useRef(null);

  const debouncedValue = useDebounce(value, 300);

  // Fetch suggestions
  useEffect(() => {
    if (!debouncedValue || debouncedValue.trim().length < 2) {
      setSuggestions([]); setSkills([]); return;
    }
    setLoadingSugg(true);
    axios.get(`${BASE}/gigs/search-suggestions?q=${encodeURIComponent(debouncedValue.trim())}`)
      .then(r => {
        setSuggestions(r.data.suggestions || []);
        setSkills(r.data.skills || []);
      })
      .catch(() => { setSuggestions([]); setSkills([]); })
      .finally(() => setLoadingSugg(false));
  }, [debouncedValue]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (!wrapRef.current?.contains(e.target)) setFocused(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const showDropdown = focused && value.length >= 2 && (suggestions.length > 0 || skills.length > 0);

  const handleSelect = (text) => {
    onChange(text);
    setSuggestions([]); setSkills([]);
    setFocused(false);
    onSuggestionSelect?.(text);
  };

  return (
    <div className="search-wrap" ref={wrapRef}>
      <style>{STYLES}</style>

      <span className="search-icon">🔍</span>

      <input
        className="search-input"
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onKeyDown={e => { if (e.key === 'Escape') { setFocused(false); onChange(''); } }}
        autoComplete="off"
      />

      {/* Clear button or spinner */}
      {loadingSugg && value ? (
        <div className="spinner" />
      ) : value ? (
        <button className="clear-btn" onClick={() => { onChange(''); setSuggestions([]); setSkills([]); }}>✕</button>
      ) : null}

      {/* Suggestions dropdown */}
      {showDropdown && (
        <div className="suggestions">
          {skills.length > 0 && (
            <>
              <p className="sugg-section">Skills</p>
              {skills.map((s, i) => (
                <div key={`skill-${i}`} className="sugg-item" onClick={() => handleSelect(s.text)}>
                  <span style={{ fontSize:16 }}>🏷️</span>
                  <span className="sugg-text">{highlightMatch(s.text, value)}</span>
                </div>
              ))}
            </>
          )}

          {suggestions.length > 0 && (
            <>
              <p className="sugg-section">Services</p>
              {suggestions.map((s, i) => (
                <div key={`sugg-${i}`} className="sugg-item" onClick={() => handleSelect(s.text)}>
                  <span style={{ fontSize:16 }}>{CATEGORY_ICONS[s.category] || '⚡'}</span>
                  <span className="sugg-text">{highlightMatch(s.text, value)}</span>
                  <span className="sugg-category">{s.category}</span>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
