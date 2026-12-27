'use client';

import { useEffect, useRef } from 'react';

const CONTINENTS: [number, number][][] = [
  // Africa
  [
    [35.8, -5.8], [36.8, 3.0], [36.9, 10.2], [33.0, 11.5], [32.9, 13.2], [32.2, 20.0],
    [31.3, 27.0], [31.2, 32.3], [29.9, 32.5], [27.5, 33.8], [22.0, 36.8], [19.6, 37.2],
    [15.6, 39.5], [12.6, 43.3], [11.6, 51.3], [9.5, 50.8], [4.5, 48.0], [2.0, 45.3],
    [-0.5, 42.5], [-4.0, 39.7], [-10.5, 40.5], [-15.0, 40.7], [-20.0, 35.0], [-25.9, 32.6],
    [-29.8, 31.0], [-34.0, 25.7], [-34.8, 20.0], [-33.9, 18.4], [-28.6, 16.5], [-22.9, 14.5],
    [-16.0, 11.8], [-8.8, 13.2], [-5.8, 12.2], [4.0, 9.2], [5.5, 5.0], [6.4, 3.4],
    [5.0, -1.0], [4.3, -7.5], [6.3, -10.8], [9.5, -13.3], [14.7, -17.4], [18.1, -16.0],
    [21.0, -17.0], [28.0, -12.0], [33.6, -7.6], [35.8, -5.8]
  ],
  // Europe & Mediterranean
  [
    [36.1, -5.3], [38.7, -9.1], [42.0, -8.9], [43.5, -1.8], [47.0, -2.5], [48.4, -4.5],
    [49.6, -1.6], [50.9, 1.8], [53.5, 6.5], [55.0, 8.5], [57.5, 10.5], [55.5, 12.5],
    [54.0, 19.0], [58.0, 21.5], [60.0, 25.0], [65.0, 25.0], [70.0, 28.0], [71.2, 25.8],
    [68.0, 15.0], [62.0, 5.0], [58.0, 6.0], [54.0, 9.0], [51.0, 3.0], [44.0, -1.0],
    [43.3, 5.4], [44.4, 8.9], [41.9, 12.5], [38.2, 15.6], [40.1, 18.0], [45.0, 13.0],
    [41.0, 20.0], [38.0, 23.5], [41.0, 28.9], [44.0, 29.0], [46.5, 30.8], [45.0, 37.0],
    [42.0, 41.5], [41.0, 37.0], [41.0, 29.0], [37.0, 27.0], [36.0, 36.0], [32.0, 34.5],
    [31.2, 32.3], [32.9, 13.2], [36.9, 10.2], [36.0, -5.3]
  ],
  // British Isles
  [
    [50.5, -3.5], [50.0, -5.7], [51.5, -5.0], [53.0, -4.5], [54.5, -3.0], [56.0, -5.5],
    [58.6, -3.1], [57.5, -2.0], [55.0, -1.5], [52.5, 1.8], [51.0, 1.4], [50.5, -3.5]
  ],
  // North America
  [
    [8.9, -79.5], [10.0, -83.0], [15.0, -88.0], [21.0, -87.0], [19.0, -96.0], [26.0, -97.0],
    [30.0, -90.0], [25.0, -80.5], [32.0, -80.0], [35.2, -75.5], [40.7, -74.0], [44.0, -69.0],
    [45.0, -63.0], [49.0, -55.0], [55.0, -60.0], [60.0, -65.0], [62.0, -75.0], [55.0, -85.0],
    [58.0, -94.0], [65.0, -100.0], [70.0, -130.0], [71.3, -156.7], [65.5, -168.0], [60.0, -165.0],
    [55.0, -160.0], [59.0, -140.0], [54.0, -130.0], [49.0, -124.0], [45.0, -124.0], [37.8, -122.4],
    [32.0, -117.0], [23.0, -110.0], [24.0, -107.0], [16.0, -98.0], [14.0, -92.0], [8.9, -79.5]
  ],
  // South America
  [
    [8.9, -79.5], [11.0, -74.0], [10.5, -66.9], [8.0, -60.0], [5.0, -52.0], [-1.4, -48.5],
    [-3.7, -38.5], [-5.8, -35.2], [-13.0, -38.5], [-22.9, -43.2], [-28.0, -49.0], [-34.6, -58.4],
    [-41.0, -63.0], [-50.0, -68.0], [-55.0, -67.0], [-52.0, -75.0], [-45.0, -75.0], [-33.0, -71.6],
    [-20.0, -70.0], [-12.0, -77.0], [-2.2, -80.5], [2.0, -79.0], [8.9, -79.5]
  ],
  // Asia & Arabia & India
  [
    [30.0, 32.5], [21.5, 39.2], [12.8, 45.0], [15.0, 52.0], [23.6, 58.6], [25.2, 55.3],
    [30.0, 48.0], [27.0, 52.0], [25.0, 60.0], [24.8, 67.0], [19.0, 72.8], [8.1, 77.5],
    [13.0, 80.0], [21.0, 87.0], [22.5, 88.3], [16.8, 96.1], [12.0, 99.0], [1.3, 103.8],
    [6.0, 102.0], [10.5, 107.0], [16.0, 108.0], [21.0, 108.0], [22.3, 114.1], [31.2, 121.5],
    [37.0, 122.0], [39.0, 118.0], [40.0, 128.0], [43.0, 132.0], [50.0, 140.0], [55.0, 136.0],
    [60.0, 165.0], [70.0, 178.0], [73.0, 140.0], [73.0, 80.0], [68.0, 50.0], [55.0, 55.0],
    [42.0, 50.0], [38.0, 46.0], [30.0, 48.0], [30.0, 35.0]
  ]
];

const HUBS = [
  { name: 'Addis Ababa', code: 'ADD', lat: 9.0, lon: 38.7 },
  { name: 'Bengaluru', code: 'BLR', lat: 12.97, lon: 77.59 },
  { name: 'Frankfurt', code: 'FRA', lat: 50.1, lon: 8.7 },
  { name: 'Dubai', code: 'DXB', lat: 25.2, lon: 55.3 },
  { name: 'Cape Town', code: 'CPT', lat: -33.9, lon: 18.4 }
];

const ROUTES = [
  [0, 1],
  [0, 3],
  [3, 1],
  [3, 2],
  [0, 4]
];

export function GlobeCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = 0;
    let H = 0;
    let rafId = 0;
    let rotY = 0.67;
    const tiltX = 0.32;
    let isVisible = true;

    const packets = [
      { r: 0, p: 0.15, spd: 0.0022 },
      { r: 0, p: 0.68, spd: 0.0022 },
      { r: 1, p: 0.32, spd: 0.0024 },
      { r: 2, p: 0.42, spd: 0.0019 },
      { r: 3, p: 0.18, spd: 0.0018 },
      { r: 4, p: 0.55, spd: 0.002 }
    ];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = parent.clientWidth;
      H = parent.clientHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '120px 0px' }
    );
    observer.observe(canvas);
    window.addEventListener('resize', resize);

    const project = (latDeg: number, lonDeg: number, alt: number, cx: number, cy: number, R: number) => {
      const lat = (latDeg * Math.PI) / 180;
      const lon = (lonDeg * Math.PI) / 180;
      const d = lon - rotY;
      const cosLat = Math.cos(lat);
      const sinLat = Math.sin(lat);
      const cosD = Math.cos(d);
      const sinD = Math.sin(d);
      const cosTilt = Math.cos(tiltX);
      const sinTilt = Math.sin(tiltX);
      const x3 = cosLat * sinD;
      const y3 = sinLat * cosTilt - cosLat * cosD * sinTilt;
      const z3 = sinLat * sinTilt + cosLat * cosD * cosTilt;
      const rad = R * alt;
      return { x: cx + x3 * rad, y: cy - y3 * rad, z: z3 };
    };

    const slerp = (lat1Deg: number, lon1Deg: number, lat2Deg: number, lon2Deg: number, t: number) => {
      const lat1 = (lat1Deg * Math.PI) / 180;
      const lon1 = (lon1Deg * Math.PI) / 180;
      const lat2 = (lat2Deg * Math.PI) / 180;
      const lon2 = (lon2Deg * Math.PI) / 180;
      const v1 = [Math.cos(lat1) * Math.cos(lon1), Math.cos(lat1) * Math.sin(lon1), Math.sin(lat1)];
      const v2 = [Math.cos(lat2) * Math.cos(lon2), Math.cos(lat2) * Math.sin(lon2), Math.sin(lat2)];
      const dot = Math.max(-1, Math.min(1, v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]));
      const omega = Math.acos(dot);
      const sinO = Math.sin(omega);
      const s1 = sinO > 0.001 ? Math.sin((1 - t) * omega) / sinO : 1 - t;
      const s2 = sinO > 0.001 ? Math.sin(t * omega) / sinO : t;
      const vx = s1 * v1[0] + s2 * v2[0];
      const vy = s1 * v1[1] + s2 * v2[1];
      const vz = s1 * v1[2] + s2 * v2[2];
      const len = Math.hypot(vx, vy, vz) || 1;
      return {
        lat: (Math.asin(vz / len) * 180) / Math.PI,
        lon: (Math.atan2(vy / len, vx / len) * 180) / Math.PI
      };
    };

    const render = (t: number) => {
      if (isVisible && W > 0 && H > 0) {
        ctx.clearRect(0, 0, W, H);
        if (!prefersReduced) rotY += 0.0021;

        const cx = W * 0.5;
        const cy = H * 0.5;
        const R = W > 860 ? Math.min(W * 0.27, H * 0.38, 300) : Math.min(W * 0.4, H * 0.36, 220);

        // Cosmic halo
        const glow = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.48);
        glow.addColorStop(0, 'rgba(224,169,90,0.08)');
        glow.addColorStop(0.4, 'rgba(224,169,90,0.024)');
        glow.addColorStop(0.8, 'rgba(23,20,16,0.35)');
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.fillRect(cx - R * 1.55, cy - R * 1.55, R * 3.1, R * 3.1);

        // Sphere bedrock
        const bed = ctx.createRadialGradient(cx - R * 0.22, cy - R * 0.22, R * 0.15, cx, cy, R);
        bed.addColorStop(0, 'rgba(34,28,22,0.88)');
        bed.addColorStop(0.65, 'rgba(24,20,16,0.92)');
        bed.addColorStop(1, 'rgba(16,13,10,0.96)');
        ctx.fillStyle = bed;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();

        // Horizon ring
        ctx.strokeStyle = 'rgba(180,171,155,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.stroke();

        // Golden rim light
        const rim = ctx.createRadialGradient(cx + R * 0.25, cy - R * 0.25, R * 0.82, cx, cy, R);
        rim.addColorStop(0, 'transparent');
        rim.addColorStop(0.9, 'rgba(236,204,150,0.1)');
        rim.addColorStop(1, 'rgba(236,204,150,0.28)');
        ctx.fillStyle = rim;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();

        // Graticule latitudes
        ctx.strokeStyle = 'rgba(180,171,155,0.055)';
        ctx.lineWidth = 0.7;
        for (const la of [-60, -40, -20, 0, 20, 40, 60]) {
          let drawing = false;
          ctx.beginPath();
          for (let lo = -180; lo <= 180; lo += 5) {
            const pt = project(la, lo, 1, cx, cy, R);
            if (pt.z > -0.05) {
              if (!drawing) {
                ctx.moveTo(pt.x, pt.y);
                drawing = true;
              } else {
                ctx.lineTo(pt.x, pt.y);
              }
            } else {
              drawing = false;
            }
          }
          ctx.stroke();
        }

        // Graticule longitudes
        ctx.strokeStyle = 'rgba(180,171,155,0.045)';
        for (let m = 0; m < 360; m += 30) {
          let drawing = false;
          ctx.beginPath();
          for (let la = -80; la <= 80; la += 4) {
            const pt = project(la, m, 1, cx, cy, R);
            if (pt.z > -0.05) {
              if (!drawing) {
                ctx.moveTo(pt.x, pt.y);
                drawing = true;
              } else {
                ctx.lineTo(pt.x, pt.y);
              }
            } else {
              drawing = false;
            }
          }
          ctx.stroke();
        }

        // Continents
        for (const poly of CONTINENTS) {
          ctx.strokeStyle = 'rgba(232,198,142,0.34)';
          ctx.fillStyle = 'rgba(62,50,36,0.65)';
          ctx.lineWidth = 0.85;
          let started = false;
          ctx.beginPath();
          for (const [lat, lon] of poly) {
            const cp = project(lat, lon, 1, cx, cy, R);
            if (cp.z > -0.15) {
              if (!started) {
                ctx.moveTo(cp.x, cp.y);
                started = true;
              } else {
                ctx.lineTo(cp.x, cp.y);
              }
            }
          }
          if (started) {
            ctx.stroke();
            ctx.fill();
          }
        }

        // Night-side shading
        const shade = ctx.createRadialGradient(cx - R * 0.38, cy - R * 0.38, R * 0.25, cx, cy, R);
        shade.addColorStop(0, 'rgba(10,8,6,0)');
        shade.addColorStop(0.6, 'rgba(10,8,6,0.12)');
        shade.addColorStop(1, 'rgba(10,8,6,0.62)');
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();

        // Great-circle flight routes
        ROUTES.forEach(([fi, ti]) => {
          const from = HUBS[fi];
          const to = HUBS[ti];
          ctx.save();
          ctx.strokeStyle = 'rgba(224,169,90,0.42)';
          ctx.lineWidth = 1.25;
          let drawing = false;
          ctx.beginPath();
          for (let s = 0; s <= 28; s += 1) {
            const u = s / 28;
            const alt = 1 + Math.sin(u * Math.PI) * 0.16;
            const g = slerp(from.lat, from.lon, to.lat, to.lon, u);
            const pt = project(g.lat, g.lon, alt, cx, cy, R);
            if (pt.z > -0.1) {
              if (!drawing) {
                ctx.moveTo(pt.x, pt.y);
                drawing = true;
              } else {
                ctx.lineTo(pt.x, pt.y);
              }
            } else {
              drawing = false;
            }
          }
          ctx.stroke();
          ctx.restore();
        });

        // Streaming light packets
        packets.forEach((pk) => {
          if (!prefersReduced) {
            pk.p = (pk.p + pk.spd) % 1;
          }
          const [fi, ti] = ROUTES[pk.r];
          const from = HUBS[fi];
          const to = HUBS[ti];
          const alt = 1 + Math.sin(pk.p * Math.PI) * 0.16;
          const g = slerp(from.lat, from.lon, to.lat, to.lon, pk.p);
          const pt = project(g.lat, g.lon, alt, cx, cy, R);
          if (pt.z > -0.05) {
            ctx.fillStyle = '#f6e2b3';
            ctx.shadowColor = '#e0a95a';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 2.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        });

        // Hub beacons
        const pulse = (Math.sin(t * 0.004) + 1) / 2;
        HUBS.forEach((hub, idx) => {
          const pt = project(hub.lat, hub.lon, 1.01, cx, cy, R);
          if (pt.z > 0.05) {
            const isPrimary = idx === 0;
            ctx.strokeStyle = `rgba(224,169,90,${isPrimary ? 0.55 - pulse * 0.35 : 0.28})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, (isPrimary ? 6 : 4) + pulse * (isPrimary ? 10 : 4), 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = isPrimary ? '#e0a95a' : '#f1ebe0';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, isPrimary ? 3.5 : 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-full w-full pointer-events-none"
    />
  );
}
