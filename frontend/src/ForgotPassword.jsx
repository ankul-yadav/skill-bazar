import { useState } from 'react';
import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
  * { box-sizing:border-box; margin:0; padding:0; }
  .fp-input { width:100%; background:#1a1a24; border:1px solid #2a2a3a; color:#F0EDE8; font-family:'Sora',sans-serif; font-size:14px; padding:13px 16px; border-radius:12px; outline:none; transition:border 0.2s; }
  .fp-input:focus { border-color:#FF6B35; box-shadow:0 0 0 3px rgba(255,107,53,0.08); }
  .fp-btn { width:100%; background:linear-gradient(135deg,#FF6B35,#FF3D00); color:white; border:none; padding:14px; border-radius:12px; cursor:pointer; font-family:'Sora',sans-serif; font-size:15px; font-weight:700; transition:all 0.2s; margin-top:8px; }
  .fp-btn:hover { opacity:0.9; transform:scale(1.01); }
  .fp-btn:disabled { opacity:0.5; cursor:not-allowed; transform:none; }
  .fp-btn-ghost { width:100%; background:none; border:1px solid #2a2a3a; color:#aaa; padding:12px; border-radius:12px; cursor:pointer; font-family:'Sora',sans-serif; font-size:14px; transition:all 0.2s; margin-top:8px; }
  .fp-btn-ghost:hover { border-color:#FF6B35; color:#FF6B35; }
  .error-box { background:rgba(255,68,68,0.1); border:1px solid rgba(255,68,68,0.3); color:#ff6b6b; padding:10px 14px; border-radius:10px; font-size:13px; text-align:center; margin-bottom:16px; }
  .success-box { background:rgba(56,239,125,0.1); border:1px solid rgba(56,239,125,0.3); color:#38ef7d; padding:10px 14px; border-radius:10px; font-size:13px; text-align:center; margin-bottom:16px; }
  .otp-grid { display:grid; grid-template-columns:repeat(6,1fr); gap:8px; margin:16px 0; }
  .otp-cell { background:#1a1a24; border:1px solid #2a2a3a; color:#F0EDE8; font-family:monospace; font-size:22px; font-weight:800; text-align:center; padding:14px 0; border-radius:12px; outline:none; transition:border 0.2s; }
  .otp-cell:focus { border-color:#FF6B35; box-shadow:0 0 0 3px rgba(255,107,53,0.1); }
  .otp-cell.filled { border-color:#FF6B35; color:#FF6B35; }
  .step-dot { width:28px; height:28px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:700; }
  .step-dot.done { background:linear-gradient(135deg,#FF6B35,#FF3D00); color:white; }
  .step-dot.active { background:rgba(255,107,53,0.15); color:#FF6B35; border:2px solid #FF6B35; }
  .step-dot.pending { background:#1a1a24; color:#444; border:1px solid #2a2a3a; }
  .step-line { flex:1; height:2px; }
  .password-wrap { position:relative; }
  .pw-toggle { position:absolute; right:14px; top:50%; transform:translateY(-50%); background:none; border:none; color:#555; cursor:pointer; font-size:16px; }
  .strength-bar { height:4px; border-radius:999px; margin-top:6px; transition:all 0.3s; }
`;

// OTP cell refs helper
function OTPInput({ value, onChange }) {
  const cells = value.split('');
  const refs  = Array.from({ length: 6 }, () => null);

  const handleChange = (e, idx) => {
    const val = e.target.value.replace(/\D/g, '').slice(-1);
    const next = [...cells];
    next[idx]  = val;
    onChange(next.join(''));
    if (val && idx < 5) refs[idx + 1]?.focus();
  };

  const handleKeyDown = (e, idx) => {
    if (e.key === 'Backspace' && !cells[idx] && idx > 0) refs[idx - 1]?.focus();
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    onChange(pasted.padEnd(6, '').slice(0, 6));
    e.preventDefault();
    refs[Math.min(pasted.length, 5)]?.focus();
  };

  return (
    <div className="otp-grid" onPaste={handlePaste}>
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={el => refs[i] = el}
          className={`otp-cell ${cells[i] ? 'filled' : ''}`}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={cells[i] || ''}
          onChange={e => handleChange(e, i)}
          onKeyDown={e => handleKeyDown(e, i)}
          onFocus={e => e.target.select()}
        />
      ))}
    </div>
  );
}

// Password strength checker
function getStrength(pw) {
  if (!pw) return { score: 0, label: '', color: '#1e1e2e' };
  let score = 0;
  if (pw.length >= 6)  score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const map = [
    { label: '',          color: '#1e1e2e' },
    { label: 'Too weak',  color: '#ff4444' },
    { label: 'Weak',      color: '#ff6b35' },
    { label: 'Fair',      color: '#ffc107' },
    { label: 'Strong',    color: '#38ef7d' },
    { label: 'Very strong', color: '#00C6FF' },
  ];
  return { score, ...map[Math.min(score, 5)] };
}

export default function ForgotPassword({ onBack }) {
  const [step,       setStep]       = useState(1); // 1=email 2=otp 3=newpw 4=done
  const [email,      setEmail]      = useState('');
  const [otp,        setOtp]        = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPw,      setNewPw]      = useState('');
  const [confirmPw,  setConfirmPw]  = useState('');
  const [showPw,     setShowPw]     = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [success,    setSuccess]    = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  const strength = getStrength(newPw);

  // Step 1 — Request OTP
  const handleRequestOTP = async (e) => {
    e.preventDefault();
    if (!email.trim()) { setError('Please enter your email address.'); return; }
    setError(''); setLoading(true);
    try {
      await axios.post(`${BASE}/auth/forgot-password`, { email: email.trim() });
      setSuccess('OTP sent! Check your email inbox (and spam folder).');
      setStep(2);
      // Start 60s resend cooldown
      setResendTimer(60);
      const interval = setInterval(() => {
        setResendTimer(t => { if (t <= 1) { clearInterval(interval); return 0; } return t - 1; });
      }, 1000);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong.');
    } finally { setLoading(false); }
  };

  // Step 2 — Verify OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (otp.length < 6) { setError('Please enter the full 6-digit OTP.'); return; }
    setError(''); setLoading(true);
    try {
      const res = await axios.post(`${BASE}/auth/verify-otp`, { email: email.trim(), otp });
      setResetToken(res.data.resetToken);
      setSuccess('OTP verified! Now set your new password.');
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid OTP. Please try again.');
      setOtp('');
    } finally { setLoading(false); }
  };

  // Step 3 — Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPw.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (newPw !== confirmPw) { setError('Passwords do not match.'); return; }
    if (strength.score < 2) { setError('Please choose a stronger password.'); return; }
    setError(''); setLoading(true);
    try {
      await axios.post(`${BASE}/auth/reset-password`, { resetToken, newPassword: newPw });
      setStep(4);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password. Please start over.');
    } finally { setLoading(false); }
  };

  // Resend OTP
  const handleResend = async () => {
    if (resendTimer > 0) return;
    setError(''); setSuccess('');
    try {
      await axios.post(`${BASE}/auth/forgot-password`, { email: email.trim() });
      setSuccess('New OTP sent!');
      setOtp('');
      setResendTimer(60);
      const interval = setInterval(() => {
        setResendTimer(t => { if (t <= 1) { clearInterval(interval); return 0; } return t - 1; });
      }, 1000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend OTP.');
    }
  };

  const STEPS = ['Email', 'OTP', 'New Password', 'Done'];

  return (
    <div style={{ fontFamily:"'Sora',sans-serif", background:'#0A0A0D', minHeight:'100vh', color:'#F0EDE8', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:24 }}>
      <style>{STYLES}</style>

      {/* Logo */}
      <div style={{ textAlign:'center', marginBottom:28 }}>
        <div style={{ width:56, height:56, background:'linear-gradient(135deg,#FF6B35,#FF3D00)', borderRadius:16, display:'flex', alignItems:'center', justifyContent:'center', fontSize:26, margin:'0 auto 10px' }}>⚡</div>
        <h1 style={{ fontSize:22, fontWeight:800 }}>Reset Password</h1>
        <p style={{ color:'#555', fontSize:12, marginTop:4 }}>SkillBazar Account Recovery</p>
      </div>

      {/* Step indicator */}
      <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:24, width:'100%', maxWidth:380 }}>
        {STEPS.map((label, i) => (
          <div key={i} style={{ display:'flex', alignItems:'center', flex: i < STEPS.length-1 ? 1 : 'initial', gap:6 }}>
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
              <div className={`step-dot ${i+1 < step ? 'done' : i+1 === step ? 'active' : 'pending'}`}>
                {i+1 < step ? '✓' : i+1}
              </div>
              <span style={{ fontSize:9, color: i+1 === step ? '#FF6B35' : '#444', fontWeight: i+1 === step ? 700 : 400, whiteSpace:'nowrap' }}>{label}</span>
            </div>
            {i < STEPS.length-1 && (
              <div className="step-line" style={{ background: i+1 < step ? '#FF6B35' : '#1e1e2e', marginBottom:14 }}/>
            )}
          </div>
        ))}
      </div>

      {/* Card */}
      <div style={{ width:'100%', maxWidth:380, background:'#13131A', border:'1px solid #1e1e2e', borderRadius:20, padding:24 }}>
        {error   && <div className="error-box">⚠️ {error}</div>}
        {success && <div className="success-box">✅ {success}</div>}

        {/* ── Step 1: Email ── */}
        {step === 1 && (
          <form onSubmit={handleRequestOTP}>
            <p style={{ fontSize:16, fontWeight:700, marginBottom:6 }}>Forgot your password?</p>
            <p style={{ fontSize:13, color:'#666', marginBottom:18, lineHeight:1.6 }}>Enter your registered email and we'll send you a 6-digit OTP.</p>
            <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>Email Address</label>
            <input className="fp-input" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
            <button className="fp-btn" type="submit" disabled={loading}>{loading ? 'Sending OTP...' : 'Send OTP →'}</button>
            {onBack && <button className="fp-btn-ghost" type="button" onClick={onBack}>← Back to Login</button>}
          </form>
        )}

        {/* ── Step 2: OTP ── */}
        {step === 2 && (
          <form onSubmit={handleVerifyOTP}>
            <p style={{ fontSize:16, fontWeight:700, marginBottom:6 }}>Enter OTP</p>
            <p style={{ fontSize:13, color:'#666', marginBottom:4, lineHeight:1.6 }}>
              A 6-digit OTP was sent to <strong style={{ color:'#FF6B35' }}>{email}</strong>
            </p>
            <p style={{ fontSize:11, color:'#555', marginBottom:4 }}>Check your inbox and spam folder.</p>

            <OTPInput value={otp} onChange={setOtp} />

            <button className="fp-btn" type="submit" disabled={loading || otp.length < 6}>{loading ? 'Verifying...' : 'Verify OTP →'}</button>

            {/* Resend */}
            <div style={{ textAlign:'center', marginTop:14 }}>
              <span style={{ fontSize:12, color:'#555' }}>Didn't receive it? </span>
              <button type="button" onClick={handleResend} disabled={resendTimer > 0}
                style={{ background:'none', border:'none', color: resendTimer > 0 ? '#444' : '#FF6B35', cursor: resendTimer > 0 ? 'not-allowed' : 'pointer', fontFamily:"'Sora',sans-serif", fontSize:12, fontWeight:600 }}>
                {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
              </button>
            </div>

            <button className="fp-btn-ghost" type="button" onClick={() => { setStep(1); setOtp(''); setError(''); setSuccess(''); }}>← Change Email</button>
          </form>
        )}

        {/* ── Step 3: New Password ── */}
        {step === 3 && (
          <form onSubmit={handleResetPassword}>
            <p style={{ fontSize:16, fontWeight:700, marginBottom:6 }}>Set New Password</p>
            <p style={{ fontSize:13, color:'#666', marginBottom:18, lineHeight:1.6 }}>Choose a strong password for your account.</p>

            <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>New Password</label>
            <div className="password-wrap" style={{ marginBottom:4 }}>
              <input className="fp-input" type={showPw ? 'text' : 'password'} placeholder="Min 6 characters" value={newPw} onChange={e => setNewPw(e.target.value)} style={{ paddingRight:44 }}/>
              <button className="pw-toggle" type="button" onClick={() => setShowPw(!showPw)}>{showPw ? '🙈' : '👁️'}</button>
            </div>

            {/* Strength bar */}
            {newPw && (
              <div style={{ marginBottom:14 }}>
                <div className="strength-bar" style={{ background: strength.color, width:`${(strength.score/5)*100}%` }}/>
                <p style={{ fontSize:11, color: strength.color, marginTop:4 }}>{strength.label}</p>
              </div>
            )}

            <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>Confirm Password</label>
            <div className="password-wrap" style={{ marginBottom: confirmPw ? 6 : 18 }}>
              <input className="fp-input" type={showPw ? 'text' : 'password'} placeholder="Repeat your password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} style={{ paddingRight:44, borderColor: confirmPw && newPw !== confirmPw ? '#ff4444' : undefined }}/>
            </div>
            {confirmPw && newPw !== confirmPw && <p style={{ fontSize:11, color:'#ff6b6b', marginBottom:14 }}>Passwords do not match</p>}

            <button className="fp-btn" type="submit" disabled={loading || newPw !== confirmPw || newPw.length < 6}>
              {loading ? 'Resetting...' : 'Reset Password ✓'}
            </button>
          </form>
        )}

        {/* ── Step 4: Done ── */}
        {step === 4 && (
          <div style={{ textAlign:'center' }}>
            <div style={{ fontSize:60, marginBottom:16 }}>🎉</div>
            <p style={{ fontSize:18, fontWeight:800, marginBottom:8 }}>Password Reset!</p>
            <p style={{ fontSize:13, color:'#777', marginBottom:24, lineHeight:1.6 }}>
              Your password has been reset successfully. You can now log in with your new password.
            </p>
            <div style={{ background:'rgba(56,239,125,0.08)', border:'1px solid rgba(56,239,125,0.2)', borderRadius:12, padding:'12px 16px', marginBottom:20 }}>
              <p style={{ fontSize:13, color:'#38ef7d' }}>✅ A confirmation email has been sent to <strong>{email}</strong></p>
            </div>
            {onBack && <button className="fp-btn" onClick={onBack}>← Back to Login</button>}
          </div>
        )}
      </div>

      <p style={{ color:'#333', fontSize:11, marginTop:16 }}>
        Remember your password? <button onClick={onBack} style={{ background:'none', border:'none', color:'#FF6B35', cursor:'pointer', fontFamily:"'Sora',sans-serif", fontSize:11, fontWeight:600 }}>Sign In</button>
      </p>
    </div>
  );
}
