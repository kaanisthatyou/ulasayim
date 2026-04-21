import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore.js';

const NAV_ITEMS = [
  { to: '/',        label: 'Harita',   icon: '🗺️' },
  { to: '/route',   label: 'Rota Bul', icon: '🔍' },
  { to: '/account', label: 'Hesap',    icon: '👤' },
  { to: '/about',   label: 'Hakkımızda', icon: 'ℹ️' },
];

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/account'); };

  return (
    <>
      {/* Desktop / top bar */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        height: 56,
        background: 'rgba(13,17,23,0.85)',
        backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        display: 'flex', alignItems: 'center',
        padding: '0 24px', gap: 8,
        boxShadow: '0 4px 24px rgba(0,0,0,0.4)'
      }}>
        {/* Logo */}
        <div
          onClick={() => navigate('/')}
          style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginRight: 24, userSelect: 'none' }}
        >
          <span style={{ fontSize: 22 }}>🚌</span>
          <span style={{
            fontWeight: 800, fontSize: 17, letterSpacing: -0.3,
            background: 'linear-gradient(135deg, #58a6ff, #a371f7)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
          }}>Ulaşayım</span>
        </div>

        {/* Nav links — desktop */}
        <div style={{ display: 'flex', gap: 4, flex: 1 }}>
          {NAV_ITEMS.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 14px',
                borderRadius: 10,
                fontSize: 13, fontWeight: 500, textDecoration: 'none',
                color: isActive ? '#fff' : '#8b949e',
                background: isActive ? 'rgba(88,166,255,0.12)' : 'transparent',
                border: isActive ? '1px solid rgba(88,166,255,0.25)' : '1px solid transparent',
                transition: 'all 0.15s ease'
              })}
            >
              <span>{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}
        </div>

        {/* Auth area */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {user ? (
            <>
              <span style={{ fontSize: 12, color: '#8b949e' }}>{user.email}</span>
              <button
                onClick={handleLogout}
                style={{
                  padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                  background: 'rgba(220,38,38,0.15)', color: '#f87171',
                  border: '1px solid rgba(220,38,38,0.3)', cursor: 'pointer'
                }}
              >Çıkış</button>
            </>
          ) : (
            <NavLink to="/account" style={{ textDecoration: 'none' }}>
              <button style={{
                padding: '6px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                background: 'linear-gradient(135deg, #58a6ff, #a371f7)',
                color: '#fff', border: 'none', cursor: 'pointer'
              }}>Giriş Yap</button>
            </NavLink>
          )}
        </div>
      </nav>
    </>
  );
}
