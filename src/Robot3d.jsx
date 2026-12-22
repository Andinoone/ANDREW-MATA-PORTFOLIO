import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, Lightformer, RoundedBox } from '@react-three/drei';
import { MathUtils } from 'three';

/* ══════════════════════════════════════════
   The robot lives in ONE fixed, page-wide layer.
   - At the top of the page it sits on the hero's "robot-anchor" spot.
   - Scroll down and it jumps out, shrinks, and docks in a bottom corner.
   - It hops to the other side as you move between sections, leans while you scroll,
     and always looks at your cursor.
══════════════════════════════════════════ */

const CANVAS = 560;     // canvas size in CSS px at scale 1 (scaled with CSS transforms)
const ROBOT_PX = 317;   // robot height in px inside that canvas at scale 1
const BLUE = '#3b5bff';

const ROBOT_W = 515;    // robot width in px (arms spread) at scale 1

const DOCK_AFTER = 160; // scrollY (px) where it jumps out of the hero
const BACK_BEFORE = 70; // scrollY (px) where it jumps back in

/* page content width: .section max-width (1100px) minus its 2rem side padding.
   Keep in step with App.css. The robot only docks beside the content when it fits in the margin. */
const CONTENT_W = 1036;
const MIN_SIDE_SCALE = 0.24; // smaller than this in the margin and it switches to the compact corner mode

/* which side it docks on, per section (wide screens only) */
const SIDE = { services: 'right', projects: 'left', testimonials: 'right', process: 'right', about: 'left', skills: 'right', faq: 'left', contact: 'right' };

/* little tips that pop up beside it as you scroll */
const TIPS = {
  hero: "Scroll on, I'll tag along!",
  services: 'Booking systems, web apps, UI/UX and IoT.',
  projects: 'Keep scrolling to flip through my work.',
  testimonials: 'Kind words from clients.',
  process: 'Simple steps, clear updates.',
  about: "That's Andrew: BSIT, Cum Laude.",
  skills: 'React, Node, Firebase, Arduino…',
  faq: 'Quick answers to common questions.',
  contact: "Let's build something together!",
};

/* last: -1e9 = "no pointer seen yet", so the robot wanders on its own until the mouse really moves */
const pointer = { x: 0, y: 0, last: -1e9 };

function Blue() {
  return <meshPhysicalMaterial color={BLUE} roughness={0.28} clearcoat={1} clearcoatRoughness={0.12} />;
}

/* ── the robot + all the scroll / mode logic ── */
function Companion({ ui, wrapRef, bubbleRef, setBubble, onReady }) {
  const root = useRef();
  const head = useRef();
  const eyes = useRef();
  const eyeL = useRef();
  const eyeR = useRef();
  const armL = useRef();
  const armR = useRef();
  const tip = useRef();
  const [hovered, setHovered] = useState(false);

  const st = useRef(null);
  if (st.current === null) {
    const y = typeof window !== 'undefined' ? window.scrollY : 0;
    st.current = {
      mode: y > DOCK_AFTER ? 'dock' : 'hero',
      side: 'right',
      section: 'hero',
      tipSection: null,
      tipUntil: 0,
      shown: false,
      text: '',
      init: false,
      ready: false,
      anchor: null,
      frame: 0,
      x: 0, y: 0, s: 0,
      jumpT: 99, jumpH: 0,
      lastY: y, vel: 0,
      blinkStart: -10, nextBlink: 1.5,
      spin: 0, hopY: 0, hopV: 0, wave: 0,
      clicks: 0, hov: false,
    };
  }

  useFrame((frame, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = frame.clock.elapsedTime;
    const now = performance.now();
    const W = window.innerWidth;
    const H = window.innerHeight;
    const sy = window.scrollY;
    const s = st.current;
    const u = ui.current;

    if (!s.ready) {
      s.ready = true;
      onReady?.();
    }

    /* scroll speed (smoothed) */
    s.vel = MathUtils.damp(s.vel, (sy - s.lastY) / Math.max(dt, 0.001), 6, dt);
    s.lastY = sy;
    const speed = MathUtils.clamp(Math.abs(s.vel) / 1400, 0, 1);

    /* which section is in the middle of the screen? (checked a few times per second) */
    if (s.frame++ % 8 === 0) {
      let cur = 'hero';
      for (const sec of document.querySelectorAll('section[id]')) {
        const r = sec.getBoundingClientRect();
        if (r.top <= H * 0.5 && r.bottom > H * 0.5) {
          cur = sec.id;
          break;
        }
      }
      s.section = cur;
    }

    const mobile = W < 768;
    /* free space beside the content, on each side */
    const gutter = (W - CONTENT_W) / 2 - 24;
    const sideScale = Math.min(0.35, gutter / ROBOT_W);
    /* roomy: it fits in the empty margin, so it never covers text.
       compact: it shrinks into the bottom-right corner and only talks when you tap or hover it. */
    const roomy = sideScale >= MIN_SIDE_SCALE;
    const wantSide = roomy ? SIDE[s.section] || 'right' : 'right';
    /* on phones the hero spot is lower down, so wait until you've scrolled past it before jumping out */
    if (!s.anchor || !s.anchor.isConnected) s.anchor = document.querySelector('[data-robot-anchor]');
    let dockAfter = DOCK_AFTER;
    if (s.anchor) {
      const r = s.anchor.getBoundingClientRect();
      dockAfter = Math.max(DOCK_AFTER, r.top + sy + r.height * 0.5 - H * 0.4);
    }
    const backBefore = dockAfter - (DOCK_AFTER - BACK_BEFORE);
    const wantMode = s.mode === 'hero' ? (sy > dockAfter ? 'dock' : 'hero') : sy < backBefore ? 'hero' : 'dock';

    if (wantMode !== s.mode) {
      /* jump out of / back into the hero */
      s.mode = wantMode;
      s.side = wantSide;
      s.jumpT = 0;
      s.jumpH = Math.min(H * 0.22, 200);
      s.spin += wantMode === 'dock' ? Math.PI * 2 : -Math.PI * 2;
      s.tipSection = null;
    } else if (s.mode === 'dock' && wantSide !== s.side) {
      /* hop to the other side for the next section */
      s.side = wantSide;
      s.jumpT = 0;
      s.jumpH = 90;
    } else if (s.mode === 'hero') {
      s.side = wantSide;
    }

    /* where should it be, and how big? */
    let tx, ty, ts;
    if (s.mode === 'hero' && s.anchor) {
      const r = s.anchor.getBoundingClientRect();
      /* keep the arms on screen on narrow phones: the robot is about 3.9 units wide (~515px at scale 1) */
      ts = Math.min((r.height / 480) * 1.04, (W - 32) / 515);
      tx = r.left + r.width / 2;
      ty = r.top + r.height * 0.46;
    } else {
      const S = roomy ? sideScale : mobile ? 0.15 : 0.19;
      const rp = ROBOT_PX * S;
      const hw = (ROBOT_W / 2) * S; /* half the robot's width, with room for spread arms */
      const right = s.side === 'right';
      ts = u.dismissed ? 0 : S;
      tx = right ? W - 12 - hw : 12 + hw;
      ty = right ? H - 88 - rp * 0.5 : H - 24 - rp * 0.5; /* right side sits above the back-to-top button */
    }

    if (!s.init) {
      s.x = tx;
      s.y = ty;
      s.s = ts;
      s.init = true;
    }
    s.jumpT += dt;
    const lam = s.jumpT < 1 ? 3.4 : s.mode === 'hero' ? 18 : 6;
    s.x = MathUtils.damp(s.x, tx, lam, dt);
    s.y = MathUtils.damp(s.y, ty, lam, dt);
    s.s = MathUtils.damp(s.s, ts, lam, dt);
    const p = Math.min(s.jumpT, 1);
    const arc = Math.sin(p * Math.PI) * s.jumpH; /* the "jump" */

    /* move the whole canvas with a CSS transform (cheap, no re-layout) */
    const el = wrapRef.current;
    if (el) {
      const sc = Math.max(s.s, 0.001);
      el.style.transform = `translate3d(${(s.x - (CANVAS * sc) / 2).toFixed(1)}px, ${(s.y - arc - (CANVAS * sc) / 2).toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
      const vis = s.s > 0.03 ? 'visible' : 'hidden';
      if (el.style.visibility !== vis) el.style.visibility = vis;
    }

    /* speech bubble */
    const docked = s.mode === 'dock' && !u.dismissed;
    if (docked && s.section !== s.tipSection) {
      s.tipSection = s.section;
      s.tipUntil = now + 4500;
    }
    /* tips pop up by themselves only when the robot has the margin to itself;
       in compact mode they would cover the page, so they wait for a hover or tap */
    const asked = u.hover || u.bubbleHover || now < u.keepUntil;
    const show = docked && s.jumpT > 0.6 && (asked || (roomy && now < s.tipUntil));
    const text = TIPS[s.section] || TIPS.hero;
    if (show !== s.shown || text !== s.text) {
      s.shown = show;
      s.text = text;
      setBubble({ show, text });
    }
    const b = bubbleRef.current;
    if (b && s.shown) {
      /* the bubble always sits right above the robot, inside the same margin */
      const rp = ROBOT_PX * s.s;
      const above = s.y - arc - rp * 0.55 - b.offsetHeight - 6;
      b.style.top = `${Math.max(76, above)}px`;
      b.style.maxWidth = roomy ? `${Math.max(150, Math.floor(gutter))}px` : '';
      if (s.side === 'right') {
        b.style.left = 'auto';
        b.style.right = '12px';
      } else {
        b.style.right = 'auto';
        b.style.left = '12px';
      }
    }

    /* hover + click */
    if (u.hover !== s.hov) {
      s.hov = u.hover;
      setHovered(u.hover);
    }
    if (u.clicks !== s.clicks) {
      s.clicks = u.clicks;
      s.spin += Math.PI * 2;
      s.hopV = 4.2;
      s.wave = 1.6;
    }

    /* head follows the cursor (or wanders by itself when nobody is moving a mouse) */
    const idle = now - pointer.last > 3500;
    const dx = MathUtils.clamp((pointer.x - s.x) / (W * 0.4), -1, 1);
    const dy = MathUtils.clamp((pointer.y - (s.y - arc)) / (H * 0.4), -1, 1);
    const tgx = idle ? Math.sin(t * 0.7) * 0.35 : dx * 0.8;
    const tgy = idle ? Math.sin(t * 0.5 + 1) * 0.12 : -dy * 0.5;
    head.current.rotation.y = MathUtils.damp(head.current.rotation.y, tgx, 5, dt);
    head.current.rotation.x = MathUtils.damp(head.current.rotation.x, -tgy, 5, dt);
    head.current.rotation.z = MathUtils.damp(head.current.rotation.z, -tgx * 0.08, 4, dt);
    eyes.current.position.x = MathUtils.damp(eyes.current.position.x, tgx * 0.14, 8, dt);
    eyes.current.position.y = MathUtils.damp(eyes.current.position.y, tgy * 0.18, 8, dt);

    /* blinking */
    if (t > s.nextBlink) {
      s.blinkStart = t;
      s.nextBlink = t + 2 + Math.random() * 3;
    }
    const bp = (t - s.blinkStart) / 0.18;
    const blink = bp >= 0 && bp <= 1 ? 1 - Math.sin(bp * Math.PI) * 0.92 : 1;
    const pop = s.hov ? 1.18 : 1;
    eyeL.current.scale.set(pop, pop * blink, 1);
    eyeR.current.scale.set(pop, pop * blink, 1);

    /* body: spin, hop, lean into the scroll direction */
    root.current.rotation.y = MathUtils.damp(root.current.rotation.y, s.spin, 4, dt);
    root.current.rotation.z = MathUtils.damp(root.current.rotation.z, MathUtils.clamp(-s.vel * 0.00022, -0.3, 0.3), 6, dt);
    s.hopV -= 18 * dt;
    s.hopY += s.hopV * dt;
    if (s.hopY < 0) {
      s.hopY = 0;
      s.hopV = 0;
    }
    root.current.position.y = s.hopY;

    /* arms: wave on hover/click, spread out like wings while scrolling or jumping */
    s.wave = Math.max(0, s.wave - dt);
    const waving = s.wave > 0 || s.hov;
    const fly = Math.max(speed, Math.sin(p * Math.PI) * (s.jumpT < 1 ? 1 : 0));
    const rTarget = waving ? 2.35 + Math.sin(t * 11) * 0.22 : 0.72 + Math.sin(t * 1.6) * 0.05 + fly * 1.1 + Math.sin(t * 14) * 0.1 * fly;
    const lTarget = -(0.72 + Math.sin(t * 1.6 + 1) * 0.05 + fly * 1.1 + Math.sin(t * 14 + 1) * 0.1 * fly);
    armR.current.rotation.z = MathUtils.damp(armR.current.rotation.z, rTarget, 8, dt);
    armL.current.rotation.z = MathUtils.damp(armL.current.rotation.z, lTarget, 6, dt);

    tip.current.scale.setScalar(1 + Math.sin(t * 4) * 0.12);
  });

  const eyeColor = hovered ? '#a6f0ff' : '#eef3ff';

  return (
    <Float speed={2} rotationIntensity={0.12} floatIntensity={0.9} floatingRange={[-0.1, 0.1]}>
      <group ref={root}>
        <group ref={head}>
          {/* head */}
          <RoundedBox args={[1.9, 1.65, 1.5]} radius={0.42} smoothness={6}>
            <Blue />
          </RoundedBox>

          {/* screen */}
          <RoundedBox args={[1.52, 1.2, 0.5]} radius={0.22} smoothness={5} position={[0, 0, 0.52]}>
            <meshPhysicalMaterial color="#04050d" roughness={0.12} metalness={0.2} clearcoat={0.6} envMapIntensity={0.3} />
          </RoundedBox>

          {/* eyes + smile */}
          <group ref={eyes} position={[0, 0, 0.785]}>
            <mesh ref={eyeL} position={[-0.38, 0.04, 0]}>
              <circleGeometry args={[0.15, 40]} />
              <meshBasicMaterial color={eyeColor} toneMapped={false} />
            </mesh>
            <mesh ref={eyeR} position={[0.38, 0.04, 0]}>
              <circleGeometry args={[0.15, 40]} />
              <meshBasicMaterial color={eyeColor} toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.22, 0]} rotation={[0, 0, Math.PI]} visible={hovered}>
              <torusGeometry args={[0.14, 0.025, 8, 24, Math.PI]} />
              <meshBasicMaterial color={eyeColor} toneMapped={false} />
            </mesh>
          </group>

          {/* ear pods */}
          <mesh position={[-0.97, 0, 0]} scale={[0.5, 1, 1]}>
            <sphereGeometry args={[0.36, 32, 32]} />
            <Blue />
          </mesh>
          <mesh position={[0.97, 0, 0]} scale={[0.5, 1, 1]}>
            <sphereGeometry args={[0.36, 32, 32]} />
            <Blue />
          </mesh>

          {/* antenna */}
          <mesh position={[0, 0.99, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.34, 12]} />
            <meshStandardMaterial color="#c7d2fe" roughness={0.4} />
          </mesh>
          <mesh ref={tip} position={[0, 1.2, 0]}>
            <sphereGeometry args={[0.1, 24, 24]} />
            <meshStandardMaterial color="#9bd1ff" emissive="#5ab0ff" emissiveIntensity={2} toneMapped={false} />
          </mesh>

          {/* arms */}
          <group ref={armL} position={[-1.02, -0.1, 0]}>
            <mesh position={[0, -0.5, 0]} scale={[0.9, 1, 0.75]}>
              <capsuleGeometry args={[0.2, 0.62, 10, 20]} />
              <Blue />
            </mesh>
          </group>
          <group ref={armR} position={[1.02, -0.1, 0]}>
            <mesh position={[0, -0.5, 0]} scale={[0.9, 1, 0.75]}>
              <capsuleGeometry args={[0.2, 0.62, 10, 20]} />
              <Blue />
            </mesh>
          </group>
        </group>
      </group>
    </Float>
  );
}

/* ── the page-wide layer: canvas + invisible click target + speech bubble ── */
export default function RobotCompanion({ onReady }) {
  const wrapRef = useRef(null);
  const bubbleRef = useRef(null);
  const ui = useRef({ hover: false, bubbleHover: false, keepUntil: 0, clicks: 0, dismissed: false });
  const [bubble, setBubble] = useState({ show: false, text: '' });

  /* remember where the cursor is, anywhere on the page */
  useEffect(() => {
    const move = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.last = performance.now();
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  const hover = (key, on) => {
    ui.current[key] = on;
    if (!on) ui.current.keepUntil = performance.now() + 900; /* keep the bubble a moment so you can reach "Hide" */
  };

  return (
    <div className="companion">
      <div ref={wrapRef} className="companion-body" style={{ width: CANVAS, height: CANVAS }}>
        <Canvas
          aria-hidden="true"
          style={{ pointerEvents: 'none' }}
          /* the wrapper is scaled with CSS, so measure layout size instead of the transformed box */
          resize={{ offsetSize: true, scroll: false }}
          dpr={[1, 2]}
          camera={{ position: [0, 0.1, 7.4], fov: 32, near: 1, far: 24 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        >
          <ambientLight intensity={0.5} />
          <directionalLight position={[3, 4, 5]} intensity={2.2} />
          <directionalLight position={[-4, 1, -3]} intensity={1.2} color="#7c9bff" />

          {/* lighting built from light panels, so nothing is downloaded from a CDN */}
          <Environment resolution={128}>
            <Lightformer form="rect" intensity={3} position={[3, 3, 4]} scale={[6, 4, 1]} color="#ffffff" />
            <Lightformer form="rect" intensity={1.5} position={[-4, 1, 2]} scale={[4, 6, 1]} color="#8aa4ff" />
            <Lightformer form="ring" intensity={2} position={[0, 4, -3]} scale={4} color="#b9a7ff" />
          </Environment>

          <Companion ui={ui} wrapRef={wrapRef} bubbleRef={bubbleRef} setBubble={setBubble} onReady={onReady} />
        </Canvas>

        <button
          type="button"
          className="companion-hit"
          aria-label="Say hi to the robot"
          onPointerEnter={() => hover('hover', true)}
          onPointerLeave={() => hover('hover', false)}
          onFocus={() => hover('hover', true)}
          onBlur={() => hover('hover', false)}
          onClick={() => {
            ui.current.clicks += 1;
            /* a tap (no hover on phones) shows the tip for a few seconds */
            ui.current.keepUntil = performance.now() + 3500;
          }}
        />
      </div>

      <div
        ref={bubbleRef}
        className={`companion-bubble ${bubble.show ? 'show' : ''}`}
        role="status"
        onPointerEnter={() => hover('bubbleHover', true)}
        onPointerLeave={() => hover('bubbleHover', false)}
      >
        <span>{bubble.text}</span>
        <button
          type="button"
          className="companion-hide"
          onClick={() => {
            ui.current.dismissed = true;
            setBubble((b) => ({ ...b, show: false }));
          }}
        >
          Hide
        </button>
      </div>
    </div>
  );
}