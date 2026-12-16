import {
  drawChar,
  FONT_DISPLAY,
  FONT_HAND,
  mulberry32,
  trUpper,
} from './drawingHelpers';
import { PALETTE } from './timeline';

export type BrandTheme = 'akdeniz' | 'defter' | 'tahta';

export const AVATAR_SIZE = 800;
export const BANNER_WIDTH = 2560;
export const BANNER_HEIGHT = 1440;

// Official YouTube Banner Safe Area (visible on ALL devices: mobile, desktop, TV)
export const BANNER_SAFE_W = 1546;
export const BANNER_SAFE_H = 423;
export const BANNER_SAFE_X = Math.round((BANNER_WIDTH - BANNER_SAFE_W) / 2); // 507
export const BANNER_SAFE_Y = Math.round((BANNER_HEIGHT - BANNER_SAFE_H) / 2); // 508

function addSubtleGrain(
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
    const x = rand() * w;
    const y = rand() * h;
    const s = 1.5 + rand() * 3;
    ctx.fillRect(x, y, s, s);
  }
}

function drawInkCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  strokeCol: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-88, 24);
  ctx.quadraticCurveTo(-108, -10, -66, -22);
  ctx.quadraticCurveTo(-46, -66, 0, -54);
  ctx.quadraticCurveTo(46, -66, 66, -20);
  ctx.quadraticCurveTo(106, -12, 90, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMiniWoodpeckerBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Pine branch
  ctx.fillStyle = PALETTE.wood;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-92, 54, 184, 24, 12);
  ctx.fill();
  ctx.stroke();

  // Pine needles
  ctx.strokeStyle = PALETTE.oliveDark;
  ctx.lineWidth = 6;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-66 + i * 16, 62);
    ctx.lineTo(-86 + i * 16, 32);
    ctx.stroke();
  }

  // Tail feathers
  ctx.fillStyle = PALETTE.charcoal;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(26, 26);
  ctx.lineTo(76, 66);
  ctx.lineTo(54, 72);
  ctx.lineTo(14, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Body (white belly + black spotted back)
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.ellipse(-4, 6, 46, 56, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.charcoal;
  ctx.beginPath();
  ctx.ellipse(16, 4, 30, 50, 0.22, -Math.PI * 0.65, Math.PI * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // White wing spots
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.arc(22, -6, 6, 0, Math.PI * 2);
  ctx.arc(28, 12, 5.5, 0, Math.PI * 2);
  ctx.arc(16, 24, 5, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(-20, -54, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crimson crown crest
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(-26, -82);
  ctx.quadraticCurveTo(10, -96, 18, -58);
  ctx.quadraticCurveTo(-2, -62, -26, -82);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Beak (steel chisel)
  ctx.fillStyle = '#4B5563';
  ctx.beginPath();
  ctx.moveTo(-48, -62);
  ctx.lineTo(-96, -52);
  ctx.lineTo(-48, -42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eye
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-30, -56, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.arc(-31.5, -58, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Renders an 800×800 YouTube Channel Profile Picture (optimized for circular avatar crop)
 */
export function renderChannelAvatar(
  ctx: CanvasRenderingContext2D,
  headCanvas: HTMLCanvasElement | null,
  theme: BrandTheme,
  showCircleGuide = false
) {
  const w = AVATAR_SIZE;
  const h = AVATAR_SIZE;
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  if (theme === 'akdeniz') {
    // Vibrant Akdeniz sky + turquoise sea + sunlit hill silhouette
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
    sky.addColorStop(0, '#37ACE5');
    sky.addColorStop(1, '#BCEAF9');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.62);

    drawInkCloud(ctx, 175, 190, 0.72, PALETTE.cobalt);
    drawInkCloud(ctx, 640, 235, 0.6, PALETTE.cobalt);

    // Turquoise sea band
    const sea = ctx.createLinearGradient(0, h * 0.48, 0, h);
    sea.addColorStop(0, '#0D90D1');
    sea.addColorStop(0.45, PALETTE.turquoise);
    sea.addColorStop(1, '#44D8DC');
    ctx.fillStyle = sea;
    ctx.fillRect(0, h * 0.5, w, h * 0.5);

    ctx.strokeStyle = PALETTE.cobalt;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    // Warm sun-burst halo behind character so silhouette pops at 36x36 thumbnail size
    const sun = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.45, 310);
    sun.addColorStop(0, 'rgba(246, 236, 216, 0.88)');
    sun.addColorStop(0.65, 'rgba(244, 184, 58, 0.25)');
    sun.addColorStop(1, 'rgba(244, 184, 58, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);

    // Olive hillside curves at bottom
    ctx.fillStyle = PALETTE.olive;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-20, 640);
    ctx.quadraticCurveTo(220, 565, 440, 630);
    ctx.quadraticCurveTo(640, 675, w + 20, 610);
    ctx.lineTo(w + 20, h + 20);
    ctx.lineTo(-20, h + 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    addSubtleGrain(ctx, w, h, 401, 260, 'rgba(20,25,31,0.05)');
  } else if (theme === 'defter') {
    // Field-notebook cream parchment with ruled lines & subtle amber sunburst
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.5, h * 0.46, 50, w * 0.5, h * 0.46, 360);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.62)');
    glow.addColorStop(1, 'rgba(210, 182, 138, 0.22)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Notebook lines
    ctx.strokeStyle = 'rgba(27, 77, 137, 0.14)';
    ctx.lineWidth = 3;
    for (let y = 80; y < h; y += 54) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Accent turquoise & amber geometric stamp circle behind oriwood
    ctx.fillStyle = PALETTE.turquoise;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.49, 286, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.49, 252, 0, Math.PI * 2);
    ctx.fill();

    addSubtleGrain(ctx, w, h, 402, 340, 'rgba(90,68,40,0.07)');
  } else {
    // Deep forest chalkboard with crisp chalk doodles
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.46, 40, w * 0.5, h * 0.5, 480);
    bg.addColorStop(0, '#2F5C48');
    bg.addColorStop(1, '#193428');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle chalk circle ring
    ctx.strokeStyle = 'rgba(246, 236, 216, 0.28)';
    ctx.lineWidth = 7;
    ctx.setLineDash([18, 14]);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, 308, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Chalk doodle stars
    const stars = [
      [165, 220, 18],
      [645, 200, 15],
      [150, 520, 12],
      [660, 510, 16],
    ];
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 5;
    stars.forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.moveTo(sx - sr, sy);
      ctx.lineTo(sx + sr, sy);
      ctx.moveTo(sx, sy - sr);
      ctx.lineTo(sx, sy + sr);
      ctx.stroke();
    });

    addSubtleGrain(ctx, w, h, 403, 380, 'rgba(255,255,255,0.045)');
  }

  // Hero oriwood character — framed close-up (chest + neck gaiter + completed cap/head + magnifying glass)
  // Large and centered so it reads clearly even at tiny 36×36 YouTube avatar size!
  drawChar(ctx, {
    x: w * 0.47,
    y: 1215,
    scale: 1.88,
    t: 0.4,
    face: 0.25,
    pose: 'magnifying',
    emotion: 'curious',
    imageHead: true,
    headCanvas,
    neckGaiter: true,
  });

  // Subtle decorative ink outer ring inside safe avatar edge
  ctx.strokeStyle = theme === 'tahta' ? PALETTE.amber : PALETTE.ink;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w * 0.472, 0, Math.PI * 2);
  ctx.stroke();

  if (showCircleGuide) {
    // Preview-only circular mask guide showing YouTube's exact circular crop
    ctx.save();
    ctx.fillStyle = 'rgba(13, 20, 31, 0.52)';
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2, true);
    ctx.fill('evenodd');

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Renders a 2560×1440 YouTube Channel Banner with all critical art & typography inside the
 * official 1546×423 cross-device safe zone.
 */
export function renderChannelBanner(
  ctx: CanvasRenderingContext2D,
  headCanvas: HTMLCanvasElement | null,
  theme: BrandTheme,
  tagline: string,
  showSafeGuide = false
) {
  const w = BANNER_WIDTH;
  const h = BANNER_HEIGHT;
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  if (theme === 'akdeniz') {
    // Full-bleed Mediterranean coastline sky -> turquoise sea -> sandy trail
    const sky = ctx.createLinearGradient(0, 0, 0, 740);
    sky.addColorStop(0, '#36A8E2');
    sky.addColorStop(1, '#C4EEFB');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 760);

    drawInkCloud(ctx, 320, 310, 1.3, PALETTE.cobalt);
    drawInkCloud(ctx, 1060, 260, 1.1, PALETTE.cobalt);
    drawInkCloud(ctx, 2180, 330, 1.25, PALETTE.cobalt);

    // Turquoise sea across the middle
    const sea = ctx.createLinearGradient(0, 680, 0, 1140);
    sea.addColorStop(0, '#0D90D1');
    sea.addColorStop(0.5, PALETTE.turquoise);
    sea.addColorStop(1, '#4CE0E4');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 680, w, 520);

    ctx.strokeStyle = PALETTE.cobalt;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 680);
    ctx.lineTo(w, 680);
    ctx.stroke();

    // Distant rocky coastal headlands on far left & right (TV/Desktop panoramic wings)
    ctx.fillStyle = '#D9B97E';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 440);
    ctx.quadraticCurveTo(280, 480, 560, 640);
    ctx.lineTo(660, 720);
    ctx.lineTo(0, 770);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w, 460);
    ctx.quadraticCurveTo(w - 260, 510, w - 520, 660);
    ctx.lineTo(w - 600, 720);
    ctx.lineTo(w, 770);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Olive hillside & warm sandy foreground
    ctx.fillStyle = PALETTE.olive;
    ctx.beginPath();
    ctx.moveTo(0, 960);
    ctx.quadraticCurveTo(640, 860, 1280, 950);
    ctx.quadraticCurveTo(1920, 1020, w, 920);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const sand = ctx.createLinearGradient(0, 1090, 0, h);
    sand.addColorStop(0, '#F0CA88');
    sand.addColorStop(1, '#CFA059');
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(0, 1110);
    ctx.quadraticCurveTo(1280, 1040, w, 1120);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft center parchment band inside the safe strip so wordmark has razor-sharp contrast
    ctx.save();
    ctx.fillStyle = 'rgba(246, 236, 216, 0.94)';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(BANNER_SAFE_X + 24, BANNER_SAFE_Y + 26, BANNER_SAFE_W - 48, BANNER_SAFE_H - 52, 28);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    addSubtleGrain(ctx, w, h, 501, 650, 'rgba(20,25,31,0.045)');
  } else if (theme === 'defter') {
    // Full field-notebook parchment spread with cobalt blueprint lines & olive/turquoise borders
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, w, h);

    // Top & bottom pine-felt desk margins (visible on TV)
    ctx.fillStyle = PALETTE.chalkboard;
    ctx.fillRect(0, 0, w, 390);
    ctx.fillRect(0, h - 390, w, 390);

    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(0, 390);
    ctx.lineTo(w, 390);
    ctx.moveTo(0, h - 390);
    ctx.lineTo(w, h - 390);
    ctx.stroke();

    // Notebook lines across the cream desk band
    ctx.strokeStyle = 'rgba(27, 77, 137, 0.14)';
    ctx.lineWidth = 3;
    for (let y = 450; y < h - 410; y += 56) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Subtle red-coral margin line
    ctx.strokeStyle = 'rgba(217, 72, 59, 0.26)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(BANNER_SAFE_X + 350, 394);
    ctx.lineTo(BANNER_SAFE_X + 350, h - 394);
    ctx.stroke();

    addSubtleGrain(ctx, w, h, 502, 720, 'rgba(90,68,40,0.06)');
  } else {
    // Deep emerald classroom chalkboard with wooden top/bottom chalk ledges
    const board = ctx.createRadialGradient(w / 2, h / 2, 160, w / 2, h / 2, 1400);
    board.addColorStop(0, '#2E5B47');
    board.addColorStop(1, '#173125');
    ctx.fillStyle = board;
    ctx.fillRect(0, 0, w, h);

    // Wooden frame rails top & bottom (visible on TV)
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(0, 0, w, 370);
    ctx.fillRect(0, h - 370, w, 370);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 370);
    ctx.lineTo(w, 370);
    ctx.moveTo(0, h - 370);
    ctx.lineTo(w, h - 370);
    ctx.stroke();

    // Subtle chalk physics formulas in outer desktop wings
    ctx.fillStyle = 'rgba(246, 236, 216, 0.14)';
    ctx.font = `700 42px ${FONT_HAND}`;
    ctx.textAlign = 'center';
    ctx.fillText('F = m · a', 280, 680);
    ctx.fillText('20 vuruş/sn', 290, 770);
    ctx.fillText('100°C', 2280, 690);
    ctx.fillText('P < P_eşik', 2270, 770);

    addSubtleGrain(ctx, w, h, 503, 750, 'rgba(255,255,255,0.04)');
  }

  // --- SAFE ZONE CONTENT (1546 × 423 centered at x=507..2053, y=508..931) ---
  const isDarkCenter = theme === 'tahta';
  const safeMidY = BANNER_SAFE_Y + BANNER_SAFE_H / 2; // 719.5

  // Left side of safe zone: oriwood character (cleanly clipped to safe card bottom!)
  ctx.save();
  ctx.beginPath();
  if (theme === 'akdeniz') {
    ctx.roundRect(BANNER_SAFE_X + 28, BANNER_SAFE_Y - 120, BANNER_SAFE_W - 56, BANNER_SAFE_H + 90, 24);
  } else {
    ctx.rect(BANNER_SAFE_X, BANNER_SAFE_Y - 100, BANNER_SAFE_W, BANNER_SAFE_H + 100);
  }
  ctx.clip();

  drawChar(ctx, {
    x: BANNER_SAFE_X + 210,
    y: BANNER_SAFE_Y + BANNER_SAFE_H + 140,
    scale: 0.96,
    t: 0.5,
    face: 0.35,
    pose: 'magnifying',
    emotion: 'curious',
    imageHead: true,
    headCanvas,
    neckGaiter: true,
  });
  ctx.restore();

  // Center of safe zone: Channel Name Wordmark + Tagline + Topic Strip
  const textCx = w / 2 + 12;

  // Main wordmark: oriwoodkid
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 132px ${FONT_DISPLAY}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 18;
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeText('oriwoodkid', textCx, safeMidY - 56);
  ctx.fillStyle = isDarkCenter ? PALETTE.amber : PALETTE.ink;
  if (!isDarkCenter) {
    // Bold cream/amber pop fill inside thick ink stroke
    ctx.fillStyle = PALETTE.amber;
  }
  ctx.fillText('oriwoodkid', textCx, safeMidY - 56);
  ctx.restore();

  // Hand-lettered tagline directly underneath
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 42px ${FONT_HAND}`;
  ctx.fillStyle = isDarkCenter ? PALETTE.paper : PALETTE.cobalt;
  ctx.fillText(tagline.trim() || 'Doğanın Gizli Mühendisliği', textCx, safeMidY + 52);
  ctx.restore();

  // Clean horizontal field-notebook rule + 3 concise topics
  ctx.save();
  ctx.strokeStyle = isDarkCenter ? 'rgba(246,236,216,0.35)' : 'rgba(20,25,31,0.22)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(textCx - 290, safeMidY + 100);
  ctx.lineTo(textCx + 290, safeMidY + 100);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 28px ${FONT_DISPLAY}`;
  ctx.fillStyle = isDarkCenter ? PALETTE.turquoiseLight : '#3B4856';
  ctx.fillText(
    trUpper('BİLİM  ·  DOĞA  ·  EL ÇİZİMİ SHORTS'),
    textCx,
    safeMidY + 138
  );
  ctx.restore();

  // Right side of safe zone: Hand-drawn Woodpecker & Field-Note Emblem
  ctx.save();
  const badgeCx = BANNER_SAFE_X + BANNER_SAFE_W - 210;
  const badgeCy = safeMidY + 6;
  ctx.fillStyle = isDarkCenter ? 'rgba(246, 236, 216, 0.14)' : PALETTE.turquoiseLight;
  ctx.strokeStyle = isDarkCenter ? PALETTE.paper : PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(badgeCx, badgeCy, 134, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawMiniWoodpeckerBadge(ctx, badgeCx + 8, badgeCy + 14, 1.05);
  ctx.restore();

  // Preview-only YouTube Safe Area Guide (NEVER included when exporting PNG!)
  if (showSafeGuide) {
    ctx.save();
    // Dim outside TV/Desktop areas lightly
    ctx.fillStyle = 'rgba(13, 20, 31, 0.42)';
    ctx.fillRect(0, 0, w, BANNER_SAFE_Y);
    ctx.fillRect(0, BANNER_SAFE_Y + BANNER_SAFE_H, w, h - (BANNER_SAFE_Y + BANNER_SAFE_H));
    ctx.fillRect(0, BANNER_SAFE_Y, BANNER_SAFE_X, BANNER_SAFE_H);
    ctx.fillRect(
      BANNER_SAFE_X + BANNER_SAFE_W,
      BANNER_SAFE_Y,
      w - (BANNER_SAFE_X + BANNER_SAFE_W),
      BANNER_SAFE_H
    );

    // Safe area dashed box
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.setLineDash([20, 14]);
    ctx.strokeRect(BANNER_SAFE_X, BANNER_SAFE_Y, BANNER_SAFE_W, BANNER_SAFE_H);
    ctx.setLineDash([]);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 34px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      'MOBİL + MASAÜSTÜ GÜVENLİ ALAN (1546×423)',
      w / 2,
      BANNER_SAFE_Y - 26
    );
    ctx.restore();
  }

  ctx.restore();
}

export const THUMB_WIDTH = 1280;
export const THUMB_HEIGHT = 720;

export type ThumbnailStyle = 'gorunmez_yuk' | 'sicak_soguk' | 'hormon_bilim';

function drawThumbStickFigure(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    scale: number;
    variant: 'male' | 'female';
    facing: 1 | -1;
    blanket?: boolean;
  }
) {
  const { x, y, scale, variant, facing, blanket } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Torso / Cozy Blanket
  if (blanket) {
    ctx.fillStyle = '#F7EAD2';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-76, -150);
    ctx.quadraticCurveTo(0, -176, 76, -150);
    ctx.lineTo(94, 72);
    ctx.quadraticCurveTo(0, 92, -94, 72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(20, 184, 196, 0.5)';
    ctx.lineWidth = 6;
    for (let by = -105; by <= 30; by += 42) {
      ctx.beginPath();
      ctx.moveTo(-72, by);
      ctx.quadraticCurveTo(0, by + 12, 72, by);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#E8593C';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(-58, -162, 116, 220, 40);
    ctx.fill();
    ctx.stroke();

    // Fanning hot arms
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-52, -120);
    ctx.quadraticCurveTo(-96, -54, -64, 18);
    ctx.moveTo(52, -120);
    ctx.quadraticCurveTo(114, -145, 92, -218);
    ctx.stroke();

    // Motion lines around fanning hand
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(88, -218, 30, -1.1, 0.4);
    ctx.stroke();
  }

  // Head
  ctx.save();
  ctx.translate(0, -225);

  if (variant === 'female') {
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.ellipse(-52, -4, 24, 38, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (variant === 'female') {
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(0, -10, 58, Math.PI * 1.05, Math.PI * 1.92);
    ctx.quadraticCurveTo(12, -28, -52, -16);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-16, -56);
    ctx.quadraticCurveTo(0, -76, 18, -56);
    ctx.stroke();
  }

  // Expressive eyes
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(12, -8, 6.5, 0, Math.PI * 2);
  ctx.arc(34, -8, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Sweat drops for hot male, chattering teeth mouth for cold female!
  if (variant === 'male') {
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-26, -34);
    ctx.quadraticCurveTo(-16, -12, -26, -4);
    ctx.quadraticCurveTo(-36, -12, -26, -34);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(23, 20, 11, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  } else {
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(6, 20);
    ctx.lineTo(14, 14);
    ctx.lineTo(22, 20);
    ctx.lineTo(30, 14);
    ctx.lineTo(38, 20);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Renders a crisp, high-CTR 1280×720 YouTube Video Thumbnail (keeps bottom-right clear of duration badge!)
 */
export function renderVideoThumbnail(
  ctx: CanvasRenderingContext2D,
  headCanvas: HTMLCanvasElement | null,
  headline: string,
  badgeText: string,
  style: ThumbnailStyle
) {
  const w = THUMB_WIDTH;
  const h = THUMB_HEIGHT;
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  if (style === 'gorunmez_yuk') {
    // High-CTR Monochrome Charcoal Noir Cover + Selective Crimson Crack & Golden Drawing Glow!
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#090C10');
    bg.addColorStop(0.55, '#151A22');
    bg.addColorStop(1, '#0B0E13');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Dramatic rain streaks
    ctx.strokeStyle = 'rgba(236, 232, 224, 0.16)';
    ctx.lineWidth = 2.5;
    const rand = mulberry32(909);
    for (let i = 0; i < 65; i++) {
      const rx = rand() * w;
      const ry = rand() * h;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 14, ry + 54);
      ctx.stroke();
    }

    // Subtle crimson tension glow behind the looming invisible boulder on the left!
    const redGlow = ctx.createRadialGradient(340, 390, 20, 340, 390, 340);
    redGlow.addColorStop(0, 'rgba(217, 56, 48, 0.34)');
    redGlow.addColorStop(1, 'rgba(217, 56, 48, 0)');
    ctx.fillStyle = redGlow;
    ctx.fillRect(0, 0, w, h);

    // Towering invisible cracked boulder hovering over Kerem's silhouette on the left third
    ctx.save();
    ctx.translate(275, 340);
    ctx.fillStyle = '#0D1015';
    ctx.strokeStyle = '#ECE8E0';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-150, 40);
    ctx.lineTo(-132, -96);
    ctx.lineTo(-22, -148);
    ctx.lineTo(126, -86);
    ctx.lineTo(148, 38);
    ctx.lineTo(54, 122);
    ctx.lineTo(-88, 114);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Selective Crimson fracture lightning across boulder!
    ctx.strokeStyle = '#FF4E45';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-58, -88);
    ctx.lineTo(-8, -14);
    ctx.lineTo(42, -32);
    ctx.moveTo(-8, -14);
    ctx.lineTo(18, 86);
    ctx.stroke();
    ctx.restore();

    // Hunched monochrome Kerem silhouette carrying the giant boulder
    ctx.save();
    ctx.translate(395, 685);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ECE8E0';
    ctx.fillStyle = '#12161D';
    ctx.lineWidth = 10;
    // Legs
    ctx.beginPath();
    ctx.moveTo(-16, -110);
    ctx.lineTo(-34, 0);
    ctx.moveTo(18, -110);
    ctx.lineTo(36, 0);
    ctx.stroke();
    // Bent torso
    ctx.rotate(0.26);
    ctx.beginPath();
    ctx.roundRect(-48, -258, 96, 156, 36);
    ctx.fill();
    ctx.stroke();
    // Bowed head
    ctx.fillStyle = '#ECE8E0';
    ctx.beginPath();
    ctx.arc(14, -304, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Warm golden glow on Ali's small drawing corner bottom-center/right
    const goldGlow = ctx.createRadialGradient(880, 560, 15, 880, 560, 240);
    goldGlow.addColorStop(0, 'rgba(244, 184, 58, 0.3)');
    goldGlow.addColorStop(1, 'rgba(244, 184, 58, 0)');
    ctx.fillStyle = goldGlow;
    ctx.fillRect(0, 0, w, h);

    // Top-right badge
    const cleanBadge = trUpper(badgeText.trim() || 'KISA FİLM · PSİKOLOJİ');
    ctx.save();
    ctx.translate(870, 182);
    ctx.font = `900 30px ${FONT_DISPLAY}`;
    const bw = Math.max(290, ctx.measureText(cleanBadge).width + 54);
    ctx.fillStyle = 'rgba(12, 15, 20, 0.85)';
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -32, bw, 64, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.amber;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanBadge, 0, 2);
    ctx.restore();

    // Giant stark monochrome + gold headline
    const cleanHeadline = trUpper(headline.trim() || 'GÖRÜNMEZ YÜK');
    ctx.save();
    ctx.translate(870, 342);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    let fontSize = 104;
    ctx.font = `900 ${fontSize}px ${FONT_DISPLAY}`;
    while (ctx.measureText(cleanHeadline).width > 740 && fontSize > 52) {
      fontSize -= 4;
      ctx.font = `900 ${fontSize}px ${FONT_DISPLAY}`;
    }
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#090C10';
    ctx.strokeText(cleanHeadline, 0, 0);
    ctx.fillStyle = '#F4F0E6';
    ctx.fillText(cleanHeadline, 0, 0);
    ctx.restore();

    // Emotional subtitle line in warm gold
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `700 italic 38px ${FONT_HAND}`;
    ctx.textAlign = 'center';
    ctx.fillText('“Abim çok yoruluyor...”', 870, 470);
  } else if (style === 'sicak_soguk') {
    // Left Half: Fiery Warm Coral/Amber Thermal Side
    const warm = ctx.createLinearGradient(0, 0, w * 0.55, h);
    warm.addColorStop(0, '#B83324');
    warm.addColorStop(0.55, '#E25B3A');
    warm.addColorStop(1, '#F49D37');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, w * 0.55, h);

    // Right Half: Icy Deep Teal/Glacier Cold Side
    const cold = ctx.createLinearGradient(w * 0.45, 0, w, h);
    cold.addColorStop(0, '#0D2F4F');
    cold.addColorStop(0.55, '#126D96');
    cold.addColorStop(1, '#3CCCE0');
    ctx.fillStyle = cold;
    ctx.beginPath();
    ctx.moveTo(w * 0.52, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(w * 0.48, h);
    ctx.closePath();
    ctx.fill();

    // Subtle rising heat waves on left
    ctx.strokeStyle = 'rgba(255, 232, 180, 0.34)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const hx = 92 + i * 115;
      ctx.beginPath();
      for (let y = h - 40; y >= 90; y -= 24) {
        const dx = Math.sin(y * 0.032 + i) * 14;
        if (y === h - 40) ctx.moveTo(hx + dx, y);
        else ctx.lineTo(hx + dx, y);
      }
      ctx.stroke();
    }

    // Crisp snowflake crystals on right
    ctx.strokeStyle = 'rgba(230, 252, 255, 0.42)';
    ctx.lineWidth = 4;
    [
      [840, 130, 22],
      [1150, 150, 26],
      [785, 360, 18],
      [1185, 385, 20],
      [965, 210, 15],
    ].forEach(([sx, sy, sr]) => {
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(sx - Math.cos(a) * sr, sy - Math.sin(a) * sr);
        ctx.lineTo(sx + Math.cos(a) * sr, sy + Math.sin(a) * sr);
        ctx.stroke();
      }
    });

    // Dramatic comic lightning seam down the center
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 14;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.52, -10);
    ctx.lineTo(w * 0.485, 195);
    ctx.lineTo(w * 0.525, 340);
    ctx.lineTo(w * 0.48, 520);
    ctx.lineTo(w * 0.51, h + 10);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Left hot character & Right shivering blanketed character
    drawThumbStickFigure(ctx, {
      x: 245,
      y: 625,
      scale: 1.38,
      variant: 'male',
      facing: 1,
      blanket: false,
    });
    drawThumbStickFigure(ctx, {
      x: 1035,
      y: 625,
      scale: 1.38,
      variant: 'female',
      facing: -1,
      blanket: true,
    });

    // oriwood peeking proudly bottom-center with soft halo glow so silhouette pops!
    const centerGlow = ctx.createRadialGradient(w * 0.5, 560, 20, w * 0.5, 560, 220);
    centerGlow.addColorStop(0, 'rgba(246, 236, 216, 0.55)');
    centerGlow.addColorStop(1, 'rgba(246, 236, 216, 0)');
    ctx.fillStyle = centerGlow;
    ctx.beginPath();
    ctx.arc(w * 0.5, 560, 220, 0, Math.PI * 2);
    ctx.fill();

    drawChar(ctx, {
      x: w * 0.5,
      y: 925,
      scale: 1.02,
      t: 0.4,
      face: 0.15,
      pose: 'explain',
      emotion: 'curious',
      imageHead: true,
      headCanvas,
      neckGaiter: true,
    });

    // Top-Center Shared 22°C Thermostat Badge
    const cleanBadge = trUpper(badgeText.trim() || '22°C · 5 FARK');
    ctx.save();
    ctx.translate(w / 2, 108);
    ctx.font = `900 42px ${FONT_DISPLAY}`;
    const bw = Math.max(270, ctx.measureText(cleanBadge).width + 64);
    ctx.fillStyle = PALETTE.ink;
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -40, bw, 80, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.amber;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanBadge, 0, 2);
    ctx.restore();

    // Giant Ultra-Legible Headline across Upper-Middle (crisp even at tiny mobile size!)
    const cleanHeadline = trUpper(headline.trim() || 'NEDEN FARKLI?');
    ctx.save();
    ctx.translate(w / 2, 245);
    ctx.transform(1, 0, -0.08, 1, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    let fontSize = 114;
    ctx.font = `900 italic ${fontSize}px ${FONT_DISPLAY}`;
    while (ctx.measureText(cleanHeadline).width > w - 130 && fontSize > 56) {
      fontSize -= 4;
      ctx.font = `900 italic ${fontSize}px ${FONT_DISPLAY}`;
    }

    // Thick drop shadow + crisp dark ink outline + bright white/cream fill
    ctx.lineWidth = 24;
    ctx.strokeStyle = PALETTE.ink;
    ctx.strokeText(cleanHeadline, 6, 8);
    ctx.strokeText(cleanHeadline, 0, 0);
    ctx.fillStyle = '#FFF9E8';
    ctx.fillText(cleanHeadline, 0, 0);
    ctx.restore();
  } else {
    // Alternative Style: Dark Atmospheric "Hormon & Bilim" Cinema Cover
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0C1624');
    bg.addColorStop(0.55, '#13263B');
    bg.addColorStop(1, '#1A3A47');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle scientific grid
    ctx.strokeStyle = 'rgba(247, 248, 250, 0.06)';
    ctx.lineWidth = 2;
    for (let x = 64; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 64; y < h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Glowing DNA Helix sweeping behind right side
    for (let i = 0; i <= 20; i++) {
      const u = i / 20;
      const hx = 480 + u * 720;
      const ph = u * Math.PI * 3.1;
      const hy1 = 380 + Math.sin(ph) * 145;
      const hy2 = 380 - Math.sin(ph) * 145;
      ctx.strokeStyle = 'rgba(247, 248, 250, 0.22)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(hx, hy1);
      ctx.lineTo(hx, hy2);
      ctx.stroke();

      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(hx, hy1, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.turquoiseLight;
      ctx.beginPath();
      ctx.arc(hx, hy2, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm rim glow behind oriwood on left third
    const halo = ctx.createRadialGradient(275, 420, 30, 275, 420, 310);
    halo.addColorStop(0, 'rgba(20, 184, 196, 0.36)');
    halo.addColorStop(1, 'rgba(20, 184, 196, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    drawChar(ctx, {
      x: 265,
      y: 865,
      scale: 1.32,
      t: 0.4,
      face: 0.45,
      pose: 'point',
      emotion: 'confident',
      imageHead: true,
      headCanvas,
      neckGaiter: true,
    });

    // Right-aligned badge + huge headline + sub-caption (keeps bottom-right clear of YouTube duration!)
    const cleanBadge = trUpper(badgeText.trim() || '5 BİLİMSEL GERÇEK');
    ctx.save();
    ctx.translate(875, 192);
    ctx.font = `900 34px ${FONT_DISPLAY}`;
    const bw = Math.max(280, ctx.measureText(cleanBadge).width + 56);
    ctx.fillStyle = PALETTE.turquoise;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -34, bw, 68, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanBadge, 0, 2);
    ctx.restore();

    const cleanHeadline = trUpper(headline.trim() || 'NEDEN FARKLI?');
    ctx.save();
    ctx.translate(875, 345);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    let fontSize = 104;
    ctx.font = `900 italic ${fontSize}px ${FONT_DISPLAY}`;
    while (ctx.measureText(cleanHeadline).width > 740 && fontSize > 52) {
      fontSize -= 4;
      ctx.font = `900 italic ${fontSize}px ${FONT_DISPLAY}`;
    }
    ctx.lineWidth = 20;
    ctx.strokeStyle = PALETTE.ink;
    ctx.strokeText(cleanHeadline, 0, 0);
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(cleanHeadline, 0, 0);
    ctx.restore();

    ctx.fillStyle = PALETTE.white;
    ctx.font = `700 34px ${FONT_HAND}`;
    ctx.textAlign = 'center';
    ctx.fillText('Hormonlar · Beyin · Metabolizma', 875, 465);
  }

  // Subtle dark outer vignette frame
  const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.38, w / 2, h / 2, w * 0.65);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(10,16,24,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  addSubtleGrain(ctx, w, h, 707, 420, 'rgba(255,255,255,0.035)');
  ctx.restore();
}

export function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string) {
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
