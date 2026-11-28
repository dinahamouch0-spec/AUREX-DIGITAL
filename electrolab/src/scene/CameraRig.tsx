import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CameraControls } from '@react-three/drei';
import type CameraControlsImpl from 'camera-controls';
import * as THREE from 'three';
import { useStore } from '../state/store';
import { CHAPTERS, type CameraShot } from '../content/chapters';
import { EXPLODE, PART_CENTER, live } from './geometry';
import type { PartId } from '../content/parts';

const SHOTS: Record<CameraShot, { pos: [number, number, number]; target: [number, number, number] }> = {
  intro: { pos: [0.4, 1.0, 19], target: [0, 0.4, 0] },
  hero: { pos: [3.4, 2.0, 8.6], target: [0, 0.35, 0] },
  wide: { pos: [0, 1.3, 11.0], target: [0, 0.3, 0] },
  detail: { pos: [2.5, 2.7, 7.0], target: [0, 0.8, 0] },
  leaves: { pos: [1.3, 1.1, 7.8], target: [0, 0.4, 0] },
  lab: { pos: [0.8, 1.5, 11.0], target: [0.55, 0.35, 0] },
  side: { pos: [-5.0, 2.2, 7.4], target: [0, 0.35, 0] },
};

const FOCUS_DIST: Record<PartId, number> = { knob: 2.4, rod: 4.6, stopper: 2.6, leaves: 3.0, glass: 6.0, base: 5.6 };

function currentShot(): CameraShot {
  const s = useStore.getState();
  if (s.mode === 'intro') return 'hero';
  if (s.mode === 'lab') return 'lab';
  if (s.mode === 'finale') return 'wide';
  const ch = CHAPTERS[s.chapter];
  if (ch.visual === 'components' && s.exploded) return 'wide';
  return ch.camera;
}

/** Fraction of the screen width (from the left) where the model should sit. */
function layoutFraction(width: number): number {
  const s = useStore.getState();
  if (width < 900) return 0.5;
  if (s.mode === 'presentation') {
    const v = CHAPTERS[s.chapter].visual;
    if (v === 'timeline' || v === 'applications' || v === 'limitations') return 0.78;
    return 0.68;
  }
  return 0.5;
}

export function CameraRig() {
  const ref = useRef<CameraControlsImpl>(null);
  const { size, camera } = useThree();
  const mode = useStore((s) => s.mode);
  const chapter = useStore((s) => s.chapter);
  const cameraRev = useStore((s) => s.cameraRev);
  const selected = useStore((s) => s.selectedPart);
  const exploded = useStore((s) => s.exploded);
  const dragging = useStore((s) => s.draggingRod);
  const introDone = useRef(false);

  // Main shot changes: chapter, mode, explicit reset, exploded view.
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const reduce = useStore.getState().settings.reducedMotion;
    if (mode === 'intro' && !introDone.current) {
      introDone.current = true;
      const i = SHOTS.intro;
      c.setLookAt(...i.pos, ...i.target, false);
      c.smoothTime = 1.1;
      const h = SHOTS.hero;
      const t = window.setTimeout(() => c.setLookAt(...h.pos, ...h.target, !reduce), 60);
      return () => window.clearTimeout(t);
    }
    c.smoothTime = reduce ? 0.01 : 0.75;
    if (selected) return;
    const shot = SHOTS[currentShot()];
    void c.setLookAt(...shot.pos, ...shot.target, !reduce);
  }, [mode, chapter, cameraRev, exploded, selected]);

  // Focus on a selected component.
  useEffect(() => {
    const c = ref.current;
    if (!c || !selected) return;
    const reduce = useStore.getState().settings.reducedMotion;
    const e = useStore.getState().exploded ? 1 : 0;
    const off = EXPLODE[selected];
    const t = new THREE.Vector3(...PART_CENTER[selected]).add(new THREE.Vector3(off[0] * e, off[1] * e, off[2] * e));
    const dir = new THREE.Vector3(0.38, 0.22, 1).normalize().multiplyScalar(FOCUS_DIST[selected] * (e ? 1.25 : 1));
    c.smoothTime = reduce ? 0.01 : 0.6;
    void c.setLookAt(t.x + dir.x, t.y + dir.y, t.z + dir.z, t.x, t.y, t.z, !reduce);
  }, [selected]);

  // Keep the model framed beside the text panels.
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const pc = camera as THREE.PerspectiveCamera;
    const f = layoutFraction(size.width);
    const dist = c.distance || 8;
    const halfW = dist * Math.tan(THREE.MathUtils.degToRad(pc.fov / 2)) * (size.width / size.height);
    const reduce = useStore.getState().settings.reducedMotion;
    void c.setFocalOffset(-(2 * f - 1) * halfW, 0, 0, !reduce && mode !== 'intro');
  }, [size.width, size.height, mode, chapter, cameraRev, camera, selected]);

  useFrame((_, dt) => {
    const c = ref.current;
    if (!c) return;
    c.enabled = !dragging && mode !== 'intro';
    const s = useStore.getState();
    const visual = s.mode === 'presentation' ? CHAPTERS[s.chapter].visual : null;
    const cinematicContext = s.mode === 'intro' || visual === 'hero' || visual === 'applications' || visual === 'limitations' || visual === 'timeline' || s.mode === 'finale';
    if (s.settings.autoRotate && !s.settings.reducedMotion && cinematicContext && !s.selectedPart && !dragging) {
      c.azimuthAngle += dt * 0.09;
    }
    void live;
  });

  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={1.6}
      maxDistance={18}
      maxPolarAngle={Math.PI * 0.56}
      dollySpeed={0.6}
    />
  );
}
