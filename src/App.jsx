import './App.css';
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Board, DepthField, Showcase, Leave, Pass, Scrub } from './Scenes';
import { prefersReduced, useStage } from './scroll';

/* The 3D scene (three.js is heavy) is split into its own chunk and only loaded when needed.
   NOTE: the name must match your file's name exactly, including upper/lower case. */
const Robot3D = lazy(() => import('./Robot3d'));

/* ══════════════════════════════════════════
   DATA — edit your content here
══════════════════════════════════════════ */
const EMAIL = 'mataandrewczar@gmail.com';
const GITHUB = 'https://github.com/Andinoone';
const LINKEDIN = 'https://www.linkedin.com/in/andrew-czar-mata-395468407/';

/* Optional: put your CV (PDF) in the public/ folder and set it here, e.g. '/Andrew-Mata-CV.pdf'.
   A "Download CV" button appears in the hero as soon as this is not empty. */
const RESUME_URL = '';

/* the typed line reads: "I build ..." */
const ROLES = ['booking systems', 'admin dashboards', 'business websites', 'IoT monitoring'];

/* quick proof points under the hero buttons */
const TRUST = [
  { icon: 'award', value: 'Cum Laude', label: 'BSIT graduate' },
  { icon: 'briefcase', value: '1 yr', label: 'experience' },
  { icon: 'layers', value: '4+', label: 'projects built' },
  { icon: 'clock', value: '24h', label: 'reply time' },
];

const NAV = [
  { id: 'hero', label: 'Home' },
  { id: 'services', label: 'Services' },
  { id: 'projects', label: 'Work' },
  { id: 'process', label: 'Process' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

/* sections that are not in the menu highlight their neighbour instead */
/* FAQ is not in the menu, so nothing is highlighted while you read it */
const ACTIVE_MAP = { testimonials: 'projects', skills: 'about' };

const STATS = [
  { target: 4, suffix: '+', label: 'projects built' },
  { target: 1, suffix: ' yr', label: 'of experience' },
  { target: 4, suffix: ' yrs', label: 'of study' },
];

const SERVICES = [
  {
    icon: 'calendar',
    title: 'Booking & Management Systems',
    text: 'Online reservations, live availability and admin dashboards for hotels, clubs, rentals, dorms and other businesses.',
    features: ['Online reservations', 'Live availability', 'Admin & multi-role dashboards', 'Booking lookup & cancellation'],
    bestFor: 'Hotels, clubs, rentals, dorms',
    interest: 'Booking / management system',
  },
  {
    icon: 'globe',
    title: 'Web Development',
    text: 'Full-stack web applications using React, Next.js, Node.js, and modern frameworks. Responsive, fast, and user-friendly.',
    features: ['Custom web applications', 'E-commerce platforms', 'Admin dashboards', 'API integration'],
    bestFor: 'Businesses and startups',
    interest: 'Web application',
  },
  {
    icon: 'layout',
    title: 'UI/UX Design',
    text: 'Clean, modern interfaces that prioritize user experience. From wireframes to polished designs.',
    features: ['Responsive design', 'Prototyping', 'Design systems', 'User research'],
    bestFor: 'New products and redesigns',
    interest: 'UI/UX design',
  },
  {
    icon: 'cpu',
    title: 'IoT Solutions',
    text: 'Hardware projects with Arduino and ESP32. Sensor integration, automation, and real-time monitoring.',
    features: ['Sensor systems', 'Home automation', 'Data logging', 'Remote monitoring'],
    bestFor: 'Monitoring and automation',
    interest: 'IoT / Arduino project',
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
    title: 'Online Hotel Booking System',
    href: 'https://hotelbookingfront.onrender.com',
    description:
      'A full-stack hotel booking platform where users can search for hotels, view available rooms, and complete reservations online.',
    features: ['Room booking', 'Admin dashboard', 'Real-time availability'],
    tech: ['HTML', 'CSS', 'JavaScript', 'Angular', 'Node.js', 'Express', 'MySQL', 'Tailwind CSS'],
    images: ['/hotel1.jpg', '/hotel2.jpg', '/hotel3.jpg', '/hotel4.jpg'],
    alts: ['Hotel booking: front desk dashboard', 'Hotel booking: admin analytics dashboard', 'Hotel booking: room availability step', 'Hotel booking: guest home page'],
    captions: ['Front desk dashboard', 'Admin analytics', 'Room availability', 'Guest home page'],
    mobile: '/phone-hotel.jpg',
    mobileAlt: 'Hotel booking on a phone: premium rooms',
    short: 'Hotel booking',
    tone: '#74b8f2',
  },
  {
    kind: 'Full-stack web app',
    title: 'PickleHub — Pickleball Court Booking',
    href: 'https://picklehub.firebaseapp.com/',
    description:
      'An online court booking system for a pickleball club. Players choose a date, court and time slot from a live availability grid and send a booking request, no account needed.',
    features: ['Live availability grid', 'Booking lookup by ID', 'Easy cancellation', 'Admin confirmation'],
    tech: ['Next.js', 'Firebase'],
    images: ['/picklehub2.jpg', '/picklehub1.jpg'],
    alts: ['PickleHub court booking form and availability grid', 'PickleHub home page'],
    captions: ['Court booking', 'Home page'],
    mobile: '/phone-picklehub.jpg',
    mobileAlt: 'PickleHub on a phone: court booking form',
    short: 'PickleHub',
    tone: '#c3ea5c',
  },
  {
    kind: 'Full-stack web app',
    title: 'Online Dormitory Management System',
    href: 'https://bcflats.onrender.com',
    description:
      'A comprehensive dormitory management platform with multi-role dashboards for tenants, admins, accounting, and superadmins.',
    features: ['Admin dashboard', 'Tenant dashboard', 'Accounting dashboard', 'Superadmin dashboard'],
    tech: ['React', 'Node.js', 'Express', 'MySQL', 'Tailwind CSS'],
    images: ['/bcflats1.jpg', '/bcflats2.jpg'],
    alts: ['BCFlats dormitory home page', 'BCFlats about and amenities section'],
    captions: ['Home page', 'About and amenities'],
    mobile: '/phone-bcflats.jpg',
    mobileAlt: 'BCFlats on a phone: about and amenities',
    short: 'Dormitory',
    tone: '#7adbe6',
  },
  {
    kind: 'Web app',
    title: 'PHOTOGRID — Online Photobooth',
    href: 'https://photobooth-gray-two.vercel.app/',
    description:
      'A photobooth that runs in the browser. Guests take 3 to 6 photos, pick a style, frame and message, then download the strip. A copy goes to the owner’s Google Drive.',
    features: ['16 photo styles', '10 strip frames', 'Retake any photo', 'Google Drive saving'],
    tech: ['React', 'Vite', 'Canvas', 'Google Apps Script'],
    images: ['/photogrid1.jpg', '/photogrid2.jpg', '/photogrid3.jpg'],
    alts: ['PHOTOGRID finished photo strip with frame choices', 'PHOTOGRID camera view with photo styles', 'PHOTOGRID start screen: choose how many photos'],
    captions: ['Finished strip', 'Inside the booth', 'Start screen'],
    mobile: '/phone-photogrid.jpg',
    mobileAlt: 'PHOTOGRID on a phone: finished photo strip',
    short: 'Photobooth',
    tone: '#ff8f94',
  },
];

const IOT = {
  title: 'Arduino & ESP32 Projects',
  description:
    'Hardware projects using Arduino Uno and ESP32 microcontrollers with various sensors — temperature, humidity, water level, and more.',
  tech: ['Arduino', 'ESP32', 'C++', 'Sensors'],
};

/* where each project's first screenshot sits in the laptop's reel */
const FIRST_SHOT = PROJECTS.map((_, i) => PROJECTS.slice(0, i).reduce((n, p) => n + p.images.length, 0));

const PROCESS = [
  { icon: 'search', title: 'Discover', text: 'We talk through your goals, your users and your deadline, so the scope is clear before anything is built.' },
  { icon: 'pen', title: 'Design', text: 'I plan the structure and design a clean, responsive interface for you to review and approve.' },
  { icon: 'code', title: 'Build', text: 'I develop the app with a modern stack and share progress along the way, so there are no surprises.' },
  { icon: 'rocket', title: 'Launch & support', text: 'I deploy it, test on real devices, and stay available for fixes and updates after launch.' },
];

const FAQ = [
  {
    q: 'What kind of projects do you take on?',
    a: 'Web apps and business websites, especially booking systems, admin dashboards and management platforms, plus Arduino / ESP32 IoT projects such as sensor monitoring and automation.',
  },
  {
    q: 'How do we get started?',
    a: "Send me a short description of what you need using the form below. I reply within 24 hours to clarify the scope, then share a clear plan and estimate before any work begins.",
  },
  {
    q: 'How is pricing handled?',
    a: 'Every project is different, so I quote per project after a short conversation about your goals, features and timeline.',
  },
  {
    q: 'Will it work well on phones?',
    a: 'Yes. Everything I build is responsive and checked on both mobile and desktop.',
  },
  {
    q: 'Do you offer support after launch?',
    a: "Yes. I can help with fixes and updates after launch, and we'll agree on the support you need up front.",
  },
  {
    q: 'Which technologies do you use?',
    a: 'React, Next.js, Angular, Node.js, Express, NestJS, Firebase, MySQL, Tailwind CSS and Docker for the web, and Arduino / ESP32 for hardware. I choose what fits your project best.',
  },
];

/* Add real client feedback here and a Testimonials section appears automatically.
   Example: { quote: 'Andrew delivered on time and the system works great.', name: 'Client Name', role: 'Owner, Business' } */
const TESTIMONIALS = [];

const INTERESTS = [
  'Web application',
  'Booking / management system',
  'Business website',
  'UI/UX design',
  'IoT / Arduino project',
  'Something else',
];
const TIMELINES = ['As soon as possible', 'Within 1–2 months', '3+ months', 'Not sure yet'];

/* ══════════════════════════════════════════
   ICONS (inline SVG, no emoji, no extra dependency)
══════════════════════════════════════════ */
const ICONS = {
  'arrow-up-right': <path d="M7 17 17 7M7 7h10v10" />,
  briefcase: (
    <>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20" />
    </>
  ),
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
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  layers: (
    <>
      <path d="m12 2 10 5-10 5L2 7z" />
      <path d="m2 17 10 5 10-5" />
      <path d="m2 12 10 5 10-5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  pen: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
    </>
  ),
  code: (
    <>
      <path d="m16 18 6-6-6-6" />
      <path d="m8 6-6 6 6 6" />
    </>
  ),
  rocket: (
    <>
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
      <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
      <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </>
  ),
  'chevron-down': <path d="m6 9 6 6 6-6" />,
  download: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
      <path d="M12 15V3" />
    </>
  ),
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
  const [text, setText] = useState(() => (prefersReduced() ? words[0] : ''));
  const [wordIdx, setWordIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (prefersReduced()) return;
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
  const [value, setValue] = useState(() => (prefersReduced() ? target : 0));
  const [ref, inView] = useInView(0.5);

  useEffect(() => {
    if (!inView || typeof target !== 'number' || prefersReduced()) return;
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

/* Plain section: the motion lives on the pieces inside it */
function Section({ id, className, children }) {
  return <section id={id} className={`section ${className ?? ''}`}>{children}</section>;
}

function SectionHeader({ title, intro }) {
  return (
    <Scrub className="section-header">
      <h2 className="section-title">{title}</h2>
      {intro && <p className="section-intro">{intro}</p>}
    </Scrub>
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

/* Image gallery modal (portal, so it is never clipped). ← → to browse, Esc to close */
function ImageModal({ images, alts = [], index, onClose, onChange }) {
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
        <img src={images[index]} alt={alts[index] || `Screenshot ${index + 1} of ${count}`} />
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

/* One project: its text scrolls normally while the pinned laptop shows its screenshots.
   Without room for the laptop (phones, reduced motion) the main screenshot sits above the text. */
function Project({ title, kind, href, description, features, tech, images, alts, mobile, mobileAlt, tone, first, stage }) {
  const [openIdx, setOpenIdx] = useState(null);
  const phoneIdx = images.length; /* the phone view comes last in the pop-up */

  return (
    <article className="work-item" data-shots={images.length} style={{ '--shots': images.length, '--tone': tone }}>
      <div className="work-copy">
        {!stage && (
          <Scrub className="work-shot">
            <button onClick={() => setOpenIdx(0)} aria-label={`Enlarge: ${alts[0]}`}>
              <img src={images[0]} alt={alts[0]} loading="lazy" />
            </button>
            <button className="shot-phone" onClick={() => setOpenIdx(phoneIdx)} aria-label={`Enlarge: ${mobileAlt}`}>
              <img src={mobile} alt={mobileAlt} loading="lazy" />
            </button>
          </Scrub>
        )}
        <p className="work-kind">{kind}</p>
        <h3>{title}</h3>
        <p className="work-desc">{description}</p>
        <ul className="work-features">
          {features.map((f) => (
            <li key={f}><Icon name="check" size={15} /> {f}</li>
          ))}
        </ul>
        <p className="work-tech">{tech.join(' · ')}</p>
        <div className="work-thumbs">
          {images.map((src, i) => (
            <button key={src} data-shot={first + i} onClick={() => setOpenIdx(i)} aria-label={`Enlarge: ${alts[i]}`}>
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
          {stage && (
            <button className="thumb-phone" onClick={() => setOpenIdx(phoneIdx)} aria-label={`Enlarge: ${mobileAlt}`}>
              <img src={mobile} alt="" loading="lazy" />
            </button>
          )}
        </div>
        <a className="btn-outline" href={href} target="_blank" rel="noopener noreferrer">
          View live project <Icon name="arrow-up-right" size={16} />
        </a>
      </div>
      {openIdx !== null && (
        <ImageModal images={[...images, mobile]} alts={[...alts, mobileAlt]} index={openIdx} onChange={setOpenIdx} onClose={() => setOpenIdx(null)} />
      )}
    </article>
  );
}

/* "Copy email" helper */
function CopyEmail() {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };
  return (
    <button type="button" className="copy-btn" onClick={copy}>
      <Icon name={done ? 'check' : 'copy'} size={16} />
      {done ? 'Email copied' : 'Copy email address'}
    </button>
  );
}

/* Quote form — opens the visitor's email app with everything filled in */
function ContactForm({ interest }) {
  const [form, setForm] = useState({ name: '', email: '', type: '', timeline: '', message: '' });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  /* "Request a quote" on a service card pre-selects its project type */
  useEffect(() => {
    if (interest) setForm((f) => ({ ...f, type: interest }));
  }, [interest]);

  const onSubmit = (e) => {
    e.preventDefault();
    const subject = `${form.type || 'Project'} inquiry from ${form.name}`;
    const body = [
      form.message,
      '',
      form.type ? `Project type: ${form.type}` : null,
      form.timeline ? `Timeline: ${form.timeline}` : null,
      '',
      `— ${form.name} (${form.email})`,
    ]
      .filter((l) => l !== null)
      .join('\n');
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
      <div className="form-row">
        <label className="field">
          <span>Project type</span>
          <select value={form.type} onChange={set('type')}>
            <option value="">Select…</option>
            {INTERESTS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Timeline</span>
          <select value={form.timeline} onChange={set('timeline')}>
            <option value="">Select…</option>
            {TIMELINES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Project details</span>
        <textarea required rows={5} value={form.message} onChange={set('message')} placeholder="What do you need built? Who is it for, and what should it do?" />
      </label>
      <button type="submit" className="btn-primary">
        Request a quote <Icon name="send" size={16} />
      </button>
      <p className="form-note">This opens your email app with the message ready to send. I reply within 24 hours.</p>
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
  componentDidCatch() {
    this.props.onError?.();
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

function HeroVisual({ use3D, ready }) {
  return (
    <div className="hero-stage">
      <div className="stage-glow" aria-hidden="true" />

      {use3D ? (
        <>
          {/* empty spot the robot sits on; it leaves here when you scroll */}
          <div className="robot-anchor" data-robot-anchor aria-hidden="true" />
          {!ready && <div className="stage-loading">Loading 3D…</div>}
        </>
      ) : (
        <div className="image-ring">
          <img src="/andrew-mata.jpg" alt="Andrew Mata" />
        </div>
      )}

      {use3D ? (
        <div className="profile-chip">
          <img src="/andrew-mata.jpg" alt="" />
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

      {use3D && ready && <p className="stage-hint">Click the bot · scroll and it follows you</p>}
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
  const [interest, setInterest] = useState('');
  const [can3D] = useState(supports3D);
  const [robotReady, setRobotReady] = useState(false);
  const [robotFailed, setRobotFailed] = useState(false);
  const use3D = can3D && !robotFailed;
  const progressRef = useRef(null);
  const typed = useTypingEffect(ROLES);
  const stage = useStage();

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
    document.getElementById(id)?.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth' });
  }, []);

  /* "Request a quote" on a service: pre-select the project type, then jump to the form */
  const requestQuote = useCallback(
    (type) => {
      setInterest(type);
      go('contact');
    },
    [go]
  );

  const navActive = ACTIVE_MAP[activeSection] || activeSection;

  return (
    <div className="app">
      <a href="#services" className="skip-link">Skip to content</a>
      <div className="scroll-progress" ref={progressRef} aria-hidden="true" />
      <DepthField />

      {/* 3D robot: one fixed layer for the whole page (hero spot -> corner companion) */}
      {use3D && (
        <Boundary fallback={null} onError={() => setRobotFailed(true)}>
          <Suspense fallback={null}>
            <Robot3D onReady={() => setRobotReady(true)} />
          </Suspense>
        </Boundary>
      )}

      {/* ── NAVBAR ── */}
      <div className={`nav-overlay ${menuOpen ? 'show' : ''}`} onClick={() => setMenuOpen(false)} />
      <nav className={`navbar ${scrolled ? 'scrolled' : ''}`} aria-label="Main">
        <button className="nav-logo" onClick={() => go('hero')} aria-label="Back to top">
          <span className="logo-bracket">&lt;</span>Andrew<span className="logo-bracket">/&gt;</span>
        </button>
        <ul className={`nav-links ${menuOpen ? 'open' : ''}`}>
          {NAV.map(({ id, label }) => (
            <li key={id}>
              <button className={`nav-btn ${navActive === id ? 'active' : ''}`} onClick={() => go(id)}>
                {label}
              </button>
            </li>
          ))}
          <li className="nav-cta">
            <button className="btn-primary btn-sm" onClick={() => go('contact')}>Get a quote</button>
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
          <div className="hero-content">
            <Leave className="hero-text"><div className="hero-text-in">
              <div className="hero-badge">
                <span className="status-dot" aria-hidden="true" /> Available for new projects
              </div>
              <p className="hero-greeting">Hi, I'm</p>
              <h1 className="hero-name">Andrew Mata</h1>
              <h2 className="hero-role" aria-label={`I build ${ROLES.join(', ')}`}>
                <span className="role-prefix">I build </span>
                <span className="typed">{typed}</span>
                <span className="cursor" aria-hidden="true">|</span>
              </h2>
              <p className="hero-bio">
                I turn ideas into reliable, easy-to-use software, from online reservations and admin dashboards to
                IoT monitoring. BSIT graduate, Cum Laude, with live projects you can try today.
              </p>
              <div className="hero-cta">
                <button className="btn-primary" onClick={() => go('contact')}>
                  Start a project <Icon name="arrow-right" size={16} />
                </button>
                <button className="btn-outline" onClick={() => go('projects')}>View my work</button>
              </div>
              <ul className="trust-row">
                {TRUST.map((t) => (
                  <li key={t.label}>
                    <Icon name={t.icon} size={16} />
                    <span><strong>{t.value}</strong> {t.label}</span>
                  </li>
                ))}
              </ul>
              <div className="hero-social">
                <a href={`mailto:${EMAIL}`} aria-label="Email"><Icon name="mail" size={18} /></a>
                <a href={GITHUB} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><Icon name="github" size={18} /></a>
                <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Icon name="linkedin" size={18} /></a>
                {RESUME_URL && (
                  <a className="social-text" href={RESUME_URL} download>
                    <Icon name="download" size={16} /> Download CV
                  </a>
                )}
              </div>
            </div></Leave>

            <div className="hero-image">
              <HeroVisual use3D={use3D} ready={robotReady} />
            </div>
          </div>
          <button className="scroll-hint" onClick={() => go('services')} aria-label="Scroll to Services">
            <span />
          </button>
        </Section>

        {/* ── SERVICES ── */}
        <Section id="services" className="services">
          <SectionHeader
            title="How I Can Help"
            intro="Pick a starting point. Every project begins with a short chat about your goals, and you get a clear plan and estimate before any work starts."
          />
          <ul className="service-list">
            {SERVICES.map((sv) => (
              <Scrub as="li" key={sv.title}>
                <div className="service-row">
                  <div className="service-name">
                    <Icon name={sv.icon} size={30} />
                    <h3>{sv.title}</h3>
                  </div>
                  <div className="service-text">
                    <p>{sv.text}</p>
                    <p className="service-best">Best for {sv.bestFor.charAt(0).toLowerCase() + sv.bestFor.slice(1)}</p>
                  </div>
                  <div className="service-side">
                    <ul className="service-features">
                      {sv.features.map((f) => (
                        <li key={f}><Icon name="check" size={16} />{f}</li>
                      ))}
                    </ul>
                    <button className="text-link" onClick={() => requestQuote(sv.interest)}>
                      Request a quote <Icon name="arrow-right" size={16} />
                    </button>
                  </div>
                </div>
              </Scrub>
            ))}
          </ul>
        </Section>

        {/* ── PROJECTS ── */}
        <Section id="projects" className="projects">
          <SectionHeader
            title="What I've Built"
            intro="Real, working products you can open and try."
          />
          <div className={`work ${stage ? 'has-stage' : ''}`}>
            <div className="work-list">
              {PROJECTS.map((p, i) => (
                <Project key={p.title} {...p} first={FIRST_SHOT[i]} stage={stage} />
              ))}
            </div>
            {stage && <Showcase projects={PROJECTS} firsts={FIRST_SHOT} />}
          </div>
          <div className="iot">
            <Board />
            <div className="iot-copy">
              <p className="work-kind">IoT / Embedded</p>
              <h3>{IOT.title}</h3>
              <p className="work-desc">{IOT.description}</p>
              <p className="work-tech">{IOT.tech.join(' · ')}</p>
              <button className="btn-outline" onClick={() => requestQuote('IoT / Arduino project')}>
                Ask about an IoT build <Icon name="arrow-right" size={16} />
              </button>
            </div>
          </div>
        </Section>

        {/* ── CALL TO ACTION (right after the work, while it's fresh) ── */}
        <div className="cta-band">
          <Scrub className="cta-inner">
            <h2>Have a project in mind?</h2>
            <p>Let's talk about what you need. I reply within 24 hours.</p>
            <div className="cta-actions">
              <button className="btn-light" onClick={() => go('contact')}>
                Start a project <Icon name="arrow-right" size={16} />
              </button>
              <a className="btn-ghost" href={`mailto:${EMAIL}`}>Email me</a>
            </div>
          </Scrub>
        </div>

        {/* ── TESTIMONIALS (appears once you add some above) ── */}
        {TESTIMONIALS.length > 0 && (
          <Section id="testimonials" className="testimonials">
            <SectionHeader title="What Clients Say" />
            <div className="testimonial-grid">
              {TESTIMONIALS.map((t, i) => (
                <Reveal key={t.name} delay={i * 100} className="slot">
                  <figure className="testimonial">
                    <blockquote>{t.quote}</blockquote>
                    <figcaption><strong>{t.name}</strong>{t.role && <span>{t.role}</span>}</figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </Section>
        )}

        {/* ── PROCESS ── */}
        <Section id="process" className="process">
          <SectionHeader
            title="How We'll Work Together"
            intro="A simple, transparent process from your first message to launch day."
          />
          <Pass as="ol" className="process-list">
            {PROCESS.map((st, i) => (
              <li key={st.title} style={{ '--i': i }}>
                <span className="process-icon"><Icon name={st.icon} size={22} /></span>
                <h3>{st.title}</h3>
                <p>{st.text}</p>
              </li>
            ))}
          </Pass>
        </Section>

        {/* ── ABOUT ── */}
        <Section id="about" className="about">
          <div className="about-grid">
            <Pass className="portrait">
              <div className="portrait-3d">
                <div className="portrait-back" />
                <img src="/andrew-mata.jpg" alt="Andrew Mata" width="900" height="1125" loading="lazy" />
              </div>
            </Pass>
            <div className="about-text">
              <h2 className="section-title">Who I Am</h2>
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
              <dl className="about-stats">
                {STATS.map((st) => (
                  <div key={st.label}>
                    <dd><Counter target={st.target} suffix={st.suffix} /></dd>
                    <dt>{st.label}</dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Section>

        {/* ── SKILLS ── */}
        <Section id="skills" className="skills">
          <SectionHeader title="Tech Stack" />
          <div className="skills-groups">
            {SKILL_GROUPS.map((g) => (
              <Scrub key={g.title} className="skill-group">
                <h3>{g.title}</h3>
                <ul>{g.skills.map((sk) => <li key={sk}>{sk}</li>)}</ul>
              </Scrub>
            ))}
          </div>
        </Section>

        {/* ── FAQ ── */}
        <Section id="faq" className="faq">
          <SectionHeader title="Common Questions" />
          <div className="faq-list">
            {FAQ.map((f) => (
              <details key={f.q} className="faq-item">
                <summary>
                  {f.q}
                  <Icon name="chevron-down" size={18} />
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </Section>

        {/* ── CONTACT ── */}
        <Section id="contact" className="contact">
          <SectionHeader
            title="Let's Work Together"
            intro="Tell me what you need and I'll reply within 24 hours with next steps. No obligation."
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
              <CopyEmail />
              <div className="next-steps">
                <h3>What happens next</h3>
                <ol>
                  <li>I read your message and reply within 24 hours.</li>
                  <li>We have a short chat to clarify scope and goals.</li>
                  <li>You get a clear plan and estimate, with no obligation.</li>
                </ol>
              </div>
            </div>
            <ContactForm interest={interest} />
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