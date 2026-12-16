import { RenderState } from './animationEngine';
import {
  clamp01,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  FONT_DISPLAY,
  lerp,
  remap,
} from './drawingHelpers';
import { ShotSpec, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';

const S = {
  nightTop: '#212242',
  nightMid: '#313058',
  nightBot: '#3E3C66',
  dayTop: '#BAC1D4',
  dayMid: '#CDD2E0',
  dayBot: '#DCE0EB',
  snowGroundNight: '#DFE3EE',
  snowGroundDay: '#E5E8F1',
  snowFootprint: '#C7CDDC',
  houseNightA: '#474368',
  houseNightB: '#534E76',
  houseNightC: '#413D60',
  roofNight: '#4B3A54',
  houseDayA: '#9D8CA5',
  houseDayB: '#B29AA9',
  houseDayC: '#C5B0B2',
  roofDay: '#896671',
  winLit: '#FCE48B',
  winLitGlow: 'rgba(252, 228, 139, 0.24)',
  winDark: '#333150',
  winDay: '#92B4C8',
  lampPost: '#38344B',
  lampGlow: '#FCE68E',
  ink: '#242131',
  skin: '#F3C8A4',
  skinOld: '#EBC2A0',
  robePurple: '#6E5A9E',
  robePurpleDark: '#55447E',
  robeTrim: '#EFE9DE',
  gold: '#E4C15A',
  goldCaption: '#F7C948',
  tunicOld: '#D1C7B7',
  tunicPatch: '#A89D8C',
  coatRed: '#8F2D3A',
  coatRedDark: '#6E202B',
  coatFur: '#F2EBE0',
  palaceWall: '#F4E9CF',
  palaceArch: '#DFD2B4',
  palaceDado: '#B9CBD9',
  palaceDadoRing: '#6C8094',
  carpet: '#C75856',
  carpetEdge: '#A54341',
  sofa: '#8C9CBD',
  sofaDark: '#7484A6',
  wood: '#865A38',
  woodDark: '#603E24',
  notePaper: '#F6F0DF',
  noteLine: '#8D8677',
} as const;

interface CaptionCue {
  start: number;
  end: number;
  text: string;
  highlight: string;
}

const CAPTION_CUES: CaptionCue[] = [
  {
    start: 0.05,
    end: 1.95,
    text: 'İnanın bu videoyu izledikten sonra',
    highlight: 'bu videoyu',
  },
  {
    start: 1.95,
    end: 3.95,
    text: 'bir daha hayata eskisi gibi bakamayacaksınız.',
    highlight: 'eskisi gibi',
  },
  {
    start: 4.05,
    end: 5.8,
    text: 'Bir milyarder sokağa çıkmış,',
    highlight: 'milyarder',
  },
  {
    start: 5.8,
    end: 7.55,
    text: 'soğuk bir gecede yürürken',
    highlight: 'soğuk bir gecede',
  },
  {
    start: 7.55,
    end: 9.25,
    text: 'yaşlı bir adamla karşılaşıyor.',
    highlight: 'yaşlı bir adamla',
  },
  {
    start: 9.3,
    end: 12.6,
    text: 'Adama diyor ki: "Üstünüzde mont yok, palto yok,',
    highlight: 'mont yok, palto yok',
  },
  {
    start: 12.6,
    end: 14.85,
    text: 'bu soğuk havada üşümüyor musunuz?"',
    highlight: 'soğuk havada',
  },
  {
    start: 14.9,
    end: 18.15,
    text: 'Adam da diyor ki: "Ben bu duruma alıştım, böyle bir isteğim yok."',
    highlight: 'alıştım',
  },
  {
    start: 18.25,
    end: 21.3,
    text: '"Dur ama, evde çok güzel bir montum var,',
    highlight: 'montum var',
  },
  {
    start: 21.3,
    end: 24.35,
    text: 'onu sana getireyim, giyince daha sıcak hissedersin."',
    highlight: 'sıcak hissedersin',
  },
  {
    start: 24.45,
    end: 26.45,
    text: 'Adam evine gidiyor fakat evin telaşesine dalıyor',
    highlight: 'telaşesine',
  },
  {
    start: 26.45,
    end: 28.75,
    text: 've unutuyor o zavallı adama mont götürmeyi.',
    highlight: 'unutuyor',
  },
  {
    start: 28.85,
    end: 31.1,
    text: 'Sabah bir uyanıyor: "Eyvah, ben bu adama mont götürecektim!"',
    highlight: 'Eyvah',
  },
  {
    start: 31.1,
    end: 34.35,
    text: 'Hemen montu alıyor, acele acele dışarıya çıkıyor.',
    highlight: 'acele acele',
  },
  {
    start: 34.45,
    end: 36.85,
    text: 'Bir bakıyor adam yerde hareketsiz bir şekilde yatıyor.',
    highlight: 'hareketsiz',
  },
  {
    start: 36.85,
    end: 38.75,
    text: 'Üstünde de bir not...',
    highlight: 'bir not',
  },
  {
    start: 38.85,
    end: 42.0,
    text: '"Sıcak giysilerim olmadığında soğuklarla savaşacak gücüm vardı.',
    highlight: 'savaşacak gücüm',
  },
  {
    start: 42.0,
    end: 44.45,
    text: 'Ama siz bana söz verdiğinizde o söze bağlandım',
    highlight: 'söz verdiğinizde',
  },
  {
    start: 44.45,
    end: 47.55,
    text: 've o montu hep hayalimde kurdum.',
    highlight: 'hayalimde kurdum',
  },
  {
    start: 47.55,
    end: 50.75,
    text: 'Dolayısıyla artık sanırım dayanacak gücüm kalmadı."',
    highlight: 'dayanacak gücüm kalmadı',
  },
  {
    start: 50.85,
    end: 54.45,
    text: 'Sözünüzü eğer tutmayacaksanız, o sözü insanlara vermeyin.',
    highlight: 'tutmayacaksanız',
  },
  {
    start: 54.45,
    end: 56.55,
    text: 'Sizin için bir önem arz etmiyor olabilir,',
    highlight: 'önem arz etmiyor',
  },
  {
    start: 56.55,
    end: 60.2,
    text: 'ama söz verdiğiniz insan için hayati önem arz eden bir söz olabilir o.',
    highlight: 'hayati önem',
  },
];

// Deterministic snowfall particles
function drawSnowfall(
  ctx: CanvasRenderingContext2D,
  globalT: number,
  density = 78,
  alphaScale = 1
) {
  ctx.save();
  for (let i = 0; i < density; i++) {
    const seed = (i * 197.31 + 13.7) % 1000;
    const layer = i % 3; // 0 far, 1 mid, 2 near
    const speed = layer === 0 ? 52 : layer === 1 ? 88 : 132;
    const radius = layer === 0 ? 3.2 : layer === 1 ? 5.2 : 7.4;
    const baseAlpha = (layer === 0 ? 0.35 : layer === 1 ? 0.62 : 0.86) * alphaScale;
    const x0 = ((seed * 37.9) % (VIDEO_WIDTH + 160)) - 80;
    const y0 = (seed * 91.3) % (VIDEO_HEIGHT + 120);
    const y = (y0 + globalT * speed) % (VIDEO_HEIGHT + 120) - 60;
    const drift = Math.sin(globalT * (0.9 + layer * 0.45) + seed) * (16 + layer * 10);
    const x = x0 + drift;

    ctx.fillStyle = `rgba(255, 255, 255, ${baseAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Snowy town street backdrop (night OR crisp winter morning)
function drawStreetBackdrop(
  ctx: CanvasRenderingContext2D,
  mode: 'night' | 'day',
  camX: number,
  camY: number,
  camZoom: number,
  globalT: number
) {
  const isNight = mode === 'night';
  const skyGrad = ctx.createLinearGradient(0, 0, 0, VIDEO_HEIGHT);
  if (isNight) {
    skyGrad.addColorStop(0, S.nightTop);
    skyGrad.addColorStop(0.55, S.nightMid);
    skyGrad.addColorStop(1, S.nightBot);
  } else {
    skyGrad.addColorStop(0, S.dayTop);
    skyGrad.addColorStop(0.6, S.dayMid);
    skyGrad.addColorStop(1, S.dayBot);
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  ctx.save();
  ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.72);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-VIDEO_WIDTH / 2 - camX, -VIDEO_HEIGHT * 0.72 - camY);

  const groundY = 1710;
  const houseW = 300;
  const houseH = 510;
  const roofH = 128;
  const wallTop = groundY - houseH;

  // Row of 7 townhouses extending cleanly beyond viewport edges for smooth panning
  for (let i = -2; i <= 5; i++) {
    const hx = i * houseW - 60;
    const houseFill = isNight
      ? i % 3 === 0
        ? S.houseNightA
        : i % 3 === 1
        ? S.houseNightB
        : S.houseNightC
      : i % 3 === 0
      ? S.houseDayA
      : i % 3 === 1
      ? S.houseDayB
      : S.houseDayC;

    // House body
    ctx.fillStyle = houseFill;
    ctx.fillRect(hx, wallTop, houseW - 8, houseH);
    ctx.strokeStyle = isNight ? 'rgba(26,24,44,0.65)' : 'rgba(72,62,82,0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(hx, wallTop, houseW - 8, houseH);

    // Pitched triangular roof
    ctx.fillStyle = isNight ? S.roofNight : S.roofDay;
    ctx.beginPath();
    ctx.moveTo(hx - 10, wallTop + 2);
    ctx.lineTo(hx + (houseW - 8) / 2, wallTop - roofH);
    ctx.lineTo(hx + houseW + 2, wallTop + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle snow ridge on eaves
    ctx.strokeStyle = 'rgba(244, 247, 255, 0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(hx - 6, wallTop - 2);
    ctx.lineTo(hx + houseW - 2, wallTop - 2);
    ctx.stroke();

    // Upper row of 3 windows
    for (let w = 0; w < 3; w++) {
      const wx = hx + 34 + w * 82;
      const wy = wallTop + 62;
      const litPattern = ((i * 7 + w * 3) & 3) !== 1;
      const lit = isNight && litPattern;
      if (lit) {
        const glow = ctx.createRadialGradient(wx + 28, wy + 52, 8, wx + 28, wy + 52, 110);
        glow.addColorStop(0, S.winLitGlow);
        glow.addColorStop(1, 'rgba(252,228,139,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(wx - 60, wy - 45, 180, 200);
      }
      ctx.fillStyle = lit ? S.winLit : isNight ? S.winDark : S.winDay;
      ctx.beginPath();
      ctx.roundRect(wx, wy, 56, 102, 8);
      ctx.fill();
      if (!isNight) {
        ctx.strokeStyle = 'rgba(65,78,94,0.4)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    // Lower floor door + 1 cozy square window
    const doorX = hx + 36;
    const doorY = groundY - 196;
    ctx.fillStyle = isNight ? '#343050' : '#7F6C7E';
    ctx.beginPath();
    ctx.roundRect(doorX, doorY, 74, 196, [8, 8, 0, 0]);
    ctx.fill();

    const lowWinX = hx + 146;
    const lowWinY = groundY - 220;
    const lowLit = isNight && i % 2 !== 0;
    if (lowLit) {
      const glow = ctx.createRadialGradient(lowWinX + 54, lowWinY + 56, 10, lowWinX + 54, lowWinY + 56, 130);
      glow.addColorStop(0, 'rgba(252, 228, 139, 0.28)');
      glow.addColorStop(1, 'rgba(252, 228, 139, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lowWinX - 70, lowWinY - 70, 250, 250);
    }
    ctx.fillStyle = lowLit ? S.winLit : isNight ? S.winDark : S.winDay;
    ctx.beginPath();
    ctx.roundRect(lowWinX, lowWinY, 108, 112, 8);
    ctx.fill();
  }

  // Low stone step / bench where the elderly man stays (around x = 760..920)
  ctx.fillStyle = isNight ? '#5C5882' : '#A9A2B8';
  ctx.strokeStyle = isNight ? '#353252' : '#766F85';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(700, groundY - 56, 210, 56, 6);
  ctx.fill();
  ctx.stroke();

  // Street Lamp posts (x = 420 and x = 1160)
  const lampXs = [410, 1140];
  for (const lx of lampXs) {
    ctx.strokeStyle = S.lampPost;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx, groundY);
    ctx.lineTo(lx, groundY - 385);
    ctx.lineTo(lx + 42, groundY - 385);
    ctx.stroke();

    const fx = lx + 42;
    const fy = groundY - 360;
    if (isNight) {
      const flicker = 0.94 + Math.sin(globalT * 5.2 + lx) * 0.06;
      const lGlow = ctx.createRadialGradient(fx, fy + 10, 10, fx, fy + 10, 190);
      lGlow.addColorStop(0, `rgba(252, 230, 142, ${(0.42 * flicker).toFixed(3)})`);
      lGlow.addColorStop(1, 'rgba(252, 230, 142, 0)');
      ctx.fillStyle = lGlow;
      ctx.beginPath();
      ctx.arc(fx, fy + 10, 190, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isNight ? S.lampGlow : '#DDE4EF';
    ctx.strokeStyle = S.lampPost;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(fx - 20, fy - 16, 40, 52, 8);
    ctx.fill();
    ctx.stroke();
  }

  // Snowy Ground
  ctx.fillStyle = isNight ? S.snowGroundNight : S.snowGroundDay;
  ctx.fillRect(-500, groundY, VIDEO_WIDTH + 1200, 520);
  ctx.strokeStyle = isNight ? '#BAC2D6' : '#C8CEDE';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-500, groundY);
  ctx.lineTo(VIDEO_WIDTH + 700, groundY);
  ctx.stroke();

  // Subtle snow footprints along the snowy sidewalk
  ctx.fillStyle = S.snowFootprint;
  for (let fx = 110; fx <= 960; fx += 92) {
    ctx.beginPath();
    ctx.ellipse(fx, groundY + 34 + (fx % 184 === 0 ? 8 : -6), 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Palace Hall Interior (Warm Ottoman Archways, Gold Tub, Sofa, Servants, Coat Rack)
function drawPalaceBackdrop(
  ctx: CanvasRenderingContext2D,
  mode: 'night' | 'morning',
  camX: number,
  camZoom: number,
  globalT: number,
  showCoatOnRack: boolean
) {
  ctx.fillStyle = S.palaceWall;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  ctx.save();
  ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.62);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-VIDEO_WIDTH / 2 - camX, -VIDEO_HEIGHT * 0.62);

  const floorY = 1480;

  // 4 Tall Arched Windows across wide hall (x = 90, 420, 750, 1140)
  const archXs = [80, 400, 740, 1120];
  for (let i = 0; i < archXs.length; i++) {
    const ax = archXs[i];
    const aw = 220;
    const ah = 650;
    const ay = 610;

    // Outer stone arch frame
    ctx.fillStyle = S.palaceArch;
    ctx.beginPath();
    ctx.roundRect(ax - 18, ay - 18, aw + 36, ah + 36, [130, 130, 8, 8]);
    ctx.fill();

    // Window pane (center window shows starry night sky when mode === 'night', bright sky when morning!)
    const showNightSky = mode === 'night' && i === 1;
    ctx.fillStyle = showNightSky ? '#27294C' : '#CCE1EC';
    ctx.beginPath();
    ctx.roundRect(ax, ay, aw, ah, [112, 112, 6, 6]);
    ctx.fill();
    ctx.strokeStyle = '#6A657A';
    ctx.lineWidth = 4;
    ctx.stroke();

    if (showNightSky) {
      // Twinkling stars & falling snow seen through palace window
      for (let st = 0; st < 18; st++) {
        const sx = ax + 24 + ((st * 43) % (aw - 48));
        const sy = ay + 60 + (((st * 67 + globalT * 24) % (ah - 90)));
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.beginPath();
        ctx.arc(sx, sy, st % 3 === 0 ? 3.6 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Decorative blue tiled dado rail
  ctx.fillStyle = S.palaceDado;
  ctx.fillRect(-400, floorY - 125, 2600, 82);
  ctx.strokeStyle = S.palaceDadoRing;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-400, floorY - 125);
  ctx.lineTo(2200, floorY - 125);
  ctx.moveTo(-400, floorY - 43);
  ctx.lineTo(2200, floorY - 43);
  ctx.stroke();

  for (let mx = -260; mx <= 2100; mx += 94) {
    ctx.strokeStyle = S.palaceDadoRing;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(mx, floorY - 84, 20, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Plush periwinkle sofa on left (x = 40..360)
  ctx.fillStyle = S.sofaDark;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(20, floorY - 165, 345, 165, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = S.sofa;
  ctx.beginPath();
  ctx.roundRect(44, floorY - 135, 148, 86, 16);
  ctx.roundRect(198, floorY - 135, 148, 86, 16);
  ctx.fill();
  ctx.stroke();

  // Wooden tub filled with golden coins (x = 955)
  const tubX = 955;
  const tubY = floorY - 150;
  // Soft golden glow above coins
  const gGlow = ctx.createRadialGradient(tubX + 75, tubY - 10, 12, tubX + 75, tubY - 10, 130);
  gGlow.addColorStop(0, 'rgba(245, 198, 76, 0.35)');
  gGlow.addColorStop(1, 'rgba(245, 198, 76, 0)');
  ctx.fillStyle = gGlow;
  ctx.beginPath();
  ctx.arc(tubX + 75, tubY - 10, 130, 0, Math.PI * 2);
  ctx.fill();

  // Coins mound
  for (let c = 0; c < 7; c++) {
    ctx.fillStyle = c % 2 === 0 ? '#F2BE3B' : '#E0A122';
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tubX + 26 + c * 17, tubY + 2 - (c % 2) * 8, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = S.wood;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(tubX, tubY, 152, 150, [6, 6, 18, 18]);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = S.woodDark;
  ctx.fillRect(tubX, tubY + 38, 152, 14);
  ctx.fillRect(tubX, tubY + 102, 152, 14);

  // Wooden Coat Rack on right (x = 1340)
  const rackX = 1340;
  ctx.strokeStyle = S.woodDark;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rackX, floorY);
  ctx.lineTo(rackX, floorY - 420);
  ctx.moveTo(rackX - 70, floorY);
  ctx.lineTo(rackX + 70, floorY);
  ctx.moveTo(rackX - 88, floorY - 372);
  ctx.lineTo(rackX + 88, floorY - 372);
  ctx.stroke();

  // Gold finial at top of coat rack
  ctx.fillStyle = S.gold;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(rackX, floorY - 432, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (showCoatOnRack) {
    drawFurCoat(ctx, rackX, floorY - 240, 1.05, 0);
  }

  // Palace Floor + Crimson Carpet Runner
  ctx.fillStyle = '#E8DAB9';
  ctx.fillRect(-400, floorY, 2600, 620);
  ctx.fillStyle = S.carpet;
  ctx.fillRect(-400, floorY + 14, 2600, 128);
  ctx.fillStyle = S.carpetEdge;
  ctx.fillRect(-400, floorY + 14, 2600, 12);
  ctx.fillRect(-400, floorY + 130, 2600, 12);

  ctx.restore();
}

// Crimson-and-cream fur-lined winter coat (used in thought bubble, coat rack, carried, & draped)
function drawFurCoat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  angle = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Main burgundy coat silhouette
  ctx.fillStyle = S.coatRed;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-64, -108);
  ctx.quadraticCurveTo(0, -124, 64, -108);
  ctx.lineTo(86, 108);
  ctx.quadraticCurveTo(0, 120, -86, 108);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream vertical fur lapels & center strip
  ctx.fillStyle = S.coatFur;
  ctx.beginPath();
  ctx.roundRect(-24, -110, 48, 220, 6);
  ctx.fill();
  ctx.stroke();

  // Soft side sleeve edges in cream fur
  ctx.beginPath();
  ctx.moveTo(-64, -106);
  ctx.lineTo(-42, -106);
  ctx.lineTo(-54, 108);
  ctx.lineTo(-84, 106);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(64, -106);
  ctx.lineTo(42, -106);
  ctx.lineTo(54, 108);
  ctx.lineTo(84, 106);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Center coat seam line
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, -106);
  ctx.lineTo(0, 110);
  ctx.stroke();

  ctx.restore();
}

// Flat-vector Billionaire Character (Purple kaftan, white turban with gold band, black beard)
function drawRichMan(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number; // feet baseline
    scale?: number;
    facing?: 1 | -1;
    walkPhase?: number;
    armPose?: 'idle' | 'gesture' | 'holdCoat' | 'shockUp' | 'kneel';
    breathP?: number; // 0..1 cold breath puff
    worried?: boolean;
  }
) {
  const {
    x,
    y,
    scale = 1,
    facing = 1,
    walkPhase = 0,
    armPose = 'idle',
    breathP = 0,
    worried = false,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  const bob = walkPhase !== 0 ? Math.abs(Math.sin(walkPhase)) * -7 : 0;
  const isKneeling = armPose === 'kneel';
  const yShift = isKneeling ? 76 : bob;

  ctx.translate(0, yShift);

  // Subtle shadow under feet
  ctx.fillStyle = 'rgba(20, 22, 36, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, isKneeling ? -72 : 2, isKneeling ? 78 : 48, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isKneeling) {
    // Kneeling purple robe fold
    ctx.fillStyle = S.robePurple;
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-84, -148, 134, 72, 24);
    ctx.fill();
    ctx.stroke();
  } else {
    // Slippers / feet
    const stepA = Math.sin(walkPhase) * 14;
    ctx.fillStyle = '#C9A875';
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-24 - stepA * 0.4, -18, 42, 18, 8);
    ctx.roundRect(-6 + stepA * 0.6, -18, 46, 18, 8);
    ctx.fill();
    ctx.stroke();
  }

  // Tall royal purple kaftan torso
  const robeBot = isKneeling ? -102 : -14;
  ctx.fillStyle = S.robePurple;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-42, -264);
  ctx.lineTo(42, -264);
  ctx.lineTo(54, robeBot);
  ctx.lineTo(-50, robeBot);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream front vertical trim + hem
  ctx.fillStyle = S.robeTrim;
  ctx.fillRect(14, -262, 18, robeBot + 260);
  ctx.strokeRect(14, -262, 18, robeBot + 260);

  if (!isKneeling) {
    ctx.fillRect(-48, robeBot - 16, 100, 16);
    ctx.strokeRect(-48, robeBot - 16, 100, 16);
  }

  // Gold waist sash
  ctx.fillStyle = S.gold;
  ctx.fillRect(-46, -168, 94, 22);
  ctx.strokeRect(-46, -168, 94, 22);

  // Gold buttons down trim
  for (let b = 0; b < 4; b++) {
    ctx.fillStyle = S.gold;
    ctx.beginPath();
    ctx.arc(23, -238 + b * 44, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = S.skin;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(4, -304, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Expressive black beard
  ctx.fillStyle = '#2B2534';
  ctx.beginPath();
  ctx.moveTo(-12, -296);
  ctx.quadraticCurveTo(18, -296, 44, -294);
  ctx.quadraticCurveTo(46, -262, 12, -258);
  ctx.quadraticCurveTo(-18, -260, -14, -288);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eye & brow
  ctx.fillStyle = S.ink;
  ctx.beginPath();
  ctx.arc(24, -310, 4.8, 0, Math.PI * 2);
  ctx.fill();
  if (worried) {
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(14, -322);
    ctx.lineTo(32, -318);
    ctx.stroke();
  }

  // Iconic White Turban (Sarık) with Gold Band
  ctx.fillStyle = '#F7F4EE';
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(2, -352, 54, 34, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Turban wrap curves
  ctx.strokeStyle = 'rgba(36, 33, 49, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-8, -350, 32, -1.2, 0.8);
  ctx.stroke();

  // Gold horizontal turban band
  ctx.fillStyle = S.gold;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-48, -342, 100, 14, 6);
  ctx.fill();
  ctx.stroke();

  // Arm according to pose
  ctx.save();
  ctx.translate(6, -242);
  let armAngle = 0.25 + Math.sin(walkPhase) * 0.28;
  if (armPose === 'gesture') armAngle = -0.35;
  else if (armPose === 'holdCoat') armAngle = -0.22;
  else if (armPose === 'shockUp') armAngle = -1.28;
  else if (armPose === 'kneel') armAngle = -0.18;

  ctx.rotate(armAngle);
  ctx.fillStyle = S.robePurpleDark;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-14, -14, 108, 28, 14);
  ctx.fill();
  ctx.stroke();

  // Hand
  ctx.fillStyle = S.skin;
  ctx.beginPath();
  ctx.arc(98, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Cold night breath puff drifting gently out of mouth
  if (breathP > 0.02 && breathP < 0.98) {
    const bx = 54 + breathP * 68;
    const by = -292 - breathP * 24;
    const br = 8 + breathP * 22;
    const ba = Math.sin(breathP * Math.PI) * 0.42;
    ctx.fillStyle = `rgba(230, 238, 255, ${ba.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.arc(bx + 14, by - 6, br * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Flat-vector Elderly Poor Man (Patched beige tunic, skullcap, white beard)
function drawOldMan(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    scale?: number;
    facing?: 1 | -1;
    pose?: 'stand' | 'wave' | 'kneel' | 'lying';
    shiverT?: number;
    alpha?: number;
    coveredWithCoat?: boolean;
  }
) {
  const {
    x,
    y,
    scale = 1,
    facing = -1,
    pose = 'stand',
    shiverT = 0,
    alpha = 1,
    coveredWithCoat = false,
  } = opts;

  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (pose === 'lying') {
    // Lying motionless horizontally on the snowy ground
    ctx.fillStyle = 'rgba(20, 22, 36, 0.16)';
    ctx.beginPath();
    ctx.ellipse(20, 6, 175, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head on left
    ctx.fillStyle = S.skinOld;
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-125, -38, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Skullcap
    ctx.fillStyle = '#DDD4C6';
    ctx.beginPath();
    ctx.arc(-132, -40, 36, Math.PI * 0.58, Math.PI * 1.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White beard
    ctx.fillStyle = '#F2F0EC';
    ctx.beginPath();
    ctx.ellipse(-104, -20, 22, 16, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Closed peaceful eyes
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-124, -48);
    ctx.lineTo(-110, -48);
    ctx.stroke();

    // Body in patched tunic lying flat
    ctx.fillStyle = S.tunicOld;
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-92, -74, 245, 72, 22);
    ctx.fill();
    ctx.stroke();

    // Patch on tunic
    ctx.fillStyle = S.tunicPatch;
    ctx.fillRect(62, -52, 34, 28);
    ctx.strokeRect(62, -52, 34, 28);

    // Optional crimson fur coat gently draped over him
    if (coveredWithCoat) {
      drawFurCoat(ctx, 22, -42, 0.96, Math.PI / 2);
    }

    ctx.restore();
    return;
  }

  // Upright / Kneeling poses
  ctx.scale(facing, 1);
  const shiver = shiverT > 0 ? Math.sin(shiverT * 28) * 2.5 : 0;
  const kneelY = pose === 'kneel' ? 92 : 0;
  ctx.translate(shiver, kneelY);

  // Subtle snow shadow
  ctx.fillStyle = 'rgba(20, 22, 36, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, pose === 'kneel' ? -88 : 2, 46, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  if (pose === 'kneel') {
    ctx.fillStyle = S.tunicOld;
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-64, -142, 116, 56, 20);
    ctx.fill();
    ctx.stroke();
  }

  // Slightly hunched patched tunic
  const botY = pose === 'kneel' ? -104 : -10;
  ctx.fillStyle = S.tunicOld;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-36, -242);
  ctx.lineTo(36, -238);
  ctx.lineTo(44, botY);
  ctx.lineTo(-42, botY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Belt & worn square patches
  ctx.fillStyle = S.tunicPatch;
  ctx.fillRect(-38, -158, 78, 16);
  ctx.strokeRect(-38, -158, 78, 16);
  ctx.fillRect(-26, -98, 28, 30);
  ctx.strokeRect(-26, -98, 28, 30);
  ctx.fillRect(10, -138, 22, 22);
  ctx.strokeRect(10, -138, 22, 22);

  // Head tilted slightly forward
  ctx.fillStyle = S.skinOld;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(8, -280, 39, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Skullcap (Takke)
  ctx.fillStyle = '#E0D7C9';
  ctx.beginPath();
  ctx.arc(6, -286, 40, Math.PI * 1.05, Math.PI * 1.92);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gentle white beard
  ctx.fillStyle = '#F4F2ED';
  ctx.beginPath();
  ctx.moveTo(-4, -274);
  ctx.quadraticCurveTo(22, -274, 46, -270);
  ctx.quadraticCurveTo(46, -236, 16, -234);
  ctx.quadraticCurveTo(-10, -236, -6, -264);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Kind calm eye
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(24, -284, 6, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Arm
  ctx.save();
  ctx.translate(4, -218);
  ctx.rotate(pose === 'wave' ? -0.95 : pose === 'kneel' ? 0.65 : 0.48);
  ctx.fillStyle = S.tunicOld;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-12, -12, 92, 24, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = S.skinOld;
  ctx.beginPath();
  ctx.arc(82, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

// Palace Servant helper
function drawServant(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tunicColor: string,
  facing: 1 | -1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * 0.92, 0.92);
  ctx.fillStyle = tunicColor;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-34, -238);
  ctx.lineTo(34, -238);
  ctx.lineTo(42, -10);
  ctx.lineTo(-40, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = S.skin;
  ctx.beginPath();
  ctx.arc(0, -276, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#EAE4D8';
  ctx.beginPath();
  ctx.arc(0, -282, 35, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = S.ink;
  ctx.beginPath();
  ctx.arc(16, -278, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Folded handwritten paper note
function drawPaperNote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  angle = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(18, 18, 30, 0.2)';
  ctx.beginPath();
  ctx.roundRect(-84, -56, 174, 122, 8);
  ctx.fill();

  ctx.fillStyle = S.notePaper;
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-86, -62, 172, 124, 8);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = S.noteLine;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const ly = -34 + i * 22;
    const lw = i === 3 ? 86 : 122;
    ctx.beginPath();
    ctx.moveTo(-62, ly);
    ctx.lineTo(-62 + lw, ly);
    ctx.stroke();
  }
  ctx.restore();
}

// Thought Bubble showing the crimson fur coat
function drawCoatThoughtBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tailTargetX: number,
  tailTargetY: number,
  pop: number
) {
  if (pop <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = clamp01(pop);

  // Small trailing thought circles toward speaker's head
  const dots = [0.22, 0.44, 0.68];
  for (let i = 0; i < dots.length; i++) {
    const dx = lerp(tailTargetX, x, dots[i]);
    const dy = lerp(tailTargetY, y + 85, dots[i]);
    const dr = 8 + i * 6;
    ctx.fillStyle = '#F7EFDA';
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dx, dy, dr * clamp01(pop * 1.3), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.translate(x, y);
  ctx.scale(pop, pop);

  ctx.fillStyle = '#F7EFDA';
  ctx.strokeStyle = S.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 185, 138, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawFurCoat(ctx, 0, 2, 0.88, 0);
  ctx.restore();
}

// Reference-style Top Kinetic Highlighted Turkish Captions
function drawStoryCaptions(ctx: CanvasRenderingContext2D, globalT: number) {
  let cue: CaptionCue | null = null;
  for (let i = 0; i < CAPTION_CUES.length; i++) {
    if (globalT >= CAPTION_CUES[i].start && globalT < CAPTION_CUES[i].end) {
      cue = CAPTION_CUES[i];
      break;
    }
  }
  if (!cue) return;

  const local = globalT - cue.start;
  const dur = Math.max(0.2, cue.end - cue.start);
  const fadeIn = easeOutCubic(clamp01(local / 0.2));
  const fadeOut = clamp01((dur - local) / 0.16);
  const alpha = Math.min(fadeIn, fadeOut);
  if (alpha <= 0.01) return;

  const words = cue.text.split(' ');
  const hlLower = cue.highlight.toLocaleLowerCase('tr-TR');
  const hlIndexStart = cue.text.toLocaleLowerCase('tr-TR').indexOf(hlLower);
  const hlIndexEnd = hlIndexStart >= 0 ? hlIndexStart + hlLower.length : -1;

  // Map each word with whether it belongs to the golden emphasized phrase + reveal progress
  const tokens: { word: string; isHighlight: boolean; revealP: number }[] = [];
  let cursor = 0;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const wStart = cue.text.indexOf(w, cursor);
    const wEnd = wStart + w.length;
    cursor = wEnd + 1;
    const overlapsHl =
      hlIndexStart >= 0 && wStart < hlIndexEnd && wEnd > hlIndexStart;
    // Word-by-word kinetic reveal across first 70% of the cue duration
    const wordTrigger = (i / Math.max(1, words.length)) * (dur * 0.65);
    const revealP = easeOutCubic(clamp01((local - wordTrigger) / 0.18));
    tokens.push({ word: w, isHighlight: overlapsHl, revealP });
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  const fontSize = words.length > 9 ? 54 : 60;
  const lineH = fontSize * 1.28;
  const maxW = 890;
  ctx.font = `800 ${fontSize}px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  // Wrap tokens cleanly into centered lines
  const lines: typeof tokens[] = [];
  let currentLine: typeof tokens = [];
  let currentWidth = 0;
  const spaceW = ctx.measureText(' ').width;

  for (const tok of tokens) {
    const ww = ctx.measureText(tok.word).width;
    if (currentLine.length > 0 && currentWidth + spaceW + ww > maxW) {
      lines.push(currentLine);
      currentLine = [tok];
      currentWidth = ww;
    } else {
      currentLine.push(tok);
      currentWidth += (currentLine.length > 1 ? spaceW : 0) + ww;
    }
  }
  if (currentLine.length > 0) lines.push(currentLine);

  const startY = 235 + (lines.length === 1 ? 36 : 0);

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    const widths = line.map((t) => ctx.measureText(t.word).width);
    const totalW =
      widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, line.length - 1);
    let drawX = (VIDEO_WIDTH - totalW) / 2;
    const drawY = startY + li * lineH;

    for (let wi = 0; wi < line.length; wi++) {
      const tok = line[wi];
      if (tok.revealP > 0.02) {
        const yOff = (1 - tok.revealP) * 14;
        ctx.save();
        ctx.globalAlpha = alpha * tok.revealP;
        ctx.textAlign = 'left';

        // Crisp dark outline + subtle shadow so white & gold stay crystal-clear on BOTH night and bright palace/morning scenes!
        ctx.strokeStyle = 'rgba(18, 17, 29, 0.88)';
        ctx.lineWidth = 11;
        ctx.strokeText(tok.word, drawX, drawY + yOff);

        ctx.fillStyle = tok.isHighlight ? S.goldCaption : '#FFFFFF';
        ctx.fillText(tok.word, drawX, drawY + yOff);
        ctx.restore();
      }
      drawX += widths[wi] + spaceW;
    }
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Master Episode 14 Shot Dispatcher: "Zenginin Tutamadığı Söz..."
// ---------------------------------------------------------------------------
export function renderSozShot(
  ctx: CanvasRenderingContext2D,
  shot: ShotSpec,
  localT: number,
  dur: number,
  _state: RenderState
): boolean {
  if (!shot.kind.startsWith('soz_')) return false;

  const globalT = shot.start + localT;

  switch (shot.kind) {
    // 1) 0.0–4.0s: Snowy night establishing + floating paper note
    case 'soz_intro_note': {
      const p = clamp01(localT / dur);
      const camZoom = lerp(1.0, 1.18, easeInOutCubic(p));
      drawStreetBackdrop(ctx, 'night', lerp(-20, 40, p), 0, camZoom, globalT);

      // Paper note drifting softly down across the night air after 1.6s
      const noteP = remap(localT, 1.55, 3.85);
      if (noteP > 0) {
        const nx = lerp(140, 560, easeOutCubic(noteP));
        const ny = lerp(740, 1180, easeInOutCubic(noteP));
        const nAngle = Math.sin(noteP * Math.PI * 2.2) * 0.24 - 0.14;
        drawPaperNote(ctx, nx, ny, 1.15, nAngle);
      }

      drawSnowfall(ctx, globalT, 85);
      break;
    }

    // 2) 4.0–9.2s: Billionaire walks across snowy night & meets old man
    case 'soz_walk_meet': {
      const walkP = easeOutCubic(remap(localT, 0.0, 3.6));
      const camX = lerp(-120, 20, walkP);
      drawStreetBackdrop(ctx, 'night', camX, 0, 1.05, globalT);

      ctx.save();
      ctx.translate(-camX, 0);
      const richX = lerp(180, 465, walkP);
      const isWalking = localT < 3.6;
      const breathP = (globalT * 0.55) % 1;
      drawRichMan(ctx, {
        x: richX,
        y: 1712,
        scale: 1.04,
        facing: 1,
        walkPhase: isWalking ? localT * 7.5 : 0,
        armPose: isWalking ? 'idle' : 'gesture',
        breathP,
      });

      drawOldMan(ctx, {
        x: 785,
        y: 1712,
        scale: 0.98,
        facing: -1,
        pose: 'stand',
        shiverT: localT,
      });
      ctx.restore();

      drawSnowfall(ctx, globalT, 82);
      break;
    }

    // 3) 9.2–18.2s: Conversation + close-ups on Rich Man & Old Man
    case 'soz_ask_cold': {
      // 0..3.6s: Two-shot asking about coat
      // 3.6..5.6s: Close-up on Rich Man
      // 5.6..9.0s: Close-up on Old Man calmly answering
      if (localT < 3.6) {
        drawStreetBackdrop(ctx, 'night', 20, 0, 1.14, globalT);
        ctx.save();
        ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.72);
        ctx.scale(1.14, 1.14);
        ctx.translate(-VIDEO_WIDTH / 2 - 20, -VIDEO_HEIGHT * 0.72);
        drawRichMan(ctx, {
          x: 465,
          y: 1712,
          scale: 1.04,
          facing: 1,
          armPose: 'gesture',
          breathP: (globalT * 0.6) % 1,
        });
        drawOldMan(ctx, {
          x: 785,
          y: 1712,
          scale: 0.98,
          facing: -1,
          pose: 'stand',
          shiverT: localT,
        });
        ctx.restore();
      } else if (localT < 5.6) {
        const z = lerp(1.52, 1.62, remap(localT, 3.6, 5.6));
        drawStreetBackdrop(ctx, 'night', -90, 95, z, globalT);
        ctx.save();
        ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.72);
        ctx.scale(z, z);
        ctx.translate(-VIDEO_WIDTH / 2 + 90, -VIDEO_HEIGHT * 0.72 - 95);
        drawRichMan(ctx, {
          x: 465,
          y: 1712,
          scale: 1.04,
          facing: 1,
          armPose: 'gesture',
          breathP: ((localT - 3.6) * 0.75) % 1,
        });
        ctx.restore();
      } else {
        const z = lerp(1.52, 1.62, remap(localT, 5.6, 9.0));
        drawStreetBackdrop(ctx, 'night', 240, 95, z, globalT);
        ctx.save();
        ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.72);
        ctx.scale(z, z);
        ctx.translate(-VIDEO_WIDTH / 2 - 240, -VIDEO_HEIGHT * 0.72 - 95);
        drawOldMan(ctx, {
          x: 785,
          y: 1712,
          scale: 0.98,
          facing: -1,
          pose: 'stand',
          shiverT: 0,
        });
        ctx.restore();
      }
      drawSnowfall(ctx, globalT, 85);
      break;
    }

    // 4) 18.2–24.4s: Coat promise + thought bubble floating to old man + walking home
    case 'soz_promise_coat': {
      const leaveP = easeInOutCubic(remap(localT, 4.4, dur));
      drawStreetBackdrop(ctx, 'night', 20, 0, 1.08, globalT);

      ctx.save();
      ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.72);
      ctx.scale(1.08, 1.08);
      ctx.translate(-VIDEO_WIDTH / 2 - 20, -VIDEO_HEIGHT * 0.72);

      const richX = lerp(465, 160, leaveP);
      drawRichMan(ctx, {
        x: richX,
        y: 1712,
        scale: 1.04,
        facing: leaveP > 0.05 ? -1 : 1,
        walkPhase: leaveP > 0.05 ? localT * 7.5 : 0,
        armPose: leaveP > 0.05 ? 'idle' : 'gesture',
        breathP: (globalT * 0.5) % 1,
      });

      drawOldMan(ctx, {
        x: 785,
        y: 1712,
        scale: 0.98,
        facing: -1,
        pose: leaveP > 0.15 ? 'wave' : 'stand',
      });

      // Thought bubble rises over billionaire (0.5..2.4s), then glides over old man (2.4..4.4s)
      const bubblePop =
        localT < 4.3
          ? easeOutBack(remap(localT, 0.45, 1.05), 1.35)
          : 1 - easeOutCubic(remap(localT, 4.3, 4.7));
      const shiftToOld = easeInOutCubic(remap(localT, 2.1, 3.0));
      const bx = lerp(395, 725, shiftToOld);
      const by = 1140 + Math.sin(localT * 3) * 8;
      const tailX = lerp(475, 775, shiftToOld);
      drawCoatThoughtBubble(ctx, bx, by, tailX, 1390, bubblePop);

      ctx.restore();
      drawSnowfall(ctx, globalT, 80);
      break;
    }

    // 5) 24.4–28.8s: Busy warm palace interior -> pan to forgotten red coat on rack
    case 'soz_palace_forget': {
      const p = clamp01(localT / dur);
      const panP = easeInOutCubic(remap(p, 0.25, 0.96));
      const camX = lerp(80, 770, panP);
      const camZoom = lerp(1.0, 1.18, remap(p, 0.65, 1.0));
      drawPalaceBackdrop(ctx, 'night', camX, camZoom, globalT, true);

      ctx.save();
      ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.62);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-VIDEO_WIDTH / 2 - camX, -VIDEO_HEIGHT * 0.62);

      // Bustling servants & rich man distracted by home life
      drawServant(ctx, 190, 1488, '#C8C0DF', 1);
      drawServant(ctx, 760, 1488, '#BCE0D0', -1);
      drawServant(ctx, 900, 1488, '#E4D8AF', -1);
      const richX = lerp(370, 560, easeOutCubic(remap(p, 0, 0.55)));
      drawRichMan(ctx, {
        x: richX,
        y: 1492,
        scale: 1.02,
        facing: 1,
        walkPhase: p < 0.55 ? localT * 6.5 : 0,
        armPose: 'idle',
      });
      ctx.restore();
      break;
    }

    // 6) 28.8–34.4s: Morning shock wake-up -> grabs coat -> rushes out into snowy daylight
    case 'soz_morning_rush': {
      if (localT < 2.2) {
        // Waking up on sofa in alarm ("Eyvah!")
        const wakeP = easeOutBack(remap(localT, 0.1, 0.65), 1.4);
        drawPalaceBackdrop(ctx, 'morning', -120, 1.24, globalT, true);
        ctx.save();
        ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.62);
        ctx.scale(1.24, 1.24);
        ctx.translate(-VIDEO_WIDTH / 2 + 120, -VIDEO_HEIGHT * 0.62);
        drawRichMan(ctx, {
          x: 245,
          y: lerp(1520, 1470, wakeP),
          scale: 1.04,
          facing: 1,
          armPose: 'shockUp',
          worried: true,
        });
        ctx.restore();
      } else if (localT < 3.7) {
        // Grabbing the coat from the wooden rack
        const grabP = easeOutCubic(remap(localT, 2.2, 3.4));
        const picked = grabP > 0.58;
        drawPalaceBackdrop(ctx, 'morning', 700, 1.16, globalT, !picked);
        ctx.save();
        ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.62);
        ctx.scale(1.16, 1.16);
        ctx.translate(-VIDEO_WIDTH / 2 - 700, -VIDEO_HEIGHT * 0.62);
        const rx = lerp(1070, 1215, grabP);
        drawRichMan(ctx, {
          x: rx,
          y: 1492,
          scale: 1.02,
          facing: 1,
          walkPhase: grabP < 0.7 ? localT * 9 : 0,
          armPose: 'holdCoat',
          worried: true,
        });
        if (picked) {
          drawFurCoat(ctx, rx + 115, 1320, 0.92, -0.14);
        }
        ctx.restore();
      } else {
        // Rushing outside into crisp winter morning holding the coat!
        const rushP = remap(localT, 3.7, dur);
        const camX = lerp(-80, 40, rushP);
        drawStreetBackdrop(ctx, 'day', camX, 0, 1.12, globalT);
        ctx.save();
        ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.72);
        ctx.scale(1.12, 1.12);
        ctx.translate(-VIDEO_WIDTH / 2 - camX, -VIDEO_HEIGHT * 0.72);
        const rx = lerp(220, 505, rushP);
        drawRichMan(ctx, {
          x: rx,
          y: 1712,
          scale: 1.04,
          facing: 1,
          walkPhase: localT * 11,
          armPose: 'holdCoat',
          worried: true,
        });
        drawFurCoat(ctx, rx + 116, 1525 + Math.sin(localT * 11) * 8, 0.95, -0.18);
        ctx.restore();
        drawSnowfall(ctx, globalT, 55, 0.7);
      }
      break;
    }

    // 7) 34.4–38.8s: Discovers old man motionless on the snow + coat drops + kneels beside note
    case 'soz_tragic_discovery': {
      const p = clamp01(localT / dur);
      const dropP = easeOutCubic(remap(p, 0.22, 0.5));
      const kneelP = easeInOutCubic(remap(p, 0.52, 0.95));
      const camZoom = lerp(1.12, 1.48, kneelP);
      const camX = lerp(40, 120, kneelP);
      const camY = lerp(0, 115, kneelP);

      drawStreetBackdrop(ctx, 'day', camX, camY, camZoom, globalT);

      ctx.save();
      ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.72);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-VIDEO_WIDTH / 2 - camX, -VIDEO_HEIGHT * 0.72 - camY);

      drawOldMan(ctx, {
        x: 750,
        y: 1712,
        scale: 1.0,
        pose: 'lying',
      });

      // Paper note resting on his chest
      drawPaperNote(ctx, 735, 1622, 0.62, -0.1);

      // Rich man stops in shock, coat drops to the snow, then kneels down beside him
      const isKneel = p > 0.54;
      drawRichMan(ctx, {
        x: lerp(395, 455, kneelP),
        y: 1712,
        scale: 1.04,
        facing: 1,
        armPose: isKneel ? 'kneel' : 'holdCoat',
        worried: true,
      });

      if (!isKneel) {
        const coatY = lerp(1525, 1665, dropP);
        const coatAng = lerp(-0.18, -1.45, dropP);
        drawFurCoat(ctx, lerp(510, 520, dropP), coatY, 0.94, coatAng);
      }

      ctx.restore();
      drawSnowfall(ctx, globalT, 55, 0.65);
      break;
    }

    // 8) 38.8–50.8s: Emotional snowy night flashback reading the old man's note
    case 'soz_note_flashback': {
      // 0.0..3.2s: Old man standing strong alone in freezing snow
      // 3.2..5.4s: Flashback of rich man making the promise
      // 5.4..8.6s: Old man waiting alone, coat glowing inside thought bubble
      // 8.6..12.0s: Thought bubble fades, old man gently collapses to knees in the dark snow
      const darken = easeInOutCubic(remap(localT, 8.8, dur)) * 0.42;
      drawStreetBackdrop(ctx, 'night', 80, 0, 1.08, globalT);

      ctx.save();
      ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.72);
      ctx.scale(1.08, 1.08);
      ctx.translate(-VIDEO_WIDTH / 2 - 80, -VIDEO_HEIGHT * 0.72);

      if (localT >= 3.2 && localT < 5.4) {
        const ghostAlpha = Math.sin(clamp01((localT - 3.2) / 2.2) * Math.PI);
        ctx.save();
        ctx.globalAlpha = clamp01(ghostAlpha * 1.4);
        drawRichMan(ctx, {
          x: 470,
          y: 1712,
          scale: 1.04,
          facing: 1,
          armPose: 'gesture',
        });
        ctx.restore();
      }

      const kneeling = localT >= 8.7;
      drawOldMan(ctx, {
        x: 785,
        y: 1712,
        scale: 1.0,
        facing: -1,
        pose: kneeling ? 'kneel' : 'stand',
        shiverT: localT < 3.2 ? localT : 0,
      });

      if (localT >= 5.3 && localT < 9.1) {
        const pop =
          localT < 8.4
            ? easeOutBack(remap(localT, 5.3, 6.0), 1.25)
            : 1 - easeOutCubic(remap(localT, 8.4, 9.1));
        drawCoatThoughtBubble(
          ctx,
          680,
          1120 + Math.sin(localT * 2.5) * 6,
          775,
          1390,
          pop
        );
      }

      ctx.restore();
      drawSnowfall(ctx, globalT, 95);

      if (darken > 0.01) {
        ctx.fillStyle = `rgba(14, 14, 28, ${darken.toFixed(3)})`;
        ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
      }
      break;
    }

    // 9) 50.8–56.6s: Moral lesson — coat draped over old man, pull wide, contrast with palace
    case 'soz_moral_lesson': {
      if (localT < 3.7) {
        const pullP = easeInOutCubic(remap(localT, 0.3, 3.5));
        const camZoom = lerp(1.36, 1.0, pullP);
        const camX = lerp(95, 0, pullP);
        const camY = lerp(85, 0, pullP);
        drawStreetBackdrop(ctx, 'day', camX, camY, camZoom, globalT);

        ctx.save();
        ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.72);
        ctx.scale(camZoom, camZoom);
        ctx.translate(-VIDEO_WIDTH / 2 - camX, -VIDEO_HEIGHT * 0.72 - camY);

        drawOldMan(ctx, {
          x: 745,
          y: 1712,
          scale: 1.0,
          pose: 'lying',
          coveredWithCoat: true,
        });
        drawRichMan(ctx, {
          x: 445,
          y: 1712,
          scale: 1.04,
          facing: 1,
          armPose: 'kneel',
          worried: true,
        });
        ctx.restore();
        drawSnowfall(ctx, globalT, 58, 0.65);
      } else {
        // Brief contrast cut to comfortable palace hall
        drawPalaceBackdrop(ctx, 'night', 210, 1.02, globalT, true);
        ctx.save();
        ctx.translate(-210, 0);
        drawRichMan(ctx, {
          x: 560,
          y: 1492,
          scale: 1.02,
          facing: 1,
          armPose: 'idle',
        });
        drawServant(ctx, 845, 1488, '#E4D8AF', -1);
        ctx.restore();
      }
      break;
    }

    // 10) 56.6–61.0s: Final poignant snowy night street, old man fades leaving only the note
    case 'soz_ending_note': {
      const p = clamp01(localT / dur);
      const fadeMan = 1 - easeInOutCubic(remap(p, 0.08, 0.42));
      const noteRise = easeOutCubic(remap(p, 0.25, 0.6));
      const endFade = easeInOutCubic(remap(p, 0.78, 1.0));

      drawStreetBackdrop(ctx, 'night', 10, 0, lerp(1.06, 1.14, p), globalT);

      ctx.save();
      ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT * 0.72);
      ctx.scale(lerp(1.06, 1.14, p), lerp(1.06, 1.14, p));
      ctx.translate(-VIDEO_WIDTH / 2 - 10, -VIDEO_HEIGHT * 0.72);

      if (fadeMan > 0.01) {
        drawOldMan(ctx, {
          x: 785,
          y: 1712,
          scale: 0.98,
          facing: -1,
          pose: 'stand',
          alpha: fadeMan,
        });
      }

      if (noteRise > 0.01) {
        ctx.save();
        ctx.globalAlpha = noteRise;
        drawPaperNote(
          ctx,
          545,
          lerp(1680, 1645, noteRise),
          0.95,
          0.08
        );
        ctx.restore();
      }

      ctx.restore();
      drawSnowfall(ctx, globalT, 88);

      if (endFade > 0.01) {
        ctx.fillStyle = `rgba(16, 16, 30, ${(endFade * 0.78).toFixed(3)})`;
        ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
      }
      break;
    }
  }

  // Always render clean kinetic top captions (hidden only during clean cover thumbnail capture)
  if (!_state.hideStoryCaptions) {
    drawStoryCaptions(ctx, globalT);
  }

  return true;
}
