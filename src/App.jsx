import './App.css';
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/* The 3D scene (three.js is heavy) is split into its own chunk and only loaded when needed.
   NOTE: the name must match your file's name exactly, including upper/lower case. */
const Robot3D = lazy(() => import('./Robot3d'));

/* ══════════════════════════════════════════
   DATA — edit your content here
══════════════════════════════════════════ */
const EMAIL = 'mataandrewczar@gmail.com';
const GITHUB = 'https://github.com/Andinoone';
const LINKEDIN = 'https://www.linkedin.com/in/andrew-czar-mata-395468407/';

const ROLES = ['Full-Stack Developer', 'UI/UX Enthusiast', 'Arduino Tinkerer'];

const NAV = [
  { id: 'hero', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
];

const STATS = [
  { target: 4, suffix: '+', label: 'Projects Built' },
  { target: 4, suffix: ' yrs', label: 'of Study' },
  { target: '∞', suffix: '', label: 'Curiosity' },
];

const SERVICES = [
  {
    icon: 'globe',
    title: 'Web Development',
    text: 'Full-stack web applications using React, Next.js, Node.js, and modern frameworks. Responsive, fast, and user-friendly.',
    features: ['Custom web applications', 'E-commerce platforms', 'Admin dashboards', 'API integration'],
  },
  {
    icon: 'layout',
    title: 'UI/UX Design',
    text: 'Clean, modern interfaces that prioritize user experience. From wireframes to polished designs.',
    features: ['Responsive design', 'Prototyping', 'Design systems', 'User research'],
  },
  {
    icon: 'cpu',
    title: 'IoT Solutions',
    text: 'Hardware projects with Arduino and ESP32. Sensor integration, automation, and real-time monitoring.',
    features: ['Sensor systems', 'Home automation', 'Data logging', 'Remote monitoring'],
  },
];

const SKILL_GROUPS = [
  { title: 'Frontend', skills: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Next.js', 'Angular', 'Tailwind CSS'] },
  { title: 'Backend', skills: ['Node.js', 'Express.js', 'NestJS', 'Firebase', 'MySQL', 'Docker', 'REST APIs'] },
  { title: 'Hardware & Tools', skills: ['Arduino', 'ESP32', 'Git', 'VS Code'] },
];

const PROJECTS = [
  {
    kind: 'Full-stack web app',
    title: 'PickleHub — Pickleball Court Booking',
    href: 'https://picklehub.firebaseapp.com/',
    description:
      'An online court booking system for a pickleball club. Players choose a date, court and time slot from a live availability grid and send a booking request, no account needed.',
    features: 'Live availability grid, booking ID lookup & cancellation, admin confirmation',
    tech: ['Next.js', 'Firebase'],
  },
  {
    kind: 'Full-stack web app',
    title: 'Online Hotel Booking System',
    href: 'https://hotelbookingfront.onrender.com',
    description:
      'A full-stack hotel booking platform where users can search for hotels, view available rooms, and complete reservations online.',
    features: 'Room booking, Admin dashboard, real-time availability',
    tech: ['HTML', 'CSS', 'JavaScript', 'Angular', 'Node.js', 'Express', 'MySQL', 'Tailwind CSS'],
    images: ['/hotel1.jpg', '/hotel2.jpg', '/hotel3.jpg', '/hotel4.jpg'],
  },
  {
    kind: 'Full-stack web app',
    title: 'Online Dormitory Management System',
    href: 'https://bcflats.onrender.com',
    description:
      'A comprehensive dormitory management platform with multi-role dashboards for tenants, admins, accounting, and superadmins.',
    features: 'Admin, Tenant, Accounting & Superadmin dashboards',
    tech: ['React', 'Node.js', 'Express', 'MySQL', 'Tailwind CSS'],
  },
  {
    kind: 'IoT / Embedded',
    title: 'Arduino & ESP32 Projects',
    description:
      'Hardware projects using Arduino Uno and ESP32 microcontrollers with various sensors — temperature, humidity, water level, and more.',
    tech: ['Arduino', 'ESP32', 'C++', 'Sensors'],
  },
];

/* ══════════════════════════════════════════
   ICONS (inline SVG, no emoji, no extra dependency)
══════════════════════════════════════════ */
const ICONS = {
  'arrow-up-right': <path d="M7 17 17 7M7 7h10v10" />,
  'arrow-right': <path d="M5 12h14M12 5l7 7-7 7" />,
  'arrow-up': <path d="M12 19V5M5 12l7-7 7 7" />,
  check: <path d="M20 6 9 17l-5-5" />,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  'chevron-left': <path d="m15 18-6-6 6-6" />,
  'chevron-right': <path d="m9 18 6-6-6-6" />,
  zoom: (
    <>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3M11 8v6M8 11h6" />
    </>
  ),
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </>
  ),
  github: (
    <>
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </>
  ),
  linkedin: (
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </>
  ),
  layout: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M9 21V9" />
    </>
  ),
  cpu: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <rect x="9" y="9" width="6" height="6" />
      <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
    </>
  ),
  award: (
    <>
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </>
  ),
  send: <path d="m22 2-7 20-4-9-9-4 20-7zM22 2 11 13" />,
};

function Icon({ name, size = 20 }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

/* ══════════════════════════════════════════
   HOOKS
══════════════════════════════════════════ */

/* Typing effect — one small state machine, no stray timers */
function useTypingEffect(words, speed = 90, pause = 1600) {
  const [text, setText] = useState('');
  const [wordIdx, setWordIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = words[wordIdx];
    const atEnd = !deleting && text === word;
    const delay = atEnd ? pause : deleting ? speed / 2 : speed;

    const timer = setTimeout(() => {
      if (atEnd) return setDeleting(true);
      if (deleting && text === '') {
        setDeleting(false);
        return setWordIdx((i) => (i + 1) % words.length);
      }
      setText(deleting ? word.slice(0, text.length - 1) : word.slice(0, text.length + 1));
    }, delay);

    return () => clearTimeout(timer);
  }, [text, deleting, wordIdx, words, speed, pause]);

  return text;
}

/* Becomes true the first time the element scrolls into view */
function useInView(threshold = 0.12) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView];
}

/* ══════════════════════════════════════════
   SMALL COMPONENTS
══════════════════════════════════════════ */

/* Animated counter (eased) */
function Counter({ target, suffix = '', duration = 1600 }) {
  const [value, setValue] = useState(0);
  const [ref, inView] = useInView(0.5);

  useEffect(() => {
    if (!inView || typeof target !== 'number') return;
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, duration]);

  return (
    <span ref={ref}>
      {typeof target === 'number' ? value : target}
      {suffix}
    </span>
  );
}

/* Quiet particle network that gently moves away from the cursor */
function Particles() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mouse = { x: -9999, y: -9999 };
    let W = 0;
    let H = 0;
    let raf;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = W < 700 ? 26 : 48;
    const dots = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.4 + 0.4,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      a: Math.random() * 0.35 + 0.08,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, W, H);

      for (const d of dots) {
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < 0) d.x = W;
        if (d.x > W) d.x = 0;
        if (d.y < 0) d.y = H;
        if (d.y > H) d.y = 0;

        const mx = d.x - mouse.x;
        const my = d.y - mouse.y;
        const md = Math.hypot(mx, my);
        if (md < 140 && md > 0) {
          const push = (1 - md / 140) * 1.2;
          d.x += (mx / md) * push;
          d.y += (my / md) * push;
        }

        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(99,130,246,${d.a})`;
        ctx.fill();
      }

      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const dist = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y);
          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(dots[i].x, dots[i].y);
            ctx.lineTo(dots[j].x, dots[j].y);
            ctx.strokeStyle = `rgba(99,130,246,${0.09 * (1 - dist / 130)})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      if (!reduce) raf = requestAnimationFrame(draw);
    };
    draw();

    const onMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="particles-canvas" aria-hidden="true" />;
}

/* Section that fades in when scrolled to */
function Section({ id, className, children }) {
  const [ref, inView] = useInView(0.1);
  return (
    <section id={id} ref={ref} className={`section ${className ?? ''} ${inView ? 'visible' : ''}`}>
      {children}
    </section>
  );
}

function SectionHeader({ label, title, intro }) {
  return (
    <header className="section-header">
      <div className="section-label">{label}</div>
      <h2 className="section-title">{title}</h2>
      {intro && <p className="section-intro">{intro}</p>}
    </header>
  );
}

/* Wraps a block so it fades/slides in, with an optional stagger delay */
function Reveal({ delay = 0, className = '', children }) {
  const [ref, inView] = useInView(0.1);
  return (
    <div
      ref={ref}
      className={`reveal ${inView ? 'in' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* 3D tilt: the card leans slightly toward the cursor and a soft glare follows it */
function Tilt({ max = 5, className = '', children }) {
  const ref = useRef(null);

  const onMove = useCallback(
    (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', `${(px - 0.5) * max * 2}deg`);
      el.style.setProperty('--rx', `${-(py - 0.5) * max * 2}deg`);
      el.style.setProperty('--gx', `${px * 100}%`);
      el.style.setProperty('--gy', `${py * 100}%`);
    },
    [max]
  );

  const onLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  }, []);

  return (
    <div ref={ref} className={`tilt ${className}`} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </div>
  );
}

/* Image gallery modal (portal, so it is never clipped). ← → to browse, Esc to close */
function ImageModal({ images, index, onClose, onChange }) {
  const count = images.length;
  const prev = useCallback(() => onChange((index - 1 + count) % count), [index, count, onChange]);
  const next = useCallback(() => onChange((index + 1) % count), [index, count, onChange]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose, prev, next]);

  return createPortal(
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Screenshot viewer">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close image">
          <Icon name="x" size={16} />
        </button>
        <img src={images[index]} alt={`Screenshot ${index + 1} of ${count}`} />
        {count > 1 && (
          <>
            <button className="modal-nav prev" onClick={prev} aria-label="Previous image">
              <Icon name="chevron-left" />
            </button>
            <button className="modal-nav next" onClick={next} aria-label="Next image">
              <Icon name="chevron-right" />
            </button>
            <span className="modal-count">{index + 1} / {count}</span>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

function ProjectCard({ n, kind, title, href, description, features, tech, images = [], delay = 0 }) {
  const [openIdx, setOpenIdx] = useState(null);

  return (
    <Reveal delay={delay} className="slot">
      <Tilt className="project-card" max={3}>
        <div className="card-top">
          <span className="card-index">{String(n).padStart(2, '0')}</span>
          <span className="card-kind">{kind}</span>
        </div>
        <h3 className="card-title">{title}</h3>
        <p className="card-desc">{description}</p>
        {features && (
          <p className="card-features"><span className="label">Features</span>{features}</p>
        )}
        {tech && (
          <div className="card-tech">
            {tech.map((t) => <span key={t} className="tech-tag">{t}</span>)}
          </div>
        )}
        {images.length > 0 && (
          <div className="card-images">
            {images.map((src, i) => (
              <button
                key={src}
                className="card-img-btn"
                onClick={() => setOpenIdx(i)}
                aria-label={`View screenshot ${i + 1} of ${title}`}
              >
                <img src={src} alt="" loading="lazy" />
                <span className="img-zoom-icon"><Icon name="zoom" size={22} /></span>
              </button>
            ))}
          </div>
        )}
        {href && (
          <a className="card-link" href={href} target="_blank" rel="noopener noreferrer">
            View live project <Icon name="arrow-up-right" size={16} />
          </a>
        )}
      </Tilt>

      {openIdx !== null && (
        <ImageModal images={images} index={openIdx} onChange={setOpenIdx} onClose={() => setOpenIdx(null)} />
      )}
    </Reveal>
  );
}

/* Contact form — opens the visitor's email app with the message filled in */
function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const onSubmit = (e) => {
    e.preventDefault();
    const subject = `Project inquiry from ${form.name}`;
    const body = `${form.message}\n\n— ${form.name} (${form.email})`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form className="contact-form" onSubmit={onSubmit}>
      <div className="form-row">
        <label className="field">
          <span>Name</span>
          <input type="text" required value={form.name} onChange={set('name')} autoComplete="name" placeholder="Your name" />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" required value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@company.com" />
        </label>
      </div>
      <label className="field">
        <span>Project details</span>
        <textarea required rows={5} value={form.message} onChange={set('message')} placeholder="Tell me about your project, timeline and goals…" />
      </label>
      <button type="submit" className="btn-primary">
        Send message <Icon name="send" size={16} />
      </button>
      <p className="form-note">This opens your email app with the message ready to send.</p>
    </form>
  );
}

/* ══════════════════════════════════════════
   HERO VISUAL — 3D robot (falls back to your photo)
══════════════════════════════════════════ */
class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function supports3D() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

function HeroVisual() {
  const [can3D] = useState(supports3D);

  const photo = (
    <div className="image-ring">
      <img src="/abitch.jpg" alt="Andrew Mata" />
    </div>
  );

  return (
    <div className="hero-stage">
      <div className="stage-glow" aria-hidden="true" />

      {can3D ? (
        <Boundary fallback={photo}>
          <Suspense fallback={<div className="stage-loading">Loading 3D…</div>}>
            <Robot3D />
          </Suspense>
        </Boundary>
      ) : (
        photo
      )}

      {can3D ? (
        <div className="profile-chip">
          <img src="/abitch.jpg" alt="" />
          <div>
            <strong>Andrew Mata</strong>
            <span>BSIT · Cum Laude</span>
          </div>
        </div>
      ) : (
        <div className="image-badge">
          <Icon name="award" size={14} /> Cum Laude
        </div>
      )}

      {can3D && <p className="stage-hint">Move your cursor · click the bot to say hi</p>}
    </div>
  );
}

/* ══════════════════════════════════════════
   MAIN APP
══════════════════════════════════════════ */
export default function App() {
  const [activeSection, setActiveSection] = useState('hero');
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const progressRef = useRef(null);
  const typed = useTypingEffect(ROLES);

  /* scroll progress bar + navbar state */
  useEffect(() => {
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      setScrolled(y > 40);
      setShowTop(y > 700);
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  /* highlight the nav item for the section in the middle of the screen */
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActiveSection(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' }
    );
    document.querySelectorAll('section[id]').forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  }, []);

  /* mobile menu: lock scroll, close on Escape */
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const go = useCallback((id) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <div className="app">
      <a href="#about" className="skip-link">Skip to content</a>
      <div className="scroll-progress" ref={progressRef} aria-hidden="true" />
      <Particles />

      {/* ── NAVBAR ── */}
      <div className={`nav-overlay ${menuOpen ? 'show' : ''}`} onClick={() => setMenuOpen(false)} />
      <nav className={`navbar ${scrolled ? 'scrolled' : ''}`} aria-label="Main">
        <button className="nav-logo" onClick={() => go('hero')} aria-label="Back to top">
          <span className="logo-bracket">&lt;</span>Andrew<span className="logo-bracket">/&gt;</span>
        </button>
        <ul className={`nav-links ${menuOpen ? 'open' : ''}`}>
          {NAV.map(({ id, label }) => (
            <li key={id}>
              <button className={`nav-btn ${activeSection === id ? 'active' : ''}`} onClick={() => go(id)}>
                {label}
              </button>
            </li>
          ))}
          <li className="nav-cta">
            <button className="btn-primary btn-sm" onClick={() => go('contact')}>Hire me</button>
          </li>
        </ul>
        <button
          className="hamburger"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          <span className={`bar ${menuOpen ? 'open' : ''}`} />
          <span className={`bar ${menuOpen ? 'open' : ''}`} />
          <span className={`bar ${menuOpen ? 'open' : ''}`} />
        </button>
      </nav>

      <main>
        {/* ── HERO ── */}
        <Section id="hero" className="hero">
          <div className="hero-bg-glow" aria-hidden="true" />
          <div className="hero-content">
            <div className="hero-text">
              <div className="hero-badge">
                <span className="status-dot" aria-hidden="true" /> Available for commissions
              </div>
              <p className="hero-greeting">Hi, I'm</p>
              <h1 className="hero-name">Andrew Mata</h1>
              <h2 className="hero-role" aria-label={ROLES.join(', ')}>
                <span className="typed">{typed}</span>
                <span className="cursor" aria-hidden="true">|</span>
              </h2>
              <p className="hero-bio">
                A Bachelor of Science in Information Technology graduate, honored with Cum Laude distinction.
                Passionate about building modern, user-friendly web experiences and turning ideas into real products.
              </p>
              <div className="hero-cta">
                <button className="btn-primary" onClick={() => go('projects')}>
                  View projects <Icon name="arrow-right" size={16} />
                </button>
                <button className="btn-outline" onClick={() => go('contact')}>Contact me</button>
              </div>
              <div className="hero-social">
                <a href={`mailto:${EMAIL}`} aria-label="Email"><Icon name="mail" size={18} /></a>
                <a href={GITHUB} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><Icon name="github" size={18} /></a>
                <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Icon name="linkedin" size={18} /></a>
              </div>
            </div>

            <div className="hero-image">
              <HeroVisual />
            </div>
          </div>
          <button className="scroll-hint" onClick={() => go('about')} aria-label="Scroll to About">
            <span />
          </button>
        </Section>

        {/* ── ABOUT ── */}
        <Section id="about" className="about">
          <SectionHeader label="01 / About" title="Who I Am" />
          <div className="about-grid">
            <div className="about-text">
              <p>
                I'm a <strong>BSIT Cum Laude graduate</strong> who loves creating modern websites
                with smooth and friendly UI/UX. I enjoy exploring APIs, building full-stack applications,
                and experimenting with new technologies.
              </p>
              <p>
                I'm always excited to grow, take on challenges, and turn ideas into real projects —
                whether that's a full-stack web app or a hardware project with Arduino.
              </p>
              <div className="achievement-card">
                <span className="achievement-icon"><Icon name="award" size={22} /></span>
                <div>
                  <strong>Cum Laude</strong>
                  <span>Bachelor of Science in Information Technology</span>
                </div>
              </div>
            </div>
            <div className="about-stats">
              {STATS.map((s, i) => (
                <Reveal key={s.label} delay={i * 100}>
                  <Tilt className="stat-card" max={6}>
                    <span className="stat-num"><Counter target={s.target} suffix={s.suffix} /></span>
                    <span className="stat-label">{s.label}</span>
                  </Tilt>
                </Reveal>
              ))}
            </div>
          </div>
        </Section>

        {/* ── SERVICES ── */}
        <Section id="services" className="services">
          <SectionHeader label="02 / Services" title="What I Can Do For You" />
          <div className="services-grid">
            {SERVICES.map((s, i) => (
              <Reveal key={s.title} delay={i * 120} className="slot">
                <Tilt className="service-card" max={5}>
                  <div className="service-icon"><Icon name={s.icon} size={24} /></div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <ul className="service-features">
                    {s.features.map((f) => (
                      <li key={f}><Icon name="check" size={15} />{f}</li>
                    ))}
                  </ul>
                </Tilt>
              </Reveal>
            ))}
          </div>
        </Section>

        {/* ── SKILLS ── */}
        <Section id="skills" className="skills">
          <SectionHeader label="03 / Skills" title="Tech Stack" />
          <div className="skills-groups">
            {SKILL_GROUPS.map((g, i) => (
              <Reveal key={g.title} delay={i * 120} className="slot">
                <Tilt className="skill-group" max={4}>
                  <h3>{g.title}</h3>
                  <div className="skill-list">
                    {g.skills.map((s) => <span key={s} className="skill-badge">{s}</span>)}
                  </div>
                </Tilt>
              </Reveal>
            ))}
          </div>
        </Section>

        {/* ── PROJECTS ── */}
        <Section id="projects" className="projects">
          <SectionHeader label="04 / Projects" title="What I've Built" />
          <div className="project-grid">
            {PROJECTS.map((p, i) => (
              <ProjectCard key={p.title} n={i + 1} delay={i * 120} {...p} />
            ))}
          </div>
        </Section>

        {/* ── CONTACT ── */}
        <Section id="contact" className="contact">
          <SectionHeader
            label="05 / Contact"
            title="Let's Work Together"
            intro="Ready to bring your project to life? I'm available for freelance work and commissions. Let's discuss how I can help you achieve your goals."
          />
          <div className="contact-grid">
            <div className="contact-info">
              <a href={`mailto:${EMAIL}`} className="contact-link">
                <span className="contact-icon"><Icon name="mail" size={20} /></span>
                <span className="contact-text">
                  <span className="contact-card-label">Email</span>
                  <span className="contact-card-value">{EMAIL}</span>
                </span>
                <Icon name="arrow-up-right" size={18} />
              </a>
              <a href={GITHUB} target="_blank" rel="noopener noreferrer" className="contact-link">
                <span className="contact-icon"><Icon name="github" size={20} /></span>
                <span className="contact-text">
                  <span className="contact-card-label">GitHub</span>
                  <span className="contact-card-value">github.com/Andinoone</span>
                </span>
                <Icon name="arrow-up-right" size={18} />
              </a>
              <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className="contact-link">
                <span className="contact-icon"><Icon name="linkedin" size={20} /></span>
                <span className="contact-text">
                  <span className="contact-card-label">LinkedIn</span>
                  <span className="contact-card-value">Connect with me</span>
                </span>
                <Icon name="arrow-up-right" size={18} />
              </a>
              <p className="response-time"><Icon name="clock" size={16} /> Typically responds within 24 hours</p>
            </div>
            <ContactForm />
          </div>
        </Section>
      </main>

      {/* ── FOOTER ── */}
      <footer className="footer">
        <div className="footer-inner">
          <span className="footer-brand">
            <span className="logo-bracket">&lt;</span>Andrew<span className="logo-bracket">/&gt;</span>
          </span>
          <span className="footer-copy">© {new Date().getFullYear()} Andrew Mata · BSIT, Cum Laude</span>
          <div className="footer-social">
            <a href={`mailto:${EMAIL}`} aria-label="Email"><Icon name="mail" size={18} /></a>
            <a href={GITHUB} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><Icon name="github" size={18} /></a>
            <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Icon name="linkedin" size={18} /></a>
          </div>
        </div>
      </footer>

      <button
        className={`to-top ${showTop ? 'show' : ''}`}
        onClick={() => go('hero')}
        aria-label="Back to top"
      >
        <Icon name="arrow-up" size={18} />
      </button>
    </div>
  );
}