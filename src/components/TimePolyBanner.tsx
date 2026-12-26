import React, { useEffect, useRef } from 'react';

export type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

interface TimePolyBannerProps {
  period: DayPeriod;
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

function mulberry32(seed: number) {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

interface PeriodPalette {
  seed: number;
  low: [number, number, number];
  mid: [number, number, number];
  high: [number, number, number];
  edgeRgb: [number, number, number];
  orbX: number;
  orbY: number;
  orbCore: string;
  orbMid: string;
  specAlpha: number;
  glossRgb: [number, number, number];
}

const PERIOD_PALETTES: Record<DayPeriod, PeriodPalette> = {
  morning: {
    seed: 1091,
    low: [255, 224, 178],
    mid: [251, 176, 92],
    high: [255, 249, 232],
    edgeRgb: [255, 255, 255],
    orbX: 0.82,
    orbY: 0.28,
    orbCore: 'rgba(255, 250, 220, 0.92)',
    orbMid: 'rgba(245, 158, 11, 0.36)',
    specAlpha: 0.42,
    glossRgb: [255, 252, 235],
  },
  afternoon: {
    seed: 2243,
    low: [125, 211, 252],
    mid: [45, 212, 191],
    high: [236, 254, 255],
    edgeRgb: [255, 255, 255],
    orbX: 0.84,
    orbY: 0.24,
    orbCore: 'rgba(255, 255, 255, 0.95)',
    orbMid: 'rgba(56, 189, 248, 0.38)',
    specAlpha: 0.46,
    glossRgb: [240, 253, 255],
  },
  evening: {
    seed: 3371,
    low: [49, 26, 56],
    mid: [190, 74, 86],
    high: [253, 176, 116],
    edgeRgb: [254, 215, 170],
    orbX: 0.81,
    orbY: 0.38,
    orbCore: 'rgba(255, 224, 170, 0.94)',
    orbMid: 'rgba(249, 115, 22, 0.45)',
    specAlpha: 0.38,
    glossRgb: [255, 228, 196],
  },
  night: {
    seed: 4483,
    low: [5, 13, 26],
    mid: [15, 52, 74],
    high: [45, 212, 191],
    edgeRgb: [153, 246, 228],
    orbX: 0.83,
    orbY: 0.26,
    orbCore: 'rgba(226, 252, 255, 0.92)',
    orbMid: 'rgba(45, 212, 191, 0.32)',
    specAlpha: 0.36,
    glossRgb: [186, 246, 255],
  },
};

export const TimePolyBanner: React.FC<TimePolyBannerProps> = ({
  period,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const palette = PERIOD_PALETTES[period];
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let vertices: Vertex[] = [];
    let triangles: Triangle[] = [];
    let stars: { x: number; y: number; r: number; phase: number }[] = [];
    let rafId = 0;
    let disposed = false;

    const buildMesh = (w: number, h: number) => {
      const rand = mulberry32(palette.seed);
      const cols = Math.max(9, Math.round(w / 92));
      const rows = Math.max(4, Math.round(h / 54));
      const padX = w * 0.08;
      const padY = h * 0.14;
      const cellW = (w + padX * 2) / cols;
      const cellH = (h + padY * 2) / rows;

      vertices = [];
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const isEdge = r === 0 || c === 0 || r === rows || c === cols;
          const jx = isEdge ? 0 : (rand() - 0.5) * cellW * 0.58;
          const jy = isEdge ? 0 : (rand() - 0.5) * cellH * 0.58;
          vertices.push({
            baseX: -padX + c * cellW + jx,
            baseY: -padY + r * cellH + jy,
            phaseX: rand() * Math.PI * 2,
            phaseY: rand() * Math.PI * 2,
            phaseZ: rand() * Math.PI * 2,
            speedX: 0.42 + rand() * 0.38,
            speedY: 0.38 + rand() * 0.4,
            speedZ: 0.52 + rand() * 0.48,
            ampX: isEdge ? 0 : cellW * (0.09 + rand() * 0.07),
            ampY: isEdge ? 0 : cellH * (0.09 + rand() * 0.07),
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
          if ((r + c) % 2 === 0 || rand() > 0.45) {
            triangles.push({ a: i0, b: i1, c: i3, tint: rand() });
            triangles.push({ a: i0, b: i3, c: i2, tint: rand() });
          } else {
            triangles.push({ a: i0, b: i1, c: i2, tint: rand() });
            triangles.push({ a: i1, b: i3, c: i2, tint: rand() });
          }
        }
      }

      stars = [];
      if (period === 'night' || period === 'evening') {
        const starCount = period === 'night' ? 24 : 10;
        for (let i = 0; i < starCount; i++) {
          stars.push({
            x: 0.32 + rand() * 0.65,
            y: 0.08 + rand() * 0.55,
            r: 0.9 + rand() * 1.4,
            phase: rand() * Math.PI * 2,
          });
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
      if (prefersReduced) drawFrame(1.1);
    });
    ro.observe(canvas);

    const drawFrame = (tSec: number) => {
      if (width <= 0 || height <= 0) return;

      const lightX = (palette.orbX + Math.sin(tSec * 0.35) * 0.06) * width;
      const lightY = (palette.orbY + Math.cos(tSec * 0.28) * 0.06) * height;
      const lightZ = Math.max(width, height) * 0.48;

      const posX = new Float32Array(vertices.length);
      const posY = new Float32Array(vertices.length);
      const posZ = new Float32Array(vertices.length);

      for (let i = 0; i < vertices.length; i++) {
        const v = vertices[i];
        posX[i] = v.baseX + Math.sin(tSec * v.speedX + v.phaseX) * v.ampX;
        posY[i] = v.baseY + Math.cos(tSec * v.speedY + v.phaseY) * v.ampY;
        posZ[i] =
          Math.sin(tSec * v.speedZ + v.phaseZ) * 24 +
          Math.cos((v.baseX / Math.max(1, width)) * 4.5 + tSec * 0.5) * 14;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 0.65;
      ctx.lineJoin = 'round';

      // Smooth glossy low-poly faceted rendering with Blinn-Phong specular sheen
      for (let i = 0; i < triangles.length; i++) {
        const tri = triangles[i];
        const ax = posX[tri.a], ay = posY[tri.a], az = posZ[tri.a];
        const bx = posX[tri.b], by = posY[tri.b], bz = posZ[tri.b];
        const cx = posX[tri.c], cy = posY[tri.c], cz = posZ[tri.c];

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

        const centX = (ax + bx + cx) / 3;
        const centY = (ay + by + cy) / 3;
        const centZ = (az + bz + cz) / 3;
        let dx = lightX - centX;
        let dy = lightY - centY;
        let dz = lightZ - centZ;
        const dLen = Math.hypot(dx, dy, dz) || 1;
        dx /= dLen;
        dy /= dLen;
        dz /= dLen;

        const diff = Math.max(0, nx * dx + ny * dy + nz * dz);
        // Half-vector specular for glossy crystalline sheen
        let hx = dx;
        let hy = dy;
        let hz = dz + 1;
        const hLen = Math.hypot(hx, hy, hz) || 1;
        hx /= hLen;
        hy /= hLen;
        hz /= hLen;
        const spec = Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), 16);

        const radialGlow =
          1 - clamp(Math.hypot(centX - lightX, centY - lightY) / (width * 0.85), 0, 1);
        const shade = clamp(0.1 + diff * 0.56 + radialGlow * 0.34 + (tri.tint - 0.5) * 0.12, 0, 1);

        let r: number, g: number, b: number;
        if (shade < 0.55) {
          const t = shade / 0.55;
          r = lerp(palette.low[0], palette.mid[0], t);
          g = lerp(palette.low[1], palette.mid[1], t);
          b = lerp(palette.low[2], palette.mid[2], t);
        } else {
          const t = (shade - 0.55) / 0.45;
          r = lerp(palette.mid[0], palette.high[0], t);
          g = lerp(palette.mid[1], palette.high[1], t);
          b = lerp(palette.mid[2], palette.high[2], t);
        }

        // Add specular glossy highlight
        const specMix = clamp(spec * palette.specAlpha, 0, 0.65);
        r = Math.round(lerp(r, palette.glossRgb[0], specMix));
        g = Math.round(lerp(g, palette.glossRgb[1], specMix));
        b = Math.round(lerp(b, palette.glossRgb[2], specMix));

        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.lineTo(cx, cy);
        ctx.closePath();
        ctx.fillStyle = `rgb(${clamp(r, 0, 255)}, ${clamp(g, 0, 255)}, ${clamp(b, 0, 255)})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(${palette.edgeRgb[0]}, ${palette.edgeRgb[1]}, ${palette.edgeRgb[2]}, ${(0.08 + spec * 0.28 + radialGlow * 0.12).toFixed(3)})`;
        ctx.stroke();
      }

      // Radiant glowing solar / lunar atmospheric bloom
      const orbRadius = Math.max(width, height) * 0.34;
      const orbGrad = ctx.createRadialGradient(lightX, lightY, 4, lightX, lightY, orbRadius);
      orbGrad.addColorStop(0, palette.orbCore);
      orbGrad.addColorStop(0.24, palette.orbMid);
      orbGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = orbGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle traveling glossy sheen sweep across facets
      const sweepPos = ((tSec * 0.12) % 1.8) - 0.4;
      const sheenX = sweepPos * width;
      const sheenGrad = ctx.createLinearGradient(sheenX - 180, 0, sheenX + 180, height);
      sheenGrad.addColorStop(0, 'rgba(255,255,255,0)');
      sheenGrad.addColorStop(0.5, period === 'night' ? 'rgba(94,234,212,0.14)' : 'rgba(255,255,255,0.2)');
      sheenGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = 'source-over';

      // Delicate twinkling stars for evening/night
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const alpha = 0.25 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(tSec * 1.6 + st.phase), 2);
        ctx.beginPath();
        ctx.arc(st.x * width, st.y * height, st.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 252, 240, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    };

    const start = performance.now();
    let lastDraw = 0;
    const loop = (now: number) => {
      if (disposed) return;
      if (now - lastDraw >= 34) {
        lastDraw = now;
        drawFrame((now - start) * 0.001);
      }
      rafId = requestAnimationFrame(loop);
    };

    if (prefersReduced) {
      drawFrame(1.1);
    } else {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [period]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block w-full h-full ${className}`}
    />
  );
};
