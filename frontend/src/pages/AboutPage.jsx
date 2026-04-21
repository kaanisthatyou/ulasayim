import React from 'react';

const FEATURES = [
  { icon: '🤖', title: 'Yapay Zeka Destekli', desc: 'Groq AI ile doğal dil anlama — sadece ne istediğinizi yazın.' },
  { icon: '🗺️', title: '3D Canlı Harita', desc: 'MapLibre + Three.js ile gerçek zamanlı 3D araç takibi.' },
  { icon: '🚌', title: 'Çoklu Ulaşım', desc: 'Metro, otobüs, metrobüs ve taksi entegrasyonu.' },
  { icon: '🌍', title: '8 Dil Desteği', desc: 'Türkçe, İngilizce, Arapça, Rusça ve daha fazlası.' },
  { icon: '🔒', title: 'Güvenli Hesap', desc: 'JWT ile korunan hesap sistemi ve kayıtlı rotalar.' },
  { icon: '📡', title: 'Canlı Veri', desc: 'IETT ve İzmir ESHOT API entegrasyonu.' },
];

export default function AboutPage() {
  return (
    <div style={pageStyle}>
      {/* Hero */}
      <div style={{ textAlign: 'center', maxWidth: 600, marginBottom: 60 }}>
        <div style={{ fontSize: 56, marginBottom: 20 }}>🚌</div>
        <h1 style={{
          fontSize: 40, fontWeight: 900, margin: '0 0 16px',
          background: 'linear-gradient(135deg, #58a6ff, #a371f7, #ff8800)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          lineHeight: 1.15
        }}>Ulaşayım</h1>
        <p style={{ fontSize: 17, color: '#8b949e', lineHeight: 1.7, margin: 0 }}>
          Türkiye geneli akıllı toplu taşıma rota planlama uygulaması.
          Yapay zeka destekli arama ile şehrin nabzını hissedin.
        </p>
      </div>

      {/* Features grid */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: 20, maxWidth: 920, width: '100%', marginBottom: 60
      }}>
        {FEATURES.map(({ icon, title, desc }) => (
          <div key={title} style={{
            background: 'rgba(22,27,34,0.85)',
            backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: 18, padding: '24px 22px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            transition: 'transform 0.2s, border-color 0.2s'
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.borderColor = 'rgba(88,166,255,0.25)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'; }}
          >
            <div style={{ fontSize: 32, marginBottom: 14 }}>{icon}</div>
            <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, color: '#e6edf3' }}>{title}</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#8b949e', lineHeight: 1.6 }}>{desc}</p>
          </div>
        ))}
      </div>

      {/* Tech stack */}
      <div style={{
        maxWidth: 920, width: '100%',
        background: 'rgba(22,27,34,0.85)',
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: 20, padding: '32px 36px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
      }}>
        <h2 style={{ margin: '0 0 24px', fontSize: 18, fontWeight: 700, color: '#e6edf3' }}>
          🛠️ Teknoloji Stack'i
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {[
            ['Frontend', 'React 18 + Vite + Zustand'],
            ['Harita', 'MapLibre GL + Three.js (3D)'],
            ['Backend', 'Node.js + Express 5'],
            ['Veritabanı', 'PostgreSQL (Railway)'],
            ['AI', 'Groq API (LLaMA 3.3)'],
            ['Auth', 'JWT + bcrypt'],
            ['i18n', '8 Dil (react-i18next)'],
            ['Transit API', 'IETT + İzmir ESHOT'],
          ].map(([key, val]) => (
            <div key={key} style={{
              display: 'flex', flexDirection: 'column', gap: 4,
              padding: '12px 14px', background: 'rgba(255,255,255,0.04)',
              borderRadius: 10, border: '1px solid rgba(255,255,255,0.05)'
            }}>
              <span style={{ fontSize: 11, color: '#6e7681', fontWeight: 600, letterSpacing: 0.4 }}>{key.toUpperCase()}</span>
              <span style={{ fontSize: 13, color: '#c9d1d9' }}>{val}</span>
            </div>
          ))}
        </div>
      </div>

      <p style={{ marginTop: 48, color: '#484f58', fontSize: 13 }}>
        Made with ❤️ in Türkiye — {new Date().getFullYear()}
      </p>
    </div>
  );
}

const pageStyle = {
  minHeight: '100vh',
  display: 'flex', flexDirection: 'column', alignItems: 'center',
  background: 'linear-gradient(160deg, #0d1117 0%, #161b22 100%)',
  padding: '80px 16px 60px', color: '#e6edf3'
};
