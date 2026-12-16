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
 * BÖLÜM 12 (TEMİZ EDİTORİAL STİL · KISA & SIKI 33.7 SN · ORHAN + MERT):
 * "Aynı Şarkı Kafanda Neden Takılı Kalır? (Kulak Kurdu)"
 *
 * - Kalabalıksız, tek odaklı sahneler ve yumuşak sinematik kamera hareketleri
 * - Karakterlerin üstünde temiz krem konuşma balonları (sessiz izlemede bile %100 net!)
 * - Alt güvenli alanda koyu yuvarlatılmış kutu içinde kelime kelime sarı vurgulu sakin altyazı
 * - Doğal hızda (1.0×), sıfır acele, sakız anında tam komedi sessizliği ve güçlü yorum kartı!
 */

const W = VIDEO_WIDTH;
const H = VIDEO_HEIGHT;

const E = {
  ink: '#171420',
  white: '#FFFFFF',
  cream: '#F6EBD8',
  creamDark: '#E6D4B8',
  wallTop: '#EFE3CF',
  wallBot: '#E1CFB3',
  stripe: 'rgba(130, 96, 62, 0.08)',
  wood: '#8F5B35',
  woodDark: '#673D20',
  plumDark: '#20182C',
  plumMid: '#312344',
  plumSoft: '#45315E',
  gold: '#FFD449',
  goldDeep: '#E8A825',
  coral: '#F05D5E',
  mint: '#3CD08B',
  violet: '#8B5CF6',
  pinkGum: '#FF7EB6',
  pinkGumDark: '#D94D8B',
  cyan: '#4CC9F0',
} as const;

interface EditorialCue {
  start: number;
  end: number;
  lines: string[][];
}

// ---------------------------------------------------------------------------
// Clean Editorial Word-by-Word Subtitle Box (Reference-Grade Calm Readability!)
// ---------------------------------------------------------------------------
function drawEditorialSubtitle(
  ctx: CanvasRenderingContext2D,
  t: number,
  cues: EditorialCue[],
  baseY = 1520
) {
  const active = cues.find((c) => t >= c.start && t <= c.end);
  if (!active) return;

  const age = t - active.start;
  const dur = Math.max(0.25, active.end - active.start);
  const fadeIn = easeOutCubic(remap(age, 0, 0.14));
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
  const maxBoxW = 860;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 ${fontSize}px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  // Measure lines & auto-fit font if any line is wider than safe box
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

  // Soft elevation shadow
  ctx.fillStyle = 'rgba(8, 8, 16, 0.36)';
  ctx.beginPath();
  ctx.roundRect(boxX + 3, boxY + 8, boxW, boxH, 24);
  ctx.fill();

  // Crisp dark rounded subtitle pill card
  ctx.fillStyle = 'rgba(18, 17, 26, 0.88)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 24);
  ctx.fill();
  ctx.stroke();

  // Render words smoothly with golden highlight on the currently spoken word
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
        ? E.gold
        : isPast
        ? 'rgba(255, 255, 255, 0.98)'
        : 'rgba(235, 232, 242, 0.72)';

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
// Clean Editorial Speech Bubble (Cream Pill + Pointer Tail)
// ---------------------------------------------------------------------------
function drawEditorialBubble(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  cx: number,
  cy: number,
  age: number,
  opts?: {
    tailSide?: 'left' | 'right' | 'center';
    bg?: string;
    color?: string;
    size?: number;
    maxW?: number;
  }
) {
  if (age < 0) return;
  const pop = easeOutBack(remap(age, 0, 0.28), 1.4);
  if (pop <= 0.02) return;

  const size = opts?.size ?? 38;
  const lineH = size * 1.24;
  const bg = opts?.bg ?? E.cream;
  const color = opts?.color ?? E.ink;
  const tailSide = opts?.tailSide ?? 'center';
  const maxW = opts?.maxW ?? 560;

  ctx.save();
  ctx.font = `900 ${size}px ${FONT_DISPLAY}`;
  const rawW = Math.max(...lines.map((l) => ctx.measureText(l).width), 120);
  const bw = Math.min(maxW, rawW + 64);
  const bh = lines.length * lineH + 40;

  const clampedCx = Math.max(bw / 2 + 56, Math.min(W - bw / 2 - 56, cx));

  ctx.translate(clampedCx, cy);
  ctx.scale(pop, pop);

  // Drop shadow
  ctx.fillStyle = 'rgba(18, 14, 28, 0.22)';
  ctx.beginPath();
  ctx.roundRect(-bw / 2 + 5, -bh / 2 + 8, bw, bh, 26);
  ctx.fill();

  // Main cream rounded bubble
  ctx.fillStyle = bg;
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 26);
  ctx.fill();
  ctx.stroke();

  // Speech pointer tail
  const tailX = tailSide === 'left' ? -bw * 0.24 : tailSide === 'right' ? bw * 0.24 : 0;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(tailX - 18, bh / 2 - 4);
  ctx.lineTo(tailX + (tailSide === 'left' ? -24 : tailSide === 'right' ? 24 : 0), bh / 2 + 28);
  ctx.lineTo(tailX + 18, bh / 2 - 4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(tailX - 18, bh / 2 - 1);
  ctx.lineTo(tailX + (tailSide === 'left' ? -24 : tailSide === 'right' ? 24 : 0), bh / 2 + 28);
  ctx.lineTo(tailX + 18, bh / 2 - 1);
  ctx.stroke();

  // Crisp text lines (auto-fitted inside bubble)
  const textScale = rawW > bw - 52 ? (bw - 52) / rawW : 1;
  ctx.save();
  ctx.scale(textScale, textScale);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const y0 = -((lines.length - 1) * lineH) / 2;
  lines.forEach((l, i) => {
    ctx.fillText(l, 0, y0 + i * lineH);
  });
  ctx.restore();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Clean Single Top Title Banner (Zero Clutter!)
// ---------------------------------------------------------------------------
function drawCleanHeadline(
  ctx: CanvasRenderingContext2D,
  main: string,
  sub: string | null,
  y: number,
  age: number,
  opts?: { mainColor?: string; subColor?: string }
) {
  if (age < 0) return;
  const p = easeOutCubic(remap(age, 0, 0.34));
  const dy = lerp(-24, 0, p);

  ctx.save();
  ctx.globalAlpha = p;
  ctx.translate(W / 2, y + dy);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Main crisp bold title
  ctx.font = `900 72px ${FONT_DISPLAY}`;
  const mw = ctx.measureText(main).width;
  const mScale = mw > 840 ? 840 / mw : 1;
  ctx.save();
  ctx.scale(mScale, mScale);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 14;
  ctx.strokeText(main, 0, 0);
  ctx.fillStyle = opts?.mainColor ?? E.gold;
  ctx.fillText(main, 0, 0);
  ctx.restore();

  if (sub) {
    ctx.font = `800 38px ${FONT_DISPLAY}`;
    ctx.strokeStyle = E.ink;
    ctx.lineWidth = 9;
    ctx.strokeText(sub, 0, 68);
    ctx.fillStyle = opts?.subColor ?? E.white;
    ctx.fillText(sub, 0, 68);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Reusable Vector Props: Music Note, Cozy Room, Minimal Brain, Vintage Vinyl
// ---------------------------------------------------------------------------
function drawMusicNote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: string,
  double = false,
  rot = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  ctx.strokeStyle = E.ink;
  ctx.fillStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (double) {
    // Beamed eighth notes (♫)
    ctx.beginPath();
    ctx.ellipse(-18, 18, 14, 10, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(18, 12, 14, 10, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-6, 15);
    ctx.lineTo(-6, -28);
    ctx.lineTo(30, -35);
    ctx.lineTo(30, 9);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-6, -28);
    ctx.lineTo(30, -35);
    ctx.lineTo(30, -23);
    ctx.lineTo(-6, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Single eighth note (♪)
    ctx.beginPath();
    ctx.ellipse(-6, 18, 14, 10, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(6, 14);
    ctx.lineTo(6, -30);
    ctx.quadraticCurveTo(28, -24, 24, -4);
    ctx.stroke();
  }

  ctx.restore();
}

function drawOrbitingNotes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  opts?: { radiusX?: number; radiusY?: number; popProgress?: number; intense?: boolean }
) {
  const rx = opts?.radiusX ?? 165;
  const ry = opts?.radiusY ?? 58;
  const popP = opts?.popProgress ?? 0;
  const intense = opts?.intense ?? false;
  const colors = [E.gold, E.coral, E.cyan, E.violet, E.pinkGum];

  for (let i = 0; i < 5; i++) {
    const baseAngle = t * (intense ? 3.2 : 1.95) + (i * Math.PI * 2) / 5;
    const expand = 1 + popP * 1.15;
    const nx = cx + Math.cos(baseAngle) * rx * expand;
    const ny = cy + Math.sin(baseAngle) * ry * expand - Math.sin(t * 4 + i) * 10;

    if (popP > 0.05) {
      // Crisp pop-burst ring + fading sparkles when gum silences the song!
      const alpha = clamp01(1 - popP * 1.35);
      if (alpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(nx, ny, 14 + popP * 44, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(nx + Math.cos(a) * (18 + popP * 28), ny + Math.sin(a) * (18 + popP * 28));
          ctx.lineTo(nx + Math.cos(a) * (28 + popP * 54), ny + Math.sin(a) * (28 + popP * 54));
          ctx.stroke();
        }
        ctx.restore();
      }
      continue;
    }

    const depthScale = 0.78 + ((Math.sin(baseAngle) + 1) / 2) * 0.36;
    drawMusicNote(
      ctx,
      nx,
      ny,
      depthScale * (intense ? 1.1 : 0.95),
      colors[i],
      i % 2 === 0,
      Math.sin(t * 3 + i) * 0.16
    );
  }
}

function drawCozyLivingRoom(ctx: CanvasRenderingContext2D, t: number, dim = 0) {
  // Warm striped editorial wallpaper (echoing reference video's clean, calm room!)
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, E.wallTop);
  bg.addColorStop(0.68, E.wallBot);
  bg.addColorStop(1, '#D3B896');
  ctx.fillStyle = bg;
  ctx.fillRect(-80, -80, W + 160, H + 160);

  // Subtle vertical wallpaper stripes
  ctx.fillStyle = E.stripe;
  for (let x = -40; x < W + 80; x += 72) {
    ctx.fillRect(x, -60, 28, H + 120);
  }

  // Clean sunlit window centered upper-wall
  const winW = 340;
  const winH = 265;
  const winX = (W - winW) / 2;
  const winY = 275;

  // Sky gradient through window
  const sky = ctx.createLinearGradient(winX, winY, winX, winY + winH);
  sky.addColorStop(0, '#8ED3F4');
  sky.addColorStop(1, '#DDF2FD');
  ctx.fillStyle = sky;
  ctx.fillRect(winX, winY, winW, winH);

  // Soft drifting cloud inside window
  const cloudX = winX + 85 + Math.sin(t * 0.45) * 26;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.beginPath();
  ctx.arc(cloudX, winY + 95, 32, 0, Math.PI * 2);
  ctx.arc(cloudX + 32, winY + 86, 38, 0, Math.PI * 2);
  ctx.arc(cloudX + 66, winY + 98, 28, 0, Math.PI * 2);
  ctx.fill();

  // Window frame + mullions
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 7;
  ctx.strokeRect(winX, winY, winW, winH);
  ctx.beginPath();
  ctx.moveTo(winX + winW / 2, winY);
  ctx.lineTo(winX + winW / 2, winY + winH);
  ctx.moveTo(winX, winY + winH / 2);
  ctx.lineTo(winX + winW, winY + winH / 2);
  ctx.stroke();

  // Warm terracotta curtains framing left & right of window
  ctx.fillStyle = '#C95A4B';
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 6;
  // Left curtain
  ctx.beginPath();
  ctx.moveTo(winX - 58, winY - 16);
  ctx.lineTo(winX + 42, winY - 16);
  ctx.quadraticCurveTo(winX + 12, winY + winH * 0.55, winX - 24, winY + winH + 14);
  ctx.lineTo(winX - 58, winY + winH + 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Right curtain
  ctx.beginPath();
  ctx.moveTo(winX + winW + 58, winY - 16);
  ctx.lineTo(winX + winW - 42, winY - 16);
  ctx.quadraticCurveTo(winX + winW - 12, winY + winH * 0.55, winX + winW + 24, winY + winH + 14);
  ctx.lineTo(winX + winW + 58, winY + winH + 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Minimal framed music poster on left wall & tiny wall clock on right wall
  ctx.fillStyle = E.cream;
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(96, 360, 128, 152, 10);
  ctx.fill();
  ctx.stroke();
  drawMusicNote(ctx, 160, 440, 0.85, E.coral, true, -0.08);

  // Tiny clean wall clock on right (shows time passing "sabahtan beri"!)
  const clkX = 918;
  const clkY = 420;
  ctx.fillStyle = E.cream;
  ctx.beginPath();
  ctx.arc(clkX, clkY, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const hrAng = -Math.PI / 2 + t * 0.35;
  const minAng = -Math.PI / 2 + t * 2.8;
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(clkX, clkY);
  ctx.lineTo(clkX + Math.cos(hrAng) * 26, clkY + Math.sin(hrAng) * 26);
  ctx.moveTo(clkX, clkY);
  ctx.lineTo(clkX + Math.cos(minAng) * 38, clkY + Math.sin(minAng) * 38);
  ctx.stroke();

  // Warm wooden wainscot & cozy table foreground
  ctx.fillStyle = '#B8895C';
  ctx.fillRect(-60, 1185, W + 120, H - 1120);
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-60, 1185);
  ctx.lineTo(W + 60, 1185);
  ctx.stroke();

  // Clean cream tablecloth strip across the foreground table (frames characters cleanly!)
  ctx.fillStyle = E.cream;
  ctx.fillRect(-60, 1235, W + 120, 122);
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-60, 1235);
  ctx.lineTo(W + 60, 1235);
  ctx.moveTo(-60, 1357);
  ctx.lineTo(W + 60, 1357);
  ctx.stroke();

  // Subtle decorative table stripes
  ctx.fillStyle = 'rgba(201, 90, 75, 0.14)';
  for (let x = 20; x < W; x += 120) {
    ctx.fillRect(x, 1238, 36, 116);
  }

  // Optional soft focus dim overlay
  if (dim > 0.01) {
    ctx.fillStyle = `rgba(20, 14, 30, ${dim})`;
    ctx.fillRect(-80, -80, W + 160, H + 160);
  }
}

function drawSpotlightStage(ctx: CanvasRenderingContext2D, t: number) {
  // Deep plum-indigo spotlight stage (matching reference video's warm dramatic focus scenes!)
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, E.plumDark);
  bg.addColorStop(0.55, E.plumMid);
  bg.addColorStop(1, '#1A1324');
  ctx.fillStyle = bg;
  ctx.fillRect(-80, -80, W + 160, H + 160);

  // Subtle vertical editorial stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let x = 0; x < W; x += 68) {
    ctx.fillRect(x, 0, 24, H);
  }

  // Warm central radial spotlight
  const glow = ctx.createRadialGradient(W / 2, 860, 60, W / 2, 860, 560);
  glow.addColorStop(0, 'rgba(255, 212, 73, 0.24)');
  glow.addColorStop(0.55, 'rgba(139, 92, 246, 0.10)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 150, W, 1450);

  // Soft gently drifting golden dust motes
  for (let i = 0; i < 16; i++) {
    const px = ((i * 197 + t * (12 + (i % 4) * 5)) % (W + 80)) - 40;
    const py = ((i * 263 - t * (16 + (i % 3) * 6)) % H + H) % H;
    const r = 3 + (i % 3) * 2.2;
    ctx.fillStyle = `rgba(255, 232, 165, ${0.18 + (i % 3) * 0.12})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMinimalBrain(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  t: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 1 + Math.sin(t * 4.5) * 0.025;
  ctx.scale(scale * pulse, scale * pulse);

  // Soft outer glow
  const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 140);
  g.addColorStop(0, 'rgba(255, 126, 182, 0.35)');
  g.addColorStop(1, 'rgba(255, 126, 182, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 140, 0, Math.PI * 2);
  ctx.fill();

  // Cute stylized vector brain silhouette
  ctx.fillStyle = '#F7A1C4';
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(-44, -18, 52, Math.PI * 0.65, Math.PI * 1.92);
  ctx.arc(16, -42, 48, Math.PI * 1.05, Math.PI * 1.98);
  ctx.arc(54, 4, 44, -Math.PI * 0.45, Math.PI * 0.68);
  ctx.arc(6, 36, 44, 0, Math.PI * 0.9);
  ctx.arc(-48, 22, 42, Math.PI * 0.2, Math.PI * 1.15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Clean inner brain folds
  ctx.strokeStyle = '#C9658F';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-28, -12, 22, 0.4, 2.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(22, -14, 22, 2.6, 5.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4, 22, 20, 3.6, 5.9);
  ctx.stroke();

  ctx.restore();
}

function drawVintageTurntable(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  skipCycle: number // 0..1 repeating skip-back cycle!
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Subtle drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.roundRect(-340, -252, 680, 524, 38);
  ctx.fill();

  // Warm walnut wooden turntable plinth
  ctx.fillStyle = E.wood;
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(-340, -264, 680, 520, 38);
  ctx.fill();
  ctx.stroke();

  // Inner brushed dark-bronze deck plate
  ctx.fillStyle = '#2B2235';
  ctx.beginPath();
  ctx.roundRect(-310, -234, 620, 460, 26);
  ctx.fill();
  ctx.stroke();

  // Vinyl platter center (shifted slightly left so tonearm sits cleanly on right!)
  const vx = -56;
  const vy = 0;
  const vr = 198;

  // Spinning vinyl disc
  ctx.save();
  ctx.translate(vx, vy);
  ctx.rotate(t * 2.5);

  ctx.fillStyle = '#15141C';
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, vr, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Concentric grooves + glowing golden "NAKARAT" loop groove!
  for (let r = 82; r <= 182; r += 16) {
    const isHighlight = r === 130 || r === 146;
    ctx.strokeStyle = isHighlight ? 'rgba(255, 212, 73, 0.72)' : 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = isHighlight ? 4.5 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Glossy diagonal light sheen on spinning vinyl
  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, vr - 4, -0.55, -0.1);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, vr - 4, Math.PI - 0.55, Math.PI - 0.1);
  ctx.closePath();
  ctx.fill();

  // Center coral-gold record label
  ctx.fillStyle = E.coral;
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = E.gold;
  ctx.font = `900 18px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NAKARAT', 0, -24);
  ctx.fillText('↺ LOOP', 0, 26);

  // Spindle hole
  ctx.fillStyle = '#E5DFD5';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Tonearm pivot on top-right — plays forward smoothly then JUMPS BACK at skipCycle > 0.78!
  const px = 224;
  const py = -152;
  const armAngle =
    skipCycle < 0.76
      ? lerp(0.24, 0.56, skipCycle / 0.76)
      : lerp(0.56, 0.24, easeOutBack((skipCycle - 0.76) / 0.24, 1.5));

  const isSkipping = skipCycle >= 0.74 && skipCycle <= 0.92;

  ctx.save();
  ctx.translate(px, py);

  // Pivot metal base
  ctx.fillStyle = '#D9D2C5';
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rotating tonearm + cartridge head
  ctx.rotate(armAngle);
  ctx.strokeStyle = '#EDE7DC';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-16, 210);
  ctx.lineTo(-76, 268);
  ctx.stroke();

  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-16, 210);
  ctx.lineTo(-76, 268);
  ctx.stroke();

  // Stylus head
  ctx.fillStyle = isSkipping ? E.coral : E.gold;
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-102, 254, 44, 28, 8);
  ctx.fill();
  ctx.stroke();

  // Little scratch spark right when needle skips back!
  if (isSkipping) {
    const sp = (skipCycle - 0.74) / 0.18;
    ctx.strokeStyle = E.gold;
    ctx.lineWidth = 5;
    for (let k = 0; k < 5; k++) {
      const a = -2.2 + k * 0.55;
      ctx.beginPath();
      ctx.moveTo(-98 + Math.cos(a) * 14, 272 + Math.sin(a) * 14);
      ctx.lineTo(-98 + Math.cos(a) * (24 + sp * 28), 272 + Math.sin(a) * (24 + sp * 28));
      ctx.stroke();
    }
  }

  ctx.restore();

  // Cute volume / loop indicator LED bottom-right of deck
  ctx.fillStyle = isSkipping ? E.coral : E.mint;
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(236, 172, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawGumPieceIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number) {
  ctx.save();
  ctx.translate(cx, cy);

  // Soft glowing pink circle badge
  ctx.fillStyle = 'rgba(255, 126, 182, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();

  // Illustrated pink bubble-gum pillow + glossy highlight
  const squishX = 1 + Math.sin(t * 7) * 0.08;
  const squishY = 1 - Math.sin(t * 7) * 0.08;
  ctx.save();
  ctx.scale(squishX, squishY);
  ctx.fillStyle = E.pinkGum;
  ctx.strokeStyle = E.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-48, -28, 96, 56, 22);
  ctx.fill();
  ctx.stroke();

  // Gloss shine
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.roundRect(-34, -17, 40, 12, 6);
  ctx.fill();
  ctx.restore();

  // Tiny muted note badge top-right of icon
  ctx.save();
  ctx.translate(46, -42);
  ctx.fillStyle = E.ink;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  drawMusicNote(ctx, 0, 2, 0.52, E.gold, false, 0);
  ctx.strokeStyle = E.coral;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-16, -16);
  ctx.lineTo(16, 16);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

// ===========================================================================
// SHOT 1 (0.00 -> 6.80s): Mert Hums Stubbornly -> "Ya yeter! Ağzımdan bir düşmedi!"
// ===========================================================================
function renderEarwormShot1HumHook(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const burstT = 3.22; // exact moment Mert snaps "Ya yeter!"
  const isBurst = localT >= burstT;
  const punchP = easeOutCubic(remap(localT, burstT, burstT + 0.35));

  // Gentle camera focus push toward Mert when he snaps
  const zoom = lerp(1.0, 1.07, punchP);
  const camX = lerp(0, 52, punchP);

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2 + camX, -H / 2);

  drawCozyLivingRoom(ctx, localT);

  // Mert on the left swaying while humming -> covers ears / exasperated at burstT!
  const mertX = 335;
  const mertY = 1230;
  const humSway = isBurst ? 0 : Math.sin(localT * 5.2) * 10;
  const mertTalking =
    (localT >= 0.02 && localT <= 3.12) ||
    (localT >= 3.24 && localT <= 3.98) ||
    (localT >= 4.18 && localT <= 6.52);

  drawStudioChar(ctx, {
    role: 'mert',
    x: mertX + humSway,
    y: mertY,
    scale: 1.18,
    facing: 1,
    t: localT,
    emotion: isBurst ? 'shock' : 'worried',
    talking: mertTalking,
    leftArmAngle: isBurst ? -2.35 + Math.sin(localT * 24) * 0.14 : 1.1 + Math.sin(localT * 5.2) * 0.25,
    rightArmAngle: isBurst ? -0.78 - Math.sin(localT * 24) * 0.14 : 0.45 - Math.sin(localT * 5.2) * 0.22,
  });

  // Orbiting music notes spinning endlessly around Mert's head!
  drawOrbitingNotes(ctx, mertX + humSway, mertY - 330, localT, {
    radiusX: 170,
    radiusY: 60,
    intense: isBurst,
  });

  // Orhan (oriwoodkid) sitting calmly on the right watching Mert with an amused grin
  drawStudioChar(ctx, {
    role: 'narrator',
    x: 755,
    y: 1230,
    scale: 1.18,
    facing: -1,
    t: localT,
    emotion: isBurst ? 'wink' : 'calm',
    talking: false,
    leftArmAngle: 1.45,
    rightArmAngle: 1.75,
  });

  // Clean cream comic speech bubble above Mert (zero visual noise!)
  if (!isBurst) {
    drawEditorialBubble(ctx, ['Hım hım hımm... 🎵'], mertX + 35, 650, localT - 0.1, {
      tailSide: 'left',
      size: 38,
    });
  } else if (localT < 4.15) {
    drawEditorialBubble(ctx, ['YA YETER!! 😤'], mertX + 35, 645, localT - burstT, {
      tailSide: 'left',
      bg: E.gold,
      size: 44,
    });
  } else {
    drawEditorialBubble(ctx, ['Ağzımdan bir', 'düşmedi şu şarkı!'], mertX + 45, 635, localT - 4.15, {
      tailSide: 'left',
      bg: E.cream,
      size: 36,
    });
  }

  ctx.restore();

  // Calm, high-contrast bottom editorial subtitles (synced to Mert's exact speech!)
  drawEditorialSubtitle(ctx, localT, [
    {
      start: 0.05,
      end: 3.12,
      lines: [['♪', 'Hım', 'hım', 'hımm,', 'dı', 'dı', 'dı', 'dıı...', '♪']],
    },
    {
      start: 3.2,
      end: 4.12,
      lines: [['Mert:', 'Ya', 'yeter!']],
    },
    {
      start: 4.14,
      end: dur - 0.06,
      lines: [
        ['Şu', 'şarkı', 'sabahtan', 'beri'],
        ['ağzımdan', 'bir', 'düşmedi!'],
      ],
    },
  ]);

  drawVignette(ctx, 0.22);
}

// ===========================================================================
// SHOT 2 (6.80 -> 12.50s): Orhan Smiles -> "Geçmiş olsun Mert, Kulak Kurdu girmiş!"
// ===========================================================================
function renderEarwormShot2Reveal(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const titleT = 2.15; // right on "beynine kulak kurdu girmiş"
  const zoomP = easeInOutCubic(remap(localT, 0, dur));
  const zoom = lerp(1.02, 1.07, zoomP);

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -H / 2);

  drawCozyLivingRoom(ctx, localT + 6.8, easeOutCubic(remap(localT, titleT, titleT + 0.5)) * 0.24);

  // Mert on left looking bewildered, still surrounded by stubborn notes!
  drawStudioChar(ctx, {
    role: 'mert',
    x: 315,
    y: 1235,
    scale: 1.16,
    facing: 1,
    t: localT + 6.8,
    emotion: 'shock',
    talking: false,
    leftArmAngle: 1.25,
    rightArmAngle: 0.85,
  });

  drawOrbitingNotes(ctx, 315, 905, localT + 6.8, { radiusX: 150, radiusY: 52 });

  // Orhan on right smiling and gesturing warmly toward Mert
  const orhanTalk =
    (localT >= 0.45 && localT <= 3.72) || (localT >= 4.02 && localT <= 5.56);
  drawStudioChar(ctx, {
    role: 'narrator',
    x: 745,
    y: 1235,
    scale: 1.22,
    facing: -1,
    t: localT + 6.8,
    emotion: localT > 4.0 ? 'determined' : 'wink',
    talking: orhanTalk,
    leftArmAngle: 1.9,
    rightArmAngle: localT > 2.0 ? -0.45 + Math.sin(localT * 5) * 0.12 : 0.72,
  });

  // Single clean speech bubble for Orhan (before title card takes center stage)
  if (localT < titleT + 0.1) {
    drawEditorialBubble(ctx, ['Geçmiş olsun Mert 😄'], 710, 650, localT - 0.35, {
      tailSide: 'right',
      size: 38,
    });
  } else {
    // Clean uncluttered top headline + cute floating brain-loop emblem!
    drawCleanHeadline(ctx, 'KULAK KURDU 🎵', 'Sebebi çok garip...', 355, localT - titleT);

    const bPop = easeOutBack(remap(localT, titleT + 0.12, titleT + 0.52), 1.3);
    if (bPop > 0.02) {
      ctx.save();
      ctx.translate(W / 2, 620);
      ctx.scale(bPop, bPop);
      drawMinimalBrain(ctx, 0, 0, 0.92, localT);
      // Clean circular golden loop arrow around the brain
      ctx.strokeStyle = E.gold;
      ctx.lineWidth = 7;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, 118, localT * 1.4, localT * 1.4 + Math.PI * 1.65);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  ctx.restore();

  drawEditorialSubtitle(ctx, localT, [
    {
      start: 0.42,
      end: 2.08,
      lines: [['Geçmiş', 'olsun', 'Mert,']],
    },
    {
      start: 2.1,
      end: 3.85,
      lines: [['beynine', 'kulak', 'kurdu', 'girmiş.']],
    },
    {
      start: 3.95,
      end: dur - 0.06,
      lines: [['Ama', 'sebebi', 'çok', 'garip!']],
    },
  ]);

  drawVignette(ctx, 0.25);
}

// ===========================================================================
// SHOT 3 (12.50 -> 20.78s): Single-Focus Science — Incomplete Chorus (%78) -> Skipping Vinyl!
// ===========================================================================
function renderEarwormShot3VinylLoop(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const splitT = 4.95; // smooth shift from "Yarım Kalmış Görev" bar -> "Bozuk Plak" turntable!
  const zoom = lerp(1.0, 1.05, easeInOutCubic(localT / dur));

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -H / 2);

  drawSpotlightStage(ctx, localT);

  if (localT < splitT) {
    // BEAT A: Single uncluttered focus — Brain + Incomplete Song Progress Card (%78 STUCK!)
    drawCleanHeadline(ctx, 'YARIM KALAN GÖREV', 'Sadece nakaratı duyunca...', 330, localT);

    // Minimal glowing brain above progress card
    drawMinimalBrain(ctx, W / 2, 650, 1.15, localT);

    // Clean editorial music player card stuck at 78%!
    const cardPop = easeOutBack(remap(localT, 0.15, 0.55), 1.25);
    const fillP = easeOutCubic(remap(localT, 0.45, 2.55));
    const jitter = localT > 2.55 ? Math.sin(localT * 18) * 0.012 : 0;
    const pct = Math.min(0.78, fillP * 0.78) + jitter;

    ctx.save();
    ctx.translate(W / 2, 1020);
    ctx.scale(cardPop, cardPop);

    ctx.fillStyle = 'rgba(20, 15, 32, 0.88)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-385, -138, 770, 276, 30);
    ctx.fill();
    ctx.stroke();

    // Header row inside card
    ctx.font = `900 32px ${FONT_DISPLAY}`;
    ctx.fillStyle = E.white;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎵  NAKARAT DÖNGÜSÜ', -335, -76);

    ctx.font = `900 34px ${FONT_MONO}`;
    ctx.fillStyle = localT > 2.55 ? E.coral : E.gold;
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(pct * 100)}%`, 335, -76);

    // Track rail
    const barW = 670;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.roundRect(-barW / 2, -16, barW, 40, 20);
    ctx.fill();

    // Filled golden-coral progress bar
    const fillGrad = ctx.createLinearGradient(-barW / 2, 0, barW / 2, 0);
    fillGrad.addColorStop(0, E.gold);
    fillGrad.addColorStop(1, E.coral);
    ctx.fillStyle = fillGrad;
    ctx.beginPath();
    ctx.roundRect(-barW / 2, -16, Math.max(36, barW * pct), 40, 20);
    ctx.fill();

    // Crisp status pill inside card once stuck
    if (localT > 2.45) {
      const warnPop = easeOutBack(remap(localT, 2.45, 2.85), 1.4);
      ctx.save();
      ctx.translate(0, 76);
      ctx.scale(warnPop, warnPop);
      ctx.fillStyle = E.coral;
      ctx.strokeStyle = E.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-220, -34, 440, 68, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = E.white;
      ctx.font = `900 32px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('TAMAMLANMADI! ↺', 0, 2);
      ctx.restore();
    }

    ctx.restore();
  } else {
    // BEAT B: Single iconic centerpiece — Vintage Vinyl Turntable visibly SKIPPING BACK!
    const vT = localT - splitT;
    drawCleanHeadline(ctx, 'BOZUK PLAK GİBİ', 'Sürekli başa sarar ↺', 330, vT);

    const vPop = easeOutBack(remap(vT, 0, 0.35), 1.2);
    const skipCycle = (vT * 0.92) % 1;
    ctx.save();
    ctx.translate(W / 2, 875);
    ctx.scale(vPop, vPop);
    drawVintageTurntable(ctx, 0, 0, vT, skipCycle);
    ctx.restore();

    // Floating crisp notes popping gently off the spinning record
    for (let i = 0; i < 3; i++) {
      const f = (vT * 0.75 + i * 0.33) % 1;
      const nx = 340 + i * 165 + Math.sin(f * 6) * 20;
      const ny = 690 - f * 185;
      ctx.save();
      ctx.globalAlpha = Math.sin(f * Math.PI) * 0.9;
      drawMusicNote(ctx, nx, ny, 0.72 + f * 0.25, i % 2 === 0 ? E.gold : E.coral, i === 1);
      ctx.restore();
    }
  }

  ctx.restore();

  drawEditorialSubtitle(ctx, localT, [
    {
      start: 0.12,
      end: 2.58,
      lines: [
        ['Bir', 'şarkının', 'sadece'],
        ['nakaratını', 'duyduğunda,'],
      ],
    },
    {
      start: 2.62,
      end: 4.92,
      lines: [
        ['beynin', 'onu', 'yarım', 'kalmış'],
        ['bir', 'görev', 'sayar.'],
      ],
    },
    {
      start: 5.02,
      end: dur - 0.06,
      lines: [
        ['Tamamlamak', 'için', 'de', 'bozuk', 'plak'],
        ['gibi', 'sürekli', 'başa', 'sarar.'],
      ],
    },
  ]);

  drawVignette(ctx, 0.32);
}

// ===========================================================================
// SHOT 4 (20.78 -> 29.32s): Clean Two-Card Solution Stage (1. Finish Song · 2. Chew Gum)
// ===========================================================================
function renderEarwormShot4TwoFixes(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const card1T = 2.15; // "Ya şarkıyı baştan sona dinleyip..."
  const card2T = 5.3; // "...ya da birkaç dakika sakız çiğneyeceksin!"

  // Warm clean cream editorial backdrop (refreshing visual contrast after dark Shot 3!)
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#F7EFE0');
  bg.addColorStop(1, '#E8D9BE');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle vertical editorial stripes
  ctx.fillStyle = 'rgba(120, 92, 60, 0.05)';
  for (let x = 0; x < W; x += 72) {
    ctx.fillRect(x, 0, 26, H);
  }

  drawCleanHeadline(ctx, '2 KOLAY ÇÖZÜM', 'Kulak kurdunu susturmak için', 310, localT, {
    mainColor: E.plumMid,
    subColor: E.woodDark,
  });

  // --- CARD 1: ŞARKIYI SONUNA KADAR DİNLE (Progress fills 78% -> 100% ✓) ---
  if (localT >= card1T - 0.1) {
    const c1Age = Math.max(0, localT - card1T);
    const c1Pop = easeOutBack(remap(c1Age, 0, 0.36), 1.25);
    const fill100 = easeOutCubic(remap(c1Age, 0.55, 2.25));
    const pct = lerp(0.78, 1.0, fill100);
    const done = pct >= 0.99;

    ctx.save();
    ctx.translate(W / 2, 665);
    ctx.scale(c1Pop, c1Pop);

    // Card shadow
    ctx.fillStyle = 'rgba(23, 20, 32, 0.14)';
    ctx.beginPath();
    ctx.roundRect(-410, -142, 820, 300, 32);
    ctx.fill();

    // Crisp white-cream card
    ctx.fillStyle = '#FFFBF2';
    ctx.strokeStyle = E.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-410, -150, 820, 300, 32);
    ctx.fill();
    ctx.stroke();

    // Number badge "1"
    ctx.fillStyle = done ? E.mint : E.gold;
    ctx.beginPath();
    ctx.roundRect(-368, -112, 74, 74, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = E.ink;
    ctx.font = `900 44px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(done ? '✓' : '1', -331, -74);

    // Title & subtitle
    ctx.textAlign = 'left';
    ctx.font = `900 42px ${FONT_DISPLAY}`;
    ctx.fillStyle = E.ink;
    ctx.fillText('Şarkıyı Sonuna Kadar Dinle', -270, -86);
    ctx.font = `700 28px ${FONT_DISPLAY}`;
    ctx.fillStyle = '#5B5368';
    ctx.fillText('Yarım kalan döngüyü beyinde kapatır', -270, -40);

    // Clean progress bar animating smoothly 78% -> 100% ✓
    ctx.fillStyle = '#E6DDD0';
    ctx.beginPath();
    ctx.roundRect(-368, 28, 736, 42, 21);
    ctx.fill();

    ctx.fillStyle = done ? E.mint : E.gold;
    ctx.beginPath();
    ctx.roundRect(-368, 28, 736 * pct, 42, 21);
    ctx.fill();

    ctx.font = `900 28px ${FONT_MONO}`;
    ctx.fillStyle = E.ink;
    ctx.textAlign = 'center';
    ctx.fillText(done ? '100% · DÖNGÜ KAPANDI ✓' : `${Math.round(pct * 100)}%`, 0, 50);

    ctx.restore();
  }

  // --- CARD 2: SAKIZ ÇİĞNE (Crisp pink gum icon + calm explanation!) ---
  if (localT >= card2T - 0.1) {
    const c2Age = Math.max(0, localT - card2T);
    const c2Pop = easeOutBack(remap(c2Age, 0, 0.36), 1.25);

    ctx.save();
    ctx.translate(W / 2, 1045);
    ctx.scale(c2Pop, c2Pop);

    ctx.fillStyle = 'rgba(23, 20, 32, 0.14)';
    ctx.beginPath();
    ctx.roundRect(-410, -142, 820, 300, 32);
    ctx.fill();

    ctx.fillStyle = '#FFFBF2';
    ctx.strokeStyle = E.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-410, -150, 820, 300, 32);
    ctx.fill();
    ctx.stroke();

    // Number badge "2"
    ctx.fillStyle = E.pinkGum;
    ctx.beginPath();
    ctx.roundRect(-368, -112, 74, 74, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = E.ink;
    ctx.font = `900 44px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2', -331, -74);

    // Title & explanation
    ctx.textAlign = 'left';
    ctx.font = `900 44px ${FONT_DISPLAY}`;
    ctx.fillStyle = E.ink;
    ctx.fillText('Sakız Çiğne!', -270, -86);
    ctx.font = `700 29px ${FONT_DISPLAY}`;
    ctx.fillStyle = '#5B5368';
    ctx.fillText('Çene hareketi beynin', -270, -34);
    ctx.fillText('içten mırıldanmasını keser', -270, 6);

    // Animated pink gum icon cleanly placed on right side of Card 2
    drawGumPieceIcon(ctx, 270, 12, localT);

    ctx.restore();
  }

  drawEditorialSubtitle(ctx, localT, [
    {
      start: 0.32,
      end: 2.15,
      lines: [['Susturmanın', 'iki', 'kolay', 'yolu', 'var:']],
    },
    {
      start: 2.25,
      end: 5.25,
      lines: [
        ['Ya', 'şarkıyı', 'baştan', 'sona', 'dinleyip'],
        ['döngüyü', 'kapatacaksın...'],
      ],
    },
    {
      start: 5.38,
      end: dur - 0.06,
      lines: [
        ['ya', 'da', 'birkaç', 'dakika'],
        ['sakız', 'çiğneyeceksin!'],
      ],
    },
  ]);

  drawVignette(ctx, 0.16);
}

// ===========================================================================
// SHOT 5 (29.32 -> 33.69s): Gum Chew -> Notes POP! -> "Harbiden sustu!" -> Seamless In-Room CTA
// ===========================================================================
function renderEarwormShot5GumFinale(
  ctx: CanvasRenderingContext2D,
  localT: number,
  _dur: number,
  state: RenderState
) {
  const popT = 0.36; // exact moment orbiting notes POP and background music drops silent!
  const cardSlideT = 1.96; // right after "Harbiden sustu!" ends (31.28s): card slides up smoothly IN THE SAME ROOM!

  const cardP = easeOutCubic(remap(localT, cardSlideT, cardSlideT + 0.52));
  const bubbleFadeOut = 1 - easeOutCubic(remap(localT, cardSlideT - 0.08, cardSlideT + 0.2));

  // Continuous gentle camera breath: subtle push-in on "Harbiden sustu!", then smooth pull-back to frame characters + comment card together!
  const pushIn = easeOutCubic(remap(localT, popT, cardSlideT));
  const zoom = lerp(lerp(1.01, 1.07, pushIn), 0.99, cardP);
  const camYOffset = lerp(0, -105, cardP);

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -H / 2 + camYOffset);

  // ONE continuous cozy living room all the way to the very last frame — zero jarring cut, zero vanishing background!
  drawCozyLivingRoom(ctx, localT + 29.32);

  // Exact acoustic lip-sync for Mert's "Harbiden sustu!" (29.96 -> 31.13s => localT 0.64 -> 1.81s)
  const mertTalk = localT >= 0.60 && localT <= 1.84;
  const chewBounce = localT < popT + 0.16 ? Math.abs(Math.sin(localT * 14)) * 5 : 0;

  // Smoothly center Mert & Orhan slightly higher as the comment card rises into the lower area
  const mertX = lerp(350, 382, cardP);
  const orhanX = lerp(745, 712, cardP);
  const charBaseY = lerp(1230, 1115, cardP);
  const charScale = lerp(1.22, 1.12, cardP);

  drawStudioChar(ctx, {
    role: 'mert',
    x: mertX,
    y: charBaseY - chewBounce,
    scale: charScale,
    facing: 1,
    t: localT + 29.32,
    emotion: localT >= popT ? 'wink' : 'calm',
    talking: mertTalk,
    leftArmAngle: lerp(localT >= popT ? -1.05 : 1.3, 1.42, cardP),
    rightArmAngle: lerp(localT >= popT ? -0.55 : 0.8, 0.95, cardP),
  });

  // Cute pink bubble-gum puff right before the POP!
  if (localT < popT + 0.1) {
    const puff = Math.sin(remap(localT, 0.04, popT + 0.04) * Math.PI);
    if (puff > 0.05) {
      ctx.fillStyle = E.pinkGum;
      ctx.strokeStyle = E.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(mertX + 35, charBaseY - 258, 10 + puff * 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Orbiting notes POP and burst into golden sparkles right at popT!
  const popP = clamp01((localT - popT) / 0.42);
  if (localT < popT + 0.48) {
    drawOrbitingNotes(ctx, mertX, charBaseY - 330, localT + 29.32, {
      radiusX: 165,
      radiusY: 56,
      popProgress: localT >= popT ? popP : 0,
    });
  }

  // Orhan standing calmly beside Mert, grinning proudly and gesturing softly during the closing question
  drawStudioChar(ctx, {
    role: 'narrator',
    x: orhanX,
    y: charBaseY,
    scale: lerp(1.2, 1.12, cardP),
    facing: -1,
    t: localT + 29.32,
    emotion: 'wink',
    talking: false,
    leftArmAngle: lerp(1.85, 1.6, cardP),
    rightArmAngle: lerp(-0.75, -0.45 + Math.sin(localT * 4) * 0.08, cardP),
  });

  // Clean comic speech bubble: "Harbiden sustu! 😮" (stays solid through the whole line, then fades gently as card arrives)
  if (localT >= 0.56 && bubbleFadeOut > 0.02) {
    ctx.save();
    ctx.globalAlpha = bubbleFadeOut;
    drawEditorialBubble(ctx, ['Harbiden sustu! 😮'], mertX + 25, charBaseY - 565, localT - 0.56, {
      tailSide: 'left',
      bg: E.gold,
      size: 42,
    });
    ctx.restore();
  }

  // Friendly tiny peace-sparkle above Mert once the song stops!
  if (cardP > 0.2) {
    ctx.save();
    ctx.globalAlpha = remap(cardP, 0.2, 0.8);
    drawEditorialBubble(ctx, ['Sonunda sessizlik! 😌'], mertX + 10, charBaseY - 545, localT - cardSlideT, {
      tailSide: 'left',
      bg: E.cream,
      size: 34,
    });
    ctx.restore();
  }

  ctx.restore();

  // Bottom karaoke subtitle ONLY during Mert's spoken line (cleanly clears before closing card rises!)
  if (localT < cardSlideT + 0.08) {
    drawEditorialSubtitle(ctx, localT, [
      {
        start: 0.56,
        end: 1.94,
        lines: [['Mert:', 'Harbiden', 'sustu!']],
      },
    ]);
  }

  // Seamless In-Room Editorial Comment Card sliding smoothly into the lower area — characters & room stay 100% visible above!
  if (cardP > 0.01) {
    const cardSlideY = lerp(1960, 1410, easeOutBack(cardP, 1.05));
    const cardW = 880;
    const cardH = 420;

    ctx.save();
    ctx.globalAlpha = clamp01(cardP * 1.4);
    ctx.translate(W / 2, cardSlideY);

    // Warm soft elevation shadow
    ctx.fillStyle = 'rgba(20, 14, 30, 0.34)';
    ctx.beginPath();
    ctx.roundRect(-cardW / 2 + 6, -cardH / 2 + 12, cardW, cardH, 34);
    ctx.fill();

    // High-contrast deep plum card anchored cleanly in the cozy room
    const cardGrad = ctx.createLinearGradient(0, -cardH / 2, 0, cardH / 2);
    cardGrad.addColorStop(0, '#2B203B');
    cardGrad.addColorStop(1, '#1A1326');
    ctx.fillStyle = cardGrad;
    ctx.strokeStyle = E.gold;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 34);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    ctx.font = `900 48px ${FONT_DISPLAY}`;
    ctx.fillStyle = E.white;
    ctx.fillText('Şu an aklında', 0, -116);

    ctx.font = `900 54px ${FONT_DISPLAY}`;
    ctx.fillStyle = E.gold;
    ctx.fillText('hangi şarkı dönüyor?', 0, -50);

    // Crisp coral CTA button
    const btnPulse = 1 + Math.sin(Math.max(0, localT - cardSlideT) * 5) * 0.025;
    ctx.save();
    ctx.translate(0, 44);
    ctx.scale(btnPulse, btnPulse);
    ctx.fillStyle = E.coral;
    ctx.strokeStyle = E.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-220, -36, 440, 72, 36);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = E.white;
    ctx.font = `900 36px ${FONT_DISPLAY}`;
    ctx.fillText('Yorumlara yaz! 👇', 0, 2);
    ctx.restore();

    // Channel handle cleanly centered at bottom of card
    ctx.font = `700 30px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillText(state.watermarkText || '@oriwoodkid', 0, 146);

    ctx.restore();
  }

  drawVignette(ctx, 0.18);
}

// ===========================================================================
// Public Dispatcher for Episode 12 (earworm_*)
// ===========================================================================
export function renderEarwormShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  dur: number,
  state: RenderState
): boolean {
  if (!shot.kind.startsWith('earworm_')) return false;
  switch (shot.kind) {
    case 'earworm_hum_hook':
      renderEarwormShot1HumHook(ctx, localT, dur);
      return true;
    case 'earworm_reveal':
      renderEarwormShot2Reveal(ctx, localT, dur);
      return true;
    case 'earworm_vinyl_loop':
      renderEarwormShot3VinylLoop(ctx, localT, dur);
      return true;
    case 'earworm_two_fixes':
      renderEarwormShot4TwoFixes(ctx, localT, dur);
      return true;
    case 'earworm_gum_finale':
      renderEarwormShot5GumFinale(ctx, localT, dur, state);
      return true;
    default:
      return false;
  }
}
