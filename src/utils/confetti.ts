interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  rotation: number;
  vr: number;
  shape: 'rect' | 'circle';
}

const COLORS = ['#F5A623', '#FFD166', '#34D399', '#F25F5C', '#FFF4DE', '#FB923C'];

export function launchMatchConfetti(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const w = window.innerWidth;
  const h = window.innerHeight;
  const particles: Particle[] = [];

  for (let i = 0; i < 110; i++) {
    const fromLeft = i % 2 === 0;
    const originX = fromLeft ? w * 0.22 : w * 0.78;
    const originY = h * 0.36;
    const angle = fromLeft
      ? -Math.PI * (0.18 + Math.random() * 0.45)
      : -Math.PI * (0.37 + Math.random() * 0.45);
    const speed = 5 + Math.random() * 11;

    particles.push({
      x: originX + (Math.random() - 0.5) * 40,
      y: originY + (Math.random() - 0.5) * 20,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      size: 5 + Math.random() * 6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      alpha: 1,
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.22,
      shape: Math.random() > 0.35 ? 'rect' : 'circle',
    });
  }

  let rafId = 0;
  let frame = 0;

  const tick = () => {
    frame += 1;
    ctx.clearRect(0, 0, w, h);
    let alive = 0;

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.26; // gravity
      p.vx *= 0.99;
      p.rotation += p.vr;
      if (frame > 55) {
        p.alpha = Math.max(0, p.alpha - 0.018);
      }

      if (p.alpha <= 0.01 || p.y > h + 40) continue;
      alive += 1;

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (alive > 0 && frame < 190) {
      rafId = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, w, h);
    }
  };

  rafId = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    ctx.clearRect(0, 0, w, h);
  };
}
