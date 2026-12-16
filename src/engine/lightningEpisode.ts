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
import { drawStudioChar } from './oilfireEpisode';

/**
 * BÖLÜM 13 (EDİTORİAL BİLİM + MİZAH · 37.30 SN · ORHAN + MERT):
 * "Yıldırım Çarparsa Vücuduna Ne Olur? (%90'ı Neden Hayatta Kalıyor!)"
 *
 * - 0.0 sn şok kancası: Şimşek çakması + kamera sarsıntısı + dev "%90 HAYATTA KALIYOR!" mührü
 * - 5.500°C Güneş vs 30.000°C Yıldırım görsel sıcaklık düellosu
 * - İmza 9/10 X-Ray Fizik Sahnesi: 0.001 sn donan kronometre + derinin dışından akan Flashover arkı
 * - Canlı büyüyen fraktal Lichtenberg şimşek ağacı makro lens sahnesi
 * - Komik "Tek Ağaç Altına Girme!" finali + kesintisiz canlı kapanış yorum kartı!
 */

const W = VIDEO_WIDTH;
const H = VIDEO_HEIGHT;

const L = {
  ink: '#151824',
  white: '#FFFFFF',
  cream: '#F7EFE0',
  skyTop: '#141D36',
  skyMid: '#24355C',
  skyHorizon: '#3B5482',
  cloudDark: '#1C2847',
  cloudMid: '#2E416E',
  grassTop: '#3B6E52',
  grassBot: '#244A38',
  boltCore: '#FFFFFF',
  boltGlow: '#5CE6FF',
  boltGold: '#FFE05C',
  sunHot: '#FF9829',
  sunCore: '#FFE066',
  xrayBgTop: '#0E1B2E',
  xrayBgBot: '#152C48',
  xrayGrid: 'rgba(92, 230, 255, 0.11)',
  coral: '#F05356',
  coralSoft: '#FF8585',
  mint: '#3CD98F',
  skinWarm: '#F4C9A5',
  skinShade: '#DFAC85',
  umbrellaYellow: '#FFD447',
} as const;

interface SubtitleCue {
  start: number;
  end: number;
  lines: string[][];
}

// ---------------------------------------------------------------------------
// Clean Editorial Word-by-Word Subtitle Box (100% synced to mastered audio!)
// ---------------------------------------------------------------------------
function drawEditorialSubtitle(
  ctx: CanvasRenderingContext2D,
  t: number,
  cues: SubtitleCue[],
  baseY = 1525
) {
  const active = cues.find((c) => t >= c.start && t <= c.end);
  if (!active) return;

  const age = t - active.start;
  const dur = Math.max(0.25, active.end - active.start);
  const fadeIn = easeOutCubic(remap(age, 0, 0.12));
  const fadeOut = 1 - easeOutCubic(remap(t, active.end - 0.12, active.end));
  const alpha = clamp01(Math.min(fadeIn, fadeOut));
  if (alpha <= 0.01) return;

  const flatWords = active.lines.flat();
  const totalWords = Math.max(1, flatWords.length);
  const progress = clamp01(age / Math.max(0.18, dur * 0.92));
  const activeIdx = Math.min(totalWords - 1, Math.floor(progress * totalWords));

  const fontSize = 44;
  const lineHeight = 58;
  const spaceW = 14;
  const maxBoxW = 870;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 ${fontSize}px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  let scale = 1;
  const lineWidths = active.lines.map((words) => {
    const wSum = words.reduce((acc, w) => acc + ctx.measureText(w).width, 0);
    return wSum + Math.max(0, words.length - 1) * spaceW;
  });
  const widest = Math.max(...lineWidths, 120);
  if (widest > maxBoxW - 64) {
    scale = (maxBoxW - 64) / widest;
  }

  const boxW = Math.min(maxBoxW, Math.max(320, widest * scale + 72));
  const boxH = active.lines.length * lineHeight * scale + 44;
  const boxX = (W - boxW) / 2;
  const boxY = baseY - boxH / 2;

  ctx.fillStyle = 'rgba(6, 10, 22, 0.42)';
  ctx.beginPath();
  ctx.roundRect(boxX + 3, boxY + 8, boxW, boxH, 24);
  ctx.fill();

  ctx.fillStyle = 'rgba(16, 22, 38, 0.90)';
  ctx.strokeStyle = 'rgba(92, 230, 255, 0.24)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(W / 2, baseY);
  ctx.scale(scale, scale);

  let globalWordIdx = 0;
  const startY = -((active.lines.length - 1) * lineHeight) / 2;

  active.lines.forEach((words, li) => {
    const lw = lineWidths[li];
    let curX = -lw / 2;
    const cy = startY + li * lineHeight;

    words.forEach((word) => {
      const ww = ctx.measureText(word).width;
      const isCurrent = globalWordIdx === activeIdx;
      const isPast = globalWordIdx < activeIdx;

      ctx.fillStyle = isCurrent
        ? L.boltGold
        : isPast
        ? 'rgba(255, 255, 255, 0.98)'
        : 'rgba(225, 236, 248, 0.72)';

      if (isCurrent) {
        ctx.save();
        ctx.translate(curX + ww / 2, cy);
        ctx.scale(1.06, 1.06);
        ctx.textAlign = 'center';
        ctx.fillText(word, 0, 0);
        ctx.restore();
      } else {
        ctx.fillText(word, curX, cy);
      }

      curX += ww + spaceW;
      globalWordIdx++;
    });
  });

  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Shared Visual Helpers: Damped Shake, Storm Sky, Rain, Forked Lightning Bolt
// ---------------------------------------------------------------------------
function shakeOffset(age: number, amp = 22, dur = 0.36): { dx: number; dy: number } {
  if (age < 0 || age > dur) return { dx: 0, dy: 0 };
  const d = Math.pow(1 - age / dur, 2);
  return {
    dx: Math.sin(age * 74) * amp * d,
    dy: Math.cos(age * 59) * amp * 0.72 * d,
  };
}

function drawStormBackdrop(ctx: CanvasRenderingContext2D, t: number, flash = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  sky.addColorStop(0, L.skyTop);
  sky.addColorStop(0.55, L.skyMid);
  sky.addColorStop(1, L.skyHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  if (flash > 0.01) {
    ctx.fillStyle = `rgba(205, 245, 255, ${(flash * 0.42).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Rolling layered storm clouds across top
  const drift = Math.sin(t * 0.65) * 18;
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const cx = i * 215 - 30 + drift * (i % 2 === 0 ? 1 : -0.7);
    const cy = 195 + (i % 2) * 48;
    ctx.fillStyle = i % 2 === 0 ? L.cloudDark : L.cloudMid;
    ctx.beginPath();
    ctx.arc(cx, cy, 145, 0, Math.PI * 2);
    ctx.arc(cx + 95, cy - 22, 118, 0, Math.PI * 2);
    ctx.arc(cx - 85, cy + 16, 108, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Rolling dusk hills & park ground
  ctx.fillStyle = '#2A4E44';
  ctx.beginPath();
  ctx.moveTo(0, 1230);
  ctx.quadraticCurveTo(320, 1145, 650, 1215);
  ctx.quadraticCurveTo(890, 1265, W, 1190);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  const ground = ctx.createLinearGradient(0, 1230, 0, H);
  ground.addColorStop(0, L.grassTop);
  ground.addColorStop(1, L.grassBot);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 1260, W, H - 1260);

  // Subtle wet grass horizon edge
  ctx.strokeStyle = 'rgba(20, 32, 34, 0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 1260);
  ctx.lineTo(W, 1260);
  ctx.stroke();
}

function drawRainStreaks(ctx: CanvasRenderingContext2D, t: number, count = 42, intensity = 1) {
  ctx.save();
  ctx.strokeStyle = `rgba(185, 232, 255, ${(0.34 * intensity).toFixed(3)})`;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const seed = i * 97.3;
    const speed = 1250 + (i % 5) * 190;
    const y = ((t * speed + seed * 37) % (H + 220)) - 110;
    const x = ((i * 63.7 - t * 210) % (W + 160) + (W + 160)) % (W + 160) - 80;
    const len = 34 + (i % 4) * 14;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * 0.22, y + len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLightningBolt(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  progress: number,
  alpha = 1,
  seed = 1,
  thickness = 12
) {
  if (progress <= 0.01 || alpha <= 0.01) return;

  const steps = 11;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    if (u > progress) break;
    const jitter = i === 0 || i === steps ? 0 : Math.sin(i * 4.7 + seed * 11.3) * 58;
    pts.push([lerp(x0, x1, u) + jitter, lerp(y0, y1, u)]);
  }
  if (pts.length < 2) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Outer electric cyan aura
  ctx.shadowColor = L.boltGlow;
  ctx.shadowBlur = 38;
  ctx.strokeStyle = L.boltGlow;
  ctx.lineWidth = thickness * 2.1;
  ctx.beginPath();
  pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.stroke();

  // Golden inner halo
  ctx.shadowBlur = 16;
  ctx.strokeStyle = L.boltGold;
  ctx.lineWidth = thickness * 1.15;
  ctx.stroke();

  // Blazing white core
  ctx.shadowBlur = 0;
  ctx.strokeStyle = L.boltCore;
  ctx.lineWidth = thickness * 0.55;
  ctx.stroke();

  // Secondary forks shooting off main trunk
  if (pts.length > 5) {
    for (const forkIdx of [3, 6]) {
      if (forkIdx >= pts.length) continue;
      const [fx, fy] = pts[forkIdx];
      const dir = forkIdx === 3 ? -1 : 1;
      ctx.strokeStyle = L.boltGlow;
      ctx.lineWidth = thickness * 0.7;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + dir * 68, fy + 85);
      ctx.lineTo(fx + dir * 118, fy + 155);
      ctx.stroke();

      ctx.strokeStyle = L.white;
      ctx.lineWidth = thickness * 0.3;
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawBadgeStamp(
  ctx: CanvasRenderingContext2D,
  kicker: string,
  bigText: string,
  cx: number,
  cy: number,
  age: number,
  bg: string = L.boltGold,
  fg: string = L.ink
) {
  if (age < 0) return;
  const pop = easeOutBack(remap(age, 0, 0.24));
  const alpha = easeOutCubic(remap(age, 0, 0.12));

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  ctx.rotate(-0.03);

  ctx.font = `900 66px ${FONT_DISPLAY}`;
  const textW = ctx.measureText(bigText).width;
  const boxW = Math.min(920, Math.max(460, textW + 96));
  const boxH = kicker ? 148 : 108;

  // Hard editorial drop shadow
  ctx.fillStyle = L.ink;
  ctx.beginPath();
  ctx.roundRect(-boxW / 2 + 8, -boxH / 2 + 10, boxW, boxH, 24);
  ctx.fill();

  // Card body
  ctx.fillStyle = bg;
  ctx.strokeStyle = L.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (kicker) {
    ctx.font = `800 26px ${FONT_MONO}`;
    ctx.fillStyle = fg === L.ink ? 'rgba(21,24,36,0.78)' : 'rgba(255,255,255,0.85)';
    ctx.fillText(kicker, 0, -34);
  }
  ctx.font = `900 62px ${FONT_DISPLAY}`;
  ctx.fillStyle = fg;
  ctx.fillText(bigText, 0, kicker ? 22 : 2);
  ctx.restore();
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  cx: number,
  cy: number,
  age: number,
  tailDir: 'left' | 'right' = 'left'
) {
  if (age < 0) return;
  const pop = easeOutBack(remap(age, 0, 0.22));
  const alpha = easeOutCubic(remap(age, 0, 0.1));

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);

  ctx.font = `800 38px ${FONT_DISPLAY}`;
  const widest = Math.max(...lines.map((ln) => ctx.measureText(ln).width), 160);
  const bw = Math.min(540, widest + 66);
  const bh = lines.length * 48 + 40;

  ctx.fillStyle = 'rgba(12, 16, 28, 0.35)';
  ctx.beginPath();
  ctx.roundRect(-bw / 2 + 5, -bh / 2 + 8, bw, bh, 22);
  ctx.fill();

  ctx.fillStyle = L.cream;
  ctx.strokeStyle = L.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 22);
  ctx.fill();
  ctx.stroke();

  // Bubble pointer tail
  const tx = tailDir === 'left' ? -bw * 0.25 : bw * 0.25;
  ctx.beginPath();
  ctx.moveTo(tx - 16, bh / 2 - 2);
  ctx.lineTo(tx + (tailDir === 'left' ? -24 : 24), bh / 2 + 28);
  ctx.lineTo(tx + 16, bh / 2 - 2);
  ctx.closePath();
  ctx.fillStyle = L.cream;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = L.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const sy = -((lines.length - 1) * 48) / 2;
  lines.forEach((ln, i) => ctx.fillText(ln, 0, sy + i * 48));
  ctx.restore();
}

// ---------------------------------------------------------------------------
// SHOT 1 (0.00 -> 4.10s): 0.0s Shock Lightning Strike + "%90 HAYATTA KALIYOR!"
// ---------------------------------------------------------------------------
function renderShot1Hook(ctx: CanvasRenderingContext2D, localT: number, absT: number) {
  const strikeAge = localT - 0.12;
  const flash = strikeAge >= 0 && strikeAge < 0.35 ? Math.pow(1 - strikeAge / 0.35, 2) : 0;
  const shake = shakeOffset(strikeAge, 26, 0.42);
  const zoom = lerp(1.0, 1.06, easeOutCubic(localT / 4.1));

  ctx.save();
  ctx.translate(W / 2 + shake.dx, H / 2 + shake.dy);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -H / 2);

  drawStormBackdrop(ctx, absT, flash);
  drawRainStreaks(ctx, absT, 44, 1);

  // Blazing forked lightning strike right next to Mert!
  const boltProg = clamp01(remap(localT, 0.06, 0.2));
  const boltAlpha =
    localT < 0.65
      ? 1
      : localT < 0.95
      ? lerp(1, 0.25, (localT - 0.65) / 0.3)
      : Math.sin(absT * 24) > 0.65
      ? 0.55
      : 0;
  drawLightningBolt(ctx, 560, 180, 625, 1285, boltProg, boltAlpha, 3, 14);

  // Impact ground scorch & electric burst sparks
  if (strikeAge > 0 && strikeAge < 1.1) {
    const sp = easeOutCubic(strikeAge / 1.1);
    ctx.save();
    ctx.globalAlpha = 1 - sp;
    ctx.strokeStyle = L.boltGlow;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(625, 1285, 45 + sp * 170, 16 + sp * 45, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Orhan (calm & confident on left)
  drawStudioChar(ctx, {
    role: 'narrator',
    x: 270,
    y: 1030,
    scale: 1.02,
    facing: 1,
    t: absT,
    emotion: localT > 1.7 ? 'determined' : 'calm',
    talking: localT < 3.95,
    leftArmAngle: 1.8,
    rightArmAngle: localT > 1.7 ? -0.65 : 1.1,
  });

  // Mert leaping back in shock on right!
  const jumpY = strikeAge > 0 && strikeAge < 0.55 ? -Math.sin((strikeAge / 0.55) * Math.PI) * 95 : 0;
  drawStudioChar(ctx, {
    role: 'mert',
    x: 790,
    y: 1035 + jumpY,
    scale: 1.0,
    facing: -1,
    t: absT,
    emotion: strikeAge > 0 ? 'shock' : 'calm',
    talking: false,
    leftArmAngle: strikeAge > 0 ? -1.4 : 1.7,
    rightArmAngle: strikeAge > 0 ? -1.3 : 1.4,
  });

  // Hero Stat Stamp pops right on "yaklaşık yüzde doksanı" (1.65s)!
  drawBadgeStamp(
    ctx,
    'YILDIRIM ÇARPANLARIN',
    '%90’I HAYATTA KALIYOR!',
    W / 2,
    470,
    localT - 1.55,
    L.boltGold,
    L.ink
  );

  ctx.restore();

  drawVignette(ctx, 0.34);
  drawEditorialSubtitle(ctx, absT, [
    {
      start: 0.0,
      end: 2.35,
      lines: [
        ['Yıldırım', 'çarpan', 'insanların'],
        ['yaklaşık', '%90’ı'],
      ],
    },
    {
      start: 2.35,
      end: 4.05,
      lines: [['aslında', 'hayatta', 'kalıyor!']],
    },
  ]);
}

// ---------------------------------------------------------------------------
// SHOT 2 (4.10 -> 7.50s): Mert Shocked + Sun (5.500°C) vs Lightning (30.000°C)!
// ---------------------------------------------------------------------------
function renderShot2SunReact(ctx: CanvasRenderingContext2D, localT: number, absT: number) {
  const punchZoom = lerp(1.12, 1.02, easeOutCubic(remap(localT, 0, 0.35)));

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(punchZoom, punchZoom);
  ctx.translate(-W / 2, -H / 2);

  // Split dramatic dusk-sky backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1B1C38');
  bg.addColorStop(0.55, '#2A2D54');
  bg.addColorStop(1, '#1A2438');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Comic radial shock lines behind upper comparison card
  ctx.save();
  ctx.translate(W / 2, 540);
  ctx.strokeStyle = 'rgba(255, 224, 92, 0.09)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + absT * 0.25;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 160, Math.sin(a) * 160);
    ctx.lineTo(Math.cos(a) * 650, Math.sin(a) * 650);
    ctx.stroke();
  }
  ctx.restore();

  // Blazing Sun Emblem on upper-left ("5.500°C GÜNEŞ")
  const sunPop = easeOutBack(remap(localT, 0.75, 1.15));
  if (sunPop > 0.01) {
    ctx.save();
    ctx.translate(310, 520);
    ctx.scale(sunPop, sunPop);

    // Sun glow & rotating rays
    const sg = ctx.createRadialGradient(0, 0, 40, 0, 0, 210);
    sg.addColorStop(0, 'rgba(255, 214, 70, 0.85)');
    sg.addColorStop(0.6, 'rgba(255, 130, 36, 0.35)');
    sg.addColorStop(1, 'rgba(255, 130, 36, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, 210, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = L.sunHot;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + absT * 0.7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 105, Math.sin(a) * 105);
      ctx.lineTo(Math.cos(a) * 142, Math.sin(a) * 142);
      ctx.stroke();
    }

    ctx.fillStyle = L.sunCore;
    ctx.strokeStyle = L.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Label pill beneath sun
    ctx.fillStyle = L.ink;
    ctx.beginPath();
    ctx.roundRect(-135, 128, 270, 62, 16);
    ctx.fill();
    ctx.fillStyle = L.sunCore;
    ctx.font = `900 32px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GÜNEŞ ~5.500°C', 0, 159);
    ctx.restore();
  }

  // Electric Lightning Challenger on upper-right ("? °C YILDIRIM")
  const boltCardPop = easeOutBack(remap(localT, 1.35, 1.75));
  if (boltCardPop > 0.01) {
    ctx.save();
    ctx.translate(770, 520);
    ctx.scale(boltCardPop, boltCardPop);

    drawLightningBolt(ctx, 18, -145, -18, 105, 1, 1, 8, 12);

    ctx.fillStyle = L.ink;
    ctx.beginPath();
    ctx.roundRect(-142, 128, 284, 62, 16);
    ctx.fill();
    ctx.fillStyle = L.boltGlow;
    ctx.font = `900 32px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('YILDIRIM > ???', 0, 159);
    ctx.restore();
  }

  // VS badge in center
  if (boltCardPop > 0.01) {
    ctx.save();
    ctx.translate(W / 2, 520);
    ctx.scale(boltCardPop, boltCardPop);
    ctx.fillStyle = L.coral;
    ctx.strokeStyle = L.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = L.white;
    ctx.font = `900 38px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VS', 0, 2);
    ctx.restore();
  }

  // Close-up wide-eyed Mert asking in disbelief!
  drawStudioChar(ctx, {
    role: 'mert',
    x: W / 2,
    y: 1095,
    scale: 1.32,
    facing: -1,
    t: absT,
    emotion: localT < 0.75 ? 'shock' : 'asking',
    talking: localT > 0.02 && localT < 3.28,
    leftArmAngle: -1.1 + Math.sin(absT * 7) * 0.18,
    rightArmAngle: -0.95 - Math.sin(absT * 7) * 0.14,
  });

  // Cute puff of cartoon smoke rising off Mert's head after the near-miss
  ctx.save();
  ctx.fillStyle = 'rgba(220, 232, 248, 0.45)';
  for (let i = 0; i < 3; i++) {
    const p = (absT * 0.9 + i * 0.33) % 1;
    ctx.globalAlpha = (1 - p) * 0.48;
    ctx.beginPath();
    ctx.arc(W / 2 + Math.sin(p * 6 + i) * 24, 835 - p * 120, 16 + p * 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawSpeechBubble(ctx, ['Güneşten bile', 'sıcak değil mi?!'], 270, 910, localT - 0.15, 'right');

  ctx.restore();

  drawVignette(ctx, 0.3);
  drawEditorialSubtitle(ctx, absT, [
    {
      start: 4.1,
      end: 5.1,
      lines: [['Ne?!']],
    },
    {
      start: 5.1,
      end: 7.48,
      lines: [
        ['Yıldırım', 'güneşin', 'yüzeyinden'],
        ['bile', 'sıcak', 'değil', 'mi?'],
      ],
    },
  ]);
}

// ---------------------------------------------------------------------------
// SHOT 3 (7.50 -> 19.75s): SIGNATURE 9/10 VISUAL PHYSICS X-RAY SCENE!
// Phase A: 30.000°C Thermometer | Phase B: 0.001 sn Stopwatch Freeze | Phase C: Flashover Skin Arc!
// ---------------------------------------------------------------------------
function renderShot3FlashoverXray(ctx: CanvasRenderingContext2D, localT: number, absT: number) {
  // Crisp X-Ray Blueprint Lab background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, L.xrayBgTop);
  bg.addColorStop(1, L.xrayBgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural blueprint grid
  ctx.strokeStyle = L.xrayGrid;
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

  // Top section header tag (switches cleanly by phase!)
  const headerText =
    localT < 3.55
      ? '⚡ KANAL SICAKLIĞI · 30.000°C'
      : localT < 7.15
      ? '⏱ TEMAS SÜRESİ · SANİYENİN BİNDE BİRİ'
      : '🛡 YÜZEYDEN AKMA · FLASHOVER ETKİSİ';
  ctx.save();
  ctx.fillStyle = 'rgba(12, 22, 40, 0.85)';
  ctx.strokeStyle = L.boltGlow;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(140, 215, W - 280, 74, 20);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = L.boltGlow;
  ctx.font = `900 32px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(headerText, W / 2, 253);
  ctx.restore();

  // ---- PHASE A (0.0 -> 3.55s / abs 7.50 -> 11.05s): 30.000°C THERMOMETER BLAST ----
  if (localT < 3.7) {
    const fadeOut = 1 - easeOutCubic(remap(localT, 3.3, 3.7));
    const fillProg = easeOutCubic(remap(localT, 0.45, 2.35));
    const tempVal = Math.round(lerp(500, 30000, fillProg));

    ctx.save();
    ctx.globalAlpha = fadeOut;

    // Thermometer body on left-center
    const tx = 310;
    const topY = 420;
    const botY = 1140;
    const tubeW = 74;

    ctx.fillStyle = '#0B1324';
    ctx.strokeStyle = L.white;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(tx - tubeW / 2, topY, tubeW, botY - topY, 37);
    ctx.fill();
    ctx.stroke();

    // Rising mercury bar (gold -> blazing coral-white!)
    const mercH = lerp(60, botY - topY - 24, fillProg);
    const mg = ctx.createLinearGradient(0, botY, 0, topY);
    mg.addColorStop(0, L.sunHot);
    mg.addColorStop(0.5, L.coral);
    mg.addColorStop(1, L.boltGlow);
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.roundRect(tx - tubeW / 2 + 11, botY - mercH - 12, tubeW - 22, mercH, 26);
    ctx.fill();

    // Bulb
    ctx.fillStyle = L.sunHot;
    ctx.strokeStyle = L.white;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(tx, botY + 26, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sun reference tick at 5.500°C (~18% up)
    const sunY = botY - (botY - topY) * 0.22;
    ctx.strokeStyle = L.boltGold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tx + 46, sunY);
    ctx.lineTo(tx + 125, sunY);
    ctx.stroke();
    ctx.fillStyle = L.boltGold;
    ctx.font = `800 30px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('☀ Güneş 5.500°C', tx + 138, sunY + 8);

    // Big live digital readout on right!
    ctx.fillStyle = L.white;
    ctx.font = `900 102px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${tempVal.toLocaleString('tr-TR')}°C`, 685, 650);

    ctx.fillStyle = L.boltGlow;
    ctx.font = `800 36px ${FONT_DISPLAY}`;
    ctx.fillText('GÜNEŞTEN ~5 KAT SICAK!', 685, 742);

    // Crackling lightning arc beside thermometer when maxed out
    if (fillProg > 0.72) {
      drawLightningBolt(ctx, 685, 810, 685, 1180, (fillProg - 0.72) / 0.28, 0.9, Math.floor(absT * 10), 10);
    }

    ctx.restore();
  }

  // ---- PHASE B (3.55 -> 7.25s / abs 11.05 -> 14.75s): 0.001 sn STOPWATCH FREEZE ----
  if (localT >= 3.4 && localT < 7.35) {
    const alphaIn = easeOutCubic(remap(localT, 3.4, 3.75));
    const alphaOut = 1 - easeOutCubic(remap(localT, 7.0, 7.35));
    const freezeAge = localT - 5.15; // freezes right on "binde biri kadar kısa sürede!"

    ctx.save();
    ctx.globalAlpha = Math.min(alphaIn, alphaOut);

    const cx = W / 2;
    const cy = 780;
    const r = 275;

    // Outer neon ring
    ctx.fillStyle = '#0D192E';
    ctx.strokeStyle = freezeAge >= 0 ? L.boltGold : L.boltGlow;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stopwatch top plunger button
    ctx.fillStyle = freezeAge >= 0 ? L.boltGold : L.boltGlow;
    ctx.beginPath();
    ctx.roundRect(cx - 46, cy - r - 48, 92, 42, 12);
    ctx.fill();

    // Dial ticks
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
      const inner = i % 6 === 0 ? r - 38 : r - 22;
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = i % 6 === 0 ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10));
      ctx.stroke();
    }

    // Fast spinning hand -> snaps frozen!
    const handAngle =
      freezeAge < 0 ? (localT - 3.4) * 14 - Math.PI / 2 : -Math.PI / 2 + 0.08;
    ctx.strokeStyle = L.coral;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(handAngle) * (r - 58), cy + Math.sin(handAngle) * (r - 58));
    ctx.stroke();

    // Center digital badge
    const displayNum =
      freezeAge < 0
        ? `0.00${1 + (Math.floor(localT * 30) % 9)}`
        : '0.001';
    ctx.fillStyle = '#08101E';
    ctx.strokeStyle = freezeAge >= 0 ? L.boltGold : L.boltGlow;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(cx - 210, cy - 68, 420, 136, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = freezeAge >= 0 ? L.boltGold : L.white;
    ctx.font = `900 88px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${displayNum} sn`, cx, cy + 4);

    // Freeze shock caption underneath
    if (freezeAge >= 0) {
      drawBadgeStamp(
        ctx,
        'GÖZ KIRPMADAN 300 KAT HIZLI',
        '1 MİLİSANİYE!',
        cx,
        1185,
        freezeAge,
        L.boltGlow,
        L.ink
      );
    }

    ctx.restore();
  }

  // ---- PHASE C (7.10 -> 12.25s / abs 14.60 -> 19.75s): HERO X-RAY FLASHOVER DIAGRAM! ----
  if (localT >= 7.05) {
    const pIn = easeOutCubic(remap(localT, 7.05, 7.5));
    const flowProg = easeInOutCubic(remap(localT, 7.55, 11.4));

    ctx.save();
    ctx.globalAlpha = pIn;

    const cx = W / 2;
    const headY = 500;

    // 1. Clean X-Ray Body Silhouette (Head, Torso, Arms, Legs)
    ctx.fillStyle = 'rgba(30, 62, 98, 0.65)';
    ctx.strokeStyle = 'rgba(130, 225, 255, 0.72)';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';

    // Head
    ctx.beginPath();
    ctx.arc(cx, headY, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Torso + Shoulders
    ctx.beginPath();
    ctx.roundRect(cx - 122, headY + 96, 244, 340, 74);
    ctx.fill();
    ctx.stroke();

    // Arms
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(cx + side * 140 - 26, headY + 120, 52, 275, 26);
      ctx.fill();
      ctx.stroke();
    }

    // Legs
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(cx + side * 56 - 34, headY + 444, 68, 290, 30);
      ctx.fill();
      ctx.stroke();
    }

    // 2. Calm Beating Heart & Safe Shield INSIDE chest ("ORGANLAR GÜVENDE ✓")
    const beat = 1 + Math.pow(Math.max(0, Math.sin(absT * 7.2)), 6) * 0.14;
    ctx.save();
    ctx.translate(cx + 16, headY + 235);
    ctx.scale(beat, beat);

    // Safe mint aura ring around chest organs
    ctx.strokeStyle = 'rgba(60, 217, 143, 0.7)';
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crisp vector heart
    ctx.fillStyle = L.coral;
    ctx.strokeStyle = L.white;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.bezierCurveTo(-50, -6, -42, -48, 0, -20);
    ctx.bezierCurveTo(42, -48, 50, -6, 0, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Safe organs callout tag on left
    ctx.save();
    ctx.fillStyle = 'rgba(18, 42, 36, 0.92)';
    ctx.strokeStyle = L.mint;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(72, 680, 295, 92, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = L.mint;
    ctx.font = `900 28px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('✓ ORGANLAR', 219, 716);
    ctx.fillStyle = L.white;
    ctx.font = `800 26px ${FONT_MONO}`;
    ctx.fillText('AKIM GİRMİYOR', 219, 750);
    ctx.restore();

    // 3. BLAZING FLASHOVER SKIN-SURFACE ARC curving STRICTLY OUTSIDE the skin to ground!
    const arcPts: Array<[number, number]> = [
      [cx + 6, 305],
      [cx + 76, 420],
      [cx + 114, 515],
      [cx + 185, 625],
      [cx + 196, 780],
      [cx + 168, 925],
      [cx + 112, 1075],
      [cx + 106, 1255],
    ];

    const maxSeg = Math.max(1, Math.floor(flowProg * (arcPts.length - 1)));
    ctx.save();
    ctx.shadowColor = L.boltGlow;
    ctx.shadowBlur = 32;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const traceArc = () => {
      ctx.beginPath();
      for (let i = 0; i <= maxSeg; i++) {
        const [px, py] = arcPts[i];
        const jit = Math.sin(absT * 32 + i * 3.1) * 8;
        if (i === 0) ctx.moveTo(px + jit, py);
        else ctx.lineTo(px + jit, py);
      }
    };

    ctx.strokeStyle = L.boltGlow;
    ctx.lineWidth = 22;
    traceArc();
    ctx.stroke();

    ctx.strokeStyle = L.boltGold;
    ctx.lineWidth = 11;
    traceArc();
    ctx.stroke();

    ctx.strokeStyle = L.white;
    ctx.lineWidth = 5;
    traceArc();
    ctx.stroke();

    // Animated traveling bright energy pulses sliding down the outer skin path!
    for (let k = 0; k < 3; k++) {
      const pu = (absT * 1.45 + k * 0.33) % 1;
      if (pu > flowProg) continue;
      const segF = pu * (arcPts.length - 1);
      const si = Math.min(arcPts.length - 2, Math.floor(segF));
      const frac = segF - si;
      const ex = lerp(arcPts[si][0], arcPts[si + 1][0], frac);
      const ey = lerp(arcPts[si][1], arcPts[si + 1][1], frac);
      ctx.fillStyle = L.boltGold;
      ctx.beginPath();
      ctx.arc(ex, ey, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Right callout tag ("NEMLİ DERİ YÜZEYİNDEN TOPRAĞA")
    ctx.save();
    ctx.fillStyle = 'rgba(12, 26, 46, 0.92)';
    ctx.strokeStyle = L.boltGold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(720, 680, 308, 92, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = L.boltGold;
    ctx.font = `900 27px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('⚡ DIŞ YÜZEYDEN', 874, 716);
    ctx.fillStyle = L.white;
    ctx.font = `800 25px ${FONT_MONO}`;
    ctx.fillText('TOPRAĞA KAYAR', 874, 750);
    ctx.restore();

    // Glowing Ground Discharge Plate at Feet!
    const groundHit = clamp01(remap(flowProg, 0.8, 1.0));
    ctx.strokeStyle = groundHit > 0.1 ? L.boltGold : 'rgba(130, 225, 255, 0.45)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 260, 1265);
    ctx.lineTo(cx + 260, 1265);
    ctx.stroke();

    if (groundHit > 0.05) {
      ctx.fillStyle = L.boltGold;
      ctx.font = `900 30px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('⏚ TOPRAKLAMA (FLASHOVER)', cx, 1315);
    }

    ctx.restore();
  }

  drawVignette(ctx, 0.34);
  drawEditorialSubtitle(ctx, absT, [
    {
      start: 7.55,
      end: 10.95,
      lines: [
        ['Evet,', 'havayı', 'yaklaşık'],
        ['30.000', 'dereceye', 'kadar', 'ısıtabiliyor.'],
      ],
    },
    {
      start: 11.1,
      end: 14.48,
      lines: [
        ['Ama', 'vücudundan', 'saniyenin'],
        ['binde', 'biri', 'sürede', 'geçiyor!'],
      ],
    },
    {
      start: 14.75,
      end: 17.2,
      lines: [
        ['Akımın', 'büyük', 'kısmı'],
        ['organlara', 'girmeden,'],
      ],
    },
    {
      start: 17.2,
      end: 19.68,
      lines: [
        ['nemli', 'derinin', 'yüzeyinden'],
        ['toprağa', 'kayıyor.'],
      ],
    },
  ]);
}

// ---------------------------------------------------------------------------
// SHOT 4 (19.75 -> 27.10s): MACRO LICHTENBERG FRACTAL LIGHTNING TREE!
// ---------------------------------------------------------------------------
function drawFractalBranch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  len: number,
  depth: number,
  growth: number
) {
  if (depth <= 0 || growth <= 0.01) return;
  const segG = clamp01(growth * 1.45);
  const nx = x + Math.cos(angle) * len * segG;
  const ny = y + Math.sin(angle) * len * segG;

  ctx.lineWidth = Math.max(2, depth * 2.1);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(nx, ny);
  ctx.stroke();

  if (growth > 0.25) {
    const childG = (growth - 0.25) / 0.75;
    drawFractalBranch(ctx, nx, ny, angle - 0.42, len * 0.72, depth - 1, childG);
    drawFractalBranch(ctx, nx, ny, angle + 0.36, len * 0.68, depth - 1, childG);
    if (depth >= 4) {
      drawFractalBranch(ctx, nx, ny, angle + 0.06, len * 0.78, depth - 1, childG * 0.9);
    }
  }
}

function renderShot4Lichtenberg(ctx: CanvasRenderingContext2D, localT: number, absT: number) {
  // Warm editorial macro background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1D182C');
  bg.addColorStop(1, '#2D223D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle slow cinematic push-in on the skin macro lens!
  const lensZoom = lerp(0.96, 1.07, easeInOutCubic(localT / 7.35));
  const cx = W / 2;
  const cy = 780;
  const lensR = 375;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(lensZoom, lensZoom);

  // Macro circular skin viewport clip
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, lensR, 0, Math.PI * 2);
  ctx.clip();

  // Warm illuminated shoulder/arm skin surface
  const skinGrad = ctx.createRadialGradient(-80, -110, 40, 0, 0, lensR + 40);
  skinGrad.addColorStop(0, '#FAD6B8');
  skinGrad.addColorStop(0.65, L.skinWarm);
  skinGrad.addColorStop(1, L.skinShade);
  ctx.fillStyle = skinGrad;
  ctx.fillRect(-lensR, -lensR, lensR * 2, lensR * 2);

  // Arm silhouette edge contour inside lens
  ctx.fillStyle = '#3B4D78';
  ctx.beginPath();
  ctx.arc(-340, 320, 260, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = L.ink;
  ctx.lineWidth = 8;
  ctx.stroke();

  // Live Growing Fractal Lichtenberg Tree (Coral-Red Capillaries + Subtle Electric Shimmer!)
  const grow = easeOutCubic(remap(localT, 0.35, 4.9));
  const shimmer = 0.85 + Math.sin(absT * 9) * 0.15;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(240, 68, 84, 0.65)';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = `rgba(218, 42, 68, ${shimmer.toFixed(3)})`;
  // Three branching main fractal trunks radiating like lightning fern leaves!
  drawFractalBranch(ctx, -70, -190, 0.82, 128, 5, grow);
  drawFractalBranch(ctx, -70, -190, 1.38, 118, 5, clamp01(grow * 1.08));
  drawFractalBranch(ctx, -70, -190, 0.34, 108, 4, clamp01(grow * 0.92));

  // Fine bright pink-gold inner capillary highlights
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255, 168, 178, 0.72)';
  drawFractalBranch(ctx, -70, -190, 0.82, 126, 4, clamp01(grow - 0.15));
  ctx.restore();

  // Glass specular highlight arc across lens
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(0, 0, lensR - 26, -Math.PI * 0.82, -Math.PI * 0.38);
  ctx.stroke();
  ctx.restore();

  // Crisp Dark-Gold Microscope Lens Bezel
  ctx.strokeStyle = L.ink;
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(0, 0, lensR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = L.boltGold;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, lensR + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Museum-grade Label Stamp pops right on "Bunlara Lichtenberg izi deniyor" (localT = 5.45s -> abs 25.20s!)
  drawBadgeStamp(
    ctx,
    'GEÇİCİ ŞİMŞEK AĞACI DESENİ',
    'LİCHTENBERG İZİ',
    W / 2,
    1260,
    localT - 5.3,
    L.coral,
    L.white
  );

  drawVignette(ctx, 0.32);
  drawEditorialSubtitle(ctx, absT, [
    {
      start: 19.85,
      end: 22.35,
      lines: [
        ['Bu', 'şok', 'bazen', 'kılcal'],
        ['damarları', 'çatlatıp'],
      ],
    },
    {
      start: 22.35,
      end: 25.05,
      lines: [
        ['deride', 'ağaç', 'dalı', 'gibi'],
        ['geçici', 'şimşek', 'desenleri', 'bırakıyor.'],
      ],
    },
    {
      start: 25.15,
      end: 27.0,
      lines: [['Bunlara', 'Lichtenberg', 'izi', 'deniyor!']],
    },
  ]);
}

// ---------------------------------------------------------------------------
// SHOT 5 (27.10 -> 37.30s): COMEDY TREE DODGE + SEAMLESS COMMENT FINALE!
// ---------------------------------------------------------------------------
function drawOakTree(ctx: CanvasRenderingContext2D, x: number, groundY: number, charred: number) {
  ctx.save();
  ctx.translate(x, groundY);

  // Trunk
  ctx.fillStyle = charred > 0.2 ? '#3A2A24' : '#6A4428';
  ctx.strokeStyle = L.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.lineTo(-22, -390);
  ctx.lineTo(24, -390);
  ctx.lineTo(42, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Big leafy canopy
  ctx.fillStyle = charred > 0.2 ? '#29443A' : '#2D6B48';
  for (const [ox, oy, r] of [
    [-95, -430, 105],
    [95, -420, 108],
    [0, -525, 128],
    [0, -415, 115],
  ]) {
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Smoking spark puff on canopy after lightning hits!
  if (charred > 0.1) {
    ctx.fillStyle = 'rgba(215, 226, 238, 0.55)';
    ctx.beginPath();
    ctx.arc(10, -640 - charred * 45, 36 + charred * 24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawYellowUmbrella(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  // Handle pole
  ctx.strokeStyle = L.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 290);
  ctx.stroke();

  // Bright yellow canopy
  ctx.fillStyle = L.umbrellaYellow;
  ctx.strokeStyle = L.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 18, 225, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Umbrella ribs
  ctx.strokeStyle = 'rgba(21, 24, 36, 0.25)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -206);
  ctx.quadraticCurveTo(-75, -90, -82, 16);
  ctx.moveTo(0, -206);
  ctx.quadraticCurveTo(75, -90, 82, 16);
  ctx.stroke();
  ctx.restore();
}

function renderShot5TreeFinale(ctx: CanvasRenderingContext2D, localT: number, absT: number) {
  // Tree lightning warning crack right on "tek ağacın altına asla girmem!" (~2.65s -> abs 29.75s)
  const treeBoltAge = localT - 2.55;
  const flash = treeBoltAge >= 0 && treeBoltAge < 0.3 ? Math.pow(1 - treeBoltAge / 0.3, 2) : 0;
  const shake = shakeOffset(treeBoltAge, 18, 0.35);

  ctx.save();
  ctx.translate(shake.dx, shake.dy);

  drawStormBackdrop(ctx, absT, flash);
  drawRainStreaks(ctx, absT, 48, 0.92);

  // Lone dramatic Oak Tree on right side of park
  const charred = clamp01(remap(treeBoltAge, 0, 1.5));
  drawOakTree(ctx, 855, 1280, charred);

  // Crackling lightning strike hitting the lone oak tree!
  if (treeBoltAge >= 0 && treeBoltAge < 0.6) {
    drawLightningBolt(
      ctx,
      835,
      160,
      855,
      740,
      clamp01(treeBoltAge / 0.12),
      1 - treeBoltAge / 0.6,
      12,
      13
    );
  }

  // Red "X" Warning Circle over Lone Tree once struck!
  const warnPop = easeOutBack(remap(localT, 2.75, 3.15));
  if (warnPop > 0.01) {
    ctx.save();
    ctx.translate(855, 865);
    ctx.scale(warnPop, warnPop);
    ctx.strokeStyle = L.coral;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(0, 0, 115, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-78, -78);
    ctx.lineTo(78, 78);
    ctx.moveTo(78, -78);
    ctx.lineTo(-78, 78);
    ctx.stroke();
    ctx.restore();
  }

  // Characters: Mert walks slightly right -> jumps comically left -> joins Orhan under shared yellow umbrella!
  const isFinalQuestion = localT >= 5.25;
  const jumpBack = easeOutCubic(remap(localT, 2.58, 3.15));
  const jumpArc =
    localT >= 2.58 && localT <= 3.15 ? -Math.sin(((localT - 2.58) / 0.57) * Math.PI) * 85 : 0;

  const mertX = lerp(585, 485, jumpBack);
  const orhanX = 245;

  // Shared yellow umbrella pops smoothly over Orhan & Mert for the cozy Q&A outro!
  const umbPop = easeOutBack(remap(localT, 4.95, 5.45));
  if (umbPop > 0.01) {
    ctx.save();
    ctx.translate(365, 760);
    ctx.scale(umbPop, umbPop);
    drawYellowUmbrella(ctx, 0, 0);
    ctx.restore();
  }

  drawStudioChar(ctx, {
    role: 'narrator',
    x: orhanX,
    y: 1035,
    scale: 1.0,
    facing: 1,
    t: absT,
    emotion: isFinalQuestion ? 'wink' : 'calm',
    talking: false,
    leftArmAngle: 1.85,
    rightArmAngle: umbPop > 0.2 ? -0.95 : 1.35,
  });

  drawStudioChar(ctx, {
    role: 'mert',
    x: mertX,
    y: 1035 + jumpArc,
    scale: 1.02,
    facing: isFinalQuestion ? 1 : 1,
    t: absT,
    emotion:
      localT < 2.55
        ? 'calm'
        : localT < 4.95
        ? 'shock'
        : 'asking',
    talking: (localT > 0.1 && localT < 5.02) || (localT > 5.5 && localT < 9.05),
    leftArmAngle: localT >= 2.55 && localT < 4.95 ? -1.35 : 1.75,
    rightArmAngle: isFinalQuestion ? -0.75 + Math.sin(absT * 5) * 0.15 : 1.35,
  });

  // Seamless Live-Scene Closing Comment Prompt Card (pops at 7.45s -> stays alive through 10.20s / 37.30s!)
  const cardAge = localT - 7.35;
  if (cardAge >= 0) {
    const cPop = easeOutBack(remap(cardAge, 0, 0.34));
    const cAlpha = easeOutCubic(remap(cardAge, 0, 0.18));
    ctx.save();
    ctx.globalAlpha = cAlpha;
    ctx.translate(W / 2, 465);
    ctx.scale(cPop, cPop);

    const bw = 860;
    const bh = 215;

    ctx.fillStyle = L.ink;
    ctx.beginPath();
    ctx.roundRect(-bw / 2 + 10, -bh / 2 + 12, bw, bh, 28);
    ctx.fill();

    ctx.fillStyle = L.cream;
    ctx.strokeStyle = L.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 28);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = L.coral;
    ctx.font = `900 30px ${FONT_MONO}`;
    ctx.fillText('⚡ SIRA SENDE', 0, -56);

    ctx.fillStyle = L.ink;
    ctx.font = `900 48px ${FONT_DISPLAY}`;
    ctx.fillText('Fırtınada ilk nereye saklanırdın?', 0, 4);

    // Highlighted CTA strip inside card
    ctx.fillStyle = L.boltGold;
    ctx.strokeStyle = L.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-210, 42, 420, 50, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = L.ink;
    ctx.font = `900 28px ${FONT_DISPLAY}`;
    ctx.fillText('YORUMLARA YAZ! 👇', 0, 68);
    ctx.restore();
  }

  ctx.restore();

  drawVignette(ctx, 0.3);
  drawEditorialSubtitle(ctx, absT, [
    {
      start: 27.15,
      end: 29.05,
      lines: [['Havalıymış...']],
    },
    {
      start: 29.05,
      end: 32.18,
      lines: [
        ['Ama', 'yine', 'de', 'fırtınada'],
        ['tek', 'ağacın', 'altına', 'asla', 'girmem!'],
      ],
    },
    {
      start: 32.55,
      end: 36.18,
      lines: [
        ['Peki,', 'sen', 'fırtınada', 'ilk'],
        ['nereye', 'saklanırdın?', 'Yoruma', 'yaz!'],
      ],
    },
  ]);
}

// ---------------------------------------------------------------------------
// Public Dispatcher (Called by animationEngine.ts)
// ---------------------------------------------------------------------------
export function renderLightningShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  _dur: number,
  _state: RenderState
): boolean {
  const absT = shot.start + localT;
  switch (shot.kind) {
    case 'lightning_90_hook':
      renderShot1Hook(ctx, localT, absT);
      return true;
    case 'lightning_sun_react':
      renderShot2SunReact(ctx, localT, absT);
      return true;
    case 'lightning_flashover_xray':
      renderShot3FlashoverXray(ctx, localT, absT);
      return true;
    case 'lightning_lichtenberg':
      renderShot4Lichtenberg(ctx, localT, absT);
      return true;
    case 'lightning_tree_finale':
      renderShot5TreeFinale(ctx, localT, absT);
      return true;
    default:
      return false;
  }
}
