import { PALETTE, ShotSpec, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';
import {
  clamp01,
  drawChar,
  drawFittedText,
  drawLocationTag,
  drawPopLabel,
  drawRubberStamp,
  drawSafeAreaOverlay,
  drawSignatureNote,
  drawVignette,
  drawWatermark,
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
import { renderBeetleShot } from './beetleEpisode';
import { renderBiologyShot } from './biologyEpisode';
import { renderJellyfishShot } from './jellyfishEpisode';
import { renderBadgerShot } from './badgerEpisode';
import { renderHypnicShot } from './hypnicEpisode';
import { renderVoiceShot } from './voiceEpisode';
import { renderSinanShot } from './sinanEpisode';
import { renderTeaShot } from './teaEpisode';
import { renderEarwormShot } from './earwormEpisode';
import { renderLightningShot } from './lightningEpisode';
import { renderSozShot } from './sozEpisode';
import { renderMirrorShot } from './mirrorEpisode';
import { renderOilfireShot } from './oilfireEpisode';
import {
  drawBalanceScale,
  drawBrainIcon,
  drawHammerTest,
  drawWoodpecker,
  drawWoodpeckerSet,
} from './woodpeckerArt';

export interface RenderState {
  shots: ShotSpec[];
  headCanvas: HTMLCanvasElement | null;
  watermarkText: string;
  showWatermark: boolean;
  showSafeArea: boolean;
  isExporting: boolean;
  hideStoryCaptions?: boolean;
}

function getShotAt(
  shots: ShotSpec[],
  t: number
): { shot: ShotSpec; localT: number; norm: number } {
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    if (t < s.end || i === shots.length - 1) {
      const localT = Math.max(0, t - s.start);
      const dur = Math.max(0.01, s.end - s.start);
      return { shot: s, localT, norm: clamp01(localT / dur) };
    }
  }
  const last = shots[shots.length - 1];
  return { shot: last, localT: 0, norm: 0 };
}

function dampedShake(age: number, amp = 16, dur = 0.34): { dx: number; dy: number } {
  if (age < 0 || age > dur) return { dx: 0, dy: 0 };
  const decay = Math.pow(1 - age / dur, 2);
  return {
    dx: Math.sin(age * 66) * amp * decay,
    dy: Math.cos(age * 52) * amp * 0.7 * decay,
  };
}

// ---------------------------------------------------------------------------
// SHOT 1: Bold Split-Screen Opening — EFSANE vs GERÇEK!
// ---------------------------------------------------------------------------
function renderShot1VersusMyth(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const stampT = dur * 0.52; // right on "bu yıllardır tekrarlanan bir efsaneymiş"
  const stampAge = localT - stampT;
  const shake = dampedShake(stampAge, 18, 0.36);

  ctx.save();
  ctx.translate(shake.dx, shake.dy);

  const splitY = 918;

  // Top half: Myth (Cool pale sky #CFEAF5)
  ctx.fillStyle = '#CFEAF5';
  ctx.fillRect(-40, -40, VIDEO_WIDTH + 80, splitY + 60);

  // Bottom half: Truth (Warm apricot-sand #F6D2B8)
  ctx.fillStyle = '#F6D2B8';
  ctx.fillRect(-40, splitY, VIDEO_WIDTH + 80, VIDEO_HEIGHT - splitY + 80);

  // Top panel header: EFSANE
  drawPopLabel(ctx, 'EFSANE: SÜNGER KASK', 475, 315, localT, {
    fill: PALETTE.coralLight,
    size: 54,
    maxW: 780,
  });

  // Goofy Woodpecker wearing giant yellow sponge helmet bouncing comically!
  const bounceY = Math.sin(localT * 6.5) * 14;
  drawWoodpecker(ctx, {
    x: 470,
    y: 660 + bounceY,
    scale: 1.9,
    t: localT,
    facing: 1,
    spongeHelmet: true,
    peckPhase: 0,
  });

  // Red cross-out & EFSANE stamp slamming down at stampT!
  if (stampAge >= 0) {
    const xP = easeOutCubic(remap(stampAge, 0, 0.25));
    ctx.save();
    ctx.strokeStyle = 'rgba(217, 72, 59, 0.85)';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(270, 480);
    ctx.lineTo(lerp(270, 680, xP), lerp(480, 790, xP));
    ctx.moveTo(680, 480);
    ctx.lineTo(lerp(680, 270, xP), lerp(480, 790, xP));
    ctx.stroke();
    ctx.restore();

    drawRubberStamp(ctx, 'EFSANE!', 480, 635, stampAge, {
      width: 440,
      height: 120,
      angle: -0.1,
    });
  }

  // Jagged comic lightning divider between top & bottom halves
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 11;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, splitY);
  for (let x = 60; x <= VIDEO_WIDTH + 20; x += 90) {
    ctx.lineTo(x, splitY + ((x / 90) % 2 === 0 ? -18 : 18));
  }
  ctx.stroke();

  // Central coral VS badge
  const vsPop = easeOutBack(remap(localT, 0.08, 0.4), 1.9);
  ctx.save();
  ctx.translate(480, splitY);
  ctx.scale(vsPop, vsPop);
  ctx.fillStyle = PALETTE.coral;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.white;
  ctx.font = `900 italic 48px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VS', -2, 2);
  ctx.restore();

  // Bottom panel: Real Woodpecker (sleek, sharp chisel beak) + oriwood entering bottom-left!
  // Label placed cleanly in upper-center/right space, completely clear of oriwood's head
  drawPopLabel(ctx, 'GERÇEK: SERT ÇEKİÇ', 565, 1028, localT - 0.25, {
    fill: PALETTE.turquoise,
    size: 46,
    maxW: 540,
  });

  // Mini pine bark strip on bottom-right for the real woodpecker
  ctx.fillStyle = PALETTE.wood;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.fillRect(770, 1125, 140, 415);
  ctx.strokeRect(770, 1125, 140, 415);

  drawWoodpecker(ctx, {
    x: 635,
    y: 1345,
    scale: 1.4,
    t: localT,
    facing: 1,
    verticalPerch: true,
    peckPhase: localT * 18,
  });

  // oriwood slides into bottom-left safe area well below & left of the label!
  const charSlide = easeOutCubic(remap(localT, 0.45, 1.05));
  drawChar(ctx, {
    x: lerp(-120, 195, charSlide),
    y: 1545,
    scale: 0.78,
    t: localT,
    face: 0.5,
    pose: stampAge >= 0 ? 'point' : 'explain',
    emotion: stampAge >= 0 ? 'excited' : 'curious',
    imageHead: true,
    headCanvas: state.headCanvas,
    showMissingPlaceholder: !state.isExporting,
  });

  ctx.restore();
  drawVignette(ctx, 0.28);
}

// ---------------------------------------------------------------------------
// SHOT 2: Sunlit Pine Trunk — High-Speed Hammering + Rolling 20/sn Counter!
// ---------------------------------------------------------------------------
function renderShot2TrunkHammer(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  // Fast rhythmic pecking (~16 visible strikes/sec on 30fps canvas!)
  const peckFreq = 26;
  const strikePulse = Math.pow(Math.max(0, Math.sin(localT * peckFreq)), 6);
  const camJoltX = strikePulse * 7;
  const camJoltY = (Math.sin(localT * 52) * strikePulse) * 4;
  const camZoom = lerp(1.0, 1.08, easeInOutCubic(remap(localT, 0, dur)));

  drawWoodpeckerSet(ctx, 'pine_trunk', camJoltX, camJoltY, camZoom);

  ctx.save();
  ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT / 2);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-VIDEO_WIDTH / 2 - camJoltX, -VIDEO_HEIGHT / 2 - camJoltY);

  // Chiseled notch carved into the pine bark where beak strikes!
  ctx.fillStyle = '#F2D6A7';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(682, 850);
  ctx.lineTo(748, 888);
  ctx.lineTo(682, 932);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Articulated Great Spotted Woodpecker hammering rapidly!
  drawWoodpecker(ctx, {
    x: 525,
    y: 1005,
    scale: 2.05,
    t: localT,
    facing: 1,
    verticalPerch: true,
    peckPhase: localT * peckFreq,
  });

  // Flying wood chips & sawdust sparks spraying outward on every impact!
  for (let i = 0; i < 10; i++) {
    const f = ((localT * 3.8 + i * 0.13) % 1);
    const chipX = 684 - f * (190 + (i % 4) * 55);
    const chipY = 890 - Math.sin(f * Math.PI) * (70 + (i % 3) * 45) + f * 150;
    const rot = f * 8 + i;
    ctx.save();
    ctx.translate(chipX, chipY);
    ctx.rotate(rot);
    ctx.globalAlpha = clamp01(1 - f);
    ctx.fillStyle = i % 2 === 0 ? '#F2D6A7' : PALETTE.woodLight;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.fillRect(-10, -5, 20, 10);
    ctx.strokeRect(-10, -5, 20, 10);
    ctx.restore();
  }

  // Sharp golden shock lines radiating from beak impact
  if (strikePulse > 0.35) {
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let k = -2; k <= 2; k++) {
      const ang = Math.PI + k * 0.42;
      ctx.beginPath();
      ctx.moveTo(684 + Math.cos(ang) * 24, 888 + Math.sin(ang) * 24);
      ctx.lineTo(684 + Math.cos(ang) * 76, 888 + Math.sin(ang) * 76);
      ctx.stroke();
    }
  }

  ctx.restore();

  // Left safe-zone overlays: Location Tag + Rolling 20 VURUŞ / SN Counter!
  drawLocationTag(ctx, 'ÇAM ORMANI · YÜKSEK HIZ', localT, 256);

  const countVal = Math.round(lerp(0, 20, easeOutCubic(remap(localT, 0.05, dur * 0.58))));
  ctx.save();
  ctx.translate(330, 515);
  ctx.fillStyle = 'rgba(20, 25, 31, 0.86)';
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-245, -108, 490, 216, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 106px ${FONT_MONO}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(`${countVal}`, 0, -24);

  ctx.font = `900 32px ${FONT_DISPLAY}`;
  ctx.fillStyle = PALETTE.white;
  ctx.fillText('VURUŞ / SANİYE', 0, 56);
  ctx.restore();

  drawVignette(ctx, 0.34);
}

// ---------------------------------------------------------------------------
// SHOT 3: Emerald Chalkboard Lab — Sponge Hammer vs Solid Steel Hammer!
// ---------------------------------------------------------------------------
function renderShot3ChalkboardHammer(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const solidHitT = dur * 0.56;
  const solidHitAge = localT - solidHitT;
  const shake = dampedShake(solidHitAge, 16, 0.3);

  drawWoodpeckerSet(ctx, 'chalkboard_room', shake.dx, shake.dy, 1);

  ctx.save();
  ctx.translate(shake.dx, shake.dy);

  // Chalkboard hand-lettered heading
  ctx.fillStyle = PALETTE.white;
  ctx.font = `700 42px ${FONT_HAND}`;
  ctx.textAlign = 'center';
  ctx.fillText('SÜNGER Mİ, ÇEKİÇ Mİ?', 486, 338);

  // Dashed vertical chalk divider on board
  ctx.strokeStyle = 'rgba(247, 248, 250, 0.35)';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(486, 385);
  ctx.lineTo(486, 865);
  ctx.stroke();
  ctx.setLineDash([]);

  // Left test: Floppy Sponge Hammer (strikes early at 0.25..0.48)
  const spongeSwing = easeOutCubic(remap(localT, dur * 0.12, dur * 0.34));
  const spongeSquish =
    localT > dur * 0.3
      ? Math.sin(clamp01((localT - dur * 0.3) / 0.35) * Math.PI)
      : 0;
  drawHammerTest(ctx, 275, 585, 'sponge', spongeSwing, spongeSquish);

  // Right test: Solid Steel Hammer (strikes crisply at solidHitT!)
  const solidSwing = easeOutCubic(remap(localT, dur * 0.42, solidHitT));
  const solidImpact = solidHitAge >= 0 ? easeOutCubic(remap(solidHitAge, 0, 0.14)) : 0;
  drawHammerTest(ctx, 705, 585, 'solid', solidSwing, solidImpact);

  // oriwood standing in front of chalkboard pointing up at the solid hammer!
  drawChar(ctx, {
    x: 245,
    y: 1515,
    scale: 1.05,
    t: localT,
    face: 0.45,
    pose: solidHitAge >= 0 ? 'point' : 'explain',
    emotion: solidHitAge >= 0 ? 'confident' : 'curious',
    imageHead: true,
    headCanvas: state.headCanvas,
    showMissingPlaceholder: !state.isExporting,
  });

  if (solidHitAge >= -0.05) {
    drawPopLabel(ctx, 'SERT ÇEKİÇ GİBİ!', 615, 1080, solidHitAge + 0.05, {
      fill: PALETTE.amber,
      size: 56,
      maxW: 540,
    });
  }

  ctx.restore();
  drawVignette(ctx, 0.28);
}

// ---------------------------------------------------------------------------
// SHOT 4: High-Contrast Biomechanics X-Ray — Direct Shock Transmission!
// ---------------------------------------------------------------------------
function renderShot4SkullXray(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const hitT = dur * 0.22;
  const hitAge = localT - hitT;
  const shake = dampedShake(hitAge, 18, 0.36);

  drawWoodpeckerSet(ctx, 'xray_slate', shake.dx, shake.dy, 1);

  ctx.save();
  ctx.translate(shake.dx, shake.dy);

  drawLocationTag(ctx, 'BİYOMEKANİK KESİT · 2022', localT, 256);

  // Vertical wood trunk cross-section on right side
  ctx.fillStyle = PALETTE.wood;
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 6;
  ctx.fillRect(735, 540, 165, 760);
  ctx.strokeRect(735, 540, 165, 760);

  // Skull + Beak group snapping forward into the wood at hitT!
  const snapX = lerp(-85, 0, easeOutCubic(remap(localT, 0, hitT)));
  ctx.save();
  ctx.translate(405 + snapX, 910);

  // Rigid Beak
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(105, -42);
  ctx.lineTo(332, -4);
  ctx.lineTo(105, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Solid Rigid Skull Cranium
  ctx.fillStyle = 'rgba(247, 248, 250, 0.16)';
  ctx.beginPath();
  ctx.ellipse(-20, -10, 165, 138, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = PALETTE.white;
  ctx.stroke();

  // Curved Hyoid Tongue Bone wrapping behind skull (anatomical detail!)
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 7;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(-26, -12, 184, -2.3, 1.35);
  ctx.stroke();
  ctx.setLineDash([]);

  // Small Almond-Sized Brain inside skull
  drawBrainIcon(ctx, -45, -16, 1.08, PALETTE.turquoiseLight);

  // Vivid Coral Shockwave Rings traveling STRAIGHT from Beak Tip -> Brain!
  if (hitAge >= 0) {
    for (let i = 0; i < 4; i++) {
      const waveP = clamp01((hitAge - i * 0.12) / 0.65);
      if (waveP > 0 && waveP < 1) {
        const wx = lerp(320, -135, waveP);
        ctx.save();
        ctx.globalAlpha = (1 - waveP) * 0.95;
        ctx.strokeStyle = PALETTE.coralLight;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(wx, -6, 48 + waveP * 95, Math.PI * 0.65, Math.PI * 1.35);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Red direct transmission arrows across skull
    ctx.strokeStyle = PALETTE.coral;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(270, -6);
    ctx.lineTo(15, -6);
    ctx.lineTo(48, -32);
    ctx.moveTo(15, -6);
    ctx.lineTo(48, 20);
    ctx.stroke();
  }

  ctx.restore();

  // Clear callout labels inside safe area
  drawPopLabel(ctx, 'DOĞRUDAN BEYNE İLETİLİR!', 470, 445, hitAge + 0.08, {
    fill: PALETTE.coralLight,
    size: 56,
    maxW: 780,
  });

  // Bottom readout bar
  ctx.save();
  ctx.translate(470, 1380);
  ctx.fillStyle = 'rgba(18, 28, 39, 0.88)';
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-330, -44, 660, 88, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.white;
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ŞOK EMİLİMİ: ~%0  ·  SERT AKTARIM', 0, 2);
  ctx.restore();

  ctx.restore();
  drawVignette(ctx, 0.28);
}

// ---------------------------------------------------------------------------
// SHOT 5: Physics Balance Scale — ~1.400 g Human Brain vs ~2 g Woodpecker!
// ---------------------------------------------------------------------------
function renderShot5BrainScale(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  drawWoodpeckerSet(ctx, 'scale_paper', 0, 0, 1);

  // Smooth spring-damped balance scale tipping heavily to the left!
  const tipP = easeOutBack(remap(localT, 0.15, dur * 0.55), 1.4);
  const wobble = Math.sin(localT * 4.5) * 0.015 * Math.exp(-localT * 0.6);
  const tiltRad = lerp(0, -0.32, tipP) + wobble;

  drawBalanceScale(ctx, 470, 915, tiltRad);

  drawLocationTag(ctx, 'KÜTLE KARŞILAŞTIRMASI', localT, 256);

  drawPopLabel(ctx, 'YALNIZCA ~2 GRAM!', 475, 450, localT - 0.32, {
    fill: PALETTE.turquoise,
    size: 68,
    maxW: 760,
  });

  // Bottom explanatory note
  ctx.save();
  ctx.translate(470, 1410);
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.roundRect(-335, -42, 670, 84, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `900 28px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KÜÇÜK BEYİN = ÇOK DAHA DÜŞÜK İÇ BASINÇ', 0, 2);
  ctx.restore();

  drawVignette(ctx, 0.22);
}

// ---------------------------------------------------------------------------
// SHOT 6: Emerald Chalkboard Bar Chart — Below Concussion Threshold!
// ---------------------------------------------------------------------------
function renderShot6PressureChart(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  drawWoodpeckerSet(ctx, 'chalkboard_room', 0, 0, 1);

  ctx.save();
  // Chart axes inside emerald chalkboard safe zone
  const baseX = 145;
  const baseY = 1140;
  const chartW = 690;
  const chartH = 660;

  // Title on chalkboard
  ctx.fillStyle = PALETTE.white;
  ctx.font = `700 40px ${FONT_HAND}`;
  ctx.textAlign = 'center';
  ctx.fillText('DARBE ANINDA İÇ BASINÇ', 486, 336);

  // Y & X chalk axes
  ctx.strokeStyle = 'rgba(247, 248, 250, 0.78)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX, baseY - chartH);
  ctx.lineTo(baseX, baseY);
  ctx.lineTo(baseX + chartW, baseY);
  ctx.stroke();

  // Horizontal glowing coral CONCUSSION THRESHOLD line!
  const threshY = baseY - 365;
  ctx.strokeStyle = PALETTE.coralLight;
  ctx.lineWidth = 7;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.moveTo(baseX, threshY);
  ctx.lineTo(baseX + chartW, threshY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = PALETTE.coralLight;
  ctx.font = `900 26px ${FONT_DISPLAY}`;
  ctx.textAlign = 'right';
  ctx.fillText('▲ SARSINTI EŞİĞİ (TEHLİKE)', baseX + chartW - 8, threshY - 22);

  // Bar 1: İNSAN BEYNİ (rockets way ABOVE threshold!)
  const humanP = easeOutCubic(remap(localT, 0.12, dur * 0.42));
  const humanH = 540 * humanP;
  ctx.fillStyle = PALETTE.coral;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(baseX + 95, baseY - humanH, 165, humanH, [14, 14, 0, 0]);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.white;
  ctx.font = `900 28px ${FONT_DISPLAY}`;
  ctx.fillText('İNSAN', baseX + 178, baseY + 42);
  if (humanP > 0.75) {
    ctx.fillStyle = '#FFE4E1';
    ctx.font = `900 26px ${FONT_DISPLAY}`;
    ctx.fillText('RİSKLİ ✕', baseX + 178, baseY - humanH - 26);
  }

  // Bar 2: AĞAÇKAKAN (stops safely FAR BELOW threshold!)
  const wpP = easeOutBack(remap(localT, 0.35, dur * 0.68), 1.2);
  const wpH = 148 * wpP;
  ctx.fillStyle = PALETTE.turquoise;
  ctx.beginPath();
  ctx.roundRect(baseX + 410, baseY - wpH, 165, wpH, [14, 14, 0, 0]);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.white;
  ctx.font = `900 28px ${FONT_DISPLAY}`;
  ctx.fillText('AĞAÇKAKAN', baseX + 492, baseY + 42);
  if (wpP > 0.75) {
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 32px ${FONT_DISPLAY}`;
    ctx.fillText('GÜVENLİ ✓', baseX + 492, baseY - wpH - 30);

    // Clear gap arrow showing wide safety margin below threshold!
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(baseX + 492, threshY + 18);
    ctx.lineTo(baseX + 492, baseY - wpH - 64);
    ctx.stroke();
  }

  ctx.restore();

  // oriwood bottom-left pointing excitedly up at the safe bar (clear of chart labels!)
  drawChar(ctx, {
    x: 165,
    y: 1555,
    scale: 0.78,
    t: localT,
    face: 0.55,
    pose: 'point',
    emotion: 'excited',
    imageHead: true,
    headCanvas: state.headCanvas,
    showMissingPlaceholder: !state.isExporting,
  });

  drawVignette(ctx, 0.28);
}

// ---------------------------------------------------------------------------
// SHOT 7: Golden Pine Clearing + "Benim Yorumum: Yaratılış Harikası"
// ---------------------------------------------------------------------------
function renderShot7WoodlandOpinion(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const camX = lerp(-20, 16, easeInOutCubic(remap(localT, 0, dur)));
  drawWoodpeckerSet(ctx, 'pine_clearing', camX, 0, 1.03);

  // Golden millimeter precision geometry arcs shimmering softly around the perched woodpecker!
  const geomP = easeOutCubic(remap(localT, 0.4, 1.2));
  ctx.save();
  ctx.translate(690, 910);
  ctx.globalAlpha = geomP * 0.85;
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, 148, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Golden crosshair ticks
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + localT * 0.25;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 134, Math.sin(a) * 134);
    ctx.lineTo(Math.cos(a) * 168, Math.sin(a) * 168);
    ctx.stroke();
  }
  ctx.restore();

  // Woodpecker perched peacefully on the pine branch looking toward oriwood!
  drawWoodpecker(ctx, {
    x: 695,
    y: 910,
    scale: 1.38,
    t: localT,
    facing: -1,
    verticalPerch: false,
    peckPhase: 0,
  });

  // oriwood walks in smoothly, performs signature cap-tap, then gestures openly!
  const walkEnd = 1.05;
  const walkP = easeOutCubic(remap(localT, 0, walkEnd));
  const charX = lerp(-110, 275, walkP);
  const isWalking = localT < walkEnd;
  const isTipHat = localT >= walkEnd && localT < walkEnd + 1.0;

  drawChar(ctx, {
    x: charX,
    y: 1495,
    scale: 1.18,
    t: localT,
    face: 0.45,
    walkPhase: isWalking ? localT * 10.5 : 0,
    pose: isWalking ? 'idle' : isTipHat ? 'tiphat' : 'explain',
    emotion: isWalking ? 'curious' : 'confident',
    imageHead: true,
    headCanvas: state.headCanvas,
    showMissingPlaceholder: !state.isExporting,
  });

  // Channel signature "Öğrenci Saha Defteri" card carrying user's exact Benim Yorumum!
  drawSignatureNote(
    ctx,
    'ÖĞRENCİ SAHA DEFTERİ · BENİM YORUMUM',
    'Bu milimetrik fizik uyumu tam bir yaratılış harikası.',
    localT - 0.5,
    272
  );

  drawVignette(ctx, 0.26);
}

// ---------------------------------------------------------------------------
// SHOT 8: Smooth Continuous Pull-Back into 3-Panel Comic Strip Freeze!
// ---------------------------------------------------------------------------
function renderShot8ComicFinale(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  // Beat timing across the ~3.54s finale (including 0.48s natural closing hold):
  // 0.00 - 1.15s: Sponge crossed out -> Golden Ruler + Tiny Brain pops in ("Doğa şok emici yerine...")
  // 1.05 - 1.65s: Continuous pull-back morphs warm paper smoothly into Panel 3 over deep pine-slate!
  // 1.35 - 2.35s: Panels 1 & 2 glide smoothly in from left & right ("...ölçeği kullanmış.")
  // 2.35 - end:   Calm golden shimmer + soft vignette settle so ending feels complete, never abrupt!
  const pullP = easeInOutCubic(remap(localT, 1.02, 1.68));
  const swapP = easeOutBack(remap(localT, 0.14, 0.92), 1.45);
  const comicAge = Math.max(0, localT - 1.28);

  // Deep pine-slate desk revealed smoothly behind the pulling-back paper!
  ctx.fillStyle = PALETTE.nightBg;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  const leftM = 62;
  const fullW = 836; // stays safely clear of right Reels/Shorts column!
  const gap = 22;
  const halfW = (fullW - gap) / 2;

  // --- CONTINUOUS PANEL 3 (morphs smoothly from full-screen warm sand paper!) ---
  const p3Cx = lerp(VIDEO_WIDTH / 2, leftM + fullW / 2, pullP);
  const p3Cy = lerp(VIDEO_HEIGHT / 2, 1110, pullP);
  const p3W = lerp(VIDEO_WIDTH + 20, fullW, pullP);
  const p3H = lerp(VIDEO_HEIGHT + 20, 710, pullP);
  const p3Rad = lerp(0, 18, pullP);

  ctx.save();
  ctx.translate(p3Cx, p3Cy);

  // Soft shadow appears as the card lifts off the dark backdrop
  if (pullP > 0.05) {
    ctx.fillStyle = `rgba(0, 0, 0, ${0.38 * pullP})`;
    ctx.beginPath();
    ctx.roundRect(-p3W / 2 + 12, -p3H / 2 + 16, p3W, p3H, p3Rad);
    ctx.fill();
  }

  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.roundRect(-p3W / 2, -p3H / 2, p3W, p3H, p3Rad);
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Warm comic sunburst rays gently fade in as panel settles
  if (pullP > 0.05) {
    ctx.save();
    ctx.globalAlpha = pullP * 0.24;
    ctx.fillStyle = PALETTE.amber;
    for (let i = 0; i < 12; i++) {
      const a0 = (i * Math.PI) / 6 + localT * 0.14;
      ctx.beginPath();
      ctx.moveTo(-180, 90);
      ctx.lineTo(-180 + Math.cos(a0) * 960, 90 + Math.sin(a0) * 960);
      ctx.lineTo(-180 + Math.cos(a0 + 0.14) * 960, 90 + Math.sin(a0 + 0.14) * 960);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Beat A content (Crossed-out Sponge -> Golden Ruler) smoothly fades out during pull-back!
  const beatAAlpha = 1 - easeOutCubic(remap(localT, 1.05, 1.52));
  if (beatAAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = beatAAlpha;

    // Crossed-out yellow sponge sliding left
    ctx.save();
    ctx.translate(lerp(-30, -300, swapP), -160);
    ctx.globalAlpha = beatAAlpha * (1 - swapP * 0.4);
    ctx.fillStyle = '#F7D44C';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-110, -70, 220, 140, 22);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PALETTE.coral;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(-95, -55);
    ctx.lineTo(95, 55);
    ctx.moveTo(95, -55);
    ctx.lineTo(-95, 55);
    ctx.stroke();
    ctx.restore();

    // Glowing golden ruler + tiny brain sliding center
    ctx.save();
    ctx.translate(lerp(320, -20, swapP), 50);
    ctx.scale(0.68 + swapP * 0.42, 0.68 + swapP * 0.42);
    ctx.fillStyle = PALETTE.amber;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-240, -64, 480, 128, 16);
    ctx.fill();
    ctx.stroke();
    for (let tx = -200; tx <= 200; tx += 40) {
      ctx.beginPath();
      ctx.moveTo(tx, -64);
      ctx.lineTo(tx, tx % 80 === 0 ? -18 : -36);
      ctx.stroke();
    }
    drawBrainIcon(ctx, 0, -112, 0.72, PALETTE.turquoiseLight);
    ctx.restore();

    drawPopLabel(ctx, 'SÜNGER DEĞİL, ÖLÇEK!', -35, -455, localT, {
      fill: PALETTE.cobalt,
      size: 62,
      maxW: 760,
    });
    ctx.restore();
  }

  // Beat B content inside Panel 3: oriwood + Payoff Banner fades & glides in cleanly!
  const beatBAlpha = easeOutCubic(remap(localT, 1.25, 1.75));
  if (beatBAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = beatBAlpha;

    const charRise = easeOutCubic(remap(localT, 1.3, 1.85));
    drawChar(ctx, {
      x: -205,
      y: lerp(475, 375, charRise),
      scale: 1.06,
      t: localT,
      face: 0.4,
      pose: localT > 2.25 ? 'tiphat' : 'confident',
      emotion: 'confident',
      imageHead: true,
      headCanvas: state.headCanvas,
      showMissingPlaceholder: !state.isExporting,
    });

    // Bold comic payoff card on right side of Panel 3
    const bannerPop = easeOutBack(remap(localT, 1.48, 2.02), 1.25);
    ctx.save();
    ctx.translate(155, -20);
    ctx.scale(bannerPop, bannerPop);
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.roundRect(-235, -148, 470, 296, 20);
    ctx.fill();
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 6;
    ctx.stroke();

    drawFittedText(
      ctx,
      'SÜNGER DEĞİL, ÖLÇEK!',
      0,
      -46,
      410,
      '900 italic',
      50,
      FONT_HAND,
      PALETTE.amber,
      undefined,
      'center',
      2
    );
    drawFittedText(
      ctx,
      'Doğanın kusursuz fizik dengesi.',
      0,
      58,
      400,
      '700',
      26,
      FONT_DISPLAY,
      PALETTE.white,
      undefined,
      'center',
      1
    );
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 28px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.watermarkText || '@oriwoodkid', 0, 112);
    ctx.restore();

    ctx.restore();
  }

  ctx.restore(); // clip

  // Crisp comic white border fades in around Panel 3
  if (pullP > 0.05) {
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 10 * pullP;
    ctx.beginPath();
    ctx.roundRect(-p3W / 2, -p3H / 2, p3W, p3H, p3Rad);
    ctx.stroke();
  }
  ctx.restore();

  // --- TOP PANELS 1 & 2 gliding smoothly from left & right! ---
  const p1 = easeOutBack(remap(comicAge, 0.05, 0.52), 1.15);
  const p2 = easeOutBack(remap(comicAge, 0.24, 0.72), 1.15);

  if (p1 > 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp01(p1 * 1.4);
    ctx.translate(lerp(-240, leftM + halfW / 2, p1), 495);
    ctx.fillStyle = '#CFEAF5';
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-halfW / 2, -210, halfW, 420, 16);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(halfW / 2 - 80, -210, 90, 420);
    drawWoodpecker(ctx, {
      x: 18,
      y: 20,
      scale: 1.25,
      t: localT,
      facing: 1,
      verticalPerch: true,
      peckPhase: localT < dur - 0.65 ? localT * 18 : 0, // settles calmly during closing hold!
    });
    ctx.restore();
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(-halfW / 2 + 14, -196, 178, 48);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `900 26px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('1. 20 / SN', -halfW / 2 + 103, -163);
    ctx.restore();
  }

  if (p2 > 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp01(p2 * 1.4);
    ctx.translate(lerp(VIDEO_WIDTH + 240, leftM + halfW + gap + halfW / 2, p2), 495);
    ctx.fillStyle = PALETTE.chalkboard;
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-halfW / 2, -210, halfW, 420, 16);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PALETTE.coralLight;
    ctx.lineWidth = 6;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(-165, -20);
    ctx.lineTo(165, -20);
    ctx.stroke();
    ctx.setLineDash([]);
    drawBrainIcon(ctx, 0, 68, 0.72, PALETTE.turquoiseLight);
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 30px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('~2 g · GÜVENLİ ✓', 0, 162);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(-halfW / 2 + 14, -196, 185, 48);
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 24px ${FONT_MONO}`;
    ctx.fillText('2. ÖLÇEK', -halfW / 2 + 106, -163);
    ctx.restore();
  }

  // Gentle closing golden sheen & calm vignette settle in the final 0.55s!
  const endRemain = Math.max(0, dur - localT);
  const settleDark = endRemain < 0.45 ? (1 - endRemain / 0.45) * 0.24 : 0;
  drawVignette(ctx, 0.24 + settleDark);
  if (settleDark > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(16, 30, 27, ${settleDark})`;
    ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Whip-Pan Motion Blur Helper
// ---------------------------------------------------------------------------
function drawWhipPanOverlay(ctx: CanvasRenderingContext2D, intensity: number) {
  if (intensity <= 0.01) return;
  const w = ctx.canvas.width || VIDEO_WIDTH;
  const h = ctx.canvas.height || VIDEO_HEIGHT;
  ctx.save();
  ctx.globalAlpha = intensity * 0.62;
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, 'rgba(38, 75, 58, 0.5)');
  g.addColorStop(0.5, 'rgba(246, 236, 216, 0.72)');
  g.addColorStop(1, 'rgba(20, 184, 196, 0.45)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 10;
  for (let y = 140; y < h - 140; y += 150) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Master Deterministic Complete-Frame Renderer: renderFrame(ctx, t, state)
// ---------------------------------------------------------------------------
export function renderFrame(
  ctx: CanvasRenderingContext2D,
  t: number,
  state: RenderState
) {
  const safeT = Math.max(0, t);
  const { shot, localT } = getShotAt(state.shots, safeT);
  const dur = Math.max(0.01, shot.end - shot.start);
  const w = ctx.canvas.width || VIDEO_WIDTH;
  const h = ctx.canvas.height || VIDEO_HEIGHT;

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Whip-pans ONLY on real location/chapter shifts (Episodes 1–4)
  let whipOffset = 0;
  let whipBlur = 0;
  if (
    (shot.kind === 'chalkboard_hammer_lab' ||
      shot.kind === 'beetle_two_chambers' ||
      shot.kind === 'jelly_cell_reset' ||
      shot.kind === 'mirror_flip_habit' ||
      shot.kind === 'bio_thermal_engine' ||
      shot.kind === 'bio_color_vision' ||
      shot.kind === 'bio_energy_strategy') &&
    localT < 0.16
  ) {
    const p = 1 - easeOutCubic(localT / 0.16);
    whipOffset = p * 520;
    whipBlur = p;
  } else if (
    (shot.kind === 'trunk_hammer' ||
      shot.kind === 'beetle_curious_question' ||
      shot.kind === 'jelly_scale_mediterranean') &&
    dur - localT < 0.14
  ) {
    const p = easeInOutCubic(1 - (dur - localT) / 0.14);
    whipOffset = -p * 420;
    whipBlur = p;
  } else if (
    (shot.kind === 'woodland_opinion' ||
      shot.kind === 'beetle_mediterranean_opinion' ||
      shot.kind === 'jelly_akdeniz_opinion' ||
      shot.kind === 'mirror_rear_camera' ||
      shot.kind === 'bio_stress_brain' ||
      shot.kind === 'bio_tears_chemistry' ||
      shot.kind === 'bio_closing_harmony') &&
    localT < 0.16
  ) {
    const p = 1 - easeOutCubic(localT / 0.16);
    whipOffset = -p * 520;
    whipBlur = p;
  } else if (
    (shot.kind === 'pressure_chart_board' ||
      shot.kind === 'beetle_pulsed_jet' ||
      shot.kind === 'jelly_fish_caveat') &&
    dur - localT < 0.14
  ) {
    const p = easeInOutCubic(1 - (dur - localT) / 0.14);
    whipOffset = p * 420;
    whipBlur = p;
  }

  if (whipOffset !== 0) {
    ctx.translate(whipOffset, 0);
  }

  if (
    !renderSozShot(ctx, shot, localT, dur, state) &&
    !renderLightningShot(ctx, shot, localT, dur, state) &&
    !renderEarwormShot(ctx, shot, localT, dur, state) &&
    !renderTeaShot(ctx, shot, localT, dur, state) &&
    !renderSinanShot(ctx, shot, localT, dur, state) &&
    !renderVoiceShot(ctx, shot, localT, dur, state) &&
    !renderHypnicShot(ctx, shot, localT, dur, state) &&
    !renderBadgerShot(ctx, shot, localT, dur, state) &&
    !renderOilfireShot(ctx, shot, localT, dur, state) &&
    !renderMirrorShot(ctx, shot, localT, dur, state) &&
    !renderBiologyShot(ctx, shot, localT, dur, state) &&
    !renderBeetleShot(ctx, shot, localT, dur, state) &&
    !renderJellyfishShot(ctx, shot, localT, dur, state)
  ) {
    switch (shot.kind) {
      case 'versus_myth':
        renderShot1VersusMyth(ctx, localT, dur, state);
        break;
      case 'trunk_hammer':
        renderShot2TrunkHammer(ctx, localT, dur);
        break;
      case 'chalkboard_hammer_lab':
        renderShot3ChalkboardHammer(ctx, localT, dur, state);
        break;
      case 'skull_impact_xray':
        renderShot4SkullXray(ctx, localT, dur);
        break;
      case 'brain_scale_balance':
        renderShot5BrainScale(ctx, localT, dur);
        break;
      case 'pressure_chart_board':
        renderShot6PressureChart(ctx, localT, dur, state);
        break;
      case 'woodland_opinion':
        renderShot7WoodlandOpinion(ctx, localT, dur, state);
        break;
      case 'comic_panel_finale':
        renderShot8ComicFinale(ctx, localT, dur, state);
        break;
    }
  }

  ctx.restore();

  if (whipBlur > 0.02) {
    drawWhipPanOverlay(ctx, whipBlur);
  }

  drawWatermark(ctx, state.watermarkText, state.showWatermark);

  if (state.showSafeArea && !state.isExporting) {
    drawSafeAreaOverlay(ctx);
  }
}
