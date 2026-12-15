import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createCoinFaceTexture } from './coinTextures';
import { StudioEnvironment } from './StudioEnvironment';

interface WalletCoinStack3DProps {
  balance: number;
  isSoftwareGl?: boolean;
}

const MAX_DISPLAY_COINS = 20;

const NativeOrbitControls: React.FC = () => {
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);

  const controls = useMemo(() => {
    const ctrl = new OrbitControls(camera, gl.domElement);
    ctrl.enableZoom = false;
    ctrl.enablePan = false;
    ctrl.enableDamping = true;
    ctrl.dampingFactor = 0.08;
    ctrl.maxPolarAngle = Math.PI / 2.1;
    ctrl.minPolarAngle = Math.PI / 4;
    return ctrl;
  }, [camera, gl.domElement]);

  useEffect(() => {
    return () => {
      controls.dispose();
    };
  }, [controls]);

  useFrame(() => {
    controls.update();
  });

  return null;
};

const CoinStackScene: React.FC<{ balance: number }> = ({ balance }) => {
  const stackGroupRef = useRef<THREE.Group>(null);
  const coinRefs = useRef<(THREE.Group | null)[]>([]);
  const visibleCount = Math.min(Math.max(balance, 0), MAX_DISPLAY_COINS);

  const topFaceTexture = useMemo(() => createCoinFaceTexture(String(balance), 'TOTAL'), [balance]);

  useEffect(() => {
    return () => {
      topFaceTexture.dispose();
    };
  }, [topFaceTexture]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (stackGroupRef.current) {
      stackGroupRef.current.rotation.y = t * 0.35;
    }

    for (let i = 0; i < MAX_DISPLAY_COINS; i++) {
      const coin = coinRefs.current[i];
      if (!coin) continue;
      const isVisible = i < visibleCount;
      const targetScale = isVisible ? 1 : 0.001;
      const targetY = isVisible ? i * 0.145 : i * 0.145 + 1.4;

      coin.position.y = THREE.MathUtils.damp(coin.position.y, targetY, 6, delta);
      const s = THREE.MathUtils.damp(coin.scale.x, targetScale, 8, delta);
      coin.scale.set(s, s, s);
      coin.visible = s > 0.03;
    }
  });

  const centerYOffset = -Math.min(visibleCount, 12) * 0.055 - 0.5;

  return (
    <group position={[0, centerYOffset, 0]}>
      {/* Glowing Neon Pedestal Base */}
      <mesh position={[0, -0.14, 0]}>
        <cylinderGeometry args={[1.45, 1.6, 0.14, 48]} />
        <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.065, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.46, 0.025, 12, 64]} />
        <meshStandardMaterial color="#14B8A6" emissive="#14B8A6" emissiveIntensity={1.6} />
      </mesh>

      {/* Stacked Gold Coins */}
      <group ref={stackGroupRef}>
        {Array.from({ length: MAX_DISPLAY_COINS }).map((_, i) => {
          const isTopCoin = i === visibleCount - 1;
          const xOffset = Math.sin(i * 1.7) * 0.035;
          const zOffset = Math.cos(i * 2.1) * 0.035;
          return (
            <group
              key={i}
              ref={(el) => {
                coinRefs.current[i] = el;
              }}
              position={[xOffset, i * 0.145, zOffset]}
            >
              <mesh>
                <cylinderGeometry args={[0.92, 0.92, 0.12, 36]} />
                <meshStandardMaterial color="#F59E0B" metalness={0.88} roughness={0.22} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.92, 0.032, 10, 36]} />
                <meshStandardMaterial color="#FDE047" metalness={0.94} roughness={0.14} />
              </mesh>
              {isTopCoin && (
                <mesh position={[0, 0.063, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[0.86, 36]} />
                  <meshStandardMaterial
                    key={`top-${balance}`}
                    map={topFaceTexture}
                    metalness={0.55}
                    roughness={0.26}
                  />
                </mesh>
              )}
            </group>
          );
        })}
      </group>
    </group>
  );
};

const WalletCoinStack3D: React.FC<WalletCoinStack3DProps> = ({
  balance,
  isSoftwareGl = false,
}) => {
  return (
    <Canvas
      dpr={isSoftwareGl ? 1 : [1, 1.5]}
      camera={{ position: [0, 1.85, 4.3], fov: 40 }}
      gl={{ antialias: !isSoftwareGl, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
      }}
      className="h-full w-full"
    >
      <StudioEnvironment />
      <hemisphereLight args={['#A5B4FC', '#0F172A', 0.85]} />
      <directionalLight position={[4, 6, 4]} intensity={1.7} color="#FEF3C7" />
      <pointLight position={[-3, 2, 2]} intensity={1.6} color="#6366F1" />
      <pointLight position={[3, 1, -2]} intensity={1.4} color="#14B8A6" />

      <CoinStackScene balance={balance} />

      <NativeOrbitControls />
    </Canvas>
  );
};

export default WalletCoinStack3D;
