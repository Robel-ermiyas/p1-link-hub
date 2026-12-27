'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

interface TechNode {
  name: string;
  icon: React.ReactNode;
}

const TECH_NODES: TechNode[] = [
  {
    name: 'Docker',
    icon: (
      <svg viewBox="0 0 24 24" className="h-12 w-12 fill-current">
        <path d="M13 3.5h2.4v2.4H13V3.5zm-3 0h2.4v2.4H10V3.5zm-3 0h2.4v2.4H7V3.5zm3 3h2.4v2.4H10V6.5zm3 0h2.4v2.4H13V6.5zm-6 0h2.4v2.4H7V6.5zm-3 0h2.4v2.4H4V6.5zm12 0h2.4v2.4H16V6.5zm6.2 4.1c-.6-.4-1.8-.5-2.8-.2-.1-1-.7-1.9-1.6-2.5l-.5-.3-.3.5c-.4.8-.5 2-.1 3-.5.2-1.2.5-2.3.5H1.7l-.1.7c-.2 2.3.2 4.8 1.6 6.6 1.3 1.8 3.4 2.7 6.2 2.7 5.8 0 10.2-2.7 12.2-7.8.8 0 2.5 0 3.4-1.8.1-.1.3-.6.4-.9l.1-.3-.9-.6z" />
      </svg>
    )
  },
  {
    name: 'JavaScript',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11">
        <rect x="2" y="2" width="20" height="20" rx="2.5" fill="currentColor" />
        <text x="19" y="19" textAnchor="end" fill="#171410" fontSize="11.5" fontWeight="800" fontFamily="system-ui, sans-serif">JS</text>
      </svg>
    )
  },
  {
    name: 'TypeScript',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11">
        <rect x="2" y="2" width="20" height="20" rx="2.5" fill="currentColor" />
        <text x="19" y="19" textAnchor="end" fill="#171410" fontSize="11.5" fontWeight="800" fontFamily="system-ui, sans-serif">TS</text>
      </svg>
    )
  },
  {
    name: 'React',
    icon: (
      <svg viewBox="0 0 24 24" className="h-12 w-12 stroke-current" fill="none" strokeWidth="1.4">
        <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
        <ellipse cx="12" cy="12" rx="10" ry="4.1" />
        <ellipse cx="12" cy="12" rx="10" ry="4.1" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="10" ry="4.1" transform="rotate(120 12 12)" />
      </svg>
    )
  },
  {
    name: 'Next.js',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11">
        <circle cx="12" cy="12" r="10.2" fill="currentColor" />
        <path d="M8.5 16.5V7.5l8.8 11.2M15.5 7.5v5.2" stroke="#171410" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    )
  },
  {
    name: 'GitHub',
    icon: (
      <svg viewBox="0 0 24 24" className="h-12 w-12 fill-current">
        <path d="M12 1.8A10.2 10.2 0 0 0 8.8 21.7c.5.1.7-.2.7-.5v-1.9c-2.9.6-3.5-1.2-3.5-1.2-.5-1.2-1.2-1.5-1.2-1.5-1-.7.1-.7.1-.7 1.1.1 1.6 1.1 1.6 1.1 1 1.6 2.5 1.2 3.1.9.1-.7.4-1.2.7-1.4-2.3-.3-4.8-1.2-4.8-5.2 0-1.1.4-2.1 1.1-2.8-.1-.3-.5-1.3.1-2.8 0 0 .9-.3 2.8 1.1a9.8 9.8 0 0 1 5.2 0c2-1.4 2.8-1.1 2.8-1.1.6 1.5.2 2.5.1 2.8.7.7 1.1 1.7 1.1 2.8 0 4-2.5 4.9-4.8 5.2.4.3.7 1 .7 2v2.9c0 .3.2.6.7.5A10.2 10.2 0 0 0 12 1.8z" />
      </svg>
    )
  },
  {
    name: 'Node.js',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11">
        <polygon points="12,1.5 21,6.7 21,17.3 12,22.5 3,17.3 3,6.7" fill="currentColor" />
        <text x="12" y="15.5" textAnchor="middle" fill="#171410" fontSize="9.5" fontWeight="800" fontFamily="system-ui, sans-serif">N</text>
      </svg>
    )
  },
  {
    name: 'Kubernetes',
    icon: (
      <svg viewBox="0 0 24 24" className="h-12 w-12">
        <polygon points="12,1.8 20.8,6.8 20.8,17.2 12,22.2 3.2,17.2 3.2,6.8" fill="currentColor" />
        <circle cx="12" cy="12" r="4.6" fill="none" stroke="#171410" strokeWidth="1.6" />
        <circle cx="12" cy="12" r="1.5" fill="#171410" />
        <path d="M12 4.5v3M12 16.5v3M5.5 8.2l2.6 1.5M15.9 14.3l2.6 1.5M18.5 8.2l-2.6 1.5M8.1 14.3l-2.6 1.5" stroke="#171410" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    )
  },
  {
    name: 'PostgreSQL',
    icon: (
      <svg viewBox="0 0 24 24" className="h-12 w-12 fill-none stroke-current" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3.5c-4.5 0-7.5 2.3-7.5 5.8 0 2 .9 3.6 2.2 4.6V19a1.5 1.5 0 0 0 3 0v-3.2c.7.2 1.5.3 2.3.3s1.6-.1 2.3-.3V19a1.5 1.5 0 0 0 3 0v-5.1c1.3-1 2.2-2.6 2.2-4.6 0-3.5-3-5.8-7.5-5.8z" fill="currentColor" fillOpacity="0.18" />
        <path d="M7.2 8.2c-1.5-.8-3-.3-3.5 1.3-.5 1.7.3 3.8 2 4.6M16.8 8.2c1.5-.8 3-.3 3.5 1.3.5 1.7-.3 3.8-2 4.6" />
        <circle cx="9.8" cy="9.2" r="0.9" fill="currentColor" stroke="none" />
        <circle cx="14.2" cy="9.2" r="0.9" fill="currentColor" stroke="none" />
        <path d="M11 12.2c.4 1 .9 2.4 1 3.8" />
      </svg>
    )
  },
  {
    name: 'Redis',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11">
        <polygon points="12,3 21.5,7.8 12,12.6 2.5,7.8" fill="currentColor" />
        <path d="M2.5 12.2L12 17l9.5-4.8M2.5 16.4L12 21.2l9.5-4.8" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  },
  {
    name: 'Tailwind CSS',
    icon: (
      <svg viewBox="0 0 24 24" className="h-12 w-12 fill-current">
        <path d="M12 5.5c-2.8 0-4.6 1.4-5.4 4.2 1.1-1.4 2.4-2 3.8-1.6.8.2 1.4.8 2 1.4 1 1 2.2 2.2 4.8 2.2 2.8 0 4.6-1.4 5.4-4.2-1.1 1.4-2.4 2-3.8 1.6-.8-.2-1.4-.8-2-1.4C15.8 6.7 14.6 5.5 12 5.5zM6.6 12.1c-2.8 0-4.6 1.4-5.4 4.2 1.1-1.4 2.4-2 3.8-1.6.8.2 1.4.8 2 1.4 1 1 2.2 2.2 4.8 2.2 2.8 0 4.6-1.4 5.4-4.2-1.1 1.4-2.4 2-3.8 1.6-.8-.2-1.4-.8-2-1.4-1-1-2.2-2.2-4.8-2.2z" />
      </svg>
    )
  },
  {
    name: 'CSS3',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11">
        <rect x="2" y="2" width="20" height="20" rx="3" fill="currentColor" />
        <text x="12" y="16" textAnchor="middle" fill="#171410" fontSize="8.5" fontWeight="900" fontFamily="system-ui, sans-serif">CSS</text>
      </svg>
    )
  },
  {
    name: 'HTML5',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11">
        <path d="M3 2h18l-1.7 18-7.3 2-7.3-2L3 2z" fill="currentColor" />
        <text x="12" y="16" textAnchor="middle" fill="#171410" fontSize="11.5" fontWeight="900" fontFamily="system-ui, sans-serif">5</text>
      </svg>
    )
  },
  {
    name: 'Go',
    icon: <span className="font-sans text-[1.95rem] font-black italic leading-none tracking-tighter">GO</span>
  },
  {
    name: 'Rust',
    icon: (
      <svg viewBox="0 0 24 24" className="h-12 w-12">
        <circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" strokeWidth="3.2" strokeDasharray="2.4 1.8" />
        <circle cx="12" cy="12" r="6.4" fill="currentColor" />
        <text x="12" y="15.8" textAnchor="middle" fill="#171410" fontSize="10.5" fontWeight="900" fontFamily="Georgia, serif">R</text>
      </svg>
    )
  },
  {
    name: 'C++',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11">
        <polygon points="12,1.8 21,6.8 21,17.2 12,22.2 3,17.2 3,6.8" fill="currentColor" />
        <text x="12" y="15.4" textAnchor="middle" fill="#171410" fontSize="8.8" fontWeight="900" fontFamily="system-ui, sans-serif">C++</text>
      </svg>
    )
  },
  {
    name: 'Python',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11 fill-current">
        <path d="M11.9 2C7.4 2 7.8 3.9 7.8 3.9v2.4h4.2v.7H5.9S2 6.6 2 11.1s3.4 4.3 3.4 4.3h2v-2.1s-.1-3.4 3.4-3.4h5.7s3.2.1 3.2-3.1V5.2S20.2 2 11.9 2zM9.8 3.8a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8zm2.3 18.2c4.5 0 4.1-1.9 4.1-1.9v-2.4H12v-.7h6.1s3.9.4 3.9-4.1-3.4-4.3-3.4-4.3h-2v2.1s.1 3.4-3.4 3.4H7.5s-3.2-.1-3.2 3.1v1.6s-.5 3.2 7.8 3.2zm2.1-1.8a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8z" />
      </svg>
    )
  },
  {
    name: 'Express',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11">
        <rect x="2" y="5" width="20" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.9" />
        <text x="12" y="15.5" textAnchor="middle" fill="currentColor" fontSize="9.5" fontWeight="600" fontFamily="system-ui, sans-serif">ex</text>
      </svg>
    )
  },
  {
    name: 'Git',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11 fill-none stroke-current" strokeWidth="2.1">
        <rect x="4" y="4" width="16" height="16" rx="3" transform="rotate(45 12 12)" fill="currentColor" stroke="none" />
        <circle cx="12" cy="8.2" r="1.4" fill="#171410" stroke="none" />
        <circle cx="12" cy="15.8" r="1.4" fill="#171410" stroke="none" />
        <circle cx="15.8" cy="12" r="1.4" fill="#171410" stroke="none" />
        <path d="M12 9.6v4.8M12 10.2l2.8 1.5" stroke="#171410" strokeWidth="1.6" />
      </svg>
    )
  },
  {
    name: 'AWS',
    icon: (
      <svg viewBox="0 0 40 24" className="h-10 w-16 fill-current">
        <text x="20" y="13.5" textAnchor="middle" fontSize="13.5" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="-0.5">aws</text>
        <path d="M5 17.2c7.5 4.8 19.5 5.1 28.2.4" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M30.5 16.5l3.6 1-.8 3.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  },
  {
    name: 'Cloud',
    icon: (
      <svg viewBox="0 0 24 24" className="h-12 w-12 fill-current">
        <path d="M6.5 19h11.3a4.2 4.2 0 0 0 .5-8.4A6.5 6.5 0 0 0 6.1 9a4.7 4.7 0 0 0 .4 10z" />
      </svg>
    )
  },
  {
    name: 'Django',
    icon: <span className="font-serif text-[2rem] font-black leading-none tracking-tight">dj</span>
  },
  {
    name: 'Spring',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11">
        <circle cx="12" cy="12" r="10" fill="currentColor" />
        <path d="M17.2 7.2c-.8 5-4.3 9-9.5 9.2-.7 0-1.4-.1-2-.3 1.4 1.6 3.5 2.5 5.9 2.5 4.2 0 7.6-3.4 7.6-7.6 0-1.4-.4-2.7-1.1-3.8h-.9z" fill="#171410" />
      </svg>
    )
  },
  {
    name: 'Figma',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11 fill-none stroke-current" strokeWidth="1.9">
        <path d="M8.5 3.5H12v5.5H8.5a2.75 2.75 0 0 1 0-5.5zm3.5 0h3.5a2.75 2.75 0 0 1 0 5.5H12V3.5zm0 5.5h3.5a2.75 2.75 0 0 1 0 5.5H12V9zm-3.5 0H12v5.5H8.5a2.75 2.75 0 0 1 0-5.5zm0 5.5H12v2.75a2.75 2.75 0 1 1-3.5-2.75z" />
      </svg>
    )
  },
  {
    name: 'GraphQL',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11 fill-none stroke-current" strokeWidth="1.6">
        <polygon points="12,2.5 20.5,7.2 20.5,16.8 12,21.5 3.5,16.8 3.5,7.2" />
        <polygon points="12,2.5 20.5,16.8 3.5,16.8" />
        <circle cx="12" cy="2.5" r="1.5" fill="currentColor" />
        <circle cx="20.5" cy="7.2" r="1.5" fill="currentColor" />
        <circle cx="20.5" cy="16.8" r="1.5" fill="currentColor" />
        <circle cx="12" cy="21.5" r="1.5" fill="currentColor" />
        <circle cx="3.5" cy="16.8" r="1.5" fill="currentColor" />
        <circle cx="3.5" cy="7.2" r="1.5" fill="currentColor" />
      </svg>
    )
  },
  {
    name: 'CI/CD',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11 fill-none stroke-current" strokeWidth="1.9">
        <circle cx="5.5" cy="6" r="2.5" />
        <circle cx="12" cy="12" r="2.5" />
        <circle cx="18.5" cy="18" r="2.5" />
        <circle cx="18.5" cy="6" r="2.5" />
        <path d="M8 6h8M5.5 8.5v2a3 3 0 0 0 3 3H9.5M14.5 12h1a3 3 0 0 1 3 3v.5" strokeLinecap="round" />
      </svg>
    )
  },
  {
    name: 'MySQL',
    icon: <span className="font-sans text-[1.1rem] font-extrabold tracking-tight">MySQL</span>
  },
  {
    name: 'OpenAPI',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11 fill-none stroke-current" strokeWidth="1.9">
        <circle cx="12" cy="12" r="9.2" />
        <path d="M9.5 8.5l-3.5 3.5 3.5 3.5M14.5 8.5l3.5 3.5-3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  },
  {
    name: 'Linux',
    icon: (
      <svg viewBox="0 0 24 24" className="h-12 w-12 fill-current">
        <path d="M12 2c-2.2 0-3.6 1.9-3.6 4.4 0 1.3.4 2.4.1 3.4-.5 1.7-2.7 3.7-2.7 6.3 0 1.6.7 2.8 1.7 3.4-.5.4-.9.9-.9 1.4 0 .7 1.3 1.1 2.8 1.1 1.1 0 1.9-.3 2.6-.7.7.4 1.5.7 2.6.7 1.5 0 2.8-.4 2.8-1.1 0-.5-.4-1-.9-1.4 1-.6 1.7-1.8 1.7-3.4 0-2.6-2.2-4.6-2.7-6.3-.3-1 .1-2.1.1-3.4C15.6 3.9 14.2 2 12 2zm0 9c1.9 0 3.3 2.3 3.3 5 0 1.7-.9 2.7-3.3 2.7s-3.3-1-3.3-2.7c0-2.7 1.4-5 3.3-5z" />
      </svg>
    )
  },
  {
    name: 'FastAPI',
    icon: (
      <svg viewBox="0 0 24 24" className="h-11 w-11">
        <circle cx="12" cy="12" r="10.2" fill="currentColor" />
        <path d="M13.5 5L7.5 13h4l-1 6 6-8h-4l1-6z" fill="#171410" />
      </svg>
    )
  }
];

interface Point3D {
  x: number;
  y: number;
  z: number;
}

export function TechIconCloud() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const angleRef = useRef({ rx: -0.15, ry: 0 });
  const velRef = useRef({ vx: 0.002, vy: 0.009 });
  const [rot, setRot] = useState({ rx: -0.15, ry: 0 });
  const [hovered, setHovered] = useState<string | null>(null);

  const basePoints = useMemo<Point3D[]>(() => {
    const n = TECH_NODES.length;
    const phi = Math.PI * (3 - Math.sqrt(5));
    return Array.from({ length: n }, (_, i) => {
      const y = 1 - (i / (n - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = phi * i;
      return {
        x: Math.cos(theta) * radiusAtY,
        y,
        z: Math.sin(theta) * radiusAtY
      };
    });
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    const tick = () => {
      angleRef.current.rx += velRef.current.vx;
      angleRef.current.ry += velRef.current.vy;
      velRef.current.vx += (0.0018 - velRef.current.vx) * 0.025;
      velRef.current.vy += (0.0085 - velRef.current.vy) * 0.025;
      setRot({ rx: angleRef.current.rx, ry: angleRef.current.ry });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    velRef.current.vy = nx * 0.032;
    velRef.current.vx = -ny * 0.024;
  }

  const radius = 172;
  const cosX = Math.cos(rot.rx);
  const sinX = Math.sin(rot.rx);
  const cosY = Math.cos(rot.ry);
  const sinY = Math.sin(rot.ry);

  const projected = TECH_NODES.map((node, i) => {
    const p = basePoints[i];
    const x1 = p.x * cosY - p.z * sinY;
    const z1 = p.x * sinY + p.z * cosY;
    const y2 = p.y * cosX - z1 * sinX;
    const z2 = p.y * sinX + z1 * cosX;

    const depth = (z2 + 1) / 2; // 0 (far back) -> 1 (closest front)
    const scale = 0.56 + depth * 0.68;
    const opacity = 0.08 + Math.pow(depth, 1.55) * 0.92;
    const glow = depth > 0.68;
    return {
      node,
      tx: x1 * radius,
      ty: y2 * radius,
      z: z2,
      scale,
      opacity,
      glow
    };
  }).sort((a, b) => a.z - b.z);

  return (
    <div className="flex flex-col items-center">
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHovered(null)}
        className="relative flex h-[410px] w-[410px] max-w-full select-none items-center justify-center sm:h-[440px] sm:w-[440px]"
        aria-label="Interactive 3D rotating sphere of software engineering technologies"
      >
        {projected.map(({ node, tx, ty, z, scale, opacity, glow }) => {
          const isActive = hovered === node.name;
          return (
            <button
              key={node.name}
              type="button"
              onMouseEnter={() => setHovered(node.name)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(node.name)}
              onBlur={() => setHovered(null)}
              aria-label={node.name}
              className={`absolute flex cursor-pointer items-center justify-center border-0 bg-transparent p-0 transition-opacity duration-100 ${
                isActive ? 'text-white' : 'text-white'
              }`}
              style={{
                transform: `translate3d(${tx}px, ${ty}px, 0) scale(${isActive ? scale * 1.2 : scale})`,
                opacity: isActive ? 1 : opacity,
                zIndex: isActive ? 200 : Math.round((z + 1) * 50),
                filter: isActive
                  ? 'drop-shadow(0 0 18px rgba(255,255,255,1)) drop-shadow(0 0 36px rgba(255,255,255,0.55))'
                  : glow
                    ? 'drop-shadow(0 0 14px rgba(255,255,255,0.65)) drop-shadow(0 0 28px rgba(255,255,255,0.22))'
                    : 'none'
              }}
            >
              {node.icon}
            </button>
          );
        })}
      </div>

      <div className="h-5 font-mono text-[0.68rem] uppercase tracking-[0.22em] text-muted/80">
        {hovered ? (
          <span className="text-white">{hovered}</span>
        ) : (
          <span>Hover or move cursor to steer</span>
        )}
      </div>
    </div>
  );
}
