// QA script for app/components/MouseSparks.js
// Run: node tmp-sparks-qa.mjs
//
// Drives the real MouseSparks component with a fake DOM + fake 2D canvas context,
// simulates pointer movement / clicks, ticks requestAnimationFrame, and checks the
// spark math, event wiring, frame loop and cleanup. No browser or deps required.

import assert from "node:assert/strict";

const log = [];
const ok = (msg) => log.push(`  ✓ ${msg}`);

// ---------- Fake 2D context that records draw calls ----------
function makeCtx() {
  const calls = [];
  const ctx = {
    calls,
    globalCompositeOperation: "source-over",
    lineCap: "butt",
    lineJoin: "miter",
    lineWidth: 1,
    strokeStyle: "",
    fillStyle: "",
    shadowColor: "",
    shadowBlur: 0,
    setTransform(...a) { calls.push(["setTransform", ...a]); },
    clearRect(...a) { calls.push(["clearRect", ...a]); },
    beginPath() { calls.push(["beginPath"]); },
    moveTo(x, y) { calls.push(["moveTo", x, y]); },
    lineTo(x, y) { calls.push(["lineTo", x, y]); },
    stroke() { calls.push(["stroke"]); },
    arc(...a) { calls.push(["arc", ...a]); },
    fill() { calls.push(["fill"]); },
  };
  return ctx;
}

// ---------- Fake DOM / browser ----------
const listeners = new Map();
const addEvt = (target) => (type, fn, opts) => {
  const key = `${target}:${type}`;
  if (!listeners.has(key)) listeners.set(key, []);
  listeners.get(key).push({ fn, opts });
};
const removeEvt = (target) => (type, fn) => {
  const key = `${target}:${type}`;
  const list = listeners.get(key) || [];
  listeners.set(key, list.filter((l) => l.fn !== fn));
};
const fire = (target, type, ev = {}) => {
  for (const l of listeners.get(`${target}:${type}`) || []) l.fn(ev);
};

const ctx = makeCtx();
const canvas = { width: 0, height: 0, style: {}, getContext: () => ctx };

let rafQueue = new Map();
let rafNext = 1;
let now = 1000;

const win = {
  innerWidth: 1280,
  innerHeight: 720,
  devicePixelRatio: 2,
  matchMedia: (q) => ({ matches: false, media: q }),
  addEventListener: addEvt("window"),
  removeEventListener: removeEvt("window"),
};
const doc = {
  hidden: false,
  addEventListener: addEvt("document"),
  removeEventListener: removeEvt("document"),
};

globalThis.window = win;
globalThis.document = doc;
globalThis.performance = { now: () => now };
globalThis.requestAnimationFrame = (fn) => {
  const id = rafNext++;
  rafQueue.set(id, fn);
  return id;
};
globalThis.cancelAnimationFrame = (id) => rafQueue.delete(id);

// ---------- Fake React (single useEffect, single ref, <canvas>) ----------
let effectFn = null;
let cleanup = null;
const ref = { current: canvas };

const React = {
  createElement(type, props) { return { type, props }; },
  useRef: () => ref,
  useEffect: (fn) => { effectFn = fn; },
};

// ---------- Load the component (strip JSX so plain Node can parse it) ----------
import { readFileSync } from "node:fs";
globalThis.__React = React;
const rawSource = readFileSync(new URL("./app/components/MouseSparks.js", import.meta.url), "utf8");
const jsxStart = rawSource.lastIndexOf("return (");
assert.ok(jsxStart > 0, "expected a JSX return block in MouseSparks.js");
const transformed =
  rawSource
    .slice(0, jsxStart)
    .replace(/import\s*\{[^}]*\}\s*from\s*"react";/, "const { useEffect, useRef } = globalThis.__React; const React = globalThis.__React;")
    .replace(/export\s+default\s+function\s+MouseSparks/, "function MouseSparks") +
  `return React.createElement("canvas", { ref, "aria-hidden": "true", className: "pointer-events-none fixed inset-0 z-[60] dark:mix-blend-screen" });\n}\nexport default MouseSparks;\n`;
const mod = await import(
  "data:text/javascript;base64," + Buffer.from(transformed, "utf8").toString("base64")
);
const MouseSparks = mod.default;
const element = MouseSparks();
assert.equal(element.type, "canvas", "component returns a <canvas>");
assert.equal(element.props["aria-hidden"], "true");
assert.ok(element.props.className.includes("pointer-events-none"));
assert.ok(element.props.className.includes("fixed"));
assert.equal(element.props.ref, ref);
ok("renders a fixed, pointer-events-none, aria-hidden canvas");

cleanup = effectFn(); // run the effect once; it returns its cleanup function

assert.equal(canvas.width, 1280 * 2, "canvas backing width scaled by DPR");
assert.equal(canvas.height, 720 * 2, "canvas backing height scaled by DPR");
assert.equal(canvas.style.width, "1280px");
assert.equal(canvas.style.height, "720px");
const transform = ctx.calls.find((c) => c[0] === "setTransform");
assert.deepEqual(transform, ["setTransform", 2, 0, 0, 2, 0, 0]);
ok("resize() applies window size × devicePixelRatio");

assert.equal((listeners.get("window:pointermove") || []).length, 1);
assert.equal((listeners.get("window:pointerdown") || []).length, 1);
assert.equal((listeners.get("window:resize") || []).length, 1);
assert.equal((listeners.get("window:blur") || []).length, 1);
assert.equal((listeners.get("document:pointerleave") || []).length, 1);
assert.equal((listeners.get("document:visibilitychange") || []).length, 1);
assert.ok(rafQueue.size === 1, "one animation frame scheduled");
ok("registers pointer, resize, blur and visibility listeners");

const frame = () => {
  const entries = [...rafQueue.values()];
  rafQueue.clear();
  now += 16.67;
  for (const fn of entries) fn(now);
};
const countDraws = () =>
  ctx.calls.reduce((acc, c) => {
    if (c[0] === "arc") acc.sparks += 1;
    if (c[0] === "stroke") acc.strokes += 1;
    if (c[0] === "clearRect") acc.clears += 1;
    return acc;
  }, { sparks: 0, strokes: 0, clears: 0 });

// First move primes the pointer (no bolt because there is no previous point).
ctx.calls.length = 0;
fire("window", "pointermove", { clientX: 100, clientY: 100 });
frame();
let d = countDraws();
assert.equal(d.clears, 1, "frame clears the canvas");
assert.equal(d.strokes, 0, "first move spawns no lightning trail");
assert.ok(d.sparks >= 4, `primes 2 crackle sparks per arc (2 arcs each) → got ${d.sparks}`);
const firstCount = d.sparks;
ok("first pointer move only primes the pointer position");

// Second move: bolt + 2..4 sparks (+ crackle if >55ms passed).
ctx.calls.length = 0;
fire("window", "pointermove", { clientX: 180, clientY: 160 });
frame();
d = countDraws();
assert.equal(d.strokes, 3, "bolt renders halo + body + white core (3 strokes)");
assert.ok(d.sparks > firstCount, "second move adds more sparks");
ok("second move draws a 3-stroke lightning bolt and extra sparks");

// Keep moving with tiny steps: no NEW bolt (dist < 6); the earlier bolt is still fading.
ctx.calls.length = 0;
fire("window", "pointermove", { clientX: 181, clientY: 161 });
frame();
d = countDraws();
assert.equal(d.strokes, 3, "only the previous bolt is still fading (3 strokes)");
for (let i = 0; i < 20; i += 1) frame();
ctx.calls.length = 0;
fire("window", "pointermove", { clientX: 182, clientY: 162 });
frame();
d = countDraws();
assert.equal(d.strokes, 0, "short moves (dist < 6) do not spawn a new bolt");
ok("tiny pointer moves skip bolt generation");

// Click burst: 14 sparks × 2 arcs (halo + core).
ctx.calls.length = 0;
now += 500;
fire("window", "pointerdown", { clientX: 400, clientY: 300 });
frame();
d = countDraws();
assert.ok(d.sparks >= 28, `click adds a burst of 14 sparks → arcs ${d.sparks}`);
ok("pointerdown creates a 14-spark burst");

// Fade out: after enough frames everything expires and no draw calls remain.
for (let i = 0; i < 80; i += 1) frame();
ctx.calls.length = 0;
frame();
d = countDraws();
assert.equal(d.sparks, 0, "sparks eventually expire");
assert.equal(d.strokes, 0, "bolts eventually expire");
assert.equal(d.clears, 1, "loop keeps running and clearing");
ok("all sparks/bolts fade out after their TTLs");

// Capping: flood the pointer with events and make sure the pool stays bounded.
// The component trims the pool at the END of a frame, so flood -> frame -> flood -> frame,
// then a clean frame should draw at most 260 sparks (x 2 arcs) and 40 bolts (x 3 strokes).
fire("window", "pointerdown", { clientX: 300, clientY: 300 }); // seed the pointer
for (let i = 0; i < 400; i += 1) {
  fire("window", "pointermove", { clientX: 100 + (i % 500), clientY: 100 + i });
  fire("window", "pointerdown", { clientX: 100 + (i % 500), clientY: 100 + i });
}
frame(); // first frame draws everything once, then trims pools to their caps
ctx.calls.length = 0;
frame(); // second frame draws only what survived the trim
d = countDraws();
assert.ok(d.sparks > 0 && d.sparks <= 260 * 2, `spark pool capped at 260 → arcs ${d.sparks}`);
assert.ok(d.strokes > 0 && d.strokes <= 40 * 3, `bolt pool capped at 40 → strokes ${d.strokes}`);
ok("spark/bolt pools stay bounded (260 sparks, 40 bolts)");

// Visibility: hidden stops the loop, visible restarts it.
doc.hidden = true;
fire("document", "visibilitychange");
assert.equal(rafQueue.size, 0, "hidden tab cancels animation frame");
doc.hidden = false;
fire("document", "visibilitychange");
assert.equal(rafQueue.size, 1, "visible tab restarts animation frame");
ok("visibilitychange pauses and resumes the loop");

// Cleanup removes every listener and stops the loop.
assert.equal(typeof cleanup, "function", "effect returns a cleanup function");
cleanup();
assert.equal(rafQueue.size, 0, "cleanup cancels animation frame");
for (const key of listeners.keys()) {
  assert.equal(listeners.get(key).length, 0, `listener left attached: ${key}`);
}
ok("cleanup removes all listeners and stops the animation frame");

// Reduced motion + coarse pointer short-circuit.
rafQueue.clear();
win.matchMedia = (q) => ({ matches: q.includes("prefers-reduced-motion"), media: q });
effectFn();
assert.equal(rafQueue.size, 0, "reduced motion -> no animation");
win.matchMedia = (q) => ({ matches: q.includes("pointer: coarse"), media: q });
effectFn();
assert.equal(rafQueue.size, 0, "touch device -> no animation");
ok("respects prefers-reduced-motion and skips touch-only devices");

console.log("MouseSparks QA\n" + log.join("\n") + "\n\nAll checks passed.");
