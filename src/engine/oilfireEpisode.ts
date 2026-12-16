import { ShotSpec, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';
import {
  clamp01,
  drawVignette,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  FONT_DISPLAY,
  FONT_HAND,
  FONT_MONO,
  FONT_STAMP,
  lerp,
  remap,
} from './drawingHelpers';
import type { RenderState } from './animationEngine';

const W = VIDEO_WIDTH; // 1080
const H = VIDEO_HEIGHT; // 1920

// ---------------------------------------------------------------------------
// Palette — Volumetric Twilight Kitchen & Neon Science Cutaway (Gaz_Kokan_Evde Style)
// ---------------------------------------------------------------------------
const C = {
  ink: '#0E121B',
  wallDark: '#232852',
  wallMid: '#373F7A',
  wallLight: '#545EA3',
  tileFill: '#475391',
  tileLine: '#2B3263',
  counter: '#272D45',
  counterTop: '#566082',
  cabinet: '#343C6E',
  steelLight: '#D8E2F0',
  steelMid: '#8F9BB5',
  steelDark: '#48526B',
  hoodieRed: '#E03A2E',
  hoodieHi: '#F96B5E',
  hoodieSh: '#9E1F17',
  beanieRed: '#D42E38',
  beanieDark: '#8F1922',
  white: '#F8FAFC',
  headShade: '#D7DCEB',
  fireCore: '#FFF8B8',
  fireMid: '#FFA928',
  fireOuter: '#F0451E',
  magentaGlow: '#C63BFF',
  cyanWater: '#38D6FF',
  cyanDeep: '#0B88C8',
  oilGold: '#F4B936',
  oilAmber: '#C97B12',
  emerald: '#2AD487',
  warnRed: '#FF3B30',
} as const;

// ---------------------------------------------------------------------------
// Utility: Damped Camera Shake & Directional Whip-Pan Motion Blur
// ---------------------------------------------------------------------------
function shakeOffset(age: number, amp = 18, dur = 0.38): { dx: number; dy: number } {
  if (age < 0 || age > dur) return { dx: 0, dy: 0 };
  const d = Math.pow(1 - age / dur, 2);
  return {
    dx: Math.sin(age * 74) * amp * d,
    dy: Math.cos(age * 58) * amp * 0.72 * d,
  };
}

export function drawDirectionalWhipBlur(
  ctx: CanvasRenderingContext2D,
  intensity: number,
  axis: 'x' | 'y' = 'x',
  tint = 'rgba(130, 88, 255, 0.42)'
) {
  if (intensity <= 0.015) return;
  ctx.save();
  ctx.globalAlpha = clamp01(intensity) * 0.72;
  const g =
    axis === 'x'
      ? ctx.createLinearGradient(0, 0, W, 0)
      : ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(20, 24, 52, 0.55)');
  g.addColorStop(0.5, tint);
  g.addColorStop(1, 'rgba(20, 24, 52, 0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  if (axis === 'x') {
    for (let y = 140; y < H - 140; y += 130) {
      ctx.beginPath();
      ctx.moveTo(-40, y);
      ctx.lineTo(W + 40, y);
      ctx.stroke();
    }
  } else {
    for (let x = 90; x < W - 90; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, -40);
      ctx.lineTo(x, H + 40);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Utility: Hand-Drawn Curved Callout Arrow, Red Sketch Circle & Viral Subtitles
// ---------------------------------------------------------------------------
function drawHandArrow(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  p: number,
  color = '#FFFFFF'
) {
  const t = easeOutCubic(p);
  if (t <= 0.02) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Sample quadratic curve up to t
  const steps = 16;
  const maxStep = Math.max(2, Math.floor(steps * t));
  const ptAt = (u: number) => {
    const mu = 1 - u;
    return {
      x: mu * mu * x0 + 2 * mu * u * cx + u * u * x1,
      y: mu * mu * y0 + 2 * mu * u * cy + u * u * y1,
    };
  };

  // Dark outline + bright core
  [
    { w: 13, col: C.ink },
    { w: 6.5, col: color },
  ].forEach((pass) => {
    ctx.strokeStyle = pass.col;
    ctx.lineWidth = pass.w;
    ctx.beginPath();
    const p0 = ptAt(0);
    ctx.moveTo(p0.x, p0.y);
    for (let i = 1; i <= maxStep; i++) {
      const pt = ptAt((i / steps) * t);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
  });

  // Arrowhead at tip
  if (t > 0.45) {
    const tip = ptAt(t);
    const prev = ptAt(Math.max(0, t - 0.08));
    const ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
    const headLen = 24;
    [
      { w: 13, col: C.ink },
      { w: 6.5, col: color },
    ].forEach((pass) => {
      ctx.strokeStyle = pass.col;
      ctx.lineWidth = pass.w;
      ctx.beginPath();
      ctx.moveTo(tip.x - Math.cos(ang - 0.58) * headLen, tip.y - Math.sin(ang - 0.58) * headLen);
      ctx.lineTo(tip.x, tip.y);
      ctx.lineTo(tip.x - Math.cos(ang + 0.58) * headLen, tip.y - Math.sin(ang + 0.58) * headLen);
      ctx.stroke();
    });
  }
  ctx.restore();
}

function drawRedSketchCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  p: number
) {
  const t = easeOutCubic(p);
  if (t <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  const maxAng = Math.PI * 2.25 * t;
  [
    { w: 14, col: 'rgba(14,18,27,0.75)' },
    { w: 8, col: C.warnRed },
  ].forEach((pass) => {
    ctx.strokeStyle = pass.col;
    ctx.lineWidth = pass.w;
    ctx.beginPath();
    const segs = 36;
    for (let i = 0; i <= segs; i++) {
      const a = -Math.PI * 0.65 + (i / segs) * maxAng;
      const wob = 1 + Math.sin(a * 3) * 0.04;
      const px = Math.cos(a) * rx * wob;
      const py = Math.sin(a) * ry * wob;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  });
  ctx.restore();
}

export function drawComicTag(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  age: number,
  opts?: { size?: number; color?: string; angle?: number; bg?: string; maxW?: number }
) {
  if (age < 0) return;
  const pop = easeOutBack(remap(age, 0, 0.24), 1.75);
  const size = opts?.size ?? 48;
  const color = opts?.color ?? '#FFFFFF';
  const angle = opts?.angle ?? 0;
  const maxW = opts?.maxW ?? 820;
  const isDarkText =
    color.toLowerCase() === '#111420' ||
    color.toLowerCase() === C.ink.toLowerCase() ||
    color.toLowerCase() === '#000000' ||
    color.toLowerCase() === '#14191f';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.font = `900 ${size}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const m = ctx.measureText(text);
  const padX = Math.max(28, size * 0.52);
  const padY = Math.max(16, size * 0.3);
  const rawW = opts?.bg ? m.width + padX * 2 : m.width + 24;
  const fitScale = rawW > maxW ? maxW / rawW : 1;
  ctx.scale(pop * fitScale, pop * fitScale);

  if (opts?.bg) {
    const bw = m.width + padX * 2;
    const bh = size + padY * 2;
    ctx.fillStyle = 'rgba(10, 14, 26, 0.45)';
    ctx.beginPath();
    ctx.roundRect(-bw / 2 + 6, -bh / 2 + 7, bw, bh, 18);
    ctx.fill();
    ctx.fillStyle = opts.bg;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 18);
    ctx.fill();
    ctx.stroke();
  }

  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  if (isDarkText) {
    // Crisp dark typography on bright pill — NO thick black stroke that bloats/blurs letters!
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillText(text, 0, 3);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 1);
  } else {
    // High-contrast light typography with balanced dark comic outline
    ctx.lineWidth = Math.max(6.5, size * 0.14);
    ctx.strokeStyle = C.ink;
    ctx.strokeText(text, 0, 1);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 1);
  }
  ctx.restore();
}

export interface CaptionBeat {
  start: number;
  end: number;
  words: Array<{ text: string; accent?: string }>;
}

export function drawViralSubtitle(
  ctx: CanvasRenderingContext2D,
  localT: number,
  beats: CaptionBeat[],
  yPos = 1465
) {
  const active = beats.find((b) => localT >= b.start && localT < b.end);
  if (!active) return;

  const age = localT - active.start;
  const pop = easeOutBack(remap(age, 0, 0.14), 1.55);

  ctx.save();
  ctx.translate(W / 2, yPos);
  ctx.scale(lerp(0.88, 1.0, pop), lerp(0.88, 1.0, pop));
  ctx.font = `900 58px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';

  // Measure full line width to center cleanly (max safe width ~840px)
  const spaceW = ctx.measureText(' ').width;
  const widths = active.words.map((w) => ctx.measureText(w.text).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, active.words.length - 1);
  const fitScale = totalW > 840 ? 840 / totalW : 1;
  ctx.scale(fitScale, fitScale);

  // Crisp translucent dark backdrop pill for 100% phone-screen text clarity over bright backgrounds!
  const pillPadX = 36;
  const pillH = 88;
  ctx.fillStyle = 'rgba(10, 14, 24, 0.72)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-totalW / 2 - pillPadX, -pillH / 2, totalW + pillPadX * 2, pillH, 24);
  ctx.fill();
  ctx.stroke();

  let cursorX = -totalW / 2;
  active.words.forEach((word, i) => {
    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.fillText(word.text, cursorX + 4, 6);

    // Thick black outline
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 14;
    ctx.strokeText(word.text, cursorX, 0);

    // Fill (vivid red/amber/cyan on key emphasis words, crisp white on others!)
    ctx.fillStyle = word.accent ?? '#FFFFFF';
    ctx.fillText(word.text, cursorX, 0);

    cursorX += widths[i] + spaceW;
  });
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Studio 2.5D Expressive Characters (Exact Reference Quality!)
// ---------------------------------------------------------------------------
export interface StudioCharOpts {
  role: 'narrator' | 'mert';
  x: number;
  y: number;
  scale?: number;
  facing?: 1 | -1;
  t: number;
  emotion: 'calm' | 'determined' | 'shock' | 'worried' | 'asking' | 'wink' | 'sheepish';
  talking?: boolean;
  fireRim?: number; // 0..1 warm orange rim lighting from burning pan!
  leftArmAngle?: number; // radians from shoulder
  rightArmAngle?: number;
  holdingGlass?: 'right' | 'left' | 'none';
  holdingLid?: boolean;
  hideFrontArm?: boolean;
}

function drawWaterGlass(ctx: CanvasRenderingContext2D, x: number, y: number, tilt = 0, full = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Glass body
  ctx.fillStyle = 'rgba(220, 245, 255, 0.34)';
  ctx.beginPath();
  ctx.moveTo(-24, -36);
  ctx.lineTo(24, -36);
  ctx.lineTo(18, 34);
  ctx.lineTo(-18, 34);
  ctx.closePath();
  ctx.fill();

  // Shimmering cyan water inside
  if (full > 0.05) {
    const waterTop = lerp(28, -20, clamp01(full));
    ctx.fillStyle = 'rgba(56, 214, 255, 0.82)';
    ctx.beginPath();
    ctx.moveTo(-21, waterTop);
    ctx.lineTo(21, waterTop);
    ctx.lineTo(17, 31);
    ctx.lineTo(-17, 31);
    ctx.closePath();
    ctx.fill();

    // Water surface highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, waterTop, 19, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp ink outline + specular glass streak
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-24, -36);
  ctx.lineTo(24, -36);
  ctx.lineTo(18, 34);
  ctx.lineTo(-18, 34);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, -26);
  ctx.lineTo(-11, 20);
  ctx.stroke();

  ctx.restore();
}

export function drawStudioChar(ctx: CanvasRenderingContext2D, opts: StudioCharOpts) {
  const {
    role,
    x,
    y,
    scale = 1,
    facing = 1,
    t,
    emotion,
    talking = false,
    fireRim = 0,
    leftArmAngle = 1.9,
    rightArmAngle = 1.25,
    holdingGlass = 'none',
    holdingLid = false,
    hideFrontArm = false,
  } = opts;

  const breath = Math.sin(t * 2.8 + (role === 'mert' ? 1.4 : 0)) * 3.5;
  const blink = (t + (role === 'mert' ? 1.7 : 0.4)) % 3.9 > 3.74;

  ctx.save();
  ctx.translate(x, y + breath);
  ctx.scale(scale, scale);

  // Ground contact shadow
  ctx.fillStyle = 'rgba(8, 10, 22, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 295, 76, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- LEGS (clean bold ink stick legs with subtle bend) ---
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-24, 158);
  ctx.lineTo(-28, 288);
  ctx.moveTo(24, 158);
  ctx.lineTo(28, 288);
  ctx.stroke();

  // --- BACK ARM ---
  const drawArm = (sx: number, sy: number, ang: number, hasGlass: boolean) => {
    const len1 = 76;
    const len2 = 68;
    const ex = sx + Math.cos(ang) * len1;
    const ey = sy + Math.sin(ang) * len1;
    const ang2 = ang + (sx < 0 ? -0.25 : 0.25);
    const hx = ex + Math.cos(ang2) * len2;
    const hy = ey + Math.sin(ang2) * len2;

    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(ex, ey, hx, hy);
    ctx.stroke();

    // Rounded hand nub
    ctx.fillStyle = C.white;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(hx, hy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (hasGlass) {
      drawWaterGlass(ctx, hx + 6, hy - 14, -0.14, 0.88);
    }
    return { hx, hy };
  };

  const backSide = facing === 1 ? 'left' : 'right';
  if (backSide === 'left') {
    drawArm(-54, 18, leftArmAngle, holdingGlass === 'left');
  } else {
    drawArm(54, 18, rightArmAngle, holdingGlass === 'right');
  }

  // --- CAPSULE TORSO (2.5D Cell-Shaded Hoodie / Sweater!) ---
  const torsoW = 122;
  const torsoH = 198;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-torsoW / 2, -26, torsoW, torsoH, 60);
  if (role === 'mert') {
    const g = ctx.createLinearGradient(-60, 0, 65, 140);
    g.addColorStop(0, C.hoodieHi);
    g.addColorStop(0.35, C.hoodieRed);
    g.addColorStop(1, C.hoodieSh);
    ctx.fillStyle = g;
  } else {
    // oriwoodkid signature dark charcoal athletic top (2.5D cell-shaded!)
    const g = ctx.createLinearGradient(-60, 0, 65, 140);
    g.addColorStop(0, '#3C4354');
    g.addColorStop(0.38, '#232836');
    g.addColorStop(1, '#12151F');
    ctx.fillStyle = g;
  }
  ctx.fill();

  // Clip inside torso for hoodie/athletic top details + fire rim glow
  ctx.save();
  ctx.clip();

  if (role === 'mert') {
    // Hoodie kangaroo pocket
    ctx.strokeStyle = C.hoodieSh;
    ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(130, 20, 15, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-38, 102);
    ctx.lineTo(38, 102);
    ctx.lineTo(46, 156);
    ctx.lineTo(-46, 156);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hoodie neck collar + white drawstrings
    ctx.strokeStyle = C.white;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.quadraticCurveTo(-18, 34, -12, 62);
    ctx.moveTo(14, -4);
    ctx.quadraticCurveTo(18, 34, 12, 62);
    ctx.stroke();
  } else {
    // Crisp studio rim highlight on back shoulder so dark top pops against twilight kitchen
    ctx.fillStyle = 'rgba(165, 195, 255, 0.16)';
    ctx.fillRect(facing === 1 ? -64 : 32, -26, 32, 210);
    // Subtle dark athletic side-seam
    ctx.fillStyle = 'rgba(6, 8, 14, 0.34)';
    ctx.fillRect(facing === 1 ? 26 : -64, -26, 40, 210);
    // Clean minimal white chest emblem (oriwoodkid studio crest)
    const ex = facing * 14;
    const ey = 46;
    ctx.strokeStyle = '#F4F7FF';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 9, ey - 7);
    ctx.quadraticCurveTo(ex, ey + 2, ex + 9, ey - 7);
    ctx.moveTo(ex - 9, ey + 7);
    ctx.quadraticCurveTo(ex, ey - 2, ex + 9, ey + 7);
    ctx.stroke();
  }

  // Warm orange fire rim light on the torso edge!
  if (fireRim > 0.02) {
    ctx.fillStyle = `rgba(255, 155, 45, ${fireRim * 0.45})`;
    ctx.fillRect(facing === 1 ? 26 : -66, -30, 46, 210);
  }
  ctx.restore();

  // Bold comic ink torso stroke
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.roundRect(-torsoW / 2, -26, torsoW, torsoH, 60);
  ctx.stroke();
  ctx.restore();

  // --- WHITE ROLLED NECK GAITER (oriwoodkid signature!) ---
  if (role === 'narrator') {
    ctx.save();
    const ng = ctx.createLinearGradient(-56, -34, 56, 6);
    ng.addColorStop(0, '#FFFFFF');
    ng.addColorStop(0.6, '#E8EEF9');
    ng.addColorStop(1, '#BCC6DF');
    ctx.fillStyle = ng;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 6.5;

    // Soft sculpted rolled neck gaiter wrapping snugly around the collar
    ctx.beginPath();
    ctx.moveTo(-54, -26);
    ctx.quadraticCurveTo(0, -14, 54, -26);
    ctx.quadraticCurveTo(64, -10, 50, 6);
    ctx.quadraticCurveTo(0, 20, -50, 6);
    ctx.quadraticCurveTo(-64, -10, -54, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft fabric fold crease across the white neck gaiter
    ctx.strokeStyle = 'rgba(105, 122, 165, 0.55)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-40, -9);
    ctx.quadraticCurveTo(0, 3, 40, -9);
    ctx.stroke();
    ctx.restore();
  }

  // --- HEAD (Glossy 2.5D Pure White Oval with Inner Crescent Shading!) ---
  const headY = -114;
  const headRx = 82;
  const headRy = 88;
  ctx.save();
  ctx.translate(0, headY);

  ctx.beginPath();
  ctx.ellipse(0, 0, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = C.white;
  ctx.fill();

  // 2.5D Inner crescent shading + warm fire rim reflection
  ctx.save();
  ctx.clip();
  ctx.fillStyle = C.headShade;
  ctx.beginPath();
  ctx.ellipse(-facing * 26, 8, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.restore();

  // Simpler crisp inner shadow crescent on back cheek
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(130, 145, 190, 0.34)';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.ellipse(-facing * 12, 8, headRx - 2, headRy - 2, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (fireRim > 0.02) {
    ctx.strokeStyle = `rgba(255, 164, 52, ${fireRim * 0.55})`;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.ellipse(facing * 14, 0, headRx - 2, headRy - 2, 0, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  }

  // --- MERT'S STYLISH DARK HAIR CAP ---
  if (role === 'mert') {
    ctx.fillStyle = '#131722';
    ctx.beginPath();
    ctx.moveTo(-90, -24);
    ctx.quadraticCurveTo(-50, -96, 0, -96);
    ctx.quadraticCurveTo(56, -96, 90, -24);
    ctx.lineTo(66, -42);
    ctx.lineTo(36, -24);
    ctx.lineTo(6, -44);
    ctx.lineTo(-24, -22);
    ctx.lineTo(-54, -40);
    ctx.closePath();
    ctx.fill();
    // Hair glossy rim highlight
    ctx.strokeStyle = 'rgba(135, 165, 255, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -14, 70, -2.3, -0.8);
    ctx.stroke();
  } else {
    // oriwoodkid's neat chin beard + soul patch clipped cleanly to the jaw contour
    const bx = facing * 10;
    ctx.fillStyle = '#181A22';
    ctx.beginPath();
    ctx.moveTo(bx - 48, 74);
    ctx.quadraticCurveTo(bx - 22, 66, bx, 68);
    ctx.quadraticCurveTo(bx + 22, 66, bx + 48, 74);
    ctx.lineTo(bx + 54, 96);
    ctx.lineTo(bx - 54, 96);
    ctx.closePath();
    ctx.fill();

    // Crisp feathered beard bristles along upper chin edge
    ctx.strokeStyle = '#181A22';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = -38; i <= 38; i += 9) {
      const h = Math.abs(i) < 16 ? 10 : 7;
      ctx.beginPath();
      ctx.moveTo(bx + i, 76);
      ctx.lineTo(bx + i * 0.96, 70 - h * 0.45);
      ctx.stroke();
    }

    // Signature soul patch right below the center of the mouth
    ctx.fillStyle = '#181A22';
    ctx.beginPath();
    ctx.moveTo(bx - 8, 56);
    ctx.lineTo(bx + 8, 56);
    ctx.lineTo(bx + 12, 74);
    ctx.lineTo(bx - 12, 74);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Crisp black ink head outline
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.stroke();

  // --- ORIWOODKID'S CHARCOAL ATHLETIC BASEBALL CAP ---
  if (role === 'narrator') {
    ctx.save();
    // Flip cap cleanly so visor always points in facing direction!
    ctx.scale(facing, 1);

    // Subtle soft brim shadow cast onto upper forehead
    ctx.fillStyle = 'rgba(20, 26, 48, 0.14)';
    ctx.beginPath();
    ctx.ellipse(6, -34, 74, 16, 0.04, 0, Math.PI * 2);
    ctx.fill();

    // Cap crown dome (2.5D cell-shaded charcoal)
    const capG = ctx.createLinearGradient(-50, -108, 60, -24);
    capG.addColorStop(0, '#50586B');
    capG.addColorStop(0.45, '#2E3342');
    capG.addColorStop(1, '#181C26');
    ctx.fillStyle = capG;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 7.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-82, -32);
    ctx.bezierCurveTo(-88, -94, -36, -114, 10, -112);
    ctx.bezierCurveTo(60, -108, 86, -78, 82, -32);
    ctx.quadraticCurveTo(0, -48, -82, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top cap button nub + subtle panel seam
    ctx.fillStyle = '#252A38';
    ctx.beginPath();
    ctx.ellipse(2, -113, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(14, 17, 26, 0.45)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-2, -108);
    ctx.quadraticCurveTo(-24, -78, -26, -40);
    ctx.moveTo(4, -108);
    ctx.quadraticCurveTo(32, -78, 38, -42);
    ctx.stroke();

    // Glossy soft highlight arc on crown
    ctx.strokeStyle = 'rgba(185, 205, 255, 0.22)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -46, 58, -2.25, -1.15);
    ctx.stroke();

    // Curved forward baseball cap visor (underside + top rim)
    ctx.fillStyle = '#151822';
    ctx.beginPath();
    ctx.moveTo(-66, -34);
    ctx.quadraticCurveTo(34, -52, 118, -14);
    ctx.quadraticCurveTo(124, -4, 104, -2);
    ctx.quadraticCurveTo(36, -34, -66, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const visorG = ctx.createLinearGradient(-40, -50, 116, -12);
    visorG.addColorStop(0, '#444B5E');
    visorG.addColorStop(1, '#262B38');
    ctx.fillStyle = visorG;
    ctx.beginPath();
    ctx.moveTo(-66, -34);
    ctx.quadraticCurveTo(38, -56, 116, -14);
    ctx.quadraticCurveTo(44, -36, -66, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // --- FACIAL FEATURES (shifted subtly toward facing direction) ---
  const fx = facing * 12;
  const eyeY = -4;

  // Eyes
  ctx.fillStyle = C.ink;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  if (emotion === 'wink') {
    // Left eye crisp oval, right eye cheeky wink
    ctx.beginPath();
    ctx.ellipse(fx - 22, eyeY, 8.5, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx + 10, eyeY);
    ctx.quadraticCurveTo(fx + 22, eyeY - 12, fx + 34, eyeY);
    ctx.stroke();
  } else if (blink) {
    [-22, 22].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(fx + ex - 10, eyeY);
      ctx.lineTo(fx + ex + 10, eyeY);
      ctx.stroke();
    });
  } else if (emotion === 'shock') {
    [-22, 22].forEach((ex) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(fx + ex, eyeY, 15, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.arc(fx + ex + facing * 2, eyeY, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    [-22, 22].forEach((ex) => {
      ctx.beginPath();
      ctx.ellipse(fx + ex, eyeY, 8.5, 16.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tiny studio sparkle dot inside eyes
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(fx + ex + 2.5, eyeY - 6, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = C.ink;
    });
  }

  // Eyebrows
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 6.5;
  if (emotion === 'determined') {
    ctx.beginPath();
    ctx.moveTo(fx - 36, eyeY - 26);
    ctx.lineTo(fx - 8, eyeY - 18);
    ctx.moveTo(fx + 36, eyeY - 26);
    ctx.lineTo(fx + 8, eyeY - 18);
    ctx.stroke();
  } else if (emotion === 'worried' || emotion === 'sheepish') {
    ctx.beginPath();
    ctx.moveTo(fx - 36, eyeY - 18);
    ctx.lineTo(fx - 10, eyeY - 28);
    ctx.moveTo(fx + 36, eyeY - 18);
    ctx.lineTo(fx + 10, eyeY - 28);
    ctx.stroke();
  } else if (emotion === 'asking' || emotion === 'shock') {
    ctx.beginPath();
    ctx.moveTo(fx - 34, eyeY - 30);
    ctx.quadraticCurveTo(fx - 22, eyeY - 36, fx - 10, eyeY - 28);
    ctx.moveTo(fx + 10, eyeY - 28);
    ctx.quadraticCurveTo(fx + 22, eyeY - 36, fx + 34, eyeY - 30);
    ctx.stroke();
  } else if (role === 'narrator') {
    // oriwoodkid's signature confident straight brows in calm/wink states
    ctx.beginPath();
    ctx.moveTo(fx - 36, eyeY - 24);
    ctx.lineTo(fx - 10, eyeY - 22);
    ctx.moveTo(fx + 10, eyeY - 22);
    ctx.lineTo(fx + 36, eyeY - 24);
    ctx.stroke();
  }

  // Mouth (animated when talking!)
  const mouthY = role === 'narrator' ? 42 : 38;
  const talkOpen = talking ? Math.abs(Math.sin(t * 17)) : 0;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 6.5;
  if (talking && talkOpen > 0.35) {
    ctx.fillStyle = '#2B1118';
    ctx.beginPath();
    ctx.ellipse(fx, mouthY, 13, 6 + talkOpen * 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (emotion === 'shock') {
    ctx.fillStyle = '#2B1118';
    ctx.beginPath();
    ctx.ellipse(fx, mouthY + 2, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (emotion === 'worried') {
    // Iconic squiggly nervous mouth from reference video!
    ctx.beginPath();
    ctx.moveTo(fx - 20, mouthY);
    ctx.quadraticCurveTo(fx - 10, mouthY - 8, fx, mouthY);
    ctx.quadraticCurveTo(fx + 10, mouthY + 8, fx + 20, mouthY);
    ctx.stroke();
  } else if (emotion === 'determined') {
    ctx.beginPath();
    ctx.moveTo(fx - 16, mouthY + 2);
    ctx.lineTo(fx + 14, mouthY - 2);
    ctx.stroke();
  } else if (emotion === 'asking') {
    ctx.fillStyle = '#2B1118';
    ctx.beginPath();
    ctx.arc(fx, mouthY + 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (emotion === 'sheepish') {
    ctx.beginPath();
    ctx.moveTo(fx - 16, mouthY + 4);
    ctx.quadraticCurveTo(fx, mouthY - 2, fx + 18, mouthY + 2);
    ctx.stroke();
  } else {
    // Confident warm smile
    ctx.beginPath();
    ctx.moveTo(fx - 18, mouthY - 2);
    ctx.quadraticCurveTo(fx, mouthY + 14, fx + 18, mouthY - 2);
    ctx.stroke();
  }

  // --- ORIWOODKID'S SIGNATURE MUSTACHE (sits cleanly over upper lip!) ---
  if (role === 'narrator') {
    const my = mouthY - 14;
    ctx.save();
    ctx.fillStyle = '#181A22';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(fx, my - 7);
    ctx.bezierCurveTo(fx + 14, my - 10, fx + 32, my - 2, fx + 36, my + 9);
    ctx.quadraticCurveTo(fx + 18, my + 2, fx, my + 1);
    ctx.quadraticCurveTo(fx - 18, my + 2, fx - 36, my + 9);
    ctx.bezierCurveTo(fx - 32, my - 2, fx - 14, my - 10, fx, my - 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle crisp hair-stroke texture lines on the mustache
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    [-22, -12, 12, 22].forEach((mx) => {
      ctx.beginPath();
      ctx.moveTo(fx + mx, my - 5);
      ctx.lineTo(fx + mx * 1.08, my + 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  ctx.restore(); // head

  // --- FRONT ARM ---
  if (!hideFrontArm) {
    const frontSide = facing === 1 ? 'right' : 'left';
    if (frontSide === 'right') {
      const h = drawArm(54, 18, rightArmAngle, holdingGlass === 'right');
      if (holdingLid) {
        drawSteelLid(ctx, h.hx + 45, h.hy + 12, 0.08, 1.0);
      }
    } else {
      const h = drawArm(-54, 18, leftArmAngle, holdingGlass === 'left');
      if (holdingLid) {
        drawSteelLid(ctx, h.hx - 45, h.hy + 12, -0.08, 1.0);
      }
    }
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Props: Glowing Animated Flames, Frying Pan, Stainless Steel Lid & Kitchen Set
// ---------------------------------------------------------------------------
function drawAnimatedFlame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scaleX: number,
  scaleY: number,
  t: number,
  intensity = 1
) {
  if (intensity <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleX * intensity, scaleY * intensity);

  // Volumetric ambient glow halo
  const halo = ctx.createRadialGradient(0, -90, 10, 0, -90, 260);
  halo.addColorStop(0, `rgba(255, 195, 70, ${0.55 * intensity})`);
  halo.addColorStop(0.5, `rgba(255, 84, 30, ${0.28 * intensity})`);
  halo.addColorStop(1, 'rgba(255, 40, 20, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -90, 260, 0, Math.PI * 2);
  ctx.fill();

  const flicker1 = Math.sin(t * 19) * 14;
  const flicker2 = Math.cos(t * 25 + 1.2) * 11;

  // Outer red-orange tongues
  ctx.fillStyle = C.fireOuter;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-78, 0);
  ctx.quadraticCurveTo(-96, -85, -45 + flicker2, -165);
  ctx.quadraticCurveTo(-24, -125, -4 + flicker1, -238);
  ctx.quadraticCurveTo(32, -140, 56 - flicker2, -172);
  ctx.quadraticCurveTo(96, -88, 78, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Mid vivid amber flame
  ctx.fillStyle = C.fireMid;
  ctx.beginPath();
  ctx.moveTo(-52, 0);
  ctx.quadraticCurveTo(-60, -68, -16 + flicker1 * 0.7, -158);
  ctx.quadraticCurveTo(18, -108, 36 - flicker2 * 0.6, -125);
  ctx.quadraticCurveTo(60, -64, 52, 0);
  ctx.closePath();
  ctx.fill();

  // Bright yellow-white core
  ctx.fillStyle = C.fireCore;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.quadraticCurveTo(-28, -46, flicker1 * 0.4, -92);
  ctx.quadraticCurveTo(28, -46, 26, 0);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawFryingPan(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Pan handle extending left
  ctx.fillStyle = '#2B3142';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-275, -18, 148, 28, 12);
  ctx.fill();
  ctx.stroke();

  // Pan metallic body
  const g = ctx.createLinearGradient(-135, -24, 135, 36);
  g.addColorStop(0, '#505B78');
  g.addColorStop(0.5, '#2A3045');
  g.addColorStop(1, '#1A1E2E');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-138, -22);
  ctx.lineTo(138, -22);
  ctx.lineTo(116, 40);
  ctx.lineTo(-116, 40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pan rim ellipse + glowing hot oil pool
  ctx.fillStyle = '#1E2333';
  ctx.beginPath();
  ctx.ellipse(0, -22, 138, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = C.oilAmber;
  ctx.beginPath();
  ctx.ellipse(0, -20, 120, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSteelLid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot = 0,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  // Lid handle arc on top
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(0, -28, 28, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = C.steelLight;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, -28, 28, Math.PI, 0);
  ctx.stroke();

  // Domed metallic lid
  const lg = ctx.createLinearGradient(-150, -34, 150, 10);
  lg.addColorStop(0, C.steelMid);
  lg.addColorStop(0.35, '#F0F5FC');
  lg.addColorStop(0.75, C.steelMid);
  lg.addColorStop(1, C.steelDark);
  ctx.fillStyle = lg;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-152, 6);
  ctx.quadraticCurveTo(0, -52, 152, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bottom metallic lip
  ctx.fillStyle = C.steelDark;
  ctx.beginPath();
  ctx.roundRect(-156, 2, 312, 14, 7);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawKitchenBackdrop(
  ctx: CanvasRenderingContext2D,
  t: number,
  fireGlow = 0.8,
  stoveOn = true
) {
  // Deep twilight indigo-violet wall gradient (exact mood of Gaz_Kokan_Evde!)
  const wallG = ctx.createLinearGradient(0, 0, 0, H);
  wallG.addColorStop(0, '#1D224A');
  wallG.addColorStop(0.45, '#333C78');
  wallG.addColorStop(1, '#1A1E3B');
  ctx.fillStyle = wallG;
  ctx.fillRect(-120, -120, W + 240, H + 240);

  // Ceramic kitchen tile backsplash (y: 660..1240)
  ctx.fillStyle = C.tileFill;
  ctx.fillRect(-80, 680, W + 160, 560);
  ctx.strokeStyle = C.tileLine;
  ctx.lineWidth = 4;
  for (let ty = 680; ty <= 1240; ty += 70) {
    ctx.beginPath();
    ctx.moveTo(-80, ty);
    ctx.lineTo(W + 80, ty);
    ctx.stroke();
  }
  for (let tx = -60; tx <= W + 80; tx += 110) {
    ctx.beginPath();
    ctx.moveTo(tx, 680);
    ctx.lineTo(tx, 1240);
    ctx.stroke();
  }

  // Upper cabinets (left & right of range hood)
  ctx.fillStyle = C.cabinet;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 7;
  ctx.fillRect(-40, 220, 340, 440);
  ctx.strokeRect(-40, 220, 340, 440);
  ctx.fillRect(780, 220, 340, 440);
  ctx.strokeRect(780, 220, 340, 440);
  // Cabinet handles
  ctx.fillStyle = C.steelLight;
  ctx.fillRect(250, 520, 14, 72);
  ctx.strokeRect(250, 520, 14, 72);
  ctx.fillRect(816, 520, 14, 72);
  ctx.strokeRect(816, 520, 14, 72);

  // Stainless steel range hood in center-top
  const hoodG = ctx.createLinearGradient(340, 220, 740, 660);
  hoodG.addColorStop(0, C.steelMid);
  hoodG.addColorStop(0.45, C.steelLight);
  hoodG.addColorStop(1, C.steelDark);
  ctx.fillStyle = hoodG;
  ctx.beginPath();
  ctx.moveTo(430, 140);
  ctx.lineTo(650, 140);
  ctx.lineTo(650, 460);
  ctx.lineTo(765, 620);
  ctx.lineTo(315, 620);
  ctx.lineTo(430, 460);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hood under-light cone
  const coneG = ctx.createLinearGradient(540, 620, 540, 1240);
  coneG.addColorStop(0, 'rgba(186, 210, 255, 0.28)');
  coneG.addColorStop(1, 'rgba(186, 210, 255, 0)');
  ctx.fillStyle = coneG;
  ctx.beginPath();
  ctx.moveTo(360, 620);
  ctx.lineTo(720, 620);
  ctx.lineTo(890, 1240);
  ctx.lineTo(190, 1240);
  ctx.closePath();
  ctx.fill();

  // Countertop & lower kitchen units (y: 1220..H)
  ctx.fillStyle = C.counterTop;
  ctx.fillRect(-80, 1220, W + 160, 46);
  ctx.strokeRect(-80, 1220, W + 160, 46);

  ctx.fillStyle = C.counter;
  ctx.fillRect(-80, 1266, W + 160, H - 1140);
  ctx.strokeRect(-80, 1266, W + 160, H - 1140);

  // Built-in Stove Grate + Gas Burner Flame
  ctx.fillStyle = '#181C2B';
  ctx.fillRect(320, 1205, 440, 28);
  ctx.strokeRect(320, 1205, 440, 28);
  if (stoveOn) {
    // Blue gas burner ring flames!
    const pulse = 0.8 + Math.sin(t * 24) * 0.2;
    ctx.fillStyle = `rgba(56, 214, 255, ${0.88 * pulse})`;
    for (let bx = 420; bx <= 660; bx += 30) {
      ctx.beginPath();
      ctx.moveTo(bx - 10, 1206);
      ctx.lineTo(bx, 1184 - Math.sin(t * 30 + bx) * 5);
      ctx.lineTo(bx + 10, 1206);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Stove front control panel + 3 dial knobs
  ctx.fillStyle = '#3A4361';
  ctx.fillRect(330, 1290, 420, 86);
  ctx.strokeRect(330, 1290, 420, 86);
  [410, 540, 670].forEach((kx, idx) => {
    ctx.fillStyle = idx === 1 && stoveOn ? C.fireOuter : C.steelMid;
    ctx.beginPath();
    ctx.arc(kx, 1333, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = C.white;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(kx, 1333);
    ctx.lineTo(kx + (idx === 1 && stoveOn ? 14 : 0), 1333 + (idx === 1 && stoveOn ? -12 : -18));
    ctx.stroke();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 7;
  });

  // Dynamic fire illumination wash across kitchen walls!
  if (fireGlow > 0.02) {
    const flk = 0.88 + Math.sin(t * 17) * 0.12;
    const fg = ctx.createRadialGradient(540, 1020, 40, 540, 960, 740);
    fg.addColorStop(0, `rgba(255, 165, 50, ${0.42 * fireGlow * flk})`);
    fg.addColorStop(0.55, `rgba(240, 68, 42, ${0.22 * fireGlow * flk})`);
    fg.addColorStop(1, 'rgba(198, 59, 255, 0)');
    ctx.fillStyle = fg;
    ctx.fillRect(-100, -100, W + 200, H + 200);
  }
}

function drawMacroScienceBackdrop(ctx: CanvasRenderingContext2D, t: number, heat = 0.5) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#1B1645');
  g.addColorStop(0.5, '#3D2275');
  g.addColorStop(1, '#1A1138');
  ctx.fillStyle = g;
  ctx.fillRect(-100, -100, W + 200, H + 200);

  // Volumetric violet-magenta & warm-orange science lighting beams
  const beam1 = ctx.createRadialGradient(220, 420, 20, 220, 420, 620);
  beam1.addColorStop(0, 'rgba(198, 59, 255, 0.34)');
  beam1.addColorStop(1, 'rgba(198, 59, 255, 0)');
  ctx.fillStyle = beam1;
  ctx.fillRect(0, 0, W, H);

  if (heat > 0.02) {
    const beam2 = ctx.createRadialGradient(W / 2, 1320, 30, W / 2, 1320, 640);
    beam2.addColorStop(0, `rgba(255, 120, 35, ${0.44 * heat})`);
    beam2.addColorStop(1, 'rgba(255, 70, 20, 0)');
    ctx.fillStyle = beam2;
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle technical blueprint grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.065)';
  ctx.lineWidth = 2;
  for (let gx = 0; gx <= W; gx += 90) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy <= H; gy += 90) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Floating subtle atmospheric particles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let i = 0; i < 16; i++) {
    const px = ((i * 173 + t * 22 * ((i % 3) + 1)) % (W + 80)) - 40;
    const py = H - ((i * 211 + t * 48 * ((i % 2) + 1)) % (H + 80));
    ctx.beginPath();
    ctx.arc(px, py, 3 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// SHOT 1 (0.0 – 5.51s): Ultra-Tight Show-Don't-Tell Chase -> Wrist-Grab -> Mert Close-up!
// ---------------------------------------------------------------------------
function renderShot1PanGrab(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const hookEnd = 1.38; // 0.00..1.38s: "Dur, sakın dökme!"
  const grabT = 2.48; // 2.48..3.12s: Pure visual + Foley wrist-grab right at climax of "Tavada yağ alev aldı!"
  const askT = 3.12; // 3.17..5.28s: Taha Mert: "Ama ateş bu, su söndürmez mi?"

  const hookShake = shakeOffset(localT, 14, 0.28);
  const grabAge = localT - grabT;
  const grabShake = shakeOffset(grabAge, 15, 0.34);
  const shkDx = hookShake.dx + grabShake.dx;
  const shkDy = hookShake.dy + grabShake.dy;

  // ONE snappy continuous face-to-face trajectory (0.00 -> 2.48s rush -> 2.48s wrist-grab -> 3.12s Mert close-up!):
  let mertX = 342;
  let narX = 690;
  if (localT < grabT) {
    const p = easeOutCubic(remap(localT, 0, grabT));
    mertX = lerp(185, 342, p);
    narX = lerp(895, 690, p);
  } else {
    const yankP = easeOutBack(remap(localT, grabT, grabT + 0.26), 1.28);
    mertX = lerp(342, 334, yankP);
    narX = lerp(690, 682, yankP);
  }

  // Continuous cinema camera framing BOTH sides cleanly -> punch-zoom on wrist-grab -> snap-pan onto Mert!
  let camX = 540;
  let camY = 1030;
  let camZoom = 1.12;

  if (localT < grabT) {
    // 0.00..2.48s: Dynamic continuous push-in as Mert (left) & oriwoodkid (right) converge on the blazing pan!
    const p = easeOutCubic(remap(localT, 0, grabT));
    camZoom = lerp(1.12, 1.28, p);
    camX = lerp(540, 512, p);
    camY = lerp(1030, 1042, p);
  } else if (localT < askT) {
    // 2.48..3.12s: Punch-zoom right onto the face-to-face wrist-grab & water glass!
    const p = easeOutBack(remap(localT, grabT, grabT + 0.28), 1.35);
    camZoom = lerp(1.28, 1.48, p);
    camX = lerp(512, 495, p);
    camY = lerp(1042, 1040, p);
  } else {
    // 3.12..5.51s: Snap-pan smoothly onto Mert's shocked face as Taha Mert speaks!
    const p = easeOutCubic(remap(localT, askT, askT + 0.24));
    camZoom = lerp(1.48, 1.66, p);
    camX = lerp(495, 345, p);
    camY = lerp(1040, 932, p);
  }

  ctx.save();
  ctx.translate(W / 2 + shkDx, H / 2 + shkDy);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-camX, -camY);

  drawKitchenBackdrop(ctx, localT, localT < hookEnd ? 1.14 : 0.96, true);

  // Flaming pan centered on the stove between Mert (left) & oriwoodkid (right)!
  const flameBoost = localT < grabT ? 1.18 + Math.sin(localT * 26) * 0.08 : 1.04;
  drawFryingPan(ctx, 540, 1185, 1.08);
  drawAnimatedFlame(ctx, 540, 1165, 1.18 * flameBoost, 1.25 * flameBoost, localT, 1.0);

  // Opposing dynamic speed-lines behind Mert (left) & oriwoodkid (right) during their fast rush!
  const speedAlpha =
    localT < grabT ? clamp01(1 - remap(localT, grabT - 0.3, grabT)) * 0.55 : 0;
  if (speedAlpha > 0.02) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${speedAlpha})`;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    [990, 1055, 1120, 1180].forEach((ly, i) => {
      const len = 52 + (i % 2) * 32;
      const off = (localT * 210 + i * 27) % 24;
      const lx = mertX - 92 - off;
      ctx.beginPath();
      ctx.moveTo(lx - len, ly);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      const rx = narX + 92 + off;
      ctx.beginPath();
      ctx.moveTo(rx, ly);
      ctx.lineTo(rx + len, ly);
      ctx.stroke();
    });
    ctx.restore();
  }

  // Exact animated right arm angle for Mert (reaches toward pan -> checked back when caught at 2.48s!)
  const grabYank = easeOutBack(remap(localT, grabT, grabT + 0.24), 1.3);
  const mertRightAng =
    localT < grabT
      ? -0.14 + Math.sin(localT * 20) * 0.05
      : lerp(-0.14, -0.34, grabYank);

  // Compute exact world coordinates of Mert's wrist & water glass so oriwoodkid's hand & red circle lock 100%!
  const mertScale = 1.06;
  const mertBreath = Math.sin(localT * 2.8) * 3;
  const mSx = mertX + 54 * mertScale;
  const mSy = 1125 + mertBreath + 18 * mertScale;
  const mEx = mSx + Math.cos(mertRightAng) * 76 * mertScale;
  const mEy = mSy + Math.sin(mertRightAng) * 76 * mertScale;
  const mAng2 = mertRightAng + 0.25;
  const mHx = mEx + Math.cos(mAng2) * 68 * mertScale;
  const mHy = mEy + Math.sin(mAng2) * 68 * mertScale;
  const glassX = mHx + 6 * mertScale;
  const glassY = mHy - 14 * mertScale;
  const wristX = lerp(mEx, mHx, 0.78);
  const wristY = lerp(mEy, mHy, 0.78);

  // 1) Draw Mert rushing in from LEFT holding the water glass!
  const mertEmotion =
    localT < grabT ? 'worried' : localT < askT ? 'shock' : 'asking';
  drawStudioChar(ctx, {
    role: 'mert',
    x: mertX,
    y: 1125,
    scale: mertScale,
    facing: 1,
    t: localT,
    emotion: mertEmotion,
    talking: localT >= 3.17 && localT <= 5.28, // exact lip-sync to Taha Mert's voice!
    fireRim: 0.9,
    leftArmAngle: localT < grabT ? 2.12 - Math.sin(localT * 16) * 0.16 : 2.02,
    rightArmAngle: mertRightAng,
    holdingGlass: 'right',
  });

  // 2) Draw oriwoodkid charging in from RIGHT (facing: -1) shouting "DUR! SAKIN DÖKME!!"
  const narScale = 1.1;
  const narTalking = (localT < 1.17) || (localT >= 1.49 && localT <= 2.63);
  drawStudioChar(ctx, {
    role: 'narrator',
    x: narX,
    y: 1132,
    scale: narScale,
    facing: -1,
    t: localT,
    emotion: 'determined',
    talking: narTalking,
    fireRim: 0.78,
    leftArmAngle: Math.PI - 0.12,
    rightArmAngle: localT < grabT ? 0.95 + Math.sin(localT * 16) * 0.16 : 1.15,
    hideFrontArm: true,
  });

  // 3) Draw oriwoodkid's foreground left arm reaching across from RIGHT -> LOCKING onto Mert's wrist!
  const narBreath = Math.sin(localT * 2.8) * 3;
  const nSx = narX - 54 * narScale;
  const nSy = 1132 + narBreath + 18 * narScale;
  const reachP = easeOutCubic(remap(localT, grabT - 0.55, grabT));
  const handTargetX =
    localT < grabT
      ? lerp(nSx - 128, wristX + 26, reachP)
      : wristX;
  const handTargetY =
    localT < grabT
      ? lerp(nSy - 24 + Math.sin(localT * 16) * 8, wristY, reachP)
      : wristY;
  const nElbowX = lerp(nSx, handTargetX, 0.5);
  const nElbowY = lerp(nSy, handTargetY, 0.55) + 22;

  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 13 * narScale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(nSx, nSy);
  ctx.quadraticCurveTo(nElbowX, nElbowY, handTargetX, handTargetY);
  ctx.stroke();

  // oriwoodkid's white hand firmly gripping Mert's wrist!
  ctx.fillStyle = C.white;
  ctx.lineWidth = 5 * narScale;
  ctx.beginPath();
  ctx.arc(handTargetX, handTargetY, 12 * narScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Opening 0.00..1.42s Frame-0 panic stamp centered right above the face-off!
  if (localT < hookEnd + 0.08) {
    drawRedSketchCircle(ctx, glassX, glassY, 50, 58, remap(localT, 0.04, 0.28));
    drawComicTag(ctx, 'DUR! SAKIN DÖKME!!', 540, 845, localT + 0.05, {
      size: 42,
      color: '#FFFFFF',
      bg: C.warnRed,
      angle: -0.04,
    });
  }

  // Wrist-grab impact burst + tight warning circle right on Mert's water glass at 2.48s!
  if (grabAge >= 0 && localT < askT + 0.14) {
    const burstP = easeOutCubic(remap(grabAge, 0, 0.22));
    ctx.save();
    ctx.translate(wristX, wristY);
    ctx.globalAlpha = clamp01(1 - grabAge / 0.85);
    ctx.strokeStyle = '#FFE44D';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 22, Math.sin(a) * 22);
      ctx.lineTo(Math.cos(a) * (30 + burstP * 44), Math.sin(a) * (30 + burstP * 44));
      ctx.stroke();
    }
    ctx.restore();

    drawRedSketchCircle(ctx, glassX, glassY, 52, 60, remap(grabAge, 0, 0.22));
    drawHandArrow(
      ctx,
      glassX - 8,
      glassY - 122,
      glassX - 24,
      glassY - 88,
      glassX - 2,
      glassY - 62,
      remap(grabAge, 0.03, 0.24)
    );
    drawComicTag(ctx, 'SAKIN DÖKME!', glassX - 10, glassY - 156, grabAge, {
      size: 38,
      color: '#FFFFFF',
      bg: C.warnRed,
      angle: -0.04,
    });
  }

  ctx.restore();

  // Subtle crimson panic flash border on the opening 0.0–1.38s hook!
  if (localT < hookEnd) {
    const pulse = 0.2 + Math.sin(localT * 22) * 0.11;
    const edgeG = ctx.createRadialGradient(W / 2, H / 2, W * 0.28, W / 2, H / 2, H * 0.65);
    edgeG.addColorStop(0, 'rgba(255, 45, 45, 0)');
    edgeG.addColorStop(1, `rgba(255, 38, 38, ${pulse})`);
    ctx.fillStyle = edgeG;
    ctx.fillRect(0, 0, W, H);
  }

  // Dynamic Viral Subtitles synced to the ultra-tight Orhan hook + Taha Mert speech!
  drawViralSubtitle(ctx, localT, [
    { start: 0.0, end: 1.38, words: [{ text: 'DUR!!', accent: '#FFE45E' }, { text: 'SAKIN DÖKME!', accent: C.warnRed }] },
    { start: 1.38, end: 2.95, words: [{ text: 'Tavada' }, { text: 'yağ' }, { text: 'alev aldı!', accent: C.fireMid }] },
    { start: 2.95, end: 4.18, words: [{ text: '"Ama' }, { text: 'ateş bu,', accent: C.fireMid }] },
    { start: 4.18, end: dur + 0.1, words: [{ text: 'su' }, { text: 'söndürmez mi?"', accent: C.cyanWater }] },
  ]);

  drawVignette(ctx, 0.32);
}

// ---------------------------------------------------------------------------
// SHOT 2 (9.10 – 16.60s): What Happens If You Pour Water? — Colossal Fireball!
// ---------------------------------------------------------------------------
function renderShot2Fireball(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.18));
  const splashT = 3.25; // water hits oil right on "...ateş sönmez, aksine..."
  const boomAge = localT - splashT;
  const shk = shakeOffset(boomAge, 30, 0.85);

  // Camera pushes into pan -> violent pull-back + upward tilt as fireball rockets to ceiling!
  let camZoom = lerp(1.28, 1.44, easeOutCubic(remap(localT, 0.12, splashT)));
  let camY = lerp(1090, 1130, easeOutCubic(remap(localT, 0.12, splashT)));
  if (boomAge >= 0) {
    const recoil = easeOutCubic(remap(boomAge, 0, 0.55));
    camZoom = lerp(1.44, 0.96, recoil);
    camY = lerp(1130, 820, recoil);
  }

  ctx.save();
  ctx.translate(W / 2 + shk.dx + whipIn * 560, H / 2 + shk.dy);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-W / 2, -camY);

  const glowBoost = boomAge >= 0 ? 1.0 + easeOutCubic(remap(boomAge, 0, 0.35)) * 0.9 : 0.85;
  drawKitchenBackdrop(ctx, localT, Math.min(1.6, glowBoost), true);

  // Pan on stove
  drawFryingPan(ctx, 540, 1185, 1.24);

  // Initial moderate pan flame before water hits
  if (boomAge < 0.08) {
    drawAnimatedFlame(ctx, 540, 1160, 1.2, 1.25, localT, 1.0);
  }

  // Tilted water glass pouring stream down into the pan!
  if (localT > 0.65 && boomAge < 0.35) {
    const pourP = easeOutCubic(remap(localT, 0.65, splashT));
    drawWaterGlass(ctx, 355, 865, lerp(0.1, 1.25, pourP), lerp(0.92, 0.15, pourP));
    if (localT > 1.35) {
      const streamEndY = lerp(905, 1160, easeOutCubic(remap(localT, 1.35, splashT)));
      ctx.save();
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 24;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(395, 895);
      ctx.quadraticCurveTo(495, 920, 535, streamEndY);
      ctx.stroke();

      ctx.strokeStyle = C.cyanWater;
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.restore();
    }
  }

  // (350°C warning callout is rendered in screen-space below so it never clips during 1.44× zoom!)

  // COLOSSAL VOLUMETRIC MUSHROOM FIREBALL SHOOTING STRAIGHT TO THE CEILING!
  if (boomAge >= 0) {
    const expP = easeOutCubic(remap(boomAge, 0, 0.55));
    const boil = Math.sin(localT * 22) * 16;

    if (boomAge < 0.22) {
      ctx.fillStyle = `rgba(255, 244, 196, ${(1 - boomAge / 0.22) * 0.72})`;
      ctx.fillRect(-100, -100, W + 200, H + 200);
    }

    const pillarH = lerp(160, 880, expP);
    const pillarW = lerp(120, 290, expP);
    const pilG = ctx.createLinearGradient(540, 1165, 540, 1165 - pillarH);
    pilG.addColorStop(0, '#FFF8B8');
    pilG.addColorStop(0.35, '#FFA928');
    pilG.addColorStop(0.75, '#F0451E');
    pilG.addColorStop(1, '#A6182E');

    ctx.save();
    ctx.fillStyle = pilG;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(540 - 110, 1165);
    ctx.quadraticCurveTo(540 - pillarW, 1165 - pillarH * 0.48, 540 - pillarW * 1.18 + boil, 1165 - pillarH);
    ctx.quadraticCurveTo(540, 1165 - pillarH - 220 * expP, 540 + pillarW * 1.18 - boil, 1165 - pillarH);
    ctx.quadraticCurveTo(540 + pillarW, 1165 - pillarH * 0.48, 540 + 110, 1165);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const clouds = [
      { cx: 540, cy: 1165 - pillarH, r: 210 * expP },
      { cx: 360 + boil * 0.6, cy: 1165 - pillarH + 65, r: 165 * expP },
      { cx: 720 - boil * 0.6, cy: 1165 - pillarH + 65, r: 165 * expP },
      { cx: 450, cy: 1165 - pillarH - 85, r: 155 * expP },
      { cx: 635, cy: 1165 - pillarH - 75, r: 150 * expP },
    ];
    clouds.forEach((cl, i) => {
      const cg = ctx.createRadialGradient(cl.cx, cl.cy, cl.r * 0.15, cl.cx, cl.cy, Math.max(10, cl.r));
      cg.addColorStop(0, '#FFF6B0');
      cg.addColorStop(0.5, i % 2 === 0 ? '#FF981E' : '#F2561D');
      cg.addColorStop(1, '#BF1F22');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cl.cx, cl.cy, Math.max(4, cl.r), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    for (let i = 0; i < 18; i++) {
      const sp = ((boomAge * 1.35 + i * 0.11) % 1);
      const ang = -Math.PI * 0.92 + (i / 17) * Math.PI * 0.84;
      const dist = 120 + sp * 580;
      const sx = 540 + Math.cos(ang) * dist;
      const sy = 1040 + Math.sin(ang) * dist + sp * sp * 220;
      ctx.fillStyle = i % 2 === 0 ? '#FFF8B8' : '#FF7B24';
      ctx.beginPath();
      ctx.arc(sx, sy, (1 - sp) * 14 + 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (boomAge > 0.35) {
      drawHandArrow(ctx, 255, 290, 315, 365, 395, 420, remap(boomAge, 0.35, 0.72));
      drawComicTag(ctx, 'ALEV TAVANA FIRLAR!', 525, 255, boomAge - 0.32, {
        size: 52,
        color: '#FFF8B8',
        bg: C.warnRed,
        angle: -0.03,
      });
    }
  }

  ctx.restore();

  // Screen-space 350°C warning callout (100% locked inside Instagram Reels safe zone!)
  if (localT > 0.6 && boomAge < 0.12) {
    drawHandArrow(ctx, 730, 725, 710, 865, 635, 975, remap(localT, 0.6, 1.05));
    drawComicTag(ctx, '350°C YAĞ!', 735, 675, localT - 0.6, {
      size: 40,
      color: '#FFF8B8',
      bg: '#C93018',
      angle: 0.05,
    });
  }

  if (whipIn > 0.02) {
    drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(255, 115, 38, 0.48)');
  }

  drawViralSubtitle(ctx, localT, [
    { start: 0.0, end: 2.35, words: [{ text: 'Suyu' }, { text: 'kızgın yağa', accent: C.fireMid }, { text: 'döktüğün an' }] },
    { start: 2.35, end: 3.75, words: [{ text: 'Ateş' }, { text: 'SÖNMEZ!', accent: C.warnRed }] },
    { start: 3.75, end: 5.5, words: [{ text: 'Aksine dev bir' }, { text: 'alev topu', accent: C.fireMid }] },
    { start: 5.5, end: dur + 0.1, words: [{ text: 'Tavana kadar' }, { text: 'FIRLAR!', accent: C.warnRed }] },
  ]);

  drawVignette(ctx, 0.34);
}

// ---------------------------------------------------------------------------
// SHOT 3 (15.6 – 24.8s): Science #1 — Density Cutaway (Water Sinks Under Oil!)
// ---------------------------------------------------------------------------
function renderShot3DensityCutaway(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.18));
  const sinkStart = 2.95; // right when "Döktüğün su..." begins
  const sinkP = easeInOutCubic(remap(localT, sinkStart, 7.3));

  // Smooth push-in into the glowing cross-section of the pan!
  const camZoom = lerp(0.96, 1.12, easeInOutCubic(remap(localT, 0.1, dur)));

  ctx.save();
  ctx.translate(W / 2 + whipIn * 560, H / 2);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-W / 2, -H / 2);

  drawMacroScienceBackdrop(ctx, localT, 0.65);

  // Header badge
  drawComicTag(ctx, '1. YOĞUNLUK KURALI', W / 2, 315, localT - 0.12, {
    size: 48,
    color: '#FFFFFF',
    bg: '#4F35A8',
  });

  // Giant Cutaway Pan Cross-Section (x: 150..930, y: 720..1240)
  const panL = 160;
  const panR = 920;
  const panW = panR - panL;
  const oilTop = 770;
  const oilBot = 1170;

  // Red-hot glowing stove heat waves beneath the pan metal floor!
  for (let i = 0; i < 6; i++) {
    const hx = panL + 70 + i * 125;
    const wave = Math.sin(localT * 9 + i) * 14;
    ctx.strokeStyle = 'rgba(255, 118, 40, 0.85)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, 1300);
    ctx.quadraticCurveTo(hx + wave, 1265, hx, 1232);
    ctx.stroke();
  }

  // Golden Liquid Oil Layer inside cutaway
  const oilG = ctx.createLinearGradient(0, oilTop, 0, oilBot);
  oilG.addColorStop(0, '#FFD452');
  oilG.addColorStop(0.55, C.oilGold);
  oilG.addColorStop(1, C.oilAmber);
  ctx.fillStyle = oilG;
  ctx.beginPath();
  ctx.moveTo(panL + 16, oilTop);
  for (let x = panL + 16; x <= panR - 16; x += 38) {
    const wy = oilTop + Math.sin(localT * 5 + x * 0.025) * 7;
    ctx.lineTo(x, wy);
  }
  ctx.lineTo(panR - 16, oilBot);
  ctx.lineTo(panL + 16, oilBot);
  ctx.closePath();
  ctx.fill();

  // Animated cyan water droplets plunging STRAIGHT THROUGH the oil to the red-hot floor!
  const drops = [
    { x: 335, delay: 0.0, r: 40 },
    { x: 540, delay: 0.08, r: 52 },
    { x: 735, delay: 0.16, r: 38 },
    { x: 445, delay: 0.24, r: 32 },
    { x: 645, delay: 0.3, r: 34 },
  ];

  drops.forEach((d, idx) => {
    const dp = easeInOutCubic(remap(sinkP, d.delay, Math.min(1, d.delay + 0.62)));
    const dy = lerp(550, oilBot - d.r * 0.72, dp);
    const stretchY = dp > 0.05 && dp < 0.92 ? 1.24 : 0.86;
    const stretchX = dp > 0.05 && dp < 0.92 ? 0.86 : 1.18;

    // Wake bubbles trailing behind sinking droplet
    if (dp > 0.25 && dp < 0.95) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.beginPath();
      ctx.arc(d.x + Math.sin(localT * 10 + idx) * 10, dy - 62, 9, 0, Math.PI * 2);
      ctx.arc(d.x - 12, dy - 94, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(d.x, dy);
    ctx.scale(stretchX, stretchY);
    const dg = ctx.createRadialGradient(-d.r * 0.25, -d.r * 0.25, 4, 0, 0, d.r);
    dg.addColorStop(0, '#C8F6FF');
    dg.addColorStop(0.45, C.cyanWater);
    dg.addColorStop(1, C.cyanDeep);
    ctx.fillStyle = dg;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, d.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // H2O micro label on center droplet
    if (idx === 1) {
      ctx.fillStyle = C.ink;
      ctx.font = `900 26px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SU', 0, 2);
    }
    ctx.restore();
  });

  // Glowing superheated pan bottom metal wall + side walls
  const metalG = ctx.createLinearGradient(0, oilBot, 0, oilBot + 44);
  metalG.addColorStop(0, '#FF6B2B');
  metalG.addColorStop(0.5, '#C93018');
  metalG.addColorStop(1, '#3D2638');
  ctx.fillStyle = metalG;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(panL, oilBot, panW, 44, [0, 0, 26, 26]);
  ctx.fill();
  ctx.stroke();

  // Left & right thick pan walls
  ctx.fillStyle = '#3B425E';
  ctx.fillRect(panL, 640, 22, oilBot - 635);
  ctx.strokeRect(panL, 640, 22, oilBot - 635);
  ctx.fillRect(panR - 22, 640, 22, oilBot - 635);
  ctx.strokeRect(panR - 22, 640, 22, oilBot - 635);

  // Bold scientific density callout arrows (Instagram Reels safe margins!)
  drawHandArrow(ctx, 290, 560, 260, 675, 315, 815, remap(localT, 0.55, 1.15), '#FFE47A');
  drawComicTag(ctx, 'YAĞ: HAFİF (0.9)', 345, 520, localT - 0.5, {
    size: 34,
    color: '#FFF6C8',
    bg: '#A6610C',
  });

  if (localT > dur * 0.34) {
    const aAge = localT - dur * 0.34;
    drawHandArrow(ctx, 755, 565, 780, 740, 735, 1075, remap(aAge, 0, 0.6), C.cyanWater);
    drawComicTag(ctx, 'SU: AĞIR (1.0)', 720, 520, aAge, {
      size: 34,
      color: '#E6FAFF',
      bg: '#0E6EA3',
    });
  }

  if (localT > dur * 0.58) {
    const bAge = localT - dur * 0.58;
    drawComicTag(ctx, '▼ DOĞRUDAN DİBE ÇÖKER!', W / 2, 1345, bAge, {
      size: 44,
      color: '#FFFFFF',
      bg: C.warnRed,
    });
  }

  ctx.restore();

  if (whipIn > 0.02) {
    drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(56, 214, 255, 0.45)');
  }

  drawViralSubtitle(ctx, localT, [
    { start: 0.0, end: 2.95, words: [{ text: 'Yağ' }, { text: 'sudan hafiftir', accent: '#FFE47A' }, { text: 've karışmaz.' }] },
    { start: 2.95, end: 5.65, words: [{ text: 'Su' }, { text: 'üstte durmaz,', accent: C.cyanWater }, { text: 'yağı deler...' }] },
    { start: 5.65, end: dur + 0.1, words: [{ text: 'Doğrudan' }, { text: 'kızgın dibe çöker!', accent: C.warnRed }] },
  ]);

  drawVignette(ctx, 0.3);
}

// ---------------------------------------------------------------------------
// SHOT 4 (25.44 – 36.65s): EXTREME MACRO — 350°C & 1.700× Steam Explosion!
// ---------------------------------------------------------------------------
function renderShot4Steam1700(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.18));
  const explodeT = 5.95; // exact beat on "...anında buhara dönüşüp hacmini tam 1.700 kat..."
  const expAge = localT - explodeT;

  // Trembling micro-vibrate right before explosion + big blast recoil after!
  const preVib =
    localT > explodeT - 1.3 && localT < explodeT
      ? {
          dx: Math.sin(localT * 95) * 9 * remap(localT, explodeT - 1.3, explodeT),
          dy: Math.cos(localT * 82) * 7 * remap(localT, explodeT - 1.3, explodeT),
        }
      : { dx: 0, dy: 0 };
  const postShk = shakeOffset(expAge, 34, 0.8);

  // Extreme macro zoom-in onto the droplet -> snaps out slightly on ×1.700 expansion!
  let camZoom = lerp(1.05, 1.42, easeInOutCubic(remap(localT, 0, explodeT)));
  if (expAge >= 0) {
    camZoom = lerp(1.42, 1.0, easeOutCubic(remap(expAge, 0, 0.45)));
  }

  ctx.save();
  ctx.translate(W / 2 + preVib.dx + postShk.dx + whipIn * 560, H / 2 + preVib.dy + postShk.dy);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-W / 2, -1040);

  drawMacroScienceBackdrop(ctx, localT, expAge >= 0 ? 1.0 : 0.85);

  // Blazing glowing 350°C metal floor at y = 1170
  const floorG = ctx.createLinearGradient(0, 1165, 0, 1460);
  floorG.addColorStop(0, '#FF9E3D');
  floorG.addColorStop(0.25, '#E33919');
  floorG.addColorStop(1, '#2E1126');
  ctx.fillStyle = floorG;
  ctx.fillRect(-100, 1170, W + 200, 420);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-100, 1170);
  ctx.lineTo(W + 100, 1170);
  ctx.stroke();

  // Top amber oil blanket above the droplet (splits apart when steam blasts upward!)
  const splitGap = expAge >= 0 ? easeOutCubic(remap(expAge, 0, 0.36)) * 520 : 0;
  ctx.fillStyle = 'rgba(244, 185, 54, 0.48)';
  ctx.fillRect(-100, 620, W / 2 - splitGap + 100, 550);
  ctx.fillRect(W / 2 + splitGap, 620, W / 2 - splitGap + 100, 550);

  if (expAge < 0) {
    // Glowing trapped water droplet trembling on the 350°C metal surface!
    const heatP = remap(localT, 0.4, explodeT);
    const r = lerp(74, 92, heatP);
    const dg = ctx.createRadialGradient(W / 2 - 20, 1085, 8, W / 2, 1095, r);
    dg.addColorStop(0, '#FFFFFF');
    dg.addColorStop(0.4, C.cyanWater);
    dg.addColorStop(1, '#0867B8');
    ctx.fillStyle = dg;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(W / 2, 1170 - r * 0.82, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing boiling bubbles forming at contact point
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 6; i++) {
      const bx = W / 2 - 55 + i * 22;
      const by = 1162 - ((localT * 80 + i * 19) % 42) * heatP;
      ctx.beginPath();
      ctx.arc(bx, by, 6 + (i % 3) * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // (Dual temperature readouts are rendered in screen-space below so 100°C / 350°C never clip during 1.42× macro zoom!)
  } else {
    // EXPLOSIVE ×1.700 SUPERHEATED STEAM EXPANSION + ATOMIZED FLAMING OIL DROPLETS!
    const ringP = easeOutCubic(remap(expAge, 0, 0.58));

    // Flash frame
    if (expAge < 0.16) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(1 - expAge / 0.16) * 0.85})`;
      ctx.fillRect(-100, 100, W + 200, H);
    }

    // Expanding cyan-white steam shockwave sphere!
    const steamR = lerp(80, 560, ringP);
    const sg = ctx.createRadialGradient(W / 2, 1090, 20, W / 2, 1090, steamR);
    sg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    sg.addColorStop(0.55, 'rgba(130, 232, 255, 0.72)');
    sg.addColorStop(0.88, 'rgba(56, 214, 255, 0.35)');
    sg.addColorStop(1, 'rgba(56, 214, 255, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(W / 2, 1090, steamR, Math.PI, Math.PI * 2);
    ctx.lineTo(W / 2 + steamR, 1170);
    ctx.lineTo(W / 2 - steamR, 1170);
    ctx.closePath();
    ctx.fill();

    // Crisp outward expansion shock-rings
    [0, 0.12].forEach((off) => {
      const rp = clamp01((expAge - off) / 0.75);
      if (rp > 0 && rp < 1) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - rp) * 0.9})`;
        ctx.lineWidth = 10 * (1 - rp) + 2;
        ctx.beginPath();
        ctx.arc(W / 2, 1130, 90 + rp * 540, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
      }
    });

    // Hundreds of atomized FLAMING OIL micro-droplets blasted upward into Oxygen-rich air!
    for (let i = 0; i < 24; i++) {
      const sp = easeOutCubic(remap(expAge, (i % 5) * 0.03, 1.35 + (i % 4) * 0.2));
      const ang = -Math.PI * 0.94 + (i / 23) * Math.PI * 0.88;
      const dist = 110 + sp * (420 + (i % 4) * 115);
      const ox = W / 2 + Math.cos(ang) * dist;
      const oy = 1120 + Math.sin(ang) * dist;
      const orad = 14 + (i % 3) * 7;

      // Glowing flame halo around each flying oil droplet!
      ctx.fillStyle = 'rgba(255, 115, 30, 0.45)';
      ctx.beginPath();
      ctx.arc(ox, oy, orad * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = i % 2 === 0 ? '#FFF6A6' : C.fireMid;
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ox, oy, orad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // MASSIVE HERO STAT CALLOUT: ×1.700 HACİM ARTIŞI!
    const statPop = easeOutBack(remap(expAge, 0.14, 0.55), 1.6);
    ctx.save();
    ctx.translate(W / 2, 760);
    ctx.scale(statPop, statPop);
    ctx.fillStyle = 'rgba(14, 18, 34, 0.9)';
    ctx.strokeStyle = C.cyanWater;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(-305, -112, 610, 224, 26);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 124px ${FONT_STAMP}`;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 14;
    ctx.strokeText('×1.700', 0, -24);
    ctx.fillStyle = '#FFE45E';
    ctx.fillText('×1.700', 0, -24);

    ctx.font = `900 34px ${FONT_DISPLAY}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('ANINDA BUHAR GENLEŞMESİ!', 0, 66);
    ctx.restore();
  }

  ctx.restore();

  // Screen-space Dual Temperature Readouts (SU: 100°C vs KIZGIN YAĞ: 350°C) — stays 100% inside Instagram Reels safe zone!
  if (expAge < 0) {
    drawHandArrow(ctx, 305, 585, 345, 760, 445, 920, remap(localT, 0.25, 0.7), C.cyanWater);
    drawComicTag(ctx, 'SU KAYNAMA: 100°C', 310, 535, localT - 0.2, {
      size: 32,
      color: '#E6FAFF',
      bg: '#0E6EA3',
    });

    drawHandArrow(ctx, 735, 700, 745, 900, 665, 1095, remap(localT, 2.05, 2.55), '#FF9B3D');
    drawComicTag(ctx, 'KIZGIN YAĞ: 350°C!', 725, 650, localT - 2.0, {
      size: 32,
      color: '#FFF8B8',
      bg: '#C93018',
    });
  }

  if (whipIn > 0.02) {
    drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(255, 185, 45, 0.48)');
  }

  drawViralSubtitle(ctx, localT, [
    { start: 0.0, end: 1.9, words: [{ text: 'Su' }, { text: '100°C’de', accent: C.cyanWater }, { text: 'kaynar...' }] },
    { start: 1.9, end: 4.3, words: [{ text: 'Yanan yağ ise' }, { text: '350°C!', accent: C.warnRed }] },
    { start: 4.3, end: 9.1, words: [{ text: 'Hacmi tam' }, { text: '1.700 KAT', accent: '#FFE45E' }, { text: 'büyür!' }] },
    { start: 9.1, end: dur + 0.1, words: [{ text: 'Yanan yağı' }, { text: 'havaya püskürtür!', accent: C.fireMid }] },
  ]);

  drawVignette(ctx, 0.34);
}

// ---------------------------------------------------------------------------
// SHOT 5 (36.65 – 47.10s): Rapid 3-Rule Action Montage (Gaz_Kokan_Evde Rhythm!)
// Beat A (0..4.10s): Turn off stove knob!
// Beat B (4.10..8.40s): Slide metal lid calmly -> Oxygen cut -> Flame dies!
// Beat C (8.40..10.45s): Quick checklist: Metal Lid / Baking Soda ✓ vs Water ✕!
// ---------------------------------------------------------------------------
function renderShot5ThreeRules(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const beatB = 4.1;
  const beatC = 8.4;

  if (localT < beatB) {
    // --- BEAT A: EXTREME SNAP-ZOOM ONTO STOVE KNOB -> CLICK OFF! ---
    const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.16));
    const turnP = easeOutBack(remap(localT, 2.65, 3.15), 1.4);
    const isOff = localT >= 2.88;
    const zoom = lerp(1.02, 1.22, easeOutCubic(remap(localT, 0.1, beatB)));

    ctx.save();
    ctx.translate(W / 2 + whipIn * 540, H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H / 2);

    // Metallic stove panel close-up backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#272E4E');
    bg.addColorStop(0.5, '#3E4870');
    bg.addColorStop(1, '#1B2038');
    ctx.fillStyle = bg;
    ctx.fillRect(-100, -100, W + 200, H + 200);

    // Giant Stove Control Knob in center
    const kx = W / 2;
    const ky = 910;
    ctx.fillStyle = '#191E30';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(kx, ky, 210, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tick marks: KAPALI (top) vs AÇIK (right-bottom)
    ctx.font = `900 32px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = isOff ? C.emerald : '#95A2C4';
    ctx.fillText('KAPALI (0)', kx, ky - 238);
    ctx.fillStyle = isOff ? '#677194' : C.fireMid;
    ctx.fillText('AÇIK 🔥', kx + 245, ky + 15);

    // Rotating metallic dial
    const dialAng = lerp(Math.PI * 0.48, 0, turnP);
    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(dialAng);
    const kg = ctx.createLinearGradient(-140, -140, 140, 140);
    kg.addColorStop(0, '#E8EFFA');
    kg.addColorStop(0.5, '#8F9BB8');
    kg.addColorStop(1, '#4A5470');
    ctx.fillStyle = kg;
    ctx.beginPath();
    ctx.arc(0, 0, 152, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Raised grip ridge
    ctx.fillStyle = isOff ? C.emerald : C.warnRed;
    ctx.beginPath();
    ctx.roundRect(-24, -138, 48, 276, 20);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Animated red sketch circle + hand-drawn label
    drawRedSketchCircle(ctx, kx, ky, 226, 226, remap(localT, 0.35, 0.85));
    drawComicTag(ctx, '1. OCAĞI KAPAT!', W / 2, 435, localT - 0.18, {
      size: 56,
      color: '#FFFFFF',
      bg: isOff ? '#158A56' : C.warnRed,
    });

    ctx.restore();
    if (whipIn > 0.02) drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(255, 80, 70, 0.42)');
  } else if (localT < beatC) {
    // --- BEAT B: SLIDE HEAVY METAL LID OVER PAN -> OXYGEN CUT -> FIRE DIES! ---
    const bT = localT - beatB;
    const whipIn = 1 - easeOutCubic(remap(bT, 0, 0.16));
    const slideP = easeInOutCubic(remap(bT, 0.55, 2.05));
    const fireLevel = 1 - easeOutCubic(remap(bT, 1.85, 3.1));

    ctx.save();
    ctx.translate(whipIn * -560, 0);

    drawKitchenBackdrop(ctx, localT, fireLevel * 0.9, false);

    // Narrator calmly sliding steel lid horizontally over the pan!
    drawStudioChar(ctx, {
      role: 'narrator',
      x: 215,
      y: 1125,
      scale: 1.02,
      facing: 1,
      t: localT,
      emotion: fireLevel < 0.2 ? 'calm' : 'determined',
      talking: true,
      fireRim: fireLevel * 0.7,
      leftArmAngle: 2.0,
      rightArmAngle: lerp(-0.25, 0.02, slideP),
    });

    // Pan & shrinking flame
    drawFryingPan(ctx, 640, 1175, 1.18);
    drawAnimatedFlame(ctx, 640, 1152, 1.15, 1.2, localT, fireLevel);

    // Gleaming stainless steel lid gliding smoothly across the top of the pan!
    const lidX = lerp(310, 640, slideP);
    const lidY = lerp(1095, 1144, slideP);
    drawSteelLid(ctx, lidX, lidY, lerp(-0.08, 0, slideP), 1.15);

    // Floating O2 Oxygen bubbles bouncing off the closed steel lid!
    if (bT > 1.75) {
      const o2Age = bT - 1.75;
      [485, 640, 795].forEach((ox, idx) => {
        const bounce = Math.abs(Math.sin(o2Age * 4.5 + idx)) * 68;
        const oy = 975 - bounce;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.fillStyle = 'rgba(130, 232, 255, 0.88)';
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = C.ink;
        ctx.font = `900 28px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('O₂', 0, 2);
        ctx.restore();
      });

      drawHandArrow(ctx, 640, 690, 650, 790, 640, 910, remap(o2Age, 0, 0.45), C.emerald);
      drawComicTag(ctx, 'OKSİJEN KESİLDİ ✓', 640, 640, o2Age, {
        size: 46,
        color: '#FFFFFF',
        bg: '#158A56',
      });
    }

    drawComicTag(ctx, '2. METAL KAPAKLA ÖRT!', W / 2, 330, bT - 0.12, {
      size: 50,
      color: '#FFFFFF',
      bg: '#2458A6',
    });

    ctx.restore();
    if (whipIn > 0.02) drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(42, 212, 135, 0.42)');
  } else {
    // --- BEAT C: CRISP SPLIT CHECKLIST — DO ✓ vs DON'T ✕! ---
    const cT = localT - beatC;
    const whipIn = 1 - easeOutCubic(remap(cT, 0, 0.16));

    ctx.save();
    ctx.translate(whipIn * 560, 0);

    drawMacroScienceBackdrop(ctx, localT, 0.2);

    drawComicTag(ctx, 'UNUTMA!', W / 2, 315, cT - 0.08, {
      size: 58,
      color: '#FFE45E',
      bg: '#232852',
    });

    // Top Card: DO ✓ (Emerald)
    const p1 = easeOutBack(remap(cT, 0.12, 0.5), 1.3);
    ctx.save();
    ctx.translate(W / 2, 655);
    ctx.scale(p1, p1);
    ctx.fillStyle = 'rgba(21, 138, 86, 0.92)';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(-410, -135, 820, 270, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 48px ${FONT_DISPLAY}`;
    ctx.fillText('✓ METAL KAPAK / KARBONAT', 0, -28);
    ctx.font = `700 32px ${FONT_DISPLAY}`;
    ctx.fillStyle = '#D1FFE8';
    ctx.fillText('Ocağı kapat · Oksijeni kes · Sakin kal', 0, 52);
    ctx.restore();

    // Bottom Card: DON'T ✕ (Coral Red)
    const p2 = easeOutBack(remap(cT, 0.42, 0.8), 1.3);
    ctx.save();
    ctx.translate(W / 2, 1020);
    ctx.scale(p2, p2);
    ctx.fillStyle = 'rgba(209, 44, 38, 0.94)';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(-410, -135, 820, 270, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 48px ${FONT_DISPLAY}`;
    ctx.fillText('✕ ASLA SU · ASLA TAVAYI TAŞIMA', 0, -28);
    ctx.font = `700 32px ${FONT_DISPLAY}`;
    ctx.fillStyle = '#FFE0DE';
    ctx.fillText('Su 1.700× buhar patlaması yaratır!', 0, 52);
    ctx.restore();

    ctx.restore();
    if (whipIn > 0.02) drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(130, 88, 255, 0.45)');
  }

  drawViralSubtitle(ctx, localT, [
    { start: 0.0, end: 2.38, words: [{ text: 'Yağ yangınında' }, { text: 'SU YOK!', accent: C.warnRed }] },
    { start: 2.38, end: 4.1, words: [{ text: 'Önce' }, { text: 'ocağı kapatıyorsun.', accent: C.emerald }] },
    { start: 4.1, end: 6.7, words: [{ text: 'Metal kapakla' }, { text: 'yavaşça örtüp...' }] },
    { start: 6.7, end: 8.4, words: [{ text: 'Oksijeni' }, { text: 'kesiyorsun!', accent: C.emerald }] },
    { start: 8.4, end: dur + 0.1, words: [{ text: 'Alev' }, { text: 'saniyeler içinde', accent: '#FFE45E' }, { text: 'söner.' }] },
  ]);

  drawVignette(ctx, 0.3);
}

// ---------------------------------------------------------------------------
// SHOT 6 (47.10 – 54.34s): Cinematic 3-Beat Finale (Gaz_Kokan_Evde Ending!)
// Beat 1 (0.00..3.25s): Close-up on covered cooling pan + hand pulling back ("Kapağı sakın açma!")
// Beat 2 (3.25..5.65s): Whip-pan to Mert dramatic close-up -> sheepish glance & smooth glass set-down!
// Beat 3 (5.65..7.24s): Foreground untouched water glass + calm moonlit kitchen + knowing wink & cinema settle!
// ---------------------------------------------------------------------------
function renderShot6CalmFinale(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  _state: RenderState
) {
  const beat2 = 3.25;
  const setDownDone = 5.15; // exact moment glass touches counter ("tink!")

  if (localT < beat2) {
    // --- BEAT 1: EXTREME CLOSE-UP ON COVERED COOLING PAN ("Tava soğuyana kadar kapağı sakın açma.") ---
    const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.18));
    const zoom = lerp(1.36, 1.52, easeInOutCubic(remap(localT, 0, beat2)));

    ctx.save();
    ctx.translate(W / 2 + whipIn * -540, H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-565, -1085);

    drawKitchenBackdrop(ctx, localT, 0.0, false);

    // Covered pan centered cleanly in close-up
    drawFryingPan(ctx, 565, 1182, 1.15);
    drawSteelLid(ctx, 565, 1146, 0, 1.14);

    // Soft translucent cooling steam wisps curling smoothly off the lid edge
    ctx.strokeStyle = 'rgba(220, 238, 255, 0.34)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const sy = 1090 - ((localT * 46 + i * 48) % 150);
      const sx = 500 + i * 44 + Math.sin(localT * 2.8 + i) * 12;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + 14, sy - 24, sx - 8, sy - 50);
      ctx.stroke();
    }

    // Subtle tempting hand reaching slightly toward the lid handle then retreating on "sakın açma!"
    const reachIn = easeOutCubic(remap(localT, 0.45, 1.45));
    const pullBack = easeInOutCubic(remap(localT, 1.65, 2.35));
    const reachAmt = reachIn * (1 - pullBack);
    if (reachAmt > 0.01) {
      const hx = lerp(825, 635, reachAmt);
      const hy = lerp(990, 1085, reachAmt);
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(920, 930);
      ctx.quadraticCurveTo(790, 960, hx, hy);
      ctx.stroke();
      ctx.fillStyle = C.white;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(hx, hy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Red sketch warning circle around lid handle + cooling thermometer readout!
    if (localT > 1.45) {
      const wAge = localT - 1.45;
      drawRedSketchCircle(ctx, 565, 1110, 68, 48, remap(wAge, 0, 0.35));
      drawHandArrow(ctx, 565, 925, 575, 995, 565, 1052, remap(wAge, 0.08, 0.42), '#FFE0DE');
      drawComicTag(ctx, 'KAPAĞI AÇMA!', 565, 882, wAge, {
        size: 42,
        color: '#FFFFFF',
        bg: C.warnRed,
        angle: -0.02,
      });
    } else {
      const tempVal = Math.round(lerp(340, 190, easeOutCubic(remap(localT, 0.1, 1.45))));
      drawComicTag(ctx, `SOĞUYOR · ${tempVal}°C`, 565, 882, localT - 0.15, {
        size: 38,
        color: '#E6FAFF',
        bg: '#274C8C',
      });
    }

    ctx.restore();
    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(84, 175, 255, 0.42)');
    }
  } else {
    // --- BEAT 2 & 3: WHIP-PAN TO MERT CLOSE-UP -> SMOOTH GLASS SET-DOWN -> CINEMATIC PULL-BACK! ---
    const bT = localT - beat2; // 0 .. ~4.0s
    const whipIn = 1 - easeOutCubic(remap(bT, 0, 0.16));

    // Smooth camera choreography:
    // 0.0..1.7s: Intimate close-up on Mert's sheepish face & hand holding water glass
    // 1.7..3.1s: Smooth glide down & pull-out to frame the glass settling cleanly on the foreground counter + Narrator's calm nod!
    const pullOut = easeInOutCubic(remap(bT, 1.55, 2.95));
    const camZoom = lerp(1.48, 1.04, pullOut);
    const camX = lerp(375, 540, pullOut);
    const camY = lerp(1005, 1065, pullOut);

    ctx.save();
    ctx.translate(W / 2 + whipIn * 540, H / 2);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-camX, -camY);

    drawKitchenBackdrop(ctx, localT, 0.0, false);

    // Background covered pan resting peacefully on the dark stove (right-center)
    drawFryingPan(ctx, 645, 1185, 0.96);
    drawSteelLid(ctx, 645, 1154, 0, 0.96);

    // Faint cooling wisp
    ctx.strokeStyle = 'rgba(220, 238, 255, 0.22)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const wy = 1110 - ((localT * 32) % 90);
    ctx.beginPath();
    ctx.moveTo(645, wy);
    ctx.quadraticCurveTo(656, wy - 20, 638, wy - 42);
    ctx.stroke();

    // Narrator standing calmly in the background-right giving a subtle knowing wink!
    drawStudioChar(ctx, {
      role: 'narrator',
      x: 825,
      y: 1120,
      scale: 0.98,
      facing: -1,
      t: localT,
      emotion: bT > 2.25 ? 'wink' : 'calm',
      talking: false,
      fireRim: 0,
      leftArmAngle: 2.08,
      rightArmAngle: 1.08,
    });

    // Foreground Mert standing cleanly BEHIND the foreground kitchen island/countertop!
    // Smooth, physically connected lowering of the water glass directly onto the countertop surface (y = 1230)!
    const lowerP = easeInOutCubic(remap(bT, 0.65, setDownDone - beat2)); // 0.65 -> 1.90s
    const releaseP = easeOutCubic(remap(bT, setDownDone - beat2 + 0.08, setDownDone - beat2 + 0.65));

    // Mert torso + head drawn cleanly behind the foreground counter bar
    drawStudioChar(ctx, {
      role: 'mert',
      x: 345,
      y: 1140,
      scale: 1.12,
      facing: 1,
      t: localT,
      emotion: bT < 1.9 ? 'sheepish' : 'calm',
      talking: false,
      fireRim: 0,
      leftArmAngle: 2.08,
      rightArmAngle: lerp(0.12, 1.12, releaseP),
      holdingGlass: 'none',
      hideFrontArm: true, // front arm + glass rendered cleanly in foreground over the countertop ledge
    });

    // Subtle comic sweat-drop rolling down Mert's cheek during his sheepish realization!
    if (bT > 0.25 && bT < 2.2) {
      const sdP = remap(bT, 0.25, 2.2);
      const sdx = 290;
      const sdy = lerp(975, 1025, sdP);
      ctx.save();
      ctx.globalAlpha = Math.sin(sdP * Math.PI);
      ctx.fillStyle = C.cyanWater;
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sdx, sdy - 14);
      ctx.quadraticCurveTo(sdx + 11, sdy + 4, sdx, sdy + 12);
      ctx.quadraticCurveTo(sdx - 11, sdy + 4, sdx, sdy - 14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Crisp Foreground Countertop Ledge (y = 1245) so setting the glass down feels tactile & grounded!
    const counterY = 1246;
    ctx.fillStyle = '#5D688E';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 7;
    ctx.fillRect(-100, counterY, W + 200, 34);
    ctx.strokeRect(-100, counterY, W + 200, 34);
    ctx.fillStyle = '#222840';
    ctx.fillRect(-100, counterY + 34, W + 200, 560);
    ctx.strokeRect(-100, counterY + 34, W + 200, 560);

    // Subtle polished counter specular streak
    ctx.fillStyle = 'rgba(200, 222, 255, 0.16)';
    ctx.fillRect(-100, counterY + 4, W + 200, 9);

    // Physically linked glass position gliding smoothly down onto counterY - 34 (y = 1212)!
    const glassX = lerp(495, 520, lowerP);
    const glassY = lerp(1098, counterY - 34, lowerP);
    const glassTilt = lerp(-0.1, 0, lowerP);

    // Subtle slosh wobble & contact shadow right as the glass lands on the counter!
    const landAge = bT - (setDownDone - beat2);
    const landShadowAlpha = lerp(0.08, 0.42, easeOutCubic(lowerP));
    ctx.fillStyle = `rgba(8, 10, 22, ${landShadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(glassX, counterY + 4, lerp(14, 30, lowerP), 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mert's reaching right arm smoothly guiding the glass down, then gently retracting once placed!
    const mertBreath = Math.sin(localT * 2.8 + 1.4) * 3.5;
    const shoulderX = 345 + 54 * 1.12;
    const shoulderY = 1140 + mertBreath + 18 * 1.12;
    const handX = lerp(glassX - 18, 435, releaseP);
    const handY = lerp(glassY + 2, 1218, releaseP);
    const elbowX = (shoulderX + handX) * 0.5 - 12;
    const elbowY = (shoulderY + handY) * 0.5 + 24;

    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 14.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.quadraticCurveTo(elbowX, elbowY, handX, handY);
    ctx.stroke();
    ctx.fillStyle = C.white;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(handX, handY, 12.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Draw the water glass itself with tiny post-touch micro-settle!
    const microTilt =
      landAge >= 0 && landAge < 0.45
        ? Math.sin(landAge * 36) * 0.035 * (1 - landAge / 0.45)
        : 0;
    drawWaterGlass(ctx, glassX, glassY, glassTilt + microTilt, 0.88);

    // Subtle crisp comic contact ripple ring right when the glass clinks onto the counter!
    if (landAge >= 0 && landAge < 0.65) {
      const rp = easeOutCubic(landAge / 0.65);
      ctx.save();
      ctx.globalAlpha = (1 - rp) * 0.8;
      ctx.strokeStyle = '#C8F6FF';
      ctx.lineWidth = 5 * (1 - rp) + 1.5;
      ctx.beginPath();
      ctx.ellipse(glassX, counterY + 3, 24 + rp * 54, 6 + rp * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(84, 175, 255, 0.42)');
    }
  }

  // Exact karaoke subtitles synced 100% to Orhan's spoken words (zero mismatch!)
  drawViralSubtitle(ctx, localT, [
    { start: 0.0, end: 1.75, words: [{ text: 'Tava tamamen' }, { text: 'soğuyana kadar', accent: C.cyanWater }] },
    { start: 1.75, end: 3.25, words: [{ text: 'kapağı' }, { text: 'SAKIN AÇMA!', accent: C.warnRed }] },
    { start: 3.25, end: 4.85, words: [{ text: 'Mert', accent: '#FFE45E' }, { text: 'bu sefer' }, { text: 'su bardağını...' }] },
    { start: 4.85, end: dur + 0.1, words: [{ text: 'sessizce' }, { text: 'tezgâha bırakıyor.', accent: C.cyanWater }] },
  ]);

  // Subtle sleek cinema letterbox bars & smooth twilight fade-down in the final 1.1s!
  const endP = easeInOutCubic(remap(localT, dur - 1.25, dur));
  const barH = endP * 48;
  if (barH > 0.5) {
    ctx.fillStyle = '#0B0E1A';
    ctx.fillRect(0, 0, W, barH);
    ctx.fillRect(0, H - barH, W, barH);
  }

  const rem = Math.max(0, dur - localT);
  const settle = rem < 0.55 ? (1 - rem / 0.55) * 0.34 : 0;
  drawVignette(ctx, 0.28 + settle);
  if (settle > 0.01) {
    ctx.fillStyle = `rgba(11, 14, 26, ${settle})`;
    ctx.fillRect(0, 0, W, H);
  }
}

// ---------------------------------------------------------------------------
// Public Dispatcher
// ---------------------------------------------------------------------------
export function renderOilfireShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  dur: number,
  state: RenderState
): boolean {
  switch (shot.kind) {
    case 'oil_pan_grab_hook':
      renderShot1PanGrab(ctx, localT, dur);
      return true;
    case 'oil_fireball_sim':
      renderShot2Fireball(ctx, localT, dur);
      return true;
    case 'oil_density_cutaway':
      renderShot3DensityCutaway(ctx, localT, dur);
      return true;
    case 'oil_steam_1700_macro':
      renderShot4Steam1700(ctx, localT, dur);
      return true;
    case 'oil_three_rules_rapid':
      renderShot5ThreeRules(ctx, localT, dur);
      return true;
    case 'oil_calm_finale':
      renderShot6CalmFinale(ctx, localT, dur, state);
      return true;
    default:
      return false;
  }
}
