import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Grid, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../state/store';
import { Electroscope, damp } from './Electroscope';
import { Charges } from './Charges';
import { Rod } from './Rod';
import { Ground } from './Ground';
import { Particles } from './Particles';
import { CameraRig } from './CameraRig';
import { live } from './geometry';

/** Drives shared animated values (vision transition, explode, intro reveal). */
function Driver() {
  const lastVisionRev = useRef(useStore.getState().visionRev);
  const scanT = useRef(1);
  const key = useRef<THREE.SpotLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.AmbientLight>(null);
  const introStart = useRef<number | null>(null);

  useFrame((state, dt) => {
    const st = useStore.getState();
    const reduce = st.settings.reducedMotion;
    live.time += dt;
    const d = Math.min(dt, 0.05);

    // Vision transition with a top-to-bottom reveal sweep.
    if (st.visionRev !== lastVisionRev.current) {
      lastVisionRev.current = st.visionRev;
      if (st.vision === 'charge') scanT.current = 0;
    }
    const vTarget = st.vision === 'charge' ? 1 : 0;
    live.visionMix = reduce ? vTarget : damp(live.visionMix, vTarget, 4.5, d);
    if (scanT.current < 1) {
      scanT.current = reduce ? 1 : Math.min(1, scanT.current + d / 1.1);
      const e = 1 - Math.pow(1 - scanT.current, 3);
      live.scanY = THREE.MathUtils.lerp(3.2, -2.4, e);
    } else live.scanY = -10;

    live.explode = reduce ? (st.exploded ? 1 : 0) : damp(live.explode, st.exploded ? 1 : 0, 3.5, d);

    // Intro: lights rise from darkness.
    if (st.mode === 'intro') {
      if (introStart.current === null) introStart.current = state.clock.elapsedTime;
      const t = (state.clock.elapsedTime - introStart.current) / 2.6;
      live.reveal = reduce ? 1 : Math.min(1, Math.max(0, t));
    } else live.reveal = damp(live.reveal, 1, 4, d);
    const r = live.reveal * live.reveal * (3 - 2 * live.reveal);
    if (key.current) key.current.intensity = 95 * r;
    if (rim.current) rim.current.intensity = 1.6 * r;
    if (fill.current) fill.current.intensity = 0.15 + 0.45 * r;
  });

  const lite = useStore((s) => s.settings.lite);
  return (
    <>
      <ambientLight ref={fill} intensity={0.5} color="#ffffff" />
      <spotLight
        ref={key}
        position={[4.5, 7.5, 5.5]}
        angle={0.42}
        penumbra={0.85}
        intensity={95}
        color="#fff3dc"
        castShadow={!lite}
        shadow-mapSize-width={lite ? 512 : 1024}
        shadow-mapSize-height={lite ? 512 : 1024}
        shadow-bias={-0.0004}
      />
      <directionalLight ref={rim} position={[-5, 3, -6]} intensity={2.2} color="#dfe8ff" />
    </>
  );
}

function Floor() {
  const lite = useStore((s) => s.settings.lite);
  return (
    <group position={[0, -1.74, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[30, 64]} />
        <meshStandardMaterial color="#f1f4f9" roughness={0.95} metalness={0} />
      </mesh>
      <Grid
        position={[0, 0.002, 0]}
        args={[40, 40]}
        cellSize={0.25}
        cellThickness={0.5}
        cellColor="#d9dfe8"
        sectionSize={1}
        sectionThickness={0.9}
        sectionColor="#b9c4d4"
        fadeDistance={16}
        fadeStrength={1.6}
        infiniteGrid
      />
      {!lite && <ContactShadows position={[0, 0.004, 0]} opacity={0.4} scale={6} blur={2.4} far={3} resolution={512} frames={1} color="#000000" />}
    </group>
  );
}

function Lighting() {
  const lite = useStore((s) => s.settings.lite);
  // Procedural studio environment (no HDR files, no network).
  return (
    <Environment resolution={lite ? 64 : 256} frames={1} environmentIntensity={1.15}>
      <color attach="background" args={['#59626f']} />
      <Lightformer form="rect" intensity={5} color="#fff4e0" position={[0, 6, 0]} scale={[10, 3, 1]} rotation-x={Math.PI / 2} />
      <Lightformer form="rect" intensity={4} color="#ffffff" position={[6, 1.5, 2]} scale={[2, 8, 1]} rotation-y={-Math.PI / 2} />
      <Lightformer form="rect" intensity={2.4} color="#e6eeff" position={[-6, 1, -1]} scale={[2, 8, 1]} rotation-y={Math.PI / 2} />
      <Lightformer form="rect" intensity={2.5} color="#ffe3b0" position={[0, 1.5, 7]} scale={[8, 3, 1]} />
      <Lightformer form="ring" intensity={3} color="#F0D38A" position={[2, 3, -5]} scale={2.5} />
    </Environment>
  );
}

function SceneContents() {
  const lite = useStore((s) => s.settings.lite);
  const selectPart = useStore((s) => s.selectPart);
  return (
    <>
      <color attach="background" args={['#ffffff']} />
      <fog attach="fog" args={['#ffffff', 16, 38]} />
      <Driver />
      <Lighting />
      <CameraRig />
      <group onPointerMissed={() => selectPart(null)}>
        <Electroscope />
        <Charges />
        <Rod />
        <Ground />
      </group>
      <Floor />
      <Particles count={lite ? 70 : 240} />
    </>
  );
}

class CanvasBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn('[ElectroLab] 3D renderer failed, switching to 2D fallback.', err);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function LabCanvas() {
  const lite = useStore((s) => s.settings.lite);
  const setWebgl = useStore((s) => s.setWebgl);
  const overlay = useStore((s) => s.overlay);
  const [hidden, setHidden] = useState(typeof document !== 'undefined' && document.hidden);
  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);

  return (
    <CanvasBoundary onError={() => setWebgl(false)}>
      <Canvas
        key={lite ? 'lite' : 'full'}
        frameloop={overlay || hidden ? 'never' : 'always'}
        shadows={!lite}
        dpr={lite ? 1 : [1, 2]}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
        camera={{ fov: 34, near: 0.1, far: 80, position: [0.4, 0.9, 15] }}
        onCreated={({ gl }) => {
          const el = gl.domElement;
          const lost = (e: Event) => {
            e.preventDefault();
            setWebgl(false);
          };
          el.addEventListener('webglcontextlost', lost);
          cleanup.current = () => el.removeEventListener('webglcontextlost', lost);
        }}
        aria-label="Interactive 3D gold-leaf electroscope"
      >
        <Suspense fallback={null}>
          <SceneContents />
        </Suspense>
      </Canvas>
    </CanvasBoundary>
  );
}
