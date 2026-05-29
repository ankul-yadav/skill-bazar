import { useState } from 'react';
import { getImageUrl } from './uploadApi';

/**
 * Lightbox image preview — click any image to expand it.
 */
export default function ImagePreview({ urls = [], size = 80 }) {
  const [open, setOpen] = useState(false);
  const [idx,  setIdx]  = useState(0);

  if (!urls || urls.length === 0) return null;

  const current = getImageUrl(urls[idx]);

  return (
    <>
      {/* Thumbnail grid */}
      <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
        {urls.map((url, i) => (
          <div
            key={i}
            onClick={() => { setIdx(i); setOpen(true); }}
            style={{ width:size, height:size, borderRadius:10, overflow:'hidden', cursor:'pointer', border:'1px solid #2a2a3a', position:'relative' }}>
            <img
              src={getImageUrl(url)}
              alt={`Portfolio ${i+1}`}
              style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }}
            />
            {i === 0 && urls.length > 1 && (
              <div style={{ position:'absolute', bottom:3, right:3, background:'rgba(0,0,0,0.7)', color:'white', fontSize:9, padding:'2px 5px', borderRadius:6, fontFamily:"'Sora',sans-serif" }}>
                1/{urls.length}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.92)', zIndex:500, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:16, padding:16 }}>

          {/* Main image */}
          <img
            src={current}
            alt="Preview"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth:'100%', maxHeight:'70vh', borderRadius:14, objectFit:'contain' }}
          />

          {/* Navigation */}
          <div style={{ display:'flex', alignItems:'center', gap:20 }}>
            <button
              onClick={e => { e.stopPropagation(); setIdx(i => (i - 1 + urls.length) % urls.length); }}
              disabled={urls.length <= 1}
              style={{ background:'rgba(255,255,255,0.1)', border:'none', color:'white', width:40, height:40, borderRadius:'50%', cursor:'pointer', fontSize:18, display:'flex', alignItems:'center', justifyContent:'center' }}>
              ‹
            </button>

            <span style={{ color:'#888', fontSize:13, fontFamily:"'Sora',sans-serif" }}>
              {idx + 1} / {urls.length}
            </span>

            <button
              onClick={e => { e.stopPropagation(); setIdx(i => (i + 1) % urls.length); }}
              disabled={urls.length <= 1}
              style={{ background:'rgba(255,255,255,0.1)', border:'none', color:'white', width:40, height:40, borderRadius:'50%', cursor:'pointer', fontSize:18, display:'flex', alignItems:'center', justifyContent:'center' }}>
              ›
            </button>
          </div>

          {/* Thumbnails */}
          <div style={{ display:'flex', gap:8 }}>
            {urls.map((url, i) => (
              <div
                key={i}
                onClick={e => { e.stopPropagation(); setIdx(i); }}
                style={{ width:48, height:48, borderRadius:8, overflow:'hidden', cursor:'pointer', border:`2px solid ${idx === i ? '#FF6B35' : 'transparent'}`, opacity: idx === i ? 1 : 0.5, transition:'all 0.2s' }}>
                <img src={getImageUrl(url)} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
              </div>
            ))}
          </div>

          <p style={{ color:'#555', fontSize:12, fontFamily:"'Sora',sans-serif" }}>Tap anywhere to close</p>
        </div>
      )}
    </>
  );
}
