import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Code2, Globe, Music, Palette, BookOpen, Briefcase } from 'lucide-react';
import { SkillCategory } from '../types/skillswap';
import { detectWebGL } from '../utils/webglSupport';

interface CategoryIcon3DProps {
  category: SkillCategory;
  reducedMotion?: boolean;
}

/**
 * Shared singleton Three.js offscreen renderer for all 6 category 3D icons.
 * Prevents hitting browser WebGL context limits when rendering 14+ skill cards.
 */
interface SharedCategoryRenderer {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  meshes: Map<SkillCategory, THREE.Group>;
  targets: Map<HTMLCanvasElement, SkillCategory>;
  rafId: number | null;
  lastTick: number;
}

let sharedEngine: SharedCategoryRenderer | null = null;

function buildCategoryMesh(category: SkillCategory): THREE.Group {
  const group = new THREE.Group();

  if (category === SkillCategory.Programming) {
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 1.05, 1.05),
      new THREE.MeshStandardMaterial({
        color: '#6366F1',
        emissive: '#4338CA',
        emissiveIntensity: 0.45,
        metalness: 0.45,
        roughness: 0.2,
      }),
    );
    const frame = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.08, 12, 32),
      new THREE.MeshStandardMaterial({
        color: '#2DD4BF',
        emissive: '#14B8A6',
        emissiveIntensity: 0.6,
        metalness: 0.7,
        roughness: 0.2,
      }),
    );
    frame.rotation.x = Math.PI / 3;
    group.add(core, frame);
  } else if (category === SkillCategory.Languages) {
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 20, 20),
      new THREE.MeshStandardMaterial({
        color: '#14B8A6',
        emissive: '#0F766E',
        emissiveIntensity: 0.4,
        metalness: 0.35,
        roughness: 0.25,
      }),
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.02, 0.09, 12, 32),
      new THREE.MeshStandardMaterial({
        color: '#A5B4FC',
        emissive: '#6366F1',
        emissiveIntensity: 0.5,
        metalness: 0.6,
        roughness: 0.2,
      }),
    );
    ring.rotation.x = Math.PI / 2.5;
    ring.rotation.y = 0.4;
    group.add(globe, ring);
  } else if (category === SkillCategory.Music) {
    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.58, 0.2, 56, 12),
      new THREE.MeshStandardMaterial({
        color: '#FB7185',
        emissive: '#E11D48',
        emissiveIntensity: 0.4,
        metalness: 0.5,
        roughness: 0.2,
      }),
    );
    group.add(knot);
  } else if (category === SkillCategory.Design) {
    const gem = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.88, 0),
      new THREE.MeshStandardMaterial({
        color: '#A78BFA',
        emissive: '#7C3AED',
        emissiveIntensity: 0.45,
        metalness: 0.55,
        roughness: 0.16,
      }),
    );
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.07, 10, 28),
      new THREE.MeshStandardMaterial({
        color: '#FB923C',
        emissive: '#F97316',
        emissiveIntensity: 0.55,
      }),
    );
    orbit.rotation.y = Math.PI / 4;
    group.add(gem, orbit);
  } else if (category === SkillCategory.Academics) {
    const oct = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.9, 0),
      new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 0.45,
        metalness: 0.5,
        roughness: 0.2,
      }),
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.02, 0.07, 10, 28),
      new THREE.MeshStandardMaterial({
        color: '#818CF8',
        emissive: '#6366F1',
        emissiveIntensity: 0.5,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    group.add(oct, ring);
  } else {
    // Career: golden prism coin
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 0.24, 24),
      new THREE.MeshStandardMaterial({
        color: '#FBBF24',
        emissive: '#D97706',
        emissiveIntensity: 0.35,
        metalness: 0.85,
        roughness: 0.2,
      }),
    );
    disc.rotation.x = Math.PI / 2;
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(0.98, 0.09, 10, 28),
      new THREE.MeshStandardMaterial({
        color: '#F97316',
        emissive: '#EA580C',
        emissiveIntensity: 0.5,
      }),
    );
    group.add(disc, crown);
  }

  return group;
}

function getSharedEngine(): SharedCategoryRenderer | null {
  if (sharedEngine) return sharedEngine;
  const { supportsWebGL, isSoftwareGl } = detectWebGL();
  if (!supportsWebGL) return null;

  try {
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isSoftwareGl,
      powerPreference: 'low-power',
    });
    renderer.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
    renderer.setSize(88, 88);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 20);
    camera.position.set(0, 0.2, 3.6);
    camera.lookAt(0, 0, 0);

    const hemi = new THREE.HemisphereLight('#E0E7FF', '#0F172A', 1.1);
    const key = new THREE.DirectionalLight('#FFFFFF', 1.8);
    key.position.set(3, 4, 4);
    const rim = new THREE.PointLight('#14B8A6', 1.5);
    rim.position.set(-3, -2, 2);
    scene.add(hemi, key, rim);

    const meshes = new Map<SkillCategory, THREE.Group>();
    Object.values(SkillCategory).forEach((cat) => {
      const m = buildCategoryMesh(cat);
      m.visible = false;
      scene.add(m);
      meshes.set(cat, m);
    });

    sharedEngine = {
      renderer,
      scene,
      camera,
      meshes,
      targets: new Map(),
      rafId: null,
      lastTick: 0,
    };
    return sharedEngine;
  } catch {
    return null;
  }
}

function scheduleSharedLoop(engine: SharedCategoryRenderer) {
  if (engine.rafId !== null || engine.targets.size === 0) return;

  const tick = (now: number) => {
    if (engine.targets.size === 0) {
      engine.rafId = null;
      return;
    }

    // ~30fps cap keeps all 14 icons buttery smooth with minimal GPU budget
    if (now - engine.lastTick >= 32 && !engine.renderer.getContext().isContextLost()) {
      engine.lastTick = now;
      const t = now * 0.001;

      // Group targets by category so we only render each category ONCE per frame!
      const byCategory = new Map<SkillCategory, HTMLCanvasElement[]>();
      engine.targets.forEach((cat, canvas) => {
        const list = byCategory.get(cat) ?? [];
        list.push(canvas);
        byCategory.set(cat, list);
      });

      byCategory.forEach((canvases, cat) => {
        engine.meshes.forEach((m, k) => {
          m.visible = k === cat;
          if (k === cat) {
            m.rotation.y = t * 1.1;
            m.rotation.x = Math.sin(t * 0.9) * 0.3;
          }
        });
        engine.renderer.render(engine.scene, engine.camera);
        const src = engine.renderer.domElement;
        for (const dest of canvases) {
          const ctx = dest.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, dest.width, dest.height);
            ctx.drawImage(src, 0, 0, dest.width, dest.height);
          }
        }
      });
    }

    engine.rafId = requestAnimationFrame(tick);
  };

  engine.rafId = requestAnimationFrame(tick);
}

const FALLBACK_ICON_MAP: Record<SkillCategory, React.ComponentType<{ className?: string }>> = {
  [SkillCategory.Programming]: Code2,
  [SkillCategory.Languages]: Globe,
  [SkillCategory.Music]: Music,
  [SkillCategory.Design]: Palette,
  [SkillCategory.Academics]: BookOpen,
  [SkillCategory.Career]: Briefcase,
};

export const CategoryIcon3D: React.FC<CategoryIcon3DProps> = ({
  category,
  reducedMotion = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { supportsWebGL } = detectWebGL();
  const useFallback = reducedMotion || !supportsWebGL;

  useEffect(() => {
    if (useFallback) return;
    const canvas = canvasRef.current;
    const engine = getSharedEngine();
    if (!canvas || !engine) return;

    engine.targets.set(canvas, category);
    scheduleSharedLoop(engine);

    return () => {
      engine.targets.delete(canvas);
    };
  }, [category, useFallback]);

  if (useFallback) {
    const FallbackIcon = FALLBACK_ICON_MAP[category];
    return (
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-indigo-300 shadow-inner">
        <FallbackIcon className="h-5 w-5" />
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={88}
      height={88}
      aria-hidden="true"
      className="h-10 w-10 shrink-0"
    />
  );
};
