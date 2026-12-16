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
 * BÖLÜM 8 (TEK SEFERLİK DENEY): UYKUDA BOŞLUĞA DÜŞMEK — HİPNİK SIÇRAMA!
 * Dinamik kamera açıları (Dutch tilt, tepe düşüş açısı, alt kahraman açısı, hızlı punch-in),
 * 0.0 sn Mert olay kancası + oriwoodkid SPAWN efekti, Beyin Kontrol Odası, X-Ray Sinir Şoku,
 * Tarih Öncesi Ağaç Refleksi, 3'lü hızlı tetikleyici montaj ve güvenli alanda iri karaoke altyazılar!
 */

const W = VIDEO_WIDTH;
const H = VIDEO_HEIGHT;

const P = {
  ink: '#111420',
  white: '#FFFFFF',
  nightTop: '#0E132B',
  nightMid: '#1A234A',
  nightBot: '#27305E',
  dreamPurple: '#3B1E66',
  dreamDeep: '#120926',
  cyan: '#32E6FF',
  cyanSoft: '#96F4FF',
  gold: '#FFD84D',
  amber: '#FF9E2C',
  warnRed: '#FF3B4E',
  okGreen: '#36E28B',
  pinkBrain: '#FF7EB3',
  pinkBrainDark: '#C94A82',
  wood: '#6E432C',
  woodDark: '#472818',
  duvet: '#3A7BD5',
  duvetShade: '#235299',
  pillow: '#F3F6FF',
} as const;

// ---------------------------------------------------------------------------
// Experimental Safe-Zone Karaoke-Pop Subtitles (ONLY for Episode 8!)
// Positioned at y = 1355 (100% clear of Shorts/Reels bottom UI!), 2–4 giant words,
// active word pops & glows gold/cyan dynamically!
// ---------------------------------------------------------------------------
interface KaraokeChunk {
  start: number;
  end: number;
  speaker?: 'mert' | 'orhan';
  words: Array<{ text: string; accent?: string }>;
}

function drawKaraokePopSubtitle(
  ctx: CanvasRenderingContext2D,
  localT: number,
  chunks: KaraokeChunk[],
  yPos = 1355
) {
  const active = chunks.find((c) => localT >= c.start && localT < c.end);
  if (!active) return;

  const chunkDur = Math.max(0.15, active.end - active.start);
  const age = localT - active.start;
  const entryPop = easeOutBack(remap(age, 0, 0.12), 1.45);
  const wordCount = active.words.length;
  const activeWordIdx = Math.min(
    wordCount - 1,
    Math.floor(clamp01(age / (chunkDur * 0.92)) * wordCount)
  );

  ctx.save();
  ctx.translate(W / 2, yPos);
  ctx.scale(lerp(0.9, 1.0, entryPop), lerp(0.9, 1.0, entryPop));

  ctx.font = `900 66px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';

  // Generous inter-word gap so thick black strokes + subtle active pop NEVER collide!
  const wordGap = 36;
  const maxLineW = 820;

  // Split into 1 or 2 balanced lines if chunk is wide (prevents crammed/squeezed text!)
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
    // Balanced 2-line split
    const splitAt = Math.ceil(measured.length / 2);
    lines.push(measured.slice(0, splitAt), measured.slice(splitAt));
  } else {
    lines.push(measured);
  }

  const lineH = 82;
  const lineWidths = lines.map(
    (ln) => ln.reduce((s, m) => s + m.w, 0) + wordGap * Math.max(0, ln.length - 1)
  );
  const widestLine = Math.max(...lineWidths);
  const fitScale = widestLine > 860 ? 860 / widestLine : 1;
  ctx.scale(fitScale, fitScale);

  const totalBlockH = lines.length * lineH;
  const startY = -totalBlockH / 2 + lineH / 2;

  // Optional crisp speaker badge cleanly above the whole block
  if (active.speaker === 'mert') {
    ctx.save();
    ctx.translate(0, -totalBlockH / 2 - 44);
    ctx.fillStyle = P.warnRed;
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-72, -20, 144, 40, 20);
    ctx.fill();
    ctx.stroke();
    ctx.font = `900 24px ${FONT_DISPLAY}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MERT', 0, 1);
    ctx.restore();
    // Restore main subtitle font after speaker pill
    ctx.font = `900 66px ${FONT_DISPLAY}`;
  }

  // Single clean unified backdrop pill behind the subtitle block (high contrast on mobile!)
  ctx.fillStyle = 'rgba(10, 14, 26, 0.74)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(
    -widestLine / 2 - 34,
    -totalBlockH / 2 - 14,
    widestLine + 68,
    totalBlockH + 28,
    26
  );
  ctx.fill();
  ctx.stroke();

  // Compute exact non-overlapping center position for every word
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

  // Draw inactive words first, active highlighted word last on top
  const drawWord = (w: LayoutWord & { cx: number; cy: number; isCurrent: boolean }) => {
    const wordScale = w.isCurrent ? 1.06 : 1.0;
    const wordLift = w.isCurrent ? -4 : 0;

    ctx.save();
    ctx.translate(w.cx, w.cy + wordLift);
    ctx.scale(wordScale, wordScale);

    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillText(w.text, 4, 6);

    // Crisp black outline
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 14;
    ctx.strokeText(w.text, 0, 0);

    // Vivid fill
    ctx.fillStyle = w.isCurrent ? (w.accent ?? P.gold) : '#FFFFFF';
    ctx.fillText(w.text, 0, 0);

    ctx.restore();
  };

  positioned.filter((p) => !p.isCurrent).forEach(drawWord);
  positioned.filter((p) => p.isCurrent).forEach(drawWord);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Dynamic Camera Helper (Zoom + Dutch Tilt + Impact Shake + Pan)
// ---------------------------------------------------------------------------
function withDynamicCamera(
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
  const sy = shake > 0.1 ? Math.cos(t * 63) * shake * 0.75 : 0;

  ctx.save();
  ctx.translate(W * 0.5 + panX + sx, pivotY + panY + sy);
  if (tilt !== 0) ctx.rotate(tilt);
  ctx.scale(zoom, zoom);
  ctx.translate(-W * 0.5, -pivotY);
  drawFn();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Magical oriwoodkid SPAWN Teleport Burst VFX!
// ---------------------------------------------------------------------------
function drawSpawnPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  age: number
) {
  if (age < 0 || age > 1.1) return;
  const p = clamp01(age / 0.85);
  const fade = 1 - easeOutCubic(remap(age, 0.25, 0.95));

  ctx.save();
  ctx.translate(x, y);

  // Expanding neon cyan + gold energy shockwave rings
  ctx.strokeStyle = `rgba(50, 230, 255, ${(fade * 0.95).toFixed(3)})`;
  ctx.lineWidth = lerp(22, 3, p);
  ctx.beginPath();
  ctx.ellipse(0, 20, lerp(30, 240, easeOutCubic(p)), lerp(14, 95, easeOutCubic(p)), 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(255, 216, 77, ${(fade * 0.85).toFixed(3)})`;
  ctx.lineWidth = lerp(14, 2, p);
  ctx.beginPath();
  ctx.arc(0, -10, lerp(20, 210, easeOutCubic(p)), 0, Math.PI * 2);
  ctx.stroke();

  // Stylized comic smoke puffs popping outward
  const puffCount = 8;
  for (let i = 0; i < puffCount; i++) {
    const ang = (i / puffCount) * Math.PI * 2 + 0.3;
    const dist = lerp(25, 195, easeOutCubic(p));
    const r = lerp(42, 8, p);
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(215, 252, 255, ${(fade * 0.88).toFixed(3)})`
        : `rgba(255, 240, 175, ${(fade * 0.82).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.85 - 20, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4-point comic sparkle stars
  for (let s = 0; s < 5; s++) {
    const ang = (s / 5) * Math.PI * 2 + age * 2.5;
    const dist = lerp(40, 230, easeOutCubic(p));
    const sr = lerp(26, 4, p);
    ctx.save();
    ctx.translate(Math.cos(ang) * dist, Math.sin(ang) * dist - 40);
    ctx.fillStyle = `rgba(255, 232, 110, ${fade.toFixed(3)})`;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const rr = k % 2 === 0 ? sr : sr * 0.35;
      const ka = (k * Math.PI) / 4;
      if (k === 0) ctx.moveTo(Math.cos(ka) * rr, Math.sin(ka) * rr);
      else ctx.lineTo(Math.cos(ka) * rr, Math.sin(ka) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Cozy Night Bedroom Backdrop (Supports Multi-Angle Framing!)
// ---------------------------------------------------------------------------
function drawBedroomBg(ctx: CanvasRenderingContext2D, t: number, lampGlow = 1) {
  // Deep indigo bedroom wall gradient
  const wallG = ctx.createLinearGradient(0, 0, 0, H);
  wallG.addColorStop(0, '#131936');
  wallG.addColorStop(0.58, '#1E2852');
  wallG.addColorStop(1, '#12172E');
  ctx.fillStyle = wallG;
  ctx.fillRect(-200, -200, W + 400, H + 400);

  // Subtle vertical wallpaper stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let x = -120; x < W + 120; x += 96) {
    ctx.fillRect(x, -100, 38, H + 200);
  }

  // Starry Night Window (upper-left) with crescent moon & diagonal moonlight beam!
  ctx.save();
  ctx.fillStyle = '#0A1026';
  ctx.strokeStyle = '#3B4878';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(85, 240, 340, 420, 18);
  ctx.fill();
  ctx.stroke();

  // Twinkling stars inside window
  const stars = [
    [140, 310, 4],
    [220, 285, 3],
    [350, 330, 4.5],
    [175, 420, 3],
    [320, 460, 3.5],
    [255, 365, 3],
  ];
  stars.forEach(([sx, sy, sr], idx) => {
    const tw = 0.45 + 0.55 * Math.sin(t * 3.5 + idx * 1.4);
    ctx.fillStyle = `rgba(255, 245, 200, ${tw.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  });

  // Crescent Moon
  ctx.fillStyle = '#FFE999';
  ctx.beginPath();
  ctx.arc(335, 340, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0A1026';
  ctx.beginPath();
  ctx.arc(352, 330, 34, 0, Math.PI * 2);
  ctx.fill();

  // Window mullions
  ctx.strokeStyle = '#3B4878';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(255, 240);
  ctx.lineTo(255, 660);
  ctx.moveTo(85, 450);
  ctx.lineTo(425, 450);
  ctx.stroke();

  // Soft diagonal moonlight shaft across room
  const moonRay = ctx.createLinearGradient(150, 320, 880, 1450);
  moonRay.addColorStop(0, 'rgba(130, 195, 255, 0.12)');
  moonRay.addColorStop(1, 'rgba(130, 195, 255, 0)');
  ctx.fillStyle = moonRay;
  ctx.beginPath();
  ctx.moveTo(85, 660);
  ctx.lineTo(425, 240);
  ctx.lineTo(1080, 1180);
  ctx.lineTo(620, 1600);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Framed retro space poster on right wall
  ctx.save();
  ctx.fillStyle = '#212B59';
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(720, 310, 230, 290, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FF9E2C';
  ctx.beginPath();
  ctx.arc(835, 445, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFE484';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(835, 445, 92, 22, -0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Wooden floor & baseboard
  ctx.fillStyle = '#1E1A33';
  ctx.fillRect(-200, 1410, W + 400, 620);
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-200, 1410);
  ctx.lineTo(W + 200, 1410);
  ctx.stroke();

  // Warm glowing bedside nightstand & lamp on right
  if (lampGlow > 0.05) {
    const lg = ctx.createRadialGradient(895, 945, 20, 895, 945, 360 * lampGlow);
    lg.addColorStop(0, 'rgba(255, 204, 102, 0.42)');
    lg.addColorStop(0.55, 'rgba(255, 160, 72, 0.14)');
    lg.addColorStop(1, 'rgba(255, 160, 72, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(895, 945, 360 * lampGlow, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nightstand
  ctx.fillStyle = P.wood;
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(795, 1085, 200, 330, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = P.woodDark;
  ctx.fillRect(815, 1125, 160, 92);
  ctx.strokeRect(815, 1125, 160, 92);
  // Lamp base + shade
  ctx.fillStyle = '#D9B166';
  ctx.beginPath();
  ctx.roundRect(875, 1015, 40, 70, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFE394';
  ctx.beginPath();
  ctx.moveTo(825, 1018);
  ctx.lineTo(855, 915);
  ctx.lineTo(935, 915);
  ctx.lineTo(965, 1018);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// Stylized Bed + Fluffy Pillow + Blanket (Layerable around Mert!)
// ---------------------------------------------------------------------------
function drawBedBack(ctx: CanvasRenderingContext2D, cx = 420, bedY = 1230) {
  ctx.save();
  // Wooden Headboard
  ctx.fillStyle = P.wood;
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(cx - 295, bedY - 290, 590, 290, [26, 26, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Inner carved wood panel
  ctx.fillStyle = P.woodDark;
  ctx.beginPath();
  ctx.roundRect(cx - 255, bedY - 250, 510, 190, 14);
  ctx.fill();
  ctx.stroke();

  // Fluffy pillow
  ctx.fillStyle = P.pillow;
  ctx.beginPath();
  ctx.roundRect(cx - 205, bedY - 120, 410, 128, 48);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBedFrontDuvet(
  ctx: CanvasRenderingContext2D,
  cx = 420,
  bedY = 1230,
  lift = 0
) {
  ctx.save();
  // Mattress base
  ctx.fillStyle = '#E8EEF9';
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(cx - 320, bedY + 12, 640, 190, 26);
  ctx.fill();
  ctx.stroke();

  // Plush cozy blue duvet (can bounce upward when Mert jolts!)
  const dg = ctx.createLinearGradient(cx, bedY - 25 - lift, cx, bedY + 240);
  dg.addColorStop(0, '#4E94F2');
  dg.addColorStop(0.55, P.duvet);
  dg.addColorStop(1, P.duvetShade);
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.moveTo(cx - 335, bedY + 30 - lift * 0.6);
  ctx.quadraticCurveTo(cx - 110, bedY - 52 - lift, cx + 10, bedY - 18 - lift * 0.8);
  ctx.quadraticCurveTo(cx + 150, bedY - 46 - lift, cx + 335, bedY + 28 - lift * 0.5);
  ctx.lineTo(cx + 345, bedY + 265);
  ctx.quadraticCurveTo(cx, bedY + 290, cx - 345, bedY + 265);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // White folded blanket cuff at top
  ctx.fillStyle = '#F5F8FF';
  ctx.beginPath();
  ctx.moveTo(cx - 315, bedY + 12 - lift * 0.5);
  ctx.quadraticCurveTo(cx, bedY - 62 - lift, cx + 315, bedY + 12 - lift * 0.5);
  ctx.quadraticCurveTo(cx, bedY - 12 - lift * 0.7, cx - 315, bedY + 12 - lift * 0.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Comic Brain Operator Character (Headset + Panicked Eyes inside Brain HQ!)
// ---------------------------------------------------------------------------
function drawBrainOperator(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number,
  mood: 'chill' | 'panic' | 'slam'
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bounce = mood === 'panic' ? Math.abs(Math.sin(t * 22)) * -18 : Math.sin(t * 4) * 5;
  ctx.translate(0, bounce);

  // Cute squishy pink brain body with folds
  const bg = ctx.createRadialGradient(-20, -35, 14, 0, 0, 95);
  bg.addColorStop(0, '#FFA3CB');
  bg.addColorStop(0.65, P.pinkBrain);
  bg.addColorStop(1, P.pinkBrainDark);
  ctx.fillStyle = bg;
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 7;

  // Main cloud-like brain silhouette
  ctx.beginPath();
  ctx.arc(-44, -18, 42, 0, Math.PI * 2);
  ctx.arc(44, -18, 42, 0, Math.PI * 2);
  ctx.arc(-26, -54, 42, 0, Math.PI * 2);
  ctx.arc(26, -54, 42, 0, Math.PI * 2);
  ctx.arc(0, 8, 52, 0, Math.PI * 2);
  ctx.fill();

  // Crisp outer contour
  ctx.beginPath();
  ctx.ellipse(0, -24, 86, 68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute inner brain squiggles
  ctx.strokeStyle = '#B53870';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-48, -56);
  ctx.quadraticCurveTo(-24, -74, -8, -52);
  ctx.moveTo(12, -56);
  ctx.quadraticCurveTo(36, -74, 52, -50);
  ctx.moveTo(0, -86);
  ctx.lineTo(0, -52);
  ctx.stroke();

  // Operator Headset + Mic!
  ctx.strokeStyle = '#252B3B';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, -24, 92, -Math.PI * 0.92, -Math.PI * 0.08);
  ctx.stroke();
  // Earcups
  ctx.fillStyle = '#32E6FF';
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-98, -42, 22, 46, 10);
  ctx.roundRect(76, -42, 22, 46, 10);
  ctx.fill();
  ctx.stroke();
  // Mic boom
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(84, -12);
  ctx.quadraticCurveTo(64, 24, 24, 18);
  ctx.stroke();
  ctx.fillStyle = '#252B3B';
  ctx.beginPath();
  ctx.arc(22, 18, 7, 0, Math.PI * 2);
  ctx.fill();

  // Expressive Eyes
  if (mood === 'panic' || mood === 'slam') {
    [-26, 26].forEach((ex) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(ex, -20, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = P.ink;
      ctx.beginPath();
      ctx.arc(ex + Math.sin(t * 24) * 3, -20, 6.5, 0, Math.PI * 2);
      ctx.fill();
    });
    // Wide screaming mouth
    ctx.fillStyle = '#731426';
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(0, 14, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Relaxed chill eyes
    [-24, 24].forEach((ex) => {
      ctx.fillStyle = P.ink;
      ctx.beginPath();
      ctx.ellipse(ex, -20, 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, 2, 16, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Little stick arms waving in panic or slamming down!
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  if (mood === 'panic') {
    const w = Math.sin(t * 28) * 28;
    ctx.beginPath();
    ctx.moveTo(-78, 2);
    ctx.lineTo(-125, -55 + w);
    ctx.moveTo(78, 2);
    ctx.lineTo(125, -55 - w);
    ctx.stroke();
  } else if (mood === 'slam') {
    ctx.beginPath();
    ctx.moveTo(-72, 12);
    ctx.lineTo(-42, 86);
    ctx.moveTo(72, 12);
    ctx.lineTo(42, 86);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-78, 12);
    ctx.lineTo(-105, 58);
    ctx.moveTo(78, 12);
    ctx.lineTo(105, 58);
    ctx.stroke();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// SHOT 1 (0.00 -> 6.86s): 0.0s Dream Void Drop -> Bedroom Jolt -> oriwoodkid SPAWN!
// ---------------------------------------------------------------------------
function renderShot1BedDropHook(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const wakeCut = 1.05; // Hard smash-cut right as Mert yells "Ah! Yine boşluğa düştüm!"
  const spawnT = 3.82; // oriwoodkid teleports right beside Mert's bed with glowing cyan/gold POP!

  if (localT < wakeCut) {
    // ANGLE 1 (0.00 -> 1.32s): VERTIGO TOP-DOWN SPINNING DREAM FREE-FALL!
    const fallP = easeInOutCubic(remap(localT, 0, wakeCut));
    withDynamicCamera(
      ctx,
      {
        zoom: lerp(1.04, 1.38, fallP),
        tilt: lerp(-0.14, 0.18, fallP),
        shake: lerp(5, 16, fallP),
        t: localT,
      },
      () => {
        // Surreal violet-indigo endless vortex void
        const vg = ctx.createRadialGradient(W / 2, H * 0.45, 60, W / 2, H * 0.45, 1150);
        vg.addColorStop(0, '#5A2AA8');
        vg.addColorStop(0.45, P.dreamPurple);
        vg.addColorStop(1, P.dreamDeep);
        ctx.fillStyle = vg;
        ctx.fillRect(-200, -200, W + 400, H + 400);

        // Swirling concentric vortex rings rushing upward past camera
        for (let r = 0; r < 7; r++) {
          const phase = (localT * 2.4 + r / 7) % 1;
          const rad = lerp(120, 1180, phase * phase);
          ctx.strokeStyle = `rgba(130, 225, 255, ${(0.34 * (1 - phase)).toFixed(3)})`;
          ctx.lineWidth = lerp(4, 18, phase);
          ctx.beginPath();
          ctx.ellipse(W / 2, H * 0.46, rad, rad * 0.72, localT * 0.6 + r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Surreal floating dream stairs rushing upward past falling Mert!
        for (let st = 0; st < 5; st++) {
          const sp = (localT * 1.9 + st * 0.22) % 1;
          const sy = lerp(H + 180, -220, sp);
          const sx = st % 2 === 0 ? 150 + st * 35 : W - 260 - st * 30;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate((st % 2 === 0 ? 1 : -1) * (0.28 + sp * 0.4));
          ctx.fillStyle = '#C9B3FF';
          ctx.strokeStyle = P.ink;
          ctx.lineWidth = 6;
          ctx.fillRect(-95, -24, 190, 48);
          ctx.strokeRect(-95, -24, 190, 48);
          ctx.restore();
        }

        // High-velocity vertical falling speedlines!
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 5;
        for (let i = 0; i < 20; i++) {
          const lx = ((i * 73) % (W + 120)) - 60;
          const ly = ((localT * 2400 + i * 210) % (H + 400)) - 200;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx, ly - 190);
          ctx.stroke();
        }

        // Tumbling panicked Mert falling head-first through the void!
        ctx.save();
        ctx.translate(W * 0.5, lerp(620, 960, fallP));
        ctx.rotate(lerp(-0.42, 0.52, fallP));
        drawStudioChar(ctx, {
          role: 'mert',
          x: 0,
          y: 120,
          scale: lerp(1.12, 1.48, fallP),
          facing: 1,
          t: localT * 2.8,
          emotion: 'shock',
          talking: true,
          leftArmAngle: -2.55 + Math.sin(localT * 30) * 0.3,
          rightArmAngle: -0.6 - Math.sin(localT * 30) * 0.3,
        });
        ctx.restore();

        drawComicTag(ctx, 'AAA!! DÜŞÜYORUM!!', W * 0.5, 420, localT + 0.08, {
          size: 66,
          color: '#FFE45E',
          bg: P.warnRed,
          angle: -0.08,
        });
      }
    );
  } else {
    // ANGLE 2 (1.32 -> 5.60s): DYNAMIC LOW-ANGLE BEDROOM JOLT -> oriwoodkid TELEPORT SPAWN!
    const bT = localT - wakeCut;
    const joltSpring = Math.sin(clamp01(bT / 0.42) * Math.PI);
    const whipIn = 1 - easeOutCubic(remap(bT, 0, 0.14));
    const spawnAge = localT - spawnT;
    const spawnPop = spawnAge >= 0 ? easeOutBack(remap(spawnAge, 0, 0.32), 1.85) : 0;

    // Camera smoothly shifts from tight tilted angle on Mert -> wider two-shot as oriwoodkid SPAWNS!
    const panShift = easeInOutCubic(remap(localT, spawnT - 0.15, spawnT + 0.45));
    const camZoom = lerp(1.18, 1.03, panShift);
    const camTilt = lerp(-0.045, 0.02, panShift);
    const camPanX = lerp(95, -20, panShift);
    const impactShake =
      bT < 0.32
        ? (1 - bT / 0.32) * 18
        : spawnAge >= 0 && spawnAge < 0.25
        ? (1 - spawnAge / 0.25) * 12
        : 0;

    withDynamicCamera(
      ctx,
      {
        zoom: camZoom,
        tilt: camTilt,
        panX: camPanX + whipIn * 360,
        shake: impactShake,
        t: localT,
      },
      () => {
        drawBedroomBg(ctx, localT, 1);
        drawBedBack(ctx, 380, 1230);

        // Mert jolting straight up out of bed clutching the duvet!
        const mertJumpY = -joltSpring * 115;
        const mertTalk =
          (localT >= 1.05 && localT <= 1.88) || (localT >= 2.2 && localT <= 3.78);
        drawStudioChar(ctx, {
          role: 'mert',
          x: 375,
          y: 1110 + mertJumpY,
          scale: 1.08,
          facing: 1,
          t: localT * 1.4,
          emotion: localT < spawnT + 0.2 ? 'shock' : 'worried',
          talking: mertTalk,
          leftArmAngle: localT < 2.2 ? -2.3 : 1.7,
          rightArmAngle: localT < 2.2 ? -0.8 : -0.5 + Math.sin(localT * 12) * 0.18,
        });

        // Bed duvet bounces dramatically with Mert!
        drawBedFrontDuvet(ctx, 380, 1230, joltSpring * 68);

        // Flying sweat droplets on initial wake-up shock
        if (bT < 0.9) {
          const sf = 1 - bT / 0.9;
          ctx.fillStyle = `rgba(120, 232, 255, ${sf.toFixed(2)})`;
          [-1, 1].forEach((dir) => {
            ctx.beginPath();
            ctx.arc(375 + dir * (110 + bT * 140), 790 - bT * 90 + bT * bT * 260, 13 * sf, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // oriwoodkid TELEPORTS / SPAWNS right beside the bed at spawnT = 3.82s!!
        if (spawnAge >= 0) {
          const hoverY = Math.sin(spawnAge * 5.2) * 8;
          const oriX = 815;
          const oriY = lerp(960, 1140, easeOutCubic(remap(spawnAge, 0, 0.34))) + hoverY;

          // Glow aura behind oriwoodkid right after spawn
          const glowFade = Math.max(0.25, 1 - spawnAge * 0.35);
          const sg = ctx.createRadialGradient(oriX, oriY - 120, 20, oriX, oriY - 120, 240);
          sg.addColorStop(0, `rgba(50, 230, 255, ${(glowFade * 0.55).toFixed(2)})`);
          sg.addColorStop(1, 'rgba(50, 230, 255, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(oriX, oriY - 120, 240, 0, Math.PI * 2);
          ctx.fill();

          const orhanTalk =
            (localT >= 3.88 && localT <= 4.74) || (localT >= 4.92 && localT <= 6.96);
          ctx.save();
          ctx.translate(oriX, oriY);
          ctx.scale(spawnPop, spawnPop);
          drawStudioChar(ctx, {
            role: 'narrator',
            x: 0,
            y: 0,
            scale: 1.12,
            facing: -1,
            t: localT,
            emotion: spawnAge < 1.15 ? 'wink' : 'determined',
            talking: orhanTalk,
            leftArmAngle: 1.9 + Math.sin(localT * 8) * 0.14,
            rightArmAngle: -0.95 + Math.sin(localT * 9) * 0.16,
          });
          ctx.restore();

          // Portal shockwave + clouds drawn ON TOP for crisp comic spawn POP!
          drawSpawnPortal(ctx, oriX, oriY - 95, spawnAge);

          if (spawnAge < 1.25) {
            drawComicTag(ctx, 'POOF!! ⚡', Math.min(735, oriX - 20), 620, spawnAge, {
              size: 52,
              color: P.ink,
              bg: P.cyan,
              angle: 0.08,
              maxW: 320,
            });
          }
        }
      }
    );

    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'y', 'rgba(130, 210, 255, 0.55)');
    }
  }

  // Exact acoustic-synced karaoke-pop subtitles (hypnic_duet_narration.mp3)!
  drawKaraokePopSubtitle(ctx, localT, [
    { start: 0.0, end: 1.95, speaker: 'mert', words: [{ text: 'AH!!', accent: P.warnRed }, { text: 'Yine boşluğa düştüm!' }] },
    { start: 2.15, end: 3.8, speaker: 'mert', words: [{ text: 'Düz yataktayım,' }, { text: 'niye düşüyorum?!', accent: P.cyan }] },
    { start: 3.86, end: 4.86, words: [{ text: 'Rahat ol' }, { text: 'Mert...', accent: P.cyan }] },
    { start: 4.86, end: dur + 0.05, words: [{ text: 'Beynin' }, { text: 'ÖLMEDİĞİNİ', accent: P.warnRed }, { text: 'test etti!' }] },
  ]);
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 2 (7.02 -> 13.34s): Silence Drop Mert Extreme Close-Up -> oriwoodkid Holo HUD!
// ---------------------------------------------------------------------------
function renderShot2MertReaction(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const switchT = 2.1; // 0.00-2.10s: Mert extreme shock close-up (Silence Drop!) -> 2.10-6.32s: oriwoodkid Hero Shot!

  if (localT < switchT) {
    // ANGLE 3: EXTREME DUTCH-TILT FOREGROUND CLOSE-UP ON MERT (SILENCE DROP MOMENT!)
    const punch = easeOutBack(remap(localT, 0, 0.22), 1.4);
    const zoom = lerp(1.12, 1.24, easeOutCubic(remap(localT, 0, switchT)));

    withDynamicCamera(
      ctx,
      {
        zoom: zoom * lerp(0.92, 1.0, punch),
        tilt: -0.07,
        shake: localT < 0.24 ? (1 - localT / 0.24) * 14 : 0,
        t: localT,
      },
      () => {
        drawBedroomBg(ctx, localT + 5.6, 0.7);
        // Dramatic dark spotlight vignette behind Mert during silence drop
        ctx.fillStyle = 'rgba(10, 12, 28, 0.45)';
        ctx.fillRect(-200, -200, W + 400, H + 400);

        // Anime shock lines radiating behind Mert's head!
        ctx.save();
        ctx.translate(W * 0.5, 860);
        ctx.strokeStyle = 'rgba(255, 70, 95, 0.34)';
        ctx.lineWidth = 7;
        for (let i = 0; i < 20; i++) {
          const ang = (i / 20) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 260, Math.sin(ang) * 260);
          ctx.lineTo(Math.cos(ang) * 900, Math.sin(ang) * 900);
          ctx.stroke();
        }
        ctx.restore();

        // HUGE foreground Mert face!
        const mertTalk =
          (localT >= 0.08 && localT <= 0.45) || (localT >= 0.68 && localT <= 2.08);
        drawStudioChar(ctx, {
          role: 'mert',
          x: W * 0.5,
          y: 1250,
          scale: 1.72,
          facing: 1,
          t: localT * 1.5,
          emotion: 'shock',
          talking: mertTalk,
          leftArmAngle: -2.4,
          rightArmAngle: -0.75,
        });

        if (localT > 0.65) {
          drawComicTag(ctx, 'ÖLMEDİĞİMİ Mİ?!', W * 0.5, 480, localT - 0.65, {
            size: 64,
            color: '#FFFFFF',
            bg: P.warnRed,
            angle: -0.05,
          });
        }
      }
    );
  } else {
    // ANGLE 4: WHIP-PAN LOW-ANGLE HERO SHOT ON ORIWOODKID + GLOWING HOLOGRAPHIC BRAIN HUD!
    const oT = localT - switchT;
    const whipIn = 1 - easeOutCubic(remap(oT, 0, 0.14));
    const hudPop = easeOutBack(remap(oT, 0.35, 0.78), 1.5);

    withDynamicCamera(
      ctx,
      {
        zoom: lerp(1.04, 1.14, easeOutCubic(remap(oT, 0, dur - switchT))),
        tilt: 0.03,
        panX: whipIn * -420,
        t: localT,
      },
      () => {
        drawBedroomBg(ctx, localT + 6.86, 1.15);

        // Glowing Holographic Brain Science Panel floating upper-center!
        ctx.save();
        ctx.translate(W * 0.5, 590);
        ctx.scale(hudPop, hudPop);

        // Cyan hologram glow backing
        const hg = ctx.createRadialGradient(0, 0, 20, 0, 0, 320);
        hg.addColorStop(0, 'rgba(50, 230, 255, 0.34)');
        hg.addColorStop(1, 'rgba(50, 230, 255, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(0, 0, 320, 0, Math.PI * 2);
        ctx.fill();

        // Hologram glass card
        ctx.fillStyle = 'rgba(12, 28, 54, 0.88)';
        ctx.strokeStyle = P.cyan;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(-370, -165, 740, 330, 28);
        ctx.fill();
        ctx.stroke();

        // Corner brackets + scanline
        ctx.fillStyle = 'rgba(50, 230, 255, 0.14)';
        const scanY = -140 + ((localT * 180) % 280);
        ctx.fillRect(-355, scanY, 710, 12);

        // Mini glowing brain icon on left of HUD
        drawBrainOperator(ctx, -235, 18, 0.72, localT, 'chill');

        // Crisp science label
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `900 26px ${FONT_MONO}`;
        ctx.fillStyle = P.cyan;
        ctx.fillText('BİLİMSEL ADI · UYKU REFLEKSİ', -110, -78);

        ctx.font = `900 54px ${FONT_DISPLAY}`;
        ctx.fillStyle = P.gold;
        ctx.fillText('HİPNİK', -110, -10);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('SIÇRAMA', -110, 52);

        ctx.font = `700 24px ${FONT_MONO}`;
        ctx.fillStyle = P.cyanSoft;
        ctx.fillText("İNSANLARIN %70'İ YAŞIYOR!", -110, 114);
        ctx.restore();

        // oriwoodkid hero foreground presenting the hologram (winks on cheeky chuckle!)
        const orhanTalk =
          (localT >= 2.22 && localT <= 2.48) ||
          (localT >= 2.58 && localT <= 4.3) ||
          (localT >= 4.58 && localT <= 6.26);
        drawStudioChar(ctx, {
          role: 'narrator',
          x: 560,
          y: 1210,
          scale: 1.38,
          facing: -1,
          t: localT,
          emotion: oT < 0.5 ? 'wink' : 'determined',
          talking: orhanTalk,
          leftArmAngle: 1.9,
          rightArmAngle: -1.15 + Math.sin(localT * 10) * 0.15,
        });
      }
    );

    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(50, 230, 255, 0.5)');
    }
  }

  drawKaraokePopSubtitle(ctx, localT, [
    { start: 0.05, end: 0.65, speaker: 'mert', words: [{ text: 'NE?!', accent: P.warnRed }] },
    { start: 0.65, end: 2.15, speaker: 'mert', words: [{ text: 'Ölmediğimi mi' }, { text: 'TEST ETTİ?!', accent: P.gold }] },
    { start: 2.55, end: 4.45, words: [{ text: 'Buna' }, { text: 'HİPNİK SIÇRAMA', accent: P.cyan }, { text: 'deniyor!' }] },
    { start: 4.5, end: dur + 0.05, words: [{ text: 'Bak kafanda' }, { text: 'AZ ÖNCE NE OLDU!', accent: P.gold }] },
  ]);
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 3 (13.27 -> 22.59s): Inside Brain HQ — 3 Rapid Angles (Calm -> RED ALARM -> BUTTON SLAM!)
// ---------------------------------------------------------------------------
function renderShot3BrainControlRoom(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const alarmT = 4.45; // 0.00-4.45s: Calm BPM dropping -> 4.45-7.55s: RED ALARM PANIC -> 7.55-9.32s: GIANT RED BUTTON SLAM!
  const slamT = 7.55;

  if (localT < slamT) {
    const isAlarm = localT >= alarmT;
    const alarmAge = Math.max(0, localT - alarmT);
    const sirenFlash = isAlarm ? 0.5 + 0.5 * Math.sin(alarmAge * 16) : 0;
    const zoom = isAlarm
      ? lerp(1.12, 1.24, easeOutCubic(remap(alarmAge, 0, slamT - alarmT)))
      : lerp(1.0, 1.08, easeOutCubic(remap(localT, 0, alarmT)));

    withDynamicCamera(
      ctx,
      {
        zoom,
        tilt: isAlarm ? -0.055 * easeOutCubic(remap(alarmAge, 0, 0.25)) : 0.01,
        shake: isAlarm && alarmAge < 0.35 ? (1 - alarmAge / 0.35) * 16 : isAlarm ? 4 : 0,
        t: localT,
      },
      () => {
        // Sci-fi Neural Command Center backdrop
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, isAlarm ? '#2A0B18' : '#0B162C');
        bg.addColorStop(0.55, isAlarm ? '#421022' : '#13284A');
        bg.addColorStop(1, '#090D1C');
        ctx.fillStyle = bg;
        ctx.fillRect(-200, -200, W + 400, H + 400);

        // Glowing neural grid lines
        ctx.strokeStyle = isAlarm
          ? `rgba(255, 60, 80, ${(0.12 + sirenFlash * 0.14).toFixed(2)})`
          : 'rgba(50, 230, 255, 0.1)';
        ctx.lineWidth = 2;
        for (let gx = -100; gx <= W + 100; gx += 75) {
          ctx.beginPath();
          ctx.moveTo(gx, -100);
          ctx.lineTo(gx, H + 100);
          ctx.stroke();
        }
        for (let gy = -100; gy <= H + 100; gy += 75) {
          ctx.beginPath();
          ctx.moveTo(-100, gy);
          ctx.lineTo(W + 100, gy);
          ctx.stroke();
        }

        // Top rotating red siren beacon when alarm triggers!
        if (isAlarm) {
          const sg = ctx.createRadialGradient(W / 2, 220, 20, W / 2, 220, 520);
          sg.addColorStop(0, `rgba(255, 45, 70, ${(0.55 * sirenFlash).toFixed(2)})`);
          sg.addColorStop(1, 'rgba(255, 45, 70, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(W / 2, 220, 520, 0, Math.PI * 2);
          ctx.fill();
        }

        // Giant Main Monitor Screen (EKG Heartbeat + Muscle Tension!)
        ctx.save();
        ctx.fillStyle = '#0A1324';
        ctx.strokeStyle = isAlarm ? P.warnRed : P.cyan;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.roundRect(110, 310, 860, 410, 28);
        ctx.fill();
        ctx.stroke();

        // Live BPM readout dropping from 78 -> 52 BPM!
        const bpm = Math.round(lerp(78, 52, easeInOutCubic(remap(localT, 0, alarmT + 0.5))));
        ctx.font = `900 32px ${FONT_MONO}`;
        ctx.fillStyle = isAlarm ? P.warnRed : P.okGreen;
        ctx.textAlign = 'left';
        ctx.fillText(isAlarm ? '⚠️ ACİL DURUM: DÜŞÜYORUZ?!' : '● UYKU MODU · NABIZ', 155, 378);

        ctx.font = `900 84px ${FONT_DISPLAY}`;
        ctx.fillStyle = isAlarm ? P.warnRed : P.cyan;
        ctx.textAlign = 'right';
        ctx.fillText(`${bpm} BPM`, 925, 392);

        // Live scrolling EKG waveform
        ctx.strokeStyle = isAlarm ? P.warnRed : P.okGreen;
        ctx.lineWidth = 7;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i <= 740; i += 8) {
          const x = 165 + i;
          const phase = ((i / 140) - localT * (isAlarm ? 1.6 : 1.1) + 10) % 1;
          let waveY = 0;
          if (phase > 0.35 && phase < 0.42) waveY = -22;
          else if (phase >= 0.42 && phase < 0.48) waveY = -95 * (isAlarm ? 1.15 : 0.78);
          else if (phase >= 0.48 && phase < 0.54) waveY = 44;
          else if (phase >= 0.54 && phase < 0.62) waveY = -14;
          const y = 545 + waveY;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Muscle tension progress bar draining down!
        const musclePct = lerp(0.85, 0.14, easeInOutCubic(remap(localT, 0, alarmT + 0.4)));
        ctx.font = `800 26px ${FONT_MONO}`;
        ctx.fillStyle = '#CFE0FF';
        ctx.textAlign = 'left';
        ctx.fillText('KAS GERGİNLİĞİ:', 165, 658);
        ctx.fillStyle = '#1B2845';
        ctx.beginPath();
        ctx.roundRect(435, 636, 480, 38, 19);
        ctx.fill();
        ctx.fillStyle = isAlarm ? P.warnRed : P.gold;
        ctx.beginPath();
        ctx.roundRect(439, 640, Math.max(24, 472 * musclePct), 30, 15);
        ctx.fill();
        ctx.restore();

        // Control Desk Foreground + Panicking Brain Operator!
        drawBrainOperator(
          ctx,
          W * 0.5,
          960,
          1.35,
          localT,
          isAlarm ? 'panic' : 'chill'
        );

        // Futuristic Control Console Desk
        ctx.fillStyle = '#243052';
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(40, 1080);
        ctx.lineTo(W - 40, 1080);
        ctx.lineTo(W + 60, 1340);
        ctx.lineTo(-60, 1340);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Mini glowing red panic button on desk waiting to be slammed!
        ctx.fillStyle = '#991B26';
        ctx.beginPath();
        ctx.ellipse(W * 0.5, 1175, 115, 42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = P.warnRed;
        ctx.beginPath();
        ctx.ellipse(W * 0.5, 1152, 95, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (isAlarm) {
          drawComicTag(ctx, 'EYVAH! DÜŞÜYORUZ!!', W * 0.5, 250, alarmAge, {
            size: 56,
            color: '#FFE45E',
            bg: P.warnRed,
            angle: 0.04,
          });
        }
      }
    );
  } else {
    // ANGLE 6 (4.95 -> 7.20s): EXTREME DRAMATIC TOP-ANGLE ZOOM ON THE GIANT RED BUTTON SLAM!!
    const sT = localT - slamT;
    const hitT = 0.85; // Operator slams both fists onto the giant button at sT = 0.85s!
    const pressed = easeOutCubic(remap(sT, hitT, hitT + 0.14));
    const impactShake = sT >= hitT && sT < hitT + 0.45 ? (1 - (sT - hitT) / 0.45) * 26 : 0;

    withDynamicCamera(
      ctx,
      {
        zoom: lerp(1.06, 1.28, easeInOutCubic(remap(sT, 0, hitT + 0.2))),
        tilt: lerp(0.05, -0.04, pressed),
        shake: impactShake,
        t: localT,
      },
      () => {
        // Intense glowing crimson-navy focus background
        const bg = ctx.createRadialGradient(W / 2, 980, 60, W / 2, 980, 900);
        bg.addColorStop(0, pressed > 0.3 ? '#6E1426' : '#2C1838');
        bg.addColorStop(1, '#090B17');
        ctx.fillStyle = bg;
        ctx.fillRect(-200, -200, W + 400, H + 400);

        // Electric shockwave flash on button slam!
        if (sT >= hitT) {
          const ringP = clamp01((sT - hitT) / 0.65);
          ctx.strokeStyle = `rgba(255, 216, 77, ${(1 - ringP).toFixed(2)})`;
          ctx.lineWidth = lerp(26, 4, ringP);
          ctx.beginPath();
          ctx.arc(W / 2, 1020, lerp(120, 640, easeOutCubic(ringP)), 0, Math.PI * 2);
          ctx.stroke();

          // Jagged electric bolts firing downward out of the button!
          ctx.strokeStyle = P.cyan;
          ctx.lineWidth = 10;
          [-180, 0, 180].forEach((ox, idx) => {
            ctx.beginPath();
            ctx.moveTo(W / 2 + ox, 1140);
            ctx.lineTo(W / 2 + ox - 35 + Math.sin(localT * 40 + idx) * 20, 1280);
            ctx.lineTo(W / 2 + ox + 35, 1410);
            ctx.lineTo(W / 2 + ox - 15, 1620);
            ctx.stroke();
          });
        }

        // Giant Metallic Button Housing
        ctx.fillStyle = '#333C57';
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.ellipse(W / 2, 1060, 320, 130, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Giant Red Emergency Button Dome (depresses sharply on slam!)
        const btnLift = lerp(75, 14, pressed);
        ctx.fillStyle = '#A31624';
        ctx.beginPath();
        ctx.ellipse(W / 2, 1045, 255, 98, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const btnG = ctx.createRadialGradient(W / 2 - 50, 995 - btnLift, 30, W / 2, 1025 - btnLift, 260);
        btnG.addColorStop(0, '#FF6B7A');
        btnG.addColorStop(0.55, P.warnRed);
        btnG.addColorStop(1, '#B81424');
        ctx.fillStyle = btnG;
        ctx.beginPath();
        ctx.ellipse(W / 2, 1020 - btnLift, 248, 92, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Crisp label on button top
        ctx.font = `900 58px ${FONT_DISPLAY}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('ACİL ŞOK!', W / 2, 1020 - btnLift);

        // Brain Operator diving straight onto the giant button!
        const opY = lerp(520, 815, easeInOutCubic(remap(sT, 0.25, hitT)));
        drawBrainOperator(ctx, W / 2, opY, 1.48, localT, 'slam');

        if (sT >= hitT) {
          drawComicTag(ctx, 'ŞAK!! ⚡', W / 2, 430, sT - hitT, {
            size: 86,
            color: P.ink,
            bg: P.gold,
            angle: -0.07,
          });
        }
      }
    );
  }

  drawKaraokePopSubtitle(ctx, localT, [
    { start: 0.1, end: 2.45, words: [{ text: 'Uykuya dalarken' }, { text: 'NABZIN', accent: P.cyan }, { text: 'yavaşlıyor,' }] },
    { start: 2.5, end: 4.35, words: [{ text: 'kasların' }, { text: 'TAMAMEN', accent: P.gold }, { text: 'gevşiyor.' }] },
    { start: 4.5, end: 7.55, words: [{ text: '"EYVAH,' }, { text: 'DÜŞÜYORUZ!"', accent: P.warnRed }, { text: 'sanıp...' }] },
    { start: 7.6, end: dur + 0.05, words: [{ text: 'ACİL ŞOK', accent: P.gold }, { text: 'butonuna basıyor!' }] },
  ]);
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 4 (22.59 -> 30.86s): Diagonal X-Ray Nerve Lightning -> Bedroom Recoil + oriwoodkid!
// ---------------------------------------------------------------------------
function renderShot4ShockJolt(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const splitT = 3.3; // 0.00-3.30s: Diagonal X-Ray Lightning -> 3.30-8.27s: Real bedroom recoil + oriwoodkid wink!

  if (localT < splitT) {
    // ANGLE 7: SLEEK DIAGONAL X-RAY CUTAWAY — 300 KM/H ELECTRIC SIGNAL DOWN NERVES!
    const boltP = easeOutCubic(remap(localT, 0.2, 2.2));
    withDynamicCamera(
      ctx,
      {
        zoom: lerp(1.04, 1.18, easeOutCubic(remap(localT, 0, splitT))),
        tilt: -0.06,
        shake: localT > 0.35 && localT < 1.1 ? 8 : 0,
        t: localT,
      },
      () => {
        // Deep Medical X-Ray Cyan/Navy Backdrop
        const xg = ctx.createLinearGradient(0, 0, W, H);
        xg.addColorStop(0, '#041226');
        xg.addColorStop(0.5, '#082542');
        xg.addColorStop(1, '#041022');
        ctx.fillStyle = xg;
        ctx.fillRect(-200, -200, W + 400, H + 400);

        // X-Ray silhouette of sleeping Mert diagonally across frame
        ctx.save();
        ctx.translate(W * 0.5, 860);
        ctx.rotate(0.18);

        // Translucent glowing body contour
        ctx.fillStyle = 'rgba(50, 230, 255, 0.14)';
        ctx.strokeStyle = 'rgba(110, 240, 255, 0.65)';
        ctx.lineWidth = 7;
        // Head
        ctx.beginPath();
        ctx.arc(0, -340, 118, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Torso
        ctx.beginPath();
        ctx.roundRect(-115, -210, 230, 340, 80);
        ctx.fill();
        ctx.stroke();
        // Arms & Legs
        ctx.lineWidth = 46;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(50, 230, 255, 0.18)';
        ctx.beginPath();
        ctx.moveTo(-105, -145);
        ctx.lineTo(-235, 35);
        ctx.moveTo(105, -145);
        ctx.lineTo(235, 35);
        ctx.moveTo(-58, 120);
        ctx.lineTo(-98, 415);
        ctx.moveTo(58, 120);
        ctx.lineTo(98, 415);
        ctx.stroke();

        // Glowing Brain inside Head X-Ray
        const brGlow = ctx.createRadialGradient(0, -355, 10, 0, -355, 130);
        brGlow.addColorStop(0, 'rgba(255, 216, 77, 0.95)');
        brGlow.addColorStop(0.5, 'rgba(50, 230, 255, 0.45)');
        brGlow.addColorStop(1, 'rgba(50, 230, 255, 0)');
        ctx.fillStyle = brGlow;
        ctx.beginPath();
        ctx.arc(0, -355, 130, 0, Math.PI * 2);
        ctx.fill();

        // Animated Jagged Golden-Cyan Nerve Lightning Bolt racing down spine into limbs!
        const drawBolt = (pts: Array<[number, number]>, prog: number) => {
          const maxSeg = Math.max(1, Math.floor(prog * (pts.length - 1)));
          ctx.strokeStyle = P.gold;
          ctx.lineWidth = 14;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          for (let i = 0; i <= maxSeg; i++) {
            const jx = i > 0 ? Math.sin(localT * 55 + i * 7) * 10 : 0;
            if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
            else ctx.lineTo(pts[i][0] + jx, pts[i][1]);
          }
          ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 5;
          ctx.stroke();
        };

        // Central spine bolt
        drawBolt(
          [
            [0, -330],
            [18, -240],
            [-18, -140],
            [20, -25],
            [-14, 95],
          ],
          clamp01(boltP * 1.45)
        );
        // Branching arm & leg jolts once spine signal arrives!
        if (boltP > 0.35) {
          const subP = clamp01((boltP - 0.35) / 0.65);
          drawBolt(
            [
              [-14, -140],
              [-125, -60],
              [-225, 30],
            ],
            subP
          );
          drawBolt(
            [
              [14, -140],
              [125, -60],
              [225, 30],
            ],
            subP
          );
          drawBolt(
            [
              [-12, 95],
              [-55, 250],
              [-95, 405],
            ],
            subP
          );
          drawBolt(
            [
              [12, 95],
              [55, 250],
              [95, 405],
            ],
            subP
          );
        }

        ctx.restore();

        drawComicTag(ctx, '⚡ SİNİR ŞOKU!', W * 0.5, 310, localT + 0.05, {
          size: 64,
          color: P.ink,
          bg: P.gold,
          angle: 0.04,
        });
      }
    );
  } else {
    // ANGLE 8: REAL BEDROOM COMEDIC RECOIL + ORIWOODKID SLIDING IN WITH THUMBS-UP!
    const rT = localT - splitT;
    const whipIn = 1 - easeOutCubic(remap(rT, 0, 0.14));
    const jolt = Math.sin(clamp01(rT / 0.55) * Math.PI);
    const oriSlide = easeOutBack(remap(rT, 1.95, 2.5), 1.4);

    withDynamicCamera(
      ctx,
      {
        zoom: lerp(1.06, 1.13, easeOutCubic(remap(rT, 0, dur - splitT))),
        tilt: 0.025,
        panX: whipIn * 380,
        shake: rT < 0.32 ? (1 - rT / 0.32) * 16 : 0,
        t: localT,
      },
      () => {
        drawBedroomBg(ctx, localT + 22.59, 1);
        drawBedBack(ctx, 390, 1230);

        drawStudioChar(ctx, {
          role: 'mert',
          x: 385,
          y: 1105 - jolt * 135,
          scale: 1.08,
          facing: 1,
          t: localT * 1.4,
          emotion: rT < 1.5 ? 'shock' : 'sheepish',
          talking: false,
          leftArmAngle: rT < 1.1 ? -2.45 : 2.1,
          rightArmAngle: rT < 1.1 ? -0.65 : 1.05,
        });
        drawBedFrontDuvet(ctx, 390, 1230, jolt * 72);

        // oriwoodkid pops into bottom-right winking & explaining ("Beyin de 'Tamam, hâlâ hayattayız!'")!
        if (rT > 1.9) {
          drawStudioChar(ctx, {
            role: 'narrator',
            x: lerp(1240, 815, oriSlide),
            y: 1230,
            scale: 1.24,
            facing: -1,
            t: localT,
            emotion: 'wink',
            talking: localT >= 5.4 && localT <= 8.08,
            leftArmAngle: 1.9,
            rightArmAngle: -0.9 + Math.sin(localT * 10) * 0.15,
          });
          drawComicTag(ctx, 'TAMAM, HAYATTAYIZ! ✅', W * 0.5, 520, rT - 1.9, {
            size: 46,
            color: P.ink,
            bg: P.okGreen,
            angle: -0.03,
            maxW: 760,
          });
        }
      }
    );

    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(255, 216, 77, 0.5)');
    }
  }

  drawKaraokePopSubtitle(ctx, localT, [
    { start: 0.12, end: 3.25, words: [{ text: 'Kaslarına anlık' }, { text: 'ELEKTRİK', accent: P.gold }, { text: 'yolluyor!' }] },
    { start: 3.35, end: 5.25, words: [{ text: 'Sen de yatakta' }, { text: 'ZIPLAYIP', accent: P.cyan }, { text: 'uyanıyorsun!' }] },
    { start: 5.35, end: dur + 0.05, words: [{ text: 'Beyin:' }, { text: 'HÂLÂ HAYATTAYIZ!', accent: P.okGreen }] },
  ]);
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 5 (30.86 -> 38.81s): Prehistoric Jungle Tree Canopy Flashback + Reflex Catch!
// ---------------------------------------------------------------------------
function renderShot5AncestorTree(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const catchT = 4.45; // Slipping off branch -> BZZT! Electric spark -> Instant reflex catch!
  const slipP = easeInOutCubic(remap(localT, 0.8, catchT));
  const catchP = easeOutBack(remap(localT, catchT, catchT + 0.42), 1.65);
  const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.14));

  withDynamicCamera(
    ctx,
    {
      zoom: lerp(1.04, 1.22, easeInOutCubic(remap(localT, 0.4, catchT + 0.6))),
      tilt: lerp(-0.04, 0.035, catchP),
      panX: whipIn * -400,
      shake: localT >= catchT && localT < catchT + 0.3 ? (1 - (localT - catchT) / 0.3) * 16 : 0,
      t: localT,
    },
    () => {
      // Lush Prehistoric Twilight Jungle Sky
      const jg = ctx.createLinearGradient(0, 0, 0, H);
      jg.addColorStop(0, '#13263A');
      jg.addColorStop(0.5, '#1F4B4B');
      jg.addColorStop(1, '#0B1D1B');
      ctx.fillStyle = jg;
      ctx.fillRect(-200, -200, W + 400, H + 400);

      // Glowing golden full moon behind jungle canopy
      ctx.fillStyle = '#FFEAA7';
      ctx.beginPath();
      ctx.arc(820, 360, 125, 0, Math.PI * 2);
      ctx.fill();

      // Background layered jungle leaf silhouettes
      ctx.fillStyle = '#123332';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(i * 230, 1520 + (i % 2) * 80, 260, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing floating jungle fireflies
      for (let f = 0; f < 10; f++) {
        const fx = (f * 137 + Math.sin(localT * 1.4 + f) * 45) % W;
        const fy = 260 + ((f * 173 + Math.cos(localT * 1.2 + f) * 35) % 920);
        const fa = 0.4 + 0.6 * Math.sin(localT * 5 + f * 2);
        ctx.fillStyle = `rgba(255, 232, 110, ${fa.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Giant sturdy prehistoric tree trunk (left) & high horizontal branch!
      ctx.fillStyle = '#4B2F1D';
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.rect(-60, 120, 210, H);
      ctx.fill();
      ctx.stroke();

      // High swaying branch stretching across screen
      const branchFlex = Math.sin(localT * 3) * 6 + catchP * 12;
      ctx.fillStyle = '#5E3B24';
      ctx.beginPath();
      ctx.moveTo(110, 860);
      ctx.quadraticCurveTo(540, 895 + branchFlex, 1020, 825 + branchFlex);
      ctx.lineTo(1020, 905 + branchFlex);
      ctx.quadraticCurveTo(540, 985 + branchFlex, 110, 980);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Hanging jungle leaves on branch
      ctx.fillStyle = '#2B7A4B';
      [280, 780, 920].forEach((lx) => {
        ctx.beginPath();
        ctx.ellipse(lx, 935 + branchFlex, 52, 24, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Cute Cartoon Prehistoric Ancestor Character dozing -> slipping -> BZZT catching branch!
      const ancX = 520;
      const slipOffset = localT < catchT ? slipP * 115 : lerp(115, 0, catchP);
      const ancAngle = localT < catchT ? lerp(0, 0.68, slipP) : lerp(0.68, -0.05, catchP);

      ctx.save();
      ctx.translate(ancX, 855 + branchFlex + slipOffset);
      ctx.rotate(ancAngle);

      // Cute stylized cartoon stone-age sleeper (tunic + messy hair!)
      // Body
      ctx.fillStyle = '#D98C45';
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(-85, -35, 170, 95, 42);
      ctx.fill();
      ctx.stroke();
      // Spots on caveman tunic
      ctx.fillStyle = '#733D18';
      ctx.beginPath();
      ctx.arc(-30, 8, 12, 0, Math.PI * 2);
      ctx.arc(28, 22, 10, 0, Math.PI * 2);
      ctx.arc(10, -10, 9, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.fillStyle = '#F7DEC8';
      ctx.beginPath();
      ctx.arc(-95, -28, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Messy prehistoric hair tuft
      ctx.fillStyle = '#2C221E';
      ctx.beginPath();
      ctx.arc(-110, -68, 34, 0, Math.PI * 2);
      ctx.arc(-78, -74, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eyes (sleeping Zzz -> WIDE AWAKE on catch!)
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 5;
      if (localT < catchT) {
        ctx.beginPath();
        ctx.moveTo(-116, -24);
        ctx.lineTo(-92, -24);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-104, -26, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = P.ink;
        ctx.beginPath();
        ctx.arc(-102, -26, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Arms tightly grabbing the branch when reflex fires!
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (localT < catchT) {
        ctx.moveTo(-35, 25);
        ctx.lineTo(-55, 85);
        ctx.moveTo(45, 25);
        ctx.lineTo(65, 85);
      } else {
        // Gripping branch tightly!
        ctx.moveTo(-35, 18);
        ctx.lineTo(-22, 65);
        ctx.moveTo(45, 18);
        ctx.lineTo(38, 65);
      }
      ctx.stroke();
      ctx.restore();

      // Electric "BZZT!" spark above ancestor right at catchT!
      if (localT >= catchT && localT < catchT + 1.4) {
        drawComicTag(ctx, 'BZZT! YAKALADI! ⚡', ancX + 20, 620, localT - catchT, {
          size: 56,
          color: P.ink,
          bg: P.gold,
          angle: -0.05,
        });
      }
    }
  );

  // Sleek Picture-in-Picture oriwoodkid commentary badge in screen-space (never zoomed/clipped off-screen!)
  if (localT > 5.08) {
    const pipP = easeOutBack(remap(localT, 5.08, 5.52), 1.4);
    ctx.save();
    ctx.translate(805, 1085);
    ctx.scale(pipP, pipP);

    // Soft cyan drop glow
    const pg = ctx.createRadialGradient(0, 0, 120, 0, 0, 190);
    pg.addColorStop(0, 'rgba(50, 230, 255, 0.36)');
    pg.addColorStop(1, 'rgba(50, 230, 255, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 0, 190, 0, Math.PI * 2);
    ctx.fill();

    // Circle frame
    ctx.fillStyle = '#142038';
    ctx.strokeStyle = P.cyan;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, 0, 152, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Centered portrait clip (headY = -114 -> y = 118 centers face + cap cleanly inside r=146!)
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 146, 0, Math.PI * 2);
    ctx.clip();
    drawStudioChar(ctx, {
      role: 'narrator',
      x: 4,
      y: 122,
      scale: 0.88,
      facing: -1,
      t: localT,
      emotion: 'determined',
      talking: localT >= 5.08 && localT <= dur - 0.15,
      leftArmAngle: 2.0,
      rightArmAngle: 1.15,
    });
    ctx.restore();
    ctx.restore();
  }

  if (whipIn > 0.02) {
    drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(70, 220, 160, 0.45)');
  }

  drawKaraokePopSubtitle(ctx, localT, [
    { start: 0.15, end: 1.65, words: [{ text: 'Bilim insanlarına' }, { text: 'GÖRE BU,', accent: P.cyan }] },
    { start: 1.65, end: 4.55, words: [{ text: 'atalarımız' }, { text: 'AĞAÇTA UYURKEN', accent: P.gold }] },
    { start: 4.55, end: dur + 0.05, words: [{ text: 'gelişmiş bir' }, { text: 'HAYATTA KALMA', accent: P.okGreen }, { text: 'refleksi!' }] },
  ]);
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 6 (38.81 -> 44.37s): 3-Beat Rapid-Fire Montage (Caffeine -> Stress -> Sleeplessness!)
// ---------------------------------------------------------------------------
function renderShot6TriggersRapid(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const cardIdx = localT < 1.85 ? 0 : localT < 3.15 ? 1 : 2;
  const cardStart = cardIdx === 0 ? 0 : cardIdx === 1 ? 1.85 : 3.15;
  const cT = localT - cardStart;
  const pop = easeOutBack(remap(cT, 0, 0.22), 1.65);

  const themes = [
    { bg1: '#2E1A12', bg2: '#59301A', accent: P.gold, tilt: -0.045, label: '1 · AŞIRI KAFEİN' },
    { bg1: '#330F1B', bg2: '#66182C', accent: P.warnRed, tilt: 0.045, label: '2 · YOĞUN STRES' },
    { bg1: '#0D1736', bg2: '#1C3069', accent: P.cyan, tilt: -0.04, label: '3 · UYKUSUZLUK' },
  ];
  const th = themes[cardIdx];

  withDynamicCamera(
    ctx,
    {
      zoom: lerp(1.02, 1.15, easeOutCubic(remap(cT, 0, 1.8))),
      tilt: th.tilt,
      shake: cT < 0.2 ? (1 - cT / 0.2) * 14 : 0,
      t: localT,
    },
    () => {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, th.bg1);
      bg.addColorStop(0.55, th.bg2);
      bg.addColorStop(1, '#090B14');
      ctx.fillStyle = bg;
      ctx.fillRect(-200, -200, W + 400, H + 400);

      // High-energy comic radial burst behind center icon
      ctx.save();
      ctx.translate(W / 2, 760);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 8;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + localT * 0.6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 180, Math.sin(a) * 180);
        ctx.lineTo(Math.cos(a) * 650, Math.sin(a) * 650);
        ctx.stroke();
      }
      ctx.restore();

      // Top Rapid Badge
      drawComicTag(ctx, th.label, W / 2, 390, cT + 0.04, {
        size: 62,
        color: cardIdx === 1 ? '#FFFFFF' : P.ink,
        bg: th.accent,
        angle: -th.tilt * 1.2,
      });

      // Center Pop-In Hero Illustration per Trigger!
      ctx.save();
      ctx.translate(W / 2, 790);
      ctx.scale(pop, pop);

      if (cardIdx === 0) {
        // Jittery vibrating Coffee Mug + lightning!
        const jitX = Math.sin(localT * 65) * 9;
        const jitY = Math.cos(localT * 58) * 6;
        ctx.translate(jitX, jitY);

        // Handle
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 28;
        ctx.beginPath();
        ctx.arc(135, 10, 68, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(135, 10, 82, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();

        // Mug Body
        ctx.fillStyle = '#FFF5E6';
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.roundRect(-145, -130, 290, 290, [16, 16, 56, 56]);
        ctx.fill();
        ctx.stroke();

        // Dark Espresso liquid top
        ctx.fillStyle = '#4A2511';
        ctx.beginPath();
        ctx.ellipse(0, -120, 128, 32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Bold lightning bolt on mug front
        ctx.fillStyle = P.gold;
        ctx.beginPath();
        ctx.moveTo(18, -55);
        ctx.lineTo(-42, 22);
        ctx.lineTo(4, 22);
        ctx.lineTo(-22, 108);
        ctx.lineTo(48, 8);
        ctx.lineTo(4, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (cardIdx === 1) {
        // Overheated Stress Brain + Red Steaming Pressure Gauge!
        drawBrainOperator(ctx, 0, 20, 1.9, localT, 'panic');
        // Steam puffs blasting out both sides
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 6;
        [-1, 1].forEach((dir) => {
          const sp = (localT * 3) % 1;
          ctx.beginPath();
          ctx.arc(dir * (190 + sp * 95), -40 - sp * 45, 36 * (1 - sp * 0.5), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      } else {
        // 03:47 AM Glowing Smartphone illuminating bleary wide-eyed Mert!
        ctx.fillStyle = '#141A2E';
        ctx.strokeStyle = P.cyan;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.roundRect(-155, -210, 310, 420, 38);
        ctx.fill();
        ctx.stroke();

        // Glowing blue phone screen
        const sg = ctx.createLinearGradient(0, -180, 0, 180);
        sg.addColorStop(0, '#1D4ED8');
        sg.addColorStop(1, '#32E6FF');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.roundRect(-132, -180, 264, 360, 22);
        ctx.fill();

        ctx.font = `900 84px ${FONT_MONO}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('03:47', 0, -35);

        ctx.font = `900 34px ${FONT_DISPLAY}`;
        ctx.fillStyle = P.gold;
        ctx.fillText('UYUMA ARTIK!', 0, 62);
      }

      ctx.restore();
    }
  );

  drawKaraokePopSubtitle(ctx, localT, [
    { start: 0.1, end: 1.85, words: [{ text: 'Özellikle' }, { text: 'AŞIRI KAFEİN,', accent: P.gold }] },
    { start: 1.85, end: 3.15, words: [{ text: 'YOĞUN STRES', accent: P.warnRed }, { text: 've...' }] },
    { start: 3.15, end: dur + 0.05, words: [{ text: 'UYKUSUZLUKTA', accent: P.cyan }, { text: 'daha sık çalıyor!' }] },
  ]);
  drawVignette(ctx, 0.22);
}

// ---------------------------------------------------------------------------
// SHOT 7 (44.37 -> 50.98s): Cozy Bedroom Punchline + Comment Trigger + Seamless Loop!
// ---------------------------------------------------------------------------
function renderShot7FinaleLoop(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const ctaBeat = 2.7; // 0.00-2.70s: Paranoid Mert gripping bed + oriwoodkid comforting -> 2.70-6.61s: Direct-to-camera CTA!
  const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.14));

  if (localT < ctaBeat) {
    withDynamicCamera(
      ctx,
      {
        zoom: lerp(1.02, 1.1, easeOutCubic(remap(localT, 0, ctaBeat))),
        panX: whipIn * 360,
        t: localT,
      },
      () => {
        drawBedroomBg(ctx, localT + 36.2, 1);
        drawBedBack(ctx, 375, 1230);

        // Hilariously paranoid Mert gripping both sides of his mattress so he won't "fall"!
        drawStudioChar(ctx, {
          role: 'mert',
          x: 375,
          y: 1125,
          scale: 1.08,
          facing: 1,
          t: localT,
          emotion: 'worried',
          talking: false,
          leftArmAngle: 2.35,
          rightArmAngle: 0.8,
        });
        drawBedFrontDuvet(ctx, 375, 1230, 12);

        // oriwoodkid chuckling kindly beside the bed!
        drawStudioChar(ctx, {
          role: 'narrator',
          x: 805,
          y: 1145 + Math.sin(localT * 4) * 6,
          scale: 1.15,
          facing: -1,
          t: localT,
          emotion: 'wink',
          talking: true,
          leftArmAngle: 1.9,
          rightArmAngle: -0.95 + Math.sin(localT * 8) * 0.15,
        });

        drawComicTag(ctx, 'BEYNİN SENİ KOLLUYOR 🛡️', 540, 565, localT + 0.05, {
          size: 46,
          color: P.ink,
          bg: P.okGreen,
          angle: -0.03,
        });
      }
    );
    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(50, 230, 255, 0.45)');
    }
  } else {
    // DIRECT-TO-CAMERA PUNCH-IN COMMENT TRIGGER!
    const cT = localT - ctaBeat;
    const zoom = lerp(1.06, 1.16, easeOutCubic(remap(cT, 0, dur - ctaBeat)));
    const badgePop = easeOutBack(remap(cT, 0.3, 0.72), 1.6);

    withDynamicCamera(
      ctx,
      {
        zoom,
        tilt: 0.02,
        t: localT,
      },
      () => {
        drawBedroomBg(ctx, localT + 36.2, 1.1);

        // Background Mert peacefully drooping off to sleep again (loops back to Frame-0 fall!)
        ctx.save();
        ctx.globalAlpha = 0.72;
        drawBedBack(ctx, 275, 1225);
        drawStudioChar(ctx, {
          role: 'mert',
          x: 275,
          y: 1130 + easeInOutCubic(remap(cT, 0.8, 2.5)) * 22,
          scale: 0.86,
          facing: 1,
          t: localT * 0.5,
          emotion: 'calm',
          talking: false,
        });
        drawBedFrontDuvet(ctx, 275, 1225, 0);
        ctx.restore();

        // Foreground Hero oriwoodkid leaning right into the lens asking the viewer!
        const orhanCtaTalk =
          (localT >= 2.86 && localT <= 5.08) || (localT >= 5.24 && localT <= 6.12);
        drawStudioChar(ctx, {
          role: 'narrator',
          x: 640,
          y: 1210,
          scale: 1.44,
          facing: -1,
          t: localT,
          emotion: 'wink',
          talking: orhanCtaTalk,
          leftArmAngle: 1.85,
          rightArmAngle: -1.1 + Math.sin(localT * 10) * 0.16,
        });

        // Floating Interactive Comment Trigger Card at Top!
        ctx.save();
        ctx.translate(W * 0.5, 505 + Math.sin(cT * 6) * 8);
        ctx.scale(badgePop, badgePop);
        ctx.fillStyle = '#111830';
        ctx.strokeStyle = P.gold;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.roundRect(-385, -108, 770, 216, 32);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `900 44px ${FONT_DISPLAY}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('SEN EN SON NEYDEN', 0, -40);
        ctx.fillStyle = P.gold;
        ctx.fillText('DÜŞÜP ZIPLADIN? 👇', 0, 20);
        ctx.font = `800 28px ${FONT_MONO}`;
        ctx.fillStyle = P.cyan;
        ctx.fillText('YORUMLARA YAZ · @oriwoodkid', 0, 74);
        ctx.restore();
      }
    );
  }

  drawKaraokePopSubtitle(ctx, localT, [
    { start: 0.12, end: 2.62, words: [{ text: 'Korkma, beynin' }, { text: 'SENİ KOLLUYOR!', accent: P.okGreen }] },
    { start: 2.82, end: 5.15, words: [{ text: 'Sen en son' }, { text: 'NEYDEN DÜŞTÜN?', accent: P.gold }] },
    { start: 5.18, end: dur + 0.05, words: [{ text: 'YORUMLARA YAZ!', accent: P.cyan }] },
  ]);
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// Master Dispatcher for Episode 8 (`hypnic_*` shots)
// ---------------------------------------------------------------------------
export function renderHypnicShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  dur: number,
  _state: RenderState
): boolean {
  if (!shot.kind.startsWith('hypnic_')) return false;
  switch (shot.kind) {
    case 'hypnic_bed_drop_hook':
      renderShot1BedDropHook(ctx, localT, dur);
      return true;
    case 'hypnic_mert_reaction':
      renderShot2MertReaction(ctx, localT, dur);
      return true;
    case 'hypnic_brain_control_room':
      renderShot3BrainControlRoom(ctx, localT, dur);
      return true;
    case 'hypnic_shock_jolt':
      renderShot4ShockJolt(ctx, localT, dur);
      return true;
    case 'hypnic_ancestor_tree':
      renderShot5AncestorTree(ctx, localT, dur);
      return true;
    case 'hypnic_triggers_rapid':
      renderShot6TriggersRapid(ctx, localT, dur);
      return true;
    case 'hypnic_finale_loop':
      renderShot7FinaleLoop(ctx, localT, dur);
      return true;
    default:
      return false;
  }
}
