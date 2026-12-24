import { Shield, Skull, Swords, Zap } from 'lucide-react';
import type { Clip } from '../game/motion';
import type { Team, UnitType } from '../game/units';
import { UNIT_TYPES } from '../game/units';
import type { Tool } from '../game/Game';

export function Brand() {
  return <div className="brand" aria-label="BattleLab">
    <svg viewBox="0 0 86 78" aria-hidden="true" className="crest">
      {[0, 1].map(i => <g key={i} transform={i ? 'translate(86 0) scale(-1 1)' : undefined} stroke="#101f38" strokeWidth="3.7" strokeLinejoin="round">
        <path fill="#e8fcff" d="m13 65 1-8 50-50 17-5-5 17-50 50Z" />
        <path d="m77 6-3 12-48 48-6-4Z" stroke="none" fill="#86acd3" />
        <path fill="#ba5330" d="m13 72-8-8 16-17 9 8Z" />
        <path fill="#ffad17" d="m4 62 6-3 8 8-3 7-10-2ZM10 43l6-4 23 23-6 6-9-12-13-7Z" />
        <path fill="#ffe56a" stroke="none" d="m12 44 3-2 20 20-3 1-8-10-12-6Z" />
      </g>)}
      <path stroke="#0f2038" strokeWidth="5.4" strokeLinejoin="round" fill="#ffbb19" d="M43 9Q31 17 14 17l2 25c2 14 13 24 27 32 14-8 25-18 27-32l2-25Q55 17 43 9Z" />
      <path fill="#ffea72" d="M43 12Q30 20 16 19l5 5 22-6 24 6 3-5Q56 19 43 12Z" />
      <path fill="#368aff" stroke="#132b55" strokeWidth="3" d="M43 20q-9 5-20 6l2 16q1 12 18 22 17-10 18-22l2-16q-11-1-20-6Z" />
      <path fill="#1e50b7" d="M43 22q7 4 18 5l-2 15q-1 11-16 20Z" />
      <path fill="#a2e4ff" d="m26 28 16-5-7 5-7 2 1 11Z" />
      <path fill="#172e5a" d="m43 27 4 11 10 4-10 4-4 11-4-11-10-4 10-4Z" />
      <path fill="#ffdc4e" d="m43 26 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" />
      <path fill="#fffade" d="m43 26 1 14-15 0 10-4Z" />
    </svg>
    <span className="wordmark" data-logo="BATTLELAB" aria-hidden="true">BATTLE<b>LAB</b></span>
  </div>;
}

export function Portrait({ type, team }: { type: UnitType; team: Team }) {
  const i = UNIT_TYPES.indexOf(type);
  return <span className={`portrait ${team}`} aria-hidden="true" style={{ backgroundPosition: `${i % 3 * 50}% ${Math.floor(i / 3) * 25}%` }} />;
}

export function Helm() {
  return <svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor">
    <path d="M4 14C4 7 8 3 14 2l1 8 2-8c7 1 11 6 11 12l-12-3-12 3ZM4 16l10-2v12l-3 3-6-4-1-9Zm2 1 1 3 5 1v-3l-6-1Zm22-1-10-2v12l3 3 6-4Zm-2 1-1 3-5 1v-3Z" fillRule="evenodd" />
    <path d="m14 5 4 1-1 19-1 3-1-3Z" />
  </svg>;
}

export function Flag({ team }: { team: Team }) {
  const blue = team === 'blue';
  return <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <g transform="rotate(-9 16 16)">
      <path d="M6 29V5" stroke="#edf6ff" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M8 6C17 0 19 11 30 6l-1 15c-9 5-13-6-21 0Z" fill={blue ? '#288bff' : '#ff4543'} />
      <path d="M8 15c6-4 9 2 14 1 4 0 5-4 7-6v11c-9 5-13-6-21 0Z" fill={blue ? '#2452de' : '#be1e3d'} />
      <path d="M9 7c7-4 11 4 19 1" stroke={blue ? '#95dbff' : '#ffb38c'} strokeWidth="2.5" strokeLinecap="round" />
      <circle fill="#ffd55c" cx="6" cy="4" r="2.5" />
    </g>
  </svg>;
}

export function VitalIcon({ kind }: { kind: 'hp' | 'energy' }) {
  if (kind === 'hp') return <svg aria-label="Health" viewBox="0 0 28 26" fill="none">
    <path d="M14 24 3 14C-4 5 7-3 14 5c7-8 18 0 11 9Z" fill="#fa3e4f" />
    <path d="m3 14 11 6 10-5-10 9Z" fill="#be2540" />
    <path d="M5 10Q4 5 10 6" stroke="#ffd7cb" strokeWidth="2.5" strokeLinecap="round" />
  </svg>;
  return <Zap aria-label="Stamina" fill="#ffce31" color="#ffdd5c" size={24} strokeWidth={2.5} />;
}

export function PoseArt({ clip }: { clip: Clip }) {
  if (clip === 'block') return <Shield strokeWidth={2.6} fill="currentColor" />;
  if (clip === 'attack') return <Swords strokeWidth={2.7} />;
  if (clip === 'die') return <Skull strokeWidth={2.65} />;
  if (clip === 'hit') return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path fillRule="evenodd" d="m4 2 6 4 2-6 3 6 7-4-3 8 5 2-6 2 3 8-7-4-2 6-3-6-7 3 4-7-6-3 7-1Zm5 6 1 4-3 1 4 1 1 3 1-3 4 1-3-3 2-3-4 2Z" /></svg>;
  const path = {
    idle: 'M9 22l2-8V8h2v6l2 8M6 14l2-6h8l2 6',
    walk: 'm5 14 3-4 5-2-2 6-5 8m5-8 4 2 1 6M13 8l3 4 3 1',
    run: 'm4 10 4-4 6 2-5 6 6 2 2 6M14 8l3 4 4-3M9 14l-4 5-4-1',
    cheer: 'M9 22l2-8V9h2v5l2 8M3 3l3 5 6 2 6-2 3-5',
  }[clip];
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <circle cx={clip === 'run' ? 16 : clip === 'walk' ? 14 : 12} cy="3.4" r="2.73" />
    <path d={path} fill="none" stroke="currentColor" strokeWidth="2.9" strokeLinejoin="round" strokeLinecap="round" />
  </svg>;
}

export function ToolArt({ kind }: { kind: Tool }) {
  return <svg viewBox="0 0 44 44" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'wound' && <g transform="rotate(43 22 22)" stroke="#192c45" strokeWidth="1.9">
      <path fill="#dffaff" d="M17 29V6l5-10 5 10v23Z" />
      <path fill="#81a5ce" d="M22 1v26h4V6Z" stroke="none" />
      <path d="M19 30h6v14h-6z" fill="#9c4835" />
      <path d="M12 28h20l1 5-11-1-11 1zM18 41h8v5h-8Z" fill="#ffc535" />
      <circle cx="22" cy="30" r="3" fill="#ffdf6f" />
    </g>}
    {kind === 'sever' && <g transform="rotate(37 22 22)" stroke="#14243d" strokeWidth="2">
      <path fill="#a24c2f" d="M17 2h5v42h-5z" />
      <path fill="#e2f2ff" d="M20 8q8-1 15-6 8 12 2 24-8-8-17-9Z" />
      <path fill="#869dc1" stroke="none" d="M23 9l9-4q5 9 2 17l-11-6Z" />
      <path fill="#647ea2" d="M11 7h10v10H11Z" />
      <path fill="#ffc148" d="M16 5h7v13h-7ZM16 39h7v5h-7Z" />
    </g>}
    {kind === 'kick' && <g transform="rotate(25 22 22)" stroke="#14243d" strokeWidth="2">
      <path fill="#b76134" d="M11 6h18l-3 16 10 5 3 7H9l3-12Z" />
      <path fill="#803925" stroke="none" d="m12 10 5 6-2 12 22 3v3H10Z" />
      <path fill="#ffb936" d="M8 4h23v8H9Z" />
      <path fill="#532c25" d="M9 32h30v5H18l-1-1-1 1H9Z" />
      <path d="m19 18 6 1m-7 4 6 1" stroke="#ffc885" strokeWidth="2.8" />
    </g>}
    {kind === 'arrow' && <g transform="rotate(46 22 22)">
      <path stroke="#e5e8ef" strokeWidth="1.9" d="M4 17 22 32 40 17" fill="none" />
      <path stroke="#602e21" strokeWidth="6" d="M4 17Q22 3 40 17" fill="none" />
      <path stroke="#ef9e3b" strokeWidth="3.3" d="M4 16Q22 2 40 16" fill="none" />
      <path stroke="#fde6ab" strokeWidth="3.6" d="M22 6v27" />
      <path fill="#def8ff" d="m22-3 6 11H16Z" /><path fill="#83aacf" d="M22-2v10h6Z" />
      <path fill="#ff5b48" d="M22 26l5 5v9l-5-6-5 6v-9Z" />
    </g>}
  </svg>;
}