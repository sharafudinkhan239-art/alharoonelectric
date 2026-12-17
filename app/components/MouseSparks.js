"use client";

import { useEffect, useRef } from "react";

/**
 * Cursor electricity: wherever the mouse moves, small amber/cyan sparks fly out and
 * a short lightning trail connects consecutive pointer positions. Uses its own
 * canvas so it can run at full brightness over the page (pointer-events: none).
 */
export default function MouseSparks() {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia?.("(pointer: coarse)").matches) return; // skip touch-only devices
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let rafId = 0;
    let running = true;
    let last = performance.now();

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const pointer = { x: 0, y: 0, has: false };
    let lastSpawn = 0;
    const sparks = [];
    const bolts = [];

    function spawnSpark(x, y, strength = 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.6 + Math.random() * 3.2) * strength;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        ttl: 16 + Math.random() * 34,
        size: 0.9 + Math.random() * 2.2,
        hue: Math.random() < 0.72 ? 42 + Math.random() * 26 : 170 + Math.random() * 32, // amber or cyan
      });
    }

    function spawnBolt(x0, y0, x1, y1) {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) return;
      const segments = 6;
      const points = [{ x: x0, y: y0 }];
      for (let i = 1; i < segments; i += 1) {
        const t = i / segments;
        const jitter = Math.min(26, dist * 0.18);
        points.push({
          x: x0 + dx * t + (Math.random() - 0.5) * jitter,
          y: y0 + dy * t + (Math.random() - 0.5) * jitter,
        });
      }
      points.push({ x: x1, y: y1 });
      bolts.push({
        points,
        life: 0,
        ttl: 12 + Math.random() * 8,
        hue: Math.random() < 0.7 ? 45 : 180,
      });
    }

    function onMove(e) {
      const x = e.clientX;
      const y = e.clientY;
      if (pointer.has) {
        spawnBolt(pointer.x, pointer.y, x, y);
        const steps = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < steps; i += 1) {
          spawnSpark(x + (Math.random() - 0.5) * 10, y + (Math.random() - 0.5) * 10, 1);
        }
      }
      pointer.x = x;
      pointer.y = y;
      pointer.has = true;
      // occasional extra crackle
      const now = performance.now();
      if (now - lastSpawn > 55) {
        lastSpawn = now;
        for (let i = 0; i < 2; i += 1) {
          spawnSpark(x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 16, 0.8);
        }
      }
    }

    function onDown(e) {
      // click = bigger electrical burst
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.has = true;
      for (let i = 0; i < 14; i += 1) {
        spawnSpark(e.clientX, e.clientY, 1.6);
      }
    }

    function onLeave() {
      pointer.has = false;
    }

    function frame(now) {
      if (!running) return;
      const dt = Math.min(3, (now - last) / 16.67);
      last = now;

      ctx.clearRect(0, 0, width, height);

      // bolts (jagged lightning from previous pointer point to current)
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = bolts.length - 1; i >= 0; i -= 1) {
        const b = bolts[i];
        b.life += dt;
        const alpha = Math.max(0, 1 - b.life / b.ttl);
        if (alpha <= 0) {
          bolts.splice(i, 1);
          continue;
        }
        // deep-orange outer halo so it reads on white backgrounds too
        ctx.strokeStyle = `hsla(${b.hue}, 100%, 46%, ${alpha * 0.85})`;
        ctx.lineWidth = 7;
        ctx.shadowColor = `hsla(${b.hue}, 100%, 55%, ${alpha})`;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        b.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();
        // bright amber body
        ctx.strokeStyle = `hsla(${b.hue}, 100%, 58%, ${alpha})`;
        ctx.lineWidth = 3.5;
        ctx.stroke();
        // white-hot core
        ctx.strokeStyle = `hsla(${b.hue}, 100%, 96%, ${alpha})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // sparks
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const p = sparks[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.9;
        p.vy = p.vy * 0.9 + 0.05; // gravity
        const alpha = Math.max(0, 1 - p.life / p.ttl);
        if (alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        const r = p.size * (0.4 + alpha * 0.8);
        ctx.shadowColor = `hsla(${p.hue}, 100%, 55%, ${alpha})`;
        ctx.shadowBlur = 12;
        // coloured halo + white-hot centre
        ctx.fillStyle = `hsla(${p.hue}, 100%, 52%, ${alpha * 0.9})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `hsla(${p.hue}, 100%, 92%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.globalCompositeOperation = "source-over";

      if (sparks.length > 260) sparks.splice(0, sparks.length - 260);
      if (bolts.length > 40) bolts.splice(0, bolts.length - 40);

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
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    rafId = requestAnimationFrame(frame);

    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] dark:mix-blend-screen"
    />
  );
}
