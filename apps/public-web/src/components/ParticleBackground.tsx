'use client';

import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  type: 'dot' | 'circle' | 'square';
  gold: boolean;
  phase: number;
  pulseSpeed: number;
  rot: number;
  rotSpeed: number;
}

export function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let mx = -999;
    let my = -999;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const particles: Particle[] = Array.from({ length: 68 }, () => {
      const roll = Math.random();
      return {
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.00018,
        vy: -(Math.random() * 0.00016 + 0.00005),
        r: Math.random() * 2.1 + 0.7,
        type: roll < 0.28 ? 'square' : roll < 0.52 ? 'circle' : 'dot',
        gold: Math.random() < 0.42,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: Math.random() * 0.0018 + 0.0008,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.006
      };
    });

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };
    const onLeave = () => {
      mx = -999;
      my = -999;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      // Ambient warm gold corner wash
      const wash = ctx.createRadialGradient(width * 0.72, height * 0.22, 10, width * 0.72, height * 0.22, width * 0.5);
      wash.addColorStop(0, 'rgba(224, 169, 90, 0.055)');
      wash.addColorStop(1, 'transparent');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);

      // Subtle cursor radial glow
      if (mx > 0 && my > 0) {
        const glow = ctx.createRadialGradient(mx, my, 0, mx, my, 190);
        glow.addColorStop(0, 'rgba(224, 169, 90, 0.065)');
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.fillRect(mx - 190, my - 190, 380, 380);
      }

      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.rotSpeed;
          if (p.y < -0.04) {
            p.y = 1.04;
            p.x = Math.random();
          }
          if (p.x < -0.04) p.x = 1.04;
          if (p.x > 1.04) p.x = -0.04;
        }

        const px = p.x * width;
        const py = p.y * height;
        const pulse = 0.55 + 0.45 * Math.sin(t * p.pulseSpeed + p.phase);
        const alpha = (p.gold ? 0.42 : 0.24) * pulse;
        const color = p.gold ? '#e0a95a' : '#b4ab9b';

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.translate(px, py);

        if (p.type === 'square') {
          ctx.rotate(p.rot);
          ctx.strokeRect(-p.r, -p.r, p.r * 2, p.r * 2);
        } else if (p.type === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 1.15, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
