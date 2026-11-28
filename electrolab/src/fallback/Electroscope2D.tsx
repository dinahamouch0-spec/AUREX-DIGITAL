import { useRef } from 'react';
import type { SimState } from '../physics/types';
import { electronCounts, leafAngle } from '../physics/engine';
import { useStore } from '../state/store';

interface Props {
  sim: SimState;
  vision: 'realistic' | 'charge';
  compact?: boolean;
  interactive?: boolean;
  hideRodIdentity?: boolean;
  rodLabel?: string | null;
  flowKey?: number;
  className?: string;
  /** Show the Earth connection (defaults to true when not compact). */
  showEarth?: boolean;
}

const CX = 250;
const KNOB_Y = 96;
const KNOB_R = 26;
const HINGE_Y = 312;
const LEAF = 112;
const EARTH_X = 72;
const MIN_GAP = 10;
const RANGE = 150;

const rad = (d: number) => (d * Math.PI) / 180;

function tipX(sim: SimState) {
  if (!sim.rod) return 700;
  if (sim.touching) return CX + KNOB_R;
  if (sim.proximity <= 0) return CX + KNOB_R + 186;
  return CX + KNOB_R + MIN_GAP + (1 - sim.proximity) * RANGE;
}

function leafPt(side: -1 | 1, angDeg: number, t: number, w = 0) {
  const a = rad(angDeg);
  const dx = side * Math.sin(a);
  const dy = Math.cos(a);
  return { x: CX + side * 3 + dx * LEAF * t + dy * w, y: HINGE_Y + dy * LEAF * t - dx * w };
}

const TOP_IONS = [
  [CX, KNOB_Y - 14], [CX - 15, KNOB_Y - 4], [CX + 15, KNOB_Y - 4], [CX - 10, KNOB_Y + 12], [CX + 10, KNOB_Y + 12], [CX, KNOB_Y + 2],
  [CX, 150], [CX, 182],
];
const TOP_SLOTS = [
  ...TOP_IONS.map(([x, y]) => [x + 7, y + 6]),
  [CX - 20, KNOB_Y - 14], [CX + 20, KNOB_Y - 14], [CX - 24, KNOB_Y + 4], [CX + 24, KNOB_Y + 4], [CX, KNOB_Y + 22], [CX - 8, 132], [CX + 8, 165], [CX - 8, 198],
];
const BOTTOM_IONS: [-1 | 1, number][] = [[-1, 0.22], [-1, 0.44], [-1, 0.66], [-1, 0.88], [1, 0.22], [1, 0.44], [1, 0.66], [1, 0.88]];
const BOTTOM_SLOTS: [-1 | 1, number, number][] = [
  [-1, 0.3, 6], [1, 0.3, -6], [-1, 0.52, 6], [1, 0.52, -6], [-1, 0.74, 6], [1, 0.74, -6], [-1, 0.95, 6], [1, 0.95, -6],
  [-1, 0.12, -6], [1, 0.12, 6], [-1, 0.36, -7], [1, 0.36, 7], [-1, 0.58, -7], [1, 0.58, 7], [-1, 0.8, -7], [1, 0.8, 7],
];

function Sym({ x, y, kind, r = 6.5 }: { x: number; y: number; kind: '+' | '-'; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} style={{ transition: 'transform 600ms cubic-bezier(.22,1,.36,1)' }}>
      <circle r={r} fill={kind === '+' ? '#EF4444' : '#3B82F6'} stroke="rgba(255,255,255,.55)" strokeWidth={0.8} />
      <rect x={-r * 0.55} y={-0.9} width={r * 1.1} height={1.8} fill="#fff" />
      {kind === '+' && <rect x={-0.9} y={-r * 0.55} width={1.8} height={r * 1.1} fill="#fff" />}
    </g>
  );
}

/** A complete, fully functional 2D rendering of the simulation state. */
export function Electroscope2D({ sim, vision, compact, interactive, hideRodIdentity, rodLabel, flowKey, className, showEarth = true }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ offset: number } | null>(null);
  const angle = leafAngle(sim);
  const counts = electronCounts(sim);
  const charge = vision === 'charge';
  const tx = tipX(sim);

  const toSvgX = (clientX: number, clientY: number) => {
    const el = svg.current;
    if (!el) return 0;
    const pt = el.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const m = el.getScreenCTM();
    return m ? pt.matrixTransform(m.inverse()).x : 0;
  };

  const onDown = (e: React.PointerEvent) => {
    if (!interactive || !sim.rod) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { offset: tx - toSvgX(e.clientX, e.clientY) };
    useStore.getState().setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const st = useStore.getState();
    const x = toSvgX(e.clientX, e.clientY) + drag.current.offset;
    const gap = x - CX - KNOB_R;
    if (gap < MIN_GAP * 0.4 && !st.challenge) {
      if (!st.sim.touching) st.dispatch({ type: 'touch' });
      return;
    }
    const p = gap > MIN_GAP + RANGE + 20 ? 0 : Math.min(1, Math.max(0.02, 1 - (gap - MIN_GAP) / RANGE));
    if (Math.abs(p - st.sim.proximity) > 0.004) st.dispatch({ type: 'setProximity', value: p });
  };
  const onUp = () => {
    drag.current = null;
    useStore.getState().setDragging(false);
  };

  const rodFill = hideRodIdentity ? '#7c8697' : sim.rod === 'positive' ? '#b9cadc' : '#1c1f26';
  const groundArmAngle = sim.grounded ? 0 : -50;

  return (
    <svg
      ref={svg}
      viewBox="0 0 560 470"
      className={className}
      role="img"
      aria-label={`Electroscope diagram. Leaves ${angle < 2 ? 'closed' : 'apart'}. ${sim.grounded ? 'Grounded.' : ''}`}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      style={{ touchAction: 'none' }}
    >
      <defs>
        <linearGradient id="brass2d" x1="0" x2="1">
          <stop offset="0" stopColor="#8a6a2a" />
          <stop offset="0.45" stopColor="#F0D38A" />
          <stop offset="1" stopColor="#9c7a35" />
        </linearGradient>
        <radialGradient id="knob2d" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#fff2c8" />
          <stop offset="0.4" stopColor="#C49B45" />
          <stop offset="1" stopColor="#5c4519" />
        </radialGradient>
        <linearGradient id="glass2d" x1="0" x2="1">
          <stop offset="0" stopColor="rgba(120,150,190,.18)" />
          <stop offset="0.2" stopColor="rgba(190,215,255,.04)" />
          <stop offset="0.85" stopColor="rgba(190,215,255,.03)" />
          <stop offset="1" stopColor="rgba(120,150,190,.16)" />
        </linearGradient>
      </defs>

      {/* floor line */}
      <line x1="20" x2="540" y1="440" y2="440" stroke="rgba(15,23,42,.15)" />

      {/* Earth wire + switch */}
      {!compact && (showEarth || sim.grounded) && (
        <g>
          <path d={`M ${EARTH_X} 430 C ${EARTH_X} 260, ${EARTH_X + 10} 110, 168 ${KNOB_Y}`} fill="none" stroke="#475569" strokeWidth={3} />
          <g transform={`translate(168 ${KNOB_Y}) rotate(${groundArmAngle})`} style={{ transition: 'transform 400ms ease' }}>
            <line x1="0" y1="0" x2={CX - KNOB_R - 170} y2="0" stroke="#b9935a" strokeWidth={3} strokeLinecap="round" />
          </g>
          <circle cx={168} cy={KNOB_Y} r={4} fill="#b9935a" />
          {[30, 20, 10].map((w, i) => (
            <rect key={i} x={EARTH_X - w / 2} y={430 + i * 6} width={w} height={2.5} fill="#64748b" />
          ))}
          <text x={EARTH_X} y={466} textAnchor="middle" fill="#5b6b80" fontSize="10" fontFamily="var(--font-mono)" letterSpacing="2">
            EARTH
          </text>
        </g>
      )}
      {compact && sim.grounded && (
        <text x={CX} y={40} textAnchor="middle" fill="#8f6514" fontSize="14" fontFamily="var(--font-mono)">⏚ GROUNDED</text>
      )}

      {/* base */}
      <rect x={CX - 120} y={412} width={240} height={26} rx={4} fill="#2a1c12" />
      <rect x={CX - 104} y={410} width={208} height={3} fill="url(#brass2d)" />

      {/* glass jar */}
      <path
        d={`M ${CX - 92} 410 L ${CX - 92} 250 Q ${CX - 92} 205 ${CX - 34} 186 L ${CX - 30} 172 L ${CX + 30} 172 L ${CX + 34} 186 Q ${CX + 92} 205 ${CX + 92} 250 L ${CX + 92} 410 Z`}
        fill="url(#glass2d)"
        stroke="rgba(71,85,105,.45)"
        strokeWidth={1.2}
        opacity={charge ? 0.45 : 1}
      />

      {/* stopper */}
      <path d={`M ${CX - 34} 150 L ${CX + 34} 150 L ${CX + 29} 182 L ${CX - 29} 182 Z`} fill="#1b1511" stroke="rgba(255,255,255,.06)" />

      {/* rod */}
      <rect x={CX - 3} y={KNOB_Y + 10} width={6} height={HINGE_Y - KNOB_Y - 8} fill={charge ? '#5B6B85' : 'url(#brass2d)'} />

      {/* leaves */}
      {([-1, 1] as const).map((side) => (
        <g key={side} transform={`translate(${CX + side * 3} ${HINGE_Y}) rotate(${-side * angle})`} style={{ transition: 'transform 700ms cubic-bezier(.22,1,.36,1)' }}>
          <path d={`M -6 0 L 6 0 Q 8 ${LEAF / 2} 6 ${LEAF - 4} Q 0 ${LEAF + 2} -6 ${LEAF - 4} Q -8 ${LEAF / 2} -6 0 Z`} fill={charge ? '#8b8360' : '#E9C46A'} opacity={0.95} />
        </g>
      ))}

      {/* knob */}
      <circle cx={CX} cy={KNOB_Y} r={KNOB_R} fill={charge ? '#5B6B85' : 'url(#knob2d)'} />

      {/* charges */}
      {charge && (
        <g>
          {TOP_IONS.map(([x, y], i) => (
            <Sym key={`ti${i}`} x={x} y={y} kind="+" />
          ))}
          {BOTTOM_IONS.map(([s, t], i) => {
            const p = leafPt(s, angle, t);
            return <Sym key={`bi${i}`} x={p.x} y={p.y} kind="+" />;
          })}
          {Array.from({ length: Math.min(counts.top, TOP_SLOTS.length) }, (_, i) => (
            <Sym key={`te${i}`} x={TOP_SLOTS[i][0]} y={TOP_SLOTS[i][1]} kind="-" r={6} />
          ))}
          {Array.from({ length: Math.min(counts.bottom, BOTTOM_SLOTS.length) }, (_, i) => {
            const [s, t, w] = BOTTOM_SLOTS[i];
            const p = leafPt(s, angle, t, w);
            return <Sym key={`be${i}`} x={p.x} y={p.y} kind="-" r={6} />;
          })}
        </g>
      )}

      {/* flow pulse feedback */}
      {charge && flowKey !== undefined && (
        <circle key={flowKey} cx={CX} cy={KNOB_Y} r={KNOB_R} fill="none" stroke="#3B82F6" strokeWidth={2}>
          <animate attributeName="r" from={KNOB_R} to={KNOB_R + 40} dur="0.8s" fill="freeze" />
          <animate attributeName="opacity" from="0.8" to="0" dur="0.8s" fill="freeze" />
        </circle>
      )}

      {/* charged rod */}
      {sim.rod && (
        <g
          transform={`translate(${tx} ${KNOB_Y})`}
          style={{ transition: drag.current ? 'none' : 'transform 500ms cubic-bezier(.22,1,.36,1)', cursor: interactive ? 'grab' : 'default' }}
          onPointerDown={onDown}
        >
          <rect x={0} y={-8} width={200} height={16} rx={8} fill={rodFill} stroke="rgba(255,255,255,.2)" />
          <rect x={140} y={-9} width={60} height={18} rx={8} fill="#2b3442" />
          <rect x={-6} y={-26} width={220} height={52} fill="transparent" />
          {charge && !hideRodIdentity &&
            Array.from({ length: 6 }, (_, i) => <Sym key={i} x={14 + i * 20} y={0} kind={sim.rod === 'positive' ? '+' : '-'} r={5.5} />)}
          {!compact && (
            <text x={100} y={-18} textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" letterSpacing="1.5"
              fill={hideRodIdentity ? '#334155' : sim.rod === 'positive' ? '#b91c1c' : '#1d4ed8'}>
              {hideRodIdentity ? (rodLabel ?? 'UNKNOWN ROD').toUpperCase() : `${rodLabel ? rodLabel.toUpperCase() + ' · ' : ''}${sim.rod === 'positive' ? '+ POSITIVE' : '− NEGATIVE'}`}
            </text>
          )}
        </g>
      )}
    </svg>
  );
}
