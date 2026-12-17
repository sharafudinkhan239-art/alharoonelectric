"use client";

import { useEffect, useRef } from "react";

/**
 * Site-wide ambient electric field: slow, page-wide "currents" (energy trails that
 * wander across the viewport) plus tiny random sparks. Rendered on a fixed canvas
 * behind the UI so it never blocks clicks.
 */
export default function ElectricField() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let rafId = 0;
    let running = true;
    let last = performance.now();

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // ── Ambient "current" streams: long jagged arcs that drift across the page ──
    const makeStream = (initial = false) => {
      const fromLeft = Math.random() < 0.5;
      const y = Math.random() * height;
      const speed = 0.25 + Math.random() * 0.45;
      return {
        x: initial ? Math.random() * width * 1.4 - width * 0.2 : fromLeft ? -40 : width + 40,
        y,
        vx: (fromLeft ? 1 : -1) * speed * (0.7 + Math.random() * 0.6),
        vy: (Math.random() - 0.5) * 0.18,
        life: 0,
        maxLife: 260 + Math.random() * 220,
        nextFork: 0,
        path: [],
        hue: Math.random() < 0.35 ? 190 + Math.random() * 20 : 165 + Math.random() * 12,
      };
    };

    const streams = [];
    const sparks = [];
    const maxStreams = reduced ? 2 : 5;

    for (let i = 0; i < maxStreams; i += 1) streams.push(makeStream(true));

    function stepStream(s, dt) {
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt + Math.sin(s.life * 0.02) * 0.35;

      // Jittered trail node every few frames — looks like a live electrical arc
      if (s.life > s.nextFork) {
        s.nextFork = s.life + 2 + Math.random() * 3;
        s.path.push({
          x: s.x + (Math.random() - 0.5) * 26,
          y: s.y + (Math.random() - 0.5) * 26,
        });
        if (s.path.length > 34) s.path.shift();
        if (Math.random() < 0.5) {
          sparks.push(makeSpark(s.x, s.y, 0.35));
        }
      }
    }

    function drawStream(s) {
      if (s.path.length < 2) return;
      const fade = Math.min(1, s.life / 30) * Math.max(0, 1 - s.life / s.maxLife);
      for (let i = 1; i < s.path.length; i += 1) {
        const p0 = s.path[i - 1];
        const p1 = s.path[i];
        const t = i / s.path.length;
        const alpha = fade * t * 0.85;
        ctx.strokeStyle = `hsla(${s.hue}, 100%, 70%, ${alpha})`;
        ctx.lineWidth = 1.2 + t * 2.2;
        ctx.shadowColor = `hsla(${s.hue}, 100%, 65%, ${alpha})`;
        ctx.shadowBlur = 10 + t * 14;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      // bright head
      const head = s.path[s.path.length - 1];
      ctx.fillStyle = `hsla(${s.hue}, 100%, 88%, ${fade * 0.85})`;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    function makeSpark(x, y, strength = 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.4 + Math.random() * 2.2) * strength;
      return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.2,
        life: 0,
        ttl: 18 + Math.random() * 34,
        size: 1 + Math.random() * 1.8,
        hue: 45 + Math.random() * 40, // amber → white-hot
      };
    }

    function stepSpark(p, dt) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy = p.vy * 0.92 + 0.03; // slight gravity
    }

    function drawSpark(p) {
      const alpha = Math.max(0, 1 - p.life / p.ttl);
      const r = p.size * (0.5 + alpha);
      ctx.shadowColor = `hsla(${p.hue}, 100%, 65%, ${alpha})`;
      ctx.shadowBlur = 14;
      ctx.fillStyle = `hsla(${p.hue}, 100%, 85%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    function frame(now) {
      if (!running) return;
      const dt = Math.min(2.5, (now - last) / 16.67);
      last = now;

      // Soft translucent clear keeps short luminous trails
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.16)";
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      for (let i = streams.length - 1; i >= 0; i -= 1) {
        const s = streams[i];
        stepStream(s, dt);
        drawStream(s);
        const off = s.x < -140 || s.x > width + 140 || s.y < -140 || s.y > height + 140;
        if (off || s.life > s.maxLife) {
          streams[i] = makeStream(false);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const p = sparks[i];
        stepSpark(p, dt);
        drawSpark(p);
        if (p.life >= p.ttl) sparks.splice(i, 1);
      }
      // keep spark population bounded
      if (sparks.length > 320) sparks.splice(0, sparks.length - 320);

      rafId = requestAnimationFrame(frame);
    }

    const onVisibility = () => {
      running = !document.hidden;
      if (running) {
        last = performance.now();
        rafId = requestAnimationFrame(frame);
      } else {
        cancelAnimationFrame(rafId);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    rafId = requestAnimationFrame(frame);

    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-60 dark:opacity-80 dark:mix-blend-screen"
    />
  );
}
