import { useState, useRef } from 'react';
import { uploadAvatar, deleteAvatar, getImageUrl } from './uploadApi';
import { useAuth } from './AuthContext';

const STYLES = `
  .avatar-wrap { position:relative; width:80px; height:80px; cursor:pointer; }
  .avatar-img  { width:80px; height:80px; border-radius:50%; object-fit:cover; border:3px solid #FF6B35; }
  .avatar-placeholder { width:80px; height:80px; border-radius:50%; background:linear-gradient(135deg,#FF6B35,#FF3D00); display:flex; align-items:center; justify-content:center; font-size:32px; border:3px solid #FF6B35; }
  .avatar-overlay { position:absolute; inset:0; border-radius:50%; background:rgba(0,0,0,0.55); display:flex; align-items:center; justifyContent:center; opacity:0; transition:opacity 0.2s; flex-direction:column; gap:2px; }
  .avatar-wrap:hover .avatar-overlay { opacity:1; }
  .progress-ring { position:absolute; inset:-4px; }
  @keyframes spin { to { stroke-dashoffset: 0; } }
`;

export default function AvatarUpload({ size = 80 }) {
  const { user, updateUser } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [progress,  setProgress]  = useState(0);
  const [error,     setError]     = useState('');
  const inputRef = useRef(null);

  const avatarUrl = getImageUrl(user?.avatar);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Client-side validation
    if (file.size > 5 * 1024 * 1024) { setError('Image must be under 5 MB.'); return; }
    if (!file.type.startsWith('image/')) { setError('Please select an image file.'); return; }

    setError('');
    setUploading(true);
    setProgress(0);

    try {
      const res = await uploadAvatar(file, setProgress);
      updateUser({ avatar: res.avatarUrl, profileCompletion: res.profileCompletion });
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setProgress(0);
      e.target.value = '';
    }
  };

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!window.confirm('Remove your profile photo?')) return;
    try {
      await deleteAvatar();
      updateUser({ avatar: '' });
    } catch (err) {
      setError('Failed to remove photo.');
    }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:10 }}>
      <style>{STYLES}</style>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display:'none' }}
        onChange={handleFileChange}
      />

      {/* Avatar circle */}
      <div className="avatar-wrap" style={{ width:size, height:size }} onClick={() => !uploading && inputRef.current?.click()}>

        {avatarUrl ? (
          <img src={avatarUrl} alt="Profile" className="avatar-img" style={{ width:size, height:size }} />
        ) : (
          <div className="avatar-placeholder" style={{ width:size, height:size, fontSize:size*0.4 }}>👤</div>
        )}

        {/* Hover overlay */}
        {!uploading && (
          <div className="avatar-overlay" style={{ borderRadius:'50%' }}>
            <span style={{ fontSize:20 }}>📷</span>
            <span style={{ fontSize:9, color:'white', fontFamily:"'Sora',sans-serif" }}>Change</span>
          </div>
        )}

        {/* Upload progress ring */}
        {uploading && (
          <div style={{ position:'absolute', inset:0, borderRadius:'50%', background:'rgba(0,0,0,0.6)', display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:4 }}>
            <span style={{ fontSize:13, fontWeight:700, color:'white', fontFamily:"'Sora',sans-serif" }}>{progress}%</span>
            <span style={{ fontSize:9, color:'#FF6B35', fontFamily:"'Sora',sans-serif" }}>Uploading...</span>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div style={{ display:'flex', gap:8 }}>
        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          style={{ background:'linear-gradient(135deg,#FF6B35,#FF3D00)', color:'white', border:'none', padding:'7px 14px', borderRadius:10, cursor:'pointer', fontFamily:"'Sora',sans-serif", fontSize:12, fontWeight:600, opacity: uploading ? 0.5 : 1 }}>
          {uploading ? `Uploading ${progress}%` : '📷 Change Photo'}
        </button>

        {user?.avatar && !uploading && (
          <button
            onClick={handleDelete}
            style={{ background:'rgba(255,68,68,0.12)', border:'1px solid #ff4444', color:'#ff6b6b', padding:'7px 12px', borderRadius:10, cursor:'pointer', fontFamily:"'Sora',sans-serif", fontSize:12 }}>
            🗑️
          </button>
        )}
      </div>

      {error && (
        <p style={{ fontSize:11, color:'#ff6b6b', textAlign:'center', maxWidth:200 }}>⚠️ {error}</p>
      )}
    </div>
  );
}
