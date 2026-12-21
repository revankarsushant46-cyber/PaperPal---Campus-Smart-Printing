import React, { useEffect, useRef } from 'react';

interface PolyPaperCanvasProps {
  variant?: 'teal-night' | 'paper-breeze';
  density?: number;
  className?: string;
}

interface Vertex {
  baseX: number;
  baseY: number;
  phaseX: number;
  phaseY: number;
  phaseZ: number;
  speedX: number;
  speedY: number;
  speedZ: number;
  ampX: number;
  ampY: number;
  edge: boolean;
}

interface Triangle {
  a: number;
  b: number;
  c: number;
  tint: number;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

// Deterministic pseudo-random so mesh looks curated every mount
function mulberry32(seed: number) {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export const PolyPaperCanvas: React.FC<PolyPaperCanvasProps> = ({
  variant = 'teal-night',
  density = 6,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.4,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let cols = density;
    let rows = density;
    let vertices: Vertex[] = [];
    let triangles: Triangle[] = [];
    let rafId = 0;
    let disposed = false;

    const buildMesh = (w: number, h: number) => {
      const rand = mulberry32(variant === 'teal-night' ? 4219 : 8831);
      const aspect = Math.max(0.5, w / Math.max(1, h));
      if (aspect >= 1.8) {
        cols = Math.round(density * 1.6);
        rows = Math.max(5, Math.round(density * 0.65));
      } else if (aspect >= 1.2) {
        cols = Math.round(density * 1.25);
        rows = Math.max(6, Math.round(density * 0.85));
      } else {
        cols = density;
        rows = Math.round(density * 1.15);
      }

      const padX = w * 0.08;
      const padY = h * 0.08;
      const cellW = (w + padX * 2) / cols;
      const cellH = (h + padY * 2) / rows;

      vertices = [];
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const isEdge = r === 0 || c === 0 || r === rows || c === cols;
          const jitterX = isEdge ? 0 : (rand() - 0.5) * cellW * 0.62;
          const jitterY = isEdge ? 0 : (rand() - 0.5) * cellH * 0.62;
          vertices.push({
            baseX: -padX + c * cellW + jitterX,
            baseY: -padY + r * cellH + jitterY,
            phaseX: rand() * Math.PI * 2,
            phaseY: rand() * Math.PI * 2,
            phaseZ: rand() * Math.PI * 2,
            speedX: 0.35 + rand() * 0.35,
            speedY: 0.32 + rand() * 0.38,
            speedZ: 0.42 + rand() * 0.45,
            ampX: isEdge ? 0 : cellW * (0.1 + rand() * 0.08),
            ampY: isEdge ? 0 : cellH * (0.1 + rand() * 0.08),
            edge: isEdge,
          });
        }
      }

      triangles = [];
      const stride = cols + 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i0 = r * stride + c;
          const i1 = i0 + 1;
          const i2 = i0 + stride;
          const i3 = i2 + 1;
          if ((r + c) % 2 === 0 || rand() > 0.42) {
            triangles.push({ a: i0, b: i1, c: i3, tint: rand() });
            triangles.push({ a: i0, b: i3, c: i2, tint: rand() });
          } else {
            triangles.push({ a: i0, b: i1, c: i2, tint: rand() });
            triangles.push({ a: i1, b: i3, c: i2, tint: rand() });
          }
        }
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildMesh(width, height);
    };

    resize();

    const ro = new ResizeObserver(() => {
      resize();
      if (prefersReduced) {
        drawFrame(0.8);
      }
    });
    ro.observe(canvas);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current.x = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      pointerRef.current.y = clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      pointerRef.current.active = true;
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);

    const computePalette = (lightVal: number, tint: number) => {
      const l = clamp(lightVal, 0, 1);
      if (variant === 'teal-night') {
        // Rich architectural dark-slate -> deep ocean teal -> luminous seafoam highlights
        const r = Math.round(lerp(8, 52, Math.pow(l, 1.35)) + tint * 8);
        const g = Math.round(lerp(22, 198, Math.pow(l, 1.05)) + tint * 10);
        const b = Math.round(lerp(32, 188, Math.pow(l, 0.98)) + tint * 8);
        const strokeAlpha = 0.08 + l * 0.14;
        return {
          fill: `rgb(${clamp(r, 0, 255)}, ${clamp(g, 0, 255)}, ${clamp(b, 0, 255)})`,
          stroke: `rgba(153, 246, 228, ${strokeAlpha.toFixed(3)})`,
        };
      }
      // paper-breeze: warm origami paper facets with cool teal specular
      const r = Math.round(lerp(214, 248, l) - tint * 8);
      const g = Math.round(lerp(228, 250, l) - tint * 4);
      const b = Math.round(lerp(226, 246, l) - tint * 2);
      const strokeAlpha = 0.16 + l * 0.1;
      return {
        fill: `rgb(${clamp(r, 0, 255)}, ${clamp(g, 0, 255)}, ${clamp(b, 0, 255)})`,
        stroke: `rgba(15, 118, 110, ${strokeAlpha.toFixed(3)})`,
      };
    };

    const drawFrame = (tSec: number) => {
      if (width <= 0 || height <= 0) return;

      // Drifting virtual light source + smooth pointer influence
      const driftX = 0.5 + Math.cos(tSec * 0.28) * 0.28;
      const driftY = 0.35 + Math.sin(tSec * 0.22) * 0.22;
      const lx = (pointerRef.current.active ? lerp(driftX, pointerRef.current.x, 0.45) : driftX) * width;
      const ly = (pointerRef.current.active ? lerp(driftY, pointerRef.current.y, 0.45) : driftY) * height;
      const lz = Math.max(width, height) * 0.6;

      // Update vertex positions smoothly
      const posX = new Float32Array(vertices.length);
      const posY = new Float32Array(vertices.length);
      const posZ = new Float32Array(vertices.length);

      for (let i = 0; i < vertices.length; i++) {
        const v = vertices[i];
        posX[i] = v.baseX + Math.sin(tSec * v.speedX + v.phaseX) * v.ampX;
        posY[i] = v.baseY + Math.cos(tSec * v.speedY + v.phaseY) * v.ampY;
        posZ[i] =
          (Math.sin(tSec * v.speedZ + v.phaseZ) * 28) +
          (Math.sin((v.baseX / Math.max(1, width)) * 5.2 + tSec * 0.45) * 14);
      }

      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 0.75;
      ctx.lineJoin = 'round';

      for (let i = 0; i < triangles.length; i++) {
        const tri = triangles[i];
        const ax = posX[tri.a], ay = posY[tri.a], az = posZ[tri.a];
        const bx = posX[tri.b], by = posY[tri.b], bz = posZ[tri.b];
        const cx = posX[tri.c], cy = posY[tri.c], cz = posZ[tri.c];

        // Compute triangle face normal for crisp flat-shaded low-poly lighting
        const ux = bx - ax, uy = by - ay, uz = bz - az;
        const vx = cx - ax, vy = cy - ay, vz = cz - az;
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        if (nz < 0) {
          nx = -nx;
          ny = -ny;
          nz = -nz;
        }
        const nLen = Math.hypot(nx, ny, nz) || 1;
        nx /= nLen;
        ny /= nLen;
        nz /= nLen;

        // Centroid to light vector
        const centX = (ax + bx + cx) / 3;
        const centY = (ay + by + cy) / 3;
        const centZ = (az + bz + cz) / 3;
        let dx = lx - centX;
        let dy = ly - centY;
        let dz = lz - centZ;
        const dLen = Math.hypot(dx, dy, dz) || 1;
        dx /= dLen;
        dy /= dLen;
        dz /= dLen;

        const diff = Math.max(0, nx * dx + ny * dy + nz * dz);
        const distFade = 1 - clamp(Math.hypot(centX - lx, centY - ly) / (Math.max(width, height) * 1.15), 0, 1);
        const lightVal = 0.14 + diff * 0.62 + distFade * 0.28;

        const palette = computePalette(lightVal, tri.tint);

        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.lineTo(cx, cy);
        ctx.closePath();
        ctx.fillStyle = palette.fill;
        ctx.fill();
        ctx.strokeStyle = palette.stroke;
        ctx.stroke();
      }
    };

    let isVisible = true;
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const vis = entries.some((e) => e.isIntersecting);
              isVisible = vis;
              if (vis && !prefersReduced && !disposed && rafId === 0) {
                rafId = requestAnimationFrame(loop);
              }
            },
            { threshold: 0.01 }
          )
        : null;
    io?.observe(canvas);

    const start = performance.now();
    let lastDraw = 0;
    const loop = (now: number) => {
      if (disposed) return;
      if (!isVisible) {
        rafId = 0;
        return;
      }
      if (now - lastDraw >= 32) {
        lastDraw = now;
        drawFrame((now - start) * 0.001);
      }
      rafId = requestAnimationFrame(loop);
    };

    if (prefersReduced) {
      drawFrame(0.8);
    } else {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      io?.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [variant, density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block w-full h-full ${className}`}
    />
  );
};
