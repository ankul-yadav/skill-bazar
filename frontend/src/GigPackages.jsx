import { useState } from 'react';

const PACKAGE_COLORS = {
  Basic:    { bg: 'rgba(168,224,99,0.08)',  border: '#A8E063', text: '#A8E063',  icon: '🥉' },
  Standard: { bg: 'rgba(0,198,255,0.08)',   border: '#00C6FF', text: '#00C6FF',  icon: '🥈' },
  Premium:  { bg: 'rgba(255,215,0,0.08)',   border: '#FFD700', text: '#FFD700',  icon: '🥇' },
};

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
  .pkg-tab { flex:1; background:none; border:none; cursor:pointer; font-family:'Sora',sans-serif; font-size:12px; font-weight:600; padding:10px 6px; border-bottom:2px solid transparent; transition:all 0.2s; color:#555; text-align:center; }
  .pkg-tab.active { border-bottom-color:var(--pkg-color); color:var(--pkg-color); }
  .feature-row { display:flex; align-items:center; gap:8px; padding:7px 0; border-bottom:1px solid #1a1a24; font-size:13px; }
  .feature-row:last-child { border-bottom:none; }
  .check { color:#38ef7d; font-size:14px; flex-shrink:0; }
  .cross { color:#444;    font-size:14px; flex-shrink:0; }
  .compare-table { width:100%; border-collapse:collapse; font-size:12px; }
  .compare-table th { padding:10px 8px; text-align:center; font-weight:700; border-bottom:1px solid #1e1e2e; }
  .compare-table td { padding:9px 8px; text-align:center; border-bottom:1px solid #1a1a24; color:#aaa; }
  .compare-table tr:last-child td { border-bottom:none; }
  .compare-table .feature-name { text-align:left; color:#E8E4DF; }
  .btn-order { width:100%; padding:13px; border:none; border-radius:12px; cursor:pointer; font-family:'Sora',sans-serif; font-size:14px; font-weight:700; transition:all 0.2s; }
  .btn-order:hover { transform:scale(1.01); opacity:0.92; }
`;

/**
 * GigPackages
 *
 * Props:
 *   packages     — array of { name, title, description, price, delivery, revisions, features }
 *   onSelectPackage(pkg) — called when buyer clicks "Order"
 *   selectedPackage      — currently selected package name
 */
export default function GigPackages({ packages = [], onSelectPackage, selectedPackage }) {
  const [activeTab,    setActiveTab]    = useState(packages[0]?.name || 'Basic');
  const [showCompare,  setShowCompare]  = useState(false);

  if (!packages || packages.length === 0) return null;

  const activePkg = packages.find(p => p.name === activeTab) || packages[0];
  const colors    = PACKAGE_COLORS[activeTab] || PACKAGE_COLORS.Basic;

  // Collect all unique features across all packages for comparison table
  const allFeatures = [...new Set(packages.flatMap(p => p.features || []))];

  return (
    <div style={{ fontFamily:"'Sora',sans-serif", color:'#F0EDE8' }}>
      <style>{STYLES}</style>

      {/* Tab switcher */}
      <div style={{ display:'flex', background:'#0A0A0D', borderRadius:14, overflow:'hidden', border:'1px solid #1e1e2e', marginBottom:16 }}>
        {packages.map(pkg => {
          const c = PACKAGE_COLORS[pkg.name] || PACKAGE_COLORS.Basic;
          return (
            <button
              key={pkg.name}
              className={`pkg-tab ${activeTab === pkg.name ? 'active' : ''}`}
              style={{ '--pkg-color': c.text }}
              onClick={() => setActiveTab(pkg.name)}>
              <div style={{ fontSize:16, marginBottom:2 }}>{c.icon}</div>
              {pkg.name}
            </button>
          );
        })}
      </div>

      {/* Active package card */}
      <div style={{ background: colors.bg, border:`1px solid ${colors.border}44`, borderRadius:16, padding:18, marginBottom:12, transition:'all 0.3s' }}>

        {/* Package header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
              <span style={{ fontSize:18 }}>{colors.icon}</span>
              <span style={{ fontSize:15, fontWeight:800, color: colors.text }}>{activePkg.name}</span>
            </div>
            <p style={{ fontSize:13, fontWeight:600, color:'#E8E4DF', marginBottom:4 }}>{activePkg.title}</p>
            <p style={{ fontSize:12, color:'#888', lineHeight:1.5 }}>{activePkg.description}</p>
          </div>
          <div style={{ textAlign:'right', flexShrink:0, marginLeft:12 }}>
            <p style={{ fontSize:11, color:'#555', marginBottom:2 }}>Starting at</p>
            <p style={{ fontSize:26, fontWeight:800, color: colors.text }}>
              Rs {activePkg.price?.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Delivery + Revisions */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:14 }}>
          {[
            ['⏱️ Delivery', activePkg.delivery],
            ['🔄 Revisions', activePkg.revisions === -1 ? 'Unlimited' : activePkg.revisions],
          ].map(([label, value]) => (
            <div key={label} style={{ background:'rgba(0,0,0,0.3)', borderRadius:10, padding:'10px 12px' }}>
              <p style={{ fontSize:10, color:'#666', marginBottom:3 }}>{label}</p>
              <p style={{ fontSize:13, fontWeight:700 }}>{value}</p>
            </div>
          ))}
        </div>

        {/* Features list */}
        {activePkg.features?.length > 0 && (
          <div style={{ marginBottom:16 }}>
            {activePkg.features.map((f, i) => (
              <div key={i} className="feature-row">
                <span className="check">✓</span>
                <span>{f}</span>
              </div>
            ))}
          </div>
        )}

        {/* Order button */}
        <button
          className="btn-order"
          style={{
            background: `linear-gradient(135deg, ${colors.border}, ${colors.border}cc)`,
            color: activeTab === 'Basic' ? '#222' : 'white',
            boxShadow: `0 8px 24px ${colors.border}44`,
          }}
          onClick={() => onSelectPackage?.(activePkg)}>
          {selectedPackage === activePkg.name
            ? `✓ ${activePkg.name} Selected`
            : `Order ${activePkg.name} — Rs ${activePkg.price?.toLocaleString()}`}
        </button>
      </div>

      {/* Compare packages toggle */}
      {packages.length > 1 && (
        <button
          onClick={() => setShowCompare(!showCompare)}
          style={{ background:'none', border:'none', color:'#FF6B35', cursor:'pointer', fontFamily:"'Sora',sans-serif", fontSize:12, fontWeight:600, width:'100%', padding:'6px 0', marginBottom:showCompare?12:0 }}>
          {showCompare ? '▲ Hide Comparison' : '▼ Compare All Packages'}
        </button>
      )}

      {/* Comparison table */}
      {showCompare && packages.length > 1 && (
        <div style={{ background:'#13131A', border:'1px solid #1e1e2e', borderRadius:14, overflow:'hidden', marginBottom:12 }}>
          <table className="compare-table">
            <thead>
              <tr style={{ background:'#0A0A0D' }}>
                <th style={{ textAlign:'left', padding:'12px 12px', color:'#555' }}>Features</th>
                {packages.map(pkg => (
                  <th key={pkg.name} style={{ color: PACKAGE_COLORS[pkg.name]?.text }}>
                    {PACKAGE_COLORS[pkg.name]?.icon} {pkg.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* Price row */}
              <tr>
                <td className="feature-name" style={{ paddingLeft:12, fontWeight:600 }}>Price</td>
                {packages.map(pkg => (
                  <td key={pkg.name} style={{ fontWeight:700, color: PACKAGE_COLORS[pkg.name]?.text }}>
                    Rs {pkg.price?.toLocaleString()}
                  </td>
                ))}
              </tr>
              {/* Delivery row */}
              <tr>
                <td className="feature-name" style={{ paddingLeft:12 }}>Delivery</td>
                {packages.map(pkg => <td key={pkg.name}>{pkg.delivery}</td>)}
              </tr>
              {/* Revisions row */}
              <tr>
                <td className="feature-name" style={{ paddingLeft:12 }}>Revisions</td>
                {packages.map(pkg => (
                  <td key={pkg.name}>{pkg.revisions === -1 ? '∞' : pkg.revisions}</td>
                ))}
              </tr>
              {/* Feature rows */}
              {allFeatures.map(feature => (
                <tr key={feature}>
                  <td className="feature-name" style={{ paddingLeft:12 }}>{feature}</td>
                  {packages.map(pkg => (
                    <td key={pkg.name}>
                      {pkg.features?.includes(feature)
                        ? <span className="check">✓</span>
                        : <span className="cross">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
