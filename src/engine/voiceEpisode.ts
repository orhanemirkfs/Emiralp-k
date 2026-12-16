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
 * BÖLÜM 9: KENDİ SES KAYDIMIZ NEDEN GARİP GELİYOR? (KEMİK İLETİMİ)
 * Samimi, organik günlük hayat kancası: Mert WhatsApp ses kaydını açıp yüzünü buruşturur ->
 * oriwoodkid yanına SPAWN olur -> X-Ray Hava vs. Kemik İletimi ("Bedava Bas!"),
 * Bölünmüş Ekran Telefon Mikrofonu Gerçeği, Beyin Arşivi "Bu Yabancı Kim?" şakası ve samimi kapanış!
 */

const W = VIDEO_WIDTH;
const H = VIDEO_HEIGHT;

const V = {
  ink: '#111420',
  white: '#FFFFFF',
  warmWallTop: '#242038',
  warmWallMid: '#342C4F',
  warmWallBot: '#1E1A30',
  couchTeal: '#1F7A8C',
  couchDark: '#134D59',
  waGreen: '#25D366',
  waBubble: '#DCF8C6',
  cyan: '#32E6FF',
  cyanSoft: '#96F4FF',
  gold: '#FFD84D',
  amber: '#FF9E2C',
  warnRed: '#FF3B4E',
  okGreen: '#36E28B',
  pinkBrain: '#FF7EB3',
  pinkBrainDark: '#C94A82',
} as const;

// ---------------------------------------------------------------------------
// Clean Non-Overlapping Safe-Zone Karaoke-Pop Subtitles (y = 1355)
// ---------------------------------------------------------------------------
interface VoiceCaptionChunk {
  start: number;
  end: number;
  speaker?: 'mert' | 'orhan';
  words: Array<{ text: string; accent?: string }>;
}

function drawVoiceKaraokeSubtitle(
  ctx: CanvasRenderingContext2D,
  localT: number,
  chunks: VoiceCaptionChunk[],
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

  const wordGap = 36;
  const maxLineW = 820;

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

  const lineH = 82;
  const lineWidths = lines.map(
    (ln) => ln.reduce((s, m) => s + m.w, 0) + wordGap * Math.max(0, ln.length - 1)
  );
  const widestLine = Math.max(...lineWidths);
  const fitScale = widestLine > 860 ? 860 / widestLine : 1;
  ctx.scale(fitScale, fitScale);

  const totalBlockH = lines.length * lineH;
  const startY = -totalBlockH / 2 + lineH / 2;

  if (active.speaker === 'mert') {
    ctx.save();
    ctx.translate(0, -totalBlockH / 2 - 44);
    ctx.fillStyle = V.warnRed;
    ctx.strokeStyle = V.ink;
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
    ctx.font = `900 66px ${FONT_DISPLAY}`;
  }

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

    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillText(w.text, 4, 6);

    ctx.strokeStyle = V.ink;
    ctx.lineWidth = 14;
    ctx.strokeText(w.text, 0, 0);

    ctx.fillStyle = w.isCurrent ? (w.accent ?? V.gold) : '#FFFFFF';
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
  const sx = shake > 0.1 ? Math.sin(t * 76) * shake : 0;
  const sy = shake > 0.1 ? Math.cos(t * 62) * shake * 0.72 : 0;

  ctx.save();
  ctx.translate(W * 0.5 + panX + sx, pivotY + panY + sy);
  if (tilt !== 0) ctx.rotate(tilt);
  ctx.scale(zoom, zoom);
  ctx.translate(-W * 0.5, -pivotY);
  drawFn();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Magical oriwoodkid SPAWN Teleport Burst VFX
// ---------------------------------------------------------------------------
function drawVoiceSpawnPortal(ctx: CanvasRenderingContext2D, x: number, y: number, age: number) {
  if (age < 0 || age > 1.05) return;
  const p = clamp01(age / 0.82);
  const fade = 1 - easeOutCubic(remap(age, 0.24, 0.92));

  ctx.save();
  ctx.translate(x, y);

  ctx.strokeStyle = `rgba(50, 230, 255, ${(fade * 0.95).toFixed(3)})`;
  ctx.lineWidth = lerp(22, 3, p);
  ctx.beginPath();
  ctx.ellipse(0, 24, lerp(30, 235, easeOutCubic(p)), lerp(14, 92, easeOutCubic(p)), 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(255, 216, 77, ${(fade * 0.88).toFixed(3)})`;
  ctx.lineWidth = lerp(14, 2, p);
  ctx.beginPath();
  ctx.arc(0, -10, lerp(22, 205, easeOutCubic(p)), 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.25;
    const dist = lerp(24, 185, easeOutCubic(p));
    const r = lerp(40, 8, p);
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(215, 252, 255, ${(fade * 0.88).toFixed(3)})`
        : `rgba(255, 240, 175, ${(fade * 0.82).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.82 - 18, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Warm Cozy Modern Living Room Backdrop (Sofa, Sunlit Window, Vinyl/Wave Art!)
// ---------------------------------------------------------------------------
function drawCozyRoomBg(ctx: CanvasRenderingContext2D, t: number) {
  const wg = ctx.createLinearGradient(0, 0, 0, H);
  wg.addColorStop(0, V.warmWallTop);
  wg.addColorStop(0.55, V.warmWallMid);
  wg.addColorStop(1, V.warmWallBot);
  ctx.fillStyle = wg;
  ctx.fillRect(-200, -200, W + 400, H + 400);

  // Warm ambient sunset glow from upper-left window
  const sunG = ctx.createRadialGradient(220, 420, 40, 220, 420, 620);
  sunG.addColorStop(0, 'rgba(255, 198, 110, 0.28)');
  sunG.addColorStop(0.6, 'rgba(255, 150, 95, 0.08)');
  sunG.addColorStop(1, 'rgba(255, 150, 95, 0)');
  ctx.fillStyle = sunG;
  ctx.beginPath();
  ctx.arc(220, 420, 620, 0, Math.PI * 2);
  ctx.fill();

  // Warm afternoon window
  ctx.save();
  const skyG = ctx.createLinearGradient(90, 240, 90, 620);
  skyG.addColorStop(0, '#4E79B8');
  skyG.addColorStop(0.55, '#E89B6C');
  skyG.addColorStop(1, '#FFD58C');
  ctx.fillStyle = skyG;
  ctx.strokeStyle = '#4B3E66';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(90, 240, 320, 380, 18);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(250, 240);
  ctx.lineTo(250, 620);
  ctx.moveTo(90, 430);
  ctx.lineTo(410, 430);
  ctx.stroke();
  ctx.restore();

  // Framed Soundwave Poster on right wall
  ctx.save();
  ctx.fillStyle = '#191D32';
  ctx.strokeStyle = V.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(695, 290, 275, 245, 14);
  ctx.fill();
  ctx.stroke();
  const posterBars = [24, 52, 82, 42, 95, 62, 78, 36, 56, 28];
  posterBars.forEach((bh, i) => {
    const pulse = bh * (0.85 + 0.15 * Math.sin(t * 2.5 + i));
    ctx.fillStyle = i % 2 === 0 ? V.gold : V.cyan;
    ctx.beginPath();
    ctx.roundRect(722 + i * 23, 412 - pulse / 2, 13, pulse, 6);
    ctx.fill();
  });
  ctx.restore();

  // Cozy floor
  ctx.fillStyle = '#251D34';
  ctx.fillRect(-200, 1365, W + 400, 650);
  ctx.strokeStyle = V.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-200, 1365);
  ctx.lineTo(W + 200, 1365);
  ctx.stroke();

  // Plush Teal Sofa behind characters
  ctx.save();
  ctx.fillStyle = V.couchTeal;
  ctx.strokeStyle = V.ink;
  ctx.lineWidth = 8;
  // Back cushions
  ctx.beginPath();
  ctx.roundRect(75, 955, 930, 310, 44);
  ctx.fill();
  ctx.stroke();
  // Cushion seam
  ctx.strokeStyle = V.couchDark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(540, 968);
  ctx.lineTo(540, 1255);
  ctx.stroke();
  // Seat & armrests
  ctx.fillStyle = '#186473';
  ctx.strokeStyle = V.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(45, 1140, 115, 265, 32);
  ctx.roundRect(920, 1140, 115, 265, 32);
  ctx.roundRect(120, 1215, 840, 195, 28);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Detailed Smartphone + Animated Voice Note Bubble!
// ---------------------------------------------------------------------------
function drawVoiceNotePhone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle: number,
  t: number,
  playing: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Outer dark phone chassis
  ctx.fillStyle = '#151926';
  ctx.strokeStyle = V.ink;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.roundRect(-165, -285, 330, 570, 44);
  ctx.fill();
  ctx.stroke();

  // Chat screen background
  ctx.fillStyle = '#ECE5DD';
  ctx.beginPath();
  ctx.roundRect(-146, -242, 292, 488, 22);
  ctx.fill();

  // Top green chat header
  ctx.fillStyle = '#075E54';
  ctx.beginPath();
  ctx.roundRect(-146, -242, 292, 68, [22, 22, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 26px ${FONT_DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Arkadaş Grubu 💬', -118, -206);

  // Previous tiny grey chat bubble
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-126, -148, 196, 56, 16);
  ctx.fill();
  ctx.fillStyle = '#333C4D';
  ctx.font = `700 22px ${FONT_DISPLAY}`;
  ctx.fillText('Akşam geliyor musun?', -110, -119);

  // HERO SENT VOICE NOTE BUBBLE (Green WhatsApp style!)
  ctx.fillStyle = V.waBubble;
  ctx.strokeStyle = '#9EDB8C';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-92, -55, 220, 108, 20);
  ctx.fill();
  ctx.stroke();

  // Play/Pause Circle Button
  ctx.fillStyle = V.waGreen;
  ctx.beginPath();
  ctx.arc(-54, -2, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  if (playing) {
    ctx.fillRect(-62, -12, 6, 20);
    ctx.fillRect(-50, -12, 6, 20);
  } else {
    ctx.beginPath();
    ctx.moveTo(-60, -12);
    ctx.lineTo(-42, -2);
    ctx.lineTo(-60, 8);
    ctx.closePath();
    ctx.fill();
  }

  // Animated Voice Waveform Bars
  const prog = playing ? clamp01((t * 0.55) % 1) : 0.15;
  const barH = [12, 28, 42, 18, 36, 46, 24, 34, 20, 38, 16, 26];
  barH.forEach((h, idx) => {
    const frac = idx / barH.length;
    const liveH = playing ? h * (0.72 + 0.35 * Math.sin(t * 18 + idx * 1.1)) : h * 0.7;
    ctx.fillStyle = frac <= prog ? '#0F8C58' : '#9EB89B';
    ctx.beginPath();
    ctx.roundRect(-18 + idx * 11, -2 - liveH / 2, 6, liveH, 3);
    ctx.fill();
  });

  // Scrubber blue dot
  ctx.fillStyle = '#2596FF';
  ctx.beginPath();
  ctx.arc(-18 + prog * 124, -2, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Timestamp + double blue ticks
  ctx.fillStyle = '#536A5A';
  ctx.font = `700 18px ${FONT_MONO}`;
  ctx.fillText(playing ? '0:04' : '0:08', -18, 36);
  ctx.fillStyle = '#2596FF';
  ctx.fillText('✓✓', 86, 36);

  // Radiating crisp sound waves when playing!
  if (playing) {
    for (let w = 0; w < 3; w++) {
      const wp = (t * 2.2 + w / 3) % 1;
      const rad = lerp(65, 225, wp);
      ctx.strokeStyle = `rgba(50, 230, 255, ${(0.85 * (1 - wp)).toFixed(2)})`;
      ctx.lineWidth = lerp(10, 3, wp);
      ctx.beginPath();
      ctx.arc(0, -180, rad, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
    }
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Cute Stylized Brain Character (for Shot 5 "Bu Yabancı Kim?!" Cassette Gag!)
// ---------------------------------------------------------------------------
function drawArchiveBrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number,
  mood: 'vibing' | 'shock'
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bob = mood === 'shock' ? Math.abs(Math.sin(t * 22)) * -16 : Math.sin(t * 5) * 8;
  ctx.translate(0, bob);

  const bg = ctx.createRadialGradient(-20, -30, 14, 0, 0, 96);
  bg.addColorStop(0, '#FFA3CB');
  bg.addColorStop(0.65, V.pinkBrain);
  bg.addColorStop(1, V.pinkBrainDark);
  ctx.fillStyle = bg;
  ctx.strokeStyle = V.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, -24, 88, 70, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Brain fold squiggles
  ctx.strokeStyle = '#B53870';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-48, -56);
  ctx.quadraticCurveTo(-24, -74, -8, -52);
  ctx.moveTo(12, -56);
  ctx.quadraticCurveTo(36, -74, 52, -50);
  ctx.stroke();

  // Over-ear Studio Headphones!
  ctx.strokeStyle = '#242B3D';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(0, -24, 96, -Math.PI * 0.92, -Math.PI * 0.08);
  ctx.stroke();
  ctx.fillStyle = V.gold;
  ctx.strokeStyle = V.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-106, -46, 26, 54, 12);
  ctx.roundRect(80, -46, 26, 54, 12);
  ctx.fill();
  ctx.stroke();

  // Eyes & Mouth
  if (mood === 'shock') {
    [-26, 26].forEach((ex) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = V.ink;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(ex, -20, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = V.ink;
      ctx.beginPath();
      ctx.arc(ex, -20, 6.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#731426';
    ctx.strokeStyle = V.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(0, 14, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Happy eyes closed vibing to bass!
    ctx.strokeStyle = V.ink;
    ctx.lineWidth = 6;
    [-26, 26].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(ex, -16, 14, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(0, 4, 18, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// SHOT 1 (0.00 -> 7.45s): 0.0s Fast Voice Note Cringe Hook -> 2.60s oriwoodkid SPAWN!
// ---------------------------------------------------------------------------
function renderShot1VoiceCringeHook(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const cutToCouch = 0.9; // 0.00-0.90s ("Iyy...") Phone Close-Up -> 0.90-7.45s Couch Cringe + SPAWN!
  const spawnT = 2.6; // Right as Mert finishes "...benim sesim olamaz!" (2.53s) -> POOF!

  if (localT < cutToCouch) {
    // ANGLE 1 (0.00 -> 0.90s): TIGHT DUTCH-ANGLE PHONE VOICE NOTE PLAYING!
    const p = easeOutCubic(remap(localT, 0, cutToCouch));
    withCam(
      ctx,
      {
        zoom: lerp(1.06, 1.24, p),
        tilt: lerp(-0.07, 0.03, p),
        shake: localT > 0.1 && localT < 0.45 ? 10 : 0,
        t: localT,
      },
      () => {
        drawCozyRoomBg(ctx, localT);
        ctx.fillStyle = 'rgba(12, 14, 28, 0.32)';
        ctx.fillRect(-200, -200, W + 400, H + 400);

        drawVoiceNotePhone(ctx, W * 0.5, 760, 1.52, -0.04 + Math.sin(localT * 5) * 0.02, localT, true);

        drawComicTag(ctx, 'SES KAYDI AÇILDI 🔊', W * 0.5, 315, localT + 0.06, {
          size: 54,
          color: V.ink,
          bg: V.waGreen,
          angle: -0.05,
        });
      }
    );
  } else {
    // ANGLE 2 (0.90 -> 7.45s): COUCH CRINGE -> oriwoodkid MAGIC SPAWN BESIDE MERT!
    const bT = localT - cutToCouch;
    const whipIn = 1 - easeOutCubic(remap(bT, 0, 0.12));
    const spawnAge = localT - spawnT;
    const spawnPop = spawnAge >= 0 ? easeOutBack(remap(spawnAge, 0, 0.3), 1.8) : 0;
    const panShift = easeInOutCubic(remap(localT, spawnT - 0.12, spawnT + 0.4));

    withCam(
      ctx,
      {
        zoom: lerp(1.16, 1.03, panShift),
        tilt: lerp(-0.04, 0.02, panShift),
        panX: lerp(95, -15, panShift) + whipIn * 360,
        shake: spawnAge >= 0 && spawnAge < 0.24 ? (1 - spawnAge / 0.24) * 12 : 0,
        t: localT,
      },
      () => {
        drawCozyRoomBg(ctx, localT);

        // Mert cringing hard on left side of couch holding phone away!
        const mertTalk = localT >= 0.96 && localT <= 2.55;
        drawStudioChar(ctx, {
          role: 'mert',
          x: 345,
          y: 1125,
          scale: 1.12,
          facing: 1,
          t: localT * 1.3,
          emotion: localT < spawnT + 0.25 ? 'shock' : 'worried',
          talking: mertTalk,
          leftArmAngle: 1.85,
          rightArmAngle: -0.55 + Math.sin(localT * 14) * 0.12,
        });

        // Smartphone held out in disgust in Mert's right hand!
        drawVoiceNotePhone(ctx, 515, 985 + Math.sin(localT * 12) * 6, 0.42, 0.22, localT, localT < spawnT);

        // oriwoodkid SPAWNS right onto the right side of the couch at 2.60s!!
        if (spawnAge >= 0) {
          const oriX = 795;
          const oriY = lerp(960, 1135, easeOutCubic(remap(spawnAge, 0, 0.3))) + Math.sin(spawnAge * 4.5) * 6;

          const glowFade = Math.max(0.2, 1 - spawnAge * 0.35);
          const sg = ctx.createRadialGradient(oriX, oriY - 110, 20, oriX, oriY - 110, 230);
          sg.addColorStop(0, `rgba(50, 230, 255, ${(glowFade * 0.55).toFixed(2)})`);
          sg.addColorStop(1, 'rgba(50, 230, 255, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(oriX, oriY - 110, 230, 0, Math.PI * 2);
          ctx.fill();

          const orhanTalk =
            (localT >= 2.75 && localT <= 4.64) || (localT >= 4.88 && localT <= 7.36);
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
            emotion: spawnAge < 2.1 ? 'wink' : 'determined',
            talking: orhanTalk,
            leftArmAngle: 1.9 + Math.sin(localT * 8) * 0.14,
            rightArmAngle: -0.95 + Math.sin(localT * 9) * 0.16,
          });
          ctx.restore();

          drawVoiceSpawnPortal(ctx, oriX, oriY - 95, spawnAge);

          if (spawnAge < 1.2) {
            drawComicTag(ctx, 'POOF!! ⚡', Math.min(735, oriX - 15), 620, spawnAge, {
              size: 52,
              color: V.ink,
              bg: V.cyan,
              angle: 0.08,
              maxW: 320,
            });
          }
        }
      }
    );

    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(37, 211, 102, 0.45)');
    }
  }

  drawVoiceKaraokeSubtitle(ctx, localT, [
    { start: 0.0, end: 0.9, speaker: 'mert', words: [{ text: 'Iyy...', accent: V.warnRed }] },
    { start: 0.95, end: 2.58, speaker: 'mert', words: [{ text: 'Ya bu' }, { text: 'BENİM SESİM', accent: V.warnRed }, { text: 'olamaz!' }] },
    { start: 2.75, end: 4.72, words: [{ text: 'Sana kötü bir' }, { text: 'HABERİM VAR', accent: V.gold }, { text: 'Mert...' }] },
    { start: 4.86, end: dur + 0.05, words: [{ text: 'Herkes seni' }, { text: 'GERÇEKTEN ÖYLE', accent: V.warnRed }, { text: 'duyuyor!' }] },
  ]);
  drawVignette(ctx, 0.22);
}

// ---------------------------------------------------------------------------
// SHOT 2 (7.45 -> 13.45s): Snappy 0.8s Silence-Drop "YOK ARTIK!" -> Skull Trick!
// ---------------------------------------------------------------------------
function renderShot2MertDenial(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const switchT = 0.9; // 0.00-0.90s Mert punchy "Yok artık!" -> 0.90-6.00s Orhan chuckle + Skull trick!

  if (localT < switchT) {
    // ANGLE 3: SNAPPY SILENCE DROP + EXTREME DUTCH-TILT FOREGROUND MERT!
    const punch = easeOutBack(remap(localT, 0, 0.18), 1.45);
    const mertTalk = localT >= 0.08 && localT <= 0.82;

    withCam(
      ctx,
      {
        zoom: lerp(1.14, 1.24, easeOutCubic(remap(localT, 0, switchT))) * lerp(0.92, 1.0, punch),
        tilt: -0.075,
        shake: localT < 0.26 ? (1 - localT / 0.26) * 14 : 0,
        t: localT,
      },
      () => {
        drawCozyRoomBg(ctx, localT + 7.45);
        ctx.fillStyle = 'rgba(10, 12, 26, 0.45)';
        ctx.fillRect(-200, -200, W + 400, H + 400);

        ctx.save();
        ctx.translate(W * 0.5, 860);
        ctx.strokeStyle = 'rgba(255, 70, 95, 0.36)';
        ctx.lineWidth = 7;
        for (let i = 0; i < 20; i++) {
          const ang = (i / 20) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 260, Math.sin(ang) * 260);
          ctx.lineTo(Math.cos(ang) * 900, Math.sin(ang) * 900);
          ctx.stroke();
        }
        ctx.restore();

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

        drawComicTag(ctx, 'YOK ARTIK?! 😱', W * 0.5, 480, localT + 0.04, {
          size: 62,
          color: '#FFFFFF',
          bg: V.warnRed,
          angle: -0.05,
        });
      }
    );
  } else {
    // ANGLE 4: WHIP-PAN HERO SHOT ON ORIWOODKID + HOLOGRAPHIC ACOUSTIC BADGE!
    const oT = localT - switchT;
    const whipIn = 1 - easeOutCubic(remap(oT, 0, 0.14));
    const hudPop = easeOutBack(remap(oT, 2.55, 3.0), 1.5);
    const orhanTalk =
      (localT >= 0.96 && localT <= 3.38) || (localT >= 3.6 && localT <= 5.9);

    withCam(
      ctx,
      {
        zoom: lerp(1.04, 1.14, easeOutCubic(remap(oT, 0, dur - switchT))),
        tilt: 0.03,
        panX: whipIn * -420,
        t: localT,
      },
      () => {
        drawCozyRoomBg(ctx, localT + 7.45);

        if (hudPop > 0.01) {
          ctx.save();
          ctx.translate(W * 0.5, 575);
          ctx.scale(hudPop, hudPop);
          ctx.fillStyle = 'rgba(14, 24, 48, 0.9)';
          ctx.strokeStyle = V.gold;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.roundRect(-375, -155, 750, 310, 28);
          ctx.fill();
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `900 28px ${FONT_MONO}`;
          ctx.fillStyle = V.cyan;
          ctx.fillText('SESİN ÇİRKİN DEĞİL · AKUSTİK SIR', 0, -90);
          ctx.font = `900 60px ${FONT_DISPLAY}`;
          ctx.fillStyle = V.gold;
          ctx.fillText('KEMİK İLETİMİ', 0, -14);
          ctx.font = `800 32px ${FONT_DISPLAY}`;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText('KAFATASIN SANA OYUN OYNUYOR!', 0, 56);

          for (let i = 0; i < 15; i++) {
            const bh = 14 + Math.abs(Math.sin(localT * 10 + i * 0.65)) * 34;
            ctx.fillStyle = i % 2 === 0 ? V.gold : V.cyan;
            ctx.beginPath();
            ctx.roundRect(-210 + i * 28, 114 - bh / 2, 16, bh, 6);
            ctx.fill();
          }
          ctx.restore();
        } else {
          drawComicTag(ctx, 'DUR ABARTMA 😂', W * 0.5, 535, oT + 0.06, {
            size: 56,
            color: V.ink,
            bg: V.okGreen,
            angle: -0.04,
          });
        }

        drawStudioChar(ctx, {
          role: 'narrator',
          x: 560,
          y: 1210,
          scale: 1.38,
          facing: -1,
          t: localT,
          emotion: oT < 2.4 ? 'wink' : 'determined',
          talking: orhanTalk,
          leftArmAngle: 1.9,
          rightArmAngle: -1.1 + Math.sin(localT * 10) * 0.15,
        });
      }
    );

    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(255, 216, 77, 0.5)');
    }
  }

  drawVoiceKaraokeSubtitle(ctx, localT, [
    { start: 0.06, end: 0.88, speaker: 'mert', words: [{ text: 'YOK ARTIK!', accent: V.warnRed }] },
    { start: 0.96, end: 3.42, words: [{ text: 'Dur abartma,' }, { text: 'SESİN ÇİRKİN DEĞİL!', accent: V.okGreen }] },
    { start: 3.58, end: dur + 0.05, words: [{ text: 'Kafatasın sana' }, { text: 'KÜÇÜK BİR OYUN', accent: V.cyan }, { text: 'oynuyor!' }] },
  ]);
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 3 (13.45 -> 26.32s): X-Ray Cutaway — Air Path (Cyan) vs. Skull Bone Bass (Gold!)
// ---------------------------------------------------------------------------
function renderShot3TwoPathsXray(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const bonePhaseT = 4.05; // 0.00-4.05s: Air Path -> 4.05-12.87s: Skull Bone Conduction + FREE BASS BOOST!
  const boneActive = localT >= bonePhaseT;
  const boneAge = Math.max(0, localT - bonePhaseT);
  const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.14));

  withCam(
    ctx,
    {
      zoom: boneActive
        ? lerp(1.06, 1.2, easeOutCubic(remap(boneAge, 0, 3.8)))
        : lerp(1.0, 1.08, easeOutCubic(remap(localT, 0, bonePhaseT))),
      tilt: boneActive ? 0.035 : -0.025,
      panX: whipIn * 380,
      t: localT,
    },
    () => {
      // Dark High-Contrast X-Ray Acoustic Backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#071326');
      bg.addColorStop(0.55, '#0F2442');
      bg.addColorStop(1, '#060D1C');
      ctx.fillStyle = bg;
      ctx.fillRect(-200, -200, W + 400, H + 400);

      // Subtle Blueprint Grid
      ctx.strokeStyle = 'rgba(50, 230, 255, 0.08)';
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

      // Stylized Side-Profile X-Ray Head Centerpiece
      ctx.save();
      ctx.translate(W * 0.52, 795);

      // Outer Head Silhouette (facing LEFT so mouth is on left, ear on center-right!)
      ctx.fillStyle = 'rgba(50, 230, 255, 0.12)';
      ctx.strokeStyle = 'rgba(130, 240, 255, 0.72)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(20, -40, 245, -Math.PI * 0.88, Math.PI * 0.65);
      // Nose & Mouth profile bump on left
      ctx.lineTo(-225, 115);
      ctx.quadraticCurveTo(-265, 62, -238, 12);
      ctx.lineTo(-278, -28);
      ctx.quadraticCurveTo(-242, -92, -212, -135);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner Cranium / Skull Bone Contour (glows vivid GOLD when Bone Conduction activates!)
      ctx.fillStyle = boneActive
        ? `rgba(255, 216, 77, ${(0.18 + 0.1 * Math.sin(localT * 14)).toFixed(2)})`
        : 'rgba(255, 255, 255, 0.08)';
      ctx.strokeStyle = boneActive ? V.gold : 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = boneActive ? 10 : 5;
      ctx.beginPath();
      ctx.ellipse(24, -65, 190, 165, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing Inner Ear (Cochlea Target!) on center-right of skull
      const earX = 95;
      const earY = 18;
      ctx.fillStyle = boneActive ? V.gold : V.cyan;
      ctx.strokeStyle = V.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(earX, earY, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = V.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(earX, earY, 16, 0, Math.PI * 1.6);
      ctx.stroke();

      // PATH 1: CYAN AIR CONDUCTION WAVES (Out from mouth -> curving outside to outer ear!)
      for (let i = 0; i < 4; i++) {
        const wp = (localT * 1.15 + i / 4) % 1;
        const wx = lerp(-245, earX + 35, wp);
        const wy = lerp(65, earY, wp) + Math.sin(wp * Math.PI) * 230;
        ctx.strokeStyle = `rgba(50, 230, 255, ${(0.9 * (1 - Math.abs(wp - 0.5) * 1.4)).toFixed(2)})`;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(wx, wy, 22 + wp * 18, -0.9, 0.9);
        ctx.stroke();
      }
      // Dashed air path guide curve
      ctx.setLineDash([14, 12]);
      ctx.strokeStyle = 'rgba(50, 230, 255, 0.52)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-245, 65);
      ctx.quadraticCurveTo(-80, 320, earX + 20, earY + 28);
      ctx.stroke();
      ctx.setLineDash([]);

      // PATH 2: GOLD SKULL BONE CONDUCTION BASS WAVES (Straight through jaw & skull!)
      if (boneActive) {
        for (let b = 0; b < 5; b++) {
          const bp = (boneAge * 1.6 + b / 5) % 1;
          const bx = lerp(-155, earX, bp);
          const by = lerp(70, earY, bp);
          const rad = lerp(24, 62, bp);
          ctx.strokeStyle = `rgba(255, 216, 77, ${(0.95 * (1 - bp * 0.7)).toFixed(2)})`;
          ctx.lineWidth = lerp(14, 5, bp);
          ctx.beginPath();
          ctx.arc(bx, by, rad, -1.1, 1.1);
          ctx.stroke();
        }
      }

      ctx.restore();

      // Top Path Badges — centered cleanly inside safe zone so zoom NEVER clips edges!
      drawComicTag(ctx, '1 · HAVA YOLU (İNCE)', W * 0.5, 315, localT + 0.05, {
        size: 38,
        color: V.ink,
        bg: V.cyan,
        angle: -0.02,
        maxW: 760,
      });

      if (boneActive) {
        drawComicTag(ctx, '2 · KEMİK İLETİMİ (BAS! 🔊)', W * 0.5, 412, boneAge, {
          size: 40,
          color: V.ink,
          bg: V.gold,
          angle: 0.02,
          maxW: 780,
        });

        // Radio Studio Bass Boost Meter pops right on Orhan's deep bass radio voice ("Kemikler sesi çok daha tok ve baslı..." at localT = 7.15)!
        if (localT >= 7.1) {
          const eqPop = easeOutBack(remap(localT, 7.1, 7.6), 1.4);
          ctx.save();
          ctx.translate(W * 0.5, 1140);
          ctx.scale(eqPop, eqPop);
          ctx.fillStyle = 'rgba(18, 22, 40, 0.92)';
          ctx.strokeStyle = V.gold;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.roundRect(-330, -68, 660, 136, 24);
          ctx.fill();
          ctx.stroke();

          ctx.font = `900 32px ${FONT_DISPLAY}`;
          ctx.fillStyle = V.gold;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('🎙️ RADYO SPİKERİ BAS BOOST!', -295, -22);

          for (let k = 0; k < 14; k++) {
            const h = 14 + Math.abs(Math.sin(localT * 14 + k * 0.7)) * 42;
            ctx.fillStyle = k < 5 ? V.gold : k < 10 ? V.amber : V.warnRed;
            ctx.beginPath();
            ctx.roundRect(-295 + k * 42, 34 - h / 2, 26, h, 6);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }
  );

  if (whipIn > 0.02) {
    drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(50, 230, 255, 0.45)');
  }

  drawVoiceKaraokeSubtitle(ctx, localT, [
    { start: 0.1, end: 2.66, words: [{ text: 'Sesin kulaklarına' }, { text: 'İKİ YOLDAN', accent: V.cyan }, { text: 'gidiyor.' }] },
    { start: 2.8, end: 3.9, words: [{ text: 'Biri normal' }, { text: 'HAVADAN,', accent: V.cyan }] },
    { start: 4.1, end: 7.02, words: [{ text: 'diğeri' }, { text: 'KAFATASI KEMİKLERİNDEN!', accent: V.gold }] },
    { start: 7.18, end: 10.14, words: [{ text: 'Kemikler sesi' }, { text: 'TOK VE BASLI', accent: V.gold }, { text: 'ilettiği için...' }] },
    { start: 10.38, end: dur + 0.05, words: [{ text: 'Kendini hep' }, { text: 'RADYO SPİKERİ', accent: V.gold }, { text: 'gibi duyuyorsun!' }] },
  ]);
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 4 (20.60 -> 27.60s): Split-Screen Reality Check (Inside Head vs. Phone Mic!)
// ---------------------------------------------------------------------------
function renderShot4PhoneMicTruth(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.14));

  withCam(
    ctx,
    {
      zoom: lerp(1.01, 1.07, easeOutCubic(remap(localT, 0, dur))),
      panX: whipIn * -380,
      t: localT,
    },
    () => {
      // TOP HALF: INSIDE YOUR HEAD (Warm Golden Studio Bass!)
      const topG = ctx.createLinearGradient(0, 0, 0, H * 0.48);
      topG.addColorStop(0, '#2A1D0D');
      topG.addColorStop(1, '#4F3412');
      ctx.fillStyle = topG;
      ctx.fillRect(-100, -100, W + 200, H * 0.5 + 100);

      // BOTTOM HALF: PHONE MICROPHONE (Cool Crisp Cyan — Air Only!)
      const botG = ctx.createLinearGradient(0, H * 0.48, 0, H);
      botG.addColorStop(0, '#0E243B');
      botG.addColorStop(1, '#081322');
      ctx.fillStyle = botG;
      ctx.fillRect(-100, H * 0.48, W + 200, H * 0.56 + 100);

      // Crisp Glowing Split Divider Bar
      ctx.fillStyle = V.ink;
      ctx.fillRect(-100, H * 0.472, W + 200, 18);

      // --- TOP PANEL CONTENT: KAFANIN İÇİ (HAVA + KEMİK = TOK & BASLI) ---
      drawComicTag(ctx, '🎧 KAFANIN İÇİ · TOK & BASLI', W * 0.5, 320, localT + 0.08, {
        size: 42,
        color: V.ink,
        bg: V.gold,
        angle: -0.02,
        maxW: 780,
      });

      // Massive rich gold bass waveform bars
      for (let i = 0; i < 18; i++) {
        const amp = 45 + Math.abs(Math.sin(localT * 9 + i * 0.55)) * 165;
        ctx.fillStyle = i % 2 === 0 ? V.gold : V.amber;
        ctx.strokeStyle = V.ink;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(110 + i * 48, 595 - amp / 2, 32, amp, 12);
        ctx.fill();
        ctx.stroke();
      }
      ctx.font = `900 32px ${FONT_MONO}`;
      ctx.fillStyle = '#FFEAA7';
      ctx.textAlign = 'center';
      ctx.fillText('HAVA + KEMİK İLETİMİ = BEDAVA BAS ✅', W * 0.5, 760);

      // --- BOTTOM PANEL CONTENT: TELEFON MİKROFONU (SADECE HAVA) ---
      drawComicTag(ctx, '📱 TELEFON MİKROFONU · SADECE HAVA', W * 0.5, 985, localT + 0.02, {
        size: 38,
        color: V.ink,
        bg: V.cyan,
        angle: 0.015,
        maxW: 780,
      });

      // Thin nimble high-frequency cyan sine wave (NO bass!)
      ctx.strokeStyle = V.cyan;
      ctx.lineWidth = 8;
      ctx.beginPath();
      for (let x = 110; x <= W - 110; x += 8) {
        const y = 1118 + Math.sin(x * 0.065 - localT * 18) * 32 * Math.sin((x - 110) / (W - 220) * Math.PI);
        if (x === 110) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Bouncing "KEMİK YOK!" red badge right on "bedava bası kaydedemiyor" (clear of subtitle!)
      if (localT > 2.05) {
        drawComicTag(ctx, 'KEMİK BASI YOK! ❌', 365, 1200, localT - 2.05, {
          size: 36,
          color: '#FFFFFF',
          bg: V.warnRed,
          angle: -0.03,
          maxW: 440,
        });
      }
    }
  );

  // Screen-space oriwoodkid portrait badge right on "sadece havadaki çıplak sesi alıyor" (localT = 3.95)
  if (localT > 3.95) {
    const pipP = easeOutBack(remap(localT, 3.95, 4.38), 1.4);
    const orhanTalk = localT >= 4.02 && localT <= 5.88;
    ctx.save();
    ctx.translate(825, 1135);
    ctx.scale(pipP, pipP);
    ctx.fillStyle = '#142038';
    ctx.strokeStyle = V.gold;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, 0, 138, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 132, 0, Math.PI * 2);
    ctx.clip();
    drawStudioChar(ctx, {
      role: 'narrator',
      x: 4,
      y: 112,
      scale: 0.82,
      facing: -1,
      t: localT,
      emotion: 'determined',
      talking: orhanTalk,
    });
    ctx.restore();
    ctx.restore();
  }

  if (whipIn > 0.02) {
    drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(255, 216, 77, 0.45)');
  }

  drawVoiceKaraokeSubtitle(ctx, localT, [
    { start: 0.12, end: 3.74, words: [{ text: 'Telefon mikrofonu' }, { text: 'BEDAVA BASI', accent: V.gold }, { text: 'kaydedemiyor!' }] },
    { start: 4.02, end: dur + 0.05, words: [{ text: 'Sadece havadaki' }, { text: 'ÇIPLAK SESİ', accent: V.cyan }, { text: 'alıyor.' }] },
  ]);
  drawVignette(ctx, 0.22);
}

// ---------------------------------------------------------------------------
// SHOT 5 (45.60 -> 53.40s): Brain Archive Gag — "BU YABANCI KİM?!" Confusion!
// ---------------------------------------------------------------------------
function renderShot5BrainStrangerShock(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const shockT = 5.65; // Brain vibes 0.0-5.65s -> hears phone -> "BU YABANCI KİM?!" at 5.65s!
  const isShock = localT >= shockT;
  const sAge = Math.max(0, localT - shockT);
  const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.14));

  withCam(
    ctx,
    {
      zoom: isShock
        ? lerp(1.06, 1.18, easeOutCubic(remap(sAge, 0, dur - shockT)))
        : lerp(1.0, 1.06, easeOutCubic(remap(localT, 0, shockT))),
      tilt: isShock ? -0.045 : 0.02,
      panX: whipIn * 360,
      shake: isShock && sAge < 0.32 ? (1 - sAge / 0.32) * 16 : 0,
      t: localT,
    },
    () => {
      // Stylized Brain Memory Archive Backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, isShock ? '#2E1025' : '#181A38');
      bg.addColorStop(0.55, isShock ? '#4A1838' : '#262957');
      bg.addColorStop(1, '#0F1124');
      ctx.fillStyle = bg;
      ctx.fillRect(-200, -200, W + 400, H + 400);

      // Cute Brain Character listening with studio headphones!
      drawArchiveBrain(ctx, W * 0.5, 790, 1.85, localT, isShock ? 'shock' : 'vibing');

      // Golden "BİZİM SES" Retro Cassette Tape (drops & tilts when shocked!)
      const dropY = isShock ? easeOutCubic(remap(sAge, 0, 0.45)) * 115 : Math.sin(localT * 4) * 10;
      const dropRot = isShock ? easeOutCubic(remap(sAge, 0, 0.45)) * 0.38 : -0.04;
      ctx.save();
      ctx.translate(300, 1020 + dropY);
      ctx.rotate(dropRot);
      ctx.fillStyle = V.gold;
      ctx.strokeStyle = V.ink;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(-135, -75, 270, 150, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF7D6';
      ctx.fillRect(-115, -56, 230, 56);
      ctx.font = `900 28px ${FONT_DISPLAY}`;
      ctx.fillStyle = V.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BİZİM SES (BASLI)', 0, -28);
      // Cassette reels
      ctx.fillStyle = '#2A2F42';
      ctx.beginPath();
      ctx.arc(-55, 34, 22, 0, Math.PI * 2);
      ctx.arc(55, 34, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Incoming Phone Speaker Wave on right when shocked!
      if (isShock) {
        const spkPop = easeOutBack(remap(sAge, 0, 0.25), 1.6);
        ctx.save();
        ctx.translate(820, 960);
        ctx.scale(spkPop, spkPop);
        ctx.fillStyle = V.cyan;
        ctx.strokeStyle = V.ink;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.roundRect(-125, -62, 250, 124, 22);
        ctx.fill();
        ctx.stroke();
        ctx.font = `900 32px ${FONT_DISPLAY}`;
        ctx.fillStyle = V.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('📱 KAYITTAKİ', 0, -16);
        ctx.fillText('SES (İNCE)', 0, 24);
        ctx.restore();

        // Floating comic question marks!
        ctx.font = `900 84px ${FONT_DISPLAY}`;
        ctx.fillStyle = V.gold;
        ctx.strokeStyle = V.ink;
        ctx.lineWidth = 10;
        [
          [265, 530, -0.18],
          [820, 520, 0.16],
        ].forEach(([qx, qy, qr]) => {
          ctx.save();
          ctx.translate(qx, qy + Math.sin(localT * 10) * 10);
          ctx.rotate(qr);
          ctx.strokeText('?', 0, 0);
          ctx.fillText('?', 0, 0);
          ctx.restore();
        });

        drawComicTag(ctx, 'BU YABANCI KİM?! 😳', W * 0.5, 365, sAge, {
          size: 60,
          color: '#FFFFFF',
          bg: V.warnRed,
          angle: -0.04,
        });
      } else {
        drawComicTag(ctx, 'BEYNİN SES ARŞİVİ 🎵', W * 0.5, 365, localT + 0.05, {
          size: 52,
          color: V.ink,
          bg: V.gold,
          angle: 0.03,
        });
      }
    }
  );

  if (whipIn > 0.02) {
    drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(255, 126, 179, 0.45)');
  }

  drawVoiceKaraokeSubtitle(ctx, localT, [
    { start: 0.22, end: 2.9, words: [{ text: 'İrkilmenin sebebi' }, { text: 'KÖTÜ OLMASI DEĞİL,', accent: V.okGreen }] },
    { start: 3.18, end: 5.72, words: [{ text: 'beynin o tona' }, { text: 'ALIŞKIN OLMADIĞI', accent: V.cyan }, { text: 'için...' }] },
    { start: 5.95, end: dur + 0.05, words: [{ text: '"BU YABANCI KİM?"', accent: V.warnRed }, { text: 'diye şaşırıyor!' }] },
  ]);
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 5 (32.32 -> 42.15s): Warm Cozy Couch Relief + Relatable Comment Trigger!
// ---------------------------------------------------------------------------
function renderShot6FinaleCta(ctx: CanvasRenderingContext2D, localT: number, dur: number) {
  const ctaBeat = 4.0; // 0.00-4.00s Relieved Mert + friendly Orhan -> 4.00-9.83s Direct-to-camera CTA!
  const whipIn = 1 - easeOutCubic(remap(localT, 0, 0.14));

  if (localT < ctaBeat) {
    const orhanTalk =
      (localT >= 0.12 && localT <= 1.84) || (localT >= 2.08 && localT <= 3.8);
    withCam(
      ctx,
      {
        zoom: lerp(1.02, 1.09, easeOutCubic(remap(localT, 0, ctaBeat))),
        panX: whipIn * -360,
        t: localT,
      },
      () => {
        drawCozyRoomBg(ctx, localT + 32.32);

        // Mert cautiously tapping play again, then smiling relieved!
        drawStudioChar(ctx, {
          role: 'mert',
          x: 345,
          y: 1130,
          scale: 1.12,
          facing: 1,
          t: localT,
          emotion: localT < 1.9 ? 'sheepish' : 'calm',
          talking: false,
          leftArmAngle: 1.9,
          rightArmAngle: 0.65,
        });
        drawVoiceNotePhone(ctx, 495, 1020, 0.38, -0.14, localT, true);

        drawStudioChar(ctx, {
          role: 'narrator',
          x: 785,
          y: 1135,
          scale: 1.14,
          facing: -1,
          t: localT,
          emotion: 'wink',
          talking: orhanTalk,
          leftArmAngle: 1.9,
          rightArmAngle: -0.95 + Math.sin(localT * 8) * 0.15,
        });

        drawComicTag(ctx, 'RAHAT OL, SESİN GAYET İYİ! 👍', W * 0.5, 530, localT + 0.05, {
          size: 42,
          color: V.ink,
          bg: V.okGreen,
          angle: -0.02,
          maxW: 780,
        });
      }
    );
    if (whipIn > 0.02) {
      drawDirectionalWhipBlur(ctx, whipIn, 'x', 'rgba(54, 226, 139, 0.45)');
    }
  } else {
    // DIRECT-TO-CAMERA WARM COMMENT TRIGGER!
    const cT = localT - ctaBeat;
    const badgePop = easeOutBack(remap(cT, 0.25, 0.68), 1.55);
    const orhanTalk =
      (localT >= 4.22 && localT <= 8.16) || (localT >= 8.45 && localT <= 9.2);

    withCam(
      ctx,
      {
        zoom: lerp(1.05, 1.14, easeOutCubic(remap(cT, 0, dur - ctaBeat))),
        tilt: 0.02,
        t: localT,
      },
      () => {
        drawCozyRoomBg(ctx, localT + 53.4);

        // Background Mert cheerfully sending another voice note!
        ctx.save();
        ctx.globalAlpha = 0.72;
        drawStudioChar(ctx, {
          role: 'mert',
          x: 260,
          y: 1135,
          scale: 0.88,
          facing: 1,
          t: localT,
          emotion: 'calm',
          talking: false,
        });
        ctx.restore();

        // Foreground oriwoodkid leaning in warmly asking viewers!
        drawStudioChar(ctx, {
          role: 'narrator',
          x: 645,
          y: 1210,
          scale: 1.44,
          facing: -1,
          t: localT,
          emotion: 'wink',
          talking: orhanTalk,
          leftArmAngle: 1.85,
          rightArmAngle: -1.1 + Math.sin(localT * 10) * 0.16,
        });

        // Floating Relatable Comment Trigger Card
        ctx.save();
        ctx.translate(W * 0.5, 495 + Math.sin(cT * 5.5) * 7);
        ctx.scale(badgePop, badgePop);
        ctx.fillStyle = '#131930';
        ctx.strokeStyle = V.gold;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.roundRect(-395, -112, 790, 224, 32);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `900 42px ${FONT_DISPLAY}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('KENDİ SES KAYDINI', 0, -44);
        ctx.fillStyle = V.gold;
        ctx.fillText('DİNLEYEBİLİYOR MUSUN? 👇', 0, 18);
        ctx.font = `800 28px ${FONT_MONO}`;
        ctx.fillStyle = V.cyan;
        ctx.fillText('YORUMLARA YAZ · @oriwoodkid', 0, 76);
        ctx.restore();
      }
    );
  }

  drawVoiceKaraokeSubtitle(ctx, localT, [
    { start: 0.15, end: 1.92, words: [{ text: 'Kimse sesine' }, { text: 'GARİP BAKMIYOR!', accent: V.okGreen }] },
    { start: 2.1, end: 3.9, words: [{ text: 'Rahat rahat' }, { text: 'SESLİ MESAJ', accent: V.okGreen }, { text: 'atabilirsin!' }] },
    { start: 4.22, end: 8.2, words: [{ text: 'Kendi ses kaydını' }, { text: 'BAŞTAN SONA', accent: V.gold }, { text: 'dinleyebiliyor musun?' }] },
    { start: 8.45, end: dur + 0.05, words: [{ text: 'YORUMLARA YAZ!', accent: V.cyan }] },
  ]);
  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// Master Dispatcher for Episode 9 (`voice_*` shots)
// ---------------------------------------------------------------------------
export function renderVoiceShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  dur: number,
  _state: RenderState
): boolean {
  if (!shot.kind.startsWith('voice_')) return false;
  switch (shot.kind) {
    case 'voice_whatsapp_cringe_hook':
      renderShot1VoiceCringeHook(ctx, localT, dur);
      return true;
    case 'voice_mert_denial':
      renderShot2MertDenial(ctx, localT, dur);
      return true;
    case 'voice_two_paths_xray':
      renderShot3TwoPathsXray(ctx, localT, dur);
      return true;
    case 'voice_phone_mic_truth':
      renderShot4PhoneMicTruth(ctx, localT, dur);
      return true;
    case 'voice_brain_stranger_shock':
      renderShot5BrainStrangerShock(ctx, localT, dur);
      return true;
    case 'voice_finale_cta':
      renderShot6FinaleCta(ctx, localT, dur);
      return true;
    default:
      return false;
  }
}
