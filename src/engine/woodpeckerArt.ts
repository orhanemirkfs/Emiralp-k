import { PALETTE, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';
import {
  clamp01,
  FONT_DISPLAY,
  FONT_MONO,
  mulberry32,
} from './drawingHelpers';

// ---------------------------------------------------------------------------
// Cached Fresh Background Sets for Woodpecker Episode (Zero Reuse from Ep. 1!)
// ---------------------------------------------------------------------------
export type WoodpeckerSetKind =
  | 'pine_trunk'
  | 'chalkboard_room'
  | 'xray_slate'
  | 'scale_paper'
  | 'pine_clearing';

const wpBgCache = new Map<WoodpeckerSetKind, HTMLCanvasElement>();
const OX = 160;
const OY = 160;

function drawGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  count: number,
  color: string
) {
  const rand = mulberry32(seed);
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.fillRect(rand() * w, rand() * h, 1.8, 1.8);
  }
}

export function getWoodpeckerSet(kind: WoodpeckerSetKind): HTMLCanvasElement {
  const hit = wpBgCache.get(kind);
  if (hit) return hit;

  const cw = VIDEO_WIDTH + OX * 2;
  const ch = VIDEO_HEIGHT + OY * 2;
  const off = document.createElement('canvas');
  off.width = cw;
  off.height = ch;
  const ctx = off.getContext('2d')!;
  ctx.translate(OX, OY);

  if (kind === 'pine_trunk') {
    const rand = mulberry32(512);
    // Deep sunlit cedar & pine forest canopy backdrop
    const bg = ctx.createLinearGradient(0, -OY, 0, VIDEO_HEIGHT + OY);
    bg.addColorStop(0, '#9AD9D0');
    bg.addColorStop(0.5, '#599B7F');
    bg.addColorStop(1, '#264F45');
    ctx.fillStyle = bg;
    ctx.fillRect(-OX, -OY, cw, ch);

    // Distant blurred-feel pine trunks
    [-40, 140, 320, 520].forEach((tx, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(34, 68, 56, 0.45)' : 'rgba(22, 48, 42, 0.35)';
      ctx.fillRect(tx, -OY, 56 + idx * 14, ch);
    });

    // Diagonal golden morning light beams
    ctx.fillStyle = 'rgba(255, 245, 200, 0.22)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-60 + i * 240, -OY);
      ctx.lineTo(75 + i * 240, -OY);
      ctx.lineTo(-180 + i * 240, VIDEO_HEIGHT + OY);
      ctx.lineTo(-320 + i * 240, VIDEO_HEIGHT + OY);
      ctx.closePath();
      ctx.fill();
    }

    // Thick vertical pine tree trunk occupying the right 38% of frame!
    const trunkX = 685;
    const trunkGrad = ctx.createLinearGradient(trunkX, 0, VIDEO_WIDTH + OX, 0);
    trunkGrad.addColorStop(0, '#A86E42');
    trunkGrad.addColorStop(0.32, PALETTE.wood);
    trunkGrad.addColorStop(1, PALETTE.woodDark);
    ctx.fillStyle = trunkGrad;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(trunkX, -OY);
    ctx.quadraticCurveTo(trunkX - 24, 900, trunkX + 12, VIDEO_HEIGHT + OY);
    ctx.lineTo(VIDEO_WIDTH + OX, VIDEO_HEIGHT + OY);
    ctx.lineTo(VIDEO_WIDTH + OX, -OY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rich vertical ink bark ridges & knots
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4.5;
    for (let i = 0; i < 18; i++) {
      const bx = trunkX + 32 + rand() * 340;
      const by = -80 + rand() * 1920;
      const blen = 120 + rand() * 240;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx - 12 + rand() * 24, by + blen * 0.5, bx + 4, by + blen);
      ctx.stroke();
    }

    // Pine needle bough extending top-left
    ctx.fillStyle = '#2E663D';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(trunkX, 260);
    ctx.quadraticCurveTo(440, 290, 220, 170);
    ctx.quadraticCurveTo(430, 140, trunkX, 150);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawGrain(ctx, cw, ch, 513, 450, 'rgba(20,25,31,0.06)');
  } else if (kind === 'chalkboard_room') {
    // Warm classroom studio wall behind wood-framed emerald chalkboard
    ctx.fillStyle = '#E8DEC8';
    ctx.fillRect(-OX, -OY, cw, ch);

    // Subtle vertical wallpaper stripes
    ctx.fillStyle = 'rgba(196, 178, 142, 0.25)';
    for (let x = -OX; x < VIDEO_WIDTH + OX; x += 72) {
      ctx.fillRect(x, -OY, 34, ch);
    }

    // Large emerald chalkboard occupying central safe area
    const bx = 46;
    const by = 240;
    const bw = 880;
    const bh = 1140;

    // Wooden outer frame
    ctx.fillStyle = PALETTE.wood;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(bx - 22, by - 22, bw + 44, bh + 44, 18);
    ctx.fill();
    ctx.stroke();

    // Emerald slate surface
    const slate = ctx.createRadialGradient(bx + bw / 2, by + bh / 2, 100, bx + bw / 2, by + bh / 2, 740);
    slate.addColorStop(0, '#2F5C47');
    slate.addColorStop(1, PALETTE.chalkboardDark);
    ctx.fillStyle = slate;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    // Subtle dusty chalk wipe clouds on board
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.beginPath();
    ctx.ellipse(bx + 420, by + 440, 310, 180, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Wooden chalk ledge + chalk pieces + felt eraser at bottom of board
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(bx - 30, by + bh + 18, bw + 60, 32);
    ctx.strokeRect(bx - 30, by + bh + 18, bw + 60, 32);

    ctx.fillStyle = PALETTE.white;
    ctx.fillRect(bx + 110, by + bh + 6, 56, 12);
    ctx.fillStyle = PALETTE.amber;
    ctx.fillRect(bx + 180, by + bh + 6, 44, 12);
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx + 680, by + bh - 8, 92, 26);
    ctx.strokeRect(bx + 680, by + bh - 8, 92, 26);

    // Lower wooden lab workbench
    ctx.fillStyle = '#B88450';
    ctx.fillRect(-OX, 1520, cw, 560);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-OX, 1520);
    ctx.lineTo(VIDEO_WIDTH + OX, 1520);
    ctx.stroke();

    drawGrain(ctx, cw, ch, 709, 520, 'rgba(255,255,255,0.04)');
  } else if (kind === 'xray_slate') {
    // High-contrast charcoal biomechanics lab slate (#172330)
    const g = ctx.createRadialGradient(480, 900, 120, 480, 900, 1180);
    g.addColorStop(0, '#223548');
    g.addColorStop(1, '#121C27');
    ctx.fillStyle = g;
    ctx.fillRect(-OX, -OY, cw, ch);

    ctx.strokeStyle = 'rgba(93, 224, 232, 0.1)';
    ctx.lineWidth = 2;
    for (let x = -OX; x <= VIDEO_WIDTH + OX; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, -OY);
      ctx.lineTo(x, VIDEO_HEIGHT + OY);
      ctx.stroke();
    }
    for (let y = -OY; y <= VIDEO_HEIGHT + OY; y += 60) {
      ctx.beginPath();
      ctx.moveTo(-OX, y);
      ctx.lineTo(VIDEO_WIDTH + OX, y);
      ctx.stroke();
    }
    drawGrain(ctx, cw, ch, 811, 340, 'rgba(255,255,255,0.04)');
  } else if (kind === 'scale_paper') {
    // Warm drafting sand paper with metric graduation ticks
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(-OX, -OY, cw, ch);
    const rg = ctx.createRadialGradient(480, 900, 100, 480, 900, 1100);
    rg.addColorStop(0, 'rgba(255,255,255,0.34)');
    rg.addColorStop(1, 'rgba(182,150,104,0.22)');
    ctx.fillStyle = rg;
    ctx.fillRect(-OX, -OY, cw, ch);

    // Drafting ruler ticks along left margin
    ctx.strokeStyle = 'rgba(20, 25, 31, 0.2)';
    ctx.lineWidth = 3;
    for (let y = 240; y <= 1520; y += 32) {
      const len = y % 128 === 0 ? 34 : 18;
      ctx.beginPath();
      ctx.moveTo(42, y);
      ctx.lineTo(42 + len, y);
      ctx.stroke();
    }
    drawGrain(ctx, cw, ch, 907, 520, 'rgba(80,60,34,0.07)');
  } else if (kind === 'pine_clearing') {
    // Golden hour sunlit Anatolian/Mediterranean pine clearing (warm amber sky + tall pines)
    const sky = ctx.createLinearGradient(0, -OY, 0, 1180);
    sky.addColorStop(0, '#4FA9D8');
    sky.addColorStop(0.55, '#CBE9DE');
    sky.addColorStop(1, '#FBE2A8');
    ctx.fillStyle = sky;
    ctx.fillRect(-OX, -OY, cw, ch);

    // Soft warm sun glow behind distant ridge
    const sun = ctx.createRadialGradient(760, 740, 20, 760, 740, 420);
    sun.addColorStop(0, 'rgba(255, 245, 204, 0.85)');
    sun.addColorStop(1, 'rgba(255, 245, 204, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(-OX, -OY, cw, 1300);

    // Distant blue-green mountain ridge
    ctx.fillStyle = '#538685';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-OX, 1080);
    ctx.quadraticCurveTo(280, 910, 620, 1020);
    ctx.quadraticCurveTo(920, 930, VIDEO_WIDTH + OX, 1060);
    ctx.lineTo(VIDEO_WIDTH + OX, 1400);
    ctx.lineTo(-OX, 1400);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stylized pine trees flanking left & right
    const drawPine = (px: number, py: number, s: number) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(s, s);
      ctx.fillStyle = PALETTE.woodDark;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 6;
      ctx.fillRect(-20, 0, 40, 220);
      ctx.strokeRect(-20, 0, 40, 220);
      [0, -90, -170].forEach((ty, i) => {
        const w = 135 - i * 24;
        ctx.fillStyle = i % 2 === 0 ? '#2E6A44' : '#3E8453';
        ctx.beginPath();
        ctx.moveTo(0, ty - 140);
        ctx.lineTo(w, ty + 30);
        ctx.lineTo(-w, ty + 30);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    };
    drawPine(95, 1080, 1.05);
    drawPine(955, 1060, 1.2);

    // Foreground meadow & forest path
    ctx.fillStyle = '#68A944';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-OX, 1270);
    ctx.quadraticCurveTo(540, 1215, VIDEO_WIDTH + OX, 1285);
    ctx.lineTo(VIDEO_WIDTH + OX, VIDEO_HEIGHT + OY);
    ctx.lineTo(-OX, VIDEO_HEIGHT + OY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E6C287';
    ctx.beginPath();
    ctx.moveTo(-OX, 1385);
    ctx.quadraticCurveTo(520, 1340, VIDEO_WIDTH + OX, 1405);
    ctx.lineTo(VIDEO_WIDTH + OX, VIDEO_HEIGHT + OY);
    ctx.lineTo(-OX, VIDEO_HEIGHT + OY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pine branch jutting in from right for woodpecker perch
    ctx.fillStyle = PALETTE.wood;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(VIDEO_WIDTH + OX, 940);
    ctx.quadraticCurveTo(840, 955, 620, 995);
    ctx.lineTo(630, 1030);
    ctx.quadraticCurveTo(850, 995, VIDEO_WIDTH + OX, 995);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawGrain(ctx, cw, ch, 919, 440, 'rgba(20,25,31,0.06)');
  }

  wpBgCache.set(kind, off);
  return off;
}

export function drawWoodpeckerSet(
  ctx: CanvasRenderingContext2D,
  kind: WoodpeckerSetKind,
  camX = 0,
  camY = 0,
  camZoom = 1
) {
  const cached = getWoodpeckerSet(kind);
  ctx.save();
  ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT / 2);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-VIDEO_WIDTH / 2 - camX, -VIDEO_HEIGHT / 2 - camY);
  ctx.drawImage(cached, -OX, -OY);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Species-Specific Great Spotted Woodpecker (100% Vector, ZERO Ring/Frame!)
// ---------------------------------------------------------------------------
export interface WoodpeckerOpts {
  x: number;
  y: number;
  scale?: number;
  t: number;
  facing?: 1 | -1; // 1 = beak points right
  /** 0 = resting upright, >0 = fast pecking strike angle */
  peckPhase?: number;
  /** Optional goofy yellow kitchen sponge helmet for EFSANE panel ONLY */
  spongeHelmet?: boolean;
  /** Perched vertically against tree trunk vs standing on branch */
  verticalPerch?: boolean;
}

export function drawWoodpecker(ctx: CanvasRenderingContext2D, opts: WoodpeckerOpts) {
  const s = opts.scale ?? 1;
  const facing = opts.facing ?? 1;
  const peck = opts.peckPhase ?? 0;

  // Sharp hammer-like swing curve (quick snap forward into bark!)
  const strikeAngle = peck > 0 ? Math.pow(Math.max(0, Math.sin(peck)), 3) * 0.42 - 0.14 : 0;

  ctx.save();
  ctx.translate(opts.x, opts.y);
  ctx.scale(facing * s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Stiff propped tail feathers (acting like a tripod against tree bark!)
  ctx.fillStyle = PALETTE.charcoal;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-28, 36);
  ctx.lineTo(-76, 152);
  ctx.lineTo(-42, 160);
  ctx.lineTo(-10, 56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crimson undertail patch (signature Great Spotted Woodpecker mark)
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.ellipse(-28, 52, 22, 16, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Zygodactyl gripping claws
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  if (opts.verticalPerch) {
    ctx.beginPath();
    ctx.moveTo(28, 12);
    ctx.lineTo(66, 2);
    ctx.moveTo(28, 12);
    ctx.lineTo(64, 24);
    ctx.moveTo(22, 34);
    ctx.lineTo(58, 38);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-6, 56);
    ctx.lineTo(-12, 92);
    ctx.lineTo(8, 94);
    ctx.moveTo(14, 56);
    ctx.lineTo(20, 92);
    ctx.lineTo(38, 94);
    ctx.stroke();
  }

  // Main bird torso (white breast + glossy black & white-spotted wing)
  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, -10, 48, 72, 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Black wing with crisp white spots
  ctx.fillStyle = PALETTE.charcoal;
  ctx.beginPath();
  ctx.ellipse(-20, -2, 34, 62, 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.white;
  [-28, -4, 20].forEach((wy, idx) => {
    ctx.beginPath();
    ctx.ellipse(-24 + idx * 4, wy, 13, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Articulated Neck + Head pivot group (snaps forward like a solid hammer!)
  ctx.save();
  ctx.translate(18, -68);
  ctx.rotate(strikeAngle);

  // Chisel-sharp dark grey beak
  ctx.fillStyle = '#394654';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(28, -26);
  ctx.lineTo(116, -12);
  ctx.lineTo(28, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head silhouette (white cheek + black crown/malar stripe + vivid red nape!)
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.ellipse(2, -22, 38, 34, -0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Glossy black crown cap
  ctx.fillStyle = PALETTE.charcoal;
  ctx.fillRect(-44, -62, 92, 26);
  // Vivid crimson nape patch
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.arc(-28, -32, 20, 0, Math.PI * 2);
  ctx.fill();
  // Characteristic black cheek bar
  ctx.fillStyle = PALETTE.charcoal;
  ctx.fillRect(-20, -4, 52, 11);
  ctx.restore();

  ctx.lineWidth = 6.5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Sharp focused bird eye (ZERO ring/frame!)
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(16, -24, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.arc(18, -26, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Goofy giant yellow kitchen sponge strapped on head ONLY in EFSANE myth panel!
  if (opts.spongeHelmet) {
    ctx.save();
    ctx.translate(4, -64);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#F7D44C';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-52, -36, 108, 56, 14);
    ctx.fill();
    ctx.stroke();
    // Green scouring pad top strip
    ctx.fillStyle = PALETTE.olive;
    ctx.fillRect(-48, -34, 100, 14);
    ctx.strokeRect(-48, -34, 100, 14);
    // Sponge pores
    ctx.fillStyle = '#C99E1F';
    [-26, 2, 28, -10, 18].forEach((px, i) => {
      ctx.beginPath();
      ctx.arc(px, i % 2 === 0 ? -4 : 9, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
    // Chin strap
    ctx.strokeStyle = PALETTE.coral;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-24, 20);
    ctx.lineTo(-10, 62);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore(); // head pivot
  ctx.restore(); // root
}

// ---------------------------------------------------------------------------
// Stylized Cartoon Brain Icon (Human vs Tiny Woodpecker)
// ---------------------------------------------------------------------------
export function drawBrainIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  fillColor: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6 / Math.max(0.55, Math.min(1.4, scale));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.arc(-28, -10, 32, Math.PI * 0.5, Math.PI * 1.6);
  ctx.arc(-4, -26, 30, Math.PI, Math.PI * 1.9);
  ctx.arc(28, -12, 30, Math.PI * 1.2, Math.PI * 0.45);
  ctx.arc(14, 14, 24, 0, Math.PI * 0.85);
  ctx.arc(-18, 12, 24, Math.PI * 0.15, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner gyri folds
  ctx.strokeStyle = 'rgba(20, 25, 31, 0.48)';
  ctx.lineWidth = 4.5 / Math.max(0.55, Math.min(1.4, scale));
  ctx.beginPath();
  ctx.moveTo(-26, -16);
  ctx.quadraticCurveTo(-8, -28, 4, -10);
  ctx.moveTo(-12, 4);
  ctx.quadraticCurveTo(10, -6, 26, 6);
  ctx.moveTo(4, -26);
  ctx.quadraticCurveTo(22, -24, 28, -8);
  ctx.stroke();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Chalkboard Hammer Demonstration Prop (Sponge Hammer vs Solid Steel Hammer)
// ---------------------------------------------------------------------------
export function drawHammerTest(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: 'sponge' | 'solid',
  swingProgress: number, // 0 = raised, 1 = impact!
  impactSquish: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Wooden test block + nail
  ctx.fillStyle = PALETTE.woodLight;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-90, 88, 180, 74, 10);
  ctx.fill();
  ctx.stroke();

  // Nail depth (solid hammer drives nail deep; sponge hammer barely moves it!)
  const nailDriven = kind === 'solid' ? clamp01(impactSquish) * 44 : 0;
  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.fillRect(-7, 26 + nailDriven, 14, 64 - nailDriven);
  ctx.strokeRect(-7, 26 + nailDriven, 14, 64 - nailDriven);
  ctx.fillRect(-22, 18 + nailDriven, 44, 12);
  ctx.strokeRect(-22, 18 + nailDriven, 44, 12);

  // Articulated swinging hammer pivoted from bottom-right handle
  const angle = -0.85 + swingProgress * 0.92;
  ctx.save();
  ctx.translate(105, 76);
  ctx.rotate(angle);

  // Wooden handle
  ctx.fillStyle = PALETTE.wood;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-130, -11, 140, 22, 8);
  ctx.fill();
  ctx.stroke();

  // Hammer head
  ctx.save();
  ctx.translate(-118, 0);
  if (kind === 'sponge') {
    const sq = impactSquish * 0.36;
    ctx.scale(1 + sq, 1 - sq);
    ctx.fillStyle = '#F7D44C';
    ctx.beginPath();
    ctx.roundRect(-36, -54, 72, 108, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.olive;
    ctx.fillRect(-34, -52, 16, 104);
    ctx.strokeRect(-34, -52, 16, 104);
  } else {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-34, -56, 68, 112, 10);
    ctx.fill();
    ctx.stroke();
    // Crisp metallic highlight stripe
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-20, -44, 12, 88);
  }
  ctx.restore();
  ctx.restore();

  // Impact star burst on solid hammer hit!
  if (kind === 'solid' && impactSquish > 0.1) {
    ctx.save();
    ctx.translate(0, 48);
    ctx.fillStyle = PALETTE.amber;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = (i % 2 === 0 ? 44 : 18) * impactSquish;
      const a = (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Result badge text beneath block
  ctx.font = `900 28px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = kind === 'solid' ? PALETTE.turquoiseLight : PALETTE.coralLight;
  ctx.fillText(kind === 'solid' ? 'TAM GÜÇ ✓' : 'ENERJİ KAYBI ✗', 0, 206);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Brass & Ink Balance Scale for Mass Comparison (~1400g vs ~2g)
// ---------------------------------------------------------------------------
export function drawBalanceScale(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tiltRad: number // negative = left heavy (human brain sinks)
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Pedestal base & center pillar
  ctx.fillStyle = PALETTE.charcoal;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-140, 210, 280, 42, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.amberDark;
  ctx.fillRect(-16, -60, 32, 270);
  ctx.strokeRect(-16, -60, 32, 270);

  // Pivot triangle
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(0, -60, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tilting beam
  const halfBeam = 265;
  const lx = -Math.cos(tiltRad) * halfBeam;
  const ly = -60 - Math.sin(tiltRad) * halfBeam;
  const rx = Math.cos(tiltRad) * halfBeam;
  const ry = -60 + Math.sin(tiltRad) * halfBeam;

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.lineTo(rx, ry);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Left Pan (Human Brain — Heavy ~1.400 g!)
  const drawPan = (px: number, py: number, label: string, massText: string, drawObj: () => void) => {
    ctx.save();
    ctx.translate(px, py);
    // Chains
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-76, 130);
    ctx.moveTo(0, 0);
    ctx.lineTo(76, 130);
    ctx.stroke();

    // Object sitting on pan
    ctx.save();
    ctx.translate(0, 126);
    drawObj();
    ctx.restore();

    // Brass bowl pan
    ctx.fillStyle = PALETTE.amber;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-92, 130);
    ctx.quadraticCurveTo(0, 174, 92, 130);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `900 28px ${FONT_DISPLAY}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(label, 0, 206);
    ctx.font = `900 32px ${FONT_MONO}`;
    ctx.fillStyle = PALETTE.cobalt;
    ctx.fillText(massText, 0, 246);
    ctx.restore();
  };

  drawPan(lx, ly, 'İNSAN BEYNİ', '~1.400 g', () => {
    drawBrainIcon(ctx, 0, -48, 1.42, '#F29FA8');
  });

  drawPan(rx, ry, 'AĞAÇKAKAN', '~2 g', () => {
    // Tiny glowing turquoise brain!
    drawBrainIcon(ctx, 0, -18, 0.34, PALETTE.turquoiseLight);
    // Magnifying callout halo above tiny brain
    ctx.strokeStyle = PALETTE.turquoise;
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(0, -18, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  });

  ctx.restore();
}
