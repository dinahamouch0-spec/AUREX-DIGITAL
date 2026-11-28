import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../state/store';
import { labelLayer } from './labelLayer';
import { G, live, proximityFromTipX, rodTipX } from './geometry';
import { symbolMaterial } from './symbols';
import { damp } from './Electroscope';

const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const hit = new THREE.Vector3();

/** The charged rod. Drag it toward the knob; drag it into the knob to touch. */
export function Rod() {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const dragOffset = useRef(0);
  const touchTried = useRef(false);
  const rod = useStore((s) => s.sim.rod);
  const hide = useStore((s) => s.hideRodIdentity);
  const label = useStore((s) => s.rodLabel);
  const mode = useStore((s) => s.mode);
  const lite = useStore((s) => s.settings.lite);

  const mats = useMemo(() => {
    const positive = new THREE.MeshPhysicalMaterial({ color: '#b9cadc', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.9, clearcoat: 1 });
    const negative = new THREE.MeshPhysicalMaterial({ color: '#16181d', roughness: 0.25, metalness: 0.1, clearcoat: 0.8 });
    const unknown = new THREE.MeshStandardMaterial({ color: '#7c8697', roughness: 0.45, metalness: 0.2 });
    const grip = new THREE.MeshStandardMaterial({ color: '#2b3442', roughness: 0.8 });
    return { positive, negative, unknown, grip };
  }, []);

  const symbols = useMemo(() => {
    const make = (k: 'plus' | 'minus') =>
      Array.from({ length: 7 }, (_, i) => {
        const s = new THREE.Sprite(symbolMaterial(k));
        s.scale.setScalar(0.12);
        s.renderOrder = 12;
        const a = (i / 7) * Math.PI * 2;
        s.position.set(0.08 + i * 0.2, Math.sin(a) * 0.05, 0.1 + Math.cos(a) * 0.02);
        return s;
      });
    return { plus: make('plus'), minus: make('minus') };
  }, []);

  useFrame((_, dt) => {
    const st = useStore.getState();
    const { sim } = st;
    const target = rodTipX(sim.proximity, sim.touching, sim.rod !== null && st.mode !== 'intro');
    live.rodTipX = st.draggingRod || st.settings.reducedMotion ? target : damp(live.rodTipX, target, 6, dt);
    if (group.current) {
      group.current.position.set(live.rodTipX, G.rodY, 0);
      group.current.visible = live.rodTipX < G.knobR + 7;
      group.current.rotation.x = live.time * 0.0;
    }
    const v = live.visionMix;
    const showPlus = sim.rod === 'positive' && !st.hideRodIdentity;
    const showMinus = sim.rod === 'negative' && !st.hideRodIdentity;
    symbols.plus.forEach((s) => (s.material.opacity = showPlus ? v : 0));
    symbols.minus.forEach((s) => (s.material.opacity = showMinus ? v : 0));
  });

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    if (e.ray.intersectPlane(plane, hit)) dragOffset.current = live.rodTipX - hit.x;
    touchTried.current = false;
    useStore.getState().setDragging(true);
    document.body.style.cursor = 'grabbing';
  };
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    const st = useStore.getState();
    if (!st.draggingRod) return;
    if (!e.ray.intersectPlane(plane, hit)) return;
    const tip = hit.x + dragOffset.current;
    const challenge = st.challenge !== null;
    if (tip < G.knobR + G.minGap * 0.4 && !challenge && !st.sim.touching) {
      if (!touchTried.current) {
        touchTried.current = true;
        st.dispatch({ type: 'touch' });
      }
      return;
    }
    const p = proximityFromTipX(tip);
    if (st.sim.touching && p >= 1) return;
    if (Math.abs(p - st.sim.proximity) > 0.003) st.dispatch({ type: 'setProximity', value: p });
  };
  const onUp = (e: ThreeEvent<PointerEvent>) => {
    (e.target as Element).releasePointerCapture?.(e.pointerId);
    useStore.getState().setDragging(false);
    document.body.style.cursor = '';
  };

  const material = hide ? mats.unknown : rod === 'positive' ? mats.positive : mats.negative;
  const interactive = mode !== 'intro';
  const tagText = hide ? label ?? 'Unknown rod' : label ? `${label} · ${rod === 'positive' ? '+' : '−'}` : rod === 'positive' ? 'Positive rod (+)' : 'Negative rod (−)';

  return (
    <group ref={group} visible={false}>
      {/* Rod body extends to +x from its tip at the group origin. */}
      <mesh
        ref={body}
        position={[G.rodLength / 2, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        material={material}
        castShadow={!lite}
        onPointerDown={interactive ? onDown : undefined}
        onPointerMove={interactive ? onMove : undefined}
        onPointerUp={interactive ? onUp : undefined}
        onPointerCancel={interactive ? onUp : undefined}
        onPointerOver={() => interactive && (document.body.style.cursor = 'grab')}
        onPointerOut={() => !useStore.getState().draggingRod && (document.body.style.cursor = '')}
      >
        <capsuleGeometry args={[G.rodRadius, G.rodLength - G.rodRadius * 2, 8, 32]} />
      </mesh>
      {/* Invisible, larger grab target for easier dragging on projectors and touch screens. */}
      <mesh
        position={[G.rodLength / 2, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        onPointerDown={interactive ? onDown : undefined}
        onPointerMove={interactive ? onMove : undefined}
        onPointerUp={interactive ? onUp : undefined}
        onPointerCancel={interactive ? onUp : undefined}
      >
        <cylinderGeometry args={[0.3, 0.3, G.rodLength, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh position={[G.rodLength - 0.45, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.grip}>
        <cylinderGeometry args={[G.rodRadius * 1.25, G.rodRadius * 1.25, 0.8, 24]} />
      </mesh>
      {symbols.plus.map((s, i) => (
        <primitive key={`p${i}`} object={s} />
      ))}
      {symbols.minus.map((s, i) => (
        <primitive key={`m${i}`} object={s} />
      ))}
      {rod && interactive && (
        <Html portal={labelLayer as React.MutableRefObject<HTMLElement>} position={[G.rodLength * 0.62, 0.32, 0]} center zIndexRange={[15, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className={`whitespace-nowrap rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] backdrop-blur ${
              hide
                ? 'border-slate-400/60 bg-white/90 text-slate-700'
                : rod === 'positive'
                  ? 'border-plus/50 bg-white/90 text-red-700'
                  : 'border-minus/50 bg-white/90 text-blue-700'
            }`}
          >
            {tagText}
          </div>
        </Html>
      )}
    </group>
  );
}
