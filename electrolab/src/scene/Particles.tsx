import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../state/store';

/** Restrained floating dust motes that catch the light. */
export function Particles({ count }: { count: number }) {
  const points = useRef<THREE.Points>(null);
  const { geo, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = Math.random() * 7 - 2;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
      speeds[i] = 0.03 + Math.random() * 0.08;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo, speeds };
  }, [count]);
  const mat = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,240,200,1)');
    grad.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
    return new THREE.PointsMaterial({
      size: 0.045,
      map: new THREE.CanvasTexture(c),
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.NormalBlending,
      color: '#C49B45',
    });
  }, []);

  useFrame((_, dt) => {
    if (useStore.getState().settings.reducedMotion || !points.current) return;
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = a.getY(i) + speeds[i] * dt;
      if (y > 5) y = -2;
      a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(y * 0.8 + i) * 0.0015);
    }
    a.needsUpdate = true;
  });

  return <points ref={points} geometry={geo} material={mat} />;
}
