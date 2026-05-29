import { useState } from 'react';
import { useAuth } from './AuthContext';

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0A0A0D; font-family: 'Sora', sans-serif; }
  .auth-input {
    width: 100%; background: #1a1a24; border: 1px solid #2a2a3a;
    color: #F0EDE8; font-family: 'Sora', sans-serif; font-size: 14px;
    padding: 13px 16px; border-radius: 12px; outline: none; transition: border 0.2s;
  }
  .auth-input:focus { border-color: #FF6B35; box-shadow: 0 0 0 3px rgba(255,107,53,0.1); }
  .auth-btn {
    width: 100%; background: linear-gradient(135deg, #FF6B35, #FF3D00);
    color: white; border: none; padding: 14px; border-radius: 12px;
    cursor: pointer; font-family: 'Sora', sans-serif; font-size: 15px;
    font-weight: 700; transition: all 0.2s; margin-top: 8px;
  }
  .auth-btn:hover { opacity: 0.9; transform: scale(1.01); }
  .auth-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
  .tab-btn {
    flex: 1; background: none; border: none; color: #555; cursor: pointer;
    font-family: 'Sora', sans-serif; font-size: 14px; font-weight: 600;
    padding: 14px; border-bottom: 2px solid transparent; transition: all 0.2s;
  }
  .tab-btn.active { color: #FF6B35; border-bottom-color: #FF6B35; }
  .error-box {
    background: rgba(255,68,68,0.1); border: 1px solid rgba(255,68,68,0.3);
    color: #ff6b6b; padding: 10px 14px; border-radius: 10px;
    font-size: 13px; text-align: center;
  }
`;

export default function AuthScreen() {
  const { login, register } = useAuth();
  const [tab, setTab]         = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm]     = useState({
    name: '', username: '', email: '', password: '', phoneNumber: '', role: 'both', referralCode: ''
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!loginForm.email || !loginForm.password) { setError('Please fill in all fields.'); return; }
    setLoading(true);
    try {
      await login(loginForm.email, loginForm.password);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed.');
    } finally { setLoading(false); }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (!regForm.name || !regForm.username || !regForm.email || !regForm.password) {
      setError('Please fill in all required fields.'); return;
    }
    if (regForm.password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setLoading(true);
    try {
      await register(regForm);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ fontFamily:"'Sora',sans-serif", background:'#0A0A0D', minHeight:'100vh', color:'#F0EDE8', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'24px' }}>
      <style>{STYLES}</style>

      {/* Logo */}
      <div style={{ textAlign:'center', marginBottom:32 }}>
        <div style={{ width:60, height:60, background:'linear-gradient(135deg,#FF6B35,#FF3D00)', borderRadius:18, display:'flex', alignItems:'center', justifyContent:'center', fontSize:28, margin:'0 auto 12px' }}>⚡</div>
        <h1 style={{ fontSize:28, fontWeight:800, letterSpacing:'-0.5px' }}>SkillBazar</h1>
        <p style={{ color:'#666', fontSize:13, marginTop:4 }}>Pakistan's #1 Freelance Platform</p>
      </div>

      {/* Card */}
      <div style={{ width:'100%', maxWidth:420, background:'#13131A', border:'1px solid #1e1e2e', borderRadius:20, overflow:'hidden' }}>
        <div style={{ display:'flex', borderBottom:'1px solid #1e1e2e' }}>
          <button className={`tab-btn ${tab==='login'?'active':''}`} onClick={() => { setTab('login'); setError(''); }}>Sign In</button>
          <button className={`tab-btn ${tab==='register'?'active':''}`} onClick={() => { setTab('register'); setError(''); }}>Create Account</button>
        </div>

        <div style={{ padding:24 }}>
          {error && <div className="error-box" style={{ marginBottom:16 }}>⚠️ {error}</div>}

          {tab === 'login' && (
            <form onSubmit={handleLogin}>
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                <div>
                  <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>Email Address</label>
                  <input className="auth-input" type="email" placeholder="you@example.com"
                    value={loginForm.email} onChange={e => setLoginForm({ ...loginForm, email: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>Password</label>
                  <input className="auth-input" type="password" placeholder="••••••••"
                    value={loginForm.password} onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} />
                </div>
                <button className="auth-btn" type="submit" disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign In →'}
                </button>
              </div>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister}>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {[['Full Name *','text','Ahmed Khan','name'],['Username *','text','ahmed_khan','username'],['Email *','email','you@example.com','email']].map(([label,type,ph,key]) => (
                  <div key={key}>
                    <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>{label}</label>
                    <input className="auth-input" type={type} placeholder={ph}
                      value={regForm[key]} onChange={e => setRegForm({ ...regForm, [key]: e.target.value })} />
                  </div>
                ))}
                <div>
                  <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>Phone Number</label>
                  <input className="auth-input" type="tel" placeholder="03XX-XXXXXXX"
                    value={regForm.phoneNumber} onChange={e => setRegForm({ ...regForm, phoneNumber: e.target.value })} />
                  <p style={{ fontSize:11, color:'#555', marginTop:4 }}>Optional: add phone to receive OTP verification.</p>
                </div>
                <div>
                  <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>Password * (min 6 characters)</label>
                  <input className="auth-input" type="password" placeholder="••••••••"
                    value={regForm.password} onChange={e => setRegForm({ ...regForm, password: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:8 }}>I want to</label>
                  <div style={{ display:'flex', gap:8 }}>
                    {[['both','🔁 Buy & Sell'],['seller','💼 Sell'],['buyer','🛒 Buy']].map(([val, label]) => (
                      <button key={val} type="button" onClick={() => setRegForm({ ...regForm, role: val })}
                        style={{ flex:1, padding:'9px 4px', borderRadius:10, border:`1px solid ${regForm.role===val?'#FF6B35':'#2a2a3a'}`, background: regForm.role===val?'rgba(255,107,53,0.12)':'#0A0A0D', color: regForm.role===val?'#FF6B35':'#666', cursor:'pointer', fontSize:11, fontFamily:"'Sora',sans-serif", fontWeight:600 }}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>Referral Code (optional)</label>
                  <input className="auth-input" placeholder="e.g. SKBX4K2"
                    value={regForm.referralCode} onChange={e => setRegForm({ ...regForm, referralCode: e.target.value })} />
                  <p style={{ fontSize:11, color:'#555', marginTop:4 }}>🎁 Both you and your referrer get Rs 500!</p>
                </div>
                <button className="auth-btn" type="submit" disabled={loading}>
                  {loading ? 'Creating account...' : 'Create Account 🚀'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
      <p style={{ color:'#333', fontSize:11, marginTop:20 }}>By continuing you agree to our Terms of Service</p>
    </div>
  );
}
