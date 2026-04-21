import React from 'react';
import TransitMap from '../components/Map.jsx';

export default function Home() {
  return (
    <div style={{ width: '100vw', height: '100vh', paddingTop: 56, boxSizing: 'border-box', overflow: 'hidden' }}>
      <div style={{ width: '100%', height: '100%', position: 'relative' }}>
        <TransitMap />
      </div>
    </div>
  );
}
