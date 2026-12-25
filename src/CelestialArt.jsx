import React from 'react';

// Small line engravings for the daily reading and the three section headers.
export default function CelestialArt({ kind = 'home' }) {
  return <svg className="celestial-art" viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="currentColor">
    <circle cx="60" cy="60" r="52" opacity=".32" />
    <circle cx="60" cy="60" r="47" strokeDasharray="1 5.15" opacity=".65" />
    {Array.from({ length: 12 }, (_, i) =>
      <path key={i} d="M60 4v9" transform={`rotate(${i * 30} 60 60)`} opacity=".55" />)}
    {kind === 'world' ? <>
      <circle cx="60" cy="60" r="29" fill="#284743" />
      <ellipse cx="60" cy="60" rx="48" ry="12" transform="rotate(-32 60 60)" />
      <circle cx="95" cy="31" r="4" fill="currentColor" />
    </> : kind === 'more' ? <>
      <circle cx="60" cy="60" r="33" />
      <path d="M60 19 68 52 101 60 68 68 60 101 52 68 19 60 52 52Z" fill="#264943"/>
      <path d="m60 19 8 33-8 8-8 8 8 33V19" fill="currentColor"/>
    </> : <>
      {[ -15, 12 ].map(angle => <g key={angle} transform={`rotate(${angle} 60 89)`}>
        <rect x="38" y="24" width="44" height="70" rx="5" fill="#183734"/>
        <rect x="42" y="28" width="36" height="62" rx="3" opacity=".6"/>
        <path d="M60 34v9m-4-4h8M60 75v9m-4-5h8"/>
        <path d="M63 47a12 12 0 1 0 8 17 11 11 0 0 1-8-17Z" fill="currentColor"/>
        <path d="m68 49 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="currentColor"/>
      </g>)}
    </>}
    <path d="m98 68 2 7 6 2-6 2-2 7-2-7-6-2 6-2ZM20 36l1 5 5 1-5 1-1 5-1-5-5-1 5-1Z" fill="currentColor"/>
  </svg>;
}
