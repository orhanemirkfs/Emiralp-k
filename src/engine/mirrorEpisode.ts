import { PALETTE, ShotSpec, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';
import {
  clamp01,
  drawChar,
  drawFittedText,
  drawLocationTag,
  drawPopLabel,
  drawRubberStamp,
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
import { drawBrainIcon } from './woodpeckerArt';
import type { RenderState } from './animationEngine';

function dampedShake(age: number, amp = 16, dur = 0.32): { dx: number; dy: number } {
  if (age < 0 || age > dur) return { dx: 0, dy: 0 };
  const decay = Math.pow(1 - age / dur, 2);
  return {
    dx: Math.sin(age * 68) * amp * decay,
    dy: Math.cos(age * 54) * amp * 0.72 * decay,
  };
}

/**
 * Pure-vector smiling friend (100% vector — Mode 1 image head is strictly oriwood only!)
 */
function drawVectorFriend(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    scale: number;
    shirtColor: string;
    hairStyle: 'short' | 'wavy' | 'curly';
    facing?: number;
    t: number;
    thumbsUp?: boolean;
    waving?: boolean;
  }
) {
  const { x, y, scale, shirtColor, hairStyle, t, thumbsUp = false, waving = false } = opts;
  const facing = opts.facing ?? 1;
  const bob = Math.sin(t * 3.8 + x * 0.01) * 4;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale * facing, scale);

  // Legs
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, 42);
  ctx.lineTo(-24, 124);
  ctx.moveTo(18, 42);
  ctx.lineTo(24, 124);
  ctx.stroke();

  // Shoes
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.ellipse(-20, 128, 16, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(28, 128, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shirt torso
  ctx.fillStyle = shirtColor;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-34, -42, 68, 90, 22);
  ctx.fill();
  ctx.stroke();

  // Arms
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 9;
  ctx.beginPath();
  // Back arm
  ctx.moveTo(-30, -24);
  ctx.quadraticCurveTo(-56, 8, -42, 34);
  // Front arm (thumbs-up / wave / relaxed)
  ctx.moveTo(30, -24);
  if (thumbsUp) {
    ctx.quadraticCurveTo(64, -18, 72, -48);
  } else if (waving) {
    const wave = Math.sin(t * 10) * 14;
    ctx.quadraticCurveTo(64, -46, 74 + wave, -88);
  } else {
    ctx.quadraticCurveTo(54, 10, 42, 34);
  }
  ctx.stroke();

  if (thumbsUp) {
    ctx.fillStyle = PALETTE.skin;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(74, -52, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(69, -74, 10, 20, 5);
    ctx.fill();
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = PALETTE.skin;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, -84, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair
  ctx.fillStyle = PALETTE.ink;
  if (hairStyle === 'short') {
    ctx.beginPath();
    ctx.arc(0, -90, 43, Math.PI * 1.04, Math.PI * 1.98);
    ctx.quadraticCurveTo(10, -112, -38, -94);
    ctx.closePath();
    ctx.fill();
  } else if (hairStyle === 'wavy') {
    ctx.beginPath();
    ctx.arc(0, -88, 46, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-36, -64, 13, 28, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 15, -120 + Math.abs(i) * 5, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Happy eyes & smile
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(10, -86, 4.5, 0, Math.PI * 2);
  ctx.arc(28, -86, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(18, -74, 12, 0.15, Math.PI - 0.15);
  ctx.stroke();

  ctx.restore();
}

/**
 * Pure-vector asymmetric schematic face used on the chalkboard optics diagram
 * (clearly shows Left-vs-Right asymmetry: amber hair swoosh + coral freckle + raised brow)
 */
function drawAsymmetricSchematicFace(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  flipped: boolean,
  label: string
) {
  ctx.save();
  ctx.translate(x, y);

  ctx.save();
  if (flipped) ctx.scale(-1, 1);

  // Face oval
  ctx.fillStyle = PALETTE.paper;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.88, radius, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Asymmetric amber hair swoop clearly on the LEFT side (flips to RIGHT in mirror!)
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(-radius * 0.85, -radius * 0.35);
  ctx.quadraticCurveTo(-radius * 0.55, -radius * 1.25, radius * 0.52, -radius * 0.86);
  ctx.quadraticCurveTo(radius * 0.12, -radius * 0.42, -radius * 0.85, -radius * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Distinct eyes (left brow arched higher)
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-radius * 0.3, -radius * 0.1, 7, 0, Math.PI * 2);
  ctx.arc(radius * 0.3, -radius * 0.06, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-radius * 0.48, -radius * 0.32);
  ctx.quadraticCurveTo(-radius * 0.3, -radius * 0.45, -radius * 0.12, -radius * 0.3);
  ctx.moveTo(radius * 0.14, -radius * 0.24);
  ctx.lineTo(radius * 0.46, -radius * 0.22);
  ctx.stroke();

  // Slight asymmetric smirk
  ctx.beginPath();
  ctx.moveTo(-radius * 0.26, radius * 0.32);
  ctx.quadraticCurveTo(radius * 0.08, radius * 0.44, radius * 0.34, radius * 0.22);
  ctx.stroke();

  // Vivid coral mole / cheek marker on LEFT cheek (makes mirror-flip unmistakable!)
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.arc(-radius * 0.46, radius * 0.16, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.restore();

  // Side tag underneath (unflipped so text is always crisp & readable!)
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.roundRect(-124, radius + 24, 248, 52, 12);
  ctx.fill();
  ctx.fillStyle = flipped ? PALETTE.turquoiseLight : PALETTE.amber;
  ctx.font = `900 26px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, radius + 51);

  ctx.restore();
}

/**
 * Pure-vector bust portrait centered at (cx, cy), normalized to fit comfortably
 * inside any mirror, phone viewfinder, or Polaroid frame with zero clipping!
 * (Keeps the user's photo strictly for oriwood the host outside frames.)
 */
function drawFramedVectorPortrait(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  frameSize: number,
  t: number,
  opts?: {
    flipped?: boolean;
    mood?: 'confident' | 'shocked' | 'curious';
    shirtColor?: string;
  }
) {
  const mood = opts?.mood ?? 'confident';
  const shirtColor = opts?.shirtColor ?? PALETTE.cobalt;
  const s = frameSize / 260;
  const bob = Math.sin(t * 3.6) * 2.5;

  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(s, s);
  if (opts?.flipped) {
    ctx.scale(-1, 1);
  }

  // Shoulders & hoodie/tee bust (fits cleanly in lower half: y = +44..+122)
  ctx.fillStyle = shirtColor;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-88, 124);
  ctx.quadraticCurveTo(-86, 56, -24, 48);
  ctx.lineTo(24, 48);
  ctx.quadraticCurveTo(86, 56, 88, 124);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp white crew collar
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.ellipse(0, 52, 26, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Neck
  ctx.fillStyle = PALETTE.skinShadow;
  ctx.beginPath();
  ctx.roundRect(-16, 20, 32, 34, 10);
  ctx.fill();
  ctx.stroke();

  // Ears
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath();
  ctx.ellipse(-64, -18, 11, 17, -0.1, 0, Math.PI * 2);
  ctx.ellipse(64, -18, 11, 17, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head oval (centered well inside top-middle: y = -94..+34)
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath();
  ctx.ellipse(0, -26, 62, 70, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft warm blush cheeks
  ctx.fillStyle = 'rgba(217, 72, 59, 0.16)';
  ctx.beginPath();
  ctx.ellipse(-34, -4, 12, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(34, -4, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Asymmetric dark-chestnut swept hair (clearly parted on the LEFT so horizontal flip is obvious!)
  ctx.fillStyle = '#2B2420';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-64, -36);
  ctx.bezierCurveTo(-72, -96, -24, -118, 22, -108);
  ctx.bezierCurveTo(64, -100, 74, -66, 62, -32);
  ctx.quadraticCurveTo(42, -56, 20, -68);
  // Swept bang swooping sharply across forehead toward the right
  ctx.quadraticCurveTo(-18, -42, -64, -36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Small amber hair highlight tuft on left side
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.ellipse(-28, -88, 18, 7, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Distinct tiny beauty mark / freckle on LEFT cheek (makes mirror flip unmistakable!)
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-36, 8, 3.8, 0, Math.PI * 2);
  ctx.fill();

  // Expressive Eyes, Brows & Mouth per mood!
  if (mood === 'confident') {
    // Cool, bright eyes with sparkle dots
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.ellipse(-22, -22, 6.5, 8.5, 0, 0, Math.PI * 2);
    ctx.ellipse(22, -22, 6.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    ctx.arc(-20, -25, 2.5, 0, Math.PI * 2);
    ctx.arc(24, -25, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Confident slightly arched left brow
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, -40);
    ctx.quadraticCurveTo(-22, -48, -10, -40);
    ctx.moveTo(10, -39);
    ctx.quadraticCurveTo(22, -44, 36, -39);
    ctx.stroke();

    // Warm charming smile
    ctx.beginPath();
    ctx.moveTo(-18, 10);
    ctx.quadraticCurveTo(2, 26, 22, 8);
    ctx.stroke();
  } else if (mood === 'shocked') {
    // Wide hilarious uneven eyes (photo shock!)
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(-23, -22, 13, 0, Math.PI * 2);
    ctx.arc(23, -19, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(-22, -22, 4.2, 0, Math.PI * 2);
    ctx.arc(23, -19, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // High shocked uneven eyebrows
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-38, -46);
    ctx.quadraticCurveTo(-22, -56, -8, -44);
    ctx.moveTo(10, -39);
    ctx.lineTo(36, -45);
    ctx.stroke();

    // Wavy awkward "uhh?!" squiggle mouth
    ctx.beginPath();
    ctx.moveTo(-20, 14);
    ctx.quadraticCurveTo(-10, 4, 0, 14);
    ctx.quadraticCurveTo(10, 24, 20, 12);
    ctx.stroke();
  } else {
    // Curious / relieved expression
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(-22, -22, 6, 0, Math.PI * 2);
    ctx.arc(22, -22, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, -40);
    ctx.lineTo(-10, -37);
    ctx.moveTo(10, -41);
    ctx.quadraticCurveTo(22, -49, 36, -41);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.quadraticCurveTo(0, 10, 16, 15);
    ctx.stroke();
  }

  ctx.restore();
}

function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.34;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// SHOT 1 (0.00 -> 2.45s): 0.00s EXPLOSIVE HOOK — AYNA vs KAMERA!
// Engineered for 70%+ Viewed-vs-Swiped-Away: zero empty frame 0, instant flash + giant hook!
// ---------------------------------------------------------------------------
function renderMirrorShockHook(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const flashAge = localT - 0.14;
  const shake = dampedShake(flashAge, 16, 0.3);
  const splitY = 945;

  ctx.save();
  ctx.translate(shake.dx, shake.dy);

  // TOP HALF: Gleaming turquoise-paper AYNA zone (looks 10/10!)
  ctx.fillStyle = '#D7F4F6';
  ctx.fillRect(-40, -40, VIDEO_WIDTH + 80, splitY + 50);

  // Soft spinning sunburst behind mirror
  ctx.save();
  ctx.translate(465, 560);
  ctx.fillStyle = 'rgba(20, 184, 196, 0.14)';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + localT * 0.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 650, Math.sin(a) * 650);
    ctx.lineTo(Math.cos(a + 0.13) * 650, Math.sin(a + 0.13) * 650);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Ornate round vanity mirror frame
  ctx.save();
  ctx.translate(465, 620);
  ctx.fillStyle = PALETTE.amber;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 232, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#EDFDFE';
  ctx.beginPath();
  ctx.arc(0, 0, 206, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Clip portrait inside mirror
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 202, 0, Math.PI * 2);
  ctx.clip();

  // Glass diagonal reflection glare
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.moveTo(-210, -80);
  ctx.lineTo(120, -240);
  ctx.lineTo(190, -170);
  ctx.lineTo(-140, 20);
  ctx.closePath();
  ctx.fill();

  drawFramedVectorPortrait(ctx, 0, 22, 315, localT, {
    flipped: false,
    mood: 'confident',
    shirtColor: PALETTE.turquoise,
  });
  ctx.restore();

  // Sparkles around mirror
  const spPulse = 0.88 + Math.sin(localT * 10) * 0.16;
  drawSparkle(ctx, -238, -118, 28 * spPulse, PALETTE.amber);
  drawSparkle(ctx, 240, -135, 34 * spPulse, PALETTE.turquoise);
  drawSparkle(ctx, 224, 98, 22 * spPulse, PALETTE.amber);
  ctx.restore();

  // Top badge: AYNA · 10/10 (already visible from frame 0!)
  ctx.save();
  ctx.translate(465, 315);
  ctx.fillStyle = PALETTE.turquoise;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-210, -40, 420, 80, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.white;
  ctx.font = `900 40px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AYNADA: 10 / 10 ✓', 0, 2);
  ctx.restore();

  // BOTTOM HALF: Warm coral-alert KAMERA zone
  ctx.fillStyle = '#F7D2C6';
  ctx.fillRect(-40, splitY, VIDEO_WIDTH + 80, VIDEO_HEIGHT - splitY + 80);

  // Subtle alert stripes
  ctx.save();
  ctx.fillStyle = 'rgba(217, 72, 59, 0.08)';
  for (let x = -200; x < VIDEO_WIDTH + 200; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, splitY);
    ctx.lineTo(x + 42, splitY);
    ctx.lineTo(x - 120, VIDEO_HEIGHT);
    ctx.lineTo(x - 162, VIDEO_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Smartphone camera card tilted slightly with red viewfinder corners
  const phoneZoom = lerp(0.95, 1.03, easeOutCubic(remap(localT, 0, dur)));
  ctx.save();
  ctx.translate(465, 1340);
  ctx.rotate(-0.04 + Math.sin(localT * 7) * 0.015);
  ctx.scale(phoneZoom, phoneZoom);

  // Phone shell
  ctx.fillStyle = PALETTE.charcoal;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(-248, -222, 496, 444, 34);
  ctx.fill();
  ctx.stroke();

  // Inner viewfinder screen
  ctx.fillStyle = '#F6ECD8';
  ctx.beginPath();
  ctx.roundRect(-220, -194, 440, 388, 22);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-220, -194, 440, 388, 22);
  ctx.clip();

  // Horizontally flipped pure-vector portrait fitted cleanly inside camera viewfinder!
  drawFramedVectorPortrait(ctx, 0, 22, 295, localT, {
    flipped: true,
    mood: 'shocked',
    shirtColor: PALETTE.turquoise,
  });

  // Comic sweat drops & crooked shock marks around flipped face!
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = -0.8 + i * 0.55;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 145, -45 + Math.sin(a) * 105);
    ctx.lineTo(Math.cos(a) * 185, -45 + Math.sin(a) * 135);
    ctx.stroke();
  }
  // Blue cartoon sweat drop
  ctx.fillStyle = PALETTE.turquoiseLight;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(132, -110);
  ctx.quadraticCurveTo(154, -76, 132, -62);
  ctx.quadraticCurveTo(110, -76, 132, -110);
  ctx.fill();
  ctx.stroke();

  // Camera viewfinder red brackets
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 7;
  const br = 188;
  const bh = 160;
  const bl = 36;
  ctx.beginPath();
  ctx.moveTo(-br, -bh + bl);
  ctx.lineTo(-br, -bh);
  ctx.lineTo(-br + bl, -bh);
  ctx.moveTo(br - bl, -bh);
  ctx.lineTo(br, -bh);
  ctx.lineTo(br, -bh + bl);
  ctx.moveTo(-br, bh - bl);
  ctx.lineTo(-br, bh);
  ctx.lineTo(-br + bl, bh);
  ctx.moveTo(br - bl, bh);
  ctx.lineTo(br, bh);
  ctx.lineTo(br, bh - bl);
  ctx.stroke();

  // REC dot
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.arc(-166, -138, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `900 22px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('KAMERA · 1×', -148, -130);

  ctx.restore();
  ctx.restore();

  // Jagged lightning divider at center seam
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, splitY);
  for (let x = 60; x <= VIDEO_WIDTH + 20; x += 85) {
    ctx.lineTo(x, splitY + ((x / 85) % 2 === 0 ? -16 : 16));
  }
  ctx.stroke();

  // GIANT CENTER HOOK BANNER — visible at 0.00s (springs from 0.88 -> 1.0 immediately!)
  const hookScale = lerp(0.88, 1.0, easeOutBack(remap(localT, 0, 0.24), 1.8));
  ctx.save();
  ctx.translate(468, splitY);
  ctx.scale(hookScale, hookScale);
  ctx.fillStyle = PALETTE.ink;
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.roundRect(-396, -86, 792, 172, 24);
  ctx.fill();
  ctx.stroke();

  drawFittedText(
    ctx,
    'FOTOĞRAFTA NEDEN ÇİRKİN?',
    0,
    -10,
    730,
    '900',
    64,
    FONT_DISPLAY,
    PALETTE.amber,
    undefined,
    'center',
    1
  );
  drawFittedText(
    ctx,
    'AYNADA İYİ · KAMERADA ŞOK!',
    0,
    48,
    680,
    '900',
    30,
    FONT_MONO,
    PALETTE.white,
    undefined,
    'center',
    1
  );
  ctx.restore();

  // Bright brief camera flash pop at 0.14s (stops scrolling thumbs!)
  if (flashAge >= 0 && flashAge < 0.22) {
    const fa = (1 - flashAge / 0.22) * 0.65;
    ctx.fillStyle = `rgba(255, 255, 255, ${fa})`;
    ctx.fillRect(-40, -40, VIDEO_WIDTH + 80, VIDEO_HEIGHT + 80);
  }

  ctx.restore();
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 2 (2.45 -> 7.05s): Mirror Confidence -> Friend Opens Camera -> FLASH!
// ---------------------------------------------------------------------------
function renderMirrorVsCameraSnap(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const flashT = dur * 0.54; // lands right on "biri kamerayı açtığı an"
  const flashAge = localT - flashT;
  const shake = dampedShake(flashAge, 20, 0.34);

  ctx.save();
  ctx.translate(shake.dx, shake.dy);

  // Warm cozy room wallpaper backdrop
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(-40, -40, VIDEO_WIDTH + 80, VIDEO_HEIGHT + 80);

  // Subtle vertical wallpaper stripes
  ctx.fillStyle = 'rgba(20, 184, 196, 0.06)';
  for (let x = 0; x < VIDEO_WIDTH; x += 84) {
    ctx.fillRect(x, 0, 42, VIDEO_HEIGHT);
  }

  // Wood shelf / floor strip
  ctx.fillStyle = PALETTE.paperDark;
  ctx.fillRect(0, 1490, VIDEO_WIDTH, 440);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-20, 1490);
  ctx.lineTo(VIDEO_WIDTH + 20, 1490);
  ctx.stroke();

  drawLocationTag(ctx, 'AYNA vs ARKA KAMERA', localT, 252);

  // Tall bedroom/studio mirror mounted on left-center wall
  ctx.save();
  ctx.translate(310, 745);
  ctx.fillStyle = PALETTE.woodLight;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(-206, -320, 412, 640, 210);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#E5FAFB';
  ctx.beginPath();
  ctx.roundRect(-182, -296, 364, 592, 188);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-180, -294, 360, 588, 186);
  ctx.clip();

  // Diagonal shimmer
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.moveTo(-220, -100);
  ctx.lineTo(140, -320);
  ctx.lineTo(220, -240);
  ctx.lineTo(-140, 20);
  ctx.closePath();
  ctx.fill();

  drawFramedVectorPortrait(ctx, 0, 12, 305, localT, {
    flipped: false,
    mood: flashAge >= 0 ? 'shocked' : 'confident',
    shirtColor: PALETTE.turquoise,
  });
  ctx.restore();

  if (flashAge < 0) {
    drawSparkle(ctx, -195, -245, 28, PALETTE.amber);
    drawSparkle(ctx, 198, -210, 34, PALETTE.turquoise);
  }
  ctx.restore();

  // oriwood standing in foreground lower-left looking toward mirror / reacting to camera
  drawChar(ctx, {
    x: 245,
    y: 1505,
    scale: 1.02,
    t: localT,
    face: flashAge >= 0 ? 0.65 : -0.25,
    pose: flashAge >= 0 ? 'shocked' : 'confident',
    emotion: flashAge >= 0 ? 'shocked' : 'confident',
    imageHead: true,
    headCanvas: state.headCanvas,
    showMissingPlaceholder: !state.isExporting,
  });

  if (flashAge < 0) {
    drawPopLabel(ctx, 'AYNADA GAYET İYİ!', 580, 445, localT - 0.25, {
      fill: PALETTE.turquoise,
      size: 54,
      maxW: 520,
    });
  }

  // Friend's hand + smartphone swooping in from right right before flashT!
  const camEnter = easeOutBack(remap(localT, flashT - 0.65, flashT - 0.08), 1.35);
  if (camEnter > 0.01) {
    ctx.save();
    ctx.translate(lerp(1160, 720, camEnter), 860);
    ctx.rotate(lerp(0.32, -0.06, camEnter));

    // Vector arm/hand holding phone
    ctx.fillStyle = PALETTE.skin;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(10, 165, 92, 260, 42);
    ctx.fill();
    ctx.stroke();

    // Phone body (rear camera facing left!)
    ctx.fillStyle = PALETTE.charcoal;
    ctx.beginPath();
    ctx.roundRect(-125, -220, 250, 420, 32);
    ctx.fill();
    ctx.stroke();

    // Camera bump + dual lenses
    ctx.fillStyle = '#111418';
    ctx.beginPath();
    ctx.roundRect(-100, -195, 118, 126, 22);
    ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-66, -158, 22, 0, Math.PI * 2);
    ctx.arc(-66, -104, 22, 0, Math.PI * 2);
    ctx.stroke();

    // Flash LED glowing bright white-amber!
    ctx.fillStyle = flashAge >= -0.04 && flashAge < 0.35 ? '#FFFFFF' : PALETTE.amber;
    ctx.beginPath();
    ctx.arc(-14, -132, 13, 0, Math.PI * 2);
    ctx.fill();

    // Expanding starburst flash right on camera shutter!
    if (flashAge >= 0 && flashAge < 0.32) {
      const fp = flashAge / 0.32;
      drawSparkle(ctx, -14, -132, 160 * (1 - fp * 0.5), '#FFFFFF');
    }
    ctx.restore();
  }

  // Polaroid photo popping out center-right after flash!
  if (flashAge >= 0.06) {
    const polP = easeOutBack(remap(flashAge, 0.06, 0.48), 1.65);
    ctx.save();
    ctx.translate(615, 1180);
    ctx.rotate(0.08);
    ctx.scale(polP, polP);

    // Shadow
    ctx.fillStyle = 'rgba(20, 25, 31, 0.22)';
    ctx.beginPath();
    ctx.roundRect(-182, -214, 384, 456, 16);
    ctx.fill();

    // White Polaroid frame
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(-192, -226, 384, 456, 14);
    ctx.fill();
    ctx.stroke();

    // Inner photo area (flipped portrait!)
    ctx.fillStyle = '#F7D2C6';
    ctx.fillRect(-164, -198, 328, 324);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-164, -198, 328, 324);
    ctx.clip();
    drawFramedVectorPortrait(ctx, 0, -24, 255, localT, {
      flipped: true,
      mood: 'shocked',
      shirtColor: PALETTE.turquoise,
    });
    ctx.restore();

    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.strokeRect(-164, -198, 328, 324);

    // Caption on Polaroid bottom strip
    ctx.fillStyle = PALETTE.coral;
    ctx.font = `900 38px ${FONT_HAND}`;
    ctx.textAlign = 'center';
    ctx.fillText('BU KİM?! 😱', 0, 185);
    ctx.restore();

    drawPopLabel(ctx, 'GARİP Mİ DURUYOR?!', 500, 445, flashAge - 0.08, {
      fill: PALETTE.coralLight,
      size: 58,
      maxW: 720,
    });
  }

  // Camera white flash wash
  if (flashAge >= 0 && flashAge < 0.24) {
    ctx.fillStyle = `rgba(255, 255, 255, ${(1 - flashAge / 0.24) * 0.85})`;
    ctx.fillRect(-40, -40, VIDEO_WIDTH + 80, VIDEO_HEIGHT + 80);
  }

  ctx.restore();
  drawVignette(ctx, 0.26);
}

// ---------------------------------------------------------------------------
// SHOT 3 (7.05 -> 10.35s): "Sorun sende değil, tamamen beyninin bir hilesi."
// ---------------------------------------------------------------------------
function renderMirrorBrainTrick(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const beat2T = dur * 0.42; // "tamamen beyninin bir hilesi"
  const stampAge = localT - 0.14;
  const brainAge = localT - beat2T;
  const shake = dampedShake(stampAge, 16, 0.28);

  ctx.save();
  ctx.translate(shake.dx, shake.dy);

  // Dark deep-navy psychology lab backdrop transitioning smoothly on beat 2
  const darkP = easeInOutCubic(remap(localT, beat2T - 0.12, beat2T + 0.3));
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(-40, -40, VIDEO_WIDTH + 80, VIDEO_HEIGHT + 80);

  if (darkP > 0.01) {
    ctx.save();
    ctx.globalAlpha = darkP;
    ctx.fillStyle = '#152532';
    ctx.fillRect(-40, -40, VIDEO_WIDTH + 80, VIDEO_HEIGHT + 80);
    ctx.restore();
  }

  // Beat A: Polaroid gets stamped with reassuring green/turquoise "SORUN SENDE DEĞİL ✓"
  const beatAAlpha = 1 - easeOutCubic(remap(localT, beat2T - 0.05, beat2T + 0.26));
  if (beatAAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = beatAAlpha;

    // Centered Polaroid
    ctx.save();
    ctx.translate(475, 825);
    ctx.rotate(-0.04);
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.roundRect(-245, -285, 490, 570, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F7D2C6';
    ctx.fillRect(-210, -250, 420, 410);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-210, -250, 420, 410);
    ctx.clip();
    drawFramedVectorPortrait(ctx, 0, -32, 325, localT, {
      flipped: true,
      mood: 'curious',
      shirtColor: PALETTE.turquoise,
    });
    ctx.restore();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.strokeRect(-210, -250, 420, 410);
    ctx.restore();

    drawRubberStamp(ctx, 'SORUN SENDE DEĞİL ✓', 475, 815, stampAge, {
      width: 680,
      height: 142,
      angle: -0.09,
      color: '#1E7A45',
    });
    ctx.restore();
  }

  // Beat B: Glowing hypnotic brain illusion + oriwood pointing up!
  if (brainAge >= -0.05) {
    const bp = Math.max(0, easeOutBack(remap(brainAge, 0, 0.42), 1.45));
    ctx.save();
    ctx.globalAlpha = clamp01((brainAge + 0.05) * 4);

    // Hypnotic rotating turquoise/amber illusion rings behind brain!
    ctx.save();
    ctx.translate(480, 740);
    if (bp > 0.005) {
      for (let r = 1; r <= 5; r++) {
        const ringR = Math.max(0.5, r * 72 * bp);
        ctx.strokeStyle = r % 2 === 0 ? 'rgba(20, 184, 196, 0.35)' : 'rgba(244, 184, 58, 0.28)';
        ctx.lineWidth = 7;
        ctx.setLineDash([24, 18]);
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          ringR,
          localT * (r % 2 === 0 ? 1.2 : -1.1),
          localT * (r % 2 === 0 ? 1.2 : -1.1) + Math.PI * 1.65
        );
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);

    // Giant glowing brain pulsing gently!
    const pulse = 1 + Math.sin(localT * 6.5) * 0.05;
    if (bp > 0.005) {
      ctx.scale(bp * pulse, bp * pulse);
      drawBrainIcon(ctx, 0, 0, 2.05, PALETTE.turquoiseLight);
      drawSparkle(ctx, -190, -120, 32, PALETTE.amber);
      drawSparkle(ctx, 200, -105, 28, PALETTE.coralLight);
    }
    ctx.restore();

    drawPopLabel(ctx, 'BEYNİNİN BİR HİLESİ!', 475, 390, brainAge, {
      fill: PALETTE.amber,
      size: 66,
      maxW: 780,
    });

    // oriwood bottom-left pointing excitedly up at the brain!
    const rise = easeOutCubic(remap(brainAge, 0.05, 0.45));
    drawChar(ctx, {
      x: 245,
      y: lerp(1760, 1485, rise),
      scale: 1.05,
      t: localT,
      face: 0.45,
      pose: 'point',
      emotion: 'excited',
      imageHead: true,
      headCanvas: state.headCanvas,
      showMissingPlaceholder: !state.isExporting,
    });

    ctx.restore();
  }

  ctx.restore();
  drawVignette(ctx, 0.28);
}

// ---------------------------------------------------------------------------
// SHOT 4 (10.35 -> 16.02s): Chalkboard Optics Mirror Flip + Years Habit Meter!
// "Ayna seni her gün soldan sağa ters gösterir. Beynin de yıllarca bu ters yüzüne alışır."
// ---------------------------------------------------------------------------
function renderMirrorFlipHabit(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const habitT = dur * 0.52; // right on "Beynin de yıllarca bu ters yüzüne alışır."

  // Emerald chalkboard backdrop
  ctx.fillStyle = PALETTE.chalkboard;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  // Subtle chalk dust frame border
  ctx.strokeStyle = 'rgba(247, 248, 250, 0.14)';
  ctx.lineWidth = 6;
  ctx.strokeRect(42, 42, VIDEO_WIDTH - 84, VIDEO_HEIGHT - 84);

  drawLocationTag(ctx, 'OPTİK YANSIMA · HER GÜN', localT, 248);

  // Chalkboard heading
  drawFittedText(
    ctx,
    'AYNA = SOLDAN SAĞA TERS',
    475,
    375,
    800,
    '900',
    52,
    FONT_HAND,
    PALETTE.amber,
    { color: PALETTE.ink, width: 10 },
    'center',
    1
  );

  // Central gleaming silver-turquoise MIRROR PLANE
  const mirrorX = 475;
  ctx.save();
  ctx.fillStyle = 'rgba(93, 224, 232, 0.22)';
  ctx.fillRect(mirrorX - 18, 460, 36, 470);
  ctx.strokeStyle = PALETTE.turquoiseLight;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(mirrorX, 455);
  ctx.lineTo(mirrorX, 940);
  ctx.stroke();

  // Mirror label pill
  ctx.fillStyle = PALETTE.turquoise;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(mirrorX - 66, 434, 132, 46, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.white;
  ctx.font = `900 24px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AYNA', mirrorX, 458);
  ctx.restore();

  // Left: Real face (GERÇEK SEN)
  const leftPop = easeOutBack(remap(localT, 0.08, 0.45), 1.3);
  ctx.save();
  ctx.translate(232, 690);
  ctx.scale(leftPop, leftPop);
  drawAsymmetricSchematicFace(ctx, 0, 0, 128, false, 'GERÇEK YÜZÜN');
  ctx.restore();

  // Animated flip arrows crossing mirror!
  const flipP = easeOutCubic(remap(localT, 0.45, 1.35));
  if (flipP > 0.02) {
    ctx.save();
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 8;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(232, 520);
    ctx.quadraticCurveTo(mirrorX, 460 - 45 * flipP, lerp(232, 718, flipP), 520);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Right: Mirrored face (AYNADAKİ TERS YÜZ) popping across mirror!
  const rightPop = easeOutBack(remap(localT, 0.72, 1.3), 1.45);
  if (rightPop > 0.01) {
    ctx.save();
    ctx.translate(718, 690);
    ctx.scale(rightPop, rightPop);
    drawAsymmetricSchematicFace(ctx, 0, 0, 128, true, 'TERS YANSIMA ⇄');
    ctx.restore();
  }

  // Beat B: Years Counter + Brain Habit Meter ("Beynin de yıllarca bu ters yüzüne alışır")
  const habitP = easeOutCubic(remap(localT, habitT - 0.15, dur - 0.35));
  if (localT >= habitT - 0.25) {
    const cardPop = easeOutBack(remap(localT, habitT - 0.25, habitT + 0.2), 1.25);
    ctx.save();
    ctx.translate(475, 1265);
    ctx.scale(cardPop, cardPop);

    ctx.fillStyle = 'rgba(20, 25, 31, 0.86)';
    ctx.strokeStyle = PALETTE.turquoiseLight;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-375, -185, 750, 370, 24);
    ctx.fill();
    ctx.stroke();

    // Rolling Years badge
    const years = Math.max(1, Math.round(lerp(1, 20, habitP)));
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `900 72px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${years}+ YIL`, -330, -96);

    ctx.fillStyle = PALETTE.white;
    ctx.font = `700 30px ${FONT_DISPLAY}`;
    ctx.fillText('HER GÜN TERS YÜZÜ GÖRMEK', -330, -34);

    // Progress meter bar
    const barX = -330;
    const barY = 30;
    const barW = 500;
    const barH = 44;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 14);
    ctx.fill();

    ctx.fillStyle = PALETTE.turquoise;
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(24, barW * habitP), barH, 14);
    ctx.fill();

    // Brain icon next to bar
    drawBrainIcon(ctx, 265, 22, 0.92, PALETTE.turquoiseLight);

    const pct = Math.round(habitP * 100);
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 32px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.fillText(`BEYİN ALIŞMA ORANI: %${pct}`, -330, 122);

    ctx.restore();
  }

  drawVignette(ctx, 0.28);
}

// ---------------------------------------------------------------------------
// SHOT 5 (16.02 -> 18.80s): Psychology Card — "AŞİNALIK ETKİSİ" (Mere-Exposure)
// ---------------------------------------------------------------------------
function renderMirrorMereExposure(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const slamAge = localT - 0.12;
  const shake = dampedShake(slamAge, 14, 0.25);

  ctx.save();
  ctx.translate(shake.dx, shake.dy);

  // Warm parchment field notebook with subtle graph grid
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(-40, -40, VIDEO_WIDTH + 80, VIDEO_HEIGHT + 80);

  ctx.strokeStyle = 'rgba(27, 77, 137, 0.08)';
  ctx.lineWidth = 2;
  for (let x = 0; x < VIDEO_WIDTH; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIDEO_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y < VIDEO_HEIGHT; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIDEO_WIDTH, y);
    ctx.stroke();
  }

  drawLocationTag(ctx, 'PSİKOLOJİ · BİLİMSEL KURAL', localT, 252);

  // Giant bold title banner: AŞİNALIK ETKİSİ
  const cardPop = easeOutBack(remap(localT, 0.06, 0.42), 1.6);
  ctx.save();
  ctx.translate(475, 515);
  ctx.scale(cardPop, cardPop);
  ctx.fillStyle = PALETTE.ink;
  ctx.strokeStyle = PALETTE.turquoise;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(-390, -118, 780, 236, 26);
  ctx.fill();
  ctx.stroke();

  drawFittedText(
    ctx,
    'AŞİNALIK ETKİSİ',
    0,
    -24,
    720,
    '900',
    76,
    FONT_STAMP,
    PALETTE.amber,
    undefined,
    'center',
    1
  );
  ctx.fillStyle = PALETTE.turquoiseLight;
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText('MERE-EXPOSURE EFFECT · PSİKOLOJİ', 0, 56);
  ctx.restore();

  // Two bold comparison cards underneath!
  const c1 = easeOutBack(remap(localT, 0.36, 0.78), 1.35);
  const c2 = easeOutBack(remap(localT, 0.62, 1.05), 1.35);

  // Card 1: TANIDIK = GÜZEL ♥
  ctx.save();
  ctx.translate(270, 995);
  ctx.scale(c1, c1);
  ctx.fillStyle = '#E5FAFB';
  ctx.strokeStyle = PALETTE.turquoise;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(-180, -210, 360, 420, 24);
  ctx.fill();
  ctx.stroke();

  drawBrainIcon(ctx, 0, -52, 1.15, PALETTE.turquoise);
  ctx.fillStyle = PALETTE.coral;
  ctx.font = `900 58px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText('♥', 0, 62);

  drawFittedText(ctx, 'TANIDIK YÜZ', 0, 120, 310, '900', 34, FONT_DISPLAY, PALETTE.ink, undefined, 'center', 1);
  drawFittedText(ctx, 'GÜZEL GELİR', 0, 164, 310, '900', 32, FONT_HAND, '#0E7E87', undefined, 'center', 1);
  ctx.restore();

  // Card 2: YABANCI = GARİP ?!
  ctx.save();
  ctx.translate(680, 995);
  ctx.scale(c2, c2);
  ctx.fillStyle = '#FCEAE5';
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(-180, -210, 360, 420, 24);
  ctx.fill();
  ctx.stroke();

  drawBrainIcon(ctx, 0, -52, 1.15, PALETTE.coralLight);
  ctx.fillStyle = PALETTE.coral;
  ctx.font = `900 56px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText('?!', 0, 62);

  drawFittedText(ctx, 'YABANCI AÇI', 0, 120, 310, '900', 34, FONT_DISPLAY, PALETTE.ink, undefined, 'center', 1);
  drawFittedText(ctx, 'GARİP HİSSET', 0, 164, 310, '900', 32, FONT_HAND, PALETTE.coral, undefined, 'center', 1);
  ctx.restore();

  // Summary strip at bottom
  const sumP = easeOutCubic(remap(localT, dur * 0.48, dur * 0.8));
  ctx.save();
  ctx.globalAlpha = sumP;
  ctx.translate(475, 1365);
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.roundRect(-365, -48, 730, 96, 16);
  ctx.fill();
  drawFittedText(
    ctx,
    'BEYİN EN ÇOK GÖRDÜĞÜ GÖRÜNTÜYÜ SEVER',
    0,
    3,
    680,
    '900',
    30,
    FONT_DISPLAY,
    PALETTE.amber,
    undefined,
    'center',
    1
  );
  ctx.restore();

  ctx.restore();
  drawVignette(ctx, 0.22);
}

// ---------------------------------------------------------------------------
// SHOT 6 (18.80 -> 24.05s): Rear Camera Un-Flipped -> Friends' Real Eyes!
// "Ama arka kamera seni çevirmeden, yani insanların seni gerçekte gördüğü gibi çeker."
// ---------------------------------------------------------------------------
function renderMirrorRearCamera(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const friendsT = dur * 0.42; // "yani insanların seni gerçekte gördüğü gibi çeker"
  const openP = easeInOutCubic(remap(localT, friendsT, friendsT + 0.65));

  // Warm sunlit plaza backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, VIDEO_HEIGHT);
  bgGrad.addColorStop(0, '#D7F1F8');
  bgGrad.addColorStop(0.62, PALETTE.paper);
  bgGrad.addColorStop(1, PALETTE.paperDark);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  // Ground line
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 1485);
  ctx.lineTo(VIDEO_WIDTH, 1485);
  ctx.stroke();

  // oriwood standing center-left (un-flipped real orientation!)
  const charX = lerp(475, 290, openP);
  const charScale = lerp(1.18, 0.98, openP);
  drawChar(ctx, {
    x: charX,
    y: 1485,
    scale: charScale,
    t: localT,
    face: 0.35,
    pose: openP > 0.5 ? 'confident' : 'idle',
    emotion: 'confident',
    imageHead: true,
    headCanvas: state.headCanvas,
    showMissingPlaceholder: !state.isExporting,
  });

  // Viewfinder overlay (dominant in Beat A, softens out as friends appear in Beat B!)
  const vfAlpha = 1 - openP * 0.72;
  if (vfAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = vfAlpha;
    // Sleek dark framing border
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 10;
    ctx.strokeRect(72, 340, 810, 1180);

    // Amber autofocus brackets locking squarely onto oriwood's head
    const lockScale = lerp(1.22, 1.0, easeOutBack(remap(localT, 0.15, 0.58), 1.5));
    ctx.save();
    ctx.translate(charX, 1485 - 370 * charScale);
    ctx.scale(lockScale, lockScale);
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 8;
    const s = 175;
    const l = 42;
    ctx.beginPath();
    ctx.moveTo(-s, -s + l); ctx.lineTo(-s, -s); ctx.lineTo(-s + l, -s);
    ctx.moveTo(s - l, -s); ctx.lineTo(s, -s); ctx.lineTo(s, -s + l);
    ctx.moveTo(-s, s - l); ctx.lineTo(-s, s); ctx.lineTo(-s + l, s);
    ctx.moveTo(s - l, s); ctx.lineTo(s, s); ctx.lineTo(s, s - l);
    ctx.stroke();
    ctx.restore();

    // Camera status strip at top of viewfinder
    ctx.fillStyle = 'rgba(20, 25, 31, 0.9)';
    ctx.beginPath();
    ctx.roundRect(102, 368, 750, 72, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `900 28px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ARKA KAMERA · AYNA ÇEVİRME: KAPALI', 477, 405);
    ctx.restore();
  }

  // Beat B: Friendly pure-vector people enter from right looking happily at oriwood!
  if (openP > 0.05) {
    const f1 = easeOutCubic(remap(localT, friendsT + 0.05, friendsT + 0.65));
    const f2 = easeOutCubic(remap(localT, friendsT + 0.25, friendsT + 0.85));

    // Dotted golden sightlines from friends' eyes to oriwood
    ctx.save();
    ctx.globalAlpha = f1 * 0.72;
    ctx.strokeStyle = PALETTE.turquoise;
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(lerp(1120, 645, f1), 1140);
    ctx.lineTo(360, 1070);
    ctx.moveTo(lerp(1180, 810, f2), 1175);
    ctx.lineTo(360, 1095);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    drawVectorFriend(ctx, {
      x: lerp(1120, 650, f1),
      y: 1335,
      scale: 1.18,
      shirtColor: PALETTE.turquoise,
      hairStyle: 'wavy',
      facing: -1,
      t: localT,
      thumbsUp: true,
    });

    drawVectorFriend(ctx, {
      x: lerp(1190, 812, f2),
      y: 1355,
      scale: 1.08,
      shirtColor: PALETTE.amber,
      hairStyle: 'short',
      facing: -1,
      t: localT,
      waving: true,
    });

    drawPopLabel(ctx, 'GERÇEKTE GÖRDÜKLERİ SEN!', 475, 490, localT - friendsT - 0.1, {
      fill: PALETTE.turquoise,
      size: 56,
      maxW: 780,
    });
  }

  drawLocationTag(ctx, 'ARKA KAMERA = GERÇEK AÇI', localT, 248);
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 7 (24.05 -> 29.02s): "Yani aslında çirkin çıkmıyorsun; sadece beynin kendi gerçek yüzüne yabancı!"
// ---------------------------------------------------------------------------
function renderMirrorNotUglyReveal(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const gagT = dur * 0.42; // "sadece beynin kendi gerçek yüzüne yabancı!"
  const slashAge = localT - 0.36;
  const shake = dampedShake(slashAge, 16, 0.28);

  ctx.save();
  ctx.translate(shake.dx, shake.dy);

  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(-40, -40, VIDEO_WIDTH + 80, VIDEO_HEIGHT + 80);

  // Beat A: "ÇİRKİN" crossed out + big turquoise "DEĞİLSİN! ✓"
  const beatAOut = easeInOutCubic(remap(localT, gagT - 0.1, gagT + 0.3));
  const beatAY = lerp(0, -340, beatAOut);

  ctx.save();
  ctx.translate(475, 620 + beatAY);
  const scaleA = lerp(1.0, 0.66, beatAOut);
  ctx.scale(scaleA, scaleA);

  // "ÇİRKİN" text
  drawFittedText(
    ctx,
    'ÇİRKİN',
    0,
    -65,
    620,
    '900',
    118,
    FONT_STAMP,
    PALETTE.coral,
    { color: PALETTE.ink, width: 12 },
    'center',
    1
  );

  // Dramatic red-ink slash across "ÇİRKİN"
  if (slashAge >= 0) {
    const sp = easeOutCubic(remap(slashAge, 0, 0.22));
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-250, -10);
    ctx.lineTo(lerp(-250, 250, sp), lerp(-10, -125, sp));
    ctx.stroke();

    drawPopLabel(ctx, 'DEĞİLSİN! ✓', 0, 72, slashAge - 0.05, {
      fill: PALETTE.turquoise,
      size: 86,
      maxW: 680,
    });
  }
  ctx.restore();

  // Beat B: Comical Brain with Magnifying Glass squinting at oriwood's real photo ("SEN KİMSİN?!")
  if (localT >= gagT - 0.1) {
    const gagAge = Math.max(0, localT - gagT);
    const gp = easeOutBack(remap(gagAge, 0, 0.45), 1.4);

    // Cute cartoon brain detective on left-center holding giant magnifying glass!
    ctx.save();
    ctx.translate(310, 1020);
    ctx.scale(gp, gp);

    // Brain body
    drawBrainIcon(ctx, 0, 0, 1.55, PALETTE.turquoiseLight);

    // Comical squinting detective eyes on brain
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-28, -14, 18, 0, Math.PI * 2);
    ctx.arc(28, -14, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(-20, -14, 7, 0, Math.PI * 2);
    ctx.arc(36, -14, 7, 0, Math.PI * 2);
    ctx.fill();

    // Raised skeptical eyebrows
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-48, -36);
    ctx.lineTo(-10, -28);
    ctx.moveTo(10, -34);
    ctx.lineTo(48, -42);
    ctx.stroke();

    // Magnifying glass extended right toward the portrait!
    const bobMag = Math.sin(localT * 5.2) * 8;
    ctx.save();
    ctx.translate(155, -24 + bobMag);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-42, 74);
    ctx.lineTo(8, 22);
    ctx.stroke();

    ctx.fillStyle = 'rgba(93, 224, 232, 0.25)';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(44, -22, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Comic speech bubble from the confused brain: "SEN KİMSİN?!"
    const bubP = easeOutBack(remap(gagAge, 0.25, 0.65), 1.6);
    ctx.save();
    ctx.translate(-15, -205);
    ctx.scale(bubP, bubP);
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-180, -56, 360, 112, 26);
    ctx.fill();
    ctx.stroke();
    // Tail
    ctx.beginPath();
    ctx.moveTo(-14, 56);
    ctx.lineTo(12, 86);
    ctx.lineTo(28, 56);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.coral;
    ctx.font = `900 44px ${FONT_HAND}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SEN KİMSİN?!', 0, 2);
    ctx.restore();

    ctx.restore();

    // oriwood standing on right side looking amused & confident!
    const charSlide = easeOutCubic(remap(gagAge, 0.05, 0.5));
    drawChar(ctx, {
      x: lerp(1120, 725, charSlide),
      y: 1475,
      scale: 1.02,
      t: localT,
      face: -0.45,
      pose: 'explain',
      emotion: 'confident',
      imageHead: true,
      headCanvas: state.headCanvas,
      showMissingPlaceholder: !state.isExporting,
    });

    // Bottom punch strip
    ctx.save();
    ctx.translate(475, 1525);
    ctx.globalAlpha = clamp01(gagAge * 2.5);
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.roundRect(-365, -42, 730, 84, 14);
    ctx.fill();
    drawFittedText(
      ctx,
      'BEYNİN GERÇEK YÜZÜNE YABANCI!',
      0,
      2,
      680,
      '900',
      32,
      FONT_DISPLAY,
      PALETTE.amber,
      undefined,
      'center',
      1
    );
    ctx.restore();
  }

  ctx.restore();
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 8 (29.02 -> 34.20s): Feel-Good Payoff + 3-Panel Summary & Comment Bait!
// "İyi haber şu: seni gören herkes zaten o yüzüne çoktan alışmış durumda."
// ---------------------------------------------------------------------------
function renderMirrorGoodNewsFinale(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const revealT = 1.15; // right after "İyi haber şu:" pause
  const pullP = easeInOutCubic(remap(localT, revealT, revealT + 0.65));

  // Deep warm slate desk behind 3-panel comic summary
  ctx.fillStyle = PALETTE.nightBg;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  const leftM = 62;
  const fullW = 836; // safely clear of right Shorts UI column
  const gap = 22;
  const halfW = (fullW - gap) / 2;

  // Main Panel 3 morphs smoothly from full-screen warm sunburst into crisp comic panel!
  const p3Cx = lerp(VIDEO_WIDTH / 2, leftM + fullW / 2, pullP);
  const p3Cy = lerp(VIDEO_HEIGHT / 2, 1105, pullP);
  const p3W = lerp(VIDEO_WIDTH + 20, fullW, pullP);
  const p3H = lerp(VIDEO_HEIGHT + 20, 725, pullP);
  const p3Rad = lerp(0, 20, pullP);

  ctx.save();
  ctx.translate(p3Cx, p3Cy);

  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.roundRect(-p3W / 2, -p3H / 2, p3W, p3H, p3Rad);
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Warm golden Mediterranean sunburst rays
  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = PALETTE.amber;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + localT * 0.16;
    ctx.beginPath();
    ctx.moveTo(0, 60);
    ctx.lineTo(Math.cos(a) * 1100, 60 + Math.sin(a) * 1100);
    ctx.lineTo(Math.cos(a + 0.14) * 1100, 60 + Math.sin(a + 0.14) * 1100);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Beat A: Big warm "İYİ HABER! ★" splash before pull-back
  const beatAAlpha = 1 - easeOutCubic(remap(localT, revealT, revealT + 0.42));
  if (beatAAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = beatAAlpha;
    drawPopLabel(ctx, 'İYİ HABER! ★', 0, -60, localT, {
      fill: PALETTE.turquoise,
      size: 92,
      maxW: 780,
    });
    drawFittedText(
      ctx,
      'RAHAT BİR NEFES AL...',
      0,
      70,
      680,
      '900',
      40,
      FONT_DISPLAY,
      PALETTE.ink,
      undefined,
      'center',
      1
    );
    ctx.restore();
  }

  // Beat B: oriwood + smiling pure-vector friends + Payoff Card inside Panel 3!
  const beatBAlpha = easeOutCubic(remap(localT, revealT + 0.15, revealT + 0.65));
  if (beatBAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = beatBAlpha;

    // Two cheering pure-vector friends behind oriwood on left
    drawVectorFriend(ctx, {
      x: -315,
      y: 165,
      scale: 0.78,
      shirtColor: PALETTE.olive,
      hairStyle: 'curly',
      facing: 1,
      t: localT,
      thumbsUp: true,
    });

    // oriwood center-left performing signature confident cap-tap!
    drawChar(ctx, {
      x: -175,
      y: 350,
      scale: 0.96,
      t: localT,
      face: 0.35,
      pose: localT > revealT + 1.45 ? 'tiphat' : 'confident',
      emotion: 'confident',
      imageHead: true,
      headCanvas: state.headCanvas,
      showMissingPlaceholder: !state.isExporting,
    });

    // Bold feel-good payoff card on right side of Panel 3
    const cardPop = easeOutBack(remap(localT, revealT + 0.35, revealT + 0.9), 1.25);
    ctx.save();
    ctx.translate(158, -10);
    ctx.scale(cardPop, cardPop);
    ctx.fillStyle = PALETTE.ink;
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-236, -182, 472, 364, 22);
    ctx.fill();
    ctx.stroke();

    drawFittedText(
      ctx,
      'HERKES O YÜZÜNE ÇOKTAN ALIŞTI ✓',
      0,
      -72,
      416,
      '900 italic',
      42,
      FONT_HAND,
      PALETTE.amber,
      undefined,
      'center',
      2
    );

    drawFittedText(
      ctx,
      'Sende de oluyor mu? Yorumlara yaz!',
      0,
      46,
      410,
      '700',
      26,
      FONT_DISPLAY,
      PALETTE.white,
      undefined,
      'center',
      2
    );

    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 28px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.watermarkText || '@oriwoodkid', 0, 134);
    ctx.restore();

    ctx.restore();
  }

  ctx.restore(); // clip

  if (pullP > 0.05) {
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 10 * pullP;
    ctx.beginPath();
    ctx.roundRect(-p3W / 2, -p3H / 2, p3W, p3H, p3Rad);
    ctx.stroke();
  }
  ctx.restore();

  // Top Panels 1 & 2 gliding in smoothly during pull-back!
  const comicAge = Math.max(0, localT - (revealT + 0.2));
  const p1 = easeOutBack(remap(comicAge, 0.04, 0.5), 1.15);
  const p2 = easeOutBack(remap(comicAge, 0.22, 0.7), 1.15);

  if (p1 > 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp01(p1 * 1.4);
    ctx.translate(lerp(-240, leftM + halfW / 2, p1), 490);
    ctx.fillStyle = '#D7F4F6';
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-halfW / 2, -206, halfW, 412, 16);
    ctx.fill();
    ctx.stroke();

    drawAsymmetricSchematicFace(ctx, 0, -10, 88, true, 'AYNA = TERS');

    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(-halfW / 2 + 14, -192, 176, 46);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `900 24px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('1. AYNA', -halfW / 2 + 102, -161);
    ctx.restore();
  }

  if (p2 > 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp01(p2 * 1.4);
    ctx.translate(lerp(VIDEO_WIDTH + 240, leftM + halfW + gap + halfW / 2, p2), 490);
    ctx.fillStyle = PALETTE.chalkboard;
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-halfW / 2, -206, halfW, 412, 16);
    ctx.fill();
    ctx.stroke();

    drawAsymmetricSchematicFace(ctx, 0, -10, 88, false, 'KAMERA = GERÇEK');

    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(-halfW / 2 + 14, -192, 206, 46);
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 24px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('2. GERÇEK', -halfW / 2 + 117, -161);
    ctx.restore();
  }

  // Calm gentle vignette settle in final 0.45s closing hold
  const endRemain = Math.max(0, dur - localT);
  const settleDark = endRemain < 0.45 ? (1 - endRemain / 0.45) * 0.22 : 0;
  drawVignette(ctx, 0.22 + settleDark);
  if (settleDark > 0.01) {
    ctx.fillStyle = `rgba(16, 30, 27, ${settleDark})`;
    ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
  }
}

export function renderMirrorShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  dur: number,
  state: RenderState
): boolean {
  switch (shot.kind) {
    case 'mirror_shock_hook':
      renderMirrorShockHook(ctx, localT, dur, state);
      return true;
    case 'mirror_vs_camera_snap':
      renderMirrorVsCameraSnap(ctx, localT, dur, state);
      return true;
    case 'mirror_brain_trick':
      renderMirrorBrainTrick(ctx, localT, dur, state);
      return true;
    case 'mirror_flip_habit':
      renderMirrorFlipHabit(ctx, localT, dur);
      return true;
    case 'mirror_mere_exposure':
      renderMirrorMereExposure(ctx, localT, dur);
      return true;
    case 'mirror_rear_camera':
      renderMirrorRearCamera(ctx, localT, dur, state);
      return true;
    case 'mirror_not_ugly_reveal':
      renderMirrorNotUglyReveal(ctx, localT, dur, state);
      return true;
    case 'mirror_good_news_finale':
      renderMirrorGoodNewsFinale(ctx, localT, dur, state);
      return true;
    default:
      return false;
  }
}
