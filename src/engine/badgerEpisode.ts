import { ShotSpec, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';
import type { RenderState } from './animationEngine';
import {
  clamp01,
  drawVignette,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  FONT_DISPLAY,
  FONT_MONO,
  lerp,
  remap,
} from './drawingHelpers';
import {
  drawComicTag,
  drawDirectionalWhipBlur,
  drawStudioChar,
  drawViralSubtitle,
} from './oilfireEpisode';

/**
 * BÖLÜM 7: BAL PORSUĞU — DOĞANIN HİLE KODU! (9:16 Viral Bilim + Mizah Shorts)
 * İki Sesli Düet (Orhan / oriwoodkid + Taha Mert), 2.5D cell-shaded karakterler,
 * sert whip-pan geçişleri, 180° deri içi ters dönüş, mutasyonlu sinir reseptörü,
 * kobra şekerlemesi ve Mert'in kumandayla belgeseli kapattığı sinematik kapanış!
 */

const W = VIDEO_WIDTH;
const H = VIDEO_HEIGHT;

const B = {
  ink: '#111420',
  white: '#FFFFFF',
  skyTop: '#2D1B4E',
  skyMid: '#B84A39',
  skyGold: '#F8A94B',
  sunGlow: '#FFE382',
  sandLight: '#E8A85A',
  sandDark: '#B56B32',
  maneHi: '#D4682A',
  maneDark: '#8C3812',
  lionGold: '#F5C469',
  lionShade: '#CF8F35',
  badgerBlack: '#1C202E',
  badgerMantle: '#F2F5FC',
  badgerMantleSh: '#C5D0E6',
  venomGreen: '#4CFF6B',
  venomDark: '#168A32',
  cyan: '#3CE6FF',
  warnRed: '#FF384C',
  gold: '#FFD84D',
  roomWall: '#252B4A',
  roomDark: '#14182D',
  couchBlue: '#394674',
  couchShade: '#232B4D',
} as const;

// ---------------------------------------------------------------------------
// Set 1: Warm Golden-Sunset African Savanna (2.5D Layered Cel Style)
// ---------------------------------------------------------------------------
function drawSavannaBg(ctx: CanvasRenderingContext2D, t: number, groundY = 1295) {
  // Dramatic twilight-to-amber sunset sky
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, B.skyTop);
  sky.addColorStop(0.32, '#6A2E5C');
  sky.addColorStop(0.68, B.skyMid);
  sky.addColorStop(1, B.skyGold);
  ctx.fillStyle = sky;
  ctx.fillRect(-200, -200, W + 400, groundY + 220);

  // Huge glowing savanna sun
  const sunX = 760;
  const sunY = 580;
  const sunHalo = ctx.createRadialGradient(sunX, sunY, 50, sunX, sunY, 440);
  sunHalo.addColorStop(0, 'rgba(255, 236, 150, 0.72)');
  sunHalo.addColorStop(0.45, 'rgba(255, 170, 70, 0.24)');
  sunHalo.addColorStop(1, 'rgba(255, 130, 50, 0)');
  ctx.fillStyle = sunHalo;
  ctx.fillRect(-100, 100, W + 200, 950);

  ctx.fillStyle = B.sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 132, 0, Math.PI * 2);
  ctx.fill();

  // Distant purple-ochre mesa hills
  ctx.fillStyle = '#6E3247';
  ctx.beginPath();
  ctx.moveTo(-200, groundY);
  ctx.lineTo(-200, groundY - 210);
  ctx.quadraticCurveTo(140, groundY - 310, 420, groundY - 200);
  ctx.quadraticCurveTo(740, groundY - 290, W + 200, groundY - 190);
  ctx.lineTo(W + 200, groundY);
  ctx.closePath();
  ctx.fill();

  // Silhouette Acacia Tree (left-mid background)
  ctx.save();
  ctx.fillStyle = '#381B33';
  ctx.strokeStyle = '#381B33';
  ctx.lineCap = 'round';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(190, groundY - 60);
  ctx.quadraticCurveTo(185, groundY - 230, 210, groundY - 355);
  ctx.stroke();
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(196, groundY - 245);
  ctx.quadraticCurveTo(130, groundY - 310, 88, groundY - 348);
  ctx.moveTo(202, groundY - 270);
  ctx.quadraticCurveTo(275, groundY - 325, 338, groundY - 348);
  ctx.stroke();
  // Flat wide acacia canopy
  ctx.beginPath();
  ctx.ellipse(215, groundY - 365, 180, 34, -0.03, 0, Math.PI * 2);
  ctx.ellipse(115, groundY - 348, 95, 22, 0.04, 0, Math.PI * 2);
  ctx.ellipse(322, groundY - 348, 86, 20, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Midground warm savanna ridge
  ctx.fillStyle = '#A85534';
  ctx.beginPath();
  ctx.moveTo(-200, groundY);
  ctx.quadraticCurveTo(280, groundY - 110, 680, groundY - 58);
  ctx.quadraticCurveTo(960, groundY - 96, W + 200, groundY - 40);
  ctx.lineTo(W + 200, groundY + 40);
  ctx.lineTo(-200, groundY + 40);
  ctx.closePath();
  ctx.fill();

  // Foreground savanna floor
  const flr = ctx.createLinearGradient(0, groundY - 12, 0, H + 120);
  flr.addColorStop(0, B.sandLight);
  flr.addColorStop(0.35, B.sandDark);
  flr.addColorStop(1, '#5E301B');
  ctx.fillStyle = flr;
  ctx.fillRect(-200, groundY - 8, W + 400, H - groundY + 260);

  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-200, groundY - 8);
  ctx.lineTo(W + 200, groundY - 8);
  ctx.stroke();

  // Swaying golden grass tufts
  ctx.strokeStyle = '#733B1D';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const sway = Math.sin(t * 2.4) * 7;
  [110, 310, 880, 990].forEach((gx, i) => {
    const gy = groundY + (i % 2 === 0 ? 35 : 82);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx - 12, gy - 26, gx - 24 + sway, gy - 44);
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 2, gy - 32, gx + 4 + sway, gy - 54);
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 16, gy - 24, gx + 26 + sway, gy - 40);
    ctx.stroke();
  });

  // Floating golden savanna dust motes
  ctx.fillStyle = 'rgba(255, 240, 185, 0.45)';
  for (let i = 0; i < 12; i++) {
    const px = ((i * 197 + t * 28) % (W + 140)) - 70;
    const py = 260 + ((i * 131) % 950) + Math.sin(t * 1.9 + i) * 18;
    ctx.beginPath();
    ctx.arc(px, py, 3 + (i % 3) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// Set 2: Cozy Twilight Living Room (Mert & oriwoodkid Watching Documentary)
// ---------------------------------------------------------------------------
function drawLivingRoomBg(
  ctx: CanvasRenderingContext2D,
  t: number,
  tvGlow = 1 // 0..1 when TV snaps off in finale!
) {
  const wall = ctx.createLinearGradient(0, 0, 0, H);
  wall.addColorStop(0, '#191E36');
  wall.addColorStop(0.55, B.roomWall);
  wall.addColorStop(1, B.roomDark);
  ctx.fillStyle = wall;
  ctx.fillRect(-160, -160, W + 320, H + 320);

  // Subtle vertical living-room wallpaper stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let x = -80; x < W + 120; x += 90) {
    ctx.fillRect(x, -100, 36, H + 200);
  }

  // Framed nature poster on wall behind sofa
  ctx.save();
  ctx.fillStyle = '#1B2036';
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(140, 360, 250, 290, 12);
  ctx.fill();
  ctx.stroke();
  // Mini sunset print inside frame
  const pg = ctx.createLinearGradient(154, 374, 154, 636);
  pg.addColorStop(0, '#5B3166');
  pg.addColorStop(0.55, '#DF7643');
  pg.addColorStop(1, '#F6C262');
  ctx.fillStyle = pg;
  ctx.fillRect(156, 376, 218, 258);
  ctx.fillStyle = '#2B1B36';
  ctx.beginPath();
  ctx.moveTo(156, 634);
  ctx.lineTo(156, 560);
  ctx.quadraticCurveTo(255, 520, 374, 570);
  ctx.lineTo(374, 634);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Warm corner floor-lamp soft amber glow (right edge)
  const lamp = ctx.createRadialGradient(930, 480, 24, 930, 560, 480);
  lamp.addColorStop(0, 'rgba(255, 200, 110, 0.34)');
  lamp.addColorStop(1, 'rgba(255, 180, 90, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(360, 100, 820, 960);

  // Flickering cool-cyan TV light wash across the room (drops to 0 when Mert switches off TV!)
  if (tvGlow > 0.01) {
    const flick = 0.92 + Math.sin(t * 14) * 0.08;
    const tvLight = ctx.createRadialGradient(540, 1480, 60, 540, 1120, 860);
    tvLight.addColorStop(0, `rgba(115, 220, 255, ${0.34 * tvGlow * flick})`);
    tvLight.addColorStop(0.55, `rgba(75, 145, 255, ${0.14 * tvGlow * flick})`);
    tvLight.addColorStop(1, 'rgba(40, 75, 180, 0)');
    ctx.fillStyle = tvLight;
    ctx.fillRect(-100, 200, W + 200, 1500);
  }

  // Cozy wide living-room sofa backrest behind the characters
  ctx.fillStyle = B.couchBlue;
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(45, 965, W - 90, 340, 42);
  ctx.fill();
  ctx.stroke();

  // Cushion divider crease & shadow
  ctx.fillStyle = B.couchShade;
  ctx.beginPath();
  ctx.roundRect(72, 1185, W - 144, 145, 28);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(15, 20, 38, 0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, 985);
  ctx.lineTo(W * 0.5, 1190);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// Character 1: Iconic 2.5D Cell-Shaded Honey Badger (Bal Porsuğu!)
// ---------------------------------------------------------------------------
interface BadgerOpts {
  x: number;
  y: number;
  scale?: number;
  facing?: 1 | -1; // 1 = facing right, -1 = facing left
  t: number;
  walk?: number; // 0..1 walk stride amplitude
  mood?: 'fierce' | 'cool' | 'sleep' | 'eating' | 'chomp';
  shadesDrop?: number; // 0..1 pixel sunglasses sliding down
  crownDrop?: number; // 0..1 golden crown dropping on head
}

function drawHoneyBadger(ctx: CanvasRenderingContext2D, opts: BadgerOpts) {
  const {
    x,
    y,
    scale = 1,
    facing = 1,
    t,
    walk = 0,
    mood = 'fierce',
    shadesDrop = 0,
    crownDrop = 0,
  } = opts;

  const bob = walk > 0.05 ? Math.abs(Math.sin(t * 11)) * 10 * walk : Math.sin(t * 3.2) * 3;

  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(scale * facing, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(18, 12, 14, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 82 + bob * 0.7, 118, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  if (mood === 'sleep') {
    // Flopped casually onto its back taking a 2-hour cobra-venom nap!
    ctx.rotate(Math.PI);
    ctx.translate(0, -18);
  }

  // --- BACK LEGS ---
  const stride = Math.sin(t * 11) * 20 * walk;
  ctx.fillStyle = '#131622';
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 7;
  // Back hind leg
  ctx.beginPath();
  ctx.roundRect(-78 - stride * 0.6, 24, 34, 56, 14);
  ctx.fill();
  ctx.stroke();
  // Back front leg
  ctx.beginPath();
  ctx.roundRect(36 + stride * 0.6, 24, 34, 56, 14);
  ctx.fill();
  ctx.stroke();

  // --- STUBBY FEARLESS TAIL ---
  const tailWag = Math.sin(t * 7) * 0.14;
  ctx.save();
  ctx.translate(-96, 4);
  ctx.rotate(-0.45 + tailWag);
  ctx.fillStyle = B.badgerBlack;
  ctx.beginPath();
  ctx.roundRect(-48, -14, 56, 28, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // --- STOCKY MUSCULAR BODY (Jet-Black Lower + Crisp Silvery-White Mantle!) ---
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-6, 6, 108, 62, 0, 0, Math.PI * 2);
  const bodyG = ctx.createLinearGradient(0, -56, 0, 68);
  bodyG.addColorStop(0, '#2B3144');
  bodyG.addColorStop(0.55, B.badgerBlack);
  bodyG.addColorStop(1, '#0E1019');
  ctx.fillStyle = bodyG;
  ctx.fill();

  // Clip inside body for iconic silvery-white honey badger mantle!
  ctx.save();
  ctx.clip();
  const mantleG = ctx.createLinearGradient(0, -64, 0, 14);
  mantleG.addColorStop(0, '#FFFFFF');
  mantleG.addColorStop(0.65, B.badgerMantle);
  mantleG.addColorStop(1, B.badgerMantleSh);
  ctx.fillStyle = mantleG;
  ctx.beginPath();
  ctx.moveTo(-124, -68);
  ctx.lineTo(120, -68);
  ctx.lineTo(116, -2);
  // Jagged fur border separating white mantle from black belly
  for (let fx = 100; fx >= -116; fx -= 24) {
    ctx.lineTo(fx, fx % 48 === 0 ? 10 : -4);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();

  // Bold ink body outline
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(-6, 6, 108, 62, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // --- FRONT LEGS + SHARP DIGGER CLAWS ---
  const drawPaw = (px: number, py: number) => {
    ctx.fillStyle = B.badgerBlack;
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(px, py, 36, 56, 14);
    ctx.fill();
    ctx.stroke();
    // 3 little white claws
    ctx.fillStyle = '#F2F0E6';
    ctx.lineWidth = 3.5;
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.moveTo(px + 26 + c * 6, py + 44);
      ctx.lineTo(px + 42 + c * 5, py + 53);
      ctx.lineTo(px + 24 + c * 6, py + 54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  };
  drawPaw(-54 + stride, 26);
  drawPaw(48 - stride, 26);

  // --- HEAD (White Crown + Jet-Black Mask & Snout!) ---
  ctx.save();
  ctx.translate(92, -16);
  const headTilt = mood === 'fierce' ? Math.sin(t * 6) * 0.04 : 0;
  ctx.rotate(headTilt);

  // Cute white dinner bib if eating!
  if (mood === 'eating') {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-24, 30);
    ctx.lineTo(36, 30);
    ctx.quadraticCurveTo(42, 76, 8, 86);
    ctx.quadraticCurveTo(-28, 76, -24, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Head base oval
  ctx.beginPath();
  ctx.ellipse(6, 0, 56, 46, 0.08, 0, Math.PI * 2);
  ctx.fillStyle = B.badgerBlack;
  ctx.fill();

  // White forehead/crown cap clipped inside head
  ctx.save();
  ctx.clip();
  ctx.fillStyle = B.badgerMantle;
  ctx.beginPath();
  ctx.ellipse(-6, -28, 62, 30, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // Head outline
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.ellipse(6, 0, 56, 46, 0.08, 0, Math.PI * 2);
  ctx.stroke();

  // Stubby fearless snout + shiny nose
  ctx.fillStyle = '#252A3A';
  ctx.beginPath();
  ctx.ellipse(54, 8, 22, 16, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0D0F16';
  ctx.beginPath();
  ctx.ellipse(70, 4, 10, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(68, 1, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Tiny tucked ear ridge
  ctx.fillStyle = B.badgerBlack;
  ctx.beginPath();
  ctx.arc(-18, -14, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Expressive Eyes & Eyebrows!
  if (mood === 'sleep') {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(24, -4, 9, 0.1, Math.PI - 0.1);
    ctx.stroke();
    // Cute relaxed pink tongue peeking out
    ctx.fillStyle = '#FF6F8B';
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(56, 26, 9, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Glowing white sclera + sharp pupil
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(26, -6, 12, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = B.ink;
    ctx.beginPath();
    ctx.arc(30, -5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(32, -8, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Fierce angry fearless V-brow!
    if (mood === 'fierce' || mood === 'chomp') {
      ctx.strokeStyle = B.ink;
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(8, -24);
      ctx.lineTo(42, -13);
      ctx.stroke();
    }

    // Mouth / Fangs!
    if (mood === 'chomp' || mood === 'eating') {
      const chompOpen = mood === 'eating' ? 0.5 + Math.abs(Math.sin(t * 14)) * 0.5 : 1;
      ctx.fillStyle = '#7A1424';
      ctx.strokeStyle = B.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(46, 22, 20, 12 * chompOpen + 4, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Sharp white fangs!
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(36, 13);
      ctx.lineTo(41, 25);
      ctx.lineTo(46, 13);
      ctx.moveTo(52, 14);
      ctx.lineTo(56, 24);
      ctx.lineTo(60, 14);
      ctx.fill();
    } else {
      // Cocky fearless smirk with one little fang!
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(28, 22);
      ctx.quadraticCurveTo(46, 26, 58, 19);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(45, 22);
      ctx.lineTo(49, 30);
      ctx.lineTo(53, 21);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Pixel / Deal-With-It Sunglasses sliding down!
  if (shadesDrop > 0.01) {
    const sy = lerp(-120, -6, easeOutBack(clamp01(shadesDrop), 1.4));
    ctx.save();
    ctx.translate(28, sy);
    ctx.fillStyle = '#0B0D14';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.fillRect(-26, -12, 62, 18);
    ctx.strokeRect(-26, -12, 62, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(-14, -8, 10, 5);
    ctx.fillRect(10, -8, 10, 5);
    ctx.restore();
  }

  // Golden Crown dropping onto head!
  if (crownDrop > 0.01) {
    const cy = lerp(-175, -52, easeOutBack(clamp01(crownDrop), 1.55));
    ctx.save();
    ctx.translate(-2, cy);
    ctx.rotate(-0.12);
    ctx.fillStyle = B.gold;
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-34, 16);
    ctx.lineTo(-38, -22);
    ctx.lineTo(-14, -2);
    ctx.lineTo(0, -30);
    ctx.lineTo(14, -2);
    ctx.lineTo(38, -22);
    ctx.lineTo(34, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = B.warnRed;
    ctx.beginPath();
    ctx.arc(0, 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore(); // head
  ctx.restore(); // root
}

// ---------------------------------------------------------------------------
// Character 2: Expressive 2.5D Cell-Shaded Savanna Lion
// ---------------------------------------------------------------------------
function drawSavannaLion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  facing: 1 | -1,
  t: number,
  mood: 'fierce' | 'sweating' | 'smug' | 'bitten'
) {
  const breath = Math.sin(t * 2.5) * 4;
  const shakeX = mood === 'bitten' ? Math.sin(t * 48) * 10 : 0;

  ctx.save();
  ctx.translate(x + shakeX, y + breath);
  ctx.scale(scale * facing, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 12, 12, 0.32)';
  ctx.beginPath();
  ctx.ellipse(-20, 195, 170, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body & legs behind mane
  ctx.fillStyle = B.lionShade;
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.roundRect(-210, 18, 220, 130, 56);
  ctx.fill();
  ctx.stroke();

  // Legs
  ctx.fillStyle = B.lionGold;
  [-185, -135, -30, 16].forEach((lx, i) => {
    ctx.beginPath();
    ctx.roundRect(lx, 106, 40, 88 + (i % 2) * 4, 16);
    ctx.fill();
    ctx.stroke();
  });

  // Tail with dark tuft
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-205, 58);
  ctx.quadraticCurveTo(-265, 22, -252, -32 + Math.sin(t * 3.8) * 14);
  ctx.stroke();
  ctx.fillStyle = B.maneDark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(-252, -40 + Math.sin(t * 3.8) * 14, 18, 24, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Huge fluffy jagged mane!
  ctx.save();
  ctx.translate(22, -16);
  const maneG = ctx.createRadialGradient(0, -10, 40, 0, 0, 160);
  maneG.addColorStop(0, B.maneHi);
  maneG.addColorStop(1, B.maneDark);
  ctx.fillStyle = maneG;
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const spikes = 16;
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 156 : 124;
    const mx = Math.cos(a) * r;
    const my = Math.sin(a) * r * 1.04;
    if (i === 0) ctx.moveTo(mx, my);
    else ctx.lineTo(mx, my);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rounded lion ears
  [-74, 74].forEach((ex) => {
    ctx.fillStyle = B.lionGold;
    ctx.beginPath();
    ctx.arc(ex, -82, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Golden lion face
  const faceG = ctx.createLinearGradient(-70, -90, 80, 90);
  faceG.addColorStop(0, '#FFE19B');
  faceG.addColorStop(0.5, B.lionGold);
  faceG.addColorStop(1, B.lionShade);
  ctx.fillStyle = faceG;
  ctx.beginPath();
  ctx.ellipse(8, 2, 92, 88, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes
  const eyeY = -18;
  if (mood === 'bitten') {
    // Huge comical shocked pop-out eyes!
    [-26, 36].forEach((ex) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, eyeY, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = B.ink;
      ctx.beginPath();
      ctx.arc(ex + 3, eyeY, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (mood === 'smug') {
    [-26, 36].forEach((ex) => {
      ctx.strokeStyle = B.ink;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 4, 14, Math.PI * 1.08, -0.08);
      ctx.stroke();
    });
  } else {
    [-26, 36].forEach((ex) => {
      ctx.fillStyle = mood === 'fierce' ? '#FFB82E' : '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 16, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = B.ink;
      ctx.beginPath();
      ctx.arc(ex + 4, eyeY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + 6, eyeY - 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    // Brows
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    if (mood === 'fierce') {
      ctx.beginPath();
      ctx.moveTo(-48, eyeY - 28);
      ctx.lineTo(-8, eyeY - 12);
      ctx.moveTo(58, eyeY - 28);
      ctx.lineTo(18, eyeY - 12);
      ctx.stroke();
    } else if (mood === 'sweating') {
      ctx.beginPath();
      ctx.moveTo(-46, eyeY - 14);
      ctx.lineTo(-12, eyeY - 26);
      ctx.moveTo(56, eyeY - 14);
      ctx.lineTo(22, eyeY - 26);
      ctx.stroke();
    }
  }

  // Muzzle cheeks
  ctx.fillStyle = '#FFF0CC';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(-10, 32, 30, 22, 0, 0, Math.PI * 2);
  ctx.ellipse(32, 32, 30, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Big triangular lion nose (turns glowing comic red when bitten!)
  ctx.fillStyle = mood === 'bitten' ? B.warnRed : '#4B2218';
  ctx.beginPath();
  ctx.moveTo(-12, 6);
  ctx.lineTo(36, 6);
  ctx.lineTo(12, 32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Roaring or shocked mouth
  if (mood === 'fierce' || mood === 'bitten') {
    ctx.fillStyle = '#5C111E';
    ctx.beginPath();
    ctx.ellipse(12, 58, mood === 'bitten' ? 32 : 24, mood === 'bitten' ? 24 : 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Fangs
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-6, 44);
    ctx.lineTo(0, 62);
    ctx.lineTo(6, 44);
    ctx.moveTo(18, 44);
    ctx.lineTo(24, 62);
    ctx.lineTo(30, 44);
    ctx.fill();
  } else if (mood === 'sweating') {
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-12, 56);
    ctx.quadraticCurveTo(0, 48, 12, 56);
    ctx.quadraticCurveTo(24, 64, 36, 56);
    ctx.stroke();
  }

  // Nervous comic sweat drop when intimidated by tiny honey badger!
  if (mood === 'sweating') {
    const sy = -72 + ((t * 48) % 36);
    ctx.fillStyle = B.cyan;
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-64, sy - 16);
    ctx.quadraticCurveTo(-50, sy + 6, -64, sy + 14);
    ctx.quadraticCurveTo(-78, sy + 6, -64, sy - 16);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore(); // head+mane
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Character 3: Hooded 2.5D King Cobra
// ---------------------------------------------------------------------------
function drawKingCobra(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  facing: 1 | -1,
  t: number,
  mood: 'strike' | 'terrified'
) {
  const sway = Math.sin(t * (mood === 'terrified' ? 14 : 4.5)) * 12;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  // Coiled snake base
  ctx.fillStyle = '#1E7342';
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(26, 94, 96, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(18, 72, 74, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Upright neck + flared hood
  ctx.save();
  ctx.translate(sway * 0.4, 0);
  const hoodG = ctx.createLinearGradient(-45, -135, 55, 60);
  hoodG.addColorStop(0, '#3AD168');
  hoodG.addColorStop(0.55, '#1D8748');
  hoodG.addColorStop(1, '#104C29');
  ctx.fillStyle = hoodG;
  ctx.beginPath();
  ctx.moveTo(-16, 76);
  ctx.bezierCurveTo(-74, -20, -72, -110, 0, -138);
  ctx.bezierCurveTo(72, -110, 74, -20, 18, 76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden belly scales inside hood
  ctx.fillStyle = '#F6D872';
  ctx.beginPath();
  ctx.ellipse(4, -36, 26, 76, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9C7823';
  ctx.lineWidth = 3.5;
  for (let sy = -88; sy <= 18; sy += 18) {
    ctx.beginPath();
    ctx.moveTo(-16, sy);
    ctx.quadraticCurveTo(4, sy + 6, 24, sy);
    ctx.stroke();
  }

  // Cobra head
  ctx.fillStyle = '#25A153';
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.ellipse(24, -124, 48, 30, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes
  if (mood === 'terrified') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(36, -130, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = B.ink;
    ctx.beginPath();
    ctx.arc(34, -130, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Sweat drop
    ctx.fillStyle = B.cyan;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-8, -148, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFE44D';
    ctx.beginPath();
    ctx.ellipse(36, -130, 12, 10, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = B.ink;
    ctx.fillRect(35, -137, 4, 14);

    // Glowing venom fangs + flicking forked tongue!
    ctx.fillStyle = B.venomGreen;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(52, -110);
    ctx.lineTo(56, -90);
    ctx.lineTo(62, -108);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (Math.sin(t * 16) > -0.2) {
      ctx.strokeStyle = B.warnRed;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(70, -118);
      ctx.lineTo(98, -116);
      ctx.lineTo(112, -125);
      ctx.moveTo(98, -116);
      ctx.lineTo(112, -107);
      ctx.stroke();
    }
  }

  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// SHOT 1 (0.00 -> 7.61s): 0.0s FRAME-0 CLASH — Tiny Badger vs Giant Lion -> Mert!
// ---------------------------------------------------------------------------
function renderShot1LionHook(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const mertBeat = 4.5; // Whip-pan straight to Mert's disbelief close-up ("Ne? Kedi kadar hayvan aslana mı atar yapıyor?")

  if (localT < mertBeat) {
    // CONTINUOUS FRAME-0 SHOWDOWN: Tiny fearless Honey Badger charges straight at Giant Lion!
    // 0.00-0.69s: "Yok artık!" (Instant shock zoom + speedlines + bold YOK ARTIK!! badge)
    // 1.21-2.37s: "Küçücük bal porsuğu," (Marching boldly right into the lion's shadow + ~70 cm badge)
    // 2.53-4.12s: "koskoca aslana kafa tutuyor!" (Fire aura + VS! stamp + Lion switches to sweating!)
    // 4.12-4.50s: Pure visual/SFX chomp & lunge — Giant Lion flinches backwards in disbelief!
    const marchP = easeInOutCubic(remap(localT, 0.0, 3.25));
    const flinchP = easeOutCubic(remap(localT, 3.65, 4.42));
    const lungeP = easeOutCubic(remap(localT, 3.55, 4.18));

    // Micro impact camera shake at 0.00s ("Yok artık!") and 3.65s (badger snap/lunge!)
    const hit1 = localT < 0.28 ? (1 - localT / 0.28) * 14 : 0;
    const hit2 = localT > 3.58 && localT < 4.05 ? (1 - (localT - 3.58) / 0.47) * 12 : 0;
    const shakeX = Math.sin(localT * 68) * (hit1 + hit2);
    const shakeY = Math.cos(localT * 54) * (hit1 + hit2) * 0.7;

    const camZ = lerp(1.05, 1.18, easeInOutCubic(remap(localT, 0.25, 4.25)));

    ctx.save();
    ctx.translate(W * 0.5 + shakeX, H * 0.52 + shakeY);
    ctx.scale(camZ, camZ);
    ctx.translate(-W * 0.5, -H * 0.52);

    drawSavannaBg(ctx, localT, 1295);

    // Subtle anime radial action speedlines behind the showdown on peak shock beats!
    const speedAlpha =
      localT < 0.95
        ? 0.22 * (1 - remap(localT, 0.45, 0.95))
        : localT > 2.55
        ? 0.24 * easeOutCubic(remap(localT, 2.55, 3.1))
        : 0;
    if (speedAlpha > 0.01) {
      ctx.save();
      ctx.translate(W * 0.52, 1080);
      ctx.strokeStyle = `rgba(255, 245, 200, ${speedAlpha.toFixed(3)})`;
      ctx.lineWidth = 6;
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 + Math.sin(localT * 8) * 0.02;
        const rIn = 340 + (i % 3) * 45;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
        ctx.lineTo(Math.cos(ang) * 950, Math.sin(ang) * 950);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Giant Lion on the right — starts fierce, then sweats & scoots backward as the badger snaps!
    const lionX = lerp(785, 845, flinchP);
    const lionY = 1105 - Math.sin(flinchP * Math.PI) * 24;
    drawSavannaLion(
      ctx,
      lionX,
      lionY,
      1.2,
      -1,
      localT,
      localT > 2.85 ? 'sweating' : 'fierce'
    );

    // Tiny fearless Honey Badger storming directly at the giant lion from Frame 0!
    const bx = lerp(195, 445, marchP) + lungeP * 38;

    // Savanna dust puffs kicked up behind the charging badger
    if (localT < 3.4) {
      ctx.fillStyle = 'rgba(255, 238, 195, 0.68)';
      for (let d = 0; d < 3; d++) {
        const puffPhase = ((localT * 3.2 + d * 0.35) % 1);
        const px = bx - 85 - puffPhase * 95 - d * 18;
        const py = 1245 - puffPhase * 28;
        const pr = (1 - puffPhase) * (24 - d * 3);
        if (pr > 2) {
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Fiery anime determination aura flaring behind the tiny badger!
    const auraP = easeOutCubic(remap(localT, 0.2, 2.8));
    if (auraP > 0.05) {
      const auraR = (155 + 85 * easeOutCubic(remap(localT, 2.5, 3.8))) * auraP;
      const ag = ctx.createRadialGradient(bx + 10, 1188, 18, bx + 10, 1188, auraR);
      ag.addColorStop(0, 'rgba(255, 200, 48, 0.62)');
      ag.addColorStop(0.58, 'rgba(255, 72, 42, 0.28)');
      ag.addColorStop(1, 'rgba(255, 68, 46, 0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(bx + 10, 1188, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    drawHoneyBadger(ctx, {
      x: bx,
      y: 1212,
      scale: 0.98,
      facing: 1,
      t: localT * 1.15,
      walk: localT < 3.3 ? 1 : 0.2,
      mood: localT > 3.35 ? 'chomp' : 'fierce',
    });

    // Dramatic impact starburst right between badger snout & startled lion on the final snarl!
    if (localT > 3.55) {
      const sp = easeOutBack(remap(localT, 3.55, 3.82));
      ctx.save();
      ctx.translate(bx + 125, 1135);
      ctx.scale(sp, sp);
      ctx.fillStyle = '#FFE45E';
      ctx.strokeStyle = B.ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + localT * 3;
        const r = i % 2 === 0 ? 52 : 22;
        if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Frame-0 thumb-stopper badge ("YOK ARTIK!!") -> swaps cleanly to size tag + "VS!"
    if (localT < 1.15) {
      drawComicTag(ctx, 'YOK ARTIK!!', 530, 620, localT + 0.08, {
        size: 74,
        color: '#FFE45E',
        bg: B.warnRed,
        angle: -0.06,
      });
    } else if (localT < 2.6) {
      drawComicTag(ctx, '~70 cm · KÜÇÜCÜK', bx + 20, 975, localT - 1.15, {
        size: 40,
        color: '#111420',
        bg: B.gold,
        angle: -0.04,
      });
    } else {
      drawComicTag(ctx, 'VS!', 555, 835, localT - 2.6, {
        size: 92,
        color: '#FFE45E',
        bg: B.warnRed,
        angle: 0.08,
      });
    }

    ctx.restore();
  } else {
    // BEAT 2 (4.50 -> 7.61s): Crisp Whip-Pan to MERT's hilarious disbelief close-up (Taha Mert's voice!)
    const mT = localT - mertBeat;
    const whipIn = 1 - easeOutCubic(remap(mT, 0, 0.14));
    const zoom = lerp(1.06, 1.15, easeOutCubic(remap(mT, 0, dur - mertBeat)));
    // Exact lip-sync to silencedetect: "Ne?!" (4.59-4.82s), "Kedi kadar hayvan aslana mı atar yapıyor?" (5.26-7.43s)
    const mertTalking =
      (localT >= 4.58 && localT <= 4.86) || (localT >= 5.24 && localT <= 7.45);

    ctx.save();
    ctx.translate(whipIn * -380, 0);
    ctx.translate(W * 0.5, H * 0.48);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.48);

    drawLivingRoomBg(ctx, localT, 1);

    // oriwoodkid sitting calmly on right edge smiling knowingly
    drawStudioChar(ctx, {
      role: 'narrator',
      x: 865,
      y: 1120,
      scale: 1.05,
      facing: -1,
      t: localT,
      emotion: 'calm',
      talking: false,
      leftArmAngle: 1.95,
      rightArmAngle: 1.12,
    });

    // Mert HUGE comedic foreground close-up!
    drawStudioChar(ctx, {
      role: 'mert',
      x: 425,
      y: 1140,
      scale: 1.48,
      facing: 1,
      t: localT,
      emotion: mT < 0.72 ? 'shock' : 'asking',
      talking: mertTalking,
      leftArmAngle: 2.35,
      rightArmAngle: -0.45 + Math.sin(localT * 10) * 0.14,
    });

    // Popcorn bucket on Mert's lap/side
    ctx.fillStyle = '#E63946';
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(150, 1210);
    ctx.lineTo(265, 1210);
    ctx.lineTo(250, 1345);
    ctx.lineTo(165, 1345);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(184, 1214, 24, 126);
    ctx.fillRect(222, 1214, 22, 126);
    // Fluffy popcorn puffs
    ctx.fillStyle = '#FFF5C4';
    [168, 195, 222, 248, 208].forEach((px, i) => {
      ctx.beginPath();
      ctx.arc(px, 1202 - (i % 2) * 12, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    ctx.restore();

    if (mT > 0.72) {
      drawComicTag(ctx, 'KEDİ KADAR HAYVAN?!', 540, 560, mT - 0.72, {
        size: 52,
        color: '#FFFFFF',
        bg: '#D92B3A',
        angle: -0.05,
      });
    }
    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(110, 210, 255, 0.45)');
    }
  }

  // Exact synced karaoke subtitles locked to badger_hook_duet_narration.mp3!
  drawViralSubtitle(ctx, localT, [
    { start: 0.0, end: 1.05, words: [{ text: 'YOK ARTIK!!', accent: B.gold }] },
    { start: 1.15, end: 2.48, words: [{ text: 'Küçücük' }, { text: 'BAL PORSUĞU,', accent: B.gold }] },
    { start: 2.48, end: 4.48, words: [{ text: 'koskoca aslana' }, { text: 'KAFA TUTUYOR!', accent: B.warnRed }] },
    { start: 4.52, end: 5.2, words: [{ text: 'Mert:', accent: '#FF7070' }, { text: 'NE?!', accent: B.gold }] },
    { start: 5.2, end: dur + 0.05, words: [{ text: 'Kedi kadar hayvan' }, { text: 'aslana mı atar yapıyor?', accent: B.cyan }] },
  ]);
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 2 (13.92 -> 20.45s): Doğanın Hile Kodu — RPG Stat Kartı + oriwoodkid!
// ---------------------------------------------------------------------------
function renderShot2CheatCode(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.14));

  ctx.save();
  ctx.translate(whipIn * 360, 0);

  // Dark cyber-emerald nature-cheat-code backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0C1A24');
  bg.addColorStop(0.55, '#112E34');
  bg.addColorStop(1, '#09141C');
  ctx.fillStyle = bg;
  ctx.fillRect(-100, -100, W + 200, H + 200);

  // Subtle glowing tactical grid
  ctx.strokeStyle = 'rgba(60, 230, 255, 0.08)';
  ctx.lineWidth = 2;
  for (let gx = 0; gx <= W; gx += 72) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy <= H; gy += 72) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Hero RPG Stat Card in upper-center!
  const cardPop = easeOutBack(remap(localT, 0.1, 0.45), 1.35);
  ctx.save();
  ctx.translate(540, 690);
  ctx.scale(cardPop, cardPop);

  // Outer card glow
  ctx.shadowColor = 'rgba(76, 255, 107, 0.32)';
  ctx.shadowBlur = 32;
  ctx.fillStyle = '#152336';
  ctx.strokeStyle = B.gold;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(-410, -340, 820, 680, 34);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();

  // Header strip inside card
  ctx.fillStyle = '#0D1726';
  ctx.beginPath();
  ctx.roundRect(-382, -312, 764, 84, 20);
  ctx.fill();
  ctx.font = `900 44px ${FONT_DISPLAY}`;
  ctx.fillStyle = B.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BAL PORSUĞU · LVL 999', 0, -268);

  // Cool Honey Badger inside stat card with sunglasses dropping down!
  drawHoneyBadger(ctx, {
    x: -14,
    y: -86,
    scale: 1.05,
    facing: 1,
    t: localT,
    mood: 'cool',
    shadesDrop: remap(localT, 2.35, 3.2),
  });

  // Animated RPG Stat Bars popping in!
  const stats = [
    { label: 'CESARET', val: '∞ / 100', pct: 1.0, color: B.warnRed, start: 1.05 },
    { label: 'ZIRH DERİ', val: '6 mm · MAX', pct: 0.96, color: B.gold, start: 2.25 },
    { label: 'ZEHİR DİRENCİ', val: '%99', pct: 0.99, color: B.venomGreen, start: 3.45 },
  ];
  stats.forEach((st, idx) => {
    const p = easeOutCubic(remap(localT, st.start, st.start + 0.55));
    const sy = 88 + idx * 78;
    ctx.font = `800 28px ${FONT_MONO}`;
    ctx.fillStyle = '#DCE6FA';
    ctx.textAlign = 'left';
    ctx.fillText(st.label, -352, sy);
    ctx.textAlign = 'right';
    ctx.fillStyle = st.color;
    ctx.fillText(st.val, 352, sy);

    // Bar track
    ctx.fillStyle = '#0A101B';
    ctx.strokeStyle = '#2E4366';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-352, sy + 18, 704, 28, 12);
    ctx.fill();
    ctx.stroke();

    // Filled bar cleanly clamped inside the track (700px max with 2px inner padding)
    const fillW = Math.min(700, Math.max(0, 700 * st.pct * p));
    if (fillW > 2) {
      ctx.save();
      if (idx === 0 && p > 0.92) {
        ctx.shadowColor = B.warnRed;
        ctx.shadowBlur = 12 + Math.sin(localT * 10) * 4;
      }
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.roundRect(-350, sy + 20, fillW, 24, 10);
      ctx.fill();
      ctx.restore();
    }
  });
  ctx.restore(); // card

  // oriwoodkid standing proudly in lower-left explaining!
  const narrTalking = (localT > 0.05 && localT < 2.75) || (localT > 3.1 && localT < 6.1);
  drawStudioChar(ctx, {
    role: 'narrator',
    x: 245,
    y: 1215,
    scale: 1.05,
    facing: 1,
    t: localT,
    emotion: localT > 3.2 ? 'wink' : 'calm',
    talking: narrTalking,
    leftArmAngle: 2.05,
    rightArmAngle: -0.58 + Math.sin(localT * 6) * 0.12,
  });

  // Big Golden Stamp: "DOĞANIN HİLE KODU!" (cleanly inside safe zone & clear of oriwoodkid)
  if (localT > 3.2) {
    drawComicTag(ctx, 'DOĞANIN HİLE KODU!', 625, 1135, localT - 3.2, {
      size: 40,
      color: '#111420',
      bg: B.venomGreen,
      angle: -0.05,
      maxW: 520,
    });
  }

  ctx.restore();
  if (whipIn > 0.02) {
    drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(76, 255, 107, 0.42)');
  }

  drawViralSubtitle(ctx, localT, [
    { start: 0.0, end: 2.85, words: [{ text: 'İnanılmaz ama' }, { text: 'geri adım atmıyor!', accent: B.gold }] },
    { start: 2.85, end: dur + 0.05, words: [{ text: 'Çünkü doğanın' }, { text: 'HİLE KODUNU', accent: B.venomGreen }, { text: 'açmış gibi!' }] },
  ]);
  drawVignette(ctx, 0.26);
}

// ---------------------------------------------------------------------------
// SHOT 3 (20.45 -> 33.50s): 1. Sır — 6 mm Lastik Gibi Gevşek Deri & 180° Isırık!
// ---------------------------------------------------------------------------
function renderShot3LooseSkin(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const beat2 = 5.6; // Lion grabs scruff -> Badger twists 180° inside skin -> CHOMPS nose!

  if (localT < beat2) {
    // BEAT 1: Macro Cross-Section of 6 mm Rubbery Armor Skin + Bouncing Lion Fang!
    const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.14));
    ctx.save();
    ctx.translate(whipIn * -360, 0);

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1D1833');
    bg.addColorStop(1, '#2D2042');
    ctx.fillStyle = bg;
    ctx.fillRect(-100, -100, W + 200, H + 200);

    // Top section label
    drawComicTag(ctx, '1. SIR: ZIRH DERİ', 540, 290, localT - 0.12, {
      size: 52,
      color: '#111420',
      bg: B.gold,
    });

    // Animated elastic skin layers!
    const pokeCycle = remap(localT, 2.5, 4.8);
    const bounce = pokeCycle > 0 ? Math.sin(pokeCycle * Math.PI * 2.5) * Math.exp(-pokeCycle * 1.4) : 0;
    const dent = Math.max(0, bounce) * 68;
    const stretch = Math.sin(localT * 5.2) * 14 * clamp01(remap(localT, 3.2, 4.4));

    const skinTopY = 760;
    const skinThickness = 155; // represents 6 mm super-thick rubbery dermis!

    // Inner muscle layer below loose air/fascia gap (shows WHY the skin is so loose!)
    ctx.fillStyle = '#B8394C';
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 7;
    ctx.fillRect(90, skinTopY + skinThickness + 115, W - 180, 240);
    ctx.strokeRect(90, skinTopY + skinThickness + 115, W - 180, 240);

    // Loose elastic connective gap labeled "GEVŞEK BOŞLUK!"
    ctx.fillStyle = '#382B54';
    ctx.fillRect(90, skinTopY + skinThickness - 10, W - 180, 130);
    ctx.strokeStyle = 'rgba(255, 224, 120, 0.55)';
    ctx.lineWidth = 5;
    for (let sx = 160; sx <= 920; sx += 110) {
      ctx.beginPath();
      ctx.moveTo(sx, skinTopY + skinThickness);
      ctx.quadraticCurveTo(sx + stretch * 1.6, skinTopY + skinThickness + 55, sx, skinTopY + skinThickness + 115);
      ctx.stroke();
    }

    // Thick 6 mm rubbery dermis layer bending elastically when poked!
    ctx.fillStyle = '#F2B880';
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(90, skinTopY);
    ctx.quadraticCurveTo(540, skinTopY + dent * 1.6, W - 90, skinTopY);
    ctx.lineTo(W - 90, skinTopY + skinThickness);
    ctx.quadraticCurveTo(540, skinTopY + skinThickness + dent * 1.1, 90, skinTopY + skinThickness);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Silvery-white fur crest on top of the skin
    ctx.fillStyle = B.badgerMantle;
    ctx.beginPath();
    ctx.moveTo(90, skinTopY - 38);
    ctx.quadraticCurveTo(540, skinTopY - 38 + dent * 1.5, W - 90, skinTopY - 38);
    ctx.lineTo(W - 90, skinTopY + 4);
    ctx.quadraticCurveTo(540, skinTopY + 4 + dent * 1.5, 90, skinTopY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Giant Lion Fang poking down & BOUNCING OFF like rubber!
    const fangY = lerp(390, skinTopY - 40 + dent * 0.9, Math.sin(clamp01(remap(localT, 2.1, 3.6)) * Math.PI));
    if (localT > 2.0) {
      ctx.save();
      ctx.translate(540, fangY);
      ctx.fillStyle = '#FFFDF5';
      ctx.strokeStyle = B.ink;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-46, -135);
      ctx.lineTo(46, -135);
      ctx.quadraticCurveTo(28, -20, 0, 26);
      ctx.quadraticCurveTo(-28, -20, -46, -135);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Precision caliper measurement arrow on right: "6 mm"
    if (localT > 1.4) {
      const mP = easeOutCubic(remap(localT, 1.4, 2.0));
      ctx.save();
      ctx.globalAlpha = mP;
      ctx.strokeStyle = B.cyan;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(155, skinTopY);
      ctx.lineTo(155, skinTopY + skinThickness);
      ctx.moveTo(132, skinTopY);
      ctx.lineTo(178, skinTopY);
      ctx.moveTo(132, skinTopY + skinThickness);
      ctx.lineTo(178, skinTopY + skinThickness);
      ctx.stroke();
      drawComicTag(ctx, '6 mm!', 275, skinTopY + skinThickness * 0.5, localT - 1.5, {
        size: 56,
        color: '#111420',
        bg: B.cyan,
      });
      ctx.restore();
    }

    if (localT > 2.75) {
      drawComicTag(ctx, 'BOING!', 745, 625, localT - 2.75, {
        size: 58,
        color: '#FFFFFF',
        bg: B.warnRed,
        angle: 0.12,
      });
    }
    if (localT > 3.6) {
      drawComicTag(ctx, 'LASTİK GİBİ GEVŞEK!', 540, 1180, localT - 3.6, {
        size: 46,
        color: '#111420',
        bg: B.gold,
      });
    }

    ctx.restore();
    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(255, 216, 77, 0.42)');
    }
  } else {
    // BEAT 2: Slapstick Gold — Lion grabs badger's scruff -> Badger spins 180° INSIDE ITS SKIN -> CHOMPS LION'S NOSE!!
    const bT = localT - beat2; // 0..7.90s
    const whipIn = 1 - easeOutCubic(remap(bT, 0, 0.14));
    const twistP = easeInOutCubic(remap(bT, 3.0, 4.45)); // 180° flip inside loose skin!
    const chompAt = 4.65;
    const chompP = clamp01(remap(bT, chompAt, chompAt + 0.25));
    const impactShake = bT >= chompAt && bT < chompAt + 0.55 ? (1 - (bT - chompAt) / 0.55) * 20 : 0;

    ctx.save();
    ctx.translate(
      whipIn * 360 + Math.sin(localT * 62) * impactShake,
      Math.cos(localT * 54) * impactShake * 0.7
    );
    drawSavannaBg(ctx, localT, 1295);

    // Lion leaning down from the right!
    const lionMood = bT >= chompAt ? 'bitten' : bT > 2.8 ? 'sweating' : 'smug';
    drawSavannaLion(ctx, 735, 1085, 1.28, -1, localT, lionMood);

    // Stretched loose white/black scruff skin clamped at lion's mouth (x = 580, y = 1135)
    ctx.save();
    ctx.fillStyle = B.badgerMantle;
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(395, 1145);
    ctx.quadraticCurveTo(495, 1110, 592, 1132);
    ctx.lineTo(585, 1172);
    ctx.quadraticCurveTo(495, 1168, 405, 1205);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Honey Badger spinning 180° inside its loose skin and lunging straight at the lion's nose!
    const bx = lerp(335, 510, chompP);
    const by = lerp(1195, 1120, chompP);
    // Horizontal flip smoothly transitions from facing LEFT (-1) to facing RIGHT (+1) via scaleX!
    const spinScaleX = lerp(-1, 1, twistP);
    const safeSpinX = Math.abs(spinScaleX) < 0.14 ? (spinScaleX < 0 ? -0.14 : 0.14) : spinScaleX;

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(safeSpinX, 1);
    drawHoneyBadger(ctx, {
      x: 0,
      y: 0,
      scale: 0.96,
      facing: 1,
      t: localT,
      mood: bT >= chompAt - 0.15 ? 'chomp' : 'fierce',
    });
    ctx.restore();

    // Glowing neon 180° rotation arc right as it twists inside its own skin!
    if (bT > 2.85 && bT < 4.75) {
      const aP = easeOutCubic(remap(bT, 2.85, 3.6));
      ctx.save();
      ctx.translate(360, 1020);
      ctx.strokeStyle = B.cyan;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 74, Math.PI * 0.9, Math.PI * 0.9 + Math.PI * 1.2 * aP);
      ctx.stroke();
      drawComicTag(ctx, '180° DÖNÜŞ!', 0, -108, bT - 2.9, {
        size: 48,
        color: '#111420',
        bg: B.cyan,
      });
      ctx.restore();
    }

    // Comic CHOMP burst right on the lion's big red nose!!
    if (bT >= chompAt) {
      const burstAge = bT - chompAt;
      const bp = easeOutBack(remap(burstAge, 0, 0.22), 1.8);
      ctx.save();
      ctx.translate(600, 1075);
      ctx.scale(bp, bp);
      ctx.fillStyle = B.gold;
      ctx.strokeStyle = B.ink;
      ctx.lineWidth = 7;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const rad = i % 2 === 0 ? 96 : 52;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawComicTag(ctx, 'HART!!', 610, 910, burstAge, {
        size: 76,
        color: '#FFFFFF',
        bg: B.warnRed,
        angle: -0.09,
      });
    } else if (bT > 0.4 && bT < 2.6) {
      drawComicTag(ctx, 'YAKALADIM!', 685, 825, bT - 0.4, {
        size: 44,
        color: '#111420',
        bg: B.gold,
        angle: 0.05,
        maxW: 420,
      });
    }

    ctx.restore();
    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(255, 168, 66, 0.42)');
    }
  }

  drawViralSubtitle(ctx, localT, [
    { start: 0.0, end: 1.75, words: [{ text: 'İlk sırrı' }, { text: 'DERİSİ!', accent: B.gold }] },
    { start: 1.75, end: 5.55, words: [{ text: 'Tam' }, { text: '6 mm kalınlığında', accent: B.cyan }, { text: 've lastik gibi gevşek.' }] },
    { start: 5.55, end: 8.65, words: [{ text: 'Aslan onu' }, { text: 'ensesinden yakalasa', accent: B.gold }, { text: 'bile...' }] },
    { start: 8.65, end: 10.65, words: [{ text: 'Kendi derisinin içinde' }, { text: 'TERS DÖNÜP', accent: B.cyan }] },
    { start: 10.65, end: dur + 0.05, words: [{ text: 'rakibinin' }, { text: 'BURNUNU ISIRABİLİYOR!', accent: B.warnRed }] },
  ]);
  drawVignette(ctx, 0.25);
}

// ---------------------------------------------------------------------------
// SHOT 4 (33.50 -> 41.55s): 2. Sır — Mutasyonlu Sinir Reseptörü & Kobra Zehri!
// ---------------------------------------------------------------------------
function renderShot4VenomMutation(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.14));

  ctx.save();
  ctx.translate(whipIn * -360, 0);

  // Deep electric violet-indigo microscopic lab background
  const bg = ctx.createRadialGradient(540, 880, 80, 540, 920, 1100);
  bg.addColorStop(0, '#2B1B5E');
  bg.addColorStop(0.55, '#151034');
  bg.addColorStop(1, '#09071A');
  ctx.fillStyle = bg;
  ctx.fillRect(-100, -100, W + 200, H + 200);

  // Floating microscopic bokeh cells
  ctx.fillStyle = 'rgba(130, 110, 255, 0.14)';
  for (let i = 0; i < 14; i++) {
    const cx = ((i * 179 + localT * 18) % (W + 160)) - 80;
    const cy = 220 + ((i * 211) % 1300) + Math.sin(localT * 1.4 + i) * 24;
    ctx.beginPath();
    ctx.arc(cx, cy, 18 + (i % 4) * 12, 0, Math.PI * 2);
    ctx.fill();
  }

  drawComicTag(ctx, '2. SIR: SİNİR MUTASYONU', 540, 290, localT - 0.12, {
    size: 48,
    color: '#111420',
    bg: B.venomGreen,
  });

  // Glowing 2.5D Mutated Nerve Cell Membrane & Receptor Lock (bottom half)
  const memY = 1040;
  const memG = ctx.createLinearGradient(0, memY, 0, memY + 340);
  memG.addColorStop(0, '#4B7BFF');
  memG.addColorStop(0.45, '#2A43A8');
  memG.addColorStop(1, '#152059');
  ctx.fillStyle = memG;
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-40, memY + 60);
  ctx.quadraticCurveTo(280, memY - 20, 540, memY);
  ctx.quadraticCurveTo(800, memY - 20, W + 40, memY + 60);
  ctx.lineTo(W + 40, H + 80);
  ctx.lineTo(-40, H + 80);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Giant Mutated Nicotinic Receptor Docking Gate right at center (540, 965)!
  const shieldPulse = 0.5 + 0.5 * Math.sin(localT * 8);
  ctx.save();
  ctx.translate(540, 965);
  // Protective cyan aura
  const aura = ctx.createRadialGradient(0, 0, 40, 0, 0, 220);
  aura.addColorStop(0, `rgba(60, 230, 255, ${0.36 + shieldPulse * 0.16})`);
  aura.addColorStop(1, 'rgba(60, 230, 255, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 220, 0, Math.PI * 2);
  ctx.fill();

  // Left & Right Mutated Receptor Pillars (angled shield lock!)
  ctx.fillStyle = '#3CE6FF';
  ctx.strokeStyle = B.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(-155, -80, 110, 175, 32);
  ctx.roundRect(45, -80, 110, 175, 32);
  ctx.fill();
  ctx.stroke();

  // Mutated glowing cross-shield blocking the keyhole!
  ctx.fillStyle = B.gold;
  ctx.beginPath();
  ctx.roundRect(-62, -64, 124, 52, 18);
  ctx.fill();
  ctx.stroke();
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillStyle = B.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MUTASYON', 0, -37);
  ctx.restore();

  // Multiple glowing green Kobra Zehri toxin molecules flying down & BOUNCING OFF with red sparks!
  const toxins = [
    { hitT: 2.3, startX: 290, bounceDir: -1 },
    { hitT: 3.45, startX: 780, bounceDir: 1 },
    { hitT: 4.55, startX: 430, bounceDir: -1 },
    { hitT: 5.65, startX: 670, bounceDir: 1 },
  ];

  toxins.forEach((tx) => {
    const dt = localT - tx.hitT;
    if (dt < -1.1 || dt > 1.6) return;

    let px: number;
    let py: number;
    let rot: number;
    if (dt < 0) {
      const approach = easeInOutCubic(1 + dt / 1.1);
      px = lerp(tx.startX, 540, approach);
      py = lerp(420, 848, approach);
      rot = approach * 1.2;
    } else {
      const bounceP = easeOutCubic(Math.min(1, dt / 1.1));
      px = 540 + tx.bounceDir * bounceP * 440;
      py = 848 - Math.sin(bounceP * Math.PI * 0.72) * 320 + bounceP * bounceP * 140;
      rot = 1.2 + tx.bounceDir * bounceP * 7;
    }

    // Neon green venom spike molecule
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.shadowColor = 'rgba(76, 255, 107, 0.7)';
    ctx.shadowBlur = 20;
    ctx.fillStyle = B.venomGreen;
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(0, -46);
    ctx.lineTo(38, -14);
    ctx.lineTo(24, 38);
    ctx.lineTo(-24, 38);
    ctx.lineTo(-38, -14);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();

    // Cute mini skull-X face on venom droplet
    ctx.fillStyle = B.ink;
    ctx.font = `900 26px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ZEHİR', 0, 2);
    ctx.restore();

    // Crisp deflection spark ring right on impact!
    if (dt >= 0 && dt < 0.45) {
      const sp = dt / 0.45;
      ctx.save();
      ctx.globalAlpha = 1 - sp;
      ctx.strokeStyle = B.warnRed;
      ctx.lineWidth = 10 * (1 - sp);
      ctx.beginPath();
      ctx.arc(540, 865, 36 + sp * 110, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  });

  if (localT > 2.4) {
    drawComicTag(ctx, 'BLOKE! ETKİSİZ!', 540, 1215, localT - 2.4, {
      size: 54,
      color: '#FFFFFF',
      bg: B.warnRed,
      angle: -0.04,
    });
  }

  ctx.restore();
  if (whipIn > 0.02) {
    drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(76, 255, 107, 0.45)');
  }

  drawViralSubtitle(ctx, localT, [
    { start: 0.0, end: 1.85, words: [{ text: 'İkinci sırrıysa' }, { text: 'DAHA ÇILGIN!', accent: B.venomGreen }] },
    { start: 1.85, end: 5.05, words: [{ text: 'Sinir hücreleri' }, { text: 'ÖZEL MUTASYONLU', accent: B.cyan }, { text: 'olduğu için...' }] },
    { start: 5.05, end: dur + 0.05, words: [{ text: 'Kobra zehri ona' }, { text: 'HİÇ ETKİ ETMİYOR!', accent: B.venomGreen }] },
  ]);
  drawVignette(ctx, 0.28);
}

// ---------------------------------------------------------------------------
// SHOT 5 (41.55 -> 49.35s): Kobra Isırığı -> 2 Saat Şekerleme -> Yılanı Yemeye Devam!
// ---------------------------------------------------------------------------
function renderShot5CobraNap(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const beatNap = 1.95; // Flops over -> 2-hour fast-forward clock!
  const beatWake = 4.45; // Wakes up with dinner bib & chases terrified cobra!

  const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.14));
  ctx.save();
  ctx.translate(whipIn * 360, 0);
  drawSavannaBg(ctx, localT, 1295);

  if (localT < beatNap) {
    // BEAT 1: King Cobra strikes with venom green flash!
    const strikeP = easeOutCubic(remap(localT, 0.45, 1.05));
    drawHoneyBadger(ctx, {
      x: 345,
      y: 1205,
      scale: 1.02,
      facing: 1,
      t: localT,
      mood: 'fierce',
    });
    drawKingCobra(ctx, lerp(785, 625, strikeP), 1150, 1.25, -1, localT, 'strike');

    if (localT > 0.9) {
      const fAlpha = Math.max(0, 1 - (localT - 0.9) / 0.45) * 0.42;
      ctx.fillStyle = `rgba(76, 255, 107, ${fAlpha})`;
      ctx.fillRect(-100, -100, W + 200, H + 200);
      drawComicTag(ctx, 'KOBRA ISIRIĞI!', 540, 745, localT - 0.9, {
        size: 58,
        color: '#111420',
        bg: B.venomGreen,
        angle: -0.05,
      });
    }
  } else if (localT < beatWake) {
    // BEAT 2: Badger flops casually onto its back taking a cozy 2-hour nap + spinning clock!
    const nT = localT - beatNap;
    drawHoneyBadger(ctx, {
      x: 360,
      y: 1235,
      scale: 1.05,
      facing: 1,
      t: localT,
      mood: 'sleep',
    });
    // Smug cobra coiled nearby thinking it won!
    drawKingCobra(ctx, 795, 1170, 1.05, -1, localT, 'strike');

    // Floating Zzz... comic sleep letters!
    for (let z = 0; z < 3; z++) {
      const zp = (nT * 0.85 + z * 0.33) % 1;
      const zx = 435 + zp * 85 + Math.sin(zp * 6) * 14;
      const zy = 1095 - zp * 175;
      ctx.save();
      ctx.globalAlpha = Math.sin(zp * Math.PI);
      ctx.font = `900 ${42 + z * 10}px ${FONT_DISPLAY}`;
      ctx.strokeStyle = B.ink;
      ctx.lineWidth = 8;
      ctx.strokeText('Z', zx, zy);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('Z', zx, zy);
      ctx.restore();
    }

    // Giant Rapidly Spinning Clock ("+2 SAAT SONRA") in upper sky!
    const clkPop = easeOutBack(remap(nT, 0.1, 0.45), 1.5);
    ctx.save();
    ctx.translate(540, 580);
    ctx.scale(clkPop, clkPop);
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 132, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hour ticks
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 102, Math.sin(a) * 102);
      ctx.lineTo(Math.cos(a) * 118, Math.sin(a) * 118);
      ctx.stroke();
    }

    // Fast-spinning clock hands (2 full revolutions!)
    const spinP = easeInOutCubic(remap(nT, 0.2, 2.25));
    const minAng = -Math.PI / 2 + spinP * Math.PI * 4;
    const hrAng = -Math.PI / 2 + spinP * (Math.PI / 3);
    ctx.lineCap = 'round';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(hrAng) * 62, Math.sin(hrAng) * 62);
    ctx.stroke();
    ctx.strokeStyle = B.warnRed;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(minAng) * 94, Math.sin(minAng) * 94);
    ctx.stroke();
    ctx.restore();

    drawComicTag(ctx, '2 SAAT ŞEKERLEME', 540, 775, nT - 0.3, {
      size: 48,
      color: '#111420',
      bg: B.gold,
    });
  } else {
    // BEAT 3: DING!! Wakes up with dinner bib & chases terrified cobra!!
    const wT = localT - beatWake;
    const chaseP = easeOutCubic(remap(wT, 0.15, 2.8));

    // Terrified cobra trying to slither away right!
    drawKingCobra(ctx, lerp(720, 960, chaseP), 1165, 1.08, 1, localT, 'terrified');

    // Honey Badger wide awake with white dinner bib, chomping enthusiastically!
    drawHoneyBadger(ctx, {
      x: lerp(330, 595, chaseP),
      y: 1205,
      scale: 1.08,
      facing: 1,
      t: localT,
      walk: 1,
      mood: 'eating',
    });

    // Comic fork & knife popping near badger!
    ctx.save();
    ctx.translate(lerp(450, 715, chaseP), 1070 + Math.sin(localT * 14) * 8);
    ctx.font = `900 54px ${FONT_DISPLAY}`;
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 9;
    ctx.strokeText('HAM! HAM!', 0, 0);
    ctx.fillStyle = B.gold;
    ctx.fillText('HAM! HAM!', 0, 0);
    ctx.restore();

    drawComicTag(ctx, 'NEREDE KALMIŞTIK?!', 540, 620, wT - 0.12, {
      size: 54,
      color: '#FFFFFF',
      bg: B.warnRed,
      angle: -0.05,
    });
  }

  ctx.restore();
  if (whipIn > 0.02) {
    drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(76, 255, 107, 0.38)');
  }

  drawViralSubtitle(ctx, localT, [
    { start: 0.0, end: 1.95, words: [{ text: 'Zehirli bir' }, { text: 'KOBRA', accent: B.venomGreen }, { text: 'onu ısırsa bile...' }] },
    { start: 1.95, end: 4.45, words: [{ text: 'En fazla' }, { text: '2 SAAT', accent: B.gold }, { text: 'bayılıp kestiriyor...' }] },
    { start: 4.45, end: dur + 0.05, words: [{ text: 'Uyanınca yılanı' }, { text: 'YEMEYE DEVAM EDİYOR!', accent: B.warnRed }] },
  ]);
  drawVignette(ctx, 0.25);
}

// ---------------------------------------------------------------------------
// SHOT 6 (49.35 -> 56.85s): 3-Stage Cinema Finale — Mert Switches Off the TV!
// ---------------------------------------------------------------------------
function renderShot6TvFinale(ctx: CanvasRenderingContext2D, localT: number, dur: number, _state: RenderState) {
  const beat2 = 4.4; // Pull-out into living room as Mert says goodbye to the documentary!
  const tvOffT = 5.65; // Exact red-button click -> TV snaps off with CRT white flash line!

  if (localT < beat2) {
    // BEAT 1: Heroic Sunset Honey Badger getting crowned ("bal porsuğu hariç.")
    const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.14));
    const zoom = lerp(1.0, 1.12, easeInOutCubic(remap(localT, 0, beat2)));

    ctx.save();
    ctx.translate(whipIn * -340, 0);
    ctx.translate(W * 0.5, H * 0.52);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.52);

    drawSavannaBg(ctx, localT, 1295);

    // Lion & Cobra politely backing away in the background!
    const backP = easeOutCubic(remap(localT, 0.4, 3.8));
    drawSavannaLion(ctx, lerp(810, 960, backP), 1135, 0.85, -1, localT, 'sweating');
    drawKingCobra(ctx, lerp(230, 80, backP), 1190, 0.78, -1, localT, 'terrified');

    // Savanna pedestal rock in center
    ctx.fillStyle = '#7A4226';
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(310, 1310);
    ctx.lineTo(375, 1185);
    ctx.lineTo(705, 1185);
    ctx.lineTo(770, 1310);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heroic Honey Badger standing proudly on rock + golden crown dropping on "bal porsuğu hariç"!
    drawHoneyBadger(ctx, {
      x: 530,
      y: 1105,
      scale: 1.22,
      facing: 1,
      t: localT,
      mood: 'cool',
      shadesDrop: 1,
      crownDrop: remap(localT, 2.95, 3.65),
    });

    if (localT > 3.0) {
      drawComicTag(ctx, 'YENİLMEZ!', 540, 665, localT - 3.0, {
        size: 74,
        color: '#111420',
        bg: B.gold,
        angle: -0.04,
      });
    }

    ctx.restore();
    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(255, 216, 77, 0.42)');
    }
  } else {
    // BEAT 2 & 3: Whip-Pan to Cozy Living Room -> Mert clicks TV remote OFF -> oriwoodkid cheeky wink!
    const bT = localT - beat2;
    const clickLocal = tvOffT - beat2; // 1.25s into Beat 2
    const whipIn = 1 - easeOutCubic(remap(bT, 0, 0.14));
    const tvOff = bT >= clickLocal;
    const tvGlow = tvOff ? Math.max(0, 1 - (bT - clickLocal) / 0.18) : 1;
    const zoom = lerp(1.08, 1.0, easeOutCubic(remap(bT, 0.2, 2.4)));

    ctx.save();
    ctx.translate(whipIn * 360, 0);
    ctx.translate(W * 0.5, H * 0.5);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    drawLivingRoomBg(ctx, localT, tvGlow);

    // oriwoodkid on the right leaning back with a warm knowing wink!
    drawStudioChar(ctx, {
      role: 'narrator',
      x: 785,
      y: 1125,
      scale: 1.12,
      facing: -1,
      t: localT,
      emotion: bT > clickLocal + 0.25 ? 'wink' : 'calm',
      talking: false,
      leftArmAngle: 2.05,
      rightArmAngle: 1.08,
    });

    // Mert on the left (hideFrontArm so we render his remote-holding hand cleanly in foreground!)
    drawStudioChar(ctx, {
      role: 'mert',
      x: 340,
      y: 1135,
      scale: 1.18,
      facing: 1,
      t: localT,
      emotion: tvOff ? 'sheepish' : 'worried',
      talking: false,
      leftArmAngle: 2.1,
      rightArmAngle: 0.4,
      hideFrontArm: true,
    });

    // Subtle nervous sweat drop on Mert's cheek
    if (bT < clickLocal + 0.5) {
      const sdP = clamp01(bT / (clickLocal + 0.5));
      ctx.save();
      ctx.globalAlpha = Math.sin(sdP * Math.PI);
      ctx.fillStyle = B.cyan;
      ctx.strokeStyle = B.ink;
      ctx.lineWidth = 4;
      const sdx = 282;
      const sdy = lerp(965, 1020, sdP);
      ctx.beginPath();
      ctx.moveTo(sdx, sdy - 14);
      ctx.quadraticCurveTo(sdx + 11, sdy + 4, sdx, sdy + 12);
      ctx.quadraticCurveTo(sdx - 11, sdy + 4, sdx, sdy - 14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Mert's foreground arm holding the TV remote aimed toward the foreground TV!
    const aimP = easeOutCubic(remap(bT, 0.15, clickLocal - 0.1));
    const pressKick = bT >= clickLocal && bT < clickLocal + 0.22 ? Math.sin(((bT - clickLocal) / 0.22) * Math.PI) * 8 : 0;
    const mertBreath = Math.sin(localT * 2.8 + 1.4) * 3.5;
    const sx = 340 + 54 * 1.18;
    const sy = 1135 + mertBreath + 18 * 1.18;
    const hx = lerp(470, 535, aimP) + pressKick;
    const hy = lerp(1170, 1140, aimP) + pressKick * 0.4;

    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + hx) * 0.5 - 10, (sy + hy) * 0.5 + 26, hx, hy);
    ctx.stroke();

    // Sleek TV Remote in Mert's hand!
    ctx.save();
    ctx.translate(hx + 24, hy - 8);
    ctx.rotate(-0.24);
    ctx.fillStyle = '#23283B';
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.roundRect(-24, -14, 78, 30, 10);
    ctx.fill();
    ctx.stroke();
    // Red power button lighting up right on click!
    ctx.fillStyle = tvOff ? '#FF2A42' : '#B82538';
    ctx.beginPath();
    ctx.arc(36, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    // Mini grey buttons
    ctx.fillStyle = '#6C7899';
    [-8, 6, 20].forEach((bx) => {
      ctx.fillRect(bx, -6, 7, 5);
      ctx.fillRect(bx, 2, 7, 5);
    });
    ctx.restore();

    // Mert's white hand gripping remote
    ctx.fillStyle = B.white;
    ctx.strokeStyle = B.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(hx, hy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Infrared red click pulse + "TIK!" comic pop right when Mert shuts off the documentary!
    if (bT >= clickLocal && bT < clickLocal + 0.55) {
      const rp = (bT - clickLocal) / 0.55;
      ctx.save();
      ctx.globalAlpha = 1 - rp;
      ctx.strokeStyle = '#FF3B5C';
      ctx.lineWidth = 6 * (1 - rp) + 1.5;
      ctx.beginPath();
      ctx.arc(hx + 78, hy - 22, 16 + rp * 64, -0.8, 0.6);
      ctx.stroke();
      ctx.restore();
    }

    // Classic Retro CRT TV Shutdown horizontal white collapse flash right at tvOffT!
    if (bT >= clickLocal && bT < clickLocal + 0.28) {
      const fp = (bT - clickLocal) / 0.28;
      const lineH = Math.max(4, (1 - fp) * 44);
      const lineW = W * (1 - fp * 0.72);
      ctx.save();
      ctx.globalAlpha = 1 - fp * 0.85;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect((W - lineW) * 0.5, H * 0.5 - lineH * 0.5, lineW, lineH);
      ctx.restore();
    }

    ctx.restore();
    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(115, 220, 255, 0.42)');
    }
  }

  drawViralSubtitle(ctx, localT, [
    { start: 0.0, end: 2.85, words: [{ text: 'Kısacası doğada' }, { text: 'her şeyin bir düşmanı', accent: B.gold }, { text: 'vardır...' }] },
    { start: 2.85, end: 4.4, words: [{ text: 'BAL PORSUĞU', accent: B.gold }, { text: 'hariç.', accent: B.warnRed }] },
    { start: 4.4, end: dur + 0.05, words: [{ text: 'Mert', accent: '#FFE45E' }, { text: 'şimdiden belgeseli' }, { text: 'kapattı bile.', accent: B.cyan }] },
  ]);

  // Sleek cinema letterbox bars & smooth twilight fade-down in final 1.15s
  const endP = easeInOutCubic(remap(localT, dur - 1.2, dur));
  const barH = endP * 48;
  if (barH > 0.5) {
    ctx.fillStyle = '#0B0E1A';
    ctx.fillRect(0, 0, W, barH);
    ctx.fillRect(0, H - barH, W, barH);
  }

  const rem = Math.max(0, dur - localT);
  const settle = rem < 0.55 ? (1 - rem / 0.55) * 0.36 : 0;
  drawVignette(ctx, 0.28 + settle);
  if (settle > 0.01) {
    ctx.fillStyle = `rgba(11, 14, 26, ${settle})`;
    ctx.fillRect(0, 0, W, H);
  }
}

// ---------------------------------------------------------------------------
// Public Dispatcher
// ---------------------------------------------------------------------------
export function renderBadgerShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  dur: number,
  state: RenderState
): boolean {
  if (!shot.kind.startsWith('badger_')) return false;
  switch (shot.kind) {
    case 'badger_lion_hook':
      renderShot1LionHook(ctx, localT, dur);
      return true;
    case 'badger_cheat_code':
      renderShot2CheatCode(ctx, localT, dur);
      return true;
    case 'badger_loose_skin':
      renderShot3LooseSkin(ctx, localT, dur);
      return true;
    case 'badger_venom_mutation':
      renderShot4VenomMutation(ctx, localT, dur);
      return true;
    case 'badger_cobra_nap':
      renderShot5CobraNap(ctx, localT, dur);
      return true;
    case 'badger_tv_finale':
      renderShot6TvFinale(ctx, localT, dur, state);
      return true;
    default:
      return false;
  }
}
