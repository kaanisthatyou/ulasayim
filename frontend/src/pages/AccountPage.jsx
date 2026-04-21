import React, { useState } from 'react';
import { useAuthStore } from '../store/authStore.js';
import { useNavigate } from 'react-router-dom';

const Input = ({ label, type = 'text', value, onChange, placeholder }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
    <label style={{ fontSize: 12, fontWeight: 600, color: '#8b949e', letterSpacing: 0.5 }}>
      {label.toUpperCase()}
    </label>
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 10, padding: '11px 14px', color: '#e6edf3', fontSize: 14,
        outline: 'none', transition: 'border-color 0.2s',
        fontFamily: 'inherit'
      }}
      onFocus={e => e.target.style.borderColor = 'rgba(88,166,255,0.5)'}
      onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
    />
  </div>
);

export default function AccountPage() {
  const { user, isLoading, error, login, register, logout, clearError } = useAuthStore();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    if (mode === 'login') {
      await login(email, password);
    } else {
      await register(email, password);
    }
    // check store after async
    const newState = useAuthStore.getState();
    if (newState.token && !newState.error) {
      setDone(true);
      setTimeout(() => navigate('/'), 1200);
    }
  };

  // ── Giriş yapılmış durum ────────────────────────────────────────────────────
  if (user) {
    return (
      <div style={pageStyle}>
        <div style={cardStyle}>
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div style={{
              width: 72, height: 72, borderRadius: '50%',
              background: 'linear-gradient(135deg, #58a6ff, #a371f7)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 30, margin: '0 auto 16px', boxShadow: '0 8px 32px rgba(88,166,255,0.3)'
            }}>👤</div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>Hoş geldin!</h2>
            <p style={{ color: '#58a6ff', margin: '6px 0 0', fontSize: 14 }}>{user.email}</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 28 }}>
            <InfoRow label="E-posta" value={user.email} />
            <InfoRow label="Dil" value={user.lang?.toUpperCase() || 'TR'} />
            <InfoRow label="Üyelik" value={user.created_at ? new Date(user.created_at).toLocaleDateString('tr-TR') : '—'} />
          </div>

          <button
            onClick={() => { logout(); navigate('/'); }}
            style={dangerBtnStyle}
          >🚪 Çıkış Yap</button>
        </div>
      </div>
    );
  }

  // ── Auth Form ────────────────────────────────────────────────────────────────
  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <span style={{ fontSize: 40 }}>🔐</span>
          <h1 style={{ margin: '12px 0 6px', fontSize: 24, fontWeight: 800 }}>
            {mode === 'login' ? 'Giriş Yap' : 'Hesap Oluştur'}
          </h1>
          <p style={{ color: '#8b949e', fontSize: 13, margin: 0 }}>
            {mode === 'login' ? 'Rotalarına devam et' : 'Ulaşayım\'a katıl'}
          </p>
        </div>

        {/* Mode toggle */}
        <div style={{
          display: 'flex', gap: 0, background: 'rgba(255,255,255,0.05)',
          borderRadius: 10, padding: 4, marginBottom: 28
        }}>
          {['login', 'register'].map(m => (
            <button
              key={m}
              onClick={() => { setMode(m); clearError(); }}
              style={{
                flex: 1, padding: '8px 0', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontSize: 13, fontWeight: 600, transition: 'all 0.2s',
                background: mode === m ? 'rgba(88,166,255,0.2)' : 'transparent',
                color: mode === m ? '#58a6ff' : '#8b949e',
              }}
            >{m === 'login' ? 'Giriş' : 'Kayıt Ol'}</button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div style={{
            background: 'rgba(220,38,38,0.12)', border: '1px solid rgba(220,38,38,0.3)',
            borderRadius: 10, padding: '10px 14px', marginBottom: 20,
            color: '#f87171', fontSize: 13
          }}>⚠️ {error}</div>
        )}

        {done && (
          <div style={{
            background: 'rgba(0,230,118,0.1)', border: '1px solid rgba(0,230,118,0.3)',
            borderRadius: 10, padding: '10px 14px', marginBottom: 20,
            color: '#00e676', fontSize: 13
          }}>✅ Başarılı! Yönlendiriliyor...</div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Input label="E-posta" type="email" value={email} onChange={setEmail} placeholder="ornek@mail.com" />
          <Input label="Şifre" type="password" value={password} onChange={setPassword} placeholder="En az 8 karakter" />

          <button
            type="submit"
            disabled={isLoading}
            style={{
              padding: '13px', borderRadius: 12, border: 'none', cursor: 'pointer',
              fontSize: 15, fontWeight: 700, marginTop: 6,
              background: isLoading
                ? 'rgba(88,166,255,0.3)'
                : 'linear-gradient(135deg, #58a6ff, #a371f7)',
              color: '#fff', transition: 'opacity 0.2s',
              boxShadow: isLoading ? 'none' : '0 8px 24px rgba(88,166,255,0.3)'
            }}
          >
            {isLoading ? '⏳ Bekleniyor...' : (mode === 'login' ? '→ Giriş Yap' : '→ Hesap Oluştur')}
          </button>
        </form>
      </div>
    </div>
  );
}

const InfoRow = ({ label, value }) => (
  <div style={{
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '10px 14px', background: 'rgba(255,255,255,0.04)',
    borderRadius: 10, border: '1px solid rgba(255,255,255,0.06)'
  }}>
    <span style={{ fontSize: 12, color: '#8b949e', fontWeight: 600 }}>{label}</span>
    <span style={{ fontSize: 13, color: '#e6edf3' }}>{value}</span>
  </div>
);

const pageStyle = {
  minHeight: '100vh', paddingTop: 80,
  display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
  background: 'linear-gradient(160deg, #0d1117 0%, #161b22 100%)',
  padding: '80px 16px 40px'
};

const cardStyle = {
  width: '100%', maxWidth: 420,
  background: 'rgba(22,27,34,0.9)',
  backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 24, padding: '36px 32px',
  boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
  color: '#e6edf3'
};

const dangerBtnStyle = {
  width: '100%', padding: '13px', borderRadius: 12, border: 'none', cursor: 'pointer',
  fontSize: 14, fontWeight: 700,
  background: 'rgba(220,38,38,0.12)', color: '#f87171',
  border: '1px solid rgba(220,38,38,0.25)', transition: 'background 0.2s'
};
