"use client";

import { useEffect, useRef } from "react";
import { isSnowOn, PREFS_EVENT } from "@/lib/sound";

/**
 * Lightweight canvas snowfall. Disabled for prefers-reduced-motion; pauses when the tab is hidden;
 * can be switched off with the ❄️ button (remembered on this device).
 */
export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0, h = 0, raf = 0, last = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    type Flake = { x: number; y: number; r: number; s: number; drift: number; phase: number; layer: number };
    // Three depth layers: far (small, slow, faint) to near (big, fast, bright).
    const LAYERS = [
      { r: [0.6, 1.3], s: [12, 24], alpha: 0.45, share: 0.5 },
      { r: [1.2, 2.2], s: [24, 42], alpha: 0.7, share: 0.35 },
      { r: [2.2, 3.6], s: [42, 70], alpha: 0.9, share: 0.15 },
    ];
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    let flakes: Flake[] = [];

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(130, (w * h) / 11000));
      flakes = [];
      LAYERS.forEach((L, layer) => {
        for (let i = 0; i < Math.round(count * L.share); i++) {
          flakes.push({
            x: Math.random() * w, y: Math.random() * h,
            r: rand(L.r[0], L.r[1]), s: rand(L.s[0], L.s[1]),
            drift: rand(6, 18) * (layer + 1) * 0.6, phase: Math.random() * Math.PI * 2, layer,
          });
        }
      });
    };

    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0);
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (let layer = 0; layer < LAYERS.length; layer++) {
      ctx.fillStyle = `rgba(255,255,255,${LAYERS[layer].alpha})`;
      ctx.beginPath();
      for (const f of flakes) {
        if (f.layer !== layer) continue;
        f.y += f.s * dt;
        f.phase += dt;
        f.x += Math.sin(f.phase) * f.drift * dt;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        if (f.x > w + 4) f.x = -4;
        if (f.x < -4) f.x = w + 4;
        ctx.moveTo(f.x + f.r, f.y);
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      }
      ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };

    let enabled = isSnowOn();
    const start = () => {
      cancelAnimationFrame(raf);
      if (enabled && !document.hidden && !motion.matches) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    const onVisibility = start;
    const onPrefs = () => {
      enabled = isSnowOn();
      if (enabled) start();
      else { cancelAnimationFrame(raf); ctx.clearRect(0, 0, w, h); }
    };
    const onMotion = () => { if (motion.matches) { cancelAnimationFrame(raf); ctx.clearRect(0, 0, w, h); } };

    resize();
    start();
    window.addEventListener("resize", resize);
    window.addEventListener(PREFS_EVENT, onPrefs);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotion);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener(PREFS_EVENT, onPrefs);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
    };
  }, []);

  return <canvas ref={ref} className="snow" aria-hidden="true" />;
}
