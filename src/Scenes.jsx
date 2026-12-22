import { useRef } from 'react';
import { clamp01, smooth, useScrub } from './scroll';

/* ══════════════════════════════════════════
   SCROLL-DRIVEN 3D PIECES (plain CSS 3D, no extra WebGL)
══════════════════════════════════════════ */

const setP = (el, p) => el.style.setProperty('--p', p.toFixed(4));

/* 0 when the block enters at the bottom of the screen, 1 (flat) well before it is read */
const entering = (el, vh) => clamp01((vh * 0.98 - el.getBoundingClientRect().top) / (vh * 0.34));

/* Swings its content up from lying back to flat as it scrolls in */
export function Scrub({ as = 'div', className = '', children }) {
  const ref = useRef(null);
  useScrub(ref, entering, setP);
  const Tag = as;
  return <Tag ref={ref} className={`scrub ${className}`}><div className="scrub-in">{children}</div></Tag>;
}

/* The whole element's trip through the screen, 0 to 1 (used for lines, the portrait and the board) */
const passing = (el, vh) => {
  const r = el.getBoundingClientRect();
  return clamp01((vh - r.top) / (vh + r.height));
};
export function Pass({ as = 'div', className = '', children, ...rest }) {
  const ref = useRef(null);
  useScrub(ref, passing, setP);
  const Tag = as;
  return <Tag ref={ref} className={className} {...rest}>{children}</Tag>;
}

/* 0 at the top of the page, 1 once the element has scrolled away */
const leaving = (el) => {
  const r = el.getBoundingClientRect();
  return clamp01(-r.top / r.height);
};
export function Leave({ className = '', children }) {
  const ref = useRef(null);
  useScrub(ref, leaving, setP);
  return <div ref={ref} className={className}>{children}</div>;
}

/* ── Depth field: points you travel through as you scroll ── */
const DOTS = Array.from({ length: 110 }, (_, i) => {
  const rnd = (n) => {
    const v = Math.sin((i + 1) * n) * 43758.5453;
    return v - Math.floor(v);
  };
  return { x: rnd(12.9898) * 2 - 1, y: rnd(78.233) * 2 - 1, z: rnd(37.719), r: rnd(4.581) };
});
const pages = (_, vh) => window.scrollY / vh;
function drawField(canvas, pos) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const n = W < 700 ? 55 : DOTS.length;
  for (let i = 0; i < n; i++) {
    const d = DOTS[i];
    let z = (d.z - pos * 0.09) % 1;
    if (z < 0) z += 1;
    const k = 0.5 / (z + 0.18);
    const x = W / 2 + d.x * W * k * 0.75;
    const y = H / 2 + d.y * H * k * 0.75;
    if (x < 0 || x > W || y < 0 || y > H) continue;
    /* fade in far away and out up close, so nothing pops */
    /* much fainter behind the text column, where a bright dot could pass for a full stop */
    const behindText = Math.abs(x - W / 2) < 540;
    ctx.globalAlpha = Math.min((1 - z) * 2.2, z * 5, 1) * (behindText ? 0.2 : 0.75);
    ctx.fillStyle = '#8ea4ff';
    ctx.beginPath();
    ctx.arc(x, y, (0.5 + d.r * 0.9) * (0.6 + k * 0.7), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
export function DepthField() {
  const ref = useRef(null);
  useScrub(ref, pages, drawField);
  return <canvas ref={ref} className="depth-field" aria-hidden="true" />;
}

/* ── The laptop: the lid opens as it arrives, then the screen pages through every screenshot ── */
const opening = (el, vh) => clamp01((vh * 0.8 - el.getBoundingClientRect().top) / (vh * 0.5));

/* the first project is this much taller (in screen heights), see .work-item:first-child in App.css */
const LEAD = 0.35;
/* the part of a project's scroll that its screenshots share */
const span = (item, vh) => {
  const r = item.getBoundingClientRect();
  const lead = item.previousElementSibling ? 0 : LEAD * vh;
  return { top: r.top + lead, height: r.height - lead };
};

/* which screenshot is on screen, as a continuous number: each project owns a share of the scroll */
const shotAt = (el, vh) => {
  const list = el.closest('.work').querySelectorAll('.work-item');
  let before = 0;
  for (const item of list) {
    const n = Number(item.dataset.shots);
    const r = span(item, vh);
    const q = (vh / 2 - r.top) / r.height;
    if (q < 1 || item === list[list.length - 1]) return Math.max(0, before + clamp01(q) * n - 0.5);
    before += n;
  }
  return 0;
};
function slide(img, offset) {
  const d = Math.max(-1, Math.min(1, offset));
  img.style.transform = `translate3d(0, ${(d > 0 ? d * 100 : d * 28).toFixed(2)}%, 0)`;
  img.style.opacity = d <= -1 ? 0 : 1;
}
function showShot(el, raw) {
  const shots = el.querySelectorAll('.laptop-screen img');
  const max = shots.length - 1;
  const f = Math.min(raw, max);
  /* rest on each screenshot, slide quickly between them */
  const base = Math.floor(f);
  const at = base + smooth((f - base - 0.34) / 0.32);
  shots.forEach((img, i) => slide(img, i - at));
  /* the phone and the glow only move when the project changes */
  const tabs = [...el.querySelectorAll('[data-first]')];
  const project = tabs.reduce((n, t, i) => (i ? n + clamp01(at - Number(t.dataset.first) + 1) : n), 0);
  el.querySelectorAll('.phone-screen img').forEach((img, i) => slide(img, i - project));
  el.querySelectorAll('.work-glow').forEach((g, i) => { g.style.opacity = clamp01(1 - Math.abs(i - project)).toFixed(3); });
  el.style.setProperty('--turn', `${(Math.sin(f * 0.95) * 7).toFixed(2)}deg`);
  const active = String(Math.round(at));
  if (el.dataset.active !== active) {
    el.dataset.active = active;
    el.closest('.work').querySelectorAll('[data-shot]').forEach((b) => {
      b.classList.toggle('on', b.dataset.shot === active);
    });
    el.querySelectorAll('[data-cap]').forEach((c) => c.classList.toggle('on', c.dataset.cap === active));
    const current = Math.round(project);
    tabs.forEach((t, i) => t.setAttribute('aria-current', i === current));
  }
}
const openLid = (el, p) => el.style.setProperty('--open', smooth(p).toFixed(4));

/* scroll to the middle of a project's first screenshot, where the reel is at rest */
function goToProject(e, i) {
  const item = e.currentTarget.closest('.work').querySelectorAll('.work-item')[i];
  const r = span(item, window.innerHeight);
  const top = window.scrollY + r.top + (r.height * 0.5) / Number(item.dataset.shots) - window.innerHeight / 2;
  window.scrollTo({ top, behavior: 'smooth' });
}

/* The pinned stage: a laptop and a phone showing the same project, a glow in its colour,
   and a bar that names the current screen and jumps between projects. */
export function Showcase({ projects, firsts }) {
  const stage = useRef(null);
  const pin = useRef(null);
  useScrub(stage, opening, openLid);
  useScrub(pin, shotAt, showShot);
  return (
    <div className="work-stage" ref={stage}>
      <div className="work-pin" ref={pin}>
        {projects.map((p) => <div key={p.title} className="work-glow" style={{ '--tone': p.tone }} aria-hidden="true" />)}
        <div className="laptop" aria-hidden="true">
          <div className="laptop-shadow" />
          <div className="laptop-base">
            <div className="laptop-keys" />
            <div className="laptop-pad" />
            <div className="laptop-lip" />
          </div>
          <div className="laptop-lid">
            <div className="laptop-back"><span>&lt;/&gt;</span></div>
            <div className="laptop-front">
              <div className="laptop-screen">
                {projects.flatMap((p) => p.images).map((src) => <img key={src} src={src} alt="" decoding="async" />)}
                <div className="laptop-glare" />
              </div>
            </div>
          </div>
        </div>
        <div className="phone" aria-hidden="true">
          <div className="phone-back" />
          <div className="phone-front">
            <div className="phone-screen">
              {projects.map((p) => <img key={p.mobile} src={p.mobile} alt="" decoding="async" />)}
              <div className="laptop-glare" />
            </div>
          </div>
        </div>
        <div className="work-bar">
          <div className="work-tabs" role="group" aria-label="Jump to a project">
            {projects.map((p, i) => (
              <button key={p.title} data-first={firsts[i]} style={{ '--tone': p.tone }} onClick={(e) => goToProject(e, i)}>
                {p.short}
              </button>
            ))}
          </div>
          <p className="work-caption" aria-hidden="true">
            {projects.flatMap((p, i) => p.captions.map((c, j) => <span key={p.title + c} data-cap={firsts[i] + j}>{c}</span>))}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ── ESP32-style board that comes apart as you scroll ── */
const PINS = Array.from({ length: 15 }, (_, i) => 34 + i * 18);
export function Board() {
  return (
    <Pass className="board" aria-hidden="true">
      <div className="board-3d">
        <svg className="layer l0" viewBox="0 0 320 170">
          <rect x="4" y="4" width="312" height="162" rx="10" fill="#142a6b" stroke="#3b5bff" strokeWidth="1.5" />
          {PINS.map((x) => (
            <g key={x}>
              <circle cx={x} cy="17" r="4.6" fill="#0a0f1e" stroke="#d9b45b" strokeWidth="2.6" />
              <circle cx={x} cy="153" r="4.6" fill="#0a0f1e" stroke="#d9b45b" strokeWidth="2.6" />
            </g>
          ))}
          <g fill="none" stroke="#5d7bff" strokeWidth="1.6" opacity=".75">
            <path d="M52 22v18l14 14h30M88 22v12l14 14M142 22v26M196 22v20l10 10h26M250 22v28l-12 12M52 148v-16l16-16h28M124 148v-22M178 148v-20l12-12h40M232 148v-14l12-12M286 148v-40l-12-12h-24" />
          </g>
          <text x="236" y="130" fill="#b9c6ff" fontSize="11" fontFamily="inherit" fontWeight="600">ESP32</text>
        </svg>
        <svg className="layer l1" viewBox="0 0 320 170">
          <rect x="238" y="58" width="30" height="30" rx="2" fill="#0b1020" stroke="#33406b" />
          <rect x="196" y="98" width="20" height="14" rx="1.5" fill="#0b1020" stroke="#33406b" />
          <rect x="198" y="62" width="9" height="16" rx="1" fill="#c9a24c" />
          <rect x="214" y="62" width="9" height="16" rx="1" fill="#c9a24c" />
          <circle cx="206" cy="124" r="6" fill="#dfe6ff" /><circle cx="206" cy="124" r="3" fill="#27335e" />
          <circle cx="226" cy="124" r="4" fill="#7dffb2" />
        </svg>
        <svg className="layer l2" viewBox="0 0 320 170">
          <rect x="284" y="66" width="36" height="38" rx="4" fill="#aeb9d4" />
          <rect x="284" y="66" width="36" height="12" rx="4" fill="#e3e9f8" />
        </svg>
        <svg className="layer l3" viewBox="0 0 320 170">
          <rect x="14" y="40" width="34" height="90" fill="#0b1020" />
          <path d="M20 50h22v10H20v10h22v10H20v10h22v10H20v10h22" fill="none" stroke="#d9b45b" strokeWidth="3" />
          <rect x="48" y="36" width="120" height="98" rx="4" fill="#b6c0d9" />
          <path d="M48 40a4 4 0 0 1 4-4h112a4 4 0 0 1 4 4L48 104z" fill="#dce3f4" />
          <rect x="56" y="44" width="104" height="82" rx="2" fill="none" stroke="#8b97b8" strokeWidth="1.2" />
        </svg>
      </div>
    </Pass>
  );
}
