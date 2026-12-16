import { PALETTE, ShotSpec, WIDE_VIDEO_HEIGHT, WIDE_VIDEO_WIDTH } from './timeline';
import {
  clamp01,
  drawChar,
  drawFittedText,
  drawPopLabel,
  drawVignette,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  FONT_DISPLAY,
  FONT_HAND,
  FONT_MONO,
  lerp,
  remap,
  trUpper,
} from './drawingHelpers';
import { drawBrainIcon } from './woodpeckerArt';
import type { RenderState } from './animationEngine';

const W = WIDE_VIDEO_WIDTH; // 1920
const H = WIDE_VIDEO_HEIGHT; // 1080

// ---------------------------------------------------------------------------
// Clean Widescreen Chapter Header Ribbon (editorial, non-cluttered)
// ---------------------------------------------------------------------------
function drawChapterRibbon(
  ctx: CanvasRenderingContext2D,
  chapterNum: string,
  title: string,
  age: number,
  darkBackdrop = true
) {
  const p = easeOutCubic(remap(age, 0, 0.35));
  ctx.save();
  ctx.globalAlpha = p;
  ctx.translate(W - 56, 48 + (1 - p) * -14);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  const label = `${chapterNum}  ·  ${trUpper(title)}`;
  ctx.font = `800 22px ${FONT_MONO}`;
  const tw = ctx.measureText(label).width;
  const padX = 24;
  const boxW = tw + padX * 2;

  ctx.fillStyle = darkBackdrop ? 'rgba(13, 20, 31, 0.72)' : 'rgba(20, 25, 31, 0.88)';
  ctx.strokeStyle = darkBackdrop ? 'rgba(244, 184, 58, 0.55)' : PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-boxW, -22, boxW, 44, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(chapterNum, -boxW + padX + ctx.measureText(chapterNum).width, 1);

  ctx.fillStyle = PALETTE.white;
  ctx.fillText(`  ·  ${trUpper(title)}`, -padX, 1);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Subtle Atmospheric Grid Backdrop for Dark Cinematic Science Scenes
// ---------------------------------------------------------------------------
function drawCinematicSlateBg(
  ctx: CanvasRenderingContext2D,
  topCol: string,
  botCol: string,
  gridAlpha = 0.06
) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, topCol);
  g.addColorStop(1, botCol);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (gridAlpha > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(247, 248, 250, ${gridAlpha})`;
    ctx.lineWidth = 1.5;
    for (let x = 80; x < W; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 80; y < H; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Expressive 100% Vector Stick Figures (strictly separate from oriwood!)
// ---------------------------------------------------------------------------
function drawStickPerson(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    scale?: number;
    variant: 'male' | 'female';
    shirtColor: string;
    mood?: 'hot' | 'cold' | 'calm' | 'talk' | 'run' | 'think';
    t: number;
    facing?: 1 | -1;
    blanket?: boolean;
  }
) {
  const s = opts.scale ?? 1;
  const f = opts.facing ?? 1;
  const t = opts.t;
  const mood = opts.mood ?? 'calm';

  ctx.save();
  ctx.translate(opts.x, opts.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 8 * s, 56 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const shiverX = mood === 'cold' ? Math.sin(t * 36) * 2.8 : 0;
  const runBounce = mood === 'run' ? Math.abs(Math.sin(t * 11)) * 12 : Math.sin(t * 2.6) * 2.5;
  ctx.translate(shiverX, -runBounce);
  ctx.scale(f * s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Legs
  const stride = mood === 'run' ? Math.sin(t * 11) * 44 : 0;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-18, -110);
  ctx.lineTo(-20 + stride, 0);
  ctx.moveTo(18, -110);
  ctx.lineTo(20 - stride, 0);
  ctx.stroke();

  // Torso (or cozy blanket wrap!)
  if (opts.blanket) {
    ctx.fillStyle = '#F5E7CE';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-66, -245);
    ctx.quadraticCurveTo(0, -270, 66, -245);
    ctx.lineTo(78, -62);
    ctx.quadraticCurveTo(0, -44, -78, -62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Knitted blanket stripes
    ctx.strokeStyle = 'rgba(20, 184, 196, 0.45)';
    ctx.lineWidth = 5;
    for (let by = -205; by <= -95; by += 36) {
      ctx.beginPath();
      ctx.moveTo(-62, by);
      ctx.quadraticCurveTo(0, by + 10, 62, by);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = opts.shirtColor;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    if (opts.variant === 'female') {
      ctx.moveTo(-38, -255);
      ctx.lineTo(38, -255);
      ctx.lineTo(52, -104);
      ctx.lineTo(-52, -104);
      ctx.closePath();
    } else {
      ctx.roundRect(-48, -258, 96, 152, 34);
    }
    ctx.fill();
    ctx.stroke();

    // Arms
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 9;
    ctx.beginPath();
    if (mood === 'hot') {
      // Fanning hand near face!
      const fanWig = Math.sin(t * 14) * 18;
      ctx.moveTo(-44, -225);
      ctx.quadraticCurveTo(-76, -172, -52, -125);
      ctx.moveTo(44, -225);
      ctx.quadraticCurveTo(96, -250, 74 + fanWig, -310);
    } else if (mood === 'talk') {
      const gWave = Math.sin(t * 7) * 12;
      ctx.moveTo(-40, -225);
      ctx.quadraticCurveTo(-84, -180, -64, -142);
      ctx.moveTo(40, -225);
      ctx.quadraticCurveTo(95, -238 + gWave, 118, -264 + gWave);
    } else if (mood === 'run') {
      ctx.moveTo(-36, -225);
      ctx.lineTo(-36 - stride * 0.9, -152);
      ctx.moveTo(36, -225);
      ctx.lineTo(36 + stride * 0.9, -162);
    } else if (mood === 'think') {
      ctx.moveTo(-44, -225);
      ctx.quadraticCurveTo(-70, -176, -34, -142);
      ctx.moveTo(44, -225);
      ctx.quadraticCurveTo(72, -210, 26, -274);
    } else {
      ctx.moveTo(-44, -225);
      ctx.quadraticCurveTo(-70, -175, -52, -128);
      ctx.moveTo(44, -225);
      ctx.quadraticCurveTo(70, -175, 52, -128);
    }
    ctx.stroke();
  }

  // Head (pure hand-inked circle — never photo head!)
  ctx.save();
  ctx.translate(0, -312);

  // Ponytail / hair accent for female silhouette (clean minimalist ink)
  if (opts.variant === 'female') {
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.ellipse(-44, -6, 20, 32, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (opts.variant === 'female') {
    // Simple curved hair fringe
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(0, -8, 48, Math.PI * 1.05, Math.PI * 1.92);
    ctx.quadraticCurveTo(10, -24, -44, -14);
    ctx.closePath();
    ctx.fill();
  } else {
    // Simple short hair tuft
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-14, -47);
    ctx.quadraticCurveTo(0, -64, 16, -48);
    ctx.stroke();
  }

  // Eyes
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(10, -6, 5, 0, Math.PI * 2);
  ctx.arc(28, -6, 5, 0, Math.PI * 2);
  ctx.fill();

  // Mouth
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  if (mood === 'hot') {
    ctx.arc(19, 16, 8, Math.PI, Math.PI * 2);
  } else if (mood === 'cold') {
    ctx.moveTo(8, 16);
    ctx.lineTo(14, 12);
    ctx.lineTo(20, 16);
    ctx.lineTo(26, 12);
    ctx.lineTo(32, 16);
  } else if (mood === 'talk') {
    const open = 4 + Math.abs(Math.sin(t * 10)) * 5;
    ctx.ellipse(19, 14, 9, open, 0, 0, Math.PI * 2);
  } else if (mood === 'think') {
    ctx.moveTo(10, 15);
    ctx.lineTo(28, 15);
  } else {
    ctx.arc(19, 10, 10, 0.15, Math.PI - 0.15);
  }
  ctx.stroke();

  // Animated sweat drop if hot!
  if (mood === 'hot') {
    const dropY = ((t * 48) % 34) - 24;
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.beginPath();
    ctx.arc(-22, dropY, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// SHOT 1 (0.00–14.59): Giriş — Aynı Oda, İki Farklı Biyoloji
// ---------------------------------------------------------------------------
function renderBioIntroHook(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  // Beat 1 (0.0–5.2s): Same room 22°C — hot t-shirt vs shivering blanket
  // Beat 2 (5.2–10.1s): Same crisis — silent withdrawal vs talking & sharing
  // Beat 3 (10.1–14.59s): DNA Helix + Hormones reveal + oriwood intro!
  const beat2P = easeInOutCubic(remap(localT, 4.95, 5.55));
  const beat3P = easeInOutCubic(remap(localT, 9.95, 10.65));

  // --- BEAT 1: Same Room 22°C ---
  if (beat2P < 0.99) {
    ctx.save();
    ctx.globalAlpha = 1 - beat2P;

    // Warm left half vs Cool right half of the exact same room
    const gL = ctx.createLinearGradient(0, 0, W / 2, H);
    gL.addColorStop(0, '#3D2118');
    gL.addColorStop(1, '#261510');
    ctx.fillStyle = gL;
    ctx.fillRect(0, 0, W / 2, H);

    const gR = ctx.createLinearGradient(W / 2, 0, W, H);
    gR.addColorStop(0, '#13293D');
    gR.addColorStop(1, '#0C1A29');
    ctx.fillStyle = gR;
    ctx.fillRect(W / 2, 0, W / 2, H);

    // Floor horizon
    ctx.fillStyle = 'rgba(246, 236, 216, 0.08)';
    ctx.fillRect(0, 820, W, 260);
    ctx.strokeStyle = 'rgba(247, 248, 250, 0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 820);
    ctx.lineTo(W, 820);
    ctx.stroke();

    // Vertical divider
    ctx.strokeStyle = 'rgba(247, 248, 250, 0.35)';
    ctx.setLineDash([12, 12]);
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rising heat waves on left
    ctx.strokeStyle = 'rgba(244, 118, 105, 0.35)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const hx = 220 + i * 165;
      ctx.beginPath();
      for (let y = 760; y >= 320; y -= 24) {
        const dx = Math.sin(y * 0.035 - localT * 5 + i) * 14;
        if (y === 760) ctx.moveTo(hx + dx, y);
        else ctx.lineTo(hx + dx, y);
      }
      ctx.stroke();
    }

    // Gentle frost snowflakes on right
    ctx.fillStyle = 'rgba(93, 224, 232, 0.55)';
    for (let i = 0; i < 12; i++) {
      const fx = W / 2 + 120 + ((i * 137) % 740);
      const fy = 180 + ((i * 93 + localT * 42) % 580);
      ctx.beginPath();
      ctx.arc(fx, fy, 4 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Left hot person & Right cold blanketed person
    drawStickPerson(ctx, {
      x: 480,
      y: 820,
      scale: 1.38,
      variant: 'male',
      shirtColor: PALETTE.coral,
      mood: 'hot',
      t: localT,
      facing: 1,
    });
    drawStickPerson(ctx, {
      x: 1440,
      y: 820,
      scale: 1.38,
      variant: 'female',
      shirtColor: PALETTE.turquoise,
      mood: 'cold',
      t: localT,
      facing: -1,
      blanket: true,
    });

    // Central shared 22°C Wall Thermostat!
    const thermPop = easeOutBack(remap(localT, 0.12, 0.55), 1.4);
    ctx.save();
    ctx.translate(W / 2, 235);
    ctx.scale(thermPop, thermPop);
    ctx.fillStyle = PALETTE.ink;
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-175, -76, 350, 152, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(247, 248, 250, 0.72)';
    ctx.font = `800 22px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('AYNI ODA · ODA SICAKLIĞI', 0, -34);

    ctx.fillStyle = PALETTE.amber;
    ctx.font = `900 72px ${FONT_MONO}`;
    ctx.fillText('22°C', 0, 32);
    ctx.restore();

    // Subtle labels
    drawPopLabel(ctx, 'TİŞÖRTLE TERLİYOR 🔥', 480, 932, localT - 0.8, {
      fill: PALETTE.coralLight,
      size: 40,
      maxW: 620,
    });
    drawPopLabel(ctx, 'BATTANİYEYE SARILIYOR ❄️', 1440, 932, localT - 2.1, {
      fill: PALETTE.turquoiseLight,
      size: 40,
      maxW: 680,
    });

    ctx.restore();
  }

  // --- BEAT 2: Same Crisis — Silent vs Talk & Share ---
  if (beat2P > 0.01 && beat3P < 0.99) {
    ctx.save();
    ctx.globalAlpha = beat2P * (1 - beat3P);
    drawCinematicSlateBg(ctx, '#121926', '#1B2538', 0.05);

    // Storm cloud overhead center
    const pulse = 0.65 + Math.sin(localT * 6) * 0.35;
    ctx.save();
    ctx.translate(W / 2, 200);
    ctx.fillStyle = '#2B364B';
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-78, 12, 54, 0, Math.PI * 2);
    ctx.arc(0, -14, 72, 0, Math.PI * 2);
    ctx.arc(82, 10, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lightning bolt
    ctx.fillStyle = PALETTE.amber;
    ctx.globalAlpha = beat2P * (1 - beat3P) * pulse;
    ctx.beginPath();
    ctx.moveTo(10, 42);
    ctx.lineTo(-22, 98);
    ctx.lineTo(6, 98);
    ctx.lineTo(-14, 152);
    ctx.lineTo(36, 82);
    ctx.lineTo(8, 82);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Left: Solitary quiet glass wall
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 118, 105, 0.55)';
    ctx.fillStyle = 'rgba(244, 118, 105, 0.08)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(210, 360, 540, 480, 28);
    ctx.fill();
    ctx.stroke();
    drawStickPerson(ctx, {
      x: 480,
      y: 800,
      scale: 1.24,
      variant: 'male',
      shirtColor: PALETTE.cobalt,
      mood: 'think',
      t: localT,
      facing: 1,
    });
    ctx.restore();

    drawPopLabel(ctx, 'SUSUP KAPANMA', 480, 920, localT - 5.9, {
      fill: PALETTE.coralLight,
      size: 42,
      maxW: 540,
    });

    // Right: Two figures sharing with warm concentric ripples!
    ctx.save();
    for (let r = 0; r < 3; r++) {
      const rp = ((localT * 0.9 + r * 0.33) % 1);
      ctx.strokeStyle = `rgba(93, 224, 232, ${(1 - rp) * 0.6})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(1440, 540, 50 + rp * 210, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawStickPerson(ctx, {
      x: 1320,
      y: 800,
      scale: 1.22,
      variant: 'female',
      shirtColor: PALETTE.turquoise,
      mood: 'talk',
      t: localT,
      facing: 1,
    });
    drawStickPerson(ctx, {
      x: 1565,
      y: 800,
      scale: 1.22,
      variant: 'female',
      shirtColor: PALETTE.amber,
      mood: 'calm',
      t: localT,
      facing: -1,
    });
    ctx.restore();

    drawPopLabel(ctx, 'KONUŞUP DERTLEŞME', 1440, 920, localT - 7.4, {
      fill: PALETTE.turquoiseLight,
      size: 42,
      maxW: 620,
    });

    ctx.restore();
  }

  // --- BEAT 3: DNA Helix + Hormones Reveal + oriwood! ---
  if (beat3P > 0.01) {
    ctx.save();
    ctx.globalAlpha = beat3P;
    drawCinematicSlateBg(ctx, '#0E1A26', '#162C3D', 0.06);

    // Animated Luminous DNA Double Helix sweeping across right-center!
    const helixCx = 1190;
    const helixCy = 570;
    const helixW = 860;
    ctx.save();
    for (let i = 0; i <= 26; i++) {
      const u = i / 26;
      const x = helixCx - helixW / 2 + u * helixW;
      const ph = u * Math.PI * 3.4 - localT * 2.6;
      const y1 = helixCy + Math.sin(ph) * 145;
      const y2 = helixCy - Math.sin(ph) * 145;

      // Base-pair rung
      ctx.strokeStyle = 'rgba(247, 248, 250, 0.28)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
      ctx.stroke();

      // Glowing strand beads
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(x, y1, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.turquoiseLight;
      ctx.beginPath();
      ctx.arc(x, y2, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Hormone labels floating crisply around the helix
    const hormones = [
      { label: 'TESTOSTERON', x: 860, y: 365, col: PALETTE.amber },
      { label: 'ÖSTROJEN', x: 1490, y: 365, col: PALETTE.turquoiseLight },
      { label: 'OKSİTOSİN', x: 900, y: 785, col: '#8CE99A' },
      { label: 'PROLAKTİN', x: 1470, y: 785, col: PALETTE.coralLight },
    ];
    hormones.forEach((h, idx) => {
      const hp = easeOutBack(remap(localT, 11.4 + idx * 0.25, 11.9 + idx * 0.25), 1.3);
      if (hp <= 0.01) return;
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.scale(hp, hp);
      ctx.fillStyle = 'rgba(13, 20, 31, 0.86)';
      ctx.strokeStyle = h.col;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-130, -28, 260, 56, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = h.col;
      ctx.font = `900 24px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(h.label, 0, 1);
      ctx.restore();
    });

    // oriwood slides into left third pointing proudly at the DNA!
    const charSlide = easeOutCubic(remap(localT, 10.35, 11.1));
    drawChar(ctx, {
      x: lerp(-120, 330, charSlide),
      y: 965,
      scale: 1.08,
      t: localT,
      face: 0.45,
      pose: 'point',
      emotion: 'confident',
      imageHead: true,
      headCanvas: state.headCanvas,
      showMissingPlaceholder: !state.isExporting,
    });

    drawPopLabel(ctx, 'KARAKTER DEĞİL, BİYOLOJİ!', 1140, 195, localT - 10.45, {
      fill: PALETTE.amber,
      size: 62,
      maxW: 1120,
    });

    ctx.restore();
  }

  void dur;
  drawVignette(ctx, 0.34);
}

// ---------------------------------------------------------------------------
// SHOT 2 (14.59–34.27): 01 · İç Motor — Testosteron vs Östrojen Isı Dengesi
// ---------------------------------------------------------------------------
function renderBioThermalEngine(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  drawCinematicSlateBg(ctx, '#111A26', '#192433', 0.05);
  drawChapterRibbon(ctx, '01 / 05', 'İç Motor ve Isı Dengesi', localT, true);

  // Beat timings relative to shot start (14.59s):
  // 0.0 - 2.6s: "İlk fark içerideki motordan geliyor."
  // 2.6 - 8.5s: "Erkeklerde testosteron, kas kütlesini artırdığı için vücut dinlenirken bile daha fazla ısı üretir."
  // 8.5 - 14.3s: "Kadınlarda ise östrojen, soğukta kan damarlarını daraltıp ısıyı hayati organlarda toplar."
  // 14.3 - 19.68s: "Bu yüzden bir kadının elleri ve ayakları buz gibiyken, iç sıcaklığı aslında daha stabildir."
  const maleActive = easeOutCubic(remap(localT, 2.5, 3.3));
  const femaleActive = easeOutCubic(remap(localT, 8.4, 9.2));
  const coreStableP = easeOutCubic(remap(localT, 14.2, 15.1));

  // Center subtle divider
  ctx.strokeStyle = 'rgba(247, 248, 250, 0.16)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(W / 2, 140);
  ctx.lineTo(W / 2, 960);
  ctx.stroke();
  ctx.setLineDash([]);

  // --- LEFT CARD: TESTOSTERON & MUSCLE ENGINE ---
  ctx.save();
  ctx.globalAlpha = lerp(0.32, 1, maleActive);
  ctx.fillStyle = 'rgba(244, 184, 58, 0.08)';
  ctx.strokeStyle = maleActive > 0.5 ? 'rgba(244, 184, 58, 0.65)' : 'rgba(247, 248, 250, 0.18)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(96, 150, 816, 780, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.amber;
  ctx.font = `900 32px ${FONT_DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.fillText('ERKEK · TESTOSTERON', 142, 212);

  // Rotating internal metabolism gear inside glowing torso outline
  ctx.save();
  ctx.translate(380, 535);
  const radGlow = ctx.createRadialGradient(0, 0, 20, 0, 0, 210);
  radGlow.addColorStop(0, 'rgba(244, 118, 105, 0.55)');
  radGlow.addColorStop(0.55, 'rgba(244, 184, 58, 0.25)');
  radGlow.addColorStop(1, 'rgba(244, 184, 58, 0)');
  ctx.fillStyle = radGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 210, 0, Math.PI * 2);
  ctx.fill();

  // Simplified athletic torso thermal silhouette
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, -172, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-84, -110, 168, 225, 48);
  ctx.stroke();

  // Spinning thermal engine gear inside chest
  ctx.save();
  ctx.rotate(localT * 1.9);
  ctx.strokeStyle = PALETTE.coralLight;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 44, Math.sin(a) * 44);
    ctx.lineTo(Math.cos(a) * 64, Math.sin(a) * 64);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // Animated Rising Thermometer + Muscle Mass Bars on right of left panel
  const thermFill = easeOutCubic(remap(localT, 3.0, 6.2));
  ctx.save();
  ctx.translate(710, 560);
  ctx.fillStyle = '#1E2A38';
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-24, -220, 48, 320, 24);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 118, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mercury rising
  const mercH = lerp(60, 270, thermFill);
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.roundRect(-14, 96 - mercH, 28, mercH + 22, 14);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 118, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Clear callout inside left panel
  ctx.fillStyle = PALETTE.white;
  ctx.font = `800 28px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText('Yüksek Kas Kütlesi = Sürekli Isı Üretimi', 504, 855);
  ctx.restore();

  // --- RIGHT CARD: ÖSTROJEN & CORE HEAT CONSERVATION ---
  ctx.save();
  ctx.globalAlpha = lerp(0.28, 1, femaleActive);
  ctx.fillStyle = 'rgba(20, 184, 196, 0.08)';
  ctx.strokeStyle =
    femaleActive > 0.5 ? 'rgba(93, 224, 232, 0.72)' : 'rgba(247, 248, 250, 0.18)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(1008, 150, 816, 780, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.turquoiseLight;
  ctx.font = `900 32px ${FONT_DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.fillText('KADIN · ÖSTROJEN', 1054, 212);

  // Infrared silhouette: cool cyan limbs + super warm stable golden core!
  ctx.save();
  ctx.translate(1310, 525);

  // Core golden thermal aura
  const coreGlow = ctx.createRadialGradient(0, -10, 12, 0, -10, 155);
  coreGlow.addColorStop(0, 'rgba(244, 184, 58, 0.85)');
  coreGlow.addColorStop(0.5, 'rgba(217, 72, 59, 0.35)');
  coreGlow.addColorStop(1, 'rgba(20, 184, 196, 0)');
  ctx.fillStyle = coreGlow;
  ctx.beginPath();
  ctx.arc(0, -10, 155, 0, Math.PI * 2);
  ctx.fill();

  // Cool cyan extremities (hands & feet)
  ctx.strokeStyle = PALETTE.turquoiseLight;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-64, -85);
  ctx.lineTo(-142, 42);
  ctx.moveTo(64, -85);
  ctx.lineTo(142, 42);
  ctx.moveTo(-34, 118);
  ctx.lineTo(-48, 255);
  ctx.moveTo(34, 118);
  ctx.lineTo(48, 255);
  ctx.stroke();

  // Frost glows on hands & feet when Beat 4 lands!
  if (coreStableP > 0.05) {
    ctx.fillStyle = `rgba(147, 236, 248, ${coreStableP * 0.75})`;
    [
      [-142, 42],
      [142, 42],
      [-48, 255],
      [48, 255],
    ].forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(fx, fy, 20 + Math.sin(localT * 6) * 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Head + Torso outline
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.arc(0, -172, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-58, -110);
  ctx.lineTo(58, -110);
  ctx.lineTo(74, 118);
  ctx.lineTo(-74, 118);
  ctx.closePath();
  ctx.stroke();

  // Animated inward heat arrows converging from limbs -> vital core!
  if (femaleActive > 0.2) {
    const arrowFlow = (localT * 1.4) % 1;
    ctx.fillStyle = PALETTE.amber;
    [
      [-125, 18, -32, -32],
      [125, 18, 32, -32],
      [-44, 210, -24, 50],
      [44, 210, 24, 50],
    ].forEach(([x0, y0, x1, y1]) => {
      const px = lerp(x0, x1, arrowFlow);
      const py = lerp(y0, y1, arrowFlow);
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Heart/Core icon glowing inside chest
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(0, -16, 26 + Math.sin(localT * 5.2) * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Right status readout box inside right panel
  ctx.save();
  ctx.translate(1640, 485);
  ctx.fillStyle = 'rgba(13, 20, 31, 0.85)';
  ctx.strokeStyle = coreStableP > 0.3 ? PALETTE.amber : PALETTE.turquoise;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-145, -135, 290, 270, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.turquoiseLight;
  ctx.font = `900 22px ${FONT_MONO}`;
  ctx.fillText('ELLER & AYAKLAR', 0, -82);
  ctx.fillStyle = PALETTE.white;
  ctx.font = `800 30px ${FONT_DISPLAY}`;
  ctx.fillText('SOĞUK ❄️', 0, -40);

  ctx.strokeStyle = 'rgba(247, 248, 250, 0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-100, 6);
  ctx.lineTo(100, 6);
  ctx.stroke();

  ctx.fillStyle = PALETTE.amber;
  ctx.font = `900 22px ${FONT_MONO}`;
  ctx.fillText('İÇ SICAKLIK', 0, 48);
  ctx.fillStyle = '#8CE99A';
  ctx.font = `900 32px ${FONT_DISPLAY}`;
  ctx.fillText('37°C STABİL ✓', 0, 92);
  ctx.restore();

  ctx.fillStyle = PALETTE.white;
  ctx.font = `800 28px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText('Damar Daralması → Isıyı Hayati Organlarda Tutar', 1416, 855);
  ctx.restore();

  // oriwood peeking cleanly at bottom-center left edge on final conclusion beat
  if (coreStableP > 0.05) {
    drawChar(ctx, {
      x: lerp(-80, 145, coreStableP),
      y: 1030,
      scale: 0.72,
      t: localT,
      face: 0.5,
      pose: 'explain',
      emotion: 'confident',
      imageHead: true,
      headCanvas: state.headCanvas,
      showMissingPlaceholder: !state.isExporting,
    });
  }

  void dur;
  drawVignette(ctx, 0.34);
}

// ---------------------------------------------------------------------------
// SHOT 3 (34.27–54.49): 02 · Stres & Beyin Komutu (Adrenalin vs Oksitosin)
// ---------------------------------------------------------------------------
function renderBioStressBrain(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  drawCinematicSlateBg(ctx, '#0E1424', '#1A1F36', 0.05);
  drawChapterRibbon(ctx, '02 / 05', 'Stres ve Beyin Komutu', localT, true);

  // Sub-beats relative to 34.27s:
  // 0.0 - 3.3s: "İkinci fark, stres anında beynin verdiği komut."
  // 3.3 - 12.8s: "Baskı altında erkek beyninde adrenalin öne çıkar... savaş ya da kaç... tek başına sessizce..."
  // 12.8 - 20.22s: "Kadınlarda ise kortizolün yanında oksitosin de salgılanır; bağ kur ve paylaş..."
  const maleWaveP = easeOutCubic(remap(localT, 3.2, 4.1));
  const femaleWaveP = easeOutCubic(remap(localT, 12.7, 13.6));

  // Central Glowing Brain Hub at top-center
  ctx.save();
  ctx.translate(W / 2, 265);
  const pulseR = 115 + Math.sin(localT * 6.5) * 10;
  const bGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, pulseR);
  bGlow.addColorStop(0, 'rgba(244, 118, 105, 0.45)');
  bGlow.addColorStop(1, 'rgba(244, 118, 105, 0)');
  ctx.fillStyle = bGlow;
  ctx.beginPath();
  ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
  ctx.fill();

  drawBrainIcon(ctx, 0, 0, 1.32, '#F7D08A');

  // Neural pathways shooting left (Adrenaline) and right (Oxytocin)!
  if (maleWaveP > 0.02) {
    ctx.strokeStyle = PALETTE.coralLight;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-105, 18);
    ctx.quadraticCurveTo(-290, 26, lerp(-105, -455, maleWaveP), lerp(18, 135, maleWaveP));
    ctx.stroke();
  }
  if (femaleWaveP > 0.02) {
    ctx.strokeStyle = PALETTE.turquoiseLight;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(105, 18);
    ctx.quadraticCurveTo(290, 26, lerp(105, 455, femaleWaveP), lerp(18, 135, femaleWaveP));
    ctx.stroke();
  }
  ctx.restore();

  // --- LEFT PANEL: ADRENALİN · SAVAŞ YA DA KAÇ ---
  ctx.save();
  ctx.globalAlpha = lerp(0.24, 1, maleWaveP);
  ctx.fillStyle = 'rgba(217, 72, 59, 0.09)';
  ctx.strokeStyle = maleWaveP > 0.5 ? PALETTE.coralLight : 'rgba(247, 248, 250, 0.16)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(96, 405, 816, 545, 26);
  ctx.fill();
  ctx.stroke();

  // Animated jagged Adrenaline spike waveform across top of left card
  ctx.strokeStyle = PALETTE.coralLight;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  for (let x = 140; x <= 865; x += 12) {
    const wave = Math.sin((x - localT * 260) * 0.045) * Math.cos((x + localT * 90) * 0.02) * 26;
    const y = 490 + wave;
    if (x === 140) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.fillStyle = PALETTE.coralLight;
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('ADRENALİN ⚡', 142, 452);

  // Quiet solitary problem-solving dome
  ctx.strokeStyle = 'rgba(244, 184, 58, 0.5)';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(345, 730, 145, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  drawStickPerson(ctx, {
    x: 345,
    y: 865,
    scale: 0.92,
    variant: 'male',
    shirtColor: PALETTE.cobalt,
    mood: 'think',
    t: localT,
    facing: 1,
  });

  drawFittedText(
    ctx,
    'SAVAŞ YA DA KAÇ',
    685,
    650,
    380,
    '900 italic',
    44,
    FONT_DISPLAY,
    PALETTE.amber,
    { color: PALETTE.ink, width: 10 },
    'center',
    2
  );
  drawFittedText(
    ctx,
    'Sorunları tek başına ve sessizce çözme eğilimi',
    685,
    760,
    380,
    '700',
    26,
    FONT_DISPLAY,
    PALETTE.white,
    undefined,
    'center',
    3
  );
  ctx.restore();

  // --- RIGHT PANEL: KORTİZOL + OKSİTOSİN · BAĞ KUR VE PAYLAŞ ---
  ctx.save();
  ctx.globalAlpha = lerp(0.24, 1, femaleWaveP);
  ctx.fillStyle = 'rgba(20, 184, 196, 0.09)';
  ctx.strokeStyle = femaleWaveP > 0.5 ? PALETTE.turquoiseLight : 'rgba(247, 248, 250, 0.16)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(1008, 405, 816, 545, 26);
  ctx.fill();
  ctx.stroke();

  // Smooth harmonic Oxytocin sine wave
  ctx.strokeStyle = PALETTE.turquoiseLight;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  for (let x = 1052; x <= 1780; x += 12) {
    const wave = Math.sin((x - localT * 160) * 0.024) * 22;
    const y = 490 + wave;
    if (x === 1052) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.fillStyle = PALETTE.turquoiseLight;
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('KORTİZOL + OKSİTOSİN', 1054, 452);

  // Two talking figures connected by warm golden resonance arcs
  for (let i = 0; i < 3; i++) {
    const rp = (localT * 0.8 + i * 0.33) % 1;
    ctx.strokeStyle = `rgba(244, 184, 58, ${(1 - rp) * 0.65})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(1250, 695, 36 + rp * 115, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawStickPerson(ctx, {
    x: 1165,
    y: 865,
    scale: 0.9,
    variant: 'female',
    shirtColor: PALETTE.turquoise,
    mood: 'talk',
    t: localT,
    facing: 1,
  });
  drawStickPerson(ctx, {
    x: 1340,
    y: 865,
    scale: 0.9,
    variant: 'female',
    shirtColor: PALETTE.amber,
    mood: 'calm',
    t: localT,
    facing: -1,
  });

  drawFittedText(
    ctx,
    'BAĞ KUR VE PAYLAŞ',
    1605,
    650,
    380,
    '900 italic',
    44,
    FONT_DISPLAY,
    PALETTE.turquoiseLight,
    { color: PALETTE.ink, width: 10 },
    'center',
    2
  );
  drawFittedText(
    ctx,
    'Oksitosin sosyal destek ve konuşma isteğini tetikler',
    1605,
    760,
    380,
    '700',
    26,
    FONT_DISPLAY,
    PALETTE.white,
    undefined,
    'center',
    3
  );
  ctx.restore();

  void dur;
  drawVignette(ctx, 0.36);
}

// ---------------------------------------------------------------------------
// SHOT 4 (54.49–69.59): 03 · Renk Algısı & Çift X Kromozomu
// ---------------------------------------------------------------------------
function renderBioColorVision(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  // Bright editorial notebook paper backdrop for high-contrast color swatches!
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal notebook guide lines
  ctx.strokeStyle = 'rgba(27, 77, 137, 0.08)';
  ctx.lineWidth = 2;
  for (let y = 120; y < H; y += 54) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  drawChapterRibbon(ctx, '03 / 05', 'Renk Algısı ve Çift X Kromozomu', localT, false);

  // Sub-beats relative to 54.49s:
  // 0.0 - 2.3s: "Üçüncü fark gözlerimizde saklı."
  // 2.3 - 6.8s: "Kırmızı ve yeşil tonlarını ayırt eden genler X kromozomu üzerinde taşınır."
  // 6.8 - 15.10s: "Kadınlarda iki X kromozomu bulunduğu için, bir erkeğin sadece kırmızı deyip geçtiği..."
  const chromP = easeOutBack(remap(localT, 2.2, 3.1), 1.3);
  const swatchP = easeOutCubic(remap(localT, 6.7, 7.6));

  // Helper to draw crisp hand-inked X or Y chromosome with red/green gene bands!
  const drawChromosome = (
    cx: number,
    cy: number,
    type: 'X' | 'Y',
    sc: number
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.lineCap = 'round';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 34;

    const strokeArms = () => {
      if (type === 'X') {
        ctx.beginPath();
        ctx.moveTo(-36, -78);
        ctx.lineTo(36, 78);
        ctx.moveTo(36, -78);
        ctx.lineTo(-36, 78);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-28, -62);
        ctx.lineTo(0, -4);
        ctx.lineTo(28, -62);
        ctx.moveTo(0, -4);
        ctx.lineTo(0, 56);
        ctx.stroke();
      }
    };
    strokeArms();

    ctx.strokeStyle = type === 'X' ? '#E4F1FE' : '#E7E9ED';
    ctx.lineWidth = 20;
    strokeArms();

    // Red & Green color-vision gene bands strictly on X chromosome!
    if (type === 'X') {
      ctx.fillStyle = PALETTE.coral;
      ctx.beginPath();
      ctx.arc(-18, 38, 9, 0, Math.PI * 2);
      ctx.arc(18, 38, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.olive;
      ctx.beginPath();
      ctx.arc(-25, 56, 8, 0, Math.PI * 2);
      ctx.arc(25, 56, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = PALETTE.ink;
    ctx.font = `900 34px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(type, 0, 128);
    ctx.restore();
  };

  // Top section: Expressive Eye + X/Y vs X/X Chromosome Cards
  // Expressive Eye on left-top
  const eyePop = easeOutBack(remap(localT, 0.1, 0.65), 1.4);
  ctx.save();
  ctx.translate(310, 275);
  ctx.scale(eyePop, eyePop);
  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-145, 0);
  ctx.quadraticCurveTo(0, -96, 145, 0);
  ctx.quadraticCurveTo(0, 96, -145, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Animated focusing iris
  const irisX = Math.sin(localT * 2.2) * 14;
  ctx.fillStyle = PALETTE.turquoise;
  ctx.beginPath();
  ctx.arc(irisX, 0, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(irisX, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.arc(irisX + 12, -12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Chromosome cards appearing at 2.2s
  if (chromP > 0.02) {
    // XY card
    ctx.save();
    ctx.translate(825, 275);
    ctx.scale(chromP, chromP);
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-210, -135, 420, 270, 20);
    ctx.fill();
    ctx.stroke();
    drawChromosome(-70, -12, 'X', 0.84);
    drawChromosome(72, -6, 'Y', 0.84);
    ctx.fillStyle = PALETTE.cobalt;
    ctx.font = `900 22px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('ERKEK (TEK X)', 0, -104);
    ctx.restore();

    // XX card
    ctx.save();
    ctx.translate(1415, 275);
    ctx.scale(chromP, chromP);
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.turquoise;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-230, -135, 460, 270, 20);
    ctx.fill();
    ctx.stroke();
    drawChromosome(-76, -12, 'X', 0.84);
    drawChromosome(76, -12, 'X', 0.84);
    ctx.fillStyle = '#0F8E98';
    ctx.font = `900 22px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('KADIN (ÇİFT X · +TON HASSASİYETİ)', 0, -104);
    ctx.restore();
  }

  // --- BOTTOM COMPARISON: "KIRMIZI" vs 5 DISTINCT SHADES! ---
  if (swatchP > 0.02) {
    ctx.save();
    ctx.globalAlpha = swatchP;

    // Left: Single Flat Red Swatch + oriwood squinting cheerfully!
    ctx.fillStyle = '#C92A2A';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(360, 520, 390, 355, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.white;
    ctx.font = `900 54px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('“KIRMIZI”', 555, 710);

    ctx.fillStyle = PALETTE.ink;
    ctx.font = `800 24px ${FONT_MONO}`;
    ctx.fillText('ERKEK GÖZÜ (GENEL)', 555, 922);

    // oriwood standing left of the red block
    drawChar(ctx, {
      x: 190,
      y: 965,
      scale: 0.88,
      t: localT,
      face: 0.5,
      pose: 'explain',
      emotion: 'curious',
      imageHead: true,
      headCanvas: state.headCanvas,
      showMissingPlaceholder: !state.isExporting,
    });

    // Right: 5 Crisp Crimson/Coral Swatches fanning in sequentially!
    const shades = [
      { name: 'BORDO', hex: '#7A1626' },
      { name: 'VİŞNE', hex: '#A61E37' },
      { name: 'YAKUT', hex: '#CC2936' },
      { name: 'NAR ÇİÇEĞİ', hex: '#E63946' },
      { name: 'MERCAN', hex: '#F26A5B' },
    ];
    const startX = 880;
    const cardW = 168;
    const gap = 22;

    shades.forEach((sh, idx) => {
      const pop = easeOutBack(remap(localT, 8.2 + idx * 0.45, 8.8 + idx * 0.45), 1.35);
      if (pop <= 0.01) return;
      const cx = startX + idx * (cardW + gap) + cardW / 2;
      const cy = 698;
      ctx.save();
      ctx.translate(cx, cy + (1 - pop) * 70);
      ctx.scale(pop, pop);

      // Paint swatch card
      ctx.fillStyle = PALETTE.white;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-cardW / 2, -178, cardW, 355, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = sh.hex;
      ctx.beginPath();
      ctx.roundRect(-cardW / 2 + 12, -166, cardW - 24, 248, 10);
      ctx.fill();

      ctx.fillStyle = PALETTE.ink;
      ctx.font = `900 22px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText(sh.name, 0, 128);
      ctx.restore();
    });

    ctx.fillStyle = '#0F8E98';
    ctx.font = `800 24px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('KADIN GÖZÜ · İNCE TON AYRIMI', 1344, 922);

    ctx.restore();
  }

  void dur;
  drawVignette(ctx, 0.2);
}

// ---------------------------------------------------------------------------
// SHOT 5 (69.59–87.14): 04 · Ağlama Biyolojisi — Prolaktin & Gözyaşı Kanalı
// ---------------------------------------------------------------------------
function renderBioTearsChemistry(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  drawCinematicSlateBg(ctx, '#0E1F2E', '#152F42', 0.05);
  drawChapterRibbon(ctx, '04 / 05', 'Ağlama Biyolojisi ve Prolaktin', localT, true);

  // Sub-beats relative to 69.59s:
  // 0.0 - 3.3s: "Dördüncü fark duygusallıktan çok kimya meselesi."
  // 3.3 - 7.5s: "Kadınlarda gözyaşı üretimini destekleyen prolaktin hormonu daha yüksektir;"
  // 7.5 - 11.0s: "üstelik gözyaşı kanalları yapısal olarak biraz daha dardır."
  // 11.0 - 17.55s: "Yani duygusal bir anda gözyaşının daha hızlı taşması zayıflık değil..."
  const prolactinP = easeOutCubic(remap(localT, 3.2, 6.2));
  const ductP = easeOutCubic(remap(localT, 7.4, 8.6));
  const verdictP = easeOutCubic(remap(localT, 11.1, 12.1));

  // --- LEFT CARD: PROLAKTİN HORMONE LEVEL GAUGE ---
  ctx.save();
  ctx.fillStyle = 'rgba(247, 248, 250, 0.05)';
  ctx.strokeStyle = 'rgba(93, 224, 232, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(108, 165, 760, 680, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.turquoiseLight;
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('PROLAKTİN HORMONU', 156, 228);

  // Axis baseline
  const baseY = 740;
  ctx.strokeStyle = 'rgba(247, 248, 250, 0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(190, 315);
  ctx.lineTo(190, baseY);
  ctx.lineTo(790, baseY);
  ctx.stroke();

  // Male Prolactin Bar
  const mH = 175 * prolactinP;
  ctx.fillStyle = '#567799';
  ctx.beginPath();
  ctx.roundRect(275, baseY - mH, 160, mH, [14, 14, 0, 0]);
  ctx.fill();
  ctx.fillStyle = PALETTE.white;
  ctx.font = `800 26px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText('ERKEK', 355, baseY + 42);

  // Female Prolactin Bar (higher!)
  const fH = 370 * prolactinP;
  ctx.fillStyle = PALETTE.turquoise;
  ctx.beginPath();
  ctx.roundRect(535, baseY - fH, 160, fH, [14, 14, 0, 0]);
  ctx.fill();
  ctx.fillStyle = PALETTE.turquoiseLight;
  ctx.font = `900 26px ${FONT_DISPLAY}`;
  ctx.fillText('KADIN', 615, baseY + 42);

  if (prolactinP > 0.7) {
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `900 26px ${FONT_MONO}`;
    ctx.fillText('▲ DAHA YÜKSEK', 615, baseY - fH - 26);
  }
  ctx.restore();

  // --- RIGHT CARD: TEAR DUCT ANATOMY (WIDER vs NARROWER OVERFLOW!) ---
  ctx.save();
  ctx.globalAlpha = lerp(0.26, 1, ductP);
  ctx.fillStyle = 'rgba(247, 248, 250, 0.05)';
  ctx.strokeStyle = ductP > 0.5 ? PALETTE.amber : 'rgba(247, 248, 250, 0.2)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(960, 165, 852, 680, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.amber;
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('GÖZYAŞI KANALI ANATOMİSİ', 1008, 228);

  const fillLvl = easeInOutCubic(remap(localT, 8.2, 12.6));

  // Left tube (Wider duct -> drains smoothly)
  ctx.save();
  ctx.translate(1195, 520);
  ctx.fillStyle = 'rgba(20, 184, 196, 0.35)';
  ctx.fillRect(-62, 160 - fillLvl * 165, 124, fillLvl * 165);
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-64, -180);
  ctx.lineTo(-64, 165);
  ctx.moveTo(64, -180);
  ctx.lineTo(64, 165);
  ctx.stroke();
  ctx.fillStyle = PALETTE.white;
  ctx.font = `800 24px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText('GENİŞ KANAL', 0, 220);
  ctx.restore();

  // Right tube (Narrower duct -> reaches brim & overflows a shimmering drop!)
  ctx.save();
  ctx.translate(1570, 520);
  const narrowFill = Math.min(340, fillLvl * 370);
  ctx.fillStyle = PALETTE.turquoiseLight;
  ctx.fillRect(-34, 160 - narrowFill, 68, narrowFill);
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-36, -180);
  ctx.lineTo(-36, 165);
  ctx.moveTo(36, -180);
  ctx.lineTo(36, 165);
  ctx.stroke();

  // Falling luminous teardrop once full!
  if (localT > 10.6) {
    const dropPhase = ((localT - 10.6) * 0.85) % 1;
    const dy = lerp(-180, 155, dropPhase * dropPhase);
    ctx.save();
    ctx.translate(64, dy);
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(16, 4, 0, 18);
    ctx.quadraticCurveTo(-16, 4, 0, -18);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = PALETTE.amber;
  ctx.font = `900 24px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText('DAR KANAL · HIZLI TAŞMA', 0, 220);
  ctx.restore();
  ctx.restore();

  // Bottom reassuring verdict banner + oriwood!
  if (verdictP > 0.02) {
    drawPopLabel(ctx, 'ZAYIFLIK DEĞİL, HORMON VE ANATOMİ!', 1040, 945, localT - 11.1, {
      fill: PALETTE.amber,
      size: 52,
      maxW: 1360,
    });
    drawChar(ctx, {
      x: lerp(-80, 165, verdictP),
      y: 1038,
      scale: 0.72,
      t: localT,
      face: 0.5,
      pose: 'explain',
      emotion: 'confident',
      imageHead: true,
      headCanvas: state.headCanvas,
      showMissingPlaceholder: !state.isExporting,
    });
  }

  void dur;
  drawVignette(ctx, 0.34);
}

// ---------------------------------------------------------------------------
// SHOT 6 (87.14–104.60): 05 · Enerji Stratejisi — Sprint vs Maraton
// ---------------------------------------------------------------------------
function renderBioEnergyStrategy(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  drawCinematicSlateBg(ctx, '#162E24', '#1F4133', 0.06);
  drawChapterRibbon(ctx, '05 / 05', 'Enerji Stratejisi: Hız vs Dayanıklılık', localT, true);

  // Sub-beats relative to 87.14s:
  // 0.0 - 2.4s: "Son farksa enerji stratejisi."
  // 2.4 - 12.4s: "Erkek vücudu testosteron sayesinde kısa süreli patlayıcı güçte... kadın vücudu enerji depolarını..."
  // 12.4 - 17.46s: "Yani biri kısa mesafe hızına, diğeri uzun soluklu dayanıklılığa göre optimize edilmiştir."
  const curveP = easeInOutCubic(remap(localT, 2.3, 12.2));
  const badgeP = easeOutBack(remap(localT, 12.2, 13.0), 1.3);

  // Chalkboard Axes
  const gx = 160;
  const gy = 795;
  const gw = 1600;
  const gh = 560;

  ctx.strokeStyle = 'rgba(247, 248, 250, 0.72)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gx, gy - gh);
  ctx.lineTo(gx, gy);
  ctx.lineTo(gx + gw, gy);
  ctx.stroke();

  ctx.fillStyle = 'rgba(247, 248, 250, 0.78)';
  ctx.font = `800 24px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('▲ ANLIK GÜÇ', gx + 16, gy - gh + 10);
  ctx.textAlign = 'right';
  ctx.fillText('SÜRE / DAYANIKLILIK ▶', gx + gw, gy + 48);

  // Curve 1 (Amber): Explosive Sprint Spike -> steeper fatigue drop
  const sprintY = (u: number) => {
    const spike = Math.exp(-Math.pow((u - 0.16) / 0.14, 2)) * 495;
    const tail = (1 - u) * 145;
    return gy - Math.max(45, spike + tail * 0.5);
  };

  // Curve 2 (Turquoise): Smooth high-endurance steady plateau!
  const enduranceY = (u: number) => {
    const ramp = easeOutCubic(Math.min(1, u / 0.14));
    const plateau = 305 - u * 42 + Math.sin(u * 12) * 5;
    return gy - ramp * plateau;
  };

  const maxStep = Math.floor(curveP * 120);
  if (maxStep > 1) {
    // Draw Sprint Curve
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 10;
    ctx.beginPath();
    for (let i = 0; i <= maxStep; i++) {
      const u = i / 120;
      const x = gx + u * gw;
      const y = sprintY(u);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Draw Endurance Curve
    ctx.strokeStyle = PALETTE.turquoiseLight;
    ctx.lineWidth = 10;
    ctx.beginPath();
    for (let i = 0; i <= maxStep; i++) {
      const u = i / 120;
      const x = gx + u * gw;
      const y = enduranceY(u);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Animated Stick Runners riding along the curves' heads!
    const headU = maxStep / 120;
    drawStickPerson(ctx, {
      x: gx + headU * gw,
      y: sprintY(headU) - 8,
      scale: 0.42,
      variant: 'male',
      shirtColor: PALETTE.amber,
      mood: 'run',
      t: localT * 1.35,
      facing: 1,
    });
    drawStickPerson(ctx, {
      x: gx + headU * gw,
      y: enduranceY(headU) - 8,
      scale: 0.42,
      variant: 'female',
      shirtColor: PALETTE.turquoise,
      mood: 'run',
      t: localT * 0.95,
      facing: 1,
    });
  }

  // Callout labels along the curves
  if (curveP > 0.25) {
    drawPopLabel(ctx, 'PATLAYICI GÜÇ ⚡', 455, 252, localT - 3.6, {
      fill: PALETTE.amber,
      size: 40,
      maxW: 480,
    });
  }
  if (curveP > 0.58) {
    drawPopLabel(ctx, 'YORGUNLUĞA DİRENÇ 🔋', 1350, 412, localT - 6.8, {
      fill: PALETTE.turquoiseLight,
      size: 40,
      maxW: 580,
    });
  }

  // Final dual optimization summary strip at bottom
  if (badgeP > 0.02) {
    ctx.save();
    ctx.globalAlpha = badgeP;
    ctx.translate(W / 2, 926);

    // Left badge
    ctx.fillStyle = 'rgba(20, 25, 31, 0.88)';
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-690, -44, 650, 88, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `900 30px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ERKEK · KISA MESAFE HIZI', -365, 2);

    // Right badge
    ctx.fillStyle = 'rgba(20, 25, 31, 0.88)';
    ctx.strokeStyle = PALETTE.turquoiseLight;
    ctx.beginPath();
    ctx.roundRect(40, -44, 650, 88, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.fillText('KADIN · UZUN SOLUKLU DAYANIKLILIK', 365, 2);

    ctx.restore();
  }

  void dur;
  drawVignette(ctx, 0.34);
}

// ---------------------------------------------------------------------------
// SHOT 7 (104.60–116.76): Kapanış — Doğanın Tamamlayıcı Tasarımı & Soru
// ---------------------------------------------------------------------------
function renderBioClosingHarmony(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  // Warm Mediterranean sunrise-to-dusk backdrop
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#13283F');
  g.addColorStop(0.55, '#1F4B66');
  g.addColorStop(1, '#2D5854');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle radial golden horizon glow behind harmony center
  const sunGlow = ctx.createRadialGradient(W * 0.56, H * 0.52, 40, W * 0.56, H * 0.52, 620);
  sunGlow.addColorStop(0, 'rgba(244, 184, 58, 0.28)');
  sunGlow.addColorStop(1, 'rgba(244, 184, 58, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H);

  // Beat A (0.0 - 6.8s): "Bence bu farkların hiçbiri bir üstünlük yarışı değil; doğanın iki tarafı..."
  // Beat B (6.8 - 12.16s): "Peki bu beş maddeden sende en çok hangisi birebir tutuyor? Yorumlarda buluşalım."
  const questionP = easeInOutCubic(remap(localT, 6.75, 7.5));

  // Top 5-Chapter Mini Recap Strip sliding in cleanly on Beat B!
  if (questionP > 0.02) {
    const recap = [
      '1. ISI & MOTOR',
      '2. STRES & BEYİN',
      '3. ÇİFT X RENK',
      '4. PROLAKTİN',
      '5. HIZ & DAYANIKLILIK',
    ];
    recap.forEach((label, idx) => {
      const rp = easeOutBack(remap(localT, 6.8 + idx * 0.16, 7.3 + idx * 0.16), 1.25);
      if (rp <= 0.01) return;
      const cx = 236 + idx * 362;
      ctx.save();
      ctx.globalAlpha = rp;
      ctx.translate(cx, 125 + (1 - rp) * -40);
      ctx.fillStyle = 'rgba(13, 20, 31, 0.84)';
      ctx.strokeStyle = idx % 2 === 0 ? PALETTE.amber : PALETTE.turquoiseLight;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-162, -32, 324, 64, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.white;
      ctx.font = `900 22px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 1);
      ctx.restore();
    });
  }

  // Interlocking Amber + Turquoise Harmony Emblem (left-center in Beat A, fades softly behind Beat B)
  ctx.save();
  ctx.translate(1225, 560);
  ctx.globalAlpha = lerp(1, 0.22, questionP);
  const rot = localT * 0.35;
  ctx.rotate(rot);

  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 24;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 210, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  ctx.strokeStyle = PALETTE.turquoiseLight;
  ctx.beginPath();
  ctx.arc(0, 0, 210, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();

  // oriwood walking in on left & performing signature cap-tap on closing question!
  const walkP = easeOutCubic(remap(localT, 0, 1.05));
  const isWalking = localT < 1.05;
  drawChar(ctx, {
    x: lerp(-120, 335, walkP),
    y: 965,
    scale: 1.15,
    t: localT,
    face: 0.45,
    walkPhase: isWalking ? localT * 10 : 0,
    pose: isWalking ? 'idle' : localT > 7.4 ? 'tiphat' : 'explain',
    emotion: 'confident',
    imageHead: true,
    headCanvas: state.headCanvas,
    showMissingPlaceholder: !state.isExporting,
  });

  // Beat A: Signature Field-Notebook Card ("Benim Yorumum")
  if (questionP < 0.99) {
    ctx.save();
    ctx.globalAlpha = (1 - questionP) * easeOutCubic(remap(localT, 0.35, 0.9));
    ctx.translate(1225, 560);

    ctx.fillStyle = PALETTE.paper;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-480, -175, 960, 350, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.cobalt;
    ctx.font = `900 26px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('ÖĞRENCİ SAHA DEFTERİ · BENİM YORUMUM', 0, -102);

    drawFittedText(
      ctx,
      'Bu farkların hiçbiri bir üstünlük yarışı değil; doğanın iki tarafı birbirini tamamlayacak şekilde tasarlamasının kanıtı.',
      0,
      18,
      860,
      '700',
      38,
      FONT_HAND,
      PALETTE.ink,
      undefined,
      'center',
      3
    );
    ctx.restore();
  }

  // Beat B: Bold Audience Comment Prompt Card!
  if (questionP > 0.02) {
    const qPop = easeOutBack(remap(localT, 6.95, 7.6), 1.25);
    ctx.save();
    ctx.globalAlpha = questionP;
    ctx.translate(1210, 560);
    ctx.scale(qPop, qPop);

    ctx.fillStyle = 'rgba(13, 20, 31, 0.92)';
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-500, -210, 1000, 420, 28);
    ctx.fill();
    ctx.stroke();

    drawFittedText(
      ctx,
      'BU 5 MADDEDEN SENDE EN ÇOK HANGİSİ TUTUYOR?',
      0,
      -62,
      890,
      '900 italic',
      54,
      FONT_DISPLAY,
      PALETTE.amber,
      undefined,
      'center',
      2
    );

    drawFittedText(
      ctx,
      'Yorumlarda buluşalım 👇',
      0,
      68,
      780,
      '700',
      38,
      FONT_HAND,
      PALETTE.white,
      undefined,
      'center',
      1
    );

    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 30px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.watermarkText || '@oriwoodkid', 0, 146);
    ctx.restore();
  }

  // Calm gentle dusk vignette settle across final 0.72s hold
  const endRemain = Math.max(0, dur - localT);
  const settleDark = endRemain < 0.65 ? (1 - endRemain / 0.65) * 0.28 : 0;
  drawVignette(ctx, 0.28 + settleDark);
  if (settleDark > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(10, 18, 28, ${settleDark})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Episode 4 (16:9 Widescreen) Shot Dispatcher
// ---------------------------------------------------------------------------
export function renderBiologyShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  dur: number,
  state: RenderState
): boolean {
  switch (shot.kind) {
    case 'bio_intro_hook':
      renderBioIntroHook(ctx, localT, dur, state);
      return true;
    case 'bio_thermal_engine':
      renderBioThermalEngine(ctx, localT, dur, state);
      return true;
    case 'bio_stress_brain':
      renderBioStressBrain(ctx, localT, dur);
      return true;
    case 'bio_color_vision':
      renderBioColorVision(ctx, localT, dur, state);
      return true;
    case 'bio_tears_chemistry':
      renderBioTearsChemistry(ctx, localT, dur, state);
      return true;
    case 'bio_energy_strategy':
      renderBioEnergyStrategy(ctx, localT, dur);
      return true;
    case 'bio_closing_harmony':
      renderBioClosingHarmony(ctx, localT, dur, state);
      return true;
    default:
      return false;
  }
}
