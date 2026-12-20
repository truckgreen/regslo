import { useEffect, useRef } from 'react';

interface RomanticCanvasProps {
  burstKey: number;
  intense?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  rotation: number;
  vRot: number;
  kind: 'bokeh' | 'heart' | 'petal';
  life: number;
  maxLife: number;
  color: string;
}

export function RomanticCanvas({ burstKey, intense = false }: RomanticCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const intenseRef = useRef(intense);

  useEffect(() => {
    intenseRef.current = intense;
  }, [intense]);

  useEffect(() => {
    if (burstKey === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.48;
    const colors = ['#e14d6a', '#f28fa3', '#dfb479', '#f7f1eb'];
    for (let i = 0; i < 24; i += 1) {
      const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.3;
      const speed = 1.6 + Math.random() * 2.8;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 6 + Math.random() * 7,
        alpha: 0.9,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.08,
        kind: i % 3 === 0 ? 'heart' : 'petal',
        life: 0,
        maxLife: 80 + Math.random() * 45,
        color: colors[i % colors.length],
      });
    }
  }, [burstKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // Seed gentle ambient bokeh/petals
    const seedAmbient = (count: number) => {
      const list: Particle[] = [];
      for (let i = 0; i < count; i += 1) {
        const isBokeh = i % 3 !== 0;
        list.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          vx: (Math.random() - 0.5) * 0.25,
          vy: -0.18 - Math.random() * 0.35,
          size: isBokeh ? 2 + Math.random() * 3.2 : 5 + Math.random() * 4,
          alpha: isBokeh ? 0.16 + Math.random() * 0.24 : 0.18 + Math.random() * 0.16,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.015,
          kind: isBokeh ? 'bokeh' : 'petal',
          life: 0,
          maxLife: 99999,
          color: i % 2 === 0 ? '#dfb479' : '#e14d6a',
        });
      }
      return list;
    };

    particlesRef.current = seedAmbient(22);

    const drawHeart = (size: number) => {
      ctx.beginPath();
      const s = size * 0.5;
      ctx.moveTo(0, s * 0.45);
      ctx.bezierCurveTo(-s * 1.1, -s * 0.35, -s * 0.9, -s * 1.2, 0, -s * 0.4);
      ctx.bezierCurveTo(s * 0.9, -s * 1.2, s * 1.1, -s * 0.35, 0, s * 0.45);
      ctx.fill();
    };

    let rafId = 0;
    const render = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const list = particlesRef.current;
      const maxAmbient = intenseRef.current ? 32 : 22;

      for (let i = list.length - 1; i >= 0; i -= 1) {
        const p = list[i];
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;

        if (p.maxLife < 9999) {
          p.life += 1;
          p.vy += 0.03;
          p.alpha = Math.max(0, 0.9 * (1 - p.life / p.maxLife));
          if (p.life >= p.maxLife) {
            list.splice(i, 1);
            continue;
          }
        } else {
          if (p.y < -20) {
            p.y = h + 16;
            p.x = Math.random() * w;
          }
          if (p.x < -20) p.x = w + 16;
          if (p.x > w + 20) p.x = -16;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;

        if (p.kind === 'bokeh') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'petal') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.65, p.size * 0.34, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          drawHeart(p.size);
        }
        ctx.restore();
      }

      if (list.filter((item) => item.maxLife >= 9999).length < maxAmbient) {
        list.push({
          x: Math.random() * w,
          y: h + 10,
          vx: (Math.random() - 0.5) * 0.25,
          vy: -0.25 - Math.random() * 0.4,
          size: 3 + Math.random() * 3.5,
          alpha: 0.2,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.02,
          kind: Math.random() > 0.45 ? 'bokeh' : 'petal',
          life: 0,
          maxLife: 99999,
          color: Math.random() > 0.45 ? '#dfb479' : '#e14d6a',
        });
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
      data-testid="romantic-canvas"
    />
  );
}
