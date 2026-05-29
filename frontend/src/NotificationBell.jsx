import { useState, useEffect } from 'react';
import { apiGetNotifications, apiMarkAllRead } from './api';

const STYLES = `
  .notif-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:200; display:flex; align-items:flex-start; justify-content:flex-end; padding:60px 8px 0; }
  .notif-panel { background:#13131A; border:1px solid #2a2a3a; border-radius:16px; width:320px; max-height:480px; overflow-y:auto; box-shadow:0 20px 60px rgba(0,0,0,0.5); }
  .notif-item { display:flex; gap:12px; padding:12px 16px; border-bottom:1px solid #1e1e2e; cursor:pointer; transition:background 0.15s; }
  .notif-item:hover { background:#1a1a24; }
  .noti-dot { position:absolute; top:2px; right:2px; width:9px; height:9px; background:#FF6B35; border-radius:50%; border:2px solid #0A0A0D; }
  .badge-count { position:absolute; top:-4px; right:-4px; background:#FF6B35; color:white; border-radius:999px; min-width:18px; height:18px; display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:700; padding:0 4px; border:2px solid #0A0A0D; }
  @keyframes bellShake { 0%,100%{transform:rotate(0)} 20%{transform:rotate(-15deg)} 40%{transform:rotate(15deg)} 60%{transform:rotate(-10deg)} 80%{transform:rotate(10deg)} }
  .bell-shake { animation:bellShake 0.5s ease; }
  @keyframes popIn { from{opacity:0;transform:scale(0.9) translateY(-8px)} to{opacity:1;transform:scale(1) translateY(0)} }
  .pop-in { animation:popIn 0.2s ease; }
`;

export default function NotificationBell({ newNotif }) {
  const [open, setOpen]       = useState(false);
  const [notifs, setNotifs]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [shake, setShake]     = useState(false);

  const unread = notifs.filter(n => !n.isRead).length;

  // Load notifications when panel opens
  useEffect(() => {
    if (!open) return;
    setLoading(true);
    apiGetNotifications()
      .then(r => setNotifs(r.data.notifications || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open]);

  // Real-time new notification pushed from socket
  useEffect(() => {
    if (!newNotif) return;
    setNotifs(prev => [newNotif, ...prev]);
    // Shake the bell
    setShake(true);
    setTimeout(() => setShake(false), 600);
  }, [newNotif]);

  const markAll = async () => {
    await apiMarkAllRead();
    setNotifs(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const markOne = (id) => {
    setNotifs(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
  };

  return (
    <>
      <style>{STYLES}</style>

      {/* Bell button */}
      <button
        className={shake ? 'bell-shake' : ''}
        onClick={() => setOpen(o => !o)}
        style={{ background:'none', border:'none', cursor:'pointer', fontSize:20, position:'relative', padding:'8px', color:'#888' }}>
        🔔
        {unread > 0 && <span className="badge-count">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {/* Panel */}
      {open && (
        <div className="notif-overlay" onClick={() => setOpen(false)}>
          <div className="notif-panel pop-in" onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'14px 16px', borderBottom:'1px solid #1e1e2e', position:'sticky', top:0, background:'#13131A', zIndex:1 }}>
              <span style={{ fontWeight:800, fontSize:15, fontFamily:"'Sora',sans-serif" }}>Notifications 🔔</span>
              <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                {unread > 0 && (
                  <button onClick={markAll} style={{ background:'none', border:'1px solid #2a2a3a', color:'#aaa', padding:'4px 10px', borderRadius:8, cursor:'pointer', fontFamily:"'Sora',sans-serif", fontSize:11 }}>
                    Mark all read
                  </button>
                )}
                <button onClick={() => setOpen(false)} style={{ background:'none', border:'none', color:'#555', cursor:'pointer', fontSize:18 }}>✕</button>
              </div>
            </div>

            {/* List */}
            {loading ? (
              [1,2,3].map(i => (
                <div key={i} style={{ display:'flex', gap:12, padding:'12px 16px', borderBottom:'1px solid #1e1e2e' }}>
                  <div style={{ width:38, height:38, borderRadius:10, background:'#1a1a24', flexShrink:0 }}/>
                  <div style={{ flex:1 }}>
                    <div style={{ height:12, background:'#1a1a24', borderRadius:6, marginBottom:6, width:'80%' }}/>
                    <div style={{ height:10, background:'#1a1a24', borderRadius:6, width:'40%' }}/>
                  </div>
                </div>
              ))
            ) : notifs.length === 0 ? (
              <div style={{ textAlign:'center', padding:'40px 20px', color:'#555', fontFamily:"'Sora',sans-serif", fontSize:13 }}>
                <div style={{ fontSize:36, marginBottom:12 }}>🔔</div>
                <p>No notifications yet.</p>
              </div>
            ) : notifs.map(n => (
              <div key={n._id} className="notif-item" onClick={() => markOne(n._id)} style={{ opacity: n.isRead ? 0.55 : 1 }}>
                <div style={{ width:38, height:38, background: n.isRead ? '#1a1a24' : 'rgba(255,107,53,0.12)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>
                  {n.icon}
                </div>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:13, fontFamily:"'Sora',sans-serif", lineHeight:1.4, marginBottom:3, color:'#E8E4DF' }}>{n.message}</p>
                  <p style={{ fontSize:10, color:'#555', fontFamily:"'Sora',sans-serif" }}>
                    {new Date(n.createdAt).toLocaleString([], { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })}
                  </p>
                </div>
                {!n.isRead && <div style={{ width:8, height:8, background:'#FF6B35', borderRadius:'50%', flexShrink:0, marginTop:4 }}/>}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
