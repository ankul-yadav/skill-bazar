import { useState } from 'react';

const PACKAGE_COLORS = {
  Basic:    { border:'#A8E063', text:'#A8E063', icon:'🥉' },
  Standard: { border:'#00C6FF', text:'#00C6FF', icon:'🥈' },
  Premium:  { border:'#FFD700', text:'#FFD700', icon:'🥇' },
};

const DEFAULT_PACKAGES = {
  Basic: {
    name:'Basic', title:'Basic Package', description:'Perfect for small projects.',
    price:1500, delivery:'3 days', revisions:1,
    features:['Source Files','Commercial Use'],
  },
  Standard: {
    name:'Standard', title:'Standard Package', description:'Most popular choice.',
    price:3000, delivery:'5 days', revisions:3,
    features:['Source Files','Commercial Use','Priority Support','2 Concepts'],
  },
  Premium: {
    name:'Premium', title:'Premium Package', description:'Full service, best quality.',
    price:6000, delivery:'7 days', revisions:-1,
    features:['Source Files','Commercial Use','Priority Support','5 Concepts','Brand Guidelines'],
  },
};

const STYLES = `
  .pkg-builder-tab { flex:1; background:none; border:none; cursor:pointer; font-family:'Sora',sans-serif; font-size:12px; font-weight:600; padding:10px 6px; border-bottom:2px solid transparent; color:#555; transition:all 0.2s; }
  .pkg-builder-tab.active { color:var(--c); border-bottom-color:var(--c); }
  .pkg-input { background:#1a1a24; border:1px solid #2a2a3a; color:#F0EDE8; font-family:'Sora',sans-serif; font-size:13px; padding:9px 12px; border-radius:10px; outline:none; width:100%; transition:border 0.2s; }
  .pkg-input:focus { border-color:#FF6B35; }
  .feature-tag { display:inline-flex; align-items:center; gap:6px; background:rgba(255,107,53,0.1); border:1px solid rgba(255,107,53,0.25); color:#FF6B35; padding:4px 10px; border-radius:20px; font-size:12px; }
  .feature-tag button { background:none; border:none; color:#FF6B35; cursor:pointer; font-size:12px; opacity:0.7; }
  .pkg-toggle { display:flex; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid #1e1e2e; cursor:pointer; }
  .pkg-check { width:18px; height:18px; border-radius:5px; border:1.5px solid #444; display:flex; align-items:center; justify-content:center; font-size:10px; transition:all 0.2s; flex-shrink:0; }
  .pkg-check.on { background:linear-gradient(135deg,#FF6B35,#FF3D00); border-color:#FF6B35; color:white; }
`;

const PACKAGE_NAMES = ['Basic', 'Standard', 'Premium'];

const SUGGESTED_FEATURES = {
  design:    ['Source Files','Commercial Use','Logo Transparent Background','Brand Guidelines','Multiple Concepts','Social Media Kit'],
  dev:       ['Source Code','Deployment','Documentation','Unit Tests','API Integration','Admin Panel'],
  writing:   ['SEO Optimized','Keyword Research','Meta Description','Plagiarism Check','Revisions','Topic Research'],
  marketing: ['Strategy Report','Analytics Setup','Content Calendar','Ad Copy','A/B Testing','Monthly Report'],
  video:     ['Full HD','Color Grading','Background Music','Subtitles','Thumbnail Design','Raw Footage'],
  music:     ['WAV + MP3','Stems','Commercial License','Mixing','Mastering','Unlimited Revisions'],
};

export default function PackageBuilder({ category = 'design', initialPackages = [], onChange }) {
  const initPkgs = () => {
    if (initialPackages.length > 0) {
      return Object.fromEntries(initialPackages.map(p => [p.name, { ...p, enabled: true }]));
    }
    return {
      Basic:    { ...DEFAULT_PACKAGES.Basic,    enabled: true  },
      Standard: { ...DEFAULT_PACKAGES.Standard, enabled: false },
      Premium:  { ...DEFAULT_PACKAGES.Premium,  enabled: false },
    };
  };

  const [pkgs,    setPkgs]    = useState(initPkgs);
  const [activeTab, setActiveTab] = useState('Basic');
  const [newFeature, setNewFeature] = useState('');

  const suggestions = SUGGESTED_FEATURES[category] || SUGGESTED_FEATURES.design;

  const update = (pkgName, field, value) => {
    const updated = { ...pkgs, [pkgName]: { ...pkgs[pkgName], [field]: value } };
    setPkgs(updated);
    onChange?.(Object.values(updated).filter(p => p.enabled));
  };

  const togglePkg = (name) => {
    // Basic always enabled
    if (name === 'Basic') return;
    const updated = { ...pkgs, [name]: { ...pkgs[name], enabled: !pkgs[name].enabled } };
    setPkgs(updated);
    onChange?.(Object.values(updated).filter(p => p.enabled));
  };

  const addFeature = (pkgName, feature) => {
    const current = pkgs[pkgName].features || [];
    if (current.includes(feature)) return;
    update(pkgName, 'features', [...current, feature]);
  };

  const removeFeature = (pkgName, feature) => {
    update(pkgName, 'features', (pkgs[pkgName].features || []).filter(f => f !== feature));
  };

  const activePkg = pkgs[activeTab];
  const c         = PACKAGE_COLORS[activeTab];

  const enabledPkgNames = PACKAGE_NAMES.filter(n => pkgs[n].enabled);

  return (
    <div style={{ fontFamily:"'Sora',sans-serif", color:'#F0EDE8' }}>
      <style>{STYLES}</style>

      {/* Enable / disable packages */}
      <div style={{ marginBottom:16 }}>
        <p style={{ fontSize:12, color:'#777', marginBottom:10 }}>Enable Packages</p>
        {PACKAGE_NAMES.map(name => {
          const col = PACKAGE_COLORS[name];
          return (
            <div key={name} className="pkg-toggle" onClick={() => togglePkg(name)}>
              <div className={`pkg-check ${pkgs[name].enabled ? 'on' : ''}`}>
                {pkgs[name].enabled ? '✓' : ''}
              </div>
              <span style={{ fontSize:16 }}>{col.icon}</span>
              <span style={{ fontSize:13, fontWeight:600, color: pkgs[name].enabled ? col.text : '#555' }}>
                {name}
              </span>
              {name === 'Basic' && <span style={{ fontSize:10, color:'#444', marginLeft:4 }}>(required)</span>}
            </div>
          );
        })}
      </div>

      {/* Tab switcher — only enabled packages */}
      <div style={{ display:'flex', background:'#0A0A0D', borderRadius:12, overflow:'hidden', border:'1px solid #1e1e2e', marginBottom:16 }}>
        {enabledPkgNames.map(name => {
          const col = PACKAGE_COLORS[name];
          return (
            <button key={name} className={`pkg-builder-tab ${activeTab===name?'active':''}`}
              style={{ '--c': col.text }}
              onClick={() => setActiveTab(name)}>
              {col.icon} {name}
            </button>
          );
        })}
      </div>

      {/* Package editor */}
      <div style={{ background:`rgba(${activeTab==='Basic'?'168,224,99':activeTab==='Standard'?'0,198,255':'255,215,0'},0.05)`, border:`1px solid ${c.border}33`, borderRadius:16, padding:16 }}>
        <p style={{ fontSize:13, fontWeight:700, color:c.text, marginBottom:14 }}>{c.icon} {activeTab} Package</p>

        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {/* Package title */}
          <div>
            <label style={{ fontSize:11, color:'#666', display:'block', marginBottom:5 }}>Package Title *</label>
            <input className="pkg-input" placeholder={`e.g. ${DEFAULT_PACKAGES[activeTab].title}`}
              value={activePkg.title} onChange={e => update(activeTab, 'title', e.target.value)}/>
          </div>

          {/* Description */}
          <div>
            <label style={{ fontSize:11, color:'#666', display:'block', marginBottom:5 }}>Short Description *</label>
            <textarea className="pkg-input" rows={2} style={{ resize:'none' }}
              placeholder={DEFAULT_PACKAGES[activeTab].description}
              value={activePkg.description} onChange={e => update(activeTab, 'description', e.target.value)}/>
          </div>

          {/* Price + Delivery */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
            <div>
              <label style={{ fontSize:11, color:'#666', display:'block', marginBottom:5 }}>Price (Rs) *</label>
              <input className="pkg-input" type="number" placeholder="1500"
                value={activePkg.price} onChange={e => update(activeTab, 'price', parseInt(e.target.value)||0)}/>
            </div>
            <div>
              <label style={{ fontSize:11, color:'#666', display:'block', marginBottom:5 }}>Delivery *</label>
              <select className="pkg-input" value={activePkg.delivery} onChange={e => update(activeTab, 'delivery', e.target.value)}>
                {['1 day','2 days','3 days','5 days','7 days','10 days','14 days','21 days','30 days'].map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Revisions */}
          <div>
            <label style={{ fontSize:11, color:'#666', display:'block', marginBottom:5 }}>Revisions</label>
            <select className="pkg-input" value={activePkg.revisions}
              onChange={e => update(activeTab, 'revisions', parseInt(e.target.value))}>
              {[1,2,3,5,10,-1].map(n => (
                <option key={n} value={n}>{n === -1 ? 'Unlimited' : n}</option>
              ))}
            </select>
          </div>

          {/* Features */}
          <div>
            <label style={{ fontSize:11, color:'#666', display:'block', marginBottom:8 }}>Included Features</label>

            {/* Current features */}
            {activePkg.features?.length > 0 && (
              <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:10 }}>
                {activePkg.features.map(f => (
                  <span key={f} className="feature-tag">
                    {f}
                    <button onClick={() => removeFeature(activeTab, f)}>×</button>
                  </span>
                ))}
              </div>
            )}

            {/* Add custom feature */}
            <div style={{ display:'flex', gap:8, marginBottom:10 }}>
              <input className="pkg-input" placeholder="Add a feature..."
                value={newFeature} onChange={e => setNewFeature(e.target.value)}
                onKeyDown={e => { if (e.key==='Enter' && newFeature.trim()) { addFeature(activeTab, newFeature.trim()); setNewFeature(''); }}}/>
              <button onClick={() => { if (newFeature.trim()) { addFeature(activeTab, newFeature.trim()); setNewFeature(''); }}}
                style={{ background:'linear-gradient(135deg,#FF6B35,#FF3D00)', color:'white', border:'none', padding:'9px 14px', borderRadius:10, cursor:'pointer', fontFamily:"'Sora',sans-serif", fontWeight:600, flexShrink:0 }}>
                +
              </button>
            </div>

            {/* Suggested features */}
            <p style={{ fontSize:10, color:'#444', marginBottom:6 }}>Quick add:</p>
            <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
              {suggestions.filter(s => !activePkg.features?.includes(s)).map(s => (
                <button key={s} onClick={() => addFeature(activeTab, s)}
                  style={{ background:'#1a1a24', border:'1px solid #2a2a3a', color:'#666', padding:'4px 10px', borderRadius:20, cursor:'pointer', fontFamily:"'Sora',sans-serif", fontSize:11, transition:'all 0.15s' }}>
                  + {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Package prices summary */}
      <div style={{ display:'flex', gap:8, marginTop:12 }}>
        {enabledPkgNames.map(name => {
          const col = PACKAGE_COLORS[name];
          return (
            <div key={name} style={{ flex:1, background:'#0A0A0D', border:`1px solid ${col.border}33`, borderRadius:10, padding:'8px 10px', textAlign:'center' }}>
              <p style={{ fontSize:10, color:'#555', marginBottom:2 }}>{col.icon} {name}</p>
              <p style={{ fontSize:14, fontWeight:800, color:col.text }}>Rs {pkgs[name].price?.toLocaleString()}</p>
              <p style={{ fontSize:10, color:'#444' }}>{pkgs[name].delivery}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
