import React from 'react';

// Fixed positions keep the sky still when a form or the journal updates.
const stars = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 73.31) % 400, y: (i * 37.63) % 133, r: 0.35 + (i % 5) * 0.15,
}));

export function NightSky() {
  return <svg className="night-sky" viewBox="0 0 400 225" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="dusk" x2="0" y2="1">
        <stop stopColor="#0c1c31"/><stop offset=".44" stopColor="#265467"/>
        <stop offset=".72" stopColor="#e0a37c"/><stop offset="1" stopColor="#192f38"/>
      </linearGradient>
      <radialGradient id="halo">
        <stop stopColor="#ffe7ab" stopOpacity=".78"/><stop offset=".36" stopColor="#eabba3" stopOpacity=".26"/>
        <stop offset="1" stopColor="#fbb67c" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id="lake" x2="0" y2="1">
        <stop stopColor="#d2a382"/><stop offset=".37" stopColor="#466374"/><stop offset="1" stopColor="#10242c"/>
      </linearGradient>
      <path id="gleam" d="M0-7Q.6-.6 5 0Q.6.6 0 7Q-.6.6-5 0Q-.6-.6 0-7" fill="#fff3c6"/>
    </defs>
    <path fill="url(#dusk)" d="M0 0h400v225H0z"/>
    <circle cx="318" cy="85" r="118" fill="url(#halo)"/>
    {stars.map(({x,y,r},i)=><circle key={i} cx={x} cy={y} r={r} fill="#fff6d8" opacity={0.4+i%4*.16}/>)}
    <g fill="none" stroke="#ffe0a6" strokeWidth=".65">
      <circle cx="318" cy="78" r="55" opacity=".58"/>
      <circle cx="318" cy="78" r="61" strokeDasharray="1 5" opacity=".72"/>
      <ellipse cx="318" cy="78" rx="90" ry="25" transform="rotate(-32 318 78)" opacity=".55"/>
    </g>
    <path fill="#fff0bd" d="M325 43a36 36 0 1 0 27 46 32 32 0 0 1-27-46Z"/>
    <use href="#gleam" x="331" y="65"/><use href="#gleam" x="263" y="78"/>
    <use href="#gleam" x="318" y="23"/><use href="#gleam" x="375" y="97"/>
    <path fill="#636074" d="M0 120L178 84 229 138 258 115 277 129 288 125 311 148 343 127 351 132 400 79V170H0Z"/>
    <path fill="#a48484" d="M258 115l-21 34 21-16 13 3-4-10 10 3ZM343 127l-12 23 17-11 3-7Z"/>
    <path fill="#324859" d="M0 145L202 108 243 145 259 140 289 158 333 158 366 123 371 127 400 101V170H0Z"/>
    <path fill="url(#lake)" d="M0 158h400v67H0z"/>
    {Array.from({ length: 32 },(_,i)=><path key={i} d={`M${300+14*Math.sin(i*9)} ${159+i*1.9}h${9+i%7*4}`} stroke="#ffdfaa" opacity={.8-i*.024} strokeWidth=".9"/>)}
    <path fill="#163340" d="M0 92l146 11 84 35 17 17 48 10-85 5L0 185ZM400 129l-39 24-22 8 61 5Z"/>
    <path fill="#10242c" d="M0 143l142-8 61 29 28 9 46 7-24 8 91 37H0ZM400 149l-21 16-33 10 28 2-65 33-10 15h101Z"/>
    {[199,209,221,233,238,371,383,390,398].map((x,i)=><path key={x} fill="#10242c" transform={`translate(${x} ${i<5?176:175}) scale(${.5+(i*7%5)*.24})`} d="M0-42l-5 17 3-2-6 13 4-2-6 14H-1V5H1V-2H10L4-16l4 2-6-13 3 2Z"/>)}
  </svg>;
}

export function CardBack() {
  return <svg viewBox="0 0 120 190" className="engraving" aria-hidden="true" fill="none" stroke="currentColor">
    <rect x="5" y="5" width="110" height="180" rx="7"/>
    <path d="M10 26Q26 26 26 10H94Q94 26 110 26V164Q94 164 94 180H26Q26 164 10 164Z" opacity=".6"/>
    <ellipse cx="60" cy="95" rx="43" ry="69" strokeDasharray="1 3"/>
    <path d="M60 16 106 95 60 174 14 95Z" opacity=".7"/>
    {Array.from({ length: 36 },(_,i)=><path key={i} transform={`rotate(${i*10} 60 95)`} d={i%3?'M60 63v-5':'M60 63V52'}/>)}
    <circle cx="60" cy="95" r="29"/>
    <path fill="currentColor" d="M64 76a20 20 0 1 0 15 26A18 18 0 0 1 64 76ZM68 83l2 6 5 2-5 1-2 7-2-7-5-1 5-2Z"/>
    {[34,156].map(y=><path key={y} transform={`translate(60 ${y})`} d="M0-9 3-3 9 0 3 3 0 9-3 3-9 0-3-3Z" fill="currentColor"/>)}
  </svg>;
}
