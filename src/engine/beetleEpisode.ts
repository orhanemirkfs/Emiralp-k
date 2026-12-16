import { PALETTE, ShotSpec, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';
import {
  clamp01,
  drawBombardierBeetle,
  drawCachedSet,
  drawChar,
  drawFittedText,
  drawLocationTag,
  drawLowerThird,
  drawPopLabel,
  drawRubberStamp,
  drawSignatureNote,
  drawThoughtBubble,
  drawTreeFrog,
  drawVignette,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  FONT_DISPLAY,
  FONT_HAND,
  FONT_MONO,
  lerp,
  remap,
} from './drawingHelpers';
import type { RenderState } from './animationEngine';

function dampedShake(age: number, amp = 16, dur = 0.34): { dx: number; dy: number } {
  if (age < 0 || age > dur) return { dx: 0, dy: 0 };
  const decay = Math.pow(1 - age / dur, 2);
  return {
    dx: Math.sin(age * 68) * amp * decay,
    dy: Math.cos(age * 54) * amp * 0.7 * decay,
  };
}

// ---------------------------------------------------------------------------
// SHOT 1: Forest Floor Ambush — Frog Attacks, Beetle Fires 100°C Boiling Jet!
// ---------------------------------------------------------------------------
function renderBeetleShot1Hook(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const sprayT = dur * 0.44;
  const sprayAge = localT - sprayT;
  const shake = dampedShake(sprayAge, 20, 0.42);
  const camZoom = lerp(1.0, 1.07, easeInOutCubic(remap(localT, 0, dur)));

  drawCachedSet(ctx, 'forest_floor', shake.dx, shake.dy, camZoom);

  ctx.save();
  ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT / 2);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-VIDEO_WIDTH / 2 - shake.dx, -VIDEO_HEIGHT / 2 - shake.dy);

  // Beetle walks onto mossy stone, then aims rear nozzle & fires 100°C boiling jet!
  const walkP = easeOutCubic(remap(localT, 0, sprayT * 0.7));
  const beetleX = lerp(220, 325, walkP);
  const aimP = easeOutCubic(remap(localT, sprayT - 0.35, sprayT));
  const sprayIntensity =
    sprayAge >= 0 ? easeOutCubic(remap(sprayAge, 0, 0.2)) * (1 - remap(sprayAge, 2.2, 3.0) * 0.25) : 0;

  drawBombardierBeetle(ctx, {
    x: beetleX,
    y: 1320,
    scale: 1.55,
    t: localT,
    facing: -1, // head left, rear nozzle aimed right toward frog!
    walkSpeed: localT < sprayT * 0.75 ? 9 : 0,
    abdomenLift: aimP,
    sprayIntensity,
  });

  // Frog leaps in from right, shoots tongue, then recoils backward from the 100°C jet!
  const frogApproach = easeOutCubic(remap(localT, 0.25, sprayT - 0.1));
  const frogRecoil = sprayAge >= 0 ? easeOutCubic(remap(sprayAge, 0.08, 0.75)) : 0;
  const frogX = lerp(960, 725, frogApproach) + frogRecoil * 165;
  const frogY = 1325 - Math.sin(frogRecoil * Math.PI) * 145;
  const frogState =
    sprayAge >= 0.05
      ? 'recoiling'
      : localT > sprayT - 0.45
      ? 'tongue'
      : localT < 0.7
      ? 'leap'
      : 'crouch';

  drawTreeFrog(ctx, {
    x: frogX,
    y: frogY,
    scale: 1.38,
    t: localT,
    facing: -1,
    state: frogState,
    tongueLen: frogState === 'tongue' ? easeOutCubic(remap(localT, sprayT - 0.45, sprayT - 0.12)) : 0,
  });

  ctx.restore();

  drawLocationTag(ctx, 'ORMAN ZEMİNİ · DOĞAL SAVUNMA', localT, 254);

  if (sprayAge >= -0.08) {
    drawPopLabel(ctx, '100°C KAYNAR SPREY!', 470, 485, sprayAge + 0.08, {
      fill: PALETTE.amber,
      size: 64,
      maxW: 780,
    });
  }

  drawVignette(ctx, 0.3);
}

// ---------------------------------------------------------------------------
// SHOT 2: Specimen Table Hero Card — "Adı bombardıman böceği."
// ---------------------------------------------------------------------------
function renderBeetleShot2Specimen(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const camZoom = lerp(1.0, 1.06, easeInOutCubic(remap(localT, 0, dur)));
  drawCachedSet(ctx, 'specimen_table', 0, 0, camZoom);

  // Subtle amber spotlight circle behind specimen
  ctx.save();
  ctx.fillStyle = 'rgba(244, 184, 58, 0.22)';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(475, 860, 275, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Large hero cel-shaded Bombardier Beetle
  const pop = easeOutBack(remap(localT, 0, 0.4), 1.35);
  drawBombardierBeetle(ctx, {
    x: 475,
    y: 905,
    scale: 2.85 * pop,
    t: localT,
    facing: 1,
    abdomenLift: 0.28 + Math.sin(localT * 3.2) * 0.08,
    sprayIntensity: 0,
  });

  drawRubberStamp(ctx, '100°C KİMYA', 475, 435, localT - 0.18, {
    width: 470,
    height: 116,
    angle: -0.07,
    color: PALETTE.coral,
  });

  drawLowerThird(
    ctx,
    'Bombardıman Böceği',
    'Brachinus · 100°C Kaynar Savunma',
    localT - 0.06,
    1335
  );

  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 3: Curious Close-Up — "Peki kendi içi neden yanmıyor?"
// ---------------------------------------------------------------------------
function renderBeetleShot3Question(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const camX = lerp(-12, 16, easeInOutCubic(remap(localT, 0, dur)));
  drawCachedSet(ctx, 'blurred_hill', camX, 0, 1.04);

  // oriwood (with completed swoosh-free round head!) bottom-left in thinking pose
  const enterP = easeOutCubic(remap(localT, 0, 0.45));
  drawChar(ctx, {
    x: lerp(215, 290, enterP),
    y: 1565,
    scale: 1.24,
    t: localT,
    face: 0.42,
    pose: 'think',
    emotion: 'thinking',
    imageHead: true,
    headCanvas: state.headCanvas,
    showMissingPlaceholder: !state.isExporting,
  });

  // Hand-drawn thought bubble safely placed upper-right (completely clear of oriwood's head!)
  drawThoughtBubble(ctx, 595, 595, 380, 930, localT - 0.12, (bctx) => {
    // Mini thermometer + flame + big coral question mark inside bubble
    bctx.fillStyle = PALETTE.coral;
    bctx.strokeStyle = PALETTE.ink;
    bctx.lineWidth = 6;
    bctx.beginPath();
    bctx.arc(-85, 18, 34, 0, Math.PI * 2);
    bctx.fill();
    bctx.stroke();

    bctx.fillStyle = PALETTE.amber;
    bctx.beginPath();
    bctx.roundRect(-99, -76, 28, 86, 12);
    bctx.fill();
    bctx.stroke();

    drawFittedText(
      bctx,
      '100°C?',
      58,
      -12,
      230,
      '900 italic',
      64,
      FONT_HAND,
      PALETTE.coral,
      { color: PALETTE.ink, width: 10 },
      'center',
      1
    );
    bctx.fillStyle = PALETTE.cobalt;
    bctx.font = `900 26px ${FONT_DISPLAY}`;
    bctx.textAlign = 'center';
    bctx.fillText('NEDEN YANMIYOR?', 52, 54);
  });

  drawPopLabel(ctx, 'KENDİ İÇİ NEDEN YANMIYOR?', 475, 330, localT - 0.25, {
    fill: PALETTE.amber,
    size: 50,
    maxW: 780,
  });

  drawVignette(ctx, 0.28);
}

// ---------------------------------------------------------------------------
// SHOT 4: Blueprint Cutaway — Two Separate Sealed Chambers (H₂O₂ & Hidrokinon)
// ---------------------------------------------------------------------------
function renderBeetleShot4TwoChambers(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const camZoom = lerp(1.0, 1.04, easeInOutCubic(remap(localT, 0, dur)));
  drawCachedSet(ctx, 'blueprint', 0, 0, camZoom);

  drawLocationTag(ctx, 'TEKNİK KESİT · İKİ AYRI ODA', localT, 256);

  drawPopLabel(ctx, '2 AYRI GÜVENLİ ODA!', 475, 395, localT - 0.1, {
    fill: PALETTE.amber,
    size: 56,
    maxW: 760,
  });

  // Outer cutaway beetle abdomen silhouette on blueprint
  ctx.save();
  ctx.translate(475, 935);
  ctx.fillStyle = 'rgba(247, 248, 250, 0.08)';
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 0, 365, 290, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Chamber 1 (Left): Hidrojen Peroksit (H2O2) — glowing turquoise fluid!
  const ch1P = easeOutBack(remap(localT, 0.15, 0.72), 1.3);
  ctx.save();
  ctx.translate(-158, -32);
  ctx.scale(ch1P, ch1P);
  ctx.fillStyle = PALETTE.turquoise;
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-128, -110, 256, 220, 44);
  ctx.fill();
  ctx.stroke();

  // Gentle slosh wave inside Chamber 1
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, -56 + Math.sin(localT * 4) * 6, 98, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `900 54px ${FONT_MONO}`;
  ctx.fillText('H₂O₂', 0, -8);
  ctx.fillStyle = PALETTE.white;
  ctx.font = `900 22px ${FONT_DISPLAY}`;
  ctx.fillText('HİDROJEN', 0, 48);
  ctx.fillText('PEROKSİT', 0, 74);
  ctx.restore();

  // Chamber 2 (Right): Hidrokinon — warm amber fluid!
  const ch2P = easeOutBack(remap(localT, 0.55, 1.18), 1.3);
  ctx.save();
  ctx.translate(158, -32);
  ctx.scale(ch2P, ch2P);
  ctx.fillStyle = PALETTE.amber;
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-128, -110, 256, 220, 44);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, -56 + Math.cos(localT * 3.8) * 6, 98, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `900 44px ${FONT_MONO}`;
  ctx.fillText('C₆H₆O₂', 0, -8);
  ctx.font = `900 24px ${FONT_DISPLAY}`;
  ctx.fillText('HİDROKİNON', 0, 56);
  ctx.restore();

  // Sealed Brass Divider Valve between the two chambers (keeps beetle safe!)
  ctx.fillStyle = PALETTE.coral;
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-24, -142, 48, 224, 14);
  ctx.fill();
  ctx.stroke();

  // Locked badge on divider
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(0, -30, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `900 22px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AYRI', 0, -29);

  // Empty 3rd chamber outlined below waiting for danger!
  ctx.strokeStyle = 'rgba(247, 248, 250, 0.55)';
  ctx.lineWidth = 5;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.roundRect(-145, 118, 290, 118, 36);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(247, 248, 250, 0.8)';
  ctx.font = `800 24px ${FONT_MONO}`;
  ctx.fillText('3. REAKSİYON ODASI (BOŞ)', 0, 178);

  ctx.restore();

  // Bottom readout bar
  ctx.save();
  ctx.translate(475, 1385);
  ctx.fillStyle = 'rgba(18, 28, 39, 0.9)';
  ctx.strokeStyle = PALETTE.turquoiseLight;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-345, -44, 690, 88, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.white;
  ctx.font = `900 28px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AYRI DURDUKÇA TAMAMEN GÜVENLİ', 0, 2);
  ctx.restore();

  drawVignette(ctx, 0.26);
}

// ---------------------------------------------------------------------------
// SHOT 5: 3rd Reaction Chamber — Valves Open, Mixing & Instant 100°C Boiling!
// ---------------------------------------------------------------------------
function renderBeetleShot5Reaction(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number
) {
  const boilT = dur * 0.42;
  const boilAge = localT - boilT;
  const shake = dampedShake(boilAge, 16, 0.45);
  drawCachedSet(ctx, 'blueprint', shake.dx, shake.dy, 1.05);

  ctx.save();
  ctx.translate(shake.dx, shake.dy);

  drawLocationTag(ctx, 'TEHLİKE ANI · 3. ODA', localT, 256);

  // Valve opening progress & liquid mix progress
  const valveP = easeOutCubic(remap(localT, 0.12, boilT * 0.72));
  const mixP = easeOutCubic(remap(localT, boilT * 0.5, boilT + 0.55));
  const tempVal = Math.round(lerp(22, 100, easeOutCubic(remap(localT, boilT * 0.4, boilT + 0.75))));

  // Left & Right upper feed pipes pouring into 3rd chamber!
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 8;

  // Turquoise stream from left
  ctx.fillStyle = PALETTE.turquoise;
  ctx.beginPath();
  ctx.roundRect(140, 495, 220, 120, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `900 34px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H₂O₂', 250, 555);

  // Amber stream from right
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.roundRect(590, 495, 220, 120, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('C₆H₆O₂', 700, 555);

  // Pouring liquid streams through opened valves into central 3rd chamber
  if (valveP > 0.05) {
    ctx.strokeStyle = PALETTE.turquoiseLight;
    ctx.lineWidth = 26 * valveP;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(280, 622);
    ctx.quadraticCurveTo(340, 745, 420, 825);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.moveTo(670, 622);
    ctx.quadraticCurveTo(610, 745, 530, 825);
    ctx.stroke();
  }

  // Central Armored 3rd Reaction Chamber glowing hot coral-orange!
  ctx.save();
  ctx.translate(475, 965);
  const pulse = boilAge >= 0 ? 1 + Math.sin(boilAge * 26) * 0.025 : 1;
  ctx.scale(pulse, pulse);

  const chGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, 230);
  chGrad.addColorStop(0, mixP > 0.3 ? '#FFF3C4' : '#3C6E9F');
  chGrad.addColorStop(0.55, mixP > 0.3 ? PALETTE.amber : '#215B9E');
  chGrad.addColorStop(1, mixP > 0.3 ? PALETTE.coral : '#123663');
  ctx.fillStyle = chGrad;
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 205, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Boiling reaction bubbles inside 3rd chamber!
  if (mixP > 0.2) {
    for (let i = 0; i < 9; i++) {
      const bf = (localT * 2.8 + i * 0.19) % 1;
      const bx = Math.sin(i * 2.3) * 115;
      const by = lerp(110, -110, bf);
      const br = 10 + (i % 3) * 8;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 92px ${FONT_MONO}`;
  ctx.lineWidth = 12;
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeText(`${tempVal}°C`, 0, -6);
  ctx.fillStyle = PALETTE.white;
  ctx.fillText(`${tempVal}°C`, 0, -6);

  ctx.font = `900 26px ${FONT_DISPLAY}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('ANINDA KAYNAMA!', 0, 64);
  ctx.restore();

  drawPopLabel(
    ctx,
    boilAge >= 0 ? 'ANINDA 100°C!' : 'KAPAKLAR AÇILIYOR!',
    475,
    380,
    localT,
    {
      fill: boilAge >= 0 ? PALETTE.coralLight : PALETTE.turquoiseLight,
      size: 58,
      maxW: 760,
    }
  );

  // Bottom readout bar
  ctx.save();
  ctx.translate(475, 1380);
  ctx.fillStyle = 'rgba(18, 28, 39, 0.9)';
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-340, -44, 680, 88, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ZIRHLI 3. ODA  ·  BASINÇLI PATLAMA', 0, 2);
  ctx.restore();

  ctx.restore();
  drawVignette(ctx, 0.28);
}

// ---------------------------------------------------------------------------
// SHOT 6: High-Speed Pulsed Jet — "~500 ATIŞ / SN" + Frog Retreats!
// ---------------------------------------------------------------------------
function renderBeetleShot6PulsedJet(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const pulseWave = Math.pow(Math.max(0, Math.sin(localT * 32)), 3);
  const joltX = pulseWave * 7;
  const joltY = Math.cos(localT * 48) * pulseWave * 4;
  drawCachedSet(ctx, 'forest_floor', joltX, joltY, 1.04);

  ctx.save();
  ctx.translate(joltX, joltY);

  // Beetle firing rapid pulsed bursts!
  drawBombardierBeetle(ctx, {
    x: 420,
    y: 1295,
    scale: 1.55,
    t: localT,
    facing: -1,
    abdomenLift: 0.95,
    sprayIntensity: 0.65 + pulseWave * 0.45,
  });

  // Frog leaping away to right edge!
  const fleeP = easeOutCubic(remap(localT, 0.2, dur * 0.85));
  drawTreeFrog(ctx, {
    x: lerp(790, 1180, fleeP),
    y: 1245 - Math.sin(fleeP * Math.PI) * 190,
    scale: 1.25,
    t: localT,
    facing: 1,
    state: 'leap',
  });

  ctx.restore();

  // oriwood bottom-left pointing up at the pulsed counter (completely clear of text!)
  drawChar(ctx, {
    x: 175,
    y: 1550,
    scale: 0.82,
    t: localT,
    face: 0.5,
    pose: 'point',
    emotion: 'excited',
    imageHead: true,
    headCanvas: state.headCanvas,
    showMissingPlaceholder: !state.isExporting,
  });

  drawLocationTag(ctx, 'KESİK ATIŞ MEKANİZMASI', localT, 256);

  // Rolling ~500 ATIŞ / SN counter card (high-contrast dark box inside safe area)
  const countVal = Math.round(lerp(0, 500, easeOutCubic(remap(localT, 0.05, dur * 0.55))));
  ctx.save();
  ctx.translate(470, 520);
  ctx.fillStyle = 'rgba(20, 25, 31, 0.88)';
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-275, -108, 550, 216, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 100px ${FONT_MONO}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(`~${countVal}`, 0, -24);

  ctx.font = `900 30px ${FONT_DISPLAY}`;
  ctx.fillStyle = PALETTE.white;
  ctx.fillText('KESİK ATIŞ / SANİYE', 0, 56);
  ctx.restore();

  drawVignette(ctx, 0.3);
}

// ---------------------------------------------------------------------------
// SHOT 7: Sunlit Mediterranean Coast + "Öğrenci Saha Defteri · Benim Yorumum"
// ---------------------------------------------------------------------------
function renderBeetleShot7Opinion(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const camX = lerp(-18, 16, easeInOutCubic(remap(localT, 0, dur)));
  drawCachedSet(ctx, 'mediterranean_hill', camX, 0, 1.03);

  // Calm Bombardier Beetle resting proudly on the coastal sand trail
  drawBombardierBeetle(ctx, {
    x: 695,
    y: 1455,
    scale: 1.55,
    t: localT,
    facing: -1,
    abdomenLift: 0.12,
    sprayIntensity: 0,
  });

  // oriwood walks in smoothly, performs signature cap-tap, then gestures openly!
  const walkEnd = 1.05;
  const walkP = easeOutCubic(remap(localT, 0, walkEnd));
  const charX = lerp(-110, 275, walkP);
  const isWalking = localT < walkEnd;
  const isTipHat = localT >= walkEnd && localT < walkEnd + 1.05;

  drawChar(ctx, {
    x: charX,
    y: 1505,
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
    'Doğanın kendi döngüsündeki ekosistem savunma stratejilerinin harika bir örneği.',
    localT - 0.45,
    272
  );

  drawVignette(ctx, 0.24);
}

// ---------------------------------------------------------------------------
// SHOT 8: Smooth Continuous Pull-Back into 3-Panel Comic Strip Freeze!
// (Same upgraded non-abrupt ending + closing hold as Episode 2!)
// ---------------------------------------------------------------------------
function renderBeetleShot8ComicFinale(
  ctx: CanvasRenderingContext2D,
  localT: number,
  dur: number,
  state: RenderState
) {
  const pullP = easeInOutCubic(remap(localT, 0.85, 1.48));
  const comicAge = Math.max(0, localT - 1.12);

  // Deep pine-slate desk revealed smoothly behind the pulling-back paper!
  ctx.fillStyle = PALETTE.nightBg;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  const leftM = 62;
  const fullW = 836;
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

  // Warm comic sunburst rays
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

  // Beat A (tiny beetle standing strong with golden shield) fades out cleanly during pull-back!
  const beatAAlpha = 1 - easeOutCubic(remap(localT, 0.85, 1.32));
  if (beatAAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = beatAAlpha;
    drawBombardierBeetle(ctx, {
      x: 0,
      y: 75,
      scale: 2.35,
      t: localT,
      facing: 1,
      abdomenLift: 0.22,
      sprayIntensity: 0,
    });
    drawPopLabel(ctx, 'KÜÇÜK AMA GÜÇLÜ!', -10, -290, localT, {
      fill: PALETTE.cobalt,
      size: 62,
      maxW: 760,
    });
    ctx.restore();
  }

  // Beat B inside Panel 3: oriwood + Bold Comic Payoff Card
  const beatBAlpha = easeOutCubic(remap(localT, 1.08, 1.56));
  if (beatBAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = beatBAlpha;

    const charRise = easeOutCubic(remap(localT, 1.12, 1.66));
    drawChar(ctx, {
      x: -205,
      y: lerp(475, 375, charRise),
      scale: 1.06,
      t: localT,
      face: 0.4,
      pose: localT > 2.0 ? 'tiphat' : 'confident',
      emotion: 'confident',
      imageHead: true,
      headCanvas: state.headCanvas,
      showMissingPlaceholder: !state.isExporting,
    });

    const bannerPop = easeOutBack(remap(localT, 1.28, 1.82), 1.25);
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
      'KÜÇÜK AMA SAVUNMASIZ DEĞİL!',
      0,
      -42,
      410,
      '900 italic',
      44,
      FONT_HAND,
      PALETTE.amber,
      undefined,
      'center',
      2
    );
    drawFittedText(
      ctx,
      'Doğanın kusursuz kimya dengesi.',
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
    drawBombardierBeetle(ctx, {
      x: -25,
      y: 78,
      scale: 1.45,
      t: localT,
      facing: -1,
      abdomenLift: 0.7,
      sprayIntensity: localT < dur - 0.65 ? 0.85 : 0.2,
    });
    ctx.restore();
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(-halfW / 2 + 14, -196, 198, 48);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `900 24px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('1. 100°C JET', -halfW / 2 + 113, -163);
    ctx.restore();
  }

  if (p2 > 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp01(p2 * 1.4);
    ctx.translate(lerp(VIDEO_WIDTH + 240, leftM + halfW + gap + halfW / 2, p2), 495);
    ctx.fillStyle = PALETTE.cobaltDark;
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-halfW / 2, -210, halfW, 420, 16);
    ctx.fill();
    ctx.stroke();
    // Mini 2 chambers graphic inside Panel 2
    ctx.fillStyle = PALETTE.turquoise;
    ctx.beginPath();
    ctx.roundRect(-145, -45, 125, 130, 22);
    ctx.fill();
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.roundRect(20, -45, 125, 130, 22);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `900 28px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H₂O₂', -82, 20);
    ctx.fillText('C₆H₆O₂', 82, 20);
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 28px ${FONT_DISPLAY}`;
    ctx.fillText('2 AYRI ODA · GÜVENLİ ✓', 0, 150);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(-halfW / 2 + 14, -196, 198, 48);
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.font = `900 24px ${FONT_MONO}`;
    ctx.fillText('2. KİMYA', -halfW / 2 + 113, -163);
    ctx.restore();
  }

  // Gentle closing golden sheen & calm vignette settle in the final 0.48s hold!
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

export function renderBeetleShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  dur: number,
  state: RenderState
): boolean {
  switch (shot.kind) {
    case 'beetle_spray_hook':
      renderBeetleShot1Hook(ctx, localT, dur);
      return true;
    case 'beetle_specimen_card':
      renderBeetleShot2Specimen(ctx, localT, dur);
      return true;
    case 'beetle_curious_question':
      renderBeetleShot3Question(ctx, localT, dur, state);
      return true;
    case 'beetle_two_chambers':
      renderBeetleShot4TwoChambers(ctx, localT, dur);
      return true;
    case 'beetle_reaction_chamber':
      renderBeetleShot5Reaction(ctx, localT, dur);
      return true;
    case 'beetle_pulsed_jet':
      renderBeetleShot6PulsedJet(ctx, localT, dur, state);
      return true;
    case 'beetle_mediterranean_opinion':
      renderBeetleShot7Opinion(ctx, localT, dur, state);
      return true;
    case 'beetle_comic_finale':
      renderBeetleShot8ComicFinale(ctx, localT, dur, state);
      return true;
    default:
      return false;
  }
}
