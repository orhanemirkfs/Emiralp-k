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
 * BÖLÜM 11 — YAŞAYAN MAHALLE KAHVEHANESİ / KIRAATHANE YOLCULUĞU:
 * "Çay Bardağı Neden İnce Bellidir?"
 *
 * - Dışarıda: Şemsiyeli kahve masalarında oturan mahalleli, gazete okuyan amca, gazoz & oralet,
 *             yağmurlu İstanbul akşamında açılan ahşap "ÇAY OCAĞI · KIRAATHANE" kapısı!
 * - İçeride:  Gerçek masa & ahşap kahve sandalyelerinde oturan Orhan (oriwoodkid) ve Mert,
 *             arka masada ıstakalı & taşlı OKEY oynayan arkadaşlar, pencere kenarında GAZETE okuyan
 *             bıyıklı kasketli amcalar, sağda harıl harıl kaynayan çift demlikli bakır ÇAY KAZANI & çaycı,
 *             masalarda buz gibi yeşil GAZOZ, parlayan turuncu ORALET, şekerlik ve tavşan kanı İNCE BELLİ!
 * - Sahne 3:  Kıraathane bokeh sıcaklığı arkada kalırken doğrudan bardağın içine dalış (~68°C -> ~88°C).
 * - Sahne 4:  Pencere ters ışığında tavşan kanı + kahve masasında parmak kilidi ergonomisi.
 * - Sahne 5:  Orhan (İnce Belli) & Mert (Büyük Kupa) masa finali -> dairesel çıkışla tekrar şemsiyeli dış sokak!
 */

const W = VIDEO_WIDTH;
const H = VIDEO_HEIGHT;

const K = {
  ink: '#151013',
  white: '#FFFDF7',
  nightTop: '#0E1424',
  nightMid: '#1C263E',
  nightBot: '#141722',
  woodWall: '#3A2116',
  woodPanel: '#522E1D',
  woodTrim: '#24120B',
  chairWood: '#7A4624',
  chairWoodDark: '#4D2812',
  tableGreen: '#1E523D',
  tableGreenDark: '#123627',
  tableWood: '#744224',
  tableWoodDark: '#492613',
  warmGlow: '#FFCC66',
  amber: '#F59E0B',
  gold: '#FFD666',
  teaRuby: '#B81D24',
  teaBright: '#E53935',
  teaDeep: '#620C16',
  oraletBright: '#FF981A',
  oraletDeep: '#D95B00',
  gazozGlass: '#34A853',
  gazozLight: '#86EFAC',
  saucerCream: '#FAF2E1',
  saucerRed: '#C82333',
  copper: '#C87533',
  copperLight: '#E9A361',
  cyan: '#38BDF8',
  emerald: '#34D399',
  coral: '#F87171',
} as const;

// ---------------------------------------------------------------------------
// Clean Non-Overlapping Safe-Zone Karaoke-Pop Subtitles (y = 1390)
// ---------------------------------------------------------------------------
interface TeaCaptionChunk {
  start: number;
  end: number;
  words: Array<{ text: string; accent?: string }>;
}

function drawTeaSubtitle(
  ctx: CanvasRenderingContext2D,
  localT: number,
  chunks: TeaCaptionChunk[],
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

  ctx.font = `900 60px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';

  const wordGap = 30;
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

  const lineH = 76;
  const lineWidths = lines.map(
    (ln) => ln.reduce((s, m) => s + m.w, 0) + wordGap * Math.max(0, ln.length - 1)
  );
  const widestLine = Math.max(...lineWidths);
  const fitScale = widestLine > 830 ? 830 / widestLine : 1;
  ctx.scale(fitScale, fitScale);

  const totalBlockH = lines.length * lineH;
  const startY = -totalBlockH / 2 + lineH / 2;

  ctx.fillStyle = 'rgba(14, 10, 12, 0.78)';
  ctx.strokeStyle = 'rgba(255, 214, 102, 0.22)';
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
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 13;
    ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = w.isCurrent ? (w.accent ?? K.gold) : K.white;
    ctx.fillText(w.text, 0, 0);
    ctx.restore();
  };

  positioned.filter((p) => !p.isCurrent).forEach(drawWord);
  positioned.filter((p) => p.isCurrent).forEach(drawWord);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Dynamic Cinema Camera Rig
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

function dampedShake(age: number, amp = 12, dur = 0.28): number {
  if (age < 0 || age > dur) return 0;
  return Math.pow(1 - age / dur, 2) * amp;
}

// ---------------------------------------------------------------------------
// Iconic Turkish Ince Belli Geometry & Detailed Glass Renderer (Tea OR Oralet!)
// ---------------------------------------------------------------------------
function inceBelliHalfW(u: number): number {
  if (u <= 0.38) return lerp(68, 41, easeInOutCubic(u / 0.38));
  if (u <= 0.78) return lerp(41, 70, easeInOutCubic((u - 0.38) / 0.4));
  return lerp(70, 48, easeInOutCubic((u - 0.78) / 0.22));
}

function traceInceBelliPath(ctx: CanvasRenderingContext2D, h: number, inset = 0) {
  const steps = 28;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = -(inceBelliHalfW(u) - inset);
    const y = -h / 2 + u * h;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  const baseW = inceBelliHalfW(1) - inset;
  ctx.quadraticCurveTo(0, h / 2 + 10 - inset * 0.4, baseW, h / 2);
  for (let i = steps; i >= 0; i--) {
    const u = i / steps;
    const x = inceBelliHalfW(u) - inset;
    const y = -h / 2 + u * h;
    ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawInceBelliGlass(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  opts?: {
    fill?: number;
    t?: number;
    saucer?: boolean;
    showSpoon?: boolean;
    spoonAngle?: number;
    steam?: number;
    thermalBlend?: number;
    brewColor?: string;
    brewGlow?: string;
    brewDeep?: string;
    backlitGlow?: number;
    waistGlow?: number;
    isOralet?: boolean;
  }
) {
  const fill = clamp01(opts?.fill ?? 0.85);
  const t = opts?.t ?? 0;
  const saucer = opts?.saucer ?? true;
  const showSpoon = opts?.showSpoon ?? false;
  const spoonAngle = opts?.spoonAngle ?? 0.22;
  const steam = opts?.steam ?? 0.85;
  const thermalBlend = clamp01(opts?.thermalBlend ?? 0);
  const isOralet = opts?.isOralet ?? false;
  const brewColor = opts?.brewColor ?? (isOralet ? K.oraletBright : K.teaRuby);
  const brewGlow = opts?.brewGlow ?? (isOralet ? '#FFD166' : K.teaBright);
  const brewDeep = opts?.brewDeep ?? (isOralet ? K.oraletDeep : K.teaDeep);
  const backlitGlow = opts?.backlitGlow ?? 0.75;
  const waistGlow = opts?.waistGlow ?? 0;

  const h = 230;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (backlitGlow > 0.02) {
    const g = ctx.createRadialGradient(0, 12, 16, 0, 12, 175);
    g.addColorStop(
      0,
      thermalBlend > 0.5
        ? 'rgba(255, 118, 52, 0.48)'
        : isOralet
          ? `rgba(255, 165, 36, ${(0.42 * backlitGlow).toFixed(3)})`
          : `rgba(229, 57, 53, ${(0.38 * backlitGlow).toFixed(3)})`
    );
    g.addColorStop(0.55, `rgba(255, 198, 92, ${(0.22 * backlitGlow).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255, 198, 92, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 12, 175, 0, Math.PI * 2);
    ctx.fill();
  }

  if (saucer) {
    ctx.fillStyle = 'rgba(10, 6, 4, 0.44)';
    ctx.beginPath();
    ctx.ellipse(0, h / 2 + 25, 126, 27, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = K.saucerCream;
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(0, h / 2 + 12, 122, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = isOralet ? '#EA580C' : K.saucerRed;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, h / 2 + 10, 100, 20, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#E7DAC2';
    ctx.beginPath();
    ctx.ellipse(0, h / 2 + 10, 55, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Two crisp sugar cubes on saucer
    if (!isOralet) {
      ctx.save();
      ctx.translate(76, h / 2 + 6);
      ctx.fillStyle = '#FFFDF9';
      ctx.strokeStyle = K.ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect(-14, -12, 21, 17, 3);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(2, -5, 21, 17, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  if (showSpoon) {
    ctx.save();
    ctx.rotate(spoonAngle);
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, h / 2 - 22);
    ctx.lineTo(0, -h / 2 - 62);
    ctx.stroke();
    ctx.strokeStyle = '#DCE4EE';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(0, h / 2 - 22);
    ctx.lineTo(0, -h / 2 - 62);
    ctx.stroke();
    ctx.fillStyle = '#C9D5E3';
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, h / 2 - 22, 12, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  traceInceBelliPath(ctx, h, 0);
  ctx.fillStyle = 'rgba(236, 248, 255, 0.16)';
  ctx.fill();

  if (fill > 0.02) {
    ctx.save();
    traceInceBelliPath(ctx, h, 5.5);
    ctx.clip();

    const liquidTopY = lerp(h / 2 - 14, -h / 2 + 24, fill);
    const liqGrad = ctx.createLinearGradient(0, liquidTopY, 0, h / 2);
    if (thermalBlend > 0.5) {
      liqGrad.addColorStop(0, '#FCD34D');
      liqGrad.addColorStop(0.32, '#F97316');
      liqGrad.addColorStop(0.62, '#DC2626');
      liqGrad.addColorStop(1, '#7F1D1D');
    } else {
      liqGrad.addColorStop(0, brewGlow);
      liqGrad.addColorStop(0.38, brewColor);
      liqGrad.addColorStop(1, brewDeep);
    }

    ctx.fillStyle = liqGrad;
    ctx.beginPath();
    ctx.moveTo(-90, liquidTopY);
    for (let lx = -90; lx <= 90; lx += 18) {
      ctx.lineTo(lx, liquidTopY + Math.sin(t * 5.0 + lx * 0.06) * 3);
    }
    ctx.lineTo(90, h / 2 + 20);
    ctx.lineTo(-90, h / 2 + 20);
    ctx.closePath();
    ctx.fill();

    const coreG = ctx.createRadialGradient(-8, 42, 6, 0, 42, 66);
    coreG.addColorStop(0, isOralet ? 'rgba(255, 238, 150, 0.7)' : 'rgba(255, 206, 102, 0.58)');
    coreG.addColorStop(0.55, isOralet ? 'rgba(255, 145, 20, 0.25)' : 'rgba(229, 57, 53, 0.24)');
    coreG.addColorStop(1, 'rgba(98, 12, 22, 0)');
    ctx.fillStyle = coreG;
    ctx.beginPath();
    ctx.arc(0, 42, 66, 0, Math.PI * 2);
    ctx.fill();

    const uTop = clamp01((liquidTopY + h / 2) / h);
    const topHalfW = inceBelliHalfW(uTop) - 6;
    ctx.fillStyle = isOralet ? 'rgba(255, 240, 175, 0.65)' : 'rgba(255, 224, 146, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, liquidTopY, Math.max(10, topHalfW), 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(232, 247, 255, 0.34)';
  ctx.beginPath();
  ctx.roundRect(-45, h / 2 - 16, 90, 17, [4, 4, 14, 14]);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.74)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-48, -h / 2 + 22);
  ctx.quadraticCurveTo(-30, -h / 2 + 86, -50, 32);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(48, -h / 2 + 28);
  ctx.quadraticCurveTo(32, -h / 2 + 86, 52, 42);
  ctx.stroke();

  if (waistGlow > 0.02) {
    ctx.save();
    ctx.globalAlpha = waistGlow;
    ctx.strokeStyle = K.gold;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-64, -h / 2 + 12);
    ctx.quadraticCurveTo(-36, -h / 2 + 88, -66, 46);
    ctx.moveTo(64, -h / 2 + 12);
    ctx.quadraticCurveTo(36, -h / 2 + 88, 66, 46);
    ctx.stroke();
    ctx.restore();
  }

  traceInceBelliPath(ctx, h, 0);
  ctx.strokeStyle = thermalBlend > 0.5 ? 'rgba(236, 248, 255, 0.92)' : K.ink;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  ctx.strokeStyle = thermalBlend > 0.5 ? '#E8F7FF' : K.ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(0, -h / 2, inceBelliHalfW(0), 12, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (steam > 0.05 && fill > 0.2) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const phase = (t * 0.7 + i * 0.33) % 1;
      const sx = (i - 1) * 24 + Math.sin(t * 2.4 + i * 2) * 10;
      const sy = -h / 2 - 14 - phase * 115;
      const a = Math.sin(phase * Math.PI) * 0.45 * steam;
      ctx.strokeStyle = `rgba(255, 250, 240, ${a.toFixed(3)})`;
      ctx.lineWidth = lerp(7, 2.5, phase);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy + 36);
      ctx.quadraticCurveTo(
        sx + Math.sin(t * 4 + i) * 18,
        sy + 16,
        sx - Math.sin(t * 3 + i) * 12,
        sy - 14
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Classic Turkish Retro Glass GAZOZ Bottle (Yeşil Cam Şişe + Gazoz Etiketi!)
// ---------------------------------------------------------------------------
function drawGazozBottle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  t = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Contact shadow
  ctx.fillStyle = 'rgba(8, 5, 4, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 92, 42, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iconic green glass bottle silhouette
  const bottlePath = () => {
    ctx.beginPath();
    ctx.moveTo(-14, -92);
    ctx.lineTo(14, -92);
    ctx.lineTo(16, -54);
    ctx.quadraticCurveTo(36, -24, 36, 12);
    ctx.lineTo(36, 82);
    ctx.quadraticCurveTo(36, 92, 24, 92);
    ctx.lineTo(-24, 92);
    ctx.quadraticCurveTo(-36, 92, -36, 82);
    ctx.lineTo(-36, 12);
    ctx.quadraticCurveTo(-36, -24, -16, -54);
    ctx.closePath();
  };

  bottlePath();
  const bg = ctx.createLinearGradient(-36, 0, 36, 0);
  bg.addColorStop(0, '#14532D');
  bg.addColorStop(0.35, K.gazozGlass);
  bg.addColorStop(0.7, '#16A34A');
  bg.addColorStop(1, '#0F3D22');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Sparkling fizzy carbonation bubbles inside the neck
  ctx.fillStyle = 'rgba(220, 252, 231, 0.72)';
  for (let i = 0; i < 4; i++) {
    const p = (t * 0.9 + i * 0.27) % 1;
    ctx.beginPath();
    ctx.arc(-8 + (i % 3) * 8, lerp(40, -56, p), 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Retro white-and-red Turkish "GAZOZ" paper label!
  ctx.fillStyle = '#FFFDF5';
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-34, 10, 68, 46, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-31, 13, 62, 10);
  ctx.fillStyle = '#15803D';
  ctx.font = `900 17px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GAZOZ', 0, 39);

  // Specular glass highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, -10);
  ctx.lineTo(-22, 74);
  ctx.stroke();

  // Metal bottle rim / open crown cap glinting
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-16, -98, 32, 10, 4);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Classic Turkish Kahve Wooden Chair Backrest / Full Chair (Ahşap Sandalye!)
// ---------------------------------------------------------------------------
function drawKahveChair(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  opts?: { side?: 'left' | 'right' | 'back'; backrestOnly?: boolean }
) {
  const side = opts?.side ?? 'back';
  const backrestOnly = opts?.backrestOnly ?? false;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';

  if (side === 'back') {
    // Wide classic spindle-back Turkish kahvehane chair behind a seated character
    ctx.fillStyle = K.chairWood;
    // Left & right side posts
    ctx.beginPath();
    ctx.roundRect(-94, -135, 18, 250, 6);
    ctx.roundRect(76, -135, 18, 250, 6);
    ctx.fill();
    ctx.stroke();

    // Curved top crest rail
    ctx.fillStyle = '#8C522B';
    ctx.beginPath();
    ctx.roundRect(-98, -148, 196, 32, 12);
    ctx.fill();
    ctx.stroke();

    // Mid horizontal slat + vertical spindles
    ctx.fillStyle = K.chairWoodDark;
    [-46, 0, 46].forEach((sx) => {
      ctx.beginPath();
      ctx.roundRect(sx - 7, -116, 14, 130, 5);
      ctx.fill();
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.roundRect(-84, 10, 168, 22, 6);
    ctx.fill();
    ctx.stroke();

    if (!backrestOnly) {
      // Wooden seat & legs
      ctx.fillStyle = '#9C5C32';
      ctx.beginPath();
      ctx.roundRect(-96, 32, 192, 24, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = K.chairWoodDark;
      ctx.fillRect(-84, 56, 16, 118);
      ctx.strokeRect(-84, 56, 16, 118);
      ctx.fillRect(68, 56, 16, 118);
      ctx.strokeRect(68, 56, 16, 118);
    }
  } else {
    // Side-profile wooden kahvehane chair (for side-seated okey / outdoor patrons!)
    const dir = side === 'left' ? 1 : -1;
    ctx.scale(dir, 1);

    ctx.fillStyle = K.chairWood;
    // Back leg + upright backrest
    ctx.beginPath();
    ctx.roundRect(-52, -125, 18, 275, 6);
    ctx.fill();
    ctx.stroke();

    // Seat plank
    ctx.fillStyle = '#9C5C32';
    ctx.beginPath();
    ctx.roundRect(-52, 22, 108, 22, 8);
    ctx.fill();
    ctx.stroke();

    // Front leg + stretcher bar
    ctx.fillStyle = K.chairWoodDark;
    ctx.beginPath();
    ctx.roundRect(34, 44, 18, 106, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-36, 98, 72, 12, 4);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Studio-Style Kahve Patron (Same glossy white oval head & 2.5D ink vibe as oriwoodkid & Mert!)
// Supports: Gazete Okuyan Amca (kasket + bıyık + gözlük + gazete), Okey Oyuncusu, Çaycı, Genç Misafir!
// ---------------------------------------------------------------------------
function drawKahvePatron(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    scale?: number;
    facing?: 1 | -1;
    t: number;
    variant: 'amca_gazete' | 'okey_player_1' | 'okey_player_2' | 'cayci' | 'outdoor_youth';
    shirtColor?: string;
    vestColor?: string;
    hasKasket?: boolean;
    hasBeanie?: boolean;
    beanieColor?: string;
    hasMustache?: boolean;
    hasGlasses?: boolean;
    armAction?: number; // 0..1 animation pulse (e.g. slapping okey tile or lifting cup!)
  }
) {
  const {
    x,
    y,
    scale = 0.62,
    facing = 1,
    t,
    variant,
    shirtColor = '#334155',
    vestColor,
    hasKasket = false,
    hasBeanie = false,
    beanieColor = '#1E3A8A',
    hasMustache = false,
    hasGlasses = false,
    armAction = 0,
  } = opts;

  const breath = Math.sin(t * 2.5 + x * 0.03) * 2.5;

  ctx.save();
  ctx.translate(x, y + breath);
  ctx.scale(scale, scale);

  // Capsule torso (matching studio character silhouette!)
  ctx.fillStyle = shirtColor;
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.roundRect(-58, -16, 116, 154, 52);
  ctx.fill();
  ctx.stroke();

  // Optional classic Turkish knitted kahve vest (yelek!) or çaycı apron!
  if (vestColor) {
    ctx.fillStyle = vestColor;
    ctx.beginPath();
    ctx.moveTo(-48, -12);
    ctx.lineTo(-14, -12);
    ctx.lineTo(0, 42);
    ctx.lineTo(14, -12);
    ctx.lineTo(48, -12);
    ctx.lineTo(54, 118);
    ctx.lineTo(-54, 118);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (variant === 'cayci') {
    // Classic white çaycı apron + shoulder towel!
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.roundRect(-42, 26, 84, 108, 12);
    ctx.fill();
    ctx.stroke();
    // Red-striped towel over shoulder
    ctx.fillStyle = '#FEE2E2';
    ctx.beginPath();
    ctx.roundRect(-56, -18, 28, 62, 8);
    ctx.fill();
    ctx.stroke();
  }

  // Glossy 2.5D pure white oval studio head (exact family style as oriwoodkid & Mert!)
  const headY = -98;
  ctx.save();
  ctx.translate(0, headY);

  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(0, 0, 74, 80, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft 2.5D crescent cheek shading
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(180, 192, 218, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-facing * 24, 16, 70, 76, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(0, 0, 74, 80, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Expressive eyes (looking towards facing direction or down at gazete/okey!)
  const eyeX = facing * 18;
  const eyeY = variant === 'amca_gazete' ? 6 : -4;
  ctx.fillStyle = K.ink;
  ctx.beginPath();
  ctx.ellipse(eyeX - 18, eyeY, 6.5, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeX + 18, eyeY, 6.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Reading glasses for amca!
  if (hasGlasses) {
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(eyeX - 18, eyeY + 2, 16, 0, Math.PI * 2);
    ctx.moveTo(eyeX - 2, eyeY + 2);
    ctx.lineTo(eyeX + 2, eyeY + 2);
    ctx.arc(eyeX + 18, eyeY + 2, 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Friendly Turkish bushy mustache (bıyık!)
  if (hasMustache) {
    ctx.fillStyle = variant === 'amca_gazete' ? '#94A3B8' : '#27272A';
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(eyeX - 28, 30);
    ctx.quadraticCurveTo(eyeX, 14, eyeX + 28, 30);
    ctx.quadraticCurveTo(eyeX + 12, 38, eyeX, 31);
    ctx.quadraticCurveTo(eyeX - 12, 38, eyeX - 28, 30);
    ctx.fill();
    ctx.stroke();
  } else {
    // Friendly smile
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(eyeX, 24, 14, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  // Classic Turkish flat cap (Kasket!)
  if (hasKasket) {
    ctx.fillStyle = '#57534E';
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(facing * 6, -58, 76, 30, facing * -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cap visor brim
    ctx.fillStyle = '#3F3F46';
    ctx.beginPath();
    ctx.ellipse(facing * 44, -46, 46, 13, facing * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hasBeanie) {
    // Cozy studio beanie (Mert's neighborhood buddy vibe!)
    ctx.fillStyle = beanieColor;
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, -44, 68, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-72, -52, 144, 24, 12);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Variant-specific interactive props & arms!
  if (variant === 'amca_gazete') {
    // Holding an open folded Turkish newspaper ("GAZETE") in front!
    const rustle = Math.sin(t * 2.2) * 3;
    ctx.save();
    ctx.translate(facing * 66, 26 + rustle);
    ctx.rotate(facing * -0.14);
    ctx.fillStyle = '#F5EFE0';
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-58, -56, 116, 98, 6);
    ctx.fill();
    ctx.stroke();
    // Center newspaper fold crease
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(0, 42);
    ctx.stroke();
    // Bold "GAZETE" masthead + headline columns!
    ctx.fillStyle = K.ink;
    ctx.font = `900 18px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('GAZETE', 0, -34);
    ctx.fillStyle = '#64748B';
    for (let r = 0; r < 4; r++) {
      ctx.fillRect(-46, -16 + r * 12, 36, 5);
      ctx.fillRect(10, -16 + r * 12, 36, 5);
    }
    // Two little hands gripping the newspaper edges
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(-56, 4, 12, 0, Math.PI * 2);
    ctx.arc(56, 4, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (variant === 'okey_player_1' || variant === 'okey_player_2') {
    // Animated arm reaching to place/slap an OKEY tile!
    const reach = Math.sin(armAction * Math.PI);
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(facing * 42, 16);
    ctx.quadraticCurveTo(facing * 82, 42 - reach * 28, facing * (104 + reach * 26), 54 - reach * 12);
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(facing * (104 + reach * 26), 54 - reach * 12, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Complete Living OKEY Table (4-corner Green Baize Table + Istaka Racks + Colorful Tiles + Patrons!)
// ---------------------------------------------------------------------------
function drawOkeyTableGroup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Wooden chairs + players on left, back, and right!
  const slapCycle = (t * 0.45) % 1;
  const p1Slap = slapCycle < 0.25 ? slapCycle / 0.25 : 0;
  const p2Slap = slapCycle > 0.5 && slapCycle < 0.75 ? (slapCycle - 0.5) / 0.25 : 0;

  // Back player (Mert-style cozy sweater friend watching the tiles!)
  drawKahveChair(ctx, 0, -48, 0.72, { side: 'back', backrestOnly: true });
  drawKahvePatron(ctx, {
    x: 0,
    y: -52,
    scale: 0.66,
    facing: 1,
    t: t + 0.9,
    variant: 'okey_player_1',
    shirtColor: '#1D4ED8',
    hasBeanie: true,
    beanieColor: '#DC2626',
    armAction: 0,
  });

  // Left Okey player (neighborhood amca with vest & mustache!)
  drawKahveChair(ctx, -205, 16, 0.78, { side: 'left' });
  drawKahvePatron(ctx, {
    x: -175,
    y: -18,
    scale: 0.7,
    facing: 1,
    t,
    variant: 'okey_player_1',
    shirtColor: '#E2E8F0',
    vestColor: '#14532D',
    hasKasket: true,
    hasMustache: true,
    armAction: p1Slap,
  });

  // Right Okey player (studio friend in hoodie!)
  drawKahveChair(ctx, 205, 16, 0.78, { side: 'right' });
  drawKahvePatron(ctx, {
    x: 175,
    y: -18,
    scale: 0.7,
    facing: -1,
    t: t + 1.4,
    variant: 'okey_player_2',
    shirtColor: '#B45309',
    hasBeanie: true,
    beanieColor: '#0F172A',
    armAction: p2Slap,
  });

  // Real square wooden + green baize OKEY table!
  ctx.fillStyle = K.tableWoodDark;
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 7;
  // Legs
  ctx.fillRect(-155, 68, 22, 138);
  ctx.strokeRect(-155, 68, 22, 138);
  ctx.fillRect(133, 68, 22, 138);
  ctx.strokeRect(133, 68, 22, 138);

  // Tabletop rim + felt green surface
  ctx.fillStyle = K.tableWood;
  ctx.beginPath();
  ctx.roundRect(-182, 18, 364, 58, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#196144';
  ctx.beginPath();
  ctx.roundRect(-162, 24, 324, 38, 8);
  ctx.fill();

  // Wooden OKEY Istaka (tile racks) facing left & right players + colorful numbered tiles!
  const drawIstaka = (ix: number, iy: number, iw: number) => {
    ctx.fillStyle = '#B46932';
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(ix - iw / 2, iy - 16, iw, 24, 5);
    ctx.fill();
    ctx.stroke();

    // Little cream okey tiles with red/blue/black dots sitting on the rack!
    const tileCols = ['#DC2626', '#2563EB', '#111827', '#F59E0B', '#DC2626'];
    const count = 5;
    for (let i = 0; i < count; i++) {
      const tx = ix - iw / 2 + 12 + i * ((iw - 24) / count);
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(tx, iy - 24, 14, 18);
      ctx.strokeStyle = K.ink;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(tx, iy - 24, 14, 18);
      ctx.fillStyle = tileCols[i % tileCols.length];
      ctx.beginPath();
      ctx.arc(tx + 7, iy - 15, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawIstaka(-86, 26, 98);
  drawIstaka(86, 26, 98);

  // Center stacked OKEY tile piles ("taş destesi") + red indicator tile!
  ctx.fillStyle = '#FFFDF5';
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-18, 14, 36, 22, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(0, 25, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Classic drinks sitting on the OKEY table corners: tiny ince belli tea + glowing orange ORALET + GAZOZ!
  drawInceBelliGlass(ctx, -142, -16, 0.34, { t, saucer: true, steam: 0.7, backlitGlow: 0.35 });
  drawInceBelliGlass(ctx, 136, -16, 0.34, {
    t,
    saucer: true,
    steam: 0.65,
    backlitGlow: 0.45,
    isOralet: true,
  });
  drawGazozBottle(ctx, 162, -18, 0.42, t);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Outdoor Kahvehane Striped Umbrella + Sidewalk Table & Patrons (Şemsiye + Dışarıda Oturanlar!)
// ---------------------------------------------------------------------------
function drawOutdoorUmbrellaTable(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number,
  opts: {
    stripeColor: string;
    patronVariant: 'amca_gazete' | 'outdoor_youth';
    secondPatron?: boolean;
    drink: 'gazoz' | 'oralet';
  }
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Umbrella central pole
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(0, -255);
  ctx.lineTo(0, 145);
  ctx.stroke();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -255);
  ctx.lineTo(0, 145);
  ctx.stroke();

  // Seated patrons under the umbrella!
  drawKahveChair(ctx, -112, 34, 0.72, { side: 'left' });
  drawKahvePatron(ctx, {
    x: -88,
    y: 4,
    scale: 0.66,
    facing: 1,
    t,
    variant: opts.patronVariant,
    shirtColor: opts.patronVariant === 'amca_gazete' ? '#E2E8F0' : '#0F766E',
    vestColor: opts.patronVariant === 'amca_gazete' ? '#7C2D12' : undefined,
    hasKasket: opts.patronVariant === 'amca_gazete',
    hasMustache: opts.patronVariant === 'amca_gazete',
    hasGlasses: opts.patronVariant === 'amca_gazete',
    hasBeanie: opts.patronVariant !== 'amca_gazete',
    beanieColor: '#F59E0B',
  });

  if (opts.secondPatron) {
    drawKahveChair(ctx, 112, 34, 0.72, { side: 'right' });
    drawKahvePatron(ctx, {
      x: 88,
      y: 4,
      scale: 0.66,
      facing: -1,
      t: t + 1.1,
      variant: 'outdoor_youth',
      shirtColor: '#DC2626',
      hasBeanie: true,
      beanieColor: '#1E293B',
    });
  }

  // Round sidewalk kahve table
  ctx.fillStyle = K.tableWoodDark;
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 6;
  ctx.fillRect(-10, 42, 20, 108);
  ctx.strokeRect(-10, 42, 20, 108);
  ctx.fillStyle = K.tableWood;
  ctx.beginPath();
  ctx.roundRect(-84, 24, 168, 22, 10);
  ctx.fill();
  ctx.stroke();

  // Drinks on outdoor table: steaming ince belli + gazoz or glowing orange oralet!
  drawInceBelliGlass(ctx, -28, -10, 0.32, { t, saucer: true, steam: 0.85, backlitGlow: 0.55 });
  if (opts.drink === 'gazoz') {
    drawGazozBottle(ctx, 30, -12, 0.42, t);
  } else {
    drawInceBelliGlass(ctx, 32, -10, 0.32, {
      t,
      saucer: true,
      steam: 0.8,
      backlitGlow: 0.6,
      isOralet: true,
    });
  }

  // Big Classic Striped Kahvehane Umbrella Canopy (ŞEMSİYE!) on top!
  ctx.save();
  ctx.translate(0, -245);
  const w = 225;
  const h = 92;

  // Canopy stripes (5 scalloped panels)
  const panels = 5;
  for (let i = 0; i < panels; i++) {
    const x0 = -w + (i * (w * 2)) / panels;
    const x1 = -w + ((i + 1) * (w * 2)) / panels;
    ctx.fillStyle = i % 2 === 0 ? opts.stripeColor : '#FFFBEB';
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, -h * 0.25, x1, 0);
    ctx.lineTo(x0, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Bold outline + scalloped hanging valance skirt
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-w, 0);
  ctx.quadraticCurveTo(0, -h * 1.48, w, 0);
  ctx.closePath();
  ctx.stroke();

  // Scalloped bottom trim
  for (let i = 0; i < panels; i++) {
    const sx = -w + (i * (w * 2)) / panels;
    const sw = (w * 2) / panels;
    ctx.fillStyle = i % 2 === 0 ? opts.stripeColor : '#FFFBEB';
    ctx.beginPath();
    ctx.arc(sx + sw / 2, 0, sw / 2, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  }

  // Warm cozy bulb tucked under umbrella rib lighting up the outdoor table!
  const uGlow = ctx.createRadialGradient(0, 35, 8, 0, 55, 165);
  uGlow.addColorStop(0, 'rgba(255, 224, 138, 0.42)');
  uGlow.addColorStop(1, 'rgba(255, 224, 138, 0)');
  ctx.fillStyle = uGlow;
  ctx.beginPath();
  ctx.arc(0, 55, 165, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Ceramic Straight Wide Mug (Kupa) — Real Table Contrast Prop!
// ---------------------------------------------------------------------------
function drawCeramicMug(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  opts?: { t?: number; coldP?: number }
) {
  const t = opts?.t ?? 0;
  const coldP = clamp01(opts?.coldP ?? 0);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(10, 6, 4, 0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 96, 86, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(64, 0, 38, -Math.PI * 0.48, Math.PI * 0.48);
  ctx.stroke();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(64, 0, 38, -Math.PI * 0.48, Math.PI * 0.48);
  ctx.stroke();

  const mugGrad = ctx.createLinearGradient(-72, 0, 72, 0);
  mugGrad.addColorStop(0, coldP > 0.4 ? '#94A3B8' : '#E2E8F0');
  mugGrad.addColorStop(0.45, coldP > 0.4 ? '#CBD5E1' : '#F8FAFC');
  mugGrad.addColorStop(1, coldP > 0.4 ? '#64748B' : '#94A3B8');
  ctx.fillStyle = mugGrad;
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-72, -88, 144, 178, [8, 8, 22, 22]);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.ellipse(0, -86, 70, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = coldP > 0.4 ? '#5C2C24' : '#9B2226';
  ctx.beginPath();
  ctx.ellipse(0, -82, 58, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = -1; i <= 1; i++) {
    const phase = (t * 0.95 + (i + 1) * 0.3) % 1;
    const wx = i * 32 + Math.sin(t * 3 + i) * 8;
    const wy = -102 - phase * 115;
    const a = Math.sin(phase * Math.PI) * lerp(0.55, 0.25, coldP);
    ctx.strokeStyle =
      coldP > 0.35
        ? `rgba(147, 197, 253, ${a.toFixed(3)})`
        : `rgba(255, 240, 220, ${a.toFixed(3)})`;
    ctx.lineWidth = lerp(8, 2, phase);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wx, wy + 28);
    ctx.lineTo(wx, wy - 10);
    ctx.stroke();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Classic Turkish Metal Şekerlik (Sugar Bowl on the Kahve Table!)
// ---------------------------------------------------------------------------
function drawSekerlik(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(10, 6, 4, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 34, 48, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  const sg = ctx.createLinearGradient(-44, 0, 44, 0);
  sg.addColorStop(0, '#94A3B8');
  sg.addColorStop(0.45, '#F8FAFC');
  sg.addColorStop(1, '#64748B');
  ctx.fillStyle = sg;
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, 4, 42, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Domed lid + knob
  ctx.beginPath();
  ctx.arc(0, 4, 42, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = K.gold;
  ctx.beginPath();
  ctx.arc(0, -42, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// ESTABLISHING SET 1: Bustling Evening Mahalle Kıraathanesi Storefront!
// (Outdoor striped umbrellas, seated patrons drinking gazoz/oralet, gazete amca, glowing windows, opening door!)
// ---------------------------------------------------------------------------
function drawStreetStorefront(
  ctx: CanvasRenderingContext2D,
  t: number,
  doorOpenP: number,
  opts?: { lookingInAtEnding?: boolean }
) {
  const ending = opts?.lookingInAtEnding ?? false;

  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, K.nightTop);
  sky.addColorStop(0.52, K.nightMid);
  sky.addColorStop(1, K.nightBot);
  ctx.fillStyle = sky;
  ctx.fillRect(-120, -120, W + 240, H + 240);

  // Historic timber-and-stone Istanbul neighborhood kahvehane facade
  ctx.fillStyle = '#2B1F24';
  ctx.fillRect(0, 260, W, 1120);

  ctx.strokeStyle = 'rgba(255, 225, 175, 0.08)';
  ctx.lineWidth = 3;
  for (let y = 310; y < 560; y += 52) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Classic hand-painted wooden kahvehane signboard
  ctx.fillStyle = '#2A150E';
  ctx.strokeStyle = K.gold;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(88, 352, W - 176, 134, 16);
  ctx.fill();
  ctx.stroke();

  const signG = ctx.createRadialGradient(W * 0.5, 418, 20, W * 0.5, 418, 380);
  signG.addColorStop(0, 'rgba(255, 214, 102, 0.28)');
  signG.addColorStop(1, 'rgba(255, 214, 102, 0)');
  ctx.fillStyle = signG;
  ctx.fillRect(88, 352, W - 176, 134);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = K.gold;
  ctx.font = `900 44px ${FONT_DISPLAY}`;
  ctx.fillText('MAHALLE KIRAATHANESİ', W * 0.5, 404);
  ctx.fillStyle = 'rgba(255, 240, 205, 0.85)';
  ctx.font = `700 22px ${FONT_MONO}`;
  ctx.fillText('ÇAY  ·  ORALET  ·  GAZOZ  ·  OKEY', W * 0.5, 452);

  // Large warm glowing shopfront windows showing live patrons inside!
  const drawGlowingWindow = (wx: number, wy: number, ww: number, wh: number) => {
    const wg = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    wg.addColorStop(0, '#FFD88A');
    wg.addColorStop(0.45, '#E28C3B');
    wg.addColorStop(1, '#7A351D');
    ctx.fillStyle = wg;
    ctx.strokeStyle = '#1E110B';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, wh, 12);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(wx + 7, wy + 7, ww - 14, wh - 14, 6);
    ctx.clip();
    ctx.fillStyle = 'rgba(42, 18, 12, 0.42)';
    ctx.fillRect(wx + ww * 0.5 - 3, wy, 6, 85);
    ctx.beginPath();
    ctx.arc(wx + ww * 0.5, wy + 96, 36, Math.PI, 0);
    ctx.fill();
    // Cozy warm silhouettes of two patrons across an indoor table!
    ctx.beginPath();
    ctx.arc(wx + ww * 0.28, wy + wh - 175, 32, 0, Math.PI * 2);
    ctx.arc(wx + ww * 0.72, wy + wh - 175, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(wx + ww * 0.14, wy + wh - 135, ww * 0.28, 135);
    ctx.fillRect(wx + ww * 0.58, wy + wh - 135, ww * 0.28, 135);
    ctx.restore();

    ctx.strokeStyle = '#2B160D';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(wx + ww * 0.5, wy);
    ctx.lineTo(wx + ww * 0.5, wy + wh);
    ctx.moveTo(wx, wy + wh * 0.52);
    ctx.lineTo(wx + ww, wy + wh * 0.52);
    ctx.stroke();
  };

  drawGlowingWindow(60, 558, 300, 560);
  drawGlowingWindow(W - 360, 558, 300, 560);

  // Center wooden entrance doorway (swings open inward revealing radiant golden interior!)
  const dx = 398;
  const dy = 548;
  const dw = 284;
  const dh = 825;

  const insideG = ctx.createRadialGradient(W * 0.5, dy + dh * 0.45, 30, W * 0.5, dy + dh * 0.45, 360);
  insideG.addColorStop(0, '#FFF1BA');
  insideG.addColorStop(0.55, '#F0A444');
  insideG.addColorStop(1, '#78341A');
  ctx.fillStyle = insideG;
  ctx.fillRect(dx, dy, dw, dh);

  const swingScaleX = lerp(1, 0.14, easeInOutCubic(doorOpenP));
  ctx.save();
  ctx.translate(dx, dy);
  ctx.scale(swingScaleX, 1);
  ctx.fillStyle = '#4B2818';
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 10;
  ctx.fillRect(0, 0, dw, dh);
  ctx.strokeRect(0, 0, dw, dh);
  ctx.fillStyle = 'rgba(255, 214, 128, 0.72)';
  ctx.fillRect(28, 34, dw - 56, 370);
  ctx.strokeRect(28, 34, dw - 56, 370);
  ctx.fillStyle = K.gold;
  ctx.beginPath();
  ctx.roundRect(dw - 36, 442, 16, 68, 8);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#1E110B';
  ctx.lineWidth = 14;
  ctx.strokeRect(dx, dy, dw, dh);

  // Wet cobblestone sidewalk
  const streetY = 1355;
  const streetG = ctx.createLinearGradient(0, streetY, 0, H);
  streetG.addColorStop(0, '#29222C');
  streetG.addColorStop(0.35, '#1A1A25');
  streetG.addColorStop(1, '#0F111A');
  ctx.fillStyle = streetG;
  ctx.fillRect(-100, streetY, W + 200, H - streetY + 120);

  const puddleG = ctx.createRadialGradient(W * 0.5, streetY + 120, 20, W * 0.5, streetY + 140, 440);
  puddleG.addColorStop(0, `rgba(255, 198, 92, ${(0.28 + doorOpenP * 0.28).toFixed(3)})`);
  puddleG.addColorStop(1, 'rgba(255, 198, 92, 0)');
  ctx.fillStyle = puddleG;
  ctx.fillRect(0, streetY, W, 380);

  // OUTDOOR KAHVE PATIO! Two big striped umbrellas (ŞEMSİYE) with seated sidewalk patrons, gazete amca, gazoz & oralet!
  drawOutdoorUmbrellaTable(ctx, 205, 1345, 0.9, t, {
    stripeColor: '#B91C1C',
    patronVariant: 'outdoor_youth',
    secondPatron: true,
    drink: 'gazoz',
  });
  drawOutdoorUmbrellaTable(ctx, W - 205, 1345, 0.9, t + 0.6, {
    stripeColor: '#15803D',
    patronVariant: 'amca_gazete',
    secondPatron: false,
    drink: 'oralet',
  });

  // Vintage hanging streetlamp top-left casting warm halo
  const lampX = 112;
  const lampY = 262;
  const lampHalo = ctx.createRadialGradient(lampX, lampY, 10, lampX, lampY, 210);
  lampHalo.addColorStop(0, 'rgba(255, 232, 158, 0.72)');
  lampHalo.addColorStop(0.45, 'rgba(255, 184, 77, 0.22)');
  lampHalo.addColorStop(1, 'rgba(255, 184, 77, 0)');
  ctx.fillStyle = lampHalo;
  ctx.beginPath();
  ctx.arc(lampX, lampY, 210, 0, Math.PI * 2);
  ctx.fill();

  // Gentle evening autumn drizzle streaks
  ctx.save();
  ctx.strokeStyle = ending ? 'rgba(210, 230, 255, 0.22)' : 'rgba(210, 230, 255, 0.32)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const rx = ((i * 79 + t * 220) % (W + 220)) - 110;
    const ry = ((i * 137 + t * 980) % (H + 220)) - 110;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 12, ry + 48);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// ESTABLISHING SET 2: Authentic Living Turkish Kahvehane Interior!
// Layer A: Wall, Window (with outdoor umbrella outside!), Gazete Amca, Okey Table, Boiling Çay Kazanı + Çaycı!
// Layer B (separate helper drawForegroundKahveTable): Drawn AFTER seated Orhan & Mert so they truly sit IN chairs AT the table!
// ---------------------------------------------------------------------------
function drawKiraathaneRoomBackdrop(
  ctx: CanvasRenderingContext2D,
  t: number,
  opts?: {
    bokehMode?: number; // 0 = rich lively kahvehane room, 1 = deep soft-focus macro background
    windowFocus?: boolean;
    showPatrons?: boolean;
  }
) {
  const bokehMode = clamp01(opts?.bokehMode ?? 0);
  const windowFocus = opts?.windowFocus ?? false;
  const showPatrons = opts?.showPatrons ?? true;

  // Warm cozy timber interior wall backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, bokehMode > 0.5 ? '#1B1110' : '#26140F');
  bg.addColorStop(0.48, bokehMode > 0.5 ? '#2C1814' : K.woodWall);
  bg.addColorStop(1, '#1A0E0A');
  ctx.fillStyle = bg;
  ctx.fillRect(-120, -120, W + 240, H + 240);

  if (bokehMode < 0.72) {
    ctx.save();
    ctx.globalAlpha = 1 - bokehMode;

    // Classic wood wainscoting panels along lower kahvehane wall
    ctx.strokeStyle = 'rgba(22, 11, 8, 0.45)';
    ctx.lineWidth = 5;
    for (let px = 40; px < W; px += 180) {
      ctx.strokeRect(px, 680, 152, 480);
    }

    // Large rain-streaked Kahvehane street window (showing outdoor striped umbrella & warm streetlamp outside!)
    const winX = windowFocus ? 100 : 54;
    const winW = windowFocus ? 880 : 380;
    const winY = 235;
    const winH = 540;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, 16);
    ctx.clip();

    const outG = ctx.createLinearGradient(winX, winY, winX, winY + winH);
    outG.addColorStop(0, '#1B2542');
    outG.addColorStop(0.55, '#3E3348');
    outG.addColorStop(1, '#8C5239');
    ctx.fillStyle = outG;
    ctx.fillRect(winX, winY, winW, winH);

    // Warm streetlamp bokeh outside
    const orbs: Array<[number, number, number]> = [
      [winX + winW * 0.28, winY + 210, 120],
      [winX + winW * 0.65, winY + 295, 160],
    ];
    for (const [ox, oy, orad] of orbs) {
      const og = ctx.createRadialGradient(ox, oy, 10, ox, oy, orad);
      og.addColorStop(0, 'rgba(255, 224, 132, 0.78)');
      og.addColorStop(0.45, 'rgba(255, 166, 72, 0.28)');
      og.addColorStop(1, 'rgba(255, 166, 72, 0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(ox, oy, orad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outdoor striped umbrella silhouette visible right outside the kahve window!
    ctx.save();
    ctx.translate(winX + winW * 0.32, winY + winH - 125);
    ctx.fillStyle = 'rgba(185, 28, 28, 0.65)';
    ctx.beginPath();
    ctx.moveTo(-125, 0);
    ctx.quadraticCurveTo(0, -82, 125, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 251, 235, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-45, 0);
    ctx.quadraticCurveTo(0, -68, 45, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Animated raindrops sliding down the glass
    ctx.fillStyle = 'rgba(235, 245, 255, 0.42)';
    for (let i = 0; i < 16; i++) {
      const rx = winX + ((i * 73) % winW);
      const ry = winY + ((i * 97 + t * (28 + (i % 4) * 14)) % winH);
      ctx.beginPath();
      ctx.ellipse(rx, ry, 2.8, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = K.woodTrim;
    ctx.lineWidth = 14;
    ctx.strokeRect(winX, winY, winW, winH);
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(winX + winW * 0.5, winY);
    ctx.lineTo(winX + winW * 0.5, winY + winH);
    ctx.moveTo(winX, winY + winH * 0.5);
    ctx.lineTo(winX + winW, winY + winH * 0.5);
    ctx.stroke();

    if (!windowFocus) {
      // Vintage Kahvehane Price Menu Board on back wall ("ÇAY · ORALET · GAZOZ · KAHVE")
      ctx.fillStyle = '#18241C';
      ctx.strokeStyle = K.chairWood;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(458, 275, 235, 195, 10);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = K.gold;
      ctx.font = `900 22px ${FONT_DISPLAY}`;
      ctx.fillText('ÇAY OCAĞI', 482, 308);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `700 18px ${FONT_MONO}`;
      ctx.fillText('• İNCE BELLİ ÇAY', 478, 344);
      ctx.fillStyle = '#FDBA74';
      ctx.fillText('• PORTAKAL ORALET', 478, 376);
      ctx.fillStyle = '#86EFAC';
      ctx.fillText('• SOĞUK GAZOZ', 478, 408);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText('• TÜRK KAHVESİ', 478, 440);

      // Classic round ticking kahvehane wall clock!
      const clkX = 768;
      const clkY = 335;
      ctx.fillStyle = '#FFFDF5';
      ctx.strokeStyle = K.chairWoodDark;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(clkX, clkY, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = K.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(clkX, clkY);
      ctx.lineTo(clkX, clkY - 26);
      ctx.moveTo(clkX, clkY);
      ctx.lineTo(clkX + 20, clkY + 8);
      ctx.stroke();

      // RIGHT SIDE: Traditional Boiling Double-Demlik Copper ÇAY OCAĞI + Friendly ÇAYCI!
      const ocakX = 875;
      const ocakY = 665;

      // Back shelves with colorful ORALET jars & stacked clean çay glasses!
      ctx.fillStyle = '#4A2616';
      ctx.strokeStyle = K.ink;
      ctx.lineWidth = 5;
      ctx.fillRect(720, 488, 320, 18);
      ctx.strokeRect(720, 488, 320, 18);
      // Orange Oralet & Red Kuşburnu powder jars!
      [
        { jx: 760, col: '#F97316' },
        { jx: 816, col: '#DC2626' },
        { jx: 872, col: '#22C55E' },
      ].forEach((jar) => {
        ctx.fillStyle = jar.col;
        ctx.strokeStyle = K.ink;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(jar.jx - 20, 434, 40, 52, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(jar.jx - 16, 424, 32, 10);
        ctx.strokeRect(jar.jx - 16, 424, 32, 10);
      });

      // Friendly Çaycı standing behind the counter!
      if (showPatrons) {
        drawKahvePatron(ctx, {
          x: 752,
          y: 668,
          scale: 0.62,
          facing: -1,
          t,
          variant: 'cayci',
          shirtColor: '#E2E8F0',
          hasMustache: true,
        });
      }

      // Wood counter shelf
      ctx.fillStyle = '#522C1A';
      ctx.strokeStyle = K.ink;
      ctx.lineWidth = 6;
      ctx.fillRect(675, ocakY + 128, 390, 290);
      ctx.strokeRect(675, ocakY + 128, 390, 290);

      // Glowing red burner flame visibly boiling underneath the copper Çay Kazanı!
      const flamePulse = 0.78 + Math.sin(t * 14) * 0.22;
      const burnerG = ctx.createRadialGradient(ocakX, ocakY + 125, 8, ocakX, ocakY + 125, 86);
      burnerG.addColorStop(0, `rgba(255, 115, 30, ${(0.85 * flamePulse).toFixed(3)})`);
      burnerG.addColorStop(1, 'rgba(255, 80, 20, 0)');
      ctx.fillStyle = burnerG;
      ctx.beginPath();
      ctx.arc(ocakX, ocakY + 125, 86, 0, Math.PI * 2);
      ctx.fill();

      // Big gleaming Copper Çay Kazanı!
      const copG = ctx.createLinearGradient(ocakX - 88, 0, ocakX + 88, 0);
      copG.addColorStop(0, '#8A481E');
      copG.addColorStop(0.42, K.copperLight);
      copG.addColorStop(1, '#6E3715');
      ctx.fillStyle = copG;
      ctx.beginPath();
      ctx.roundRect(ocakX - 86, ocakY - 35, 172, 165, 18);
      ctx.fill();
      ctx.stroke();

      // Brass tap (musluk) + pressure dial on kazan
      ctx.fillStyle = K.gold;
      ctx.beginPath();
      ctx.arc(ocakX - 28, ocakY + 62, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // TWO steaming steel DEMLİKS perched on top of the boiling kazan!
      [-42, 42].forEach((dx) => {
        ctx.fillStyle = '#CBD5E1';
        ctx.strokeStyle = K.ink;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(ocakX + dx, ocakY - 62, 38, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Lid knob
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(ocakX + dx, ocakY - 92, 8, 0, Math.PI * 2);
        ctx.fill();
      });

      // Vigorous rolling boiling steam plumes rising from the çay kazanı!
      for (let i = 0; i < 6; i++) {
        const p = (t * 0.68 + i * 0.17) % 1;
        const sx = ocakX + (i % 2 === 0 ? -36 : 36) + Math.sin(t * 3 + i * 2) * 18;
        const sy = ocakY - 98 - p * 195;
        ctx.fillStyle = `rgba(255, 245, 228, ${(Math.sin(p * Math.PI) * 0.28).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, lerp(14, 44, p), 0, Math.PI * 2);
        ctx.fill();
      }

      // MIDGROUND LIVING KAHVEHANE PATRONS (Gazete Okuyan Amca + 3-4 Kişilik Okey Masası!)
      if (showPatrons) {
        // 1. WINDOW-SIDE GAZETE OKUYAN AMCA (sitting in real kahve chair at small table with tea + oralet!)
        drawKahveChair(ctx, 138, 868, 0.72, { side: 'left' });
        drawKahvePatron(ctx, {
          x: 158,
          y: 832,
          scale: 0.64,
          facing: 1,
          t,
          variant: 'amca_gazete',
          shirtColor: '#F1F5F9',
          vestColor: '#7C2D12',
          hasKasket: true,
          hasMustache: true,
          hasGlasses: true,
        });
        // Amca's small wooden window table with steaming tea + bright orange oralet!
        ctx.fillStyle = K.tableWood;
        ctx.strokeStyle = K.ink;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(195, 882, 135, 22, 8);
        ctx.fill();
        ctx.stroke();
        drawInceBelliGlass(ctx, 242, 845, 0.34, { t, saucer: true, steam: 0.75, backlitGlow: 0.4 });
        drawInceBelliGlass(ctx, 294, 845, 0.34, {
          t,
          saucer: true,
          steam: 0.65,
          backlitGlow: 0.5,
          isOralet: true,
        });

        // 2. MIDGROUND CENTER-RIGHT OKEY TABLE (Friends & Amca playing OKEY with racks, tiles, gazoz & oralet!)
        drawOkeyTableGroup(ctx, 565, 868, 0.68, t);
      }
    }

    // Warm hanging vintage brass pendant lamps overhead
    [255, 580, 865].forEach((lx, idx) => {
      const ly = 195 + (idx % 2) * 18;
      const halo = ctx.createRadialGradient(lx, ly + 40, 12, lx, ly + 40, 270);
      halo.addColorStop(0, 'rgba(255, 232, 160, 0.42)');
      halo.addColorStop(0.5, 'rgba(255, 178, 72, 0.13)');
      halo.addColorStop(1, 'rgba(255, 178, 72, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, ly + 40, 270, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = K.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, ly);
      ctx.stroke();

      ctx.fillStyle = '#8F4D22';
      ctx.beginPath();
      ctx.arc(lx, ly + 22, 44, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF3C4';
      ctx.beginPath();
      ctx.arc(lx, ly + 24, 14, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  // Deep warm bokeh lights when diving macro inside the glass (same kahvehane atmosphere!)
  if (bokehMode > 0.15) {
    ctx.save();
    ctx.globalAlpha = bokehMode;
    const bokehs: Array<[number, number, number, string]> = [
      [180, 340, 145, 'rgba(255, 204, 102, 0.26)'],
      [840, 420, 175, 'rgba(245, 158, 11, 0.22)'],
      [220, 920, 130, 'rgba(239, 68, 68, 0.18)'],
      [860, 1060, 155, 'rgba(255, 214, 102, 0.2)'],
      [520, 240, 190, 'rgba(255, 226, 145, 0.16)'],
    ];
    for (const [bx, by, br, col] of bokehs) {
      const driftX = Math.sin(t * 0.5 + bx) * 14;
      const g = ctx.createRadialGradient(bx + driftX, by, 10, bx + driftX, by, br);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(255, 204, 102, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx + driftX, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// Foreground Green-Baize & Wood Kahvehane Tabletop (drawn AFTER seated Orhan & Mert so they sit naturally at the table!)
function drawForegroundKahveTable(
  ctx: CanvasRenderingContext2D,
  t: number,
  opts?: {
    tableY?: number;
    bokehMode?: number;
    showSideDrinks?: boolean;
  }
) {
  const tableY = opts?.tableY ?? 1165;
  const bokehMode = clamp01(opts?.bokehMode ?? 0);
  const showSideDrinks = opts?.showSideDrinks ?? false;

  if (tableY < H + 40) {
    const tblG = ctx.createLinearGradient(0, tableY, 0, H + 80);
    tblG.addColorStop(0, bokehMode > 0.5 ? '#3D2216' : K.tableWood);
    tblG.addColorStop(0.2, bokehMode > 0.5 ? '#28150D' : K.tableWoodDark);
    tblG.addColorStop(1, '#1E0F09');
    ctx.fillStyle = tblG;
    ctx.fillRect(-100, tableY, W + 200, H - tableY + 140);

    if (bokehMode < 0.6) {
      ctx.save();
      ctx.globalAlpha = 1 - bokehMode;
      const feltG = ctx.createLinearGradient(0, tableY + 16, 0, H);
      feltG.addColorStop(0, K.tableGreen);
      feltG.addColorStop(1, K.tableGreenDark);
      ctx.fillStyle = feltG;
      ctx.beginPath();
      ctx.roundRect(42, tableY + 18, W - 84, H - tableY + 60, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 214, 102, 0.34)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-100, tableY);
    ctx.lineTo(W + 100, tableY);
    ctx.stroke();

    // Optional authentic kahve side props on outer edges of the table (gazoz + glowing orange oralet + şekerlik!)
    if (showSideDrinks && bokehMode < 0.45) {
      drawGazozBottle(ctx, 118, tableY + 12, 0.92, t);
      drawSekerlik(ctx, 212, tableY + 62, 0.82);
      drawInceBelliGlass(ctx, 946, tableY + 2, 0.72, {
        t,
        saucer: true,
        showSpoon: true,
        spoonAngle: -0.22,
        steam: 0.75,
        backlitGlow: 0.6,
        isOralet: true,
      });
    }
  }

  // Floating warm tea-house dust motes
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const mx = ((i * 113 + t * (8 + (i % 4) * 3)) % (W + 40)) - 20;
    const my = ((i * 157 - t * 10 + Math.sin(t + i) * 24) % H + H) % H;
    const ma = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.9 + i));
    ctx.fillStyle = `rgba(255, 236, 178, ${ma.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(mx, my, 2 + (i % 3) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Convenience wrapper when no foreground characters need to tuck behind the table
function drawKiraathaneInterior(
  ctx: CanvasRenderingContext2D,
  t: number,
  opts?: {
    tableY?: number;
    bokehMode?: number;
    windowFocus?: boolean;
    showPatrons?: boolean;
    showSideDrinks?: boolean;
  }
) {
  drawKiraathaneRoomBackdrop(ctx, t, opts);
  drawForegroundKahveTable(ctx, t, opts);
}

// ---------------------------------------------------------------------------
// Hanging Turkish Çaycı Silver Tray (Askılı Tepsi) Delivering Tea & Oralet!
// ---------------------------------------------------------------------------
function drawHangingTeaTray(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  swayRad: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swayRad);

  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(-148, 0);
  ctx.quadraticCurveTo(0, -255, 148, 0);
  ctx.stroke();
  ctx.strokeStyle = '#DCE4EE';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-148, 0);
  ctx.quadraticCurveTo(0, -255, 148, 0);
  ctx.stroke();

  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 4, 165, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

// ===========================================================================
// SHOT 1 (0.00s – 6.55s): Outdoor Umbrella Patio -> Enter Kıraathane -> Tray Serves Orhan & Mert!
// ===========================================================================
function renderTeaShot1PourHook(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const enterT = 2.18;
  const orbitT = 4.08;

  if (localT < enterT) {
    // BEAT A (0.00 - 2.18s): Rainy evening mahalle street with outdoor striped umbrellas, seated patrons,
    // gazete amca, gazoz & oralet -> Dolly smoothly THROUGH the opening Kıraathane door!
    const dollyP = easeInOutCubic(remap(localT, 0.0, enterT));
    const doorOpenP = easeOutCubic(remap(localT, 1.05, 1.88));
    const zoom = lerp(1.0, 2.45, Math.pow(dollyP, 1.65));
    const panY = lerp(0, 120, dollyP);

    withCam(ctx, { zoom, panY, t: localT, pivotY: 960 }, () => {
      drawStreetStorefront(ctx, localT, doorOpenP);
    });

    const warmFlash = easeInOutCubic(remap(localT, 1.72, enterT));
    if (warmFlash > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 226, 152, ${(warmFlash * 0.88).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    drawComicTag(ctx, 'İSTANBUL · MAHALLE KIRAATHANESİ', W * 0.48, 275, localT - 0.15, {
      bg: K.gold,
      color: K.ink,
      size: 34,
      angle: -0.015,
    });
  } else if (localT < orbitT) {
    // BEAT B (2.18 - 4.08s): Inside the lively kahvehane! Okey table, gazete amca, boiling çay kazanı behind —
    // Çaycı's hanging silver tray glides in and sets down the steaming İnce Belli right next to gazoz & oralet!
    const subT = localT - enterT;
    const arriveP = easeOutCubic(remap(subT, 0.08, 0.92));
    const trayLeaveP = easeInOutCubic(remap(subT, 1.05, 1.72));
    const setDownShake = dampedShake(subT - 0.92, 9, 0.24);
    const zoom = lerp(1.03, 1.11, easeInOutCubic(remap(subT, 0, orbitT - enterT)));

    withCam(ctx, { zoom, shake: setDownShake, t: localT, pivotY: 980 }, () => {
      drawKiraathaneInterior(ctx, localT, {
        tableY: 1145,
        showPatrons: true,
        showSideDrinks: true,
      });

      const glassX = lerp(960, W * 0.49, arriveP);
      const glassY = lerp(890, 990, arriveP);

      if (trayLeaveP < 0.98) {
        const trayX = subT < 0.95 ? glassX : lerp(W * 0.49, 1280, trayLeaveP);
        const trayY = subT < 0.95 ? glassY + 132 : lerp(glassY + 115, 760, trayLeaveP);
        const sway = subT < 0.95 ? lerp(0.18, 0, arriveP) : -0.14 * trayLeaveP;
        drawHangingTeaTray(ctx, trayX, trayY, sway);
      }

      drawInceBelliGlass(ctx, glassX, glassY, 1.48, {
        fill: 0.86,
        t: localT,
        saucer: true,
        showSpoon: true,
        spoonAngle:
          0.22 +
          (subT > 0.92
            ? Math.sin((subT - 0.92) * 18) * 0.06 * Math.exp(-(subT - 0.92) * 2.5)
            : 0),
        steam: 0.95,
        backlitGlow: 0.92,
        waistGlow: remap(subT, 1.05, 1.55) * 0.78,
      });
    });

    const fadeIn = 1 - easeOutCubic(remap(subT, 0, 0.35));
    if (fadeIn > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 226, 152, ${(fadeIn * 0.82).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  } else {
    // BEAT C (4.08 - 6.55s): Real kahvehane table with BOTH Orhan (oriwoodkid) & Mert sitting on real wooden chairs!
    // Okey table, gazete amca, and boiling çay kazanı alive behind them; gazoz, oralet & hero ince belli on the table!
    const subT = localT - orbitT;
    const zoom = lerp(1.05, 1.0, easeOutCubic(remap(subT, 0, 1.4)));

    withCam(ctx, { zoom, t: localT }, () => {
      drawKiraathaneRoomBackdrop(ctx, localT, { showPatrons: true });

      // Real wooden kahve chair backrests directly behind Orhan & Mert!
      drawKahveChair(ctx, 245, 1135, 1.08, { side: 'back', backrestOnly: true });
      drawKahveChair(ctx, 825, 1135, 1.08, { side: 'back', backrestOnly: true });

      // Orhan (oriwoodkid) seated on left chair leaning toward the ince belli!
      drawStudioChar(ctx, {
        role: 'narrator',
        x: 245,
        y: 1125,
        scale: 1.04,
        facing: 1,
        t: localT,
        emotion: 'asking',
        talking: true,
        fireRim: 0.58,
        leftArmAngle: 1.85,
        rightArmAngle: -0.32 + Math.sin(localT * 4.2) * 0.08,
      });

      // Mert seated across on right chair with curious grin & his orange oralet!
      drawStudioChar(ctx, {
        role: 'mert',
        x: 825,
        y: 1130,
        scale: 1.02,
        facing: -1,
        t: localT,
        emotion: 'calm',
        talking: false,
        fireRim: 0.45,
        leftArmAngle: 2.65 + Math.sin(localT * 2.5) * 0.06,
        rightArmAngle: 1.35,
      });

      // Foreground green-baize kahvehane tabletop layered OVER their laps!
      drawForegroundKahveTable(ctx, localT, { tableY: 1175 });

      // Side kahve drinks: chilled green GAZOZ bottle by Orhan + glowing orange ORALET by Mert + şekerlik!
      drawGazozBottle(ctx, 128, 1168, 0.85, localT);
      drawSekerlik(ctx, 355, 1222, 0.78);
      drawInceBelliGlass(ctx, 795, 1136, 0.78, {
        t: localT,
        saucer: true,
        showSpoon: true,
        spoonAngle: -0.22,
        steam: 0.8,
        backlitGlow: 0.65,
        isOralet: true,
      });

      // Hero steaming Tavşan Kanı İnce Belli right at center of their table!
      drawInceBelliGlass(ctx, 535, 1085, 1.16, {
        fill: 0.86,
        t: localT,
        saucer: true,
        showSpoon: true,
        spoonAngle: 0.2 + Math.sin(localT * 2.5) * 0.03,
        steam: 0.95,
        backlitGlow: 0.92,
        waistGlow: 0.45 + Math.sin(localT * 4) * 0.15,
      });

      drawComicTag(ctx, 'SADECE GÜZEL DURSUN DİYE Mİ?', W * 0.48, 280, subT - 0.22, {
        bg: K.teaBright,
        color: K.white,
        size: 38,
        angle: 0.015,
      });
    });

    const whip = 1 - easeOutCubic(remap(subT, 0, 0.2));
    drawDirectionalWhipBlur(ctx, whip, 'x', 'rgba(255, 214, 102, 0.42)');
  }

  drawTeaSubtitle(ctx, localT, [
    {
      start: 0.0,
      end: 1.7,
      words: [
        { text: 'HER' },
        { text: 'GÜN' },
        { text: 'ELİMİZE' },
        { text: 'ALDIĞIMIZ' },
      ],
    },
    {
      start: 1.7,
      end: 4.05,
      words: [
        { text: 'BU' },
        { text: 'İNCE', accent: K.gold },
        { text: 'BELLİ', accent: K.gold },
        { text: 'ÇAY' },
        { text: 'BARDAĞI,' },
      ],
    },
    {
      start: 4.12,
      end: dur - 0.12,
      words: [
        { text: 'SENCE' },
        { text: 'SADECE' },
        { text: 'GÜZEL', accent: K.teaBright },
        { text: 'DURSUN' },
        { text: 'DİYE' },
        { text: 'Mİ?' },
      ],
    },
  ]);

  drawVignette(ctx, 0.28);
}

// ===========================================================================
// SHOT 2 (6.55s – 12.60s): Living Kahve Table Proof! Tulip Silhouette -> Cooling Mug vs Glowing Ince Belli!
// ===========================================================================
function renderTeaShot2MythTwist(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const shiftT = 2.95;
  const revealT = 4.05;
  const panP = easeInOutCubic(remap(localT, shiftT - 0.15, shiftT + 0.65));
  const thermalP = easeInOutCubic(remap(localT, revealT - 0.25, revealT + 0.55));
  const shake = dampedShake(localT - revealT, 10, 0.24);

  withCam(
    ctx,
    {
      zoom: lerp(1.03, 1.09, easeInOutCubic(localT / dur)),
      panX: lerp(28, -14, panP),
      shake,
      t: localT,
      pivotY: 940,
    },
    () => {
      // Same lively kahvehane (okey players, gazete amca, boiling çay kazanı softly receding as thermal focus turns on!)
      drawKiraathaneInterior(ctx, localT, {
        tableY: 1125,
        bokehMode: lerp(0.1, 0.34, thermalP),
        showPatrons: true,
        showSideDrinks: false,
      });

      // Subtle gazoz bottle resting on far edge of table for real kahve continuity
      if (panP < 0.55) {
        ctx.save();
        ctx.globalAlpha = 1 - panP * 1.6;
        drawGazozBottle(ctx, 130, 1110, 0.85, localT);
        ctx.restore();
      }
      drawSekerlik(ctx, 920, 1142, 0.78);

      // Soft poetic golden tulip silhouette embracing the glass ("lale gibi görünsün")
      const tulipAlpha =
        remap(localT, 0.25, 0.85) * (1 - easeOutCubic(remap(localT, shiftT - 0.25, shiftT + 0.35)));
      if (tulipAlpha > 0.02) {
        const tx = lerp(W * 0.48, 695, panP);
        const ty = 925;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.globalAlpha = tulipAlpha * 0.72;
        ctx.strokeStyle = K.gold;
        ctx.lineWidth = 5;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(0, 175);
        ctx.bezierCurveTo(-195, 70, -175, -155, -28, -210);
        ctx.quadraticCurveTo(0, -145, 28, -210);
        ctx.bezierCurveTo(175, -155, 195, 70, 0, 175);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Left of table: Straight ceramic MUG rapidly cooling down
      if (panP > 0.02) {
        const mugX = lerp(-140, 275, panP);
        const coldP = easeOutCubic(remap(localT, shiftT + 0.15, dur));
        drawCeramicMug(ctx, mugX, 1010, 1.22, { t: localT, coldP });

        if (localT >= shiftT + 0.45) {
          drawComicTag(ctx, 'DÜZ KUPA · ÇABUK SOĞUR', Math.max(295, mugX + 20), 748, localT - (shiftT + 0.45), {
            bg: '#334155',
            color: '#93C5FD',
            size: 26,
            angle: -0.025,
            maxW: 410,
          });
        }
      }

      // Right/Center of table: Hero İnce Belli glowing into live thermal streamlines!
      const glassX = lerp(W * 0.48, 700, panP);
      drawInceBelliGlass(ctx, glassX, 948, lerp(1.58, 1.46, panP), {
        fill: 0.86,
        t: localT,
        saucer: true,
        steam: 0.9,
        thermalBlend: thermalP,
        backlitGlow: 0.95,
        waistGlow: thermalP * 0.85,
      });

      if (thermalP > 0.15) {
        ctx.save();
        ctx.globalAlpha = thermalP;
        for (let i = 0; i < 4; i++) {
          const ang = localT * 3.5 + (i * Math.PI) / 2;
          const px = glassX + Math.cos(ang) * 44;
          const py = 998 + Math.sin(ang) * 32;
          ctx.fillStyle = i % 2 === 0 ? K.gold : '#FB923C';
          ctx.beginPath();
          ctx.arc(px, py, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (localT >= revealT - 0.05) {
        drawComicTag(ctx, 'GİZLİ ISI MÜHENDİSLİĞİ!', W * 0.48, 305, localT - revealT, {
          bg: K.gold,
          color: K.ink,
          size: 48,
          angle: 0.015,
        });
      } else if (localT >= 0.45) {
        drawComicTag(ctx, 'LALE GİBİ SÜS MÜ?', W * 0.48, 305, localT - 0.45, {
          bg: '#2A150E',
          color: K.gold,
          size: 42,
          angle: -0.015,
        });
      }
    }
  );

  const whip = 1 - easeOutCubic(remap(localT, 0, 0.18));
  drawDirectionalWhipBlur(ctx, whip, 'x', 'rgba(255, 214, 102, 0.38)');

  drawTeaSubtitle(ctx, localT, [
    {
      start: 0.12,
      end: 2.92,
      words: [
        { text: 'ÇOĞU' },
        { text: 'KİŞİ' },
        { text: 'LALE', accent: K.gold },
        { text: 'GİBİ' },
        { text: 'GÖRÜNSÜN' },
        { text: 'SANIR.' },
      ],
    },
    {
      start: 3.02,
      end: dur - 0.15,
      words: [
        { text: 'AMA' },
        { text: 'ARKASINDA' },
        { text: 'RESMEN' },
        { text: 'ISI', accent: K.cyan },
        { text: 'MÜHENDİSLİĞİ', accent: K.gold },
        { text: 'VAR!' },
      ],
    },
  ]);

  drawVignette(ctx, 0.3);
}

// ===========================================================================
// SHOT 3 (12.60s – 22.14s): CONTINUOUS CAMERA DIVE INSIDE THE GLASS ON THE KAHVE TABLE!
// ===========================================================================
function renderTeaShot3ThermalPhysics(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const beatBT = 4.6;
  const glideP = easeInOutCubic(remap(localT, beatBT - 0.35, beatBT + 0.65));
  const zoom = lerp(1.02, 1.08, easeInOutCubic(localT / dur));

  const glassY = lerp(1035, 735, glideP);
  const glassX = lerp(W * 0.45, 385, glideP);

  withCam(ctx, { zoom, t: localT, pivotY: 820 }, () => {
    drawKiraathaneInterior(ctx, localT, {
      tableY: lerp(1360, 1085, glideP),
      bokehMode: 0.82,
      showPatrons: false,
    });

    drawInceBelliGlass(ctx, glassX, glassY, 2.48, {
      fill: 0.88,
      t: localT,
      saucer: true,
      steam: 0.55,
      thermalBlend: 1,
      backlitGlow: 0.95,
      waistGlow: glideP * 0.9,
    });

    const upperAlpha = 1 - easeOutCubic(remap(localT, beatBT - 0.1, beatBT + 0.45));
    if (upperAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = upperAlpha;
      for (let i = -2; i <= 2; i++) {
        const cyc = (localT * 0.88 + (i + 2) * 0.18) % 1;
        const ax = glassX + i * 58;
        const ay = lerp(glassY - 275, glassY - 455, cyc);
        const a = Math.sin(cyc * Math.PI) * 0.92;
        ctx.strokeStyle = `rgba(252, 211, 77, ${a.toFixed(3)})`;
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ax, ay + 36);
        ctx.lineTo(ax, ay);
        ctx.lineTo(ax - 12, ay + 14);
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + 12, ay + 14);
        ctx.stroke();
      }

      const popA = easeOutBack(remap(localT, 0.55, 0.95), 1.3);
      if (popA > 0.02) {
        ctx.save();
        ctx.translate(756, 725);
        ctx.scale(popA, popA);
        ctx.fillStyle = 'rgba(22, 14, 14, 0.9)';
        ctx.strokeStyle = K.gold;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(-138, -54, 276, 108, 18);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = K.gold;
        ctx.font = `900 40px ${FONT_MONO}`;
        ctx.fillText('~68°C', 0, -16);
        ctx.fillStyle = K.white;
        ctx.font = `900 22px ${FONT_DISPLAY}`;
        ctx.fillText('GENİŞ AĞIZ · ILINIR ✓', 0, 26);
        ctx.restore();
      }

      drawComicTag(ctx, 'ÜSTÜ GENİŞ · DİLİNİ YAKMAZ ✓', W * 0.48, 290, localT - 0.25, {
        bg: K.gold,
        color: K.ink,
        size: 38,
        angle: -0.015,
        maxW: 780,
      });
      ctx.restore();
    }

    const lowerAlpha = easeOutCubic(remap(localT, beatBT - 0.05, beatBT + 0.55));
    if (lowerAlpha > 0.02) {
      const subT = Math.max(0, localT - beatBT);
      ctx.save();
      ctx.globalAlpha = lowerAlpha;

      const waistY = glassY - 62;
      ctx.strokeStyle = K.cyan;
      ctx.lineWidth = 7;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.moveTo(glassX - 135, waistY);
      ctx.lineTo(glassX + 135, waistY);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < 7; i++) {
        const ang = localT * 3.5 + (i * Math.PI * 2) / 7;
        const px = glassX + Math.cos(ang) * 92;
        const py = glassY + 95 + Math.sin(ang) * 70;
        ctx.fillStyle = i % 2 === 0 ? '#FDE047' : '#FB923C';
        ctx.beginPath();
        ctx.arc(px, py, 9.5, 0, Math.PI * 2);
        ctx.fill();
      }

      const cardPop = easeOutBack(remap(subT, 0.5, 0.95), 1.25);
      if (cardPop > 0.02) {
        ctx.save();
        ctx.translate(742, 815);
        ctx.scale(cardPop, cardPop);
        ctx.fillStyle = 'rgba(20, 12, 13, 0.92)';
        ctx.strokeStyle = K.cyan;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(-150, -168, 300, 336, 22);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = K.coral;
        ctx.font = `900 44px ${FONT_MONO}`;
        ctx.fillText('~88°C', 0, -112);

        ctx.fillStyle = K.white;
        ctx.font = `900 22px ${FONT_DISPLAY}`;
        ctx.fillText('DAR BEL ISI BARİYERİ', 0, -64);

        const mugW = lerp(215, 76, easeOutCubic(remap(subT, 0.9, 3.6)));
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.roundRect(-110, -16, 220, 28, 8);
        ctx.fill();
        ctx.fillStyle = '#60A5FA';
        ctx.beginPath();
        ctx.roundRect(-110, -16, mugW, 28, 8);
        ctx.fill();
        ctx.fillStyle = '#BFDBFE';
        ctx.font = `900 20px ${FONT_DISPLAY}`;
        ctx.fillText('KUPA · ÇABUK SOĞUR', 0, 32);

        const teaW = lerp(218, 198, easeOutCubic(remap(subT, 0.9, 3.6)));
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.roundRect(-110, 68, 220, 28, 8);
        ctx.fill();
        ctx.fillStyle = K.emerald;
        ctx.beginPath();
        ctx.roundRect(-110, 68, teaW, 28, 8);
        ctx.fill();
        ctx.fillStyle = K.emerald;
        ctx.font = `900 21px ${FONT_DISPLAY}`;
        ctx.fillText('İNCE BELLİ · SICAK ✓', 0, 120);
        ctx.restore();
      }

      drawComicTag(ctx, 'DAR BEL = SON YUDUMA KADAR SICAK!', W * 0.48, 290, subT - 0.15, {
        bg: K.cyan,
        color: K.ink,
        size: 36,
        angle: 0.015,
        maxW: 780,
      });
      ctx.restore();
    }
  });

  const introWhip = 1 - easeOutCubic(remap(localT, 0, 0.2));
  drawDirectionalWhipBlur(ctx, introWhip, 'y', 'rgba(255, 198, 92, 0.35)');

  drawTeaSubtitle(ctx, localT, [
    {
      start: 0.14,
      end: 2.2,
      words: [
        { text: 'ÜSTÜ' },
        { text: 'GENİŞ', accent: K.gold },
        { text: 'OLDUĞU' },
        { text: 'İÇİN' },
      ],
    },
    {
      start: 2.2,
      end: 4.5,
      words: [
        { text: 'ÜSTTEKİ' },
        { text: 'YUDUM' },
        { text: 'ILINIR,' },
        { text: 'DİLİNİ' },
        { text: 'YAKMAZ!', accent: K.emerald },
      ],
    },
    {
      start: 4.68,
      end: 7.15,
      words: [
        { text: 'DAR', accent: K.cyan },
        { text: 'BEL', accent: K.cyan },
        { text: 'İSE' },
        { text: 'ISI' },
        { text: 'DOLAŞIMINI' },
        { text: 'YAVAŞLATIP' },
      ],
    },
    {
      start: 7.15,
      end: dur - 0.12,
      words: [
        { text: 'ALTI' },
        { text: 'SON' },
        { text: 'YUDUMA' },
        { text: 'KADAR' },
        { text: 'SIMSICAK', accent: K.gold },
        { text: 'TUTAR!' },
      ],
    },
  ]);

  drawVignette(ctx, 0.3);
}

// ===========================================================================
// SHOT 4 (22.14s – 30.48s): Backlit Against Kahve Window -> Pinch Grip Over Lively Kahve Table!
// ===========================================================================
function renderTeaShot4ErgoClarity(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const gripBeatT = 4.95;
  const inGrip = localT >= gripBeatT;
  const subT = inGrip ? localT - gripBeatT : localT;

  if (!inGrip) {
    const zoom = lerp(1.0, 1.09, easeInOutCubic(remap(localT, 0, gripBeatT)));
    const brewStage = localT < 1.25 ? 0 : 1;
    const brewColor = brewStage === 0 ? '#D97706' : K.teaRuby;
    const brewGlow = brewStage === 0 ? '#FCD34D' : '#F43F5E';

    withCam(ctx, { zoom, t: localT, pivotY: 790 }, () => {
      drawKiraathaneInterior(ctx, localT, {
        tableY: 1185,
        windowFocus: true,
        showSideDrinks: true,
      });

      const rayG = ctx.createRadialGradient(W * 0.48, 795, 30, W * 0.48, 795, 360);
      rayG.addColorStop(0, 'rgba(255, 240, 185, 0.85)');
      rayG.addColorStop(0.45, 'rgba(229, 57, 53, 0.34)');
      rayG.addColorStop(1, 'rgba(229, 57, 53, 0)');
      ctx.fillStyle = rayG;
      ctx.beginPath();
      ctx.arc(W * 0.48, 795, 360, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(229, 57, 53, 0.35)';
      ctx.beginPath();
      ctx.ellipse(W * 0.48 - 55, 1235, 155, 28, -0.06, 0, Math.PI * 2);
      ctx.fill();

      drawInceBelliGlass(ctx, W * 0.48, 825, 2.02, {
        fill: 0.87,
        t: localT,
        saucer: false,
        steam: 0.82,
        brewColor,
        brewGlow,
        backlitGlow: 1.0,
      });

      const swatches = [
        { label: 'AÇIK', col: '#E59A38', x: 245 },
        { label: 'TAVŞAN KANI ✓', col: '#C81E2B', x: 515 },
        { label: 'KOYU', col: '#580C17', x: 785 },
      ];
      swatches.forEach((sw, idx) => {
        const isHero = idx === 1 && localT >= 1.45;
        const sc = isHero ? 1.1 : 0.94;
        ctx.save();
        ctx.translate(sw.x, 405);
        ctx.scale(sc, sc);
        ctx.fillStyle = sw.col;
        ctx.strokeStyle = isHero ? K.gold : K.ink;
        ctx.lineWidth = isHero ? 7 : 5;
        ctx.beginPath();
        ctx.roundRect(-115, -35, 230, 70, 16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = K.white;
        ctx.font = `900 ${isHero ? 23 : 26}px ${FONT_DISPLAY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sw.label, 0, 2);
        ctx.restore();
      });

      drawComicTag(ctx, 'ŞEFFAF CAM = TAVŞAN KANI!', W * 0.48, 282, localT - 0.25, {
        bg: K.gold,
        color: K.ink,
        size: 40,
        angle: -0.015,
      });
    });

    const introWhip = 1 - easeOutCubic(remap(localT, 0, 0.2));
    drawDirectionalWhipBlur(ctx, introWhip, 'x', 'rgba(255, 214, 102, 0.42)');
  } else {
    // BEAT B: Ergonomic pinch grip right over our bustling kahvehane table (okey, gazete amca, gazoz & oralet!)
    const gripSlide = easeOutBack(remap(subT, 0.12, 0.85), 1.2);
    const zoom = lerp(1.04, 1.0, easeOutCubic(remap(subT, 0, 1.6)));

    withCam(ctx, { zoom, t: localT, pivotY: 830 }, () => {
      drawKiraathaneInterior(ctx, localT, {
        tableY: 1175,
        showPatrons: true,
        showSideDrinks: true,
      });

      const gx = W * 0.46;
      const gy = 875;

      const hotGlow = ctx.createRadialGradient(gx, gy + 85, 25, gx, gy + 85, 165);
      hotGlow.addColorStop(0, 'rgba(239, 68, 68, 0.5)');
      hotGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = hotGlow;
      ctx.beginPath();
      ctx.arc(gx, gy + 85, 165, 0, Math.PI * 2);
      ctx.fill();

      drawInceBelliGlass(ctx, gx, gy, 1.9, {
        fill: 0.86,
        t: localT,
        saucer: true,
        steam: 0.82,
        backlitGlow: 0.9,
      });

      const handX = lerp(gx + 340, gx + 122, clamp01(gripSlide));
      const handY = gy - 140;
      ctx.save();
      ctx.translate(handX, handY);
      ctx.strokeStyle = K.ink;
      ctx.lineWidth = 7;
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(140, -56, 260, 118, 28);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F6DAC0';
      ctx.beginPath();
      ctx.roundRect(30, -52, 130, 114, 42);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-55, -52, 108, 38, 18);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-42, 18, 96, 40, 20);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (subT >= 0.72) {
        ctx.save();
        ctx.strokeStyle = K.emerald;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(gx + 108, gy - 122, 58, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawComicTag(ctx, 'PARMAK KİLİDİ · ELİN YANMAZ! ✓', W * 0.48, 290, subT - 0.75, {
          bg: K.emerald,
          color: K.ink,
          size: 38,
          angle: 0.015,
        });
      }
    });

    const whip = 1 - easeOutCubic(remap(subT, 0, 0.18));
    drawDirectionalWhipBlur(ctx, whip, 'y', 'rgba(52, 211, 153, 0.35)');
  }

  drawTeaSubtitle(ctx, localT, [
    {
      start: 0.14,
      end: 2.4,
      words: [
        { text: 'ŞEFFAF', accent: K.gold },
        { text: 'CAMI' },
        { text: 'SAYESİNDE' },
        { text: 'DEMİN' },
      ],
    },
    {
      start: 2.4,
      end: 4.82,
      words: [
        { text: 'TAVŞAN', accent: K.teaBright },
        { text: 'KANI', accent: K.teaBright },
        { text: 'RENGİNİ' },
        { text: 'GÖZÜNLE' },
        { text: 'GÖRÜRSÜN.' },
      ],
    },
    {
      start: 5.05,
      end: 7.1,
      words: [
        { text: 'İNCE' },
        { text: 'BELİ' },
        { text: 'PARMAKLARINA', accent: K.emerald },
        { text: 'TAM' },
        { text: 'OTURUR,' },
      ],
    },
    {
      start: 7.1,
      end: dur - 0.12,
      words: [
        { text: 'ELİN' },
        { text: 'HİÇ' },
        { text: 'YANMAZ!', accent: K.emerald },
      ],
    },
  ]);

  drawVignette(ctx, 0.3);
}

// ===========================================================================
// SHOT 5 (30.48s – 39.90s): Orhan (İnce Belli) & Mert (Büyük Kupa) at Kahve Table -> Pull-Out to Umbrella Street!
// ===========================================================================
function renderTeaShot5FinaleCta(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const ctaT = 4.72;
  const pullOutP = easeInOutCubic(remap(localT, ctaT + 1.85, dur - 0.35));

  if (pullOutP < 0.5) {
    // BEAT A (0.00 - 6.57s): Full living kahvehane table — Orhan with his İnce Belli vs Mert with his Büyük Kupa!
    // Gazoz, orange Oralet, Okey table, Gazete Amca & boiling Çay Kazanı all alive together!
    const zoom = lerp(1.04, 0.96, easeOutCubic(remap(localT, 0, ctaT + 1.8)));

    withCam(ctx, { zoom, t: localT, pivotY: 960 }, () => {
      drawKiraathaneRoomBackdrop(ctx, localT, { showPatrons: true });

      // Real wooden kahve chair backrests behind Orhan & Mert
      drawKahveChair(ctx, 255, 1135, 1.08, { side: 'back', backrestOnly: true });
      drawKahveChair(ctx, 815, 1135, 1.08, { side: 'back', backrestOnly: true });

      // Orhan (oriwoodkid) sitting on left chair stirring his steaming İnce Belli!
      drawStudioChar(ctx, {
        role: 'narrator',
        x: 255,
        y: 1122,
        scale: 1.05,
        facing: 1,
        t: localT,
        emotion: localT >= ctaT ? 'wink' : 'calm',
        talking: localT < dur - 0.52,
        fireRim: 0.65,
        leftArmAngle: 1.85,
        rightArmAngle: localT >= ctaT ? -0.35 : 0.42 + Math.sin(localT * 5) * 0.1,
      });

      // Mert sitting on right chair playfully gesturing to his Big Ceramic Mug (Büyük Kupa)!
      drawStudioChar(ctx, {
        role: 'mert',
        x: 815,
        y: 1126,
        scale: 1.03,
        facing: -1,
        t: localT,
        emotion: localT >= ctaT ? 'wink' : 'calm',
        talking: false,
        fireRim: 0.52,
        leftArmAngle: localT >= ctaT ? 2.45 + Math.sin(localT * 4) * 0.08 : 2.75,
        rightArmAngle: 1.35,
      });

      // Foreground green-baize tabletop over their laps
      drawForegroundKahveTable(ctx, localT, { tableY: 1175 });

      // Left edge: Chilled green GAZOZ bottle + right edge: Glowing orange ORALET!
      drawGazozBottle(ctx, 116, 1168, 0.84, localT);
      drawInceBelliGlass(ctx, 945, 1142, 0.72, {
        t: localT,
        saucer: true,
        showSpoon: true,
        spoonAngle: -0.22,
        steam: 0.78,
        backlitGlow: 0.65,
        isOralet: true,
      });

      // Center-left: Orhan's steaming Tavşan Kanı İNCE BELLİ!
      const spoonWiggle =
        localT < 2.2 ? Math.sin(localT * 18) * 0.09 : Math.sin(localT * 2.4) * 0.02;
      drawInceBelliGlass(ctx, 435, 1088, 1.12, {
        fill: 0.85,
        t: localT,
        saucer: true,
        showSpoon: true,
        spoonAngle: 0.2 + spoonWiggle,
        steam: 0.94,
        backlitGlow: 0.95,
      });

      // Center-right: Mert's Big Ceramic Mug (BÜYÜK KUPA) right across on the same kahve table!
      drawCeramicMug(ctx, 680, 1130, 0.9, { t: localT, coldP: 0.2 });

      if (localT < ctaT + 0.15) {
        const topFade = 1 - easeOutCubic(remap(localT, ctaT - 0.15, ctaT + 0.15));
        ctx.save();
        ctx.globalAlpha = topFade;
        drawComicTag(ctx, 'CEP BOY FİZİK LABORATUVARI!', W * 0.48, 290, localT - 0.32, {
          bg: K.gold,
          color: K.ink,
          size: 40,
          angle: -0.015,
        });
        ctx.restore();
      }
    });
  } else {
    // BEAT B (Final 2.8s): Circular film bookend pulling softly back OUTSIDE past the glowing window
    // onto the evening kahvehane patio with striped umbrellas & seated neighborhood patrons!
    const outSub = remap(pullOutP, 0.5, 1.0);
    const zoom = lerp(1.55, 1.0, easeOutCubic(outSub));
    withCam(ctx, { zoom, t: localT, pivotY: 940 }, () => {
      drawStreetStorefront(ctx, localT, lerp(0.45, 0.0, outSub), { lookingInAtEnding: true });
    });
  }

  const crossAlpha =
    pullOutP > 0.35 && pullOutP < 0.65
      ? Math.sin(((pullOutP - 0.35) / 0.3) * Math.PI) * 0.55
      : 0;
  if (crossAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 224, 148, ${crossAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // Clean Comment-Hook Choice Card floating cleanly in upper-middle safe zone!
  if (localT >= ctaT - 0.05) {
    const pop = easeOutBack(remap(localT, ctaT, ctaT + 0.36), 1.35);
    ctx.save();
    ctx.translate(W * 0.48, 435);
    ctx.scale(pop, pop);

    ctx.fillStyle = 'rgba(20, 13, 14, 0.92)';
    ctx.strokeStyle = K.gold;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-360, -142, 720, 284, 28);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = K.gold;
    ctx.font = `900 32px ${FONT_DISPLAY}`;
    ctx.fillText('SENİN TERCİHİN HANGİSİ?', 0, -92);

    ctx.fillStyle = K.teaBright;
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-318, -38, 286, 82, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = K.white;
    ctx.font = `900 32px ${FONT_DISPLAY}`;
    ctx.fillText('İNCE BELLİ', -175, 4);

    ctx.fillStyle = K.gold;
    ctx.font = `900 italic 30px ${FONT_DISPLAY}`;
    ctx.fillText('VS', 0, 4);

    ctx.fillStyle = '#0E7490';
    ctx.beginPath();
    ctx.roundRect(32, -38, 286, 82, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = K.white;
    ctx.font = `900 32px ${FONT_DISPLAY}`;
    ctx.fillText('BÜYÜK KUPA', 175, 4);

    ctx.fillStyle = K.cyan;
    ctx.font = `900 30px ${FONT_DISPLAY}`;
    ctx.fillText(`${state.watermarkText || '@oriwoodkid'}  ·  YORUMLARA YAZ!`, 0, 94);
    ctx.restore();
  }

  const introWhip = 1 - easeOutCubic(remap(localT, 0, 0.2));
  drawDirectionalWhipBlur(ctx, introWhip, 'x', 'rgba(255, 214, 102, 0.42)');

  drawTeaSubtitle(ctx, localT, [
    {
      start: 0.12,
      end: 2.35,
      words: [
        { text: 'HER' },
        { text: 'GÜN' },
        { text: 'MASANDA' },
        { text: 'DURAN' },
        { text: 'O' },
        { text: 'BARDAK,' },
      ],
    },
    {
      start: 2.35,
      end: 4.6,
      words: [
        { text: 'CEP', accent: K.gold },
        { text: 'BOY' },
        { text: 'BİR' },
        { text: 'FİZİK' },
        { text: 'LABORATUVARI!', accent: K.cyan },
      ],
    },
    {
      start: 4.82,
      end: 7.95,
      words: [
        { text: 'İNCE', accent: K.teaBright },
        { text: 'BELLİDE', accent: K.teaBright },
        { text: 'Mİ,' },
        { text: 'BÜYÜK' },
        { text: 'KUPADA', accent: K.cyan },
        { text: 'MI?' },
      ],
    },
    {
      start: 8.02,
      end: dur - 0.45,
      words: [
        { text: 'YORUMLARA', accent: K.gold },
        { text: 'YAZ!' },
      ],
    },
  ]);

  const endRemain = Math.max(0, dur - localT);
  const settleDark = endRemain < 0.45 ? (1 - endRemain / 0.45) * 0.24 : 0;
  drawVignette(ctx, 0.28 + settleDark);
  if (settleDark > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(18, 12, 14, ${settleDark})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// ===========================================================================
// Episode 11 Dispatcher
// ===========================================================================
export function renderTeaShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  dur: number,
  state: RenderState
): boolean {
  if (!shot.kind.startsWith('tea_')) return false;
  switch (shot.kind) {
    case 'tea_pour_hook':
      renderTeaShot1PourHook(ctx, localT, dur);
      return true;
    case 'tea_myth_twist':
      renderTeaShot2MythTwist(ctx, localT, dur);
      return true;
    case 'tea_thermal_physics':
      renderTeaShot3ThermalPhysics(ctx, localT, dur);
      return true;
    case 'tea_ergo_clarity':
      renderTeaShot4ErgoClarity(ctx, localT, dur);
      return true;
    case 'tea_finale_cta':
      renderTeaShot5FinaleCta(ctx, localT, dur, state);
      return true;
    default:
      return false;
  }
}
