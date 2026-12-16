import { renderFrame, RenderState } from './animationEngine';
import { FONT_DISPLAY, FONT_MONO } from './drawingHelpers';
import { EpisodeId, EPISODES } from './timeline';

export interface EpisodeCoverPreset {
  kicker: string;
  line1: string;
  line2: string; // Highlighted punch line
  accent: string;
  badgeBg: string;
  heroTime: number;
  focalZoom?: number;
  focalOffsetY?: number; // pixels shift on 9:16 source to frame hero cleanly above title
}

export const EPISODE_COVER_PRESETS: Record<EpisodeId, EpisodeCoverPreset> = {
  beetle: {
    kicker: 'DOĞA HARİKASI',
    line1: '100°C KAYNAR',
    line2: 'SIVI PÜSKÜRTÜYOR!',
    accent: '#FFCA3A',
    badgeBg: '#D9483B',
    heroTime: 3.1,
    focalZoom: 1.06,
    focalOffsetY: -40,
  },
  woodpecker: {
    kicker: 'EFSANE vs GERÇEK',
    line1: 'BEYNİ NEDEN',
    line2: 'SARSILMIYOR?',
    accent: '#5DE0E8',
    badgeBg: '#D9483B',
    heroTime: 7.2,
    focalZoom: 1.05,
    focalOffsetY: -60,
  },
  jellyfish: {
    kicker: 'BİYOLOJİ MUCİZESİ',
    line1: 'YAŞLANINCA TEKRAR',
    line2: 'BEBEK OLAN HAYVAN!',
    accent: '#5DE0E8',
    badgeBg: '#0E7E87',
    heroTime: 2.4,
    focalZoom: 1.06,
    focalOffsetY: -50,
  },
  biology: {
    kicker: '5 BİLİMSEL GERÇEK',
    line1: 'KADIN ve ERKEK',
    line2: 'NEDEN BU KADAR FARKLI?',
    accent: '#F4B83A',
    badgeBg: '#1B4D89',
    heroTime: 6.5,
    focalZoom: 1.04,
    focalOffsetY: 0,
  },
  mirror: {
    kicker: 'PSİKOLOJİ HİLESİ',
    line1: 'FOTOĞRAFTA NEDEN',
    line2: 'ÇİRKİN ÇIKIYORSUN?',
    accent: '#FFE45E',
    badgeBg: '#C83B5E',
    heroTime: 1.4,
    focalZoom: 1.06,
    focalOffsetY: -55,
  },
  oilfire: {
    kicker: 'HAYATİ FİZİK',
    line1: 'YANAN YAĞA',
    line2: 'ASLA SU DÖKME!',
    accent: '#FFE45E',
    badgeBg: '#E03226',
    heroTime: 9.6,
    focalZoom: 1.05,
    focalOffsetY: -35,
  },
  badger: {
    kicker: 'DOĞANIN HİLE KODU',
    line1: 'ASLANA KAFA',
    line2: 'TUTAN HAYVAN!',
    accent: '#FFE45E',
    badgeBg: '#D95B16',
    heroTime: 2.2,
    focalZoom: 1.06,
    focalOffsetY: -55,
  },
  hypnic: {
    kicker: 'GÜNLÜK GİZEM',
    line1: 'UYKUDA DÜŞÜNCE',
    line2: 'BEYNİN TEST EDİYOR!',
    accent: '#5DE0E8',
    badgeBg: '#D93B4E',
    heroTime: 17.8,
    focalZoom: 1.05,
    focalOffsetY: -45,
  },
  voice: {
    kicker: 'GÜNLÜK GİZEM',
    line1: 'SES KAYDIN NEDEN',
    line2: 'GARİP GELİYOR?',
    accent: '#FFE45E',
    badgeBg: '#6B3FE0',
    heroTime: 18.2,
    focalZoom: 1.05,
    focalOffsetY: -55,
  },
  sinan: {
    kicker: 'TARİHİN GİZLİ SIRRI',
    line1: 'SÜLEYMANİYE’DEKİ',
    line2: 'DEVEKUŞU YUMURTASI!',
    accent: '#F5C451',
    badgeBg: '#8F3224',
    heroTime: 4.1,
    focalZoom: 1.05,
    focalOffsetY: -50,
  },
  tea: {
    kicker: 'GİZLİ MÜHENDİSLİK',
    line1: 'İNCE BELLİ BARDAK',
    line2: 'TESADÜF DEĞİL!',
    accent: '#F5C451',
    badgeBg: '#B8391E',
    heroTime: 16.5,
    focalZoom: 1.06,
    focalOffsetY: -45,
  },
  earworm: {
    kicker: 'PSİKOLOJİ SIRRI',
    line1: 'AYNI ŞARKI KAFANDA',
    line2: 'NEDEN TAKILI KALIR?',
    accent: '#FFE45E',
    badgeBg: '#7C3AED',
    heroTime: 17.6,
    focalZoom: 1.04,
    focalOffsetY: -40,
  },
  lightning: {
    kicker: 'YA ŞÖYLE OLSAYDI?',
    line1: 'YILDIRIM ÇARPARSA',
    line2: '%90’I NASIL KURTULUYOR?',
    accent: '#FFE05C',
    badgeBg: '#1D4ED8',
    heroTime: 17.6,
    focalZoom: 1.05,
    focalOffsetY: -45,
  },
  soz: {
    kicker: 'UNUTULMAYACAK HİKÂYE',
    line1: 'ZENGİNİN TUTAMADIĞI',
    line2: 'SÖZ...',
    accent: '#F7C948',
    badgeBg: '#8F2D3A',
    heroTime: 19.8,
    focalZoom: 1.04,
    focalOffsetY: -55,
  },
};

export interface CoverRenderOptions {
  episodeId: EpisodeId;
  renderState: RenderState;
  kicker: string;
  line1: string;
  line2: string;
  timeOverride?: number | null;
  showGridGuide?: boolean;
}

function drawFittedHeadline(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  maxWidth: number,
  baseSize: number,
  fill: string,
  strokeWidth: number
) {
  let size = baseSize;
  ctx.font = `900 ${size}px ${FONT_DISPLAY}`;
  const measured = ctx.measureText(text).width;
  if (measured > maxWidth && measured > 0) {
    size = Math.max(38, Math.floor((baseSize * maxWidth) / measured));
    ctx.font = `900 ${size}px ${FONT_DISPLAY}`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  // Deep drop shadow for phone-grid legibility
  ctx.save();
  ctx.fillStyle = 'rgba(6, 9, 18, 0.72)';
  ctx.fillText(text, cx, cy + 9);
  ctx.restore();

  // Crisp comic outline
  ctx.strokeStyle = '#0B0F1A';
  ctx.lineWidth = strokeWidth;
  ctx.strokeText(text, cx, cy);

  // Vivid fill
  ctx.fillStyle = fill;
  ctx.fillText(text, cx, cy);
}

/**
 * Renders a unified, high-CTR @oriwoodkid cover image directly from the episode's
 * live vector animation frame — engineered so 9:16 Reels covers also align cleanly
 * inside Instagram's 3:4 / 4:5 profile grid crop!
 */
export function renderEpisodeCover(
  targetCanvas: HTMLCanvasElement,
  opts: CoverRenderOptions
) {
  const ep = EPISODES[opts.episodeId];
  const preset = EPISODE_COVER_PRESETS[opts.episodeId];
  const isWide = ep.aspect === '16:9';
  const W = ep.width;
  const H = ep.height;

  if (targetCanvas.width !== W) targetCanvas.width = W;
  if (targetCanvas.height !== H) targetCanvas.height = H;

  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  // 1) Render raw hero frame offscreen (clean, no watermark, no safe-area overlay)
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = W;
  srcCanvas.height = H;
  const sctx = srcCanvas.getContext('2d');
  if (!sctx) return;

  const sampleT =
    opts.timeOverride !== null && opts.timeOverride !== undefined
      ? opts.timeOverride
      : preset.heroTime;

  renderFrame(sctx, sampleT, {
    ...opts.renderState,
    showWatermark: false,
    showSafeArea: false,
    isExporting: true,
    hideStoryCaptions: true,
  });

  // 2) Draw slightly zoomed/reframed hero backdrop onto target cover canvas
  ctx.clearRect(0, 0, W, H);
  const zoom = preset.focalZoom ?? 1.05;
  const offY = isWide ? 0 : preset.focalOffsetY ?? -45;

  ctx.save();
  ctx.translate(W / 2, H / 2 + offY);
  ctx.scale(zoom, zoom);
  ctx.drawImage(srcCanvas, -W / 2, -H / 2, W, H);
  ctx.restore();

  if (!isWide) {
    // -----------------------------------------------------------------------
    // 9:16 REELS / SHORTS COVER (1080×1920) — Instagram 3:4 Grid-Safe!
    // Center 3:4 profile grid crop lives at y ≈ 240 .. 1680.
    // Keep hero visual clean in y = 340..1100 and bold title in y = 1140..1535!
    // -----------------------------------------------------------------------

    // Top subtle cinematic shade (keeps top edge refined + frames kicker cleanly)
    const topGrad = ctx.createLinearGradient(0, 0, 0, 480);
    topGrad.addColorStop(0, 'rgba(8, 12, 22, 0.78)');
    topGrad.addColorStop(0.55, 'rgba(8, 12, 22, 0.28)');
    topGrad.addColorStop(1, 'rgba(8, 12, 22, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 480);

    // Rich deep bottom editorial scrim (cleanly masks any live episode subtitle at y=1465..1650!)
    const botGrad = ctx.createLinearGradient(0, 960, 0, H);
    botGrad.addColorStop(0, 'rgba(8, 12, 22, 0)');
    botGrad.addColorStop(0.24, 'rgba(8, 12, 22, 0.74)');
    botGrad.addColorStop(0.52, 'rgba(8, 12, 22, 0.94)');
    botGrad.addColorStop(1, 'rgba(6, 9, 18, 0.98)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, 960, W, H - 960);

    // Subtle colored ambient accent glow behind headline for visual pop
    const accentGlow = ctx.createRadialGradient(W / 2, 1340, 40, W / 2, 1340, 520);
    accentGlow.addColorStop(0, `${preset.badgeBg}55`);
    accentGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = accentGlow;
    ctx.fillRect(0, 900, W, 860);

    // Crisp outer editorial frame accent (subtle hairline inside 9:16 border)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    // Category Kicker Tag (sits cleanly above headline inside Instagram 3:4 grid!)
    const kickerText = opts.kicker.trim().toLocaleUpperCase('tr-TR');
    if (kickerText) {
      ctx.save();
      ctx.font = `900 32px ${FONT_DISPLAY}`;
      const kw = ctx.measureText(kickerText).width + 54;
      const kh = 56;
      const kx = (W - kw) / 2;
      const ky = 1142;

      ctx.fillStyle = 'rgba(6, 9, 18, 0.55)';
      ctx.beginPath();
      ctx.roundRect(kx + 4, ky + 5, kw, kh, 14);
      ctx.fill();

      ctx.fillStyle = preset.badgeBg;
      ctx.strokeStyle = '#0B0F1A';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(kx, ky, kw, kh, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kickerText, W / 2, ky + kh / 2 + 2);
      ctx.restore();
    }

    // Two-Line Punchy High-CTR Headline (100% centered inside Instagram 3:4 grid crop!)
    const l1 = opts.line1.trim().toLocaleUpperCase('tr-TR');
    const l2 = opts.line2.trim().toLocaleUpperCase('tr-TR');
    if (l1) {
      drawFittedHeadline(ctx, l1, W / 2, 1272, 920, 92, '#FFFFFF', 18);
    }
    if (l2) {
      drawFittedHeadline(ctx, l2, W / 2, 1384, 930, 96, preset.accent, 19);
    }

    // Sleek signature bar + channel handle (sits right inside bottom of 3:4 grid!)
    const handle = (opts.renderState.watermarkText || '@oriwoodkid').trim();
    ctx.save();
    ctx.strokeStyle = preset.accent;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 120, 1474);
    ctx.lineTo(W / 2 + 120, 1474);
    ctx.stroke();

    ctx.font = `700 32px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(handle, W / 2, 1524);
    ctx.restore();

    // Optional preview-only Instagram 3:4 profile grid crop guide (never baked into downloads!)
    if (opts.showGridGuide) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.fillRect(0, 0, W, 240);
      ctx.fillRect(0, 1680, W, H - 1680);
      ctx.strokeStyle = '#5DE0E8';
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 10]);
      ctx.strokeRect(4, 240, W - 8, 1440);
      ctx.setLineDash([]);
      ctx.font = `700 26px ${FONT_MONO}`;
      ctx.fillStyle = '#5DE0E8';
      ctx.textAlign = 'left';
      ctx.fillText('INSTAGRAM PROFIL IZGARASI (3:4 GÜVENLİ ALAN)', 32, 212);
      ctx.restore();
    }
  } else {
    // -----------------------------------------------------------------------
    // 16:9 YOUTUBE THUMBNAIL (1920×1080)
    // -----------------------------------------------------------------------
    const botGrad = ctx.createLinearGradient(0, 440, 0, H);
    botGrad.addColorStop(0, 'rgba(8, 12, 22, 0)');
    botGrad.addColorStop(0.45, 'rgba(8, 12, 22, 0.72)');
    botGrad.addColorStop(1, 'rgba(6, 9, 18, 0.96)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, 440, W, H - 440);

    const kickerText = opts.kicker.trim().toLocaleUpperCase('tr-TR');
    if (kickerText) {
      ctx.save();
      ctx.font = `900 36px ${FONT_DISPLAY}`;
      const kw = ctx.measureText(kickerText).width + 64;
      const kh = 64;
      const kx = (W - kw) / 2;
      const ky = 655;
      ctx.fillStyle = preset.badgeBg;
      ctx.strokeStyle = '#0B0F1A';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(kx, ky, kw, kh, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kickerText, W / 2, ky + kh / 2 + 2);
      ctx.restore();
    }

    const l1 = opts.line1.trim().toLocaleUpperCase('tr-TR');
    const l2 = opts.line2.trim().toLocaleUpperCase('tr-TR');
    if (l1) {
      drawFittedHeadline(ctx, l1, W / 2, 795, 1640, 108, '#FFFFFF', 20);
    }
    if (l2) {
      drawFittedHeadline(ctx, l2, W / 2, 920, 1680, 114, preset.accent, 22);
    }

    const handle = (opts.renderState.watermarkText || '@oriwoodkid').trim();
    ctx.save();
    ctx.font = `700 30px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(handle, W - 48, H - 36);
    ctx.restore();
  }
}
