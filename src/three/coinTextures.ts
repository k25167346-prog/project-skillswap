import * as THREE from 'three';

/**
 * Generates a crisp high-DPI procedural gold coin face CanvasTexture
 * displaying the credit number (or emblem) in sRGB color space.
 */
export function createCoinFaceTexture(label: string, subtitle: string = 'CREDITS'): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  // Radial gold metallic gradient
  const grad = ctx.createRadialGradient(cx - 60, cy - 60, 20, cx, cy, size * 0.52);
  grad.addColorStop(0, '#FEF08A');
  grad.addColorStop(0.35, '#FACC15');
  grad.addColorStop(0.75, '#D97706');
  grad.addColorStop(1, '#92400E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Outer milled ring
  ctx.strokeStyle = 'rgba(254, 249, 195, 0.7)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  // Inner engraved ring
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.37, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle radial ticks
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.4)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const r1 = size * 0.40;
    const r2 = size * 0.43;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
    ctx.stroke();
  }

  // Center embossed value
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Highlight/emboss shadow
  ctx.fillStyle = 'rgba(254, 249, 195, 0.75)';
  ctx.font = '800 164px Inter, system-ui, sans-serif';
  ctx.fillText(label, cx, cy - 16);

  ctx.fillStyle = '#451A03';
  ctx.font = '800 164px Inter, system-ui, sans-serif';
  ctx.fillText(label, cx, cy - 20);

  // Subtitle
  ctx.fillStyle = '#78350F';
  ctx.font = '700 42px Inter, system-ui, sans-serif';
  ctx.fillText(subtitle, cx, cy + 92);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
