import { useState, useRef } from 'react';
import { createGigWithImages, addGigPortfolioImages, removeGigPortfolioImage, getImageUrl } from './uploadApi';

const STYLES = `
  .portfolio-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; }
  .portfolio-item { position:relative; aspect-ratio:1; border-radius:10px; overflow:hidden; background:#1a1a24; border:1px solid #2a2a3a; }
  .portfolio-img  { width:100%; height:100%; object-fit:cover; display:block; }
  .portfolio-del  { position:absolute; top:4px; right:4px; background:rgba(0,0,0,0.75); border:none; color:white; width:22px; height:22px; border-radius:50%; display:flex; align-items:center; justifyContent:center; cursor:pointer; font-size:11px; opacity:0; transition:opacity 0.2s; }
  .portfolio-item:hover .portfolio-del { opacity:1; }
  .drop-zone { border:2px dashed #2a2a3a; border-radius:12px; padding:24px; text-align:center; cursor:pointer; transition:all 0.2s; }
  .drop-zone:hover,.drop-zone.drag-over { border-color:#FF6B35; background:rgba(255,107,53,0.05); }
  .preview-item { position:relative; aspect-ratio:1; border-radius:10px; overflow:hidden; }
  .preview-img  { width:100%; height:100%; object-fit:cover; }
  .preview-del  { position:absolute; top:4px; right:4px; background:rgba(255,68,68,0.8); border:none; color:white; width:20px; height:20px; border-radius:50%; cursor:pointer; font-size:10px; display:flex; align-items:center; justify-content:center; }
`;

/**
 * PortfolioUpload
 *
 * Two modes:
 *  1. standalone=true  → for the "Create Gig" form (previews only, returns files to parent)
 *  2. gigId provided   → for an existing gig (uploads immediately, shows live portfolio)
 */
export default function PortfolioUpload({
  gigId        = null,
  existingUrls = [],
  standalone   = false,
  onFilesChange,            // (files) => void — used in standalone mode
  maxFiles     = 6,
}) {
  const [portfolio,  setPortfolio]  = useState(existingUrls); // saved URLs (existing gig)
  const [previews,   setPreviews]   = useState([]);            // { file, previewUrl }
  const [uploading,  setUploading]  = useState(false);
  const [progress,   setProgress]   = useState(0);
  const [dragOver,   setDragOver]   = useState(false);
  const [error,      setError]      = useState('');
  const inputRef = useRef(null);

  const totalCount = portfolio.length + previews.length;
  const remaining  = maxFiles - totalCount;

  // Validate and stage files
  const stageFiles = (files) => {
    setError('');
    const valid = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) { setError('Only image files allowed.'); continue; }
      if (file.size > 8 * 1024 * 1024)    { setError('Each image must be under 8 MB.'); continue; }
      if (valid.length + totalCount >= maxFiles) { setError(`Maximum ${maxFiles} images allowed.`); break; }
      valid.push({ file, previewUrl: URL.createObjectURL(file) });
    }
    if (valid.length === 0) return;
    const updated = [...previews, ...valid];
    setPreviews(updated);
    if (standalone && onFilesChange) onFilesChange(updated.map(p => p.file));
  };

  const handleFileInput = (e) => { stageFiles(Array.from(e.target.files || [])); e.target.value = ''; };
  const handleDrop = (e) => { e.preventDefault(); setDragOver(false); stageFiles(Array.from(e.dataTransfer.files || [])); };

  // Remove staged preview
  const removePreview = (idx) => {
    const updated = previews.filter((_, i) => i !== idx);
    previews[idx].previewUrl && URL.revokeObjectURL(previews[idx].previewUrl);
    setPreviews(updated);
    if (standalone && onFilesChange) onFilesChange(updated.map(p => p.file));
  };

  // Remove saved portfolio image (existing gig)
  const removePortfolioImage = async (url) => {
    if (!gigId) return;
    try {
      await removeGigPortfolioImage(gigId, url);
      setPortfolio(prev => prev.filter(u => u !== url));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove image.');
    }
  };

  // Upload staged previews to existing gig
  const uploadToGig = async () => {
    if (!gigId || previews.length === 0) return;
    setUploading(true); setProgress(0);
    try {
      const res = await addGigPortfolioImages(gigId, previews.map(p => p.file), setProgress);
      setPortfolio(res.portfolio || []);
      previews.forEach(p => URL.revokeObjectURL(p.previewUrl));
      setPreviews([]);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed.');
    } finally { setUploading(false); setProgress(0); }
  };

  return (
    <div style={{ fontFamily:"'Sora',sans-serif" }}>
      <style>{STYLES}</style>

      {/* Saved portfolio images */}
      {portfolio.length > 0 && (
        <div style={{ marginBottom:12 }}>
          <p style={{ fontSize:12, color:'#777', marginBottom:8 }}>
            Uploaded ({portfolio.length}/{maxFiles})
          </p>
          <div className="portfolio-grid">
            {portfolio.map((url, i) => (
              <div key={i} className="portfolio-item">
                <img src={getImageUrl(url)} alt={`Portfolio ${i+1}`} className="portfolio-img"/>
                {gigId && (
                  <button className="portfolio-del" onClick={() => removePortfolioImage(url)}>✕</button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Staged previews (not yet uploaded) */}
      {previews.length > 0 && (
        <div style={{ marginBottom:12 }}>
          <p style={{ fontSize:12, color:'#FF6B35', marginBottom:8 }}>
            Ready to upload ({previews.length})
          </p>
          <div className="portfolio-grid">
            {previews.map((p, i) => (
              <div key={i} className="preview-item">
                <img src={p.previewUrl} alt={`Preview ${i+1}`} className="preview-img"/>
                <button className="preview-del" onClick={() => removePreview(i)}>✕</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Drop zone */}
      {remaining > 0 && (
        <>
          <input ref={inputRef} type="file" accept="image/*" multiple style={{ display:'none' }} onChange={handleFileInput}/>
          <div
            className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}>
            <div style={{ fontSize:32, marginBottom:8 }}>📁</div>
            <p style={{ fontSize:13, fontWeight:600, color:'#aaa', marginBottom:4 }}>
              Click or drag images here
            </p>
            <p style={{ fontSize:11, color:'#555' }}>
              Up to {remaining} more image{remaining !== 1 ? 's' : ''} · JPG, PNG, WebP · Max 8 MB each
            </p>
          </div>
        </>
      )}

      {/* Upload progress bar */}
      {uploading && (
        <div style={{ marginTop:12 }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
            <span style={{ fontSize:12, color:'#aaa' }}>Uploading...</span>
            <span style={{ fontSize:12, color:'#FF6B35', fontWeight:700 }}>{progress}%</span>
          </div>
          <div style={{ background:'#1e1e2e', borderRadius:999, height:6, overflow:'hidden' }}>
            <div style={{ background:'linear-gradient(90deg,#FF6B35,#FF3D00)', height:'100%', width:`${progress}%`, borderRadius:999, transition:'width 0.3s' }}/>
          </div>
        </div>
      )}

      {/* Upload button (existing gig mode) */}
      {gigId && previews.length > 0 && !uploading && (
        <button
          onClick={uploadToGig}
          style={{ marginTop:12, width:'100%', background:'linear-gradient(135deg,#FF6B35,#FF3D00)', color:'white', border:'none', padding:'11px', borderRadius:10, cursor:'pointer', fontFamily:"'Sora',sans-serif", fontSize:13, fontWeight:600 }}>
          Upload {previews.length} Image{previews.length !== 1 ? 's' : ''} 📤
        </button>
      )}

      {error && (
        <p style={{ fontSize:11, color:'#ff6b6b', marginTop:8 }}>⚠️ {error}</p>
      )}
    </div>
  );
}
