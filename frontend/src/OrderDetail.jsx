import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const authHeader = () => ({ Authorization:`Bearer ${localStorage.getItem('sb_token')}` });

const STATUS_MAP = {
  'In Escrow':   { color:'#00C6FF', icon:'🔒', label:'Awaiting Seller' },
  'In Progress': { color:'#FF6B35', icon:'▶️',  label:'In Progress'    },
  'Delivered':   { color:'#FFD700', icon:'📦', label:'Delivered'       },
  'Revision':    { color:'#ffc107', icon:'🔄', label:'Revision'        },
  'Completed':   { color:'#38ef7d', icon:'✅', label:'Completed'       },
  'Cancelled':   { color:'#ff6b6b', icon:'❌', label:'Cancelled'       },
  'Disputed':    { color:'#ff6b6b', icon:'🛡️', label:'Disputed'       },
};

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
  * { box-sizing:border-box; margin:0; padding:0; }
  body { background:#0A0A0D; font-family:'Sora',sans-serif; }
  .od-card { background:#13131A; border:1px solid #1e1e2e; border-radius:16px; padding:18px; margin-bottom:14px; }
  .od-label { font-size:11px; color:#555; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:4px; }
  .od-value { font-size:14px; font-weight:600; color:#F0EDE8; }
  .progress-track { display:flex; align-items:center; gap:0; margin:20px 0; overflow-x:auto; padding-bottom:4px; }
  .progress-step { display:flex; flex-direction:column; align-items:center; gap:6px; min-width:60px; }
  .progress-dot { width:28px; height:28px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:13px; flex-shrink:0; transition:all 0.3s; }
  .progress-dot.done    { background:linear-gradient(135deg,#FF6B35,#FF3D00); color:white; }
  .progress-dot.active  { background:rgba(255,107,53,0.15); color:#FF6B35; border:2px solid #FF6B35; }
  .progress-dot.pending { background:#1a1a24; color:#444; border:1px solid #2a2a3a; }
  .progress-line { flex:1; height:2px; min-width:20px; transition:background 0.3s; }
  .progress-label { font-size:9px; color:#555; text-align:center; white-space:nowrap; }
  .progress-label.active { color:#FF6B35; font-weight:700; }
  .btn-primary { background:linear-gradient(135deg,#FF6B35,#FF3D00); color:white; border:none; padding:11px 20px; border-radius:10px; cursor:pointer; font-family:'Sora',sans-serif; font-size:13px; font-weight:600; transition:all 0.2s; }
  .btn-primary:hover { opacity:0.9; }
  .btn-primary:disabled { opacity:0.5; cursor:not-allowed; }
  .btn-ghost { background:none; border:1px solid #2a2a3a; color:#aaa; padding:10px 18px; border-radius:10px; cursor:pointer; font-family:'Sora',sans-serif; font-size:13px; transition:all 0.2s; }
  .btn-ghost:hover { border-color:#FF6B35; color:#FF6B35; }
  .btn-green { background:linear-gradient(135deg,#11998e,#38ef7d); color:white; border:none; padding:11px 20px; border-radius:10px; cursor:pointer; font-family:'Sora',sans-serif; font-size:13px; font-weight:600; }
  .input-field { background:#1a1a24; border:1px solid #2a2a3a; color:#F0EDE8; font-family:'Sora',sans-serif; font-size:13px; padding:10px 14px; border-radius:10px; outline:none; width:100%; transition:border 0.2s; }
  .input-field:focus { border-color:#FF6B35; }
  .file-item { display:flex; align-items:center; gap:10px; padding:10px 12px; background:#0A0A0D; border-radius:10px; margin-bottom:8px; }
  .drop-zone { border:2px dashed #2a2a3a; border-radius:12px; padding:24px; text-align:center; cursor:pointer; transition:all 0.2s; }
  .drop-zone:hover,.drop-zone.drag-over { border-color:#FF6B35; background:rgba(255,107,53,0.04); }
  .revision-item { background:#0A0A0D; border:1px solid #1e1e2e; border-radius:10px; padding:12px; margin-bottom:8px; }
  .toast { position:fixed; bottom:24px; left:50%; transform:translateX(-50%); background:#1a1a24; border:1px solid #FF6B35; color:#F0EDE8; padding:12px 24px; border-radius:30px; font-size:13px; font-weight:500; z-index:300; animation:slideUp 0.3s ease; }
  .toast.error { border-color:#ff4444; }
  @keyframes slideUp { from{opacity:0;transform:translateX(-50%) translateY(12px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
  .escrow-banner { background:rgba(0,198,255,0.06); border:1px solid rgba(0,198,255,0.2); border-radius:12px; padding:12px 16px; display:flex; align-items:center; gap:10px; font-size:12px; color:#00C6FF; }
`;

const STEPS = ['Placed','Started','Delivered','Complete'];
const STEP_STATUS = { 'In Escrow':0, 'In Progress':1, 'Revision':1, 'Delivered':2, 'Completed':3, 'Cancelled':-1, 'Disputed':-1 };

function getFileIcon(url) {
  const ext = url?.split('.').pop()?.toLowerCase();
  if (['jpg','jpeg','png','gif','webp'].includes(ext)) return '🖼️';
  if (ext === 'pdf') return '📄';
  if (['zip','rar'].includes(ext)) return '📦';
  if (['psd','ai'].includes(ext)) return '🎨';
  if (['doc','docx'].includes(ext)) return '📝';
  if (['mp4','mov'].includes(ext)) return '🎬';
  if (['mp3','wav'].includes(ext)) return '🎵';
  return '📎';
}

export default function OrderDetail({ orderId, currentUserId, onBack }) {
  const [order,         setOrder]         = useState(null);
  const [loading,       setLoading]       = useState(true);
  const [toast,         setToast]         = useState(null);
  const [showDeliver,   setShowDeliver]   = useState(false);
  const [showRevision,  setShowRevision]  = useState(false);
  const [showDispute,   setShowDispute]   = useState(false);
  const [showCancel,    setShowCancel]    = useState(false);
  const [deliveryMsg,   setDeliveryMsg]   = useState('');
  const [revisionMsg,   setRevisionMsg]   = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [files,         setFiles]         = useState([]);
  const [uploading,     setUploading]     = useState(false);
  const [uploadPct,     setUploadPct]     = useState(0);
  const [dragOver,      setDragOver]      = useState(false);
  const fileRef = useRef(null);

  const showToast = (msg, type='success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    axios.get(`${BASE}/orders/${orderId}`, { headers: authHeader() })
      .then(r => setOrder(r.data.order))
      .catch(() => showToast('Failed to load order', 'error'))
      .finally(() => setLoading(false));
  }, [orderId]);

  const isSeller = order?.seller?._id === currentUserId || order?.seller === currentUserId;
  const isBuyer  = order?.buyer?._id  === currentUserId || order?.buyer  === currentUserId;
  const statusInfo = STATUS_MAP[order?.status] || STATUS_MAP['In Escrow'];
  const stepIndex  = STEP_STATUS[order?.status] ?? 0;

  // ── Actions ──────────────────────────────────────────────────────
  const handleStart = async () => {
    try {
      const r = await axios.patch(`${BASE}/orders/${orderId}/start`, {}, { headers: authHeader() });
      setOrder(r.data.order);
      showToast('Order started! ▶️');
    } catch (err) { showToast(err.response?.data?.message || 'Failed', 'error'); }
  };

  const handleDeliver = async () => {
    if (!deliveryMsg.trim() && files.length === 0) { showToast('Add a message or files.', 'error'); return; }
    setUploading(true); setUploadPct(0);
    try {
      const fd = new FormData();
      fd.append('message', deliveryMsg);
      files.forEach(f => fd.append('deliveryFile', f));
      const r = await axios.post(`${BASE}/orders/${orderId}/deliver`, fd, {
        headers: { ...authHeader(), 'Content-Type':'multipart/form-data' },
        onUploadProgress: e => setUploadPct(Math.round(e.loaded/e.total*100)),
      });
      setOrder(r.data.order);
      setShowDeliver(false); setDeliveryMsg(''); setFiles([]);
      showToast('Delivery submitted! 📦');
    } catch (err) { showToast(err.response?.data?.message || 'Upload failed', 'error'); }
    setUploading(false);
  };

  const handleAccept = async () => {
    try {
      const r = await axios.patch(`${BASE}/orders/${orderId}/accept`, {}, { headers: authHeader() });
      setOrder(r.data.order);
      showToast('Delivery accepted! Payment released ✅');
    } catch (err) { showToast(err.response?.data?.message || 'Failed', 'error'); }
  };

  const handleRevision = async () => {
    if (!revisionMsg.trim()) { showToast('Describe what needs to change.', 'error'); return; }
    try {
      const r = await axios.post(`${BASE}/orders/${orderId}/revision`, { message: revisionMsg }, { headers: authHeader() });
      setOrder(r.data.order);
      setShowRevision(false); setRevisionMsg('');
      showToast('Revision requested 🔄');
    } catch (err) { showToast(err.response?.data?.message || 'Failed', 'error'); }
  };

  const handleDispute = async () => {
    try {
      const r = await axios.patch(`${BASE}/orders/${orderId}/dispute`, { reason: disputeReason }, { headers: authHeader() });
      setOrder(r.data.order);
      setShowDispute(false);
      showToast('Dispute filed 🛡️');
    } catch (err) { showToast(err.response?.data?.message || 'Failed', 'error'); }
  };

  const handleCancel = async () => {
    try {
      const r = await axios.patch(`${BASE}/orders/${orderId}/cancel`, { reason: 'Cancelled by buyer' }, { headers: authHeader() });
      setOrder(r.data.order);
      setShowCancel(false);
      showToast('Order cancelled. Refund in 2-3 days.', 'error');
    } catch (err) { showToast(err.response?.data?.message || 'Failed', 'error'); }
  };

  const stageFiles = (newFiles) => {
    const valid = Array.from(newFiles).filter(f => f.size <= 50*1024*1024);
    setFiles(prev => [...prev, ...valid].slice(0, 5));
  };

  if (loading) return <div style={{ padding:40, textAlign:'center', color:'#555', fontFamily:"'Sora',sans-serif" }}>Loading order...</div>;
  if (!order)  return <div style={{ padding:40, textAlign:'center', color:'#555', fontFamily:"'Sora',sans-serif" }}>Order not found.</div>;

  return (
    <div style={{ fontFamily:"'Sora',sans-serif", color:'#F0EDE8', maxWidth:520, margin:'0 auto', padding:18 }}>
      <style>{STYLES}</style>
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:20 }}>
        {onBack && <button className="btn-ghost" style={{ padding:'7px 14px' }} onClick={onBack}>← Back</button>}
        <div>
          <h2 style={{ fontSize:18, fontWeight:800 }}>{order.gig?.title}</h2>
          <p style={{ fontSize:12, color:'#555' }}>Order #{order._id?.slice(-6).toUpperCase()}</p>
        </div>
      </div>

      {/* Status badge */}
      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16, padding:'12px 16px', background:'#13131A', border:`1px solid ${statusInfo.color}33`, borderRadius:14 }}>
        <span style={{ fontSize:22 }}>{statusInfo.icon}</span>
        <div>
          <p style={{ fontWeight:700, color:statusInfo.color, fontSize:14 }}>{statusInfo.label}</p>
          {order.dueDate && order.status !== 'Completed' && order.status !== 'Cancelled' && (
            <p style={{ fontSize:11, color:'#555' }}>Due: {new Date(order.dueDate).toLocaleDateString()}</p>
          )}
        </div>
      </div>

      {/* Progress tracker */}
      {!['Cancelled','Disputed'].includes(order.status) && (
        <div className="progress-track" style={{ marginBottom:20 }}>
          {STEPS.map((step, i) => (
            <div key={step} style={{ display:'flex', alignItems:'center', flex: i < STEPS.length-1 ? 1 : 'initial' }}>
              <div className="progress-step">
                <div className={`progress-dot ${i < stepIndex ? 'done' : i === stepIndex ? 'active' : 'pending'}`}>
                  {i < stepIndex ? '✓' : i+1}
                </div>
                <span className={`progress-label ${i === stepIndex ? 'active' : ''}`}>{step}</span>
              </div>
              {i < STEPS.length-1 && (
                <div className="progress-line" style={{ background: i < stepIndex ? '#FF6B35' : '#1e1e2e', marginBottom:16 }}/>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Escrow info */}
      {order.escrowHeld && (
        <div className="escrow-banner" style={{ marginBottom:14 }}>
          🔒 <span>Rs {order.finalPrice?.toLocaleString()} held in escrow — released after delivery accepted</span>
        </div>
      )}

      {/* Order details */}
      <div className="od-card">
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
          {[
            ['Amount',    `Rs ${order.finalPrice?.toLocaleString()}`],
            ['Revisions', `${order.revisionsUsed||0} / ${order.revisionsAllowed||3} used`],
            ['Placed',    new Date(order.createdAt).toLocaleDateString()],
            isSeller ? ['Buyer', order.buyer?.name] : ['Seller', order.seller?.name],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="od-label">{label}</p>
              <p className="od-value">{value}</p>
            </div>
          ))}
        </div>
        {order.requirements && (
          <div style={{ marginTop:14, paddingTop:14, borderTop:'1px solid #1e1e2e' }}>
            <p className="od-label">Requirements</p>
            <p style={{ fontSize:13, color:'#aaa', lineHeight:1.6, marginTop:4 }}>{order.requirements}</p>
          </div>
        )}
      </div>

      {/* Delivery from seller */}
      {order.delivery && (
        <div className="od-card" style={{ borderColor:'#FFD70033' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:12 }}>
            <span style={{ fontSize:18 }}>📦</span>
            <p style={{ fontWeight:700, fontSize:14 }}>
              Delivery {order.delivery.revision > 1 ? `(Revision #${order.delivery.revision - 1})` : ''}
            </p>
            <span style={{ marginLeft:'auto', fontSize:11, color:'#555' }}>
              {new Date(order.delivery.deliveredAt).toLocaleDateString()}
            </span>
          </div>
          {order.delivery.message && (
            <p style={{ fontSize:13, color:'#aaa', lineHeight:1.6, marginBottom:12 }}>{order.delivery.message}</p>
          )}
          {order.delivery.files?.length > 0 && (
            <div>
              <p style={{ fontSize:11, color:'#555', marginBottom:8 }}>Files ({order.delivery.files.length})</p>
              {order.delivery.files.map((url, i) => (
                <a key={i} href={`http://localhost:5000${url}`} target="_blank" rel="noreferrer" style={{ textDecoration:'none', display:'block', marginBottom:6 }}>
                  <div className="file-item">
                    <span style={{ fontSize:18 }}>{getFileIcon(url)}</span>
                    <span style={{ fontSize:12, color:'#aaa', flex:1 }}>{url.split('/').pop()}</span>
                    <span style={{ fontSize:11, color:'#FF6B35', fontWeight:600 }}>↓ Download</span>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Revision history */}
      {order.revisions?.length > 0 && (
        <div className="od-card">
          <p style={{ fontWeight:700, fontSize:14, marginBottom:12 }}>Revision History</p>
          {order.revisions.map((rev, i) => (
            <div key={i} className="revision-item">
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                <span style={{ fontSize:11, color:'#FF6B35', fontWeight:600 }}>Revision #{i+1}</span>
                <span style={{ fontSize:11, color:'#555' }}>{new Date(rev.requestedAt).toLocaleDateString()}</span>
              </div>
              <p style={{ fontSize:13, color:'#aaa', lineHeight:1.5 }}>{rev.message}</p>
            </div>
          ))}
        </div>
      )}

      {/* Action buttons */}
      <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
        {/* Seller: Start */}
        {isSeller && order.status === 'In Escrow' && (
          <button className="btn-primary" style={{ width:'100%', padding:13 }} onClick={handleStart}>
            ▶️ Start Order
          </button>
        )}

        {/* Seller: Deliver */}
        {isSeller && ['In Progress','Revision'].includes(order.status) && (
          <button className="btn-primary" style={{ width:'100%', padding:13 }} onClick={() => setShowDeliver(true)}>
            📦 Submit Delivery
          </button>
        )}

        {/* Buyer: Accept delivery */}
        {isBuyer && order.status === 'Delivered' && (
          <button className="btn-green" style={{ width:'100%', padding:13 }} onClick={handleAccept}>
            ✅ Accept &amp; Release Payment
          </button>
        )}

        {/* Buyer: Request revision */}
        {isBuyer && order.status === 'Delivered' && order.revisionsUsed < order.revisionsAllowed && (
          <button className="btn-ghost" style={{ width:'100%', padding:12 }} onClick={() => setShowRevision(true)}>
            🔄 Request Revision ({order.revisionsAllowed - order.revisionsUsed} left)
          </button>
        )}

        {/* Buyer: Dispute */}
        {isBuyer && !['Completed','Cancelled','Disputed'].includes(order.status) && (
          <button className="btn-ghost" style={{ width:'100%', padding:12 }} onClick={() => setShowDispute(true)}>
            🛡️ File Dispute
          </button>
        )}

        {/* Buyer: Cancel */}
        {isBuyer && ['In Escrow','In Progress'].includes(order.status) && (
          <button onClick={() => setShowCancel(true)}
            style={{ background:'none', border:'1px solid #2a2a3a', color:'#555', width:'100%', padding:12, borderRadius:10, cursor:'pointer', fontFamily:"'Sora',sans-serif", fontSize:13 }}>
            Cancel Order
          </button>
        )}
      </div>

      {/* ── MODALS ── */}

      {/* Deliver Modal */}
      {showDeliver && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.85)', backdropFilter:'blur(6px)', zIndex:100, display:'flex', alignItems:'flex-end', justifyContent:'center' }}>
          <div style={{ background:'#13131A', border:'1px solid #2a2a3a', borderRadius:'24px 24px 0 0', padding:24, width:'100%', maxWidth:520, maxHeight:'92vh', overflowY:'auto' }}>
            <h3 style={{ fontWeight:800, fontSize:17, marginBottom:6 }}>Submit Delivery 📦</h3>
            <p style={{ fontSize:12, color:'#666', marginBottom:16 }}>Attach your work files and add a message for the buyer.</p>

            <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>Message to Buyer</label>
            <textarea className="input-field" rows={3} placeholder="Describe what you've delivered, any instructions..."
              value={deliveryMsg} onChange={e => setDeliveryMsg(e.target.value)} style={{ marginBottom:14, resize:'none' }}/>

            {/* File drop zone */}
            <label style={{ fontSize:12, color:'#777', display:'block', marginBottom:6 }}>Attach Files (max 5, 50MB each)</label>
            <input ref={fileRef} type="file" multiple style={{ display:'none' }} onChange={e => stageFiles(e.target.files)}/>
            <div className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
              onClick={() => fileRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); stageFiles(e.dataTransfer.files); }}>
              <div style={{ fontSize:28, marginBottom:6 }}>📁</div>
              <p style={{ fontSize:13, color:'#aaa' }}>Click or drag files here</p>
              <p style={{ fontSize:11, color:'#555', marginTop:4 }}>PDF, ZIP, PSD, AI, Images, Video, Audio</p>
            </div>

            {/* Staged files */}
            {files.length > 0 && (
              <div style={{ marginTop:12 }}>
                {files.map((f, i) => (
                  <div key={i} className="file-item">
                    <span style={{ fontSize:18 }}>{getFileIcon(f.name)}</span>
                    <span style={{ fontSize:12, color:'#aaa', flex:1 }}>{f.name}</span>
                    <span style={{ fontSize:11, color:'#555' }}>{(f.size/1024/1024).toFixed(1)}MB</span>
                    <button onClick={() => setFiles(files.filter((_,j)=>j!==i))} style={{ background:'none', border:'none', color:'#ff6b6b', cursor:'pointer', fontSize:16, marginLeft:6 }}>✕</button>
                  </div>
                ))}
              </div>
            )}

            {/* Upload progress */}
            {uploading && (
              <div style={{ marginTop:12 }}>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                  <span style={{ fontSize:12, color:'#aaa' }}>Uploading...</span>
                  <span style={{ fontSize:12, color:'#FF6B35', fontWeight:700 }}>{uploadPct}%</span>
                </div>
                <div style={{ background:'#1e1e2e', borderRadius:999, height:6, overflow:'hidden' }}>
                  <div style={{ height:'100%', width:`${uploadPct}%`, background:'linear-gradient(90deg,#FF6B35,#FF3D00)', borderRadius:999, transition:'width 0.3s' }}/>
                </div>
              </div>
            )}

            <div style={{ display:'flex', gap:8, marginTop:16 }}>
              <button className="btn-ghost" style={{ flex:1 }} onClick={() => { setShowDeliver(false); setFiles([]); setDeliveryMsg(''); }}>Cancel</button>
              <button className="btn-primary" style={{ flex:1 }} onClick={handleDeliver} disabled={uploading || (!deliveryMsg.trim() && files.length===0)}>
                {uploading ? `Uploading ${uploadPct}%` : 'Submit Delivery 📦'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revision Modal */}
      {showRevision && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.85)', backdropFilter:'blur(6px)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#13131A', border:'1px solid #2a2a3a', borderRadius:20, padding:24, width:'100%', maxWidth:440 }}>
            <h3 style={{ fontWeight:800, fontSize:17, marginBottom:6 }}>Request Revision 🔄</h3>
            <p style={{ fontSize:12, color:'#666', marginBottom:16 }}>
              {order.revisionsAllowed - order.revisionsUsed} revision{order.revisionsAllowed-order.revisionsUsed!==1?'s':''} remaining.
            </p>
            <textarea className="input-field" rows={4} placeholder="Describe exactly what needs to be changed or improved..."
              value={revisionMsg} onChange={e => setRevisionMsg(e.target.value)} style={{ marginBottom:14, resize:'none' }}/>
            <div style={{ display:'flex', gap:8 }}>
              <button className="btn-ghost" style={{ flex:1 }} onClick={() => { setShowRevision(false); setRevisionMsg(''); }}>Cancel</button>
              <button className="btn-primary" style={{ flex:1 }} onClick={handleRevision} disabled={!revisionMsg.trim()}>Send Request</button>
            </div>
          </div>
        </div>
      )}

      {/* Dispute Modal */}
      {showDispute && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.85)', backdropFilter:'blur(6px)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#13131A', border:'1px solid #2a2a3a', borderRadius:20, padding:24, width:'100%', maxWidth:440 }}>
            <h3 style={{ fontWeight:800, fontSize:17, marginBottom:16 }}>File a Dispute 🛡️</h3>
            {['Work was not delivered','Quality is not as described','Seller is not responding','Other'].map(r => (
              <div key={r} onClick={() => setDisputeReason(r)}
                style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:10, marginBottom:8, cursor:'pointer', background:disputeReason===r?'rgba(255,107,53,0.1)':'#0A0A0D', border:`1px solid ${disputeReason===r?'#FF6B35':'#1e1e2e'}` }}>
                <div style={{ width:16, height:16, borderRadius:'50%', border:`2px solid ${disputeReason===r?'#FF6B35':'#444'}`, background:disputeReason===r?'#FF6B35':'none' }}/>
                <span style={{ fontSize:13 }}>{r}</span>
              </div>
            ))}
            <div style={{ display:'flex', gap:8, marginTop:16 }}>
              <button className="btn-ghost" style={{ flex:1 }} onClick={() => setShowDispute(false)}>Cancel</button>
              <button className="btn-primary" style={{ flex:1 }} onClick={handleDispute} disabled={!disputeReason}>Submit Dispute</button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {showCancel && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.85)', backdropFilter:'blur(6px)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#13131A', border:'1px solid #2a2a3a', borderRadius:20, padding:24, width:'100%', maxWidth:400 }}>
            <h3 style={{ fontWeight:800, fontSize:17, marginBottom:8 }}>Cancel Order</h3>
            <p style={{ fontSize:13, color:'#888', marginBottom:20, lineHeight:1.6 }}>Are you sure? Rs {order.finalPrice?.toLocaleString()} will be refunded from escrow in 2-3 business days.</p>
            <div style={{ display:'flex', gap:8 }}>
              <button className="btn-ghost" style={{ flex:1 }} onClick={() => setShowCancel(false)}>Go Back</button>
              <button style={{ flex:1, background:'rgba(255,68,68,0.15)', border:'1px solid #ff4444', color:'#ff6b6b', padding:'10px', borderRadius:10, cursor:'pointer', fontFamily:"'Sora',sans-serif", fontWeight:600, fontSize:13 }} onClick={handleCancel}>
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
