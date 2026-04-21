import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { useMapStore } from '../store/mapStore.js';

const SUGGESTIONS = [
  "Kadıköy'den Beşiktaş'a metro ile",
  "Taksim'den Bakırköy'e otobüs",
  "Levent'ten Üsküdar'a en hızlı yol",
  "Atatürk Havalimanı'na nasıl giderim?",
];

export default function RoutePage() {
  const [query, setQuery]     = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState(null);
  const [error, setError]     = useState('');
  const navigate = useNavigate();

  const handleSearch = async (e) => {
    e?.preventDefault();
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setResult(null);
    setError('');

    try {
      const data = await api.post('/api/route/plan', { query: q });
      setResult(data);
    } catch (err) {
      setError(err.message || 'Bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={pageStyle}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🗺️</div>
        <h1 style={{ fontSize: 32, fontWeight: 800, margin: '0 0 12px',
          background: 'linear-gradient(135deg, #58a6ff, #a371f7)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
        }}>Rota Bul</h1>
        <p style={{ color: '#8b949e', fontSize: 15, margin: 0, maxWidth: 480, lineHeight: 1.6 }}>
          Kendi kelimelerinizle yazın — yapay zeka en uygun rotayı bulsun
        </p>
      </div>

      {/* Search Card */}
      <div style={cardStyle}>
        <form onSubmit={handleSearch} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ position: 'relative' }}>
            <span style={{
              position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)',
              fontSize: 18, pointerEvents: 'none'
            }}>🔍</span>
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Nereye gitmek istiyorsunuz?"
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '14px 16px 14px 48px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 14, color: '#e6edf3', fontSize: 15,
                outline: 'none', fontFamily: 'inherit'
              }}
              onFocus={e => e.target.style.borderColor = 'rgba(88,166,255,0.5)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
            />
          </div>

          <button
            type="submit"
            disabled={loading || !query.trim()}
            style={{
              padding: '13px', borderRadius: 12, border: 'none', cursor: loading ? 'wait' : 'pointer',
              fontSize: 15, fontWeight: 700,
              background: loading || !query.trim()
                ? 'rgba(88,166,255,0.2)'
                : 'linear-gradient(135deg, #58a6ff, #a371f7)',
              color: '#fff', transition: 'all 0.2s',
              boxShadow: loading ? 'none' : '0 8px 24px rgba(88,166,255,0.25)'
            }}
          >
            {loading ? '⏳ Yapay zeka düşünüyor...' : '→ Rota Bul'}
          </button>
        </form>

        {/* Quick suggestions */}
        <div style={{ marginTop: 20 }}>
          <p style={{ fontSize: 11, color: '#6e7681', fontWeight: 600, letterSpacing: 0.5, marginBottom: 10 }}>
            HIZLI ARAMA
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {SUGGESTIONS.map(s => (
              <button
                key={s}
                onClick={() => setQuery(s)}
                style={{
                  padding: '6px 12px', borderRadius: 20, border: '1px solid rgba(255,255,255,0.1)',
                  background: 'rgba(255,255,255,0.04)', color: '#8b949e',
                  fontSize: 12, cursor: 'pointer', transition: 'all 0.15s'
                }}
                onMouseEnter={e => { e.target.style.borderColor = 'rgba(88,166,255,0.4)'; e.target.style.color = '#58a6ff'; }}
                onMouseLeave={e => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; e.target.style.color = '#8b949e'; }}
              >{s}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{
          ...cardStyle, marginTop: 20,
          background: 'rgba(220,38,38,0.1)', borderColor: 'rgba(220,38,38,0.25)',
          color: '#f87171', fontSize: 14
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* Result */}
      {result && (
        <div style={{ ...cardStyle, marginTop: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <span style={{ fontSize: 20 }}>🤖</span>
            <span style={{ fontWeight: 700, fontSize: 16 }}>Yapay Zeka Önerisi</span>
            {result.confidence && result.confidence < 0.7 && (
              <span style={{
                padding: '2px 10px', borderRadius: 20, fontSize: 11,
                background: 'rgba(234,179,8,0.15)', color: '#fbbf24',
                border: '1px solid rgba(234,179,8,0.3)'
              }}>Düşük Güven</span>
            )}
          </div>

          {/* Route steps */}
          {result.steps && result.steps.map((step, i) => (
            <div key={i} style={{
              display: 'flex', gap: 14, padding: '14px 0',
              borderBottom: i < result.steps.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none'
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                background: getStepColor(step.mode),
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16, boxShadow: `0 4px 12px ${getStepColor(step.mode)}66`
              }}>{getStepIcon(step.mode)}</div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{step.instruction}</div>
                {step.duration && (
                  <div style={{ fontSize: 12, color: '#8b949e' }}>⏱ {step.duration} dakika</div>
                )}
                {step.line && (
                  <div style={{ fontSize: 12, color: '#58a6ff', marginTop: 2 }}>🚌 {step.line}</div>
                )}
              </div>
            </div>
          ))}

          {/* Summary */}
          {result.summary && (
            <div style={{
              marginTop: 16, padding: '14px 16px',
              background: 'rgba(88,166,255,0.08)', borderRadius: 12,
              border: '1px solid rgba(88,166,255,0.15)'
            }}>
              <div style={{ fontSize: 13, color: '#c9d1d9', lineHeight: 1.6 }}>{result.summary}</div>
              <div style={{ display: 'flex', gap: 20, marginTop: 12 }}>
                {result.totalDuration && <Stat label="Toplam Süre" value={`${result.totalDuration} dk`} />}
                {result.city && <Stat label="Şehir" value={result.city} />}
              </div>
            </div>
          )}

          <button
            onClick={() => {
              useMapStore.getState().setSelectedRouteData(result);
              navigate('/');
            }}
            style={{
              marginTop: 16, width: '100%', padding: '11px',
              borderRadius: 10, border: '1px solid rgba(88,166,255,0.25)',
              background: 'rgba(88,166,255,0.08)', color: '#58a6ff',
              fontSize: 13, fontWeight: 600, cursor: 'pointer'
            }}
          >🗺️ Haritada Göster</button>
        </div>
      )}
    </div>
  );
}

const Stat = ({ label, value }) => (
  <div>
    <div style={{ fontSize: 11, color: '#6e7681', marginBottom: 2 }}>{label}</div>
    <div style={{ fontSize: 14, fontWeight: 700, color: '#e6edf3' }}>{value}</div>
  </div>
);

function getStepColor(mode) {
  const colors = { bus: '#007cff', metro: '#ff0055', metrobus: '#ff8800', taxi: '#ffd500', walk: '#00e676', ferry: '#00bcd4' };
  return colors[mode] || '#58a6ff';
}
function getStepIcon(mode) {
  const icons = { bus: '🚌', metro: '🚇', metrobus: '🚎', taxi: '🚕', walk: '🚶', ferry: '⛴️' };
  return icons[mode] || '📍';
}

const pageStyle = {
  minHeight: '100vh', paddingTop: 80, paddingBottom: 60,
  display: 'flex', flexDirection: 'column', alignItems: 'center',
  background: 'linear-gradient(160deg, #0d1117 0%, #161b22 100%)',
  padding: '80px 16px 60px', color: '#e6edf3'
};

const cardStyle = {
  width: '100%', maxWidth: 560,
  background: 'rgba(22,27,34,0.9)',
  backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 20, padding: '28px 28px',
  boxShadow: '0 20px 60px rgba(0,0,0,0.45)'
};
