import { useEffect, useState } from 'react';

export interface GraphicsCapabilities {
  supportsWebGL: boolean;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
  isMobileViewport: boolean;
  isLowEndDevice: boolean;
  shouldRenderFull3D: boolean;
}

let cachedWebGLCheck: { supportsWebGL: boolean; isSoftwareGl: boolean } | null = null;

export function detectWebGL(): { supportsWebGL: boolean; isSoftwareGl: boolean } {
  if (cachedWebGLCheck) return cachedWebGLCheck;
  if (typeof document === 'undefined') {
    return { supportsWebGL: false, isSoftwareGl: true };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      cachedWebGLCheck = { supportsWebGL: false, isSoftwareGl: true };
      return cachedWebGLCheck;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    cachedWebGLCheck = { supportsWebGL: true, isSoftwareGl };
    return cachedWebGLCheck;
  } catch {
    cachedWebGLCheck = { supportsWebGL: false, isSoftwareGl: true };
    return cachedWebGLCheck;
  }
}

export function useGraphicsCapabilities(): GraphicsCapabilities {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 640;
  });

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    motionQuery.addEventListener('change', onMotionChange);

    const onResize = () => setIsMobileViewport(window.innerWidth < 640);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      motionQuery.removeEventListener('change', onMotionChange);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const { supportsWebGL, isSoftwareGl } = detectWebGL();
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency ?? 4 : 4;
  const mem =
    typeof navigator !== 'undefined'
      ? ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4)
      : 4;
  const isLowEndDevice = cores <= 2 || mem <= 2;

  return {
    supportsWebGL,
    isSoftwareGl,
    prefersReducedMotion,
    isMobileViewport,
    isLowEndDevice,
    shouldRenderFull3D: supportsWebGL && !prefersReducedMotion && !isLowEndDevice,
  };
}
