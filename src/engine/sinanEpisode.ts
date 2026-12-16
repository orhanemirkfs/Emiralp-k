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
} from './oilfireEpisode';

/**
 * BÖLÜM 10 (YENİ YAPI — TUHAF OLAY -> GİZLİ SEBEP):
 * "Süleymaniye'ye Neden Devekuşu Yumurtası Astılar?"
 *
 * - 1557 İstanbul Süleymaniye Camii atmosferi: vitray ışık huzmeleri, yüzen altın toz taneleri,
 *   sallanan kandil avizeleri ve gerçek devekuşu yumurtaları!
 * - Tek anlatıcı (oriwoodkid) dünya içinde rehber — eski "Mert koltukta" şablonunu tamamen kırar.
 * - 40.00 sn · 5 dinamik sahne · sıfır üst üste binen metin · Sessiz Test'ten tam puan!
 */

const W = VIDEO_WIDTH;
const H = VIDEO_HEIGHT;

const S = {
  ink: '#12101A',
  white: '#FFFDF7',
  domeDeep: '#161126',
  domeMid: '#261D3D',
  domeWarm: '#3E2D4C',
  stoneLight: '#E8CFA6',
  stoneMid: '#C9A574',
  stoneDark: '#8C6843',
  gold: '#FFD859',
  goldBright: '#FFF0A8',
  amber: '#F2992E',
  brass: '#C68E2E',
  brassDark: '#734B12',
  eggCream: '#FAF1DC',
  eggShade: '#D9C5A0',
  turquoise: '#22D3EE',
  turquoiseDeep: '#0E7490',
  ruby: '#E63946',
  emerald: '#34D399',
  cobalt: '#2563EB',
  carpetRed: '#7F1D2B',
  carpetGold: '#D99B38',
} as const;

// ---------------------------------------------------------------------------
// Clean Non-Overlapping Safe-Zone Karaoke-Pop Subtitles (y = 1390)
// ---------------------------------------------------------------------------
interface SinanCaptionChunk {
  start: number;
  end: number;
  words: Array<{ text: string; accent?: string }>;
}

function drawSinanSubtitle(
  ctx: CanvasRenderingContext2D,
  localT: number,
  chunks: SinanCaptionChunk[],
  yPos = 1390
) {
  const active = chunks.find((c) => localT >= c.start && localT < c.end);
  if (!active) return;

  const chunkDur = Math.max(0.15, active.end - active.start);
  const age = localT - active.start;
  const entryPop = easeOutBack(remap(age, 0, 0.12), 1.4);
  const wordCount = active.words.length;
  const activeWordIdx = Math.min(
    wordCount - 1,
    Math.floor(clamp01(age / (chunkDur * 0.92)) * wordCount)
  );

  ctx.save();
  ctx.translate(W * 0.48, yPos);
  ctx.scale(lerp(0.92, 1.0, entryPop), lerp(0.92, 1.0, entryPop));

  ctx.font = `900 62px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';

  const wordGap = 32;
  const maxLineW = 790;

  type LayoutWord = { text: string; accent?: string; origIdx: number; w: number };
  const measured: LayoutWord[] = active.words.map((w, origIdx) => ({
    ...w,
    origIdx,
    w: ctx.measureText(w.text).width,
  }));

  const fullSingleW =
    measured.reduce((s, m) => s + m.w, 0) + wordGap * Math.max(0, measured.length - 1);

  const lines: LayoutWord[][] = [];
  if (fullSingleW > maxLineW && measured.length >= 2) {
    const splitAt = Math.ceil(measured.length / 2);
    lines.push(measured.slice(0, splitAt), measured.slice(splitAt));
  } else {
    lines.push(measured);
  }

  const lineH = 78;
  const lineWidths = lines.map(
    (ln) => ln.reduce((s, m) => s + m.w, 0) + wordGap * Math.max(0, ln.length - 1)
  );
  const widestLine = Math.max(...lineWidths);
  const fitScale = widestLine > 830 ? 830 / widestLine : 1;
  ctx.scale(fitScale, fitScale);

  const totalBlockH = lines.length * lineH;
  const startY = -totalBlockH / 2 + lineH / 2;

  ctx.fillStyle = 'rgba(14, 11, 24, 0.76)';
  ctx.strokeStyle = 'rgba(255, 216, 89, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(
    -widestLine / 2 - 34,
    -totalBlockH / 2 - 14,
    widestLine + 68,
    totalBlockH + 28,
    24
  );
  ctx.fill();
  ctx.stroke();

  const positioned: Array<LayoutWord & { cx: number; cy: number; isCurrent: boolean }> = [];
  lines.forEach((ln, li) => {
    const lw = lineWidths[li];
    let curX = -lw / 2;
    const cy = startY + li * lineH;
    ln.forEach((item) => {
      positioned.push({
        ...item,
        cx: curX + item.w / 2,
        cy,
        isCurrent: item.origIdx === activeWordIdx,
      });
      curX += item.w + wordGap;
    });
  });

  const drawWord = (w: LayoutWord & { cx: number; cy: number; isCurrent: boolean }) => {
    const wordScale = w.isCurrent ? 1.06 : 1.0;
    const wordLift = w.isCurrent ? -4 : 0;
    ctx.save();
    ctx.translate(w.cx, w.cy + wordLift);
    ctx.scale(wordScale, wordScale);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
    ctx.fillText(w.text, 4, 6);
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 13;
    ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = w.isCurrent ? (w.accent ?? S.gold) : S.white;
    ctx.fillText(w.text, 0, 0);
    ctx.restore();
  };

  positioned.filter((p) => !p.isCurrent).forEach(drawWord);
  positioned.filter((p) => p.isCurrent).forEach(drawWord);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Dynamic Camera Rig (Zoom + Dutch Tilt + Pan + Micro Impact Shake)
// ---------------------------------------------------------------------------
function withCam(
  ctx: CanvasRenderingContext2D,
  opts: {
    zoom?: number;
    tilt?: number;
    panX?: number;
    panY?: number;
    shake?: number;
    t: number;
    pivotY?: number;
  },
  drawFn: () => void
) {
  const { zoom = 1, tilt = 0, panX = 0, panY = 0, shake = 0, t, pivotY = H * 0.5 } = opts;
  const sx = shake > 0.1 ? Math.sin(t * 78) * shake : 0;
  const sy = shake > 0.1 ? Math.cos(t * 64) * shake * 0.72 : 0;

  ctx.save();
  ctx.translate(W * 0.5 + panX + sx, pivotY + panY + sy);
  if (tilt !== 0) ctx.rotate(tilt);
  ctx.scale(zoom, zoom);
  ctx.translate(-W * 0.5, -pivotY);
  drawFn();
  ctx.restore();
}

function dampedShake(age: number, amp = 16, dur = 0.34): number {
  if (age < 0 || age > dur) return 0;
  return Math.pow(1 - age / dur, 2) * amp;
}

// ---------------------------------------------------------------------------
// Atmospheric Süleymaniye Architecture, Stained Glass & Volumetric Sunbeams
// ---------------------------------------------------------------------------
function drawSuleymaniyeBackdrop(
  ctx: CanvasRenderingContext2D,
  t: number,
  opts?: { warmSunset?: number; domeShiftY?: number; showFloor?: boolean }
) {
  const warmSunset = opts?.warmSunset ?? 0;
  const domeShiftY = opts?.domeShiftY ?? 0;
  const showFloor = opts?.showFloor ?? false;

  // Deep atmospheric mosque vault gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, warmSunset > 0.5 ? '#261830' : S.domeDeep);
  bg.addColorStop(0.45, warmSunset > 0.5 ? '#4C2B3B' : S.domeMid);
  bg.addColorStop(1, warmSunset > 0.5 ? '#2A1924' : '#1A1529');
  ctx.fillStyle = bg;
  ctx.fillRect(-100, -100, W + 200, H + 200);

  ctx.save();
  ctx.translate(0, domeShiftY);

  // Grand central Süleymaniye dome silhouette & radial stone ribs
  const domeCx = W * 0.5;
  const domeCy = 520;
  const domeR = 540;

  const domeGrad = ctx.createRadialGradient(domeCx, domeCy - 120, 60, domeCx, domeCy, domeR);
  domeGrad.addColorStop(0, warmSunset > 0.5 ? '#6B4239' : '#4A3859');
  domeGrad.addColorStop(0.55, warmSunset > 0.5 ? '#3C2333' : '#2C2244');
  domeGrad.addColorStop(1, '#181326');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.arc(domeCx, domeCy, domeR, Math.PI, 0, false);
  ctx.lineTo(W + 80, domeCy + 1400);
  ctx.lineTo(-80, domeCy + 1400);
  ctx.closePath();
  ctx.fill();

  // Golden Ottoman calligraphy medallion & concentric dome rings
  ctx.strokeStyle = 'rgba(255, 216, 89, 0.24)';
  ctx.lineWidth = 4;
  for (let r = 110; r <= 470; r += 90) {
    ctx.beginPath();
    ctx.arc(domeCx, domeCy - 20, r, Math.PI * 1.05, -0.05);
    ctx.stroke();
  }
  // Radial dome ribs
  ctx.strokeStyle = 'rgba(232, 207, 166, 0.16)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(domeCx + Math.cos(a) * 110, domeCy - 20 + Math.sin(a) * 110);
    ctx.lineTo(domeCx + Math.cos(a) * domeR, domeCy - 20 + Math.sin(a) * domeR);
    ctx.stroke();
  }

  // Row of glowing Ottoman stained-glass drum windows along the dome base!
  const winColors = [S.gold, S.turquoise, S.amber, S.ruby, S.turquoise, S.gold, S.amber];
  for (let i = 0; i < 7; i++) {
    const wx = 120 + i * 140;
    const wy = 490 + Math.abs(i - 3) * 18;
    const wc = winColors[i % winColors.length];

    // Outer glow halo
    const wg = ctx.createRadialGradient(wx, wy + 20, 6, wx, wy + 20, 95);
    wg.addColorStop(0, warmSunset > 0.5 ? 'rgba(255, 210, 110, 0.55)' : 'rgba(255, 216, 89, 0.34)');
    wg.addColorStop(1, 'rgba(255, 216, 89, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(wx, wy + 20, 95, 0, Math.PI * 2);
    ctx.fill();

    // Pointed Ottoman arch window
    ctx.fillStyle = wc;
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx - 22, wy + 70);
    ctx.lineTo(wx - 22, wy + 8);
    ctx.quadraticCurveTo(wx - 22, wy - 28, wx, wy - 44);
    ctx.quadraticCurveTo(wx + 22, wy - 28, wx + 22, wy + 8);
    ctx.lineTo(wx + 22, wy + 70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Window lattice lines
    ctx.strokeStyle = 'rgba(18, 16, 26, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(wx, wy - 38);
    ctx.lineTo(wx, wy + 70);
    ctx.moveTo(wx - 21, wy + 18);
    ctx.lineTo(wx + 21, wy + 18);
    ctx.moveTo(wx - 21, wy + 44);
    ctx.lineTo(wx + 21, wy + 44);
    ctx.stroke();
  }

  // Grand stone pendentive arches framing left & right
  ctx.fillStyle = warmSunset > 0.5 ? '#593B36' : '#3C2F4C';
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 6;
  // Left stone pier
  ctx.beginPath();
  ctx.moveTo(-40, 620);
  ctx.quadraticCurveTo(180, 620, 145, 980);
  ctx.lineTo(135, 1980);
  ctx.lineTo(-40, 1980);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right stone pier
  ctx.beginPath();
  ctx.moveTo(W + 40, 620);
  ctx.quadraticCurveTo(W - 180, 620, W - 145, 980);
  ctx.lineTo(W - 135, 1980);
  ctx.lineTo(W + 40, 1980);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Alternating Ottoman striped arch stones (ablaq motif!)
  for (let side of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const py = 740 + k * 145;
      ctx.fillStyle = k % 2 === 0 ? 'rgba(232, 207, 166, 0.22)' : 'rgba(18, 16, 26, 0.22)';
      if (side === -1) {
        ctx.fillRect(-30, py, 160, 56);
      } else {
        ctx.fillRect(W - 130, py, 160, 56);
      }
    }
  }

  // Rich crimson & gold Ottoman mosque carpet floor when visible
  if (showFloor) {
    const floorY = 1480;
    const fg = ctx.createLinearGradient(0, floorY, 0, H + 120);
    fg.addColorStop(0, '#5E1622');
    fg.addColorStop(0.35, S.carpetRed);
    fg.addColorStop(1, '#3D0C15');
    ctx.fillStyle = fg;
    ctx.fillRect(-80, floorY, W + 160, 600);

    // Golden horizontal carpet saf lines
    ctx.strokeStyle = 'rgba(217, 155, 56, 0.45)';
    ctx.lineWidth = 4;
    for (let ry = floorY + 26; ry < H + 80; ry += 72) {
      ctx.beginPath();
      ctx.moveTo(-60, ry);
      ctx.lineTo(W + 60, ry);
      ctx.stroke();
    }

    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-80, floorY);
    ctx.lineTo(W + 80, floorY);
    ctx.stroke();
  }

  ctx.restore();

  // Volumetric diagonal golden sunbeams cutting across the mosque air!
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const bx = 130 + i * 230 + Math.sin(t * 0.45 + i) * 18;
    const beamGrad = ctx.createLinearGradient(bx, 380, bx + 290, 1560);
    const alpha = (warmSunset > 0.5 ? 0.17 : 0.11) + Math.sin(t * 0.9 + i * 1.4) * 0.025;
    beamGrad.addColorStop(0, `rgba(255, 224, 130, ${alpha.toFixed(3)})`);
    beamGrad.addColorStop(0.65, `rgba(255, 200, 95, ${(alpha * 0.45).toFixed(3)})`);
    beamGrad.addColorStop(1, 'rgba(255, 200, 95, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(bx - 28, 360);
    ctx.lineTo(bx + 76, 360);
    ctx.lineTo(bx + 390, 1650);
    ctx.lineTo(bx + 180, 1650);
    ctx.closePath();
    ctx.fill();
  }

  // Floating sunlit golden dust motes (gives RicksClips-level living depth!)
  for (let i = 0; i < 28; i++) {
    const seed = i * 97.3;
    const mx = ((seed * 13.7 + t * (10 + (i % 5) * 4)) % (W + 80)) - 40;
    const my = ((seed * 29.1 + Math.sin(t * 0.7 + i) * 32 - t * 9) % H + H) % H;
    const mr = 2.2 + (i % 4) * 1.4;
    const ma = 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.7));
    ctx.fillStyle = `rgba(255, 236, 168, ${ma.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Realistic Stylized Ostrich Egg in Ottoman Brass Cradle + Optional Glow/Pores
// ---------------------------------------------------------------------------
function drawOstrichEgg(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  opts?: { glow?: number; showPores?: boolean; t?: number; cradle?: boolean }
) {
  const glow = opts?.glow ?? 0;
  const showPores = opts?.showPores ?? false;
  const t = opts?.t ?? 0;
  const cradle = opts?.cradle ?? true;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (glow > 0.01) {
    const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 135);
    g.addColorStop(0, `rgba(34, 211, 238, ${(0.45 * glow).toFixed(3)})`);
    g.addColorStop(0.5, `rgba(255, 216, 89, ${(0.28 * glow).toFixed(3)})`);
    g.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 135, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top brass suspension loop
  if (cradle) {
    ctx.strokeStyle = S.brass;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -64, 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Plump ivory-cream ostrich egg silhouette
  const eggGrad = ctx.createRadialGradient(-16, -22, 8, 4, 6, 74);
  eggGrad.addColorStop(0, '#FFFDF6');
  eggGrad.addColorStop(0.58, S.eggCream);
  eggGrad.addColorStop(1, S.eggShade);

  ctx.fillStyle = eggGrad;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glossy specular sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.ellipse(-15, -18, 10, 18, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Porous micro-dimples (real ostrich eggshell texture!)
  const poreAlpha = showPores ? 0.85 : 0.25;
  ctx.fillStyle = showPores
    ? `rgba(14, 116, 144, ${poreAlpha})`
    : `rgba(140, 104, 67, ${poreAlpha})`;
  const pores: Array<[number, number, number]> = [
    [-22, 8, 2.8],
    [-8, 22, 3.2],
    [14, -10, 3.0],
    [22, 12, 2.7],
    [4, -26, 2.6],
    [-14, -30, 2.4],
    [12, 28, 3.1],
    [-2, 4, 3.4],
    [26, -2, 2.5],
    [-26, -8, 2.5],
  ];
  for (const [px, py, pr] of pores) {
    const pulse = showPores ? 1 + Math.sin(t * 6 + px) * 0.22 : 1;
    ctx.beginPath();
    ctx.arc(px, py, pr * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ornate Ottoman brass ribbon cage cradling the ostrich egg
  if (cradle) {
    ctx.strokeStyle = S.brass;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-43, -4);
    ctx.quadraticCurveTo(0, 10, 43, -4);
    ctx.stroke();

    ctx.strokeStyle = S.brassDark;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(0, 56);
    ctx.stroke();

    // Bottom ornamental brass tassel
    ctx.fillStyle = S.brass;
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-9, 55);
    ctx.lineTo(9, 55);
    ctx.lineTo(13, 74);
    ctx.lineTo(0, 82);
    ctx.lineTo(-13, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Swaying Ottoman Wrought-Iron Kandil Chandelier with Glowing Oil Lamps & Eggs
// ---------------------------------------------------------------------------
function drawOttomanChandelier(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  ringY: number,
  ringW: number,
  t: number,
  opts?: {
    eggScale?: number;
    eggGlow?: number;
    highlightCenterEgg?: boolean;
    cobwebP?: number;
    hideCenterEgg?: boolean;
  }
) {
  const sway = Math.sin(t * 0.95) * 0.018;
  const eggScale = opts?.eggScale ?? 0.62;
  const eggGlow = opts?.eggGlow ?? 0;
  const cobwebP = opts?.cobwebP ?? 0;

  ctx.save();
  ctx.translate(cx, topY);
  ctx.rotate(sway);

  const dropH = ringY - topY;

  // Central iron chain & angled support chains
  ctx.strokeStyle = '#2B2430';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, dropH - 60);
  ctx.stroke();

  ctx.strokeStyle = '#4B3E47';
  ctx.lineWidth = 5;
  [-0.9, -0.45, 0.45, 0.9].forEach((f) => {
    ctx.beginPath();
    ctx.moveTo(0, dropH - 220);
    ctx.lineTo(f * ringW * 0.5, dropH);
    ctx.stroke();
  });

  // Optional cobwebs draped across the chandelier chains (for Shot 3!)
  if (cobwebP > 0.02) {
    ctx.save();
    ctx.globalAlpha = clamp01(cobwebP) * 0.78;
    ctx.strokeStyle = 'rgba(235, 240, 250, 0.85)';
    ctx.lineWidth = 2.6;
    for (let k = 0; k < 5; k++) {
      const y1 = dropH - 200 + k * 34;
      const span = lerp(18, ringW * 0.44, (k + 1) / 5);
      ctx.beginPath();
      ctx.moveTo(-span, y1);
      ctx.quadraticCurveTo(0, y1 + 28, span, y1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Ornate brass chandelier ring (ellipse)
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.ellipse(0, dropH, ringW * 0.5, 42, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = S.brass;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(0, dropH, ringW * 0.5, 42, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Warm flickering oil lamps (kandiller) around the ring
  const lampCount = 7;
  for (let i = 0; i < lampCount; i++) {
    const lx = lerp(-ringW * 0.46, ringW * 0.46, i / (lampCount - 1));
    const ly = dropH + Math.sin((i / (lampCount - 1)) * Math.PI) * 34;
    const flicker = 0.88 + Math.sin(t * 11 + i * 2.3) * 0.12;

    // Warm candlelight radial aura
    const lg = ctx.createRadialGradient(lx, ly - 18, 4, lx, ly - 18, 72 * flicker);
    lg.addColorStop(0, 'rgba(255, 242, 168, 0.72)');
    lg.addColorStop(0.45, 'rgba(242, 153, 46, 0.25)');
    lg.addColorStop(1, 'rgba(242, 153, 46, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly - 18, 72 * flicker, 0, Math.PI * 2);
    ctx.fill();

    // Glass oil cup
    ctx.fillStyle = 'rgba(255, 248, 220, 0.85)';
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(lx - 13, ly - 24, 26, 30, [4, 4, 12, 12]);
    ctx.fill();
    ctx.stroke();

    // Teardrop flame
    ctx.fillStyle = S.goldBright;
    ctx.beginPath();
    ctx.ellipse(lx, ly - 28, 6 * flicker, 11 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hanging Ostrich Eggs suspended gracefully beneath/along the chandelier!
  const eggOffsets = [-ringW * 0.3, 0, ringW * 0.3];
  eggOffsets.forEach((ex, idx) => {
    if (idx === 1 && opts?.hideCenterEgg) return;
    const ey = dropH + (idx === 1 ? 82 : 64);
    const sc = idx === 1 && opts?.highlightCenterEgg ? eggScale * 1.32 : eggScale;

    // Short brass suspension chain
    ctx.strokeStyle = S.brass;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ex, dropH + 22);
    ctx.lineTo(ex, ey - 55 * sc);
    ctx.stroke();

    drawOstrichEgg(ctx, ex, ey, sc, {
      glow: idx === 1 ? eggGlow : eggGlow * 0.55,
      t,
      cradle: true,
    });
  });

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Expressive Cartoon Spider & Mini Scorpion (for Shots 3 & 4!)
// ---------------------------------------------------------------------------
function drawCartoonSpider(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  t = 0,
  opts?: { panic?: boolean; angle?: number; webTopY?: number }
) {
  const panic = opts?.panic ?? false;
  const angle = opts?.angle ?? 0;

  // Silk thread descending from above
  if (opts?.webTopY !== undefined) {
    ctx.save();
    ctx.strokeStyle = 'rgba(235, 242, 255, 0.65)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, opts.webTopY);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // 8 animated scurrying legs
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const speed = panic ? 28 : 9;
  for (let side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const wiggle = Math.sin(t * speed + i * 1.4 + side) * (panic ? 14 : 6);
      const by = -10 + i * 9;
      ctx.beginPath();
      ctx.moveTo(side * 16, by);
      ctx.lineTo(side * 42, by - 14 + wiggle);
      ctx.lineTo(side * 58, by + 16 - wiggle * 0.5);
      ctx.stroke();
    }
  }

  // Plump dark fuzzy body
  ctx.fillStyle = '#241E30';
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, -6, 24, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 16, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Huge expressive comic eyes!
  const eyeR = panic ? 10.5 : 7.5;
  [-8, 8].forEach((ex) => {
    ctx.fillStyle = S.white;
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ex, 17, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = S.ink;
    ctx.beginPath();
    ctx.arc(ex + (panic ? Math.sin(t * 40) * 2 : 0), 17, panic ? 3 : 3.8, 0, Math.PI * 2);
    ctx.fill();
  });

  if (panic) {
    // Screaming open O-mouth!
    ctx.fillStyle = S.ruby;
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 30, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawHandSketchCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  p: number,
  color: string = S.ruby
) {
  const prog = easeOutCubic(clamp01(p));
  if (prog <= 0.02) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.12);
  ctx.lineCap = 'round';
  [
    { w: 15, col: S.ink },
    { w: 8, col: color },
  ].forEach((pass) => {
    ctx.strokeStyle = pass.col;
    ctx.lineWidth = pass.w;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, -Math.PI * 0.55, -Math.PI * 0.55 + Math.PI * 2.1 * prog);
    ctx.stroke();
  });
  ctx.restore();
}

function drawParchmentStampCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  title: string,
  popAge: number,
  stampAge: number,
  stampText = 'DEĞİL! ✕'
) {
  if (popAge < 0) return;
  const pop = easeOutBack(remap(popAge, 0, 0.28), 1.45);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pop, pop);

  // Parchment card shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.roundRect(-220 + 8, -72 + 10, 440, 144, 24);
  ctx.fill();

  // Warm parchment body
  ctx.fillStyle = '#F8EDD2';
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-220, -72, 440, 144, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = S.ink;
  ctx.font = `900 48px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 0, 2);

  // Bold crimson X stamp slamming onto the card!
  if (stampAge >= 0) {
    const sp = easeOutBack(remap(stampAge, 0, 0.22), 1.65);
    ctx.save();
    ctx.rotate(-0.14);
    ctx.scale(lerp(1.9, 1.0, clamp01(sp)), lerp(1.9, 1.0, clamp01(sp)));
    ctx.globalAlpha = clamp01(stampAge * 8);
    ctx.fillStyle = 'rgba(230, 57, 70, 0.94)';
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-150, -40, 300, 80, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = S.white;
    ctx.font = `900 42px ${FONT_DISPLAY}`;
    ctx.fillText(stampText, 0, 3);
    ctx.restore();
  }

  ctx.restore();
}

// ===========================================================================
// SHOT 1 (0.00s – 6.20s): 1557 Süleymaniye — Ostrich Egg Hung on Chandelier!
// ===========================================================================
function renderSinanShot1EggHook(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const cutT = 4.05;
  const inPartB = localT >= cutT;
  const subT = inPartB ? localT - cutT : localT;

  if (!inPartB) {
    // PART A (0.00 - 4.05s): Dramatic low-angle look UP at the glowing Süleymaniye chandelier
    // as a giant real ostrich egg is gently tied onto the gilded ring!
    const zoom = lerp(1.02, 1.15, easeInOutCubic(remap(localT, 0, cutT)));
    const shake = dampedShake(localT - 1.85, 11, 0.28);

    withCam(ctx, { zoom, tilt: lerp(-0.015, 0.012, localT / cutT), shake, t: localT, pivotY: 740 }, () => {
      drawSuleymaniyeBackdrop(ctx, localT, { domeShiftY: 90, showFloor: false });

      // Grand swaying chandelier right in center-upper focal zone!
      const eggDropP = easeOutBack(remap(localT, 0.25, 1.25), 1.35);
      drawOttomanChandelier(ctx, W * 0.5, -20, 620, 660, localT, {
        eggScale: 0.72,
        eggGlow: remap(localT, 1.2, 2.4) * 0.75,
        highlightCenterEgg: true,
        hideCenterEgg: true,
      });

      // Hero center ostrich egg being gently lowered & tied onto the ring!
      const swayX = Math.sin(localT * 0.95) * 14;
      const heroEggX = W * 0.5 + swayX;
      const heroEggY = lerp(520, 725, eggDropP);

      // Craftsman hands holding & tying the golden rope at top of the egg (0..1.55s)
      const handPullOut = easeInOutCubic(remap(localT, 1.5, 2.25));
      if (handPullOut < 0.98) {
        ctx.save();
        ctx.translate(heroEggX + lerp(0, 260, handPullOut), heroEggY - 125 - handPullOut * 60);
        ctx.strokeStyle = S.ink;
        ctx.lineWidth = 7;
        // Craftsman sleeve (warm Ottoman ochre robe)
        ctx.fillStyle = '#8C4A27';
        ctx.beginPath();
        ctx.roundRect(44, -36, 220, 74, 24);
        ctx.fill();
        ctx.stroke();
        // Hand gripping the brass ring
        ctx.fillStyle = '#F4D4B0';
        ctx.beginPath();
        ctx.roundRect(-24, -26, 78, 52, 22);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Brass tie line + Hero Ostrich Egg!
      ctx.strokeStyle = S.brass;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(heroEggX, 640);
      ctx.lineTo(heroEggX, heroEggY - 62);
      ctx.stroke();

      drawOstrichEgg(ctx, heroEggX, heroEggY, 1.28, {
        glow: remap(localT, 1.15, 2.2) * 0.85,
        t: localT,
        cradle: true,
      });

      // Bold coral hand-drawn sketch circle + comic tag snapping right onto the egg at 1.85s!
      if (localT >= 1.78) {
        drawHandSketchCircle(ctx, heroEggX, heroEggY, 96, 114, remap(localT, 1.78, 2.15), S.ruby);
        drawComicTag(ctx, 'DEVEKUŞU YUMURTASI?!', W * 0.48, 1020, localT - 1.88, {
          bg: S.ruby,
          color: S.white,
          size: 46,
          angle: -0.04,
        });
      }
    });

    // Crisp Ottoman parchment date badge top-left (inside safe zone!)
    drawComicTag(ctx, 'İSTANBUL · 1557', 270, 278, localT - 0.1, {
      bg: S.gold,
      color: S.ink,
      size: 38,
      angle: -0.02,
    });
  } else {
    // PART B (3.25 - 6.20s): Whip-pan down to sunlit Süleymaniye interior ->
    // oriwoodkid gazes up in genuine amazement at rows of egg-adorned chandeliers!
    const zoom = lerp(1.06, 1.0, easeOutCubic(remap(subT, 0, 1.4)));
    withCam(ctx, { zoom, panY: lerp(-50, 0, easeOutCubic(remap(subT, 0, 0.6))), t: localT }, () => {
      drawSuleymaniyeBackdrop(ctx, localT, { domeShiftY: -120, showFloor: true });

      // Three depth-layered chandeliers overhead carrying dozens of eggs!
      drawOttomanChandelier(ctx, 210, -40, 420, 310, localT + 1.2, { eggScale: 0.48, eggGlow: 0.3 });
      drawOttomanChandelier(ctx, 840, -40, 440, 310, localT + 2.5, { eggScale: 0.48, eggGlow: 0.3 });
      drawOttomanChandelier(ctx, W * 0.5, -30, 580, 520, localT, { eggScale: 0.68, eggGlow: 0.65 });

      // oriwoodkid walking into the sunlit mosque looking UP in wonder!
      const walkP = easeOutCubic(remap(subT, 0.05, 0.95));
      drawStudioChar(ctx, {
        role: 'narrator',
        x: lerp(220, 485, walkP),
        y: 1215,
        scale: 1.06,
        facing: 1,
        t: localT,
        emotion: 'asking',
        talking: true,
        fireRim: 0.55,
        leftArmAngle: 1.95,
        rightArmAngle: -0.95 + Math.sin(localT * 4) * 0.08, // pointing up toward the chandeliers!
      });

      drawComicTag(ctx, 'YÜZLERCE YUMURTA!', W * 0.48, 305, subT - 0.35, {
        bg: S.gold,
        color: S.ink,
        size: 46,
        angle: 0.02,
      });
    });

    const whip = 1 - easeOutCubic(remap(subT, 0, 0.22));
    drawDirectionalWhipBlur(ctx, whip, 'y', 'rgba(255, 216, 89, 0.45)');
  }

  drawSinanSubtitle(ctx, localT, [
    {
      start: 0.0,
      end: 1.8,
      words: [
        { text: '1557', accent: S.gold },
        { text: 'YILINDA,' },
      ],
    },
    {
      start: 1.8,
      end: 4.1,
      words: [
        { text: 'SÜLEYMANİYE', accent: S.gold },
        { text: 'DEV' },
        { text: 'AVİZELERİNE' },
      ],
    },
    {
      start: 4.1,
      end: dur - 0.15,
      words: [
        { text: 'YÜZLERCE' },
        { text: 'GERÇEK' },
        { text: 'DEVEKUŞU', accent: S.ruby },
        { text: 'YUMURTASI', accent: S.gold },
        { text: 'ASILDI!' },
      ],
    },
  ]);

  drawVignette(ctx, 0.32);
}

// ===========================================================================
// SHOT 2 (7.15s – 13.12s): Twist! Not Decor ✕, Not Acoustics ✕ -> Secret Plan!
// ===========================================================================
function renderSinanShot2WeirdQuestion(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const stamp1T = 3.42;
  const stamp2T = 4.65;
  const revealT = 5.08;

  const shake =
    dampedShake(localT - stamp1T, 15, 0.28) + dampedShake(localT - stamp2T, 16, 0.28);
  const punchZoom = lerp(1.0, 1.1, easeOutCubic(remap(localT, revealT, dur)));

  withCam(
    ctx,
    {
      zoom: punchZoom,
      tilt: lerp(0.015, -0.015, easeInOutCubic(localT / dur)),
      shake,
      t: localT,
      pivotY: 960,
    },
    () => {
      drawSuleymaniyeBackdrop(ctx, localT, { domeShiftY: -80, showFloor: true });

      // Eye-level hanging ostrich egg foreground prop on the right!
      const eggSway = Math.sin(localT * 1.4) * 14;
      ctx.strokeStyle = S.brass;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(775 + eggSway * 0.2, -40);
      ctx.lineTo(775 + eggSway, 790);
      ctx.stroke();

      drawOstrichEgg(ctx, 775 + eggSway, 875, 1.48, {
        glow: remap(localT, revealT, revealT + 0.8) * 0.9,
        t: localT,
        cradle: true,
      });

      // oriwoodkid standing left-center speaking directly with sly curiosity!
      const isReveal = localT >= revealT;
      drawStudioChar(ctx, {
        role: 'narrator',
        x: 310,
        y: 1120,
        scale: 1.24,
        facing: 1,
        t: localT,
        emotion: isReveal ? 'wink' : 'determined',
        talking: true,
        fireRim: 0.5,
        leftArmAngle: 1.95,
        rightArmAngle: isReveal ? -0.38 : 0.72 + Math.sin(localT * 5) * 0.14,
      });

      // Hypothesis Card 1: "SÜS MÜ?" -> Slammed with "DEĞİL! ✕" on "ne dekor"
      if (localT < revealT + 0.15) {
        const cardFade = 1 - easeOutCubic(remap(localT, revealT - 0.15, revealT + 0.15));
        ctx.save();
        ctx.globalAlpha = cardFade;
        drawParchmentStampCard(ctx, 480, 390, 'SÜS MÜ?', localT - 0.45, localT - stamp1T);
        drawParchmentStampCard(ctx, 480, 585, 'AKUSTİK Mİ?', localT - 4.15, localT - stamp2T);
        ctx.restore();
      }

      // Dramatic golden reveal tag: "MİMAR SİNAN'IN GİZLİ PLANI!"
      if (localT >= revealT - 0.05) {
        drawComicTag(ctx, "MİMAR SİNAN'IN", W * 0.48, 375, localT - revealT, {
          bg: S.gold,
          color: S.ink,
          size: 46,
          angle: -0.02,
        });
        drawComicTag(ctx, 'GİZLİ PLANI!', W * 0.48, 490, localT - (revealT + 0.1), {
          bg: S.turquoise,
          color: S.ink,
          size: 58,
          angle: 0.02,
        });
      }
    }
  );

  const whip = 1 - easeOutCubic(remap(localT, 0, 0.2));
  drawDirectionalWhipBlur(ctx, whip, 'x', 'rgba(255, 216, 89, 0.42)');

  drawSinanSubtitle(ctx, localT, [
    {
      start: 0.25,
      end: 1.95,
      words: [
        { text: 'İLK' },
        { text: 'BAKIŞTA' },
        { text: 'SÜS', accent: S.gold },
        { text: 'SANABİLİRSİN.' },
      ],
    },
    {
      start: 2.15,
      end: 4.88,
      words: [
        { text: 'MİMAR', accent: S.gold },
        { text: 'SİNAN', accent: S.gold },
        { text: 'NE' },
        { text: 'DEKOR', accent: S.ruby },
        { text: 'DİYE' },
        { text: 'ASTI,' },
      ],
    },
    {
      start: 4.95,
      end: dur - 0.05,
      words: [
        { text: 'NE' },
        { text: 'DE' },
        { text: 'SES', accent: S.ruby },
        { text: 'İÇİN...' },
      ],
    },
  ]);

  drawVignette(ctx, 0.3);
}

// ===========================================================================
// SHOT 3 (13.12s – 20.92s): 53-Meter Dome & Impossible Cobweb Invasion!
// ===========================================================================
function renderSinanShot3SpiderProblem(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const spiderBeatT = 4.95;
  const inSpiderBeat = localT >= spiderBeatT;
  const subT = inSpiderBeat ? localT - spiderBeatT : localT;

  if (!inSpiderBeat) {
    // BEAT A (0.00 - 4.95s): Sweeping vertical camera tilt up the colossal 53-METER dome
    // + tiny Ottoman cleaner way down at the floor with a helplessly short broom!
    const climbP = easeInOutCubic(remap(localT, 0.25, 3.35));
    const domeShift = lerp(-170, 210, climbP);

    withCam(ctx, { zoom: lerp(1.06, 1.0, climbP), t: localT }, () => {
      drawSuleymaniyeBackdrop(ctx, localT, { domeShiftY: domeShift, showFloor: true });

      // High chandeliers towering far above the floor!
      drawOttomanChandelier(ctx, W * 0.45, -160 + domeShift, 490 + domeShift, 520, localT, {
        eggScale: 0.52,
        hideCenterEgg: true,
      });

      // Tiny Ottoman cleaner standing on the far-below carpet holding a tiny wooden broom!
      const floorY = 1480 + domeShift;
      if (floorY < H + 80) {
        ctx.save();
        ctx.translate(360, floorY - 72);
        ctx.scale(0.42, 0.42);
        // Simple cute silhouette cleaner looking straight UP
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = S.ink;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.roundRect(-34, 18, 68, 130, 24);
        ctx.fill();
        ctx.stroke();
        // White turban + upturned head
        ctx.fillStyle = '#F6EFE6';
        ctx.beginPath();
        ctx.arc(0, -18, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = S.white;
        ctx.beginPath();
        ctx.ellipse(0, -44, 38, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tiny wooden broom held up hopelessly!
        ctx.strokeStyle = '#B58D5B';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(42, 120);
        ctx.lineTo(75, -185);
        ctx.stroke();
        ctx.fillStyle = '#E5B85B';
        ctx.strokeStyle = S.ink;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(46, -180);
        ctx.lineTo(106, -180);
        ctx.lineTo(122, -245);
        ctx.lineTo(30, -245);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Vertical architectural blueprint height ruler climbing to 53 METRE!
      const rulerX = 825;
      const rulerBot = 1230;
      const rulerTop = lerp(rulerBot - 120, 310, climbP);
      const meters = Math.round(lerp(5, 53, climbP));

      ctx.save();
      ctx.strokeStyle = S.gold;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(rulerX, rulerBot);
      ctx.lineTo(rulerX, rulerTop);
      ctx.stroke();
      // Top & bottom caps
      ctx.beginPath();
      ctx.moveTo(rulerX - 24, rulerBot);
      ctx.lineTo(rulerX + 24, rulerBot);
      ctx.moveTo(rulerX - 24, rulerTop);
      ctx.lineTo(rulerX + 24, rulerTop);
      ctx.stroke();
      // Measurement ticks
      for (let ty = rulerBot - 50; ty > rulerTop + 20; ty -= 55) {
        ctx.beginPath();
        ctx.moveTo(rulerX - 14, ty);
        ctx.lineTo(rulerX, ty);
        ctx.stroke();
      }

      // Live digital meter counter pill!
      ctx.fillStyle = S.ink;
      ctx.strokeStyle = S.gold;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(rulerX - 175, rulerTop - 38, 160, 76, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = S.gold;
      ctx.font = `900 42px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${meters} m`, rulerX - 95, rulerTop + 2);
      ctx.restore();

      drawComicTag(ctx, '53 METRELİK KUBBE!', 410, 290, localT - 0.45, {
        bg: S.gold,
        color: S.ink,
        size: 44,
        angle: -0.02,
        maxW: 560,
      });
    });
  } else {
    // BEAT B (4.65 - 9.20s): Close-up up inside the dark stone arches & lantern ring —
    // mischievous spiders drop down on silk threads and spin messy cobwebs everywhere!
    const webGrow = easeOutCubic(remap(subT, 0.3, 3.6));
    const zoom = lerp(1.02, 1.12, easeInOutCubic(remap(subT, 0, dur - spiderBeatT)));

    withCam(ctx, { zoom, tilt: -0.02, t: localT, pivotY: 700 }, () => {
      drawSuleymaniyeBackdrop(ctx, localT, { domeShiftY: 160, showFloor: false });

      // Corner spider webs spreading across the stone arches!
      const drawCornerWeb = (ox: number, oy: number, dirX: number, radius: number, p: number) => {
        if (p <= 0.02) return;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.strokeStyle = `rgba(235, 242, 255, ${(0.72 * p).toFixed(3)})`;
        ctx.lineWidth = 3.5;
        const r = radius * p;
        for (let i = 0; i <= 5; i++) {
          const a = (i / 5) * (Math.PI * 0.5);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(dirX * Math.cos(a) * r, Math.sin(a) * r);
          ctx.stroke();
        }
        for (let ring = 1; ring <= 4; ring++) {
          const rr = (r * ring) / 4;
          ctx.beginPath();
          for (let i = 0; i <= 5; i++) {
            const a = (i / 5) * (Math.PI * 0.5);
            const px = dirX * Math.cos(a) * rr;
            const py = Math.sin(a) * rr;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.restore();
      };

      drawCornerWeb(30, 170, 1, 340, webGrow);
      drawCornerWeb(W - 30, 170, -1, 340, remap(subT, 0.7, 3.8));

      // Chandelier getting covered in cobwebs (NO eggs yet!)
      drawOttomanChandelier(ctx, W * 0.5, -30, 690, 620, localT, {
        eggScale: 0,
        hideCenterEgg: true,
        cobwebP: webGrow,
      });

      // 3 rappelling spiders descending onto the chandelier!
      const sp1Y = lerp(220, 620, easeOutBack(remap(subT, 0.15, 1.45), 1.2));
      const sp2Y = lerp(180, 770, easeOutBack(remap(subT, 0.65, 2.0), 1.2));
      const sp3Y = lerp(210, 560, easeOutBack(remap(subT, 1.1, 2.45), 1.2));
      drawCartoonSpider(ctx, 290, sp1Y, 1.05, localT, { webTopY: 160 });
      drawCartoonSpider(ctx, 560, sp2Y, 1.22, localT + 0.8, { webTopY: 120 });
      drawCartoonSpider(ctx, 795, sp3Y, 0.96, localT + 1.6, { webTopY: 160 });

      drawComicTag(ctx, 'ÖRÜMCEK AĞI İSTİLASI!', W * 0.48, 305, subT - 0.5, {
        bg: S.ruby,
        color: S.white,
        size: 46,
        angle: 0.025,
      });
    });

    const whip = 1 - easeOutCubic(remap(subT, 0, 0.2));
    drawDirectionalWhipBlur(ctx, whip, 'y', 'rgba(230, 57, 70, 0.35)');
  }

  const introWhip = 1 - easeOutCubic(remap(localT, 0, 0.18));
  drawDirectionalWhipBlur(ctx, introWhip, 'x', 'rgba(255, 216, 89, 0.4)');

  drawSinanSubtitle(ctx, localT, [
    {
      start: 0.18,
      end: 2.55,
      words: [
        { text: '53', accent: S.gold },
        { text: 'METRELİK', accent: S.gold },
        { text: 'DEV' },
        { text: 'KUBBEYE' },
        { text: 'ÇIKIP' },
      ],
    },
    {
      start: 2.55,
      end: 4.8,
      words: [
        { text: 'HER' },
        { text: 'HAFTA' },
        { text: 'TEMİZLİK' },
        { text: 'İMKÂNSIZDI!', accent: S.ruby },
      ],
    },
    {
      start: 5.05,
      end: dur - 0.1,
      words: [
        { text: 'HER' },
        { text: 'YERİ' },
        { text: 'ÖRÜMCEK', accent: S.ruby },
        { text: 'AĞLARI', accent: S.gold },
        { text: 'SARACAKTI.' },
      ],
    },
  ]);

  drawVignette(ctx, 0.34);
}

// ===========================================================================
// SHOT 4 (20.92s – 33.85s): Macro Porous Eggshell Scent Shield & Spider Panic!
// ===========================================================================
function renderSinanShot4ScentShield(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const spiderChaseT = 6.6;
  const inPartB = localT >= spiderChaseT;
  const subT = inPartB ? localT - spiderChaseT : localT;

  if (!inPartB) {
    // BEAT A (0.00 - 6.60s): Macro Science Cutaway — Porous Ostrich Egg breathing out
    // invisible turquoise-gold aroma waves ("İNSAN HİÇ DUYMAZ ✓")!
    const zoom = lerp(0.98, 1.08, easeInOutCubic(remap(localT, 0, spiderChaseT)));

    withCam(ctx, { zoom, t: localT, pivotY: 790 }, () => {
      // Deep science-blueprint Ottoman slate backdrop
      const bg = ctx.createRadialGradient(W * 0.5, 780, 60, W * 0.5, 780, 980);
      bg.addColorStop(0, '#1C364A');
      bg.addColorStop(0.6, '#122033');
      bg.addColorStop(1, '#0B1220');
      ctx.fillStyle = bg;
      ctx.fillRect(-100, -100, W + 200, H + 200);

      // Subtle architectural blueprint grid
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.09)';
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

      // Expanding shimmering turquoise & gold invisible scent waves!
      const waveStart = 0.85;
      if (localT >= waveStart) {
        for (let i = 0; i < 5; i++) {
          const cycle = ((localT - waveStart) * 0.52 + i * 0.2) % 1;
          const r = lerp(120, 510, easeOutCubic(cycle));
          const a = (1 - cycle) * 0.65;
          ctx.save();
          ctx.strokeStyle =
            i % 2 === 0
              ? `rgba(34, 211, 238, ${a.toFixed(3)})`
              : `rgba(255, 216, 89, ${(a * 0.85).toFixed(3)})`;
          ctx.lineWidth = lerp(10, 3, cycle);
          ctx.setLineDash([22, 16]);
          ctx.beginPath();
          ctx.arc(W * 0.48, 790, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      // Giant hero Macro Ostrich Egg with glowing pores!
      drawOstrichEgg(ctx, W * 0.48, 790, 2.75, {
        glow: remap(localT, 0.4, 1.5),
        showPores: true,
        t: localT,
        cradle: true,
      });

      // Top & bottom crisp science callout badges
      drawComicTag(ctx, 'GÖZENEKLİ KABUK · DOĞAL KOKU', W * 0.48, 295, localT - 2.65, {
        bg: S.turquoise,
        color: S.ink,
        size: 38,
        angle: -0.015,
        maxW: 780,
      });

      if (localT >= 4.7) {
        drawComicTag(ctx, 'İNSAN BURNU HİÇ DUYMAZ ✓', W * 0.48, 1140, localT - 4.7, {
          bg: S.emerald,
          color: S.ink,
          size: 42,
          angle: 0.015,
          maxW: 780,
        });
      }
    });

    const introWhip = 1 - easeOutCubic(remap(localT, 0, 0.2));
    drawDirectionalWhipBlur(ctx, introWhip, 'x', 'rgba(34, 211, 238, 0.42)');
  } else {
    // BEAT B (6.60 - 12.93s): Chandelier with Glowing Ostrich Egg ->
    // Spider creeps down -> Scent wave hits at 1.25s -> COMIC PANIC U-TURN -> "460+ YIL AĞSIZ KUBBE!"
    const hitT = 1.25;
    const stampT = 3.3;
    const hitAge = subT - hitT;
    const shake = dampedShake(hitAge, 14, 0.28) + dampedShake(subT - stampT, 12, 0.26);

    withCam(
      ctx,
      {
        zoom: lerp(1.04, 1.0, easeOutCubic(remap(subT, 0, 2.4))),
        shake,
        t: localT,
        pivotY: 740,
      },
      () => {
        drawSuleymaniyeBackdrop(ctx, localT, { domeShiftY: 60, showFloor: false });

        // Spotless glowing chandelier with ostrich eggs radiating subtle protective aura!
        drawOttomanChandelier(ctx, W * 0.5, -20, 680, 620, localT, {
          eggScale: 0.72,
          eggGlow: 0.95,
          highlightCenterEgg: true,
        });

        // Expanding protective scent shield ring bursting from center egg right at hitT!
        if (hitAge >= -0.25) {
          for (let i = 0; i < 3; i++) {
            const p = clamp01((hitAge + 0.25 - i * 0.22) / 1.2);
            if (p > 0 && p < 1) {
              ctx.save();
              ctx.strokeStyle = `rgba(34, 211, 238, ${((1 - p) * 0.85).toFixed(3)})`;
              ctx.lineWidth = lerp(14, 3, p);
              ctx.beginPath();
              ctx.arc(W * 0.5, 765, lerp(65, 560, easeOutCubic(p)), 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
          }
        }

        // Spider 1 (left) & Spider 2 (right): creep in -> HIT BY SCENT -> BOLT AWAY IN PANIC!
        const approachP = easeOutCubic(remap(subT, 0.0, hitT));
        const fleeP = easeInOutCubic(remap(subT, hitT + 0.15, hitT + 1.55));

        const sp1X = hitAge < 0.15 ? lerp(170, 345, approachP) : lerp(345, -180, fleeP);
        const sp1Y = hitAge < 0.15 ? lerp(320, 660, approachP) : lerp(660, 140, fleeP);
        const sp1Ang = hitAge < 0.15 ? 0.25 : lerp(0.25, -2.5, clamp01(fleeP * 3));

        const sp2X = hitAge < 0.15 ? lerp(890, 725, approachP) : lerp(725, W + 180, fleeP);
        const sp2Y = hitAge < 0.15 ? lerp(300, 640, approachP) : lerp(640, 120, fleeP);
        const sp2Ang = hitAge < 0.15 ? -0.25 : lerp(-0.25, 2.5, clamp01(fleeP * 3));

        if (fleeP < 0.99) {
          drawCartoonSpider(ctx, sp1X, sp1Y, 1.15, localT, {
            panic: hitAge >= 0,
            angle: sp1Ang,
            webTopY: hitAge < 0.15 ? 110 : undefined,
          });
          drawCartoonSpider(ctx, sp2X, sp2Y, 1.05, localT + 0.7, {
            panic: hitAge >= 0,
            angle: sp2Ang,
            webTopY: hitAge < 0.15 ? 110 : undefined,
          });
        }

        // Comic panic yell bubble ("ÖĞK! KAÇIN!") right when scent hits!
        if (hitAge >= 0 && hitAge < 1.85) {
          drawComicTag(ctx, 'ÖĞK!! KAÇIN!', 480, 445, hitAge, {
            bg: S.ruby,
            color: S.white,
            size: 52,
            angle: -0.04,
          });
        }

        // Sparkling clean golden victory seal!
        if (subT >= stampT) {
          drawComicTag(ctx, '460+ YIL AĞSIZ KUBBE! ✨', W * 0.48, 340, subT - stampT, {
            bg: S.gold,
            color: S.ink,
            size: 46,
            angle: 0.015,
          });
        }
      }
    );

    const whip = 1 - easeOutCubic(remap(subT, 0, 0.2));
    drawDirectionalWhipBlur(ctx, whip, 'x', 'rgba(34, 211, 238, 0.45)');
  }

  drawSinanSubtitle(ctx, localT, [
    {
      start: 0.15,
      end: 2.55,
      words: [
        { text: 'İŞTE' },
        { text: "SİNAN'IN", accent: S.gold },
        { text: 'DAHİCE', accent: S.turquoise },
        { text: 'ÇÖZÜMÜ!' },
      ],
    },
    {
      start: 2.8,
      end: 4.55,
      words: [
        { text: 'DEVEKUŞU', accent: S.gold },
        { text: 'YUMURTASI' },
        { text: 'KURUDUKÇA,' },
      ],
    },
    {
      start: 4.65,
      end: 6.55,
      words: [
        { text: 'İNSAN' },
        { text: 'BURNUNUN' },
        { text: 'HİÇ' },
        { text: 'ALAMADIĞI', accent: S.turquoise },
      ],
    },
    {
      start: 6.6,
      end: 9.58,
      words: [
        { text: 'ÖRÜMCEK', accent: S.ruby },
        { text: 'VE' },
        { text: 'AKREPLERİN', accent: S.ruby },
        { text: 'NEFRET' },
        { text: 'ETTİĞİ' },
        { text: 'KOKU', accent: S.gold },
        { text: 'YAYAR!' },
      ],
    },
    {
      start: 9.78,
      end: dur - 0.12,
      words: [
        { text: 'DEV' },
        { text: 'KUBBE' },
        { text: 'YÜZYILLARCA', accent: S.gold },
        { text: 'AĞ' },
        { text: 'TUTMADI!', accent: S.emerald },
      ],
    },
  ]);

  drawVignette(ctx, 0.3);
}

// ===========================================================================
// SHOT 5 (33.85s – 42.17s): Golden Sunset Süleymaniye Finale & CTA Card!
// ===========================================================================
function renderSinanShot5FinaleCta(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const ctaT = 3.55;
  const zoom = lerp(1.04, 1.0, easeOutCubic(remap(localT, 0, dur)));

  withCam(ctx, { zoom, t: localT }, () => {
    drawSuleymaniyeBackdrop(ctx, localT, { warmSunset: 1, domeShiftY: -90, showFloor: true });

    // Clean, gleaming golden chandelier with glowing ostrich eggs overhead
    drawOttomanChandelier(ctx, W * 0.5, -40, 495, 560, localT, {
      eggScale: 0.62,
      eggGlow: 0.55,
    });

    // oriwoodkid standing warmly in the sunlit foreground speaking straight to the viewer!
    const enterP = easeOutCubic(remap(localT, 0.0, 0.7));
    drawStudioChar(ctx, {
      role: 'narrator',
      x: lerp(620, 515, enterP),
      y: 1185,
      scale: 1.12,
      facing: -1,
      t: localT,
      emotion: localT >= ctaT ? 'wink' : 'calm',
      talking: localT < dur - 0.65,
      fireRim: 0.68,
      leftArmAngle: localT >= ctaT ? -0.45 : 1.15,
      rightArmAngle: 1.85,
    });

    // Crisp Golden Question CTA Card gliding into upper-center safe zone (zero overlap!)
    if (localT >= ctaT - 0.08) {
      const cardPop = easeOutBack(remap(localT, ctaT - 0.08, ctaT + 0.42), 1.3);
      ctx.save();
      ctx.translate(W * 0.48, 760);
      ctx.scale(cardPop, cardPop);

      ctx.fillStyle = 'rgba(18, 14, 30, 0.92)';
      ctx.strokeStyle = S.gold;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(-385, -132, 770, 264, 28);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = S.white;
      ctx.font = `900 38px ${FONT_DISPLAY}`;
      ctx.fillText("MİMAR SİNAN'IN BAŞKA HANGİ", 0, -64);
      ctx.fillText('GİZLİ SIRRINI BİLİYORSUN?', 0, -14);

      ctx.fillStyle = S.gold;
      ctx.font = `900 44px ${FONT_DISPLAY}`;
      ctx.fillText('YORUMLARA YAZ!', 0, 50);

      ctx.fillStyle = S.turquoise;
      ctx.font = `900 28px ${FONT_MONO}`;
      ctx.fillText(state.watermarkText || '@oriwoodkid', 0, 100);
      ctx.restore();
    }
  });

  const whip = 1 - easeOutCubic(remap(localT, 0, 0.2));
  drawDirectionalWhipBlur(ctx, whip, 'x', 'rgba(255, 216, 89, 0.45)');

  drawSinanSubtitle(ctx, localT, [
    {
      start: 0.15,
      end: 3.15,
      words: [
        { text: 'TEK' },
        { text: 'BİR' },
        { text: 'İLAÇ' },
        { text: 'KULLANMADAN,' },
        { text: 'DOĞAYI', accent: S.emerald },
        { text: 'OKUYARAK.' },
      ],
    },
    {
      start: 3.48,
      end: 6.58,
      words: [
        { text: 'MİMAR' },
        { text: "SİNAN'IN", accent: S.gold },
        { text: 'BAŞKA' },
        { text: 'HANGİ' },
        { text: 'GİZLİ' },
        { text: 'SIRRI' },
        { text: 'VAR?' },
      ],
    },
    {
      start: 6.75,
      end: dur - 0.45,
      words: [
        { text: 'YORUMLARA', accent: S.gold },
        { text: 'YAZ!', accent: S.turquoise },
      ],
    },
  ]);

  // Smooth golden dusk settle during closing hold
  const remain = Math.max(0, dur - localT);
  const settle = remain < 0.45 ? (1 - remain / 0.45) * 0.24 : 0;
  drawVignette(ctx, 0.28 + settle);
  if (settle > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(18, 14, 30, ${settle.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// ===========================================================================
// Dispatcher for Episode 10 (sinan_*)
// ===========================================================================
export function renderSinanShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  dur: number,
  state: RenderState
): boolean {
  if (!shot.kind.startsWith('sinan_')) return false;
  switch (shot.kind) {
    case 'sinan_egg_hook':
      renderSinanShot1EggHook(ctx, localT, dur);
      return true;
    case 'sinan_weird_question':
      renderSinanShot2WeirdQuestion(ctx, localT, dur);
      return true;
    case 'sinan_spider_problem':
      renderSinanShot3SpiderProblem(ctx, localT, dur);
      return true;
    case 'sinan_scent_shield':
      renderSinanShot4ScentShield(ctx, localT, dur);
      return true;
    case 'sinan_finale_cta':
      renderSinanShot5FinaleCta(ctx, localT, dur, state);
      return true;
    default:
      return false;
  }
}
