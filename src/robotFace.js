import { CanvasTexture, MathUtils, SRGBColorSpace } from 'three';

/* The robot's face: drawn on a small canvas from a handful of numbers, so every
   expression melts smoothly into the next one.

   l, r   size of the left / right eye        squint  cheeks push up (happy, arched eyes)
   lid    upper eyelid (0 open, 1 closed)     tilt    lid angle: + determined, - worried
   curve  mouth: 1 smile, -1 frown            wide    mouth width
   open   how far the mouth opens             round   0 grin, 1 an "o"
   heart  eyes become hearts                  blush, zzz  extras                            */
const BASE = { l: 1, r: 1, squint: 0, lid: 0, tilt: 0, curve: 0.55, wide: 1, open: 0, round: 0, heart: 0, blush: 0, zzz: 0 };

export const MOODS = {
  calm: {},
  happy: { squint: 0.85, curve: 0.9, wide: 1.25, blush: 0.7 },
  laugh: { squint: 1, curve: 0.75, wide: 1.45, open: 1, blush: 0.9 },
  excited: { l: 1.2, r: 1.2, curve: 0.6, wide: 1.35, open: 0.85, blush: 0.4 },
  love: { heart: 1, curve: 0.9, wide: 1.1, blush: 1 },
  curious: { l: 0.82, r: 1.25, curve: 0.25, wide: 0.6 },
  focused: { lid: 0.26, tilt: 0.1, curve: 0.7, wide: 1 },
  wink: { r: 1.05, l: 1.05, squint: 0, curve: 0.95, wide: 1.2, blush: 0.5, wink: 1 },
  surprised: { l: 1.3, r: 1.3, curve: 0, wide: 0.5, open: 0.7, round: 1 },
  sleepy: { lid: 0.72, tilt: -0.12, curve: 0.1, wide: 0.4, open: 0.25, round: 1, zzz: 1 },
};

const W = 640;
const H = 500;
export const FACE_SIZE = [W / 490, H / 490]; /* plane size in 3D units */
const INK = '#eef3ff';
const PINK = '#ff7fa8';

export function createFace() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return { ctx: canvas.getContext('2d'), texture, now: { ...BASE, wink: 0 }, drawn: '' };
}

function heartPath(c, x, y, s) {
  c.beginPath();
  c.moveTo(x, y + s * 0.95);
  c.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.85, y - s * 1.15, x, y - s * 0.4);
  c.bezierCurveTo(x + s * 0.85, y - s * 1.15, x + s * 1.5, y - s * 0.1, x, y + s * 0.95);
  c.fill();
}

function eye(c, x, y, f, size, side, blink) {
  const wink = side > 0 ? f.wink : 0;
  const squint = Math.max(f.squint, wink);
  const rx = 80 * size * (1 + squint * 0.12) * (1 - f.heart);
  const ry = 80 * size * blink * (1 - f.heart);
  if (rx > 1) {
    c.save();
    c.beginPath();
    c.rect(x - 130, y - 130, 260, 260);
    c.clip();
    c.fillStyle = INK;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    if (squint > 0.01) {
      c.beginPath();
      c.ellipse(x, y + ry * (2.1 - squint * 1.55), rx * 1.02, ry * 1.08, 0, 0, Math.PI * 2);
      c.fill();
    }
    if (f.lid > 0.01) {
      c.translate(x, y - ry + ry * 2 * f.lid);
      c.rotate(-side * f.tilt);
      c.fillRect(-160, -200, 320, 200);
    }
    c.restore();
  }
  if (f.heart > 0.02) {
    c.fillStyle = PINK;
    heartPath(c, x, y, 84 * f.heart * Math.max(blink, 0.6));
  }
}

/* ease towards a mood and redraw only when something visibly changed */
export function updateFace(face, mood, blink, dt, t) {
  const f = face.now;
  const goal = { ...BASE, wink: 0, ...MOODS[mood] };
  for (const k in f) f[k] = MathUtils.damp(f[k], goal[k], 11, dt);
  const beat = f.heart > 0.02 ? 1 + Math.sin(t * 7) * 0.07 * f.heart : 1;
  const laugh = f.open > 0.02 ? 1 + Math.sin(t * 13) * 0.09 : 1;
  const drift = f.zzz > 0.02 ? (t * 0.45) % 1 : 0;
  const key = [...Object.values(f), blink, beat, laugh, drift].map((n) => n.toFixed(2)).join();
  if (key === face.drawn) return;
  face.drawn = key;

  const c = face.ctx;
  c.clearRect(0, 0, W, H);
  const cx = W / 2;
  const eyeY = 205;

  if (f.blush > 0.02) {
    c.globalAlpha = f.blush * 0.6;
    c.fillStyle = PINK;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.ellipse(cx + side * 232, 322, 50, 28, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  eye(c, cx - 178, eyeY, f, f.l * beat, -1, blink);
  eye(c, cx + 178, eyeY, f, f.r * beat, 1, blink);

  /* mouth */
  const mw = 66 * f.wide;
  const my = 335;
  const depth = f.open * laugh * 125;
  const top = my + f.curve * 62 * (1 - f.open * 0.8) - f.round * depth * 0.8;
  c.strokeStyle = c.fillStyle = INK;
  c.lineWidth = 20;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(cx - mw, my);
  c.quadraticCurveTo(cx, top, cx + mw, my);
  if (depth > 3) {
    c.bezierCurveTo(cx + mw * 0.85, my + depth, cx - mw * 0.85, my + depth, cx - mw, my);
    c.fill();
  }
  c.stroke();

  if (f.zzz > 0.02) {
    c.font = '700 84px system-ui, sans-serif';
    c.globalAlpha = f.zzz * Math.sin(drift * Math.PI);
    c.fillText('z', cx + 215 + drift * 24, 130 - drift * 50);
    c.globalAlpha = 1;
  }
  face.texture.needsUpdate = true;
}
