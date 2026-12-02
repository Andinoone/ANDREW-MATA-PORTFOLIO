import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  RoundedBox,
  useCursor,
} from '@react-three/drei';
import { MathUtils } from 'three';

/* Where the cursor is, relative to the robot (-1 … 1). Shared by every frame. */
const look = { x: 0, y: 0, last: 0 };

const BLUE = '#3b5bff';

function Blue() {
  return (
    <meshPhysicalMaterial
      color={BLUE}
      roughness={0.28}
      clearcoat={1}
      clearcoatRoughness={0.12}
    />
  );
}

function Robot() {
  const root = useRef();
  const head = useRef();
  const eyes = useRef();
  const eyeL = useRef();
  const eyeR = useRef();
  const armL = useRef();
  const armR = useRef();
  const tip = useRef();
  const state = useRef({ blinkStart: -10, nextBlink: 1.5, spin: 0, hopY: 0, hopV: 0, wave: 0 });
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  useFrame((frame, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = frame.clock.elapsedTime;
    const st = state.current;

    /* Head follows the cursor; drifts around by itself if nobody is moving a mouse */
    const idle = performance.now() - look.last > 3500;
    const tx = idle ? Math.sin(t * 0.7) * 0.35 : look.x * 0.75;
    const ty = idle ? Math.sin(t * 0.5 + 1) * 0.12 : look.y * 0.5;
    head.current.rotation.y = MathUtils.damp(head.current.rotation.y, tx, 5, dt);
    head.current.rotation.x = MathUtils.damp(head.current.rotation.x, -ty, 5, dt);
    head.current.rotation.z = MathUtils.damp(head.current.rotation.z, -tx * 0.08, 4, dt);

    /* Eyes slide around inside the screen a little further than the head turns */
    eyes.current.position.x = MathUtils.damp(eyes.current.position.x, tx * 0.14, 8, dt);
    eyes.current.position.y = MathUtils.damp(eyes.current.position.y, ty * 0.18, 8, dt);

    /* Blinking */
    if (t > st.nextBlink) {
      st.blinkStart = t;
      st.nextBlink = t + 2 + Math.random() * 3;
    }
    const bp = (t - st.blinkStart) / 0.18;
    const blink = bp >= 0 && bp <= 1 ? 1 - Math.sin(bp * Math.PI) * 0.92 : 1;
    const pop = hovered ? 1.18 : 1;
    eyeL.current.scale.set(pop, pop * blink, 1);
    eyeR.current.scale.set(pop, pop * blink, 1);

    /* Click: spin + hop + wave */
    root.current.rotation.y = MathUtils.damp(root.current.rotation.y, st.spin, 4, dt);
    st.hopV -= 18 * dt;
    st.hopY += st.hopV * dt;
    if (st.hopY < 0) {
      st.hopY = 0;
      st.hopV = 0;
    }
    root.current.position.y = st.hopY;

    /* Arms */
    st.wave = Math.max(0, st.wave - dt);
    const waving = st.wave > 0 || hovered;
    const rTarget = waving ? 2.35 + Math.sin(t * 11) * 0.22 : 0.72 + Math.sin(t * 1.6) * 0.05;
    const lTarget = -(0.72 + Math.sin(t * 1.6 + 1) * 0.05);
    armR.current.rotation.z = MathUtils.damp(armR.current.rotation.z, rTarget, 8, dt);
    armL.current.rotation.z = MathUtils.damp(armL.current.rotation.z, lTarget, 6, dt);

    /* Antenna glow */
    tip.current.scale.setScalar(1 + Math.sin(t * 4) * 0.12);
  });

  const eyeColor = hovered ? '#a6f0ff' : '#eef3ff';

  return (
    <Float speed={2} rotationIntensity={0.12} floatIntensity={0.9} floatingRange={[-0.1, 0.1]}>
      <group
        ref={root}
        onClick={(e) => {
          e.stopPropagation();
          const st = state.current;
          st.spin += Math.PI * 2;
          st.hopV = 4.2;
          st.wave = 1.6;
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <group ref={head}>
          {/* head */}
          <RoundedBox args={[1.9, 1.65, 1.5]} radius={0.42} smoothness={6}>
            <Blue />
          </RoundedBox>

          {/* screen (mostly buried in the head so the corners can stay round) */}
          <RoundedBox args={[1.52, 1.2, 0.5]} radius={0.22} smoothness={5} position={[0, 0, 0.52]}>
            <meshPhysicalMaterial color="#04050d" roughness={0.1} metalness={0.3} clearcoat={1} />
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

export default function Robot3D() {
  const wrapRef = useRef(null);
  const [active, setActive] = useState(true);

  /* Track the cursor anywhere on the page, relative to the robot's own position */
  useEffect(() => {
    const move = (e) => {
      const el = wrapRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      look.x = MathUtils.clamp((e.clientX - cx) / (window.innerWidth * 0.5), -1, 1);
      look.y = -MathUtils.clamp((e.clientY - cy) / (window.innerHeight * 0.5), -1, 1);
      look.last = performance.now();
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  /* Stop rendering when scrolled out of view (saves battery / GPU) */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { threshold: 0 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={wrapRef}
      className="robot-canvas"
      role="img"
      aria-label="Interactive 3D robot mascot that follows your cursor. Click it to say hi."
    >
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.15, 6.4], fov: 32, near: 1, far: 20 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 4, 5]} intensity={2.2} />
        <directionalLight position={[-4, 1, -3]} intensity={1.2} color="#7c9bff" />

        {/* Built from light panels, so nothing is downloaded from a CDN */}
        <Environment resolution={128}>
          <Lightformer form="rect" intensity={3} position={[3, 3, 4]} scale={[6, 4, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={1.5} position={[-4, 1, 2]} scale={[4, 6, 1]} color="#8aa4ff" />
          <Lightformer form="ring" intensity={2} position={[0, 4, -3]} scale={4} color="#b9a7ff" />
        </Environment>

        <Robot />
        <ContactShadows position={[0, -1.75, 0]} opacity={0.4} scale={7} blur={2.6} far={3.5} color="#050816" />
      </Canvas>
    </div>
  );
}