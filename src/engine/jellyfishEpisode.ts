import { PALETTE, ShotSpec, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';
import {
  clamp01,
  drawCachedSet,
  drawChar,
  drawFittedText,
  drawLocationTag,
  drawLowerThird,
  drawPopLabel,
  drawRubberStamp,
  drawSignatureNote,
  drawVignette,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  FONT_DISPLAY,
  FONT_HAND,
  FONT_MONO,
  lerp,
  mulberry32,
  remap,
} from './drawingHelpers';
import type { RenderState } from './animationEngine';

// ---------------------------------------------------------------------------
// Cached Underwater Sets (Zero per-frame backdrop cost + overscan safe!)
// ---------------------------------------------------------------------------
type OceanSetKind = 'deep_aqua' | 'cell_lab' | 'notebook_paper';
const oceanBgCache = new Map<OceanSetKind, HTMLCanvasElement>();
const OX = 140;
const OY = 140;

function getOceanSet(kind: OceanSetKind): HTMLCanvasElement {
  const cached = oceanBgCache.get(kind);
  if (cached) return cached;

  const cw = VIDEO_WIDTH + OX * 2;
  const ch = VIDEO_HEIGHT + OY * 2;
  const off = document.createElement('canvas');
  off.width = cw;
  off.height = ch;
  const ctx = off.getContext('2d')!;
  ctx.translate(OX, OY);

  if (kind === 'deep_aqua') {
    // Luminous Mediterranean underwater gradient
    const g = ctx.createLinearGradient(0, -OY, 0, VIDEO_HEIGHT + OY);
    g.addColorStop(0, '#1BB8CC');
    g.addColorStop(0.35, '#0F7FA1');
    g.addColorStop(0.75, '#0C4D72');
    g.addColorStop(1, '#082E4A');
    ctx.fillStyle = g;
    ctx.fillRect(-OX, -OY, cw, ch);

    // Shimmering diagonal sunlit caustic rays from surface
    ctx.save();
    ctx.fillStyle = 'rgba(178, 245, 250, 0.14)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(60 + i * 280, -OY);
      ctx.lineTo(220 + i * 280, -OY);
      ctx.lineTo(-40 + i * 280, 1480);
      ctx.lineTo(-220 + i * 280, 1480);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Soft ocean floor silhouette & swaying sea-kelp silhouettes
    ctx.fillStyle = '#072238';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-OX, 1520);
    ctx.quadraticCurveTo(320, 1445, 680, 1510);
    ctx.quadraticCurveTo(940, 1555, VIDEO_WIDTH + OX, 1485);
    ctx.lineTo(VIDEO_WIDTH + OX, VIDEO_HEIGHT + OY);
    ctx.lineTo(-OX, VIDEO_HEIGHT + OY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Decorative coral & seagrass silhouettes along bottom border
    const kelps = [80, 165, 845, 930];
    kelps.forEach((kx, idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? '#116878' : '#18888F';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(kx, 1620);
      ctx.quadraticCurveTo(kx - 28, 1440, kx + 18, 1290 + (idx % 2) * 55);
      ctx.stroke();
    });

    // Floating plankton speckles
    const rand = mulberry32(301);
    ctx.fillStyle = 'rgba(220, 252, 255, 0.25)';
    for (let i = 0; i < 85; i++) {
      ctx.beginPath();
      ctx.arc(-OX + rand() * cw, -OY + rand() * ch, 1.5 + rand() * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'cell_lab') {
    // Deep indigo-teal biological blueprint grid
    const g = ctx.createRadialGradient(540, 900, 120, 540, 900, 1250);
    g.addColorStop(0, '#124D6B');
    g.addColorStop(1, '#082235');
    ctx.fillStyle = g;
    ctx.fillRect(-OX, -OY, cw, ch);

    ctx.strokeStyle = 'rgba(93, 224, 232, 0.09)';
    ctx.lineWidth = 2;
    for (let x = -OX; x <= VIDEO_WIDTH + OX; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, -OY);
      ctx.lineTo(x, VIDEO_HEIGHT + OY);
      ctx.stroke();
    }
    for (let y = -OY; y <= VIDEO_HEIGHT + OY; y += 48) {
      ctx.beginPath();
      ctx.moveTo(-OX, y);
      ctx.lineTo(VIDEO_WIDTH + OX, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(93, 224, 232, 0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 244, 860, 1252);
  } else {
    // Warm cream field-notebook paper with faint blue ruled lines
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(-OX, -OY, cw, ch);
    ctx.strokeStyle = 'rgba(27, 77, 137, 0.12)';
    ctx.lineWidth = 2.5;
    for (let y = 180; y < VIDEO_HEIGHT + OY; y += 54) {
      ctx.beginPath();
      ctx.moveTo(-OX, y);
      ctx.lineTo(VIDEO_WIDTH + OX, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(217, 72, 59, 0.22)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(118, -OY);
    ctx.lineTo(118, VIDEO_HEIGHT + OY);
    ctx.stroke();
  }

  oceanBgCache.set(kind, off);
  return off;
}

function drawOceanSet(
  ctx: CanvasRenderingContext2D,
  kind: OceanSetKind,
  camX = 0,
  camY = 0,
  camZoom = 1
) {
  const c = getOceanSet(kind);
  ctx.save();
  ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT / 2);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-VIDEO_WIDTH / 2 - camX, -VIDEO_HEIGHT / 2 - camY);
  ctx.drawImage(c, -OX, -OY);
  ctx.restore();
}

function drawRisingBubbles(
  ctx: CanvasRenderingContext2D,
  t: number,
  seed = 77,
  count = 16
) {
  const rand = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const bx0 = 70 + rand() * 820;
    const speed = 75 + rand() * 95;
    const r = 7 + rand() * 16;
    const phase = rand() * 10;
    const by = 1680 - ((t * speed + phase * 180) % 1540);
    const bx = bx0 + Math.sin(t * 2.2 + phase) * 18;
    ctx.fillStyle = 'rgba(225, 252, 255, 0.22)';
    ctx.strokeStyle = 'rgba(247, 248, 250, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(bx - r * 0.32, by - r * 0.32, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Species-Specific Immortal Jellyfish (Turritopsis dohrnii) — Translucent Bell + Crimson Core
// ---------------------------------------------------------------------------
export function drawImmortalJellyfish(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    scale?: number;
    t: number;
    glow?: number;
    aged?: number; // 0..1 stressed/aged look before reset
    happy?: boolean;
  }
) {
  const s = opts.scale ?? 1;
  const t = opts.t;
  const pulse = Math.sin(t * 3.6);
  const bellW = 86 * (1 + pulse * 0.08);
  const bellH = 74 * (1 - pulse * 0.07);
  const floatY = Math.sin(t * 2.1) * 14;
  const glow = opts.glow ?? 0.65;
  const aged = opts.aged ?? 0;

  ctx.save();
  ctx.translate(opts.x, opts.y + floatY);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft bioluminescent aura
  if (glow > 0.05) {
    const aura = ctx.createRadialGradient(0, -10, 12, 0, -10, 145);
    aura.addColorStop(0, `rgba(93, 224, 232, ${0.42 * glow})`);
    aura.addColorStop(0.55, `rgba(244, 118, 105, ${0.18 * glow})`);
    aura.addColorStop(1, 'rgba(93, 224, 232, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -10, 145, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flowing delicate tentacles (12 tendrils waving smoothly in water)
  for (let i = -5; i <= 5; i++) {
    const tx = i * 13.5;
    const len = 108 - Math.abs(i) * 7;
    const wave1 = Math.sin(t * 4.4 + i * 0.7) * 14;
    const wave2 = Math.cos(t * 3.8 + i * 0.9) * 18;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(247, 248, 250, 0.82)' : 'rgba(93, 224, 232, 0.8)';
    ctx.lineWidth = Math.abs(i) < 3 ? 5 : 3.5;
    ctx.beginPath();
    ctx.moveTo(tx, 16);
    ctx.bezierCurveTo(tx + wave1, 16 + len * 0.4, tx - wave2, 16 + len * 0.75, tx + wave1 * 0.8, 16 + len);
    ctx.stroke();
  }

  // Translucent dome bell
  const bellGrad = ctx.createRadialGradient(-22, -36, 10, 0, -10, 96);
  bellGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  bellGrad.addColorStop(0.55, aged > 0.3 ? 'rgba(210, 196, 178, 0.78)' : 'rgba(138, 238, 245, 0.76)');
  bellGrad.addColorStop(1, aged > 0.3 ? 'rgba(150, 140, 130, 0.85)' : 'rgba(20, 184, 196, 0.86)');

  ctx.fillStyle = bellGrad;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-bellW, 18);
  ctx.bezierCurveTo(-bellW * 1.05, -bellH * 1.18, bellW * 1.05, -bellH * 1.18, bellW, 18);
  // Scalloped bottom bell rim
  ctx.quadraticCurveTo(bellW * 0.5, 32, 0, 20);
  ctx.quadraticCurveTo(-bellW * 0.5, 32, -bellW, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Iconic bright crimson-coral stomach core of Turritopsis dohrnii!
  ctx.fillStyle = aged > 0.4 ? '#B86258' : PALETTE.coral;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(0, -46);
  ctx.bezierCurveTo(28, -42, 30, 4, 0, 16);
  ctx.bezierCurveTo(-30, 4, -28, -42, 0, -46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner golden glow dot
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(0, -16, 10, 0, Math.PI * 2);
  ctx.fill();

  // Cute friendly eyes (subtle ink dots, NO circle/frame!)
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-28, -8, 5.5, 0, Math.PI * 2);
  ctx.arc(28, -8, 5.5, 0, Math.PI * 2);
  ctx.fill();

  if (opts.happy) {
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, -1, 10, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  // Glossy curved highlight on dome
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(-18, -22, 46, -2.55, -1.65);
  ctx.stroke();

  // Stress crack lines when aged > 0.25
  if (aged > 0.25) {
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(42, -52);
    ctx.lineTo(58, -68);
    ctx.moveTo(-48, -46);
    ctx.lineTo(-68, -60);
    ctx.stroke();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Baby Polyp Colony on Sea Rock (Reborn Juvenile Stage!)
// ---------------------------------------------------------------------------
function drawBabyPolyp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  t: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Sea pebble anchor
  ctx.fillStyle = '#4E6B7C';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 48, 78, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 3 blooming baby polyp stalks
  const stalks = [
    { x: -28, h: 66, tilt: -0.25 },
    { x: 0, h: 88, tilt: 0.04 },
    { x: 30, h: 62, tilt: 0.28 },
  ];
  stalks.forEach((st, idx) => {
    const sway = Math.sin(t * 3.4 + idx * 1.4) * 6;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(st.x, 38);
    ctx.quadraticCurveTo(st.x + sway, 38 - st.h * 0.5, st.x + st.tilt * 45 + sway, 38 - st.h);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.turquoiseLight;
    ctx.lineWidth = 7;
    ctx.stroke();

    // Glowing flower-like baby polyp bud
    const bx = st.x + st.tilt * 45 + sway;
    const by = 38 - st.h;
    ctx.fillStyle = PALETTE.coralLight;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(bx, by, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Brass Rewinding Clock Dial (Spins BACKWARD smoothly!)
// ---------------------------------------------------------------------------
function drawRewindClock(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rewindAngle: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer brass frame
  ctx.fillStyle = 'rgba(244, 184, 58, 0.16)';
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hour tick marks
  ctx.strokeStyle = 'rgba(246, 236, 216, 0.65)';
  ctx.lineWidth = 6;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const r0 = i % 3 === 0 ? radius * 0.74 : radius * 0.84;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * (radius * 0.93), Math.sin(a) * (radius * 0.93));
    ctx.stroke();
  }

  // Rewinding curved counter-clockwise arrows outside rim
  ctx.strokeStyle = PALETTE.turquoiseLight;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, radius + 30, -Math.PI * 0.15, -Math.PI * 0.85, true);
  ctx.stroke();
  // Arrowhead pointing counter-clockwise
  const ax = Math.cos(-Math.PI * 0.85) * (radius + 30);
  const ay = Math.sin(-Math.PI * 0.85) * (radius + 30);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(ax + 24, ay - 8);
  ctx.moveTo(ax, ay);
  ctx.lineTo(ax - 8, ay - 26);
  ctx.stroke();

  // Clock hands spinning BACKWARD (negative angle!)
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(-rewindAngle) * radius * 0.62, Math.sin(-rewindAngle) * radius * 0.62);
  ctx.stroke();

  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(
    Math.cos(-rewindAngle * 0.25 - 1.2) * radius * 0.42,
    Math.sin(-rewindAngle * 0.25 - 1.2) * radius * 0.42
  );
  ctx.stroke();

  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// SHOT 1: Underwater Rewind Hook — "Yaşlanınca ölmek yerine tekrar bebek olan gerçek bir hayvan var."
// ---------------------------------------------------------------------------
function renderJellyShot1Hook(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const camZoom = lerp(1.0, 1.07, easeInOutCubic(remap(localT, 0, dur)));
  drawOceanSet(ctx, 'deep_aqua', 0, 0, camZoom);
  drawRisingBubbles(ctx, localT, 311, 18);

  const rewindStart = dur * 0.34;
  const rewindP = easeInOutCubic(remap(localT, rewindStart, dur * 0.88));
  const spinAngle = localT < rewindStart ? localT * 1.4 : rewindStart * 1.4 + rewindP * Math.PI * 4.5;

  // Giant translucent brass rewinding clock behind jellyfish!
  drawRewindClock(ctx, 475, 920, 265, spinAngle);

  // Morph smoothly from glowing adult jellyfish -> sparkling baby polyp -> radiant young jellyfish!
  const shrink = Math.sin(rewindP * Math.PI);
  if (shrink < 0.72) {
    drawImmortalJellyfish(ctx, {
      x: 475,
      y: 890,
      scale: lerp(1.85, 1.05, shrink),
      t: localT,
      glow: 0.7 + shrink * 0.5,
      aged: localT < rewindStart ? 0.5 : 0,
      happy: localT > dur * 0.62,
    });
  } else {
    drawBabyPolyp(ctx, 475, 935, 1.35, localT);
  }

  // Sparkling golden reset ring when rewinding!
  if (rewindP > 0.05 && rewindP < 0.95) {
    ctx.save();
    ctx.globalAlpha = Math.sin(rewindP * Math.PI) * 0.9;
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 8;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.arc(475, 920, 155 + rewindP * 140, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawLocationTag(ctx, 'DERİN AKDENİZ · BİYOLOJİK SAAT', localT, 254);

  drawPopLabel(ctx, 'TEKRAR BEBEK OLAN HAYVAN!', 475, 455, localT - 0.12, {
    fill: PALETTE.amber,
    size: 56,
    maxW: 780,
  });

  // Clean bottom badge showing age rewinding!
  const ageStage = localT < rewindStart ? 'YETİŞKİN' : shrink > 0.45 ? '↺ BEBEK (POLİP)' : '↺ YENİDEN DOĞDU!';
  ctx.save();
  ctx.translate(475, 1380);
  ctx.fillStyle = 'rgba(8, 34, 53, 0.9)';
  ctx.strokeStyle = PALETTE.turquoiseLight;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-275, -46, 550, 92, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.turquoiseLight;
  ctx.font = `900 34px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ageStage, 0, 2);
  ctx.restore();

  drawVignette(ctx, 0.28);
}

// ---------------------------------------------------------------------------
// SHOT 2: Scale & Mediterranean — "Adı ölümsüz denizanası — serçe parmağının tırnağından bile küçük ve Akdeniz'de bile yaşıyor."
// ---------------------------------------------------------------------------
function renderJellyShot2Scale(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  drawOceanSet(ctx, 'notebook_paper', 0, 0, 1);

  const medT = dur * 0.62;
  const medAge = localT - medT;

  // Hand-drawn pinky finger with fingernail on left + 4.5 mm measurement caliper!
  ctx.save();
  ctx.translate(275, 865);
  // Finger body
  ctx.fillStyle = PALETTE.skin;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-95, -90, 190, 390, 92);
  ctx.fill();
  ctx.stroke();
  // Fingernail
  ctx.fillStyle = '#FFE4D6';
  ctx.beginPath();
  ctx.roundRect(-58, -68, 116, 122, 42);
  ctx.fill();
  ctx.stroke();

  // Tiny 4.5mm jellyfish sitting right next to the fingernail!
  drawImmortalJellyfish(ctx, {
    x: 0,
    y: -12,
    scale: 0.34,
    t: localT,
    glow: 0.4,
  });

  // Caliper measurement bracket
  ctx.strokeStyle = PALETTE.cobalt;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-42, -118);
  ctx.lineTo(42, -118);
  ctx.moveTo(-42, -132);
  ctx.lineTo(-42, -104);
  ctx.moveTo(42, -132);
  ctx.lineTo(42, -104);
  ctx.stroke();
  ctx.fillStyle = PALETTE.cobalt;
  ctx.font = `900 32px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText('~4.5 mm', 0, -148);
  ctx.restore();

  // Magnifier zoom bubble on right showing glorious 10x close-up!
  const zoomPop = easeOutBack(remap(localT, 0.15, 0.65), 1.3);
  ctx.save();
  ctx.translate(645, 755);
  ctx.scale(zoomPop, zoomPop);
  // Dashed callout line from pinky to magnifier
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(-340, 100);
  ctx.lineTo(-195, 25);
  ctx.stroke();
  ctx.setLineDash([]);

  // Deep turquoise lens circle
  ctx.fillStyle = '#0D5E82';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 215, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.clip();
  drawImmortalJellyfish(ctx, {
    x: 0,
    y: -15,
    scale: 1.52,
    t: localT,
    glow: 0.85,
    happy: true,
  });
  ctx.restore();

  // 10x Badge
  ctx.fillStyle = PALETTE.amber;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(85, -210, 108, 52, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('10×', 139, -183);
  ctx.restore();

  drawPopLabel(ctx, 'TIRNAKTAN BİLE KÜÇÜK!', 475, 345, localT - 0.1, {
    fill: PALETTE.turquoise,
    size: 54,
    maxW: 780,
  });

  // Mediterranean badge slams in right on "ve Akdeniz'de bile yaşıyor!"
  if (medAge >= 0) {
    drawRubberStamp(ctx, "AKDENİZ'DE YAŞIYOR!", 485, 1140, medAge, {
      width: 560,
      height: 112,
      angle: -0.05,
      color: PALETTE.cobalt,
    });
  }

  drawLowerThird(
    ctx,
    'Ölümsüz Denizanası',
    'Turritopsis dohrnii · ~4.5 mm · Akdeniz',
    localT - 0.08,
    1345
  );

  drawVignette(ctx, 0.2);
}

// ---------------------------------------------------------------------------
// SHOT 3: Biological Reset Cycle — "Yaralandığında ya da yaşlandığında ölmek yerine hücrelerini sıfırlayıp en başa dönüyor."
// ---------------------------------------------------------------------------
function renderJellyShot3CellReset(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  drawOceanSet(ctx, 'cell_lab', 0, 0, 1);

  drawLocationTag(ctx, 'HÜCRE DÖNÜŞÜMÜ · SIFIRLAMA', localT, 254);

  const resetP = easeInOutCubic(remap(localT, dur * 0.25, dur * 0.85));

  // Large luminous circular cycle track
  const cx = 475;
  const cy = 885;
  const rad = 265;

  ctx.save();
  ctx.strokeStyle = 'rgba(93, 224, 232, 0.28)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.stroke();

  // Animated glowing golden progress arc tracing the reset cycle!
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + resetP * Math.PI * 2);
  ctx.stroke();

  // Orbiting glowing stem cell sparkles along the arc tip!
  const tipAngle = -Math.PI / 2 + resetP * Math.PI * 2;
  const tx = cx + Math.cos(tipAngle) * rad;
  const ty = cy + Math.sin(tipAngle) * rad;
  ctx.fillStyle = PALETTE.amber;
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(tx, ty, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Top node: Adult Jellyfish (injured/aged -> resetting)
  drawImmortalJellyfish(ctx, {
    x: cx,
    y: cy - rad,
    scale: 0.92,
    t: localT,
    aged: 1 - resetP,
    glow: 0.65,
  });

  // Bottom node: Reborn Baby Polyp Colony!
  const polypPop = easeOutBack(remap(localT, dur * 0.45, dur * 0.78), 1.35);
  if (polypPop > 0.02) {
    drawBabyPolyp(ctx, cx, cy + rad - 12, 0.95 * polypPop, localT);
  }

  // Center Glowing RESET Badge
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 1 + Math.sin(localT * 6) * 0.04;
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(8, 34, 53, 0.92)';
  ctx.strokeStyle = PALETTE.turquoiseLight;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `900 72px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('↺', 0, -24);
  ctx.fillStyle = PALETTE.white;
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillText('HÜCRE', 0, 34);
  ctx.fillText('SIFIRLAMA', 0, 66);
  ctx.restore();

  drawPopLabel(ctx, 'EN BAŞA DÖNÜYOR!', 475, 420, localT - 0.15, {
    fill: PALETTE.turquoiseLight,
    size: 56,
    maxW: 760,
  });

  // Bottom readout bar
  ctx.save();
  ctx.translate(475, 1385);
  ctx.fillStyle = 'rgba(8, 34, 53, 0.9)';
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-340, -44, 680, 88, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `900 26px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('YETİŞKİN  →  POLİP (BEBEK)  →  YETİŞKİN', 0, 2);
  ctx.restore();

  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 4: Unforgettable Analogy — "Tıpkı bir kelebeğin tekrar tırtıla dönmesi gibi!"
// ---------------------------------------------------------------------------
function drawButterfly(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number) {
  const flap = 0.72 + Math.abs(Math.sin(t * 11)) * 0.34;
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 5) * 10);
  ctx.scale(s, s);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';

  // Left & Right Wings
  [-1, 1].forEach((dir) => {
    ctx.save();
    ctx.scale(dir * flap, 1);
    // Upper wing (warm amber)
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.moveTo(8, -10);
    ctx.bezierCurveTo(68, -95, 140, -52, 92, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cobalt wing spot
    ctx.fillStyle = PALETTE.cobalt;
    ctx.beginPath();
    ctx.arc(64, -34, 16, 0, Math.PI * 2);
    ctx.fill();

    // Lower wing (coral-amber)
    ctx.fillStyle = PALETTE.coralLight;
    ctx.beginPath();
    ctx.moveTo(8, 6);
    ctx.bezierCurveTo(88, 12, 86, 86, 12, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Body & antennae
  ctx.fillStyle = PALETTE.charcoal;
  ctx.beginPath();
  ctx.roundRect(-10, -42, 20, 96, 10);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, -40);
  ctx.quadraticCurveTo(-24, -72, -34, -64);
  ctx.moveTo(4, -40);
  ctx.quadraticCurveTo(24, -72, 34, -64);
  ctx.stroke();
  ctx.restore();
}

function drawCaterpillar(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';

  // Green leaf perch
  ctx.fillStyle = PALETTE.oliveDark;
  ctx.beginPath();
  ctx.ellipse(0, 44, 138, 28, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 5 cheerful bouncy segments
  for (let i = 4; i >= 0; i--) {
    const sx = -84 + i * 38;
    const inch = Math.sin(t * 7 + i * 0.9) * 8;
    ctx.fillStyle = i % 2 === 0 ? PALETTE.olive : '#8FD448';
    ctx.beginPath();
    ctx.arc(sx, 10 + inch, i === 0 ? 32 : 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Cute face on leftmost head segment
  const headY = 10 + Math.sin(t * 7) * 8;
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-96, headY - 6, 5, 0, Math.PI * 2);
  ctx.arc(-78, headY - 6, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-87, headY + 6, 8, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();
}

function renderJellyShot4ButterflyGag(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  drawOceanSet(ctx, 'notebook_paper', 0, 0, 1);

  drawPopLabel(ctx, 'KELEBEK ↺ TIRTIL GİBİ!', 475, 345, localT, {
    fill: PALETTE.coral,
    size: 56,
    maxW: 780,
  });

  // Butterfly on upper-right
  const bfPop = easeOutBack(remap(localT, 0, 0.35), 1.3);
  drawButterfly(ctx, 685, 650, 1.32 * bfPop, localT);

  // Big bold curved comic REWIND arrow sweeping from Butterfly -> Caterpillar!
  const arrowP = easeOutCubic(remap(localT, 0.25, dur * 0.62));
  ctx.save();
  ctx.strokeStyle = PALETTE.cobalt;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(575, 760);
  ctx.quadraticCurveTo(445, 845, lerp(575, 365, arrowP), lerp(760, 880, arrowP));
  ctx.stroke();
  if (arrowP > 0.6) {
    ctx.beginPath();
    ctx.moveTo(365, 880);
    ctx.lineTo(412, 855);
    ctx.moveTo(365, 880);
    ctx.lineTo(395, 924);
    ctx.stroke();
  }
  ctx.restore();

  // Cheerful Caterpillar popping in at center-right/bottom-right!
  const catPop = easeOutBack(remap(localT, 0.45, 0.92), 1.5);
  if (catPop > 0.02) {
    drawCaterpillar(ctx, 565, 1075, 1.25 * catPop, localT);
  }

  // oriwood bottom-left pointing excitedly up at the gag (100% clear of art!)
  drawChar(ctx, {
    x: 185,
    y: 1550,
    scale: 0.84,
    t: localT,
    face: 0.55,
    pose: 'point',
    emotion: 'excited',
    imageHead: true,
    headCanvas: state.headCanvas,
    showMissingPlaceholder: !state.isExporting,
  });

  drawVignette(ctx, 0.2);
}

// ---------------------------------------------------------------------------
// SHOT 5: Smart Caveat — "Elbette bir balığa yem olursa ölür, ama yaşlılıktan asla ölmüyor."
// ---------------------------------------------------------------------------
function drawReefFish(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, chomp: number) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 5) * 10);
  ctx.scale(s, s);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';

  // Swishing tail fin on right (fish faces left toward jellyfish!)
  const wag = Math.sin(t * 14) * 14;
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(85, 0);
  ctx.lineTo(152, -52 + wag);
  ctx.lineTo(136, wag * 0.4);
  ctx.lineTo(152, 52 + wag);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Plump striped orange-coral body
  ctx.fillStyle = '#F28B3C';
  ctx.beginPath();
  ctx.ellipse(0, 0, 108, 72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cream reef stripe
  ctx.save();
  ctx.clip();
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(10, -80, 32, 160);
  ctx.strokeRect(10, -80, 32, 160);
  ctx.restore();
  ctx.stroke();

  // Big cartoon mouth chomp on left
  ctx.fillStyle = '#0D4D72';
  ctx.beginPath();
  ctx.moveTo(-40, 12);
  ctx.lineTo(-112, -10 - chomp * 24);
  ctx.lineTo(-112, 34 + chomp * 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Expressive eye
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.arc(-48, -22, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-54, -22, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function renderJellyShot5Caveat(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  drawOceanSet(ctx, 'deep_aqua', 0, 0, 1.02);
  drawRisingBubbles(ctx, localT, 355, 14);

  const flipT = dur * 0.48; // right on "ama yaşlılıktan asla ölmüyor"
  const flipAge = localT - flipT;

  if (flipAge < 0) {
    // Beat A: Reef fish lunges in from right!
    const lungeP = easeOutCubic(remap(localT, 0, flipT * 0.85));
    const chomp = Math.abs(Math.sin(localT * 12));

    drawImmortalJellyfish(ctx, {
      x: 265,
      y: 920,
      scale: 1.38,
      t: localT,
      glow: 0.6,
    });
    drawReefFish(ctx, lerp(1080, 665, lungeP), 915, 1.38, localT, chomp);

    drawRubberStamp(ctx, 'YEM OLURSA ÖLÜR', 475, 480, localT - 0.3, {
      width: 560,
      height: 116,
      angle: -0.07,
      color: PALETTE.coral,
    });
  } else {
    // Beat B: Fish swims off, serene infinite halo around immortal jellyfish!
    const haloP = easeOutBack(remap(flipAge, 0, 0.48), 1.35);

    ctx.save();
    ctx.translate(475, 920);
    ctx.scale(haloP, haloP);
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 10;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, 235, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    drawImmortalJellyfish(ctx, {
      x: 475,
      y: 910,
      scale: 1.85,
      t: localT,
      glow: 1.0,
      happy: true,
    });

    drawPopLabel(ctx, 'YAŞLILIKTAN ASLA ÖLMÜYOR!', 475, 440, flipAge, {
      fill: PALETTE.amber,
      size: 54,
      maxW: 780,
    });

    // Infinity shield readout at bottom
    ctx.save();
    ctx.translate(475, 1380);
    ctx.fillStyle = 'rgba(8, 34, 53, 0.9)';
    ctx.strokeStyle = PALETTE.turquoiseLight;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-295, -46, 590, 92, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 32px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('∞  BİYOLOJİK ÖLÜMSÜZLÜK', 0, 2);
    ctx.restore();
  }

  drawVignette(ctx, 0.28);
}

// ---------------------------------------------------------------------------
// SHOT 6: Sunlit Mediterranean Coast + "Öğrenci Saha Defteri · Benim Yorumum"
// ---------------------------------------------------------------------------
function renderJellyShot6Opinion(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const camX = lerp(-18, 16, easeInOutCubic(remap(localT, 0, dur)));
  drawCachedSet(ctx, 'mediterranean_hill', camX, 0, 1.03);

  // Floating translucent sea-lens bubble on right showing the glowing Akdeniz jellyfish!
  const bubblePop = easeOutBack(remap(localT, 0.2, 0.72), 1.3);
  ctx.save();
  ctx.translate(675, 935);
  ctx.scale(bubblePop, bubblePop);
  ctx.fillStyle = 'rgba(13, 94, 130, 0.88)';
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 168, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.clip();
  drawImmortalJellyfish(ctx, {
    x: 0,
    y: -10,
    scale: 1.15,
    t: localT,
    glow: 0.9,
    happy: true,
  });
  ctx.restore();
  ctx.restore();

  // oriwood walks in smoothly, performs signature cap-tap, then gestures openly!
  const walkEnd = 1.05;
  const walkP = easeOutCubic(remap(localT, 0, walkEnd));
  const charX = lerp(-110, 275, walkP);
  const isWalking = localT < walkEnd;
  const isTipHat = localT >= walkEnd && localT < walkEnd + 1.05;

  drawChar(ctx, {
    x: charX,
    y: 1505,
    scale: 1.18,
    t: localT,
    face: 0.45,
    walkPhase: isWalking ? localT * 10.5 : 0,
    pose: isWalking ? 'idle' : isTipHat ? 'tiphat' : 'explain',
    emotion: isWalking ? 'curious' : 'confident',
    imageHead: true,
    headCanvas: state.headCanvas,
    showMissingPlaceholder: !state.isExporting,
  });

  // Channel signature "Öğrenci Saha Defteri" card carrying Orhan's exact Benim Yorumum!
  drawSignatureNote(
    ctx,
    'ÖĞRENCİ SAHA DEFTERİ · BENİM YORUMUM',
    'Doğanın bu biyolojik sıfırlama kodu insanı hayrete düşüren tam bir mucize.',
    localT - 0.45,
    272
  );

  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 7: Smooth Continuous Pull-Back into 3-Panel Comic Strip + Viewer Question!
// ---------------------------------------------------------------------------
function renderJellyShot7ComicFinale(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const pullP = easeInOutCubic(remap(localT, 1.05, 1.72));
  const comicAge = Math.max(0, localT - 1.32);

  // Deep ocean-slate desk revealed smoothly behind the pulling-back paper!
  ctx.fillStyle = PALETTE.nightBg;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  const leftM = 62;
  const fullW = 836;
  const gap = 22;
  const halfW = (fullW - gap) / 2;

  // --- CONTINUOUS PANEL 3 (morphs smoothly from full-screen warm sand paper!) ---
  const p3Cx = lerp(VIDEO_WIDTH / 2, leftM + fullW / 2, pullP);
  const p3Cy = lerp(VIDEO_HEIGHT / 2, 1110, pullP);
  const p3W = lerp(VIDEO_WIDTH + 20, fullW, pullP);
  const p3H = lerp(VIDEO_HEIGHT + 20, 710, pullP);
  const p3Rad = lerp(0, 18, pullP);

  ctx.save();
  ctx.translate(p3Cx, p3Cy);

  if (pullP > 0.05) {
    ctx.fillStyle = `rgba(0, 0, 0, ${0.38 * pullP})`;
    ctx.beginPath();
    ctx.roundRect(-p3W / 2 + 12, -p3H / 2 + 16, p3W, p3H, p3Rad);
    ctx.fill();
  }

  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.roundRect(-p3W / 2, -p3H / 2, p3W, p3H, p3Rad);
  ctx.fill();

  ctx.save();
  ctx.clip();

  if (pullP > 0.05) {
    ctx.save();
    ctx.globalAlpha = pullP * 0.22;
    ctx.fillStyle = PALETTE.turquoise;
    for (let i = 0; i < 12; i++) {
      const a0 = (i * Math.PI) / 6 + localT * 0.14;
      ctx.beginPath();
      ctx.moveTo(-180, 90);
      ctx.lineTo(-180 + Math.cos(a0) * 960, 90 + Math.sin(a0) * 960);
      ctx.lineTo(-180 + Math.cos(a0 + 0.14) * 960, 90 + Math.sin(a0 + 0.14) * 960);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Beat A: Glowing golden "HAYATI SIFIRLA ↺" button fades smoothly out during pull-back!
  const beatAAlpha = 1 - easeOutCubic(remap(localT, 1.05, 1.55));
  if (beatAAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = beatAAlpha;
    const btnPulse = 1 + Math.sin(localT * 8) * 0.04;
    ctx.save();
    ctx.scale(btnPulse, btnPulse);
    ctx.fillStyle = PALETTE.turquoise;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, -10, 175, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `900 118px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↺', 0, -28);
    ctx.fillStyle = PALETTE.white;
    ctx.font = `900 32px ${FONT_DISPLAY}`;
    ctx.fillText('SIFIRLA', 0, 74);
    ctx.restore();

    drawPopLabel(ctx, 'SEN KULLANIR MIYDIN?', -10, -340, localT, {
      fill: PALETTE.cobalt,
      size: 58,
      maxW: 760,
    });
    ctx.restore();
  }

  // Beat B inside Panel 3: oriwood + Bold Viewer Engagement Question Card!
  const beatBAlpha = easeOutCubic(remap(localT, 1.28, 1.8));
  if (beatBAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = beatBAlpha;

    const charRise = easeOutCubic(remap(localT, 1.32, 1.88));
    drawChar(ctx, {
      x: -205,
      y: lerp(475, 375, charRise),
      scale: 1.06,
      t: localT,
      face: 0.4,
      pose: localT > 2.5 ? 'tiphat' : 'point',
      emotion: 'curious',
      imageHead: true,
      headCanvas: state.headCanvas,
      showMissingPlaceholder: !state.isExporting,
    });

    const bannerPop = easeOutBack(remap(localT, 1.48, 2.02), 1.25);
    ctx.save();
    ctx.translate(155, -20);
    ctx.scale(bannerPop, bannerPop);
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.roundRect(-235, -148, 470, 296, 20);
    ctx.fill();
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 6;
    ctx.stroke();

    drawFittedText(
      ctx,
      'HAYATI SIFIRLAR MIYDIN?',
      0,
      -42,
      410,
      '900 italic',
      46,
      FONT_HAND,
      PALETTE.amber,
      undefined,
      'center',
      2
    );
    drawFittedText(
      ctx,
      'Fikrini yorumlarda paylaş!',
      0,
      58,
      400,
      '700',
      26,
      FONT_DISPLAY,
      PALETTE.white,
      undefined,
      'center',
      1
    );
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 28px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.watermarkText || '@oriwoodkid', 0, 112);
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

  // --- TOP PANELS 1 & 2 gliding smoothly from left & right! ---
  const p1 = easeOutBack(remap(comicAge, 0.05, 0.52), 1.15);
  const p2 = easeOutBack(remap(comicAge, 0.24, 0.72), 1.15);

  if (p1 > 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp01(p1 * 1.4);
    ctx.translate(lerp(-240, leftM + halfW / 2, p1), 495);
    ctx.fillStyle = '#0D5E82';
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-halfW / 2, -210, halfW, 420, 16);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.clip();
    drawImmortalJellyfish(ctx, {
      x: 0,
      y: 28,
      scale: 1.25,
      t: localT,
      glow: 0.75,
      happy: true,
    });
    ctx.restore();
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(-halfW / 2 + 14, -196, 206, 48);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `900 24px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('1. ↺ SIFIRLAR', -halfW / 2 + 117, -163);
    ctx.restore();
  }

  if (p2 > 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp01(p2 * 1.4);
    ctx.translate(lerp(VIDEO_WIDTH + 240, leftM + halfW + gap + halfW / 2, p2), 495);
    ctx.fillStyle = PALETTE.cobaltDark;
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-halfW / 2, -210, halfW, 420, 16);
    ctx.fill();
    ctx.stroke();
    drawBabyPolyp(ctx, 0, 52, 1.1, localT);
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 28px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('~4.5 mm · AKDENİZ', 0, 162);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(-halfW / 2 + 14, -196, 202, 48);
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 24px ${FONT_MONO}`;
    ctx.fillText('2. POLİP', -halfW / 2 + 115, -163);
    ctx.restore();
  }

  // Calm closing vignette settle during the final 0.48s closing hold!
  const endRemain = Math.max(0, dur - localT);
  const settleDark = endRemain < 0.45 ? (1 - endRemain / 0.45) * 0.24 : 0;
  drawVignette(ctx, 0.24 + settleDark);
  if (settleDark > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(16, 30, 27, ${settleDark})`;
    ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
    ctx.restore();
  }
}

export function renderJellyfishShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  dur: number,
  state: RenderState
): boolean {
  switch (shot.kind) {
    case 'jelly_rewind_hook':
      renderJellyShot1Hook(ctx, localT, dur);
      return true;
    case 'jelly_scale_mediterranean':
      renderJellyShot2Scale(ctx, localT, dur);
      return true;
    case 'jelly_cell_reset':
      renderJellyShot3CellReset(ctx, localT, dur);
      return true;
    case 'jelly_butterfly_gag':
      renderJellyShot4ButterflyGag(ctx, localT, dur, state);
      return true;
    case 'jelly_fish_caveat':
      renderJellyShot5Caveat(ctx, localT, dur);
      return true;
    case 'jelly_akdeniz_opinion':
      renderJellyShot6Opinion(ctx, localT, dur, state);
      return true;
    case 'jelly_comic_finale':
      renderJellyShot7ComicFinale(ctx, localT, dur, state);
      return true;
    default:
      return false;
  }
}
