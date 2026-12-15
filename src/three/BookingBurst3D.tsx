import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface BookingBurst3DProps {
  burstKey: number;
  isSoftwareGl?: boolean;
}

const PARTICLE_COUNT = 72;
const _dummy = new THREE.Object3D();

interface ParticleState {
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  x: number;
  y: number;
  z: number;
  scale: number;
}

const PALETTE = [
  new THREE.Color('#FBBF24'), // gold
  new THREE.Color('#6366F1'), // indigo
  new THREE.Color('#14B8A6'), // teal
  new THREE.Color('#F97316'), // orange
];

const BurstParticles: React.FC<{ burstKey: number }> = ({ burstKey }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const particles = useMemo<ParticleState[]>(() => {
    return Array.from({ length: PARTICLE_COUNT }).map((_, idx) => {
      const angle = (idx / PARTICLE_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const speed = 2.6 + Math.random() * 4.2;
      return {
        x: (Math.random() - 0.5) * 0.4,
        y: -0.4 + (Math.random() - 0.5) * 0.3,
        z: (Math.random() - 0.5) * 0.4,
        vx: Math.cos(angle) * speed * 0.75,
        vy: 3.2 + Math.random() * 4.0,
        vz: Math.sin(angle) * speed * 0.55,
        rx: (Math.random() - 0.5) * 8,
        ry: (Math.random() - 0.5) * 8,
        rz: (Math.random() - 0.5) * 8,
        scale: 0.7 + Math.random() * 0.65,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [burstKey]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = particles[i];
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(p.scale, p.scale, p.scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      mesh.setColorAt(i, PALETTE[i % PALETTE.length]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
  }, [burstKey, particles]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const clampedDelta = Math.min(delta, 0.05);
    const elapsed = state.clock.getElapsedTime();
    const fade = Math.max(0, 1 - Math.max(0, elapsed - 1.4) / 1.0);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = particles[i];
      p.vy -= 9.2 * clampedDelta;
      p.x += p.vx * clampedDelta;
      p.y += p.vy * clampedDelta;
      p.z += p.vz * clampedDelta;

      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx * elapsed, p.ry * elapsed, p.rz * elapsed);
      const s = p.scale * fade;
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, PARTICLE_COUNT]}>
      <cylinderGeometry args={[0.14, 0.14, 0.04, 16]} />
      <meshStandardMaterial metalness={0.75} roughness={0.2} />
    </instancedMesh>
  );
};

const BookingBurst3D: React.FC<BookingBurst3DProps> = ({ burstKey, isSoftwareGl = false }) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    >
      <Canvas
        key={burstKey}
        dpr={isSoftwareGl ? 1 : [1, 1.5]}
        camera={{ position: [0, 0.5, 6.5], fov: 50 }}
        gl={{ antialias: !isSoftwareGl, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
        }}
        className="h-full w-full"
      >
        <ambientLight intensity={1.1} />
        <directionalLight position={[4, 6, 5]} intensity={2.0} color="#FEF3C7" />
        <pointLight position={[-4, 2, 3]} intensity={1.5} color="#6366F1" />
        <BurstParticles burstKey={burstKey} />
      </Canvas>
    </div>
  );
};

export default BookingBurst3D;
