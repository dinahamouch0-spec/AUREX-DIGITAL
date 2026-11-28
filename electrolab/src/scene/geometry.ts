import { Vector3 } from 'three';
import type { PartId } from '../content/parts';

/** World-space dimensions of the procedural electroscope (y is up). */
export const G = {
  knobY: 2.25,
  knobR: 0.28,
  rodTop: 2.0,
  rodBottom: -0.45,
  rodR: 0.034,
  stopperBottom: 1.12,
  stopperTop: 1.46,
  leafHingeY: -0.45,
  leafLen: 0.95,
  leafW: 0.15,
  glassBottom: -1.5,
  baseTop: -1.5,
  baseH: 0.24,
  floorY: -1.74,
  earthX: -2.45,
  groundPivot: new Vector3(-0.98, 2.25, 0),
  groundArmLen: 0.68,
  rodY: 2.25,
  rodLength: 2.7,
  rodRadius: 0.075,
  /** Gap between rod tip and knob surface at proximity = 1 (closest approach, no contact). */
  minGap: 0.12,
  /** Additional gap range covered by proximity 1 → 0. */
  gapRange: 2.6,
  parkGap: 3.15,
};

export function rodTipX(proximity: number, touching: boolean, present: boolean): number {
  if (!present) return G.knobR + 7.5;
  if (touching) return G.knobR + 0.005;
  if (proximity <= 0) return G.knobR + G.parkGap;
  return G.knobR + G.minGap + (1 - proximity) * G.gapRange;
}

export function proximityFromTipX(tipX: number): number {
  const gap = tipX - G.knobR;
  if (gap > G.minGap + G.gapRange + 0.25) return 0;
  return Math.min(1, Math.max(0.02, 1 - (gap - G.minGap) / G.gapRange));
}

/** Exploded-view offsets (multiplied by the explode factor 0..1). */
export const EXPLODE: Record<PartId, [number, number, number]> = {
  knob: [0, 1.05, 0],
  rod: [0, 0.55, 0],
  leaves: [0, 0.3, 0.35],
  stopper: [0, 0.9, 0],
  glass: [0, -0.55, -1.35],
  base: [0, -1.1, 0],
};

/** A representative point for each part (assembled), used for camera focus and labels. */
export const PART_CENTER: Record<PartId, [number, number, number]> = {
  knob: [0, G.knobY, 0],
  rod: [0, 0.8, 0],
  stopper: [0, (G.stopperBottom + G.stopperTop) / 2, 0],
  leaves: [0, G.leafHingeY - 0.45, 0],
  glass: [0, -0.2, 0],
  base: [0, G.baseTop - G.baseH / 2, 0],
};

/** Mutable per-frame animation channel shared by scene components (never triggers React renders). */
export const live = {
  leafAngle: 0, // radians, smoothed
  visionMix: 0, // 0 realistic → 1 charge vision
  scanY: -10, // charges above this y are revealed during the transition sweep
  explode: 0,
  reveal: 0, // intro light ramp 0..1
  rodTipX: G.knobR + 7.5,
  groundArm: 0, // 0 open → 1 closed
  time: 0,
};

const leafDir = (side: -1 | 1, angle: number) => new Vector3(side * Math.sin(angle), -Math.cos(angle), 0);

/** Position along a leaf (t: 0 hinge → 1 tip), w: sideways offset across the leaf width. */
export function leafPoint(side: -1 | 1, angle: number, t: number, w = 0, out = new Vector3()): Vector3 {
  const d = leafDir(side, angle);
  const perp = new Vector3(-d.y, d.x, 0);
  return out
    .set(side * 0.03, G.leafHingeY - 0.02, 0.04)
    .addScaledVector(d, t * G.leafLen)
    .addScaledVector(perp, w);
}

/* ---- charge symbol anchor positions (assembled state) ---- */
const knobPt = (theta: number, phi: number, r = G.knobR + 0.02) =>
  new Vector3(r * Math.sin(phi) * Math.cos(theta), G.knobY + r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));

/** Fixed positive ions in the top region (knob + upper rod). */
export const TOP_IONS: Vector3[] = [
  knobPt(Math.PI * 0.5, 0.55),
  knobPt(Math.PI * 0.18, 1.0),
  knobPt(Math.PI * 0.82, 1.0),
  knobPt(Math.PI * 0.5, 1.25),
  knobPt(Math.PI * 0.25, 1.85),
  knobPt(Math.PI * 0.75, 1.85),
  new Vector3(0, 1.8, 0.06),
  new Vector3(0, 1.58, 0.06),
];

/** Electron slots in the top region: first 8 pair with ions, the rest are surplus positions. */
export const TOP_SLOTS: Vector3[] = [
  ...TOP_IONS.map((v) => v.clone().add(new Vector3(0.075, -0.06, 0.02))),
  knobPt(Math.PI * 0.35, 0.3),
  knobPt(Math.PI * 0.65, 0.3),
  knobPt(Math.PI * 0.05, 1.45),
  knobPt(Math.PI * 0.95, 1.45),
  knobPt(Math.PI * 0.5, 1.7),
  knobPt(Math.PI * 0.35, 2.3),
  knobPt(Math.PI * 0.65, 2.3),
  new Vector3(-0.07, 1.7, 0.06),
];

/** Bottom region: 4 ions per leaf, 8 electron slots per leaf. Encoded as [side, t, w]. */
export const BOTTOM_IONS: [(-1 | 1), number, number][] = [
  [-1, 0.2, 0], [-1, 0.42, 0], [-1, 0.64, 0], [-1, 0.86, 0],
  [1, 0.2, 0], [1, 0.42, 0], [1, 0.64, 0], [1, 0.86, 0],
];
export const BOTTOM_SLOTS: [(-1 | 1), number, number][] = [
  [-1, 0.27, 0.05], [1, 0.27, -0.05], [-1, 0.49, 0.05], [1, 0.49, -0.05],
  [-1, 0.71, 0.05], [1, 0.71, -0.05], [-1, 0.93, 0.05], [1, 0.93, -0.05],
  [-1, 0.12, -0.04], [1, 0.12, 0.04], [-1, 0.33, -0.05], [1, 0.33, 0.05],
  [-1, 0.55, -0.05], [1, 0.55, 0.05], [-1, 0.77, -0.05], [1, 0.77, 0.05],
];

/** Path electrons take through the conductor between knob and leaves. */
export const ROD_PATH_DOWN: Vector3[] = [new Vector3(0, G.knobY - 0.1, 0.06), new Vector3(0, G.rodTop - 0.2, 0.06), new Vector3(0, G.rodBottom + 0.05, 0.06)];

/** Earth wire control points (earth → switch pivot). */
export const WIRE_POINTS: Vector3[] = [
  new Vector3(G.earthX, G.floorY + 0.16, 0),
  new Vector3(G.earthX - 0.05, -0.4, 0.05),
  new Vector3(G.earthX + 0.05, 1.4, 0),
  new Vector3(-1.65, 2.22, 0),
  G.groundPivot.clone(),
];
