import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../state/store';
import { labelLayer } from './labelLayer';
import { G, WIRE_POINTS, live } from './geometry';
import { damp } from './Electroscope';

/** Earth connection: wire from an earth terminal to a knife switch that closes onto the knob. */
export function Ground() {
  const arm = useRef<THREE.Group>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const mode = useStore((s) => s.mode);
  // Only show the Earth connection where grounding is part of the experiment (keeps other chapters uncluttered).
  const relevant = useStore(
    (s) => s.mode === 'lab' || s.sim.grounded || s.guided?.id === 'grounding' || s.guided?.id === 'discharge',
  );
  const tube = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(WIRE_POINTS), 80, 0.018, 8), []);
  const mats = useMemo(
    () => ({
      wire: new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5, metalness: 0.2 }),
      metal: new THREE.MeshStandardMaterial({ color: '#b9935a', roughness: 0.3, metalness: 1 }),
      earth: new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.4, metalness: 0.6 }),
    }),
    [],
  );

  useFrame((_, dt) => {
    const st = useStore.getState();
    const target = st.sim.grounded ? 1 : 0;
    live.groundArm = st.settings.reducedMotion ? target : damp(live.groundArm, target, 7, dt);
    if (arm.current) arm.current.rotation.z = (1 - live.groundArm) * 0.95;
    if (glow.current) glow.current.opacity = live.groundArm * (0.35 + 0.15 * Math.sin(live.time * 4));
  });

  if (mode === 'intro' || !relevant) return null;
  return (
    <group>
      <mesh geometry={tube} material={mats.wire} />
      {/* Earth terminal symbol */}
      <group position={[G.earthX, G.floorY + 0.1, 0]}>
        {[0.34, 0.22, 0.1].map((w, i) => (
          <mesh key={i} position={[0, -i * 0.07, 0]} material={mats.earth}>
            <boxGeometry args={[w, 0.025, 0.06]} />
          </mesh>
        ))}
        <Html portal={labelLayer as React.MutableRefObject<HTMLElement>} position={[0, -0.32, 0]} center zIndexRange={[15, 0]} style={{ pointerEvents: 'none' }}>
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">Earth</div>
        </Html>
      </group>
      {/* Switch pivot and arm */}
      <group position={G.groundPivot.toArray()}>
        <mesh material={mats.metal}>
          <sphereGeometry args={[0.045, 16, 12]} />
        </mesh>
        <group ref={arm}>
          <mesh position={[G.groundArmLen / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.metal}>
            <cylinderGeometry args={[0.016, 0.016, G.groundArmLen, 12]} />
          </mesh>
          <mesh position={[G.groundArmLen, 0, 0]} material={mats.metal}>
            <sphereGeometry args={[0.03, 16, 12]} />
          </mesh>
          <mesh position={[G.groundArmLen, 0, 0]}>
            <sphereGeometry args={[0.09, 16, 12]} />
            <meshBasicMaterial ref={glow} color="#C49B45" transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
