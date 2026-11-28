import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../state/store';
import { electronCounts } from '../physics/engine';
import type { ElectronFlow, SimState } from '../physics/types';
import { BOTTOM_IONS, BOTTOM_SLOTS, G, ROD_PATH_DOWN, TOP_IONS, TOP_SLOTS, WIRE_POINTS, leafPoint, live } from './geometry';
import { symbolMaterial } from './symbols';
import { damp } from './Electroscope';

type Region = 'top' | 'bottom';
interface Electron {
  sprite: THREE.Sprite;
  alive: boolean;
  region: Region;
  slot: number;
  leaving: boolean;
  path: THREE.Vector3[];
  delay: number;
  fade: number;
}

const POOL = 44;
const SIZE = 0.14;
const SPEED = 2.6;
const tmp = new THREE.Vector3();

const wireCurve = new THREE.CatmullRomCurve3(WIRE_POINTS);
const EARTH_PATH = [...wireCurve.getPoints(14), new THREE.Vector3(-0.31, G.knobY, 0.05), new THREE.Vector3(-0.18, G.knobY, 0.2)];

function slotPosition(region: Region, slot: number, out: THREE.Vector3): THREE.Vector3 {
  if (region === 'top') return out.copy(TOP_SLOTS[slot % TOP_SLOTS.length]);
  const [side, t, w] = BOTTOM_SLOTS[slot % BOTTOM_SLOTS.length];
  return leafPoint(side, live.leafAngle, t, w, out);
}

function revealFactor(y: number) {
  // Reveal sweep: symbols appear as the scan line passes over them (top → bottom).
  return THREE.MathUtils.clamp((y - live.scanY) * 3, 0, 1);
}

export function Charges() {
  const group = useRef<THREE.Group>(null);
  const reduce = useStore((s) => s.settings.reducedMotion);

  const { ions, electrons } = useMemo(() => {
    const ions = [...TOP_IONS.map(() => 0), ...BOTTOM_IONS.map(() => 0)].map(() => {
      const s = new THREE.Sprite(symbolMaterial('plus'));
      s.scale.setScalar(SIZE);
      s.renderOrder = 10;
      return s;
    });
    const electrons: Electron[] = Array.from({ length: POOL }, () => {
      const s = new THREE.Sprite(symbolMaterial('minus'));
      s.scale.setScalar(SIZE * 0.92);
      s.renderOrder = 11;
      s.visible = false;
      return { sprite: s, alive: false, region: 'top', slot: 0, leaving: false, path: [], delay: 0, fade: 0 };
    });
    return { ions, electrons };
  }, []);

  useEffect(() => {
    const g = group.current!;
    ions.forEach((s) => g.add(s));
    electrons.forEach((e) => g.add(e.sprite));
    return () => {
      ions.forEach((s) => {
        g.remove(s);
        s.material.dispose();
      });
      electrons.forEach((e) => {
        g.remove(e.sprite);
        e.sprite.material.dispose();
      });
    };
  }, [ions, electrons]);

  /* ----------------------- reconcile on every sim change ----------------------- */
  useEffect(() => {
    const assignSlots = () => {
      for (const region of ['top', 'bottom'] as Region[]) {
        const list = electrons.filter((e) => e.alive && !e.leaving && e.region === region).sort((a, b) => a.slot - b.slot);
        list.forEach((e, i) => (e.slot = i));
      }
    };

    const snapTo = (sim: SimState) => {
      const c = electronCounts(sim);
      electrons.forEach((e) => {
        e.alive = false;
        e.sprite.visible = false;
        e.path = [];
        e.leaving = false;
      });
      let k = 0;
      for (let i = 0; i < c.top && k < POOL; i++, k++) Object.assign(electrons[k], { alive: true, region: 'top', slot: i, fade: 1, delay: 0 });
      for (let i = 0; i < c.bottom && k < POOL; i++, k++) Object.assign(electrons[k], { alive: true, region: 'bottom', slot: i, fade: 1, delay: 0 });
      electrons.forEach((e) => {
        if (e.alive) slotPosition(e.region, e.slot, e.sprite.position);
      });
    };

    const animateTo = (sim: SimState, flows: ElectronFlow[]) => {
      const c = electronCounts(sim);
      const active = () => electrons.filter((e) => e.alive && !e.leaving);
      const rodSource = () => [new THREE.Vector3(live.rodTipX, G.rodY, 0.05), new THREE.Vector3(G.knobR + 0.02, G.knobY, 0.12)];
      const ext = flows.find((f) => f.from === 'earth' || f.to === 'earth' || f.from === 'rod' || f.to === 'rod');
      const via: 'earth' | 'rod' = ext && (ext.from === 'rod' || ext.to === 'rod') ? 'rod' : 'earth';

      // 1) External transfer (count-based, direction from the engine's flows).
      let delta = c.top + c.bottom - active().length;
      let stagger = 0;
      while (delta > 0) {
        const e = electrons.find((x) => !x.alive);
        if (!e) break;
        const src = via === 'rod' ? rodSource() : EARTH_PATH.map((p) => p.clone());
        e.alive = true;
        e.leaving = false;
        e.region = 'top';
        e.slot = 100 + stagger; // sorted last, compacted below
        e.path = src.slice(1);
        e.sprite.position.copy(src[0]);
        e.delay = stagger * 0.09;
        e.fade = 0;
        stagger++;
        delta--;
      }
      while (delta < 0) {
        const tops = active().filter((x) => x.region === 'top').sort((a, b) => b.slot - a.slot);
        const pick = tops[0] ?? active().filter((x) => x.region === 'bottom').sort((a, b) => b.slot - a.slot)[0];
        if (!pick) break;
        const start: THREE.Vector3[] = pick.region === 'bottom' ? [...ROD_PATH_DOWN].reverse().map((p) => p.clone()) : [];
        const sink = via === 'rod' ? rodSource().reverse() : [...EARTH_PATH].reverse().map((p) => p.clone());
        pick.leaving = true;
        pick.path = [...start, ...sink];
        pick.delay = stagger * 0.09;
        stagger++;
        delta++;
      }

      // 2) Internal redistribution between knob (top) and leaves (bottom) through the rod.
      let bottomNow = active().filter((e) => e.region === 'bottom').length;
      let s2 = 0;
      while (bottomNow > c.bottom) {
        const e = active().filter((x) => x.region === 'bottom').sort((a, b) => b.slot - a.slot)[0];
        e.region = 'top';
        e.slot = 200 + s2;
        e.path = [...ROD_PATH_DOWN].reverse().map((p) => p.clone());
        e.delay = Math.max(e.delay, s2 * 0.08);
        s2++;
        bottomNow--;
      }
      while (bottomNow < c.bottom) {
        const candidates = active().filter((x) => x.region === 'top').sort((a, b) => b.slot - a.slot);
        const e = candidates[0];
        if (!e) break;
        e.region = 'bottom';
        e.slot = 200 + s2;
        e.path = [...e.path, ...ROD_PATH_DOWN.map((p) => p.clone())];
        e.delay = Math.max(e.delay, s2 * 0.08);
        s2++;
        bottomNow++;
      }
      assignSlots();
    };

    let lastRev = -1;
    const apply = () => {
      const st = useStore.getState();
      if (st.simRev === lastRev) return;
      lastRev = st.simRev;
      if (st.snap || reduce) snapTo(st.sim);
      else animateTo(st.sim, st.flows);
    };
    apply();
    return useStore.subscribe(apply);
  }, [electrons, reduce]);

  /* ------------------------------- per frame -------------------------------- */
  useFrame((_, dt) => {
    const st = useStore.getState();
    const v = live.visionMix * (1 - live.explode);
    const g = group.current;
    if (!g) return;
    g.visible = v > 0.01;
    if (!g.visible) return;
    const pulse = 1 + Math.sin(live.time * 3) * 0.04;

    // Fixed positive ions (they never move through the metal; leaf ions ride on the leaves).
    ions.forEach((s, i) => {
      if (i < TOP_IONS.length) s.position.copy(TOP_IONS[i]);
      else {
        const [side, t, w] = BOTTOM_IONS[i - TOP_IONS.length];
        leafPoint(side, live.leafAngle, t, w, s.position);
      }
      s.material.opacity = v * revealFactor(s.position.y);
    });

    for (const e of electrons) {
      if (!e.alive) {
        e.sprite.visible = false;
        continue;
      }
      e.sprite.visible = true;
      if (e.delay > 0) {
        e.delay -= dt;
      } else if (e.path.length) {
        const next = e.path[0];
        const d = e.sprite.position.distanceTo(next);
        const stepLen = SPEED * dt;
        if (d <= stepLen) {
          e.sprite.position.copy(next);
          e.path.shift();
        } else e.sprite.position.lerp(next, stepLen / d);
      } else if (e.leaving) {
        e.fade = damp(e.fade, 0, 8, dt);
        if (e.fade < 0.03) {
          e.alive = false;
          e.leaving = false;
          e.sprite.visible = false;
          continue;
        }
      } else {
        slotPosition(e.region, e.slot, tmp);
        e.sprite.position.x = damp(e.sprite.position.x, tmp.x, 9, dt);
        e.sprite.position.y = damp(e.sprite.position.y, tmp.y, 9, dt);
        e.sprite.position.z = damp(e.sprite.position.z, tmp.z, 9, dt);
      }
      if (!e.leaving) e.fade = damp(e.fade, 1, 6, dt);
      const moving = e.path.length > 0 && e.delay <= 0;
      e.sprite.scale.setScalar(SIZE * 0.92 * (moving ? 1.25 : pulse));
      e.sprite.material.opacity = v * e.fade * revealFactor(e.sprite.position.y);
    }
    void st;
  });

  return <group ref={group} />;
}
