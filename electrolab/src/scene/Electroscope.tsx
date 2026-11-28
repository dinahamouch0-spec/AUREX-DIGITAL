import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../state/store';
import { labelLayer } from './labelLayer';
import { PART_BY_ID, type PartId } from '../content/parts';
import { leafAngle } from '../physics/engine';
import { EXPLODE, G, live } from './geometry';

const BRASS = new THREE.Color('#B8862B');
const GOLD = new THREE.Color('#E9C46A');
const SCHEMATIC = new THREE.Color('#8a97ab');
const HOVER = new THREE.Color('#C49B45');

/** Smooth exponential approach that is frame-rate independent. */
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));

interface PartProps {
  id: PartId;
  children: ReactNode;
  materials: THREE.MeshStandardMaterial[];
  labelAnchor: [number, number, number];
  labelSide?: 'left' | 'right';
  interactive: boolean;
}

/** Wraps a component: exploded offset, hover highlight, selection, and its annotation label. */
function Part({ id, children, materials, labelAnchor, labelSide = 'right', interactive }: PartProps) {
  const group = useRef<THREE.Group>(null);
  const hover = useRef(0);
  const offset = EXPLODE[id];
  const selectPart = useStore((s) => s.selectPart);
  const hoverPart = useStore((s) => s.hoverPart);
  const showLabels = useStore((s) => s.showLabels) && (typeof window === 'undefined' || window.innerWidth >= 768);
  const selected = useStore((s) => s.selectedPart === id);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const e = live.explode;
    g.position.set(offset[0] * e, offset[1] * e, offset[2] * e);
    const st = useStore.getState();
    const target = st.hoveredPart === id || st.selectedPart === id ? 1 : 0;
    hover.current = damp(hover.current, target, 10, dt);
    for (const m of materials) {
      m.emissive.copy(HOVER);
      m.emissiveIntensity = hover.current * 0.35 + (m.userData.baseEmissive ?? 0);
    }
  });

  const handlers = interactive
    ? {
        onPointerOver: (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          hoverPart(id);
          document.body.style.cursor = 'pointer';
        },
        onPointerOut: () => {
          hoverPart(null);
          document.body.style.cursor = '';
        },
        onClick: (e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          selectPart(useStore.getState().selectedPart === id ? null : id);
        },
      }
    : {};

  const info = PART_BY_ID[id];
  return (
    <group ref={group} {...handlers}>
      {children}
      {showLabels && (
        <Html portal={labelLayer as React.MutableRefObject<HTMLElement>} position={labelAnchor} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className={`flex items-center gap-2 whitespace-nowrap ${labelSide === 'left' ? '-translate-x-full flex-row-reverse' : ''}`}
            style={{ transform: `translateY(-50%) ${labelSide === 'left' ? 'translateX(-100%)' : ''}` }}
          >
            <span className={`block h-2 w-2 shrink-0 rounded-full ${selected ? 'bg-gold-bright' : 'bg-gold'} shadow-[0_0_8px_#C49B45]`} />
            <span className="block h-px w-10 bg-gold/60" />
            <span className="rounded-md border border-gold/30 bg-abyss/80 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-gold-bright backdrop-blur">
              {info.name}
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}

function useMaterials(lite: boolean) {
  return useMemo(() => {
    const knob = new THREE.MeshPhysicalMaterial({ color: BRASS, metalness: 1, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.1 });
    const rod = new THREE.MeshStandardMaterial({ color: BRASS, metalness: 1, roughness: 0.28 });
    const plate = new THREE.MeshStandardMaterial({ color: BRASS, metalness: 1, roughness: 0.32 });
    const leaves = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.85, roughness: 0.28, side: THREE.DoubleSide, emissive: GOLD });
    leaves.userData.baseEmissive = 0.12;
    const stopper = new THREE.MeshPhysicalMaterial({ color: '#2a201a', roughness: 0.5, metalness: 0, clearcoat: 0.3 });
    // A clear, non-refractive glass: reliable on every GPU and readable on projectors.
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#a9c0dc',
      roughness: 0.04,
      metalness: 0,
      transparent: true,
      opacity: lite ? 0.26 : 0.28,
      depthWrite: false,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 2.2,
      side: THREE.DoubleSide,
    });
    const wood = new THREE.MeshPhysicalMaterial({ color: '#4a3020', roughness: 0.42, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.3 });
    const trim = new THREE.MeshStandardMaterial({ color: BRASS, metalness: 1, roughness: 0.3 });
    return { knob, rod, plate, leaves, stopper, glass, wood, trim };
  }, [lite]);
}

function glassProfile(): THREE.Vector2[] {
  const pts: [number, number][] = [
    [0.98, G.glassBottom],
    [1.02, G.glassBottom + 0.05],
    [1.02, 0.45],
    [0.96, 0.7],
    [0.78, 0.92],
    [0.5, 1.06],
    [0.36, 1.13],
    [0.34, 1.22],
    [0.36, 1.27],
  ];
  return pts.map(([x, y]) => new THREE.Vector2(x, y));
}

export function Electroscope() {
  const lite = useStore((s) => s.settings.lite);
  const interactive = useStore((s) => s.mode !== 'intro');
  const m = useMaterials(lite);
  const leftLeaf = useRef<THREE.Group>(null);
  const rightLeaf = useRef<THREE.Group>(null);
  const glassGeo = useMemo(() => new THREE.LatheGeometry(glassProfile(), 96), []);
  const leafGeo = useMemo(() => {
    // A thin, slightly tapered and curved leaf.
    const shape = new THREE.Shape();
    const w = G.leafW / 2;
    shape.moveTo(-w * 0.85, 0);
    shape.lineTo(w * 0.85, 0);
    shape.quadraticCurveTo(w * 1.05, -G.leafLen * 0.5, w, -G.leafLen + 0.04);
    shape.quadraticCurveTo(0, -G.leafLen - 0.02, -w, -G.leafLen + 0.04);
    shape.quadraticCurveTo(-w * 1.05, -G.leafLen * 0.5, -w * 0.85, 0);
    const geo = new THREE.ShapeGeometry(shape, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setZ(i, 0.02 * Math.sin((-y / G.leafLen) * Math.PI)); // gentle ripple
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  useFrame((_, dt) => {
    const st = useStore.getState();
    const reduce = st.settings.reducedMotion;
    // Leaves: qualitative angle from the physics model, smoothed for a natural swing.
    const target = THREE.MathUtils.degToRad(leafAngle(st.sim));
    live.leafAngle = reduce ? target : damp(live.leafAngle, target, 3.2, dt);
    // Leaves lie in the x-y plane, hinged to rotate apart around z.
    if (leftLeaf.current) leftLeaf.current.rotation.set(0, 0, -live.leafAngle);
    if (rightLeaf.current) rightLeaf.current.rotation.set(0, 0, live.leafAngle);

    // Charge-vision material treatment: metals turn schematic, glass nearly vanishes.
    const v = live.visionMix;
    m.knob.color.copy(BRASS).lerp(SCHEMATIC, v * 0.75);
    m.rod.color.copy(BRASS).lerp(SCHEMATIC, v * 0.75);
    m.plate.color.copy(BRASS).lerp(SCHEMATIC, v * 0.75);
    m.leaves.color.copy(GOLD).lerp(SCHEMATIC, v * 0.45);
    m.glass.opacity = (lite ? 0.26 : 0.28) * (1 - v * 0.5);
    m.trim.color.copy(BRASS).lerp(SCHEMATIC, v * 0.6);
  });

  return (
    <group>
      {/* Base */}
      <Part id="base" materials={[m.wood, m.trim]} labelAnchor={[1.35, G.baseTop - 0.12, 0]} interactive={interactive}>
        <mesh position={[0, G.baseTop - G.baseH / 2, 0]} castShadow receiveShadow material={m.wood}>
          <cylinderGeometry args={[1.32, 1.42, G.baseH, 96]} />
        </mesh>
        <mesh position={[0, G.baseTop - 0.012, 0]} material={m.trim} receiveShadow>
          <cylinderGeometry args={[1.14, 1.16, 0.025, 96]} />
        </mesh>
      </Part>

      {/* Glass container */}
      <Part id="glass" materials={[]} labelAnchor={[1.05, 0.3, 0]} interactive={interactive}>
        <mesh geometry={glassGeo} material={m.glass} renderOrder={2} />
      </Part>

      {/* Insulating stopper */}
      <Part id="stopper" materials={[m.stopper]} labelAnchor={[0.42, (G.stopperBottom + G.stopperTop) / 2, 0]} interactive={interactive}>
        <mesh position={[0, (G.stopperBottom + G.stopperTop) / 2, 0]} castShadow material={m.stopper}>
          <cylinderGeometry args={[0.39, 0.33, G.stopperTop - G.stopperBottom, 48]} />
        </mesh>
      </Part>

      {/* Conducting rod + leaf mounting plate */}
      <Part id="rod" materials={[m.rod, m.plate]} labelAnchor={[0.08, 0.35, 0]} interactive={interactive}>
        <mesh position={[0, (G.rodTop + G.rodBottom) / 2, 0]} castShadow material={m.rod}>
          <cylinderGeometry args={[G.rodR, G.rodR, G.rodTop - G.rodBottom, 24]} />
        </mesh>
        <mesh position={[0, G.rodBottom - 0.01, 0]} material={m.plate} castShadow>
          <boxGeometry args={[0.1, 0.07, 0.03]} />
        </mesh>
        {/* collar under the knob */}
        <mesh position={[0, G.rodTop + 0.02, 0]} material={m.rod}>
          <cylinderGeometry args={[0.06, 0.07, 0.06, 24]} />
        </mesh>
      </Part>

      {/* Gold leaves */}
      <Part id="leaves" materials={[m.leaves]} labelAnchor={[0.55, G.leafHingeY - 0.55, 0]} interactive={interactive}>
        <group position={[-0.03, G.leafHingeY - 0.02, 0]}>
          <group ref={leftLeaf}>
            <mesh geometry={leafGeo} material={m.leaves} castShadow />
          </group>
        </group>
        <group position={[0.03, G.leafHingeY - 0.02, 0]}>
          <group ref={rightLeaf}>
            <mesh geometry={leafGeo} material={m.leaves} castShadow />
          </group>
        </group>
      </Part>

      {/* Metal knob */}
      <Part id="knob" materials={[m.knob]} labelAnchor={[G.knobR + 0.05, G.knobY + 0.22, 0]} interactive={interactive}>
        <mesh position={[0, G.knobY, 0]} castShadow material={m.knob}>
          <sphereGeometry args={[G.knobR, 64, 48]} />
        </mesh>
      </Part>
    </group>
  );
}
