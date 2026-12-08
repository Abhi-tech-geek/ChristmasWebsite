/** Tiny dependency-free confetti on a temporary full-screen canvas. */

type Shape = "rect" | "circle" | "star" | "ribbon";
type Particle = {
  x: number; y: number; vx: number; vy: number; size: number;
  rot: number; vr: number; tilt: number; vt: number;
  color: string; shape: Shape; delay: number;
};

const COLORS = ["#c8102e", "#e23a4f", "#1f5c36", "#3d9a5f", "#e0a92e", "#f4c95d", "#fff6e5"];
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];

function star(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

function makeParticle(x: number, y: number, angle: number, spread: number, speed: [number, number], delay = 0): Particle {
  const a = angle + (Math.random() - 0.5) * spread;
  const v = speed[0] + Math.random() * (speed[1] - speed[0]);
  const shape: Shape = Math.random() < 0.15 ? "star" : pick(["rect", "rect", "circle", "ribbon"] as Shape[]);
  return {
    x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
    size: shape === "star" ? 7 + Math.random() * 6 : 5 + Math.random() * 6,
    rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 14,
    tilt: Math.random() * Math.PI, vt: 4 + Math.random() * 6,
    color: shape === "star" ? pick(["#f4c95d", "#e0a92e", "#fff1c2"]) : pick(COLORS),
    shape, delay,
  };
}

/**
 * Center burst from `origin`, followed by two side "cannons" from the bottom corners.
 * Skipped entirely for prefers-reduced-motion.
 */
export function burstConfetti(origin?: { x: number; y: number }) {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.className = "confetti";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) { canvas.remove(); return; }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);

  const ox = origin?.x ?? w / 2;
  const oy = origin?.y ?? h / 2;
  const small = w < 600;
  const parts: Particle[] = [];
  for (let i = 0; i < (small ? 110 : 160); i++) parts.push(makeParticle(ox, oy, -Math.PI / 2, Math.PI * 2, [220, 620]));
  for (let i = 0; i < (small ? 60 : 90); i++) {
    parts.push(makeParticle(0, h, -Math.PI / 3, 0.6, [700, 1150], 0.25));
    parts.push(makeParticle(w, h, (-2 * Math.PI) / 3, 0.6, [700, 1150], 0.25));
  }

  const start = performance.now();
  let last = start;
  const DURATION = 4200;

  const frame = (t: number) => {
    const dt = Math.min(0.04, (t - last) / 1000);
    last = t;
    const elapsed = (t - start) / 1000;
    const life = (t - start) / DURATION;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, life - 0.7) / 0.3);
    for (const p of parts) {
      if (elapsed < p.delay) continue;
      p.vy += 820 * dt;
      p.vx *= 0.986;
      p.vy *= 0.986;
      p.x += p.vx * dt + Math.sin(p.tilt) * 0.6;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.tilt += p.vt * dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      // Fake 3D flutter by scaling one axis.
      const flutter = Math.abs(Math.cos(p.tilt));
      if (p.shape === "circle") { ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2); ctx.fill(); }
      else if (p.shape === "star") star(ctx, p.size / 2);
      else if (p.shape === "ribbon") { ctx.scale(1, flutter + 0.2); ctx.fillRect(-p.size, -1.5, p.size * 2, 3); }
      else { ctx.scale(flutter + 0.15, 1); ctx.fillRect(-p.size / 2, -p.size / 3, p.size, (p.size * 2) / 3); }
      ctx.restore();
    }
    if (life < 1) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
