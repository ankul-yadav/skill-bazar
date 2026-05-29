import { useState } from 'react';
import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem('sb_token')}`,
});

function getStrength(pw) {
  if (!pw) return { score: 0, label: '', color: '#1e1e2e' };
  let score = 0;
  if (pw.length >= 6)  score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const map = [
    { label:'',           color:'#1e1e2e' },
    { label:'Too weak',   color:'#ff4444' },
    { label:'Weak',       color:'#ff6b35' },
    { label:'Fair',       color:'#ffc107' },
    { label:'Strong',     color:'#38ef7d' },
    { label:'Very strong',color:'#00C6FF' },
  ];
  return { score, ...map[Math.min(score, 5)] };
}

export default function ChangePassword({ onSuccess, onCancel }) {
  const [currentPw, setCurrentPw] = useState('');
  const [newPw,     setNewPw]     = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw,    setShowPw]    = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');

  const strength = getStrength(newPw);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!currentPw)          { setError('Enter your current password.'); return; }
    if (newPw.length < 6)    { setError('New password must be at least 6 characters.'); return; }
    if (newPw !== confirmPw) { setError('Passwords do not match.'); return; }
    if (strength.score < 2)  { setError('Please choose a stronger password.'); return; }

    setLoading(true);
    try {
      await axios.post(`${BASE}/auth/change-password`,
        { currentPassword: currentPw, newPassword: newPw },
        { headers: authHeader() }
      );
      onSuccess?.('Password changed successfully! ✅');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password.');
    } finally { setLoading(false); }
  };

  const inputStyle = {
    background:'#1a1a24', border:'1px solid #2a2a3a', color:'#F0EDE8',
    fontFamily:"'Sora',sans-serif", fontSize:13, padding:'11px 40px 11px 14px',
    borderRadius:10, outline:'none', width:'100%', transition:'border 0.2s',
  };

  return (
    <div style={{ fontFamily:"'Sora',sans-serif" }}>
      {error && (
        <div style={{ background:'rgba(255,68,68,0.1)', border:'1px solid rgba(255,68,68,0.3)', color:'#ff6b6b', padding:'10px 14px', borderRadius:10, fontSize:13, marginBottom:14 }}>
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          {/* Current password */}
          <div>
            <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>Current Password</label>
            <div style={{ position:'relative' }}>
              <input style={inputStyle} type={showPw?'text':'password'} placeholder="Your current password"
                value={currentPw} onChange={e => setCurrentPw(e.target.value)}/>
              <button type="button" onClick={() => setShowPw(!showPw)}
                style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'#555', cursor:'pointer', fontSize:15 }}>
                {showPw?'🙈':'👁️'}
              </button>
            </div>
          </div>

          {/* New password */}
          <div>
            <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>New Password</label>
            <div style={{ position:'relative' }}>
              <input style={inputStyle} type={showPw?'text':'password'} placeholder="Min 6 characters"
                value={newPw} onChange={e => setNewPw(e.target.value)}/>
            </div>
            {newPw && (
              <>
                <div style={{ background:'#1e1e2e', borderRadius:999, height:4, marginTop:6, overflow:'hidden' }}>
                  <div style={{ height:'100%', width:`${(strength.score/5)*100}%`, background:strength.color, borderRadius:999, transition:'width 0.3s' }}/>
                </div>
                <p style={{ fontSize:11, color:strength.color, marginTop:4 }}>{strength.label}</p>
              </>
            )}
          </div>

          {/* Confirm password */}
          <div>
            <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>Confirm New Password</label>
            <input
              style={{ ...inputStyle, borderColor: confirmPw && newPw !== confirmPw ? '#ff4444' : undefined }}
              type={showPw?'text':'password'} placeholder="Repeat new password"
              value={confirmPw} onChange={e => setConfirmPw(e.target.value)}/>
            {confirmPw && newPw !== confirmPw && (
              <p style={{ fontSize:11, color:'#ff6b6b', marginTop:4 }}>Passwords do not match</p>
            )}
          </div>

          <div style={{ display:'flex', gap:8 }}>
            {onCancel && (
              <button type="button" onClick={onCancel}
                style={{ flex:1, background:'none', border:'1px solid #2a2a3a', color:'#aaa', padding:'11px', borderRadius:10, cursor:'pointer', fontFamily:"'Sora',sans-serif", fontSize:13 }}>
                Cancel
              </button>
            )}
            <button type="submit" disabled={loading || newPw !== confirmPw || newPw.length < 6}
              style={{ flex:1, background:'linear-gradient(135deg,#FF6B35,#FF3D00)', color:'white', border:'none', padding:'11px', borderRadius:10, cursor:'pointer', fontFamily:"'Sora',sans-serif", fontSize:13, fontWeight:600, opacity: loading||newPw!==confirmPw||newPw.length<6 ? 0.5 : 1 }}>
              {loading ? 'Changing...' : 'Change Password'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
