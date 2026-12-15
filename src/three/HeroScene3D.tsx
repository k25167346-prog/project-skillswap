import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createCoinFaceTexture } from './coinTextures';
import { StudioEnvironment } from './StudioEnvironment';

interface HeroScene3DProps {
  isSoftwareGl?: boolean;
  reducedComplexity?: boolean;
}

interface OrbitNodeConfig {
  id: number;
  kind: 'sphere' | 'cube';
  radius: number;
  speed: number;
  phase: number;
  yAmp: number;
  inclination: number;
  size: number;
  color: string;
  emissive: string;
}

const ORBIT_NODES: OrbitNodeConfig[] = [
  { id: 1, kind: 'cube', radius: 2.35, speed: 0.36, phase: 0.0, yAmp: 0.35, inclination: 0.25, size: 0.42, color: '#6366F1', emissive: '#4F46E5' },
  { id: 2, kind: 'sphere', radius: 2.7, speed: 0.28, phase: 1.1, yAmp: 0.45, inclination: -0.2, size: 0.26, color: '#14B8A6', emissive: '#0D9488' },
  { id: 3, kind: 'cube', radius: 3.1, speed: 0.22, phase: 2.2, yAmp: 0.4, inclination: 0.35, size: 0.36, color: '#F97316', emissive: '#EA580C' },
  { id: 4, kind: 'sphere', radius: 2.1, speed: 0.42, phase: 3.3, yAmp: 0.3, inclination: -0.32, size: 0.22, color: '#A78BFA', emissive: '#7C3AED' },
  { id: 5, kind: 'cube', radius: 2.9, speed: 0.26, phase: 4.4, yAmp: 0.38, inclination: 0.18, size: 0.34, color: '#2DD4BF', emissive: '#14B8A6' },
  { id: 6, kind: 'sphere', radius: 3.35, speed: 0.19, phase: 5.3, yAmp: 0.5, inclination: -0.25, size: 0.28, color: '#FB923C', emissive: '#F97316' },
];

const HeroStarfield: React.FC<{ count: number }> = ({ count }) => {
  const pointsRef = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 11;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 4.8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4 - 1.2;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y = state.clock.getElapsedTime() * 0.03;
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        color="#A5B4FC"
        size={0.055}
        transparent
        opacity={0.65}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
};

const HeroOrbitSystem: React.FC<{ pointerRef: React.MutableRefObject<{ x: number; y: number }> }> = ({
  pointerRef,
}) => {
  const rootGroupRef = useRef<THREE.Group>(null);
  const coinGroupRef = useRef<THREE.Group>(null);
  const nodeRefs = useRef<(THREE.Mesh | null)[]>([]);

  const coinFaceTexture = useMemo(() => createCoinFaceTexture('1H', 'SKILL'), []);

  const cubeGeometries = useMemo(() => {
    return ORBIT_NODES.map((n) =>
      n.kind === 'cube' ? new RoundedBoxGeometry(n.size, n.size, n.size, 3, 0.08) : null,
    );
  }, []);

  useEffect(() => {
    return () => {
      coinFaceTexture.dispose();
      cubeGeometries.forEach((g) => g?.dispose());
    };
  }, [coinFaceTexture, cubeGeometries]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    if (rootGroupRef.current) {
      const targetRotY = pointerRef.current.x * 0.28;
      const targetRotX = -pointerRef.current.y * 0.16;
      rootGroupRef.current.rotation.y = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.y,
        targetRotY,
        4.5,
        delta,
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.x,
        targetRotX,
        4.5,
        delta,
      );
    }

    if (coinGroupRef.current) {
      coinGroupRef.current.rotation.y = t * 0.65;
      coinGroupRef.current.position.y = Math.sin(t * 1.4) * 0.1;
    }

    ORBIT_NODES.forEach((node, idx) => {
      const mesh = nodeRefs.current[idx];
      if (!mesh) return;
      const angle = t * node.speed + node.phase;
      mesh.position.x = Math.cos(angle) * node.radius;
      mesh.position.z = Math.sin(angle) * node.radius * 0.78;
      mesh.position.y =
        Math.sin(angle + node.inclination) * node.yAmp + Math.sin(t * 1.2 + node.phase) * 0.12;
      mesh.rotation.x += delta * 0.45;
      mesh.rotation.y += delta * 0.55;
    });
  });

  return (
    <group ref={rootGroupRef} position={[1.45, 0, 0]}>
      {/* Central Composite 3D Glowing Time-Credit Coin */}
      <group ref={coinGroupRef}>
        <mesh>
          <torusGeometry args={[0.98, 0.11, 20, 48]} />
          <meshStandardMaterial
            color="#FBBF24"
            metalness={0.92}
            roughness={0.18}
            emissive="#F59E0B"
            emissiveIntensity={0.25}
          />
        </mesh>

        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.94, 0.94, 0.15, 48]} />
          <meshStandardMaterial
            color="#F59E0B"
            metalness={0.85}
            roughness={0.22}
            emissive="#D97706"
            emissiveIntensity={0.18}
          />
        </mesh>

        <mesh position={[0, 0, 0.082]}>
          <circleGeometry args={[0.82, 48]} />
          <meshStandardMaterial
            map={coinFaceTexture}
            metalness={0.6}
            roughness={0.28}
            emissive="#FBBF24"
            emissiveIntensity={0.12}
          />
        </mesh>
        <mesh position={[0, 0, -0.082]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[0.82, 48]} />
          <meshStandardMaterial
            map={coinFaceTexture}
            metalness={0.6}
            roughness={0.28}
            emissive="#FBBF24"
            emissiveIntensity={0.12}
          />
        </mesh>

        {/* Neon Orbital Halo Rings */}
        <mesh rotation={[Math.PI / 2.6, 0.25, 0]}>
          <torusGeometry args={[1.65, 0.018, 12, 64]} />
          <meshStandardMaterial
            color="#6366F1"
            emissive="#6366F1"
            emissiveIntensity={1.2}
            roughness={0.2}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2.8, -0.3, 0]}>
          <torusGeometry args={[2.05, 0.015, 12, 64]} />
          <meshStandardMaterial
            color="#14B8A6"
            emissive="#14B8A6"
            emissiveIntensity={1.1}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Orbiting Skill Spheres & Rounded Cubes */}
      {ORBIT_NODES.map((node, idx) =>
        node.kind === 'cube' && cubeGeometries[idx] ? (
          <mesh
            key={node.id}
            ref={(el) => {
              nodeRefs.current[idx] = el;
            }}
            geometry={cubeGeometries[idx]!}
          >
            <meshStandardMaterial
              color={node.color}
              emissive={node.emissive}
              emissiveIntensity={0.75}
              metalness={0.35}
              roughness={0.22}
            />
          </mesh>
        ) : (
          <mesh
            key={node.id}
            ref={(el) => {
              nodeRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[node.size, 24, 24]} />
            <meshStandardMaterial
              color={node.color}
              emissive={node.emissive}
              emissiveIntensity={0.8}
              metalness={0.25}
              roughness={0.18}
            />
          </mesh>
        ),
      )}
    </group>
  );
};

const HeroScene3D: React.FC<HeroScene3DProps> = ({ isSoftwareGl = false, reducedComplexity = false }) => {
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  return (
    <Canvas
      dpr={isSoftwareGl ? 1 : [1, 1.5]}
      camera={{ position: [0, 0.25, 6.2], fov: 44 }}
      gl={{
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
      }}
      className="h-full w-full"
    >
      <StudioEnvironment />
      <hemisphereLight args={['#818CF8', '#0F172A', 0.85]} />
      <directionalLight position={[5, 6, 5]} intensity={1.6} color="#FEF3C7" />
      <pointLight position={[-4, 2, 3]} intensity={2.0} color="#6366F1" />
      <pointLight position={[4, -2, 3]} intensity={1.8} color="#14B8A6" />
      <pointLight position={[0, 3, -3]} intensity={1.4} color="#F97316" />

      <HeroOrbitSystem pointerRef={pointerRef} />

      {!reducedComplexity && <HeroStarfield count={isSoftwareGl ? 20 : 42} />}
    </Canvas>
  );
};

export default HeroScene3D;
