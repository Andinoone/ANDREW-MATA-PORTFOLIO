import { useLayoutEffect, useSyncExternalStore } from 'react';

/* One shared scroll loop for every 3D effect on the page.
   Each item measures an element (never the one it transforms), eases towards that value and applies it.
   The loop sleeps as soon as everything has settled. */
const items = new Set();
let raf = 0;
let last = 0;

function frame(now) {
  raf = 0;
  const dt = Math.min((now - last) / 1000, 0.05) || 0.016;
  last = now;
  const vh = window.innerHeight;
  /* read everything first, then write, so the browser lays the page out once */
  for (const it of items) it.target = it.measure(it.el, vh);
  let busy = false;
  for (const it of items) {
    const d = it.target - it.value;
    if (it.value === null || Math.abs(d) < 0.0008) {
      if (it.value !== it.target) it.apply(it.el, (it.value = it.target));
    } else {
      it.value += d * (1 - Math.exp(-11 * dt));
      it.apply(it.el, it.value);
      busy = true;
    }
  }
  if (busy) raf = requestAnimationFrame(frame);
}

export function kick() {
  if (raf) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

let ro = null;
function listen(on) {
  const m = on ? 'addEventListener' : 'removeEventListener';
  window[m]('scroll', kick, { passive: true });
  window[m]('resize', kick);
  if (on) {
    ro = new ResizeObserver(kick);
    ro.observe(document.body);
  } else ro?.disconnect();
}

export const REDUCED = '(prefers-reduced-motion: reduce)';
export const clamp01 = (n) => Math.min(1, Math.max(0, n));
export const smooth = (n) => {
  const t = clamp01(n);
  return t * t * (3 - 2 * t);
};

/* measure and apply must be stable (module-level) functions */
export function useScrub(ref, measure, apply) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia(REDUCED).matches) return;
    const it = { el, measure, apply, value: null, target: 0 };
    if (items.size === 0) listen(true);
    items.add(it);
    /* first value straight away, so nothing jumps after the first paint */
    it.value = measure(el, window.innerHeight);
    apply(el, it.value);
    return () => {
      items.delete(it);
      if (items.size === 0) listen(false);
    };
  }, [ref, measure, apply]);
}

/* ── Is there room (and permission) for the pinned laptop? ── */
const STAGE = `(min-width: 960px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)`;
export function useStage() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(STAGE);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(STAGE).matches
  );
}
export const prefersReduced = () => window.matchMedia(REDUCED).matches;
