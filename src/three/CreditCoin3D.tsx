import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createCoinFaceTexture } from './coinTextures';
import { StudioEnvironment } from './StudioEnvironment';

interface CreditCoin3DProps {
  balance: number;
  isSoftwareGl?: boolean;
}

const RotatingCreditCoin: React.FC<{ balance: number }> = ({ balance }) => {
  const coinRef = useRef<THREE.Group>(null);
  const faceTexture = useMemo(() => createCoinFaceTexture(String(balance), 'CR'), [balance]);

  useEffect(() => {
    return () => {
      faceTexture.dispose();
    };
  }, [faceTexture]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (coinRef.current) {
      coinRef.current.rotation.y = t * 1.15;
      coinRef.current.rotation.x = Math.sin(t * 1.4) * 0.12;
    }
  });

  return (
    <group ref={coinRef}>
      <mesh>
        <torusGeometry args={[1.05, 0.13, 18, 40]} />
        <meshStandardMaterial
          color="#FACC15"
          metalness={0.92}
          roughness={0.16}
          emissive="#F59E0B"
          emissiveIntensity={0.22}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.0, 1.0, 0.18, 40]} />
        <meshStandardMaterial color="#F59E0B" metalness={0.86} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0, 0.098]}>
        <circleGeometry args={[0.92, 40]} />
        <meshStandardMaterial key={`front-${balance}`} map={faceTexture} metalness={0.55} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0, -0.098]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[0.92, 40]} />
        <meshStandardMaterial key={`back-${balance}`} map={faceTexture} metalness={0.55} roughness={0.25} />
      </mesh>
    </group>
  );
};

const CreditCoin3D: React.FC<CreditCoin3DProps> = ({ balance, isSoftwareGl = false }) => {
  return (
    <Canvas
      dpr={isSoftwareGl ? 1 : [1, 1.75]}
      camera={{ position: [0, 0, 3.1], fov: 42 }}
      gl={{ antialias: !isSoftwareGl, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
      }}
      className="h-full w-full"
    >
      <StudioEnvironment />
      <hemisphereLight args={['#FEF9C3', '#0F172A', 0.9]} />
      <directionalLight position={[3, 4, 4]} intensity={1.8} color="#FEF3C7" />
      <pointLight position={[-3, -2, 3]} intensity={1.4} color="#14B8A6" />

      <RotatingCreditCoin balance={balance} />
    </Canvas>
  );
};

export default CreditCoin3D;
