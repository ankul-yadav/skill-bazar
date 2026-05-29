import { useState } from 'react';

const PACKAGE_COLORS = {
  Basic:    { bg:'rgba(168,224,99,0.06)',  border:'#A8E063', text:'#A8E063', icon:'🥉' },
  Standard: { bg:'rgba(0,198,255,0.06)',   border:'#00C6FF', text:'#00C6FF', icon:'🥈' },
  Premium:  { bg:'rgba(255,215,0,0.06)',   border:'#FFD700', text:'#FFD700', icon:'🥇' },
};

/**
 * PackageSelector — compact package chooser for cart/checkout
 *
 * Props:
 *   packages        — array of package objects
 *   selected        — currently selected package name
 *   onSelect(name)  — callback
 */
export default function PackageSelector({ packages = [], selected, onSelect }) {
  if (!packages || packages.length === 0) return null;

  return (
    <div style={{ fontFamily:"'Sora',sans-serif" }}>
      <p style={{ fontSize:12, color:'#777', marginBottom:10 }}>Select Package</p>
      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
        {packages.map(pkg => {
          const c        = PACKAGE_COLORS[pkg.name] || PACKAGE_COLORS.Basic;
          const isActive = selected === pkg.name;

          return (
            <div
              key={pkg.name}
              onClick={() => onSelect(pkg.name)}
              style={{
                background:    isActive ? c.bg : '#0A0A0D',
                border:        `1px solid ${isActive ? c.border : '#2a2a3a'}`,
                borderRadius:  12,
                padding:       '12px 14px',
                cursor:        'pointer',
                transition:    'all 0.2s',
                display:       'flex',
                alignItems:    'center',
                gap:           12,
              }}>

              {/* Radio */}
              <div style={{
                width: 18, height: 18, borderRadius:'50%',
                border: `2px solid ${isActive ? c.border : '#444'}`,
                background: isActive ? c.border : 'none',
                display:'flex', alignItems:'center', justifyContent:'center',
                flexShrink: 0, transition:'all 0.2s',
              }}>
                {isActive && <div style={{ width:6, height:6, borderRadius:'50%', background:'#0A0A0D' }}/>}
              </div>

              {/* Icon + Name */}
              <div style={{ flex:1 }}>
                <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:2 }}>
                  <span style={{ fontSize:14 }}>{c.icon}</span>
                  <span style={{ fontSize:13, fontWeight:700, color: isActive ? c.text : '#aaa' }}>{pkg.name}</span>
                  <span style={{ fontSize:11, color:'#555', marginLeft:4 }}>{pkg.title}</span>
                </div>
                <div style={{ display:'flex', gap:12 }}>
                  <span style={{ fontSize:11, color:'#555' }}>⏱️ {pkg.delivery}</span>
                  <span style={{ fontSize:11, color:'#555' }}>🔄 {pkg.revisions === -1 ? '∞' : pkg.revisions} revisions</span>
                </div>
              </div>

              {/* Price */}
              <span style={{ fontSize:16, fontWeight:800, color: isActive ? c.text : '#aaa', flexShrink:0 }}>
                Rs {pkg.price?.toLocaleString()}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
