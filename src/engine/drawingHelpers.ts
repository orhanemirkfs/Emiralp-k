import { PALETTE, VIDEO_HEIGHT, VIDEO_WIDTH, HeadCropSettings } from './timeline';

// ---------------------------------------------------------------------------
// Deterministic PRNG & Math Utilities
// ---------------------------------------------------------------------------
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function remap(t: number, t0: number, t1: number): number {
  if (t1 <= t0) return t >= t1 ? 1 : 0;
  return clamp01((t - t0) / (t1 - t0));
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t: number, overshoot = 1.70158): number {
  const x = clamp01(t);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const c3 = overshoot + 1;
  return Math.max(0, 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2));
}

export function trUpper(text: string): string {
  return text.toLocaleUpperCase('tr-TR');
}

// ---------------------------------------------------------------------------
// Reliable Local Font Stacks (Turkish diacritics safe: ç, ğ, ı, İ, ö, ş, ü)
// ---------------------------------------------------------------------------
export const FONT_DISPLAY =
  '"Trebuchet MS", "Segoe UI", "Arial Rounded MT Bold", "Helvetica Neue", Arial, sans-serif';
export const FONT_HAND =
  '"Comic Sans MS", "Chalkboard SE", "Segoe Print", "Bradley Hand", cursive, sans-serif';
export const FONT_STAMP = 'Impact, "Arial Black", "Helvetica Neue", sans-serif';
export const FONT_MONO = '"Courier New", Consolas, monospace';

export interface BakeHeadOptions {
  /** Remove chromatic background (sea/bushes/sand) around drawn head for crisp transparent edges */
  transparentCutout?: boolean;
  /** Seamlessly patch out the tiny cap swoosh & trim below chin on the default uploaded drawing */
  cleanDefaultDrawing?: boolean;
}

// ---------------------------------------------------------------------------
// Mode 1 Image Head Baker (STRICTLY for oriwood only)
// Removes green/blue sea & bush background cleanly and patches out cap logo!
// ---------------------------------------------------------------------------
export function bakeImageHeadCanvas(
  img: HTMLImageElement,
  crop: HeadCropSettings,
  size = 320,
  opts?: BakeHeadOptions
): HTMLCanvasElement {
  const transparentCutout = opts?.transparentCutout ?? true;
  const cleanDefault = opts?.cleanDefaultDrawing ?? false;

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;

  // Prepare source canvas (with extra right canvas padding when completing the default drawing's
  // right-edge clipped cap & cheek so the back of the head is cleanly closed and rounded)
  const extraRight = cleanDefault ? Math.ceil(iw * 0.12) : 0;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = iw + extraRight;
  srcCanvas.height = ih;
  const sctx = srcCanvas.getContext('2d')!;
  sctx.drawImage(img, 0, 0, iw, ih);

  if (cleanDefault) {
    const sxScale = iw / 1086;
    const syScale = ih / 1448;

    // 1) Seamlessly complete the right-edge clipped back of the head & charcoal cap
    //    (in the original photo the right cheek & back of the cap are sliced off at x = iw)
    sctx.save();
    sctx.scale(sxScale, syScale);

    // 1a) Complete right cheek white fill + curved black ink head outline (measured circle: cx=901, cy=755, r=194)
    const headCx = 901;
    const headCy = 755;
    const headR = 194;
    sctx.save();
    sctx.beginPath();
    sctx.rect(1078, 675, 130, 190);
    sctx.clip();
    sctx.fillStyle = '#FCFBF8';
    sctx.beginPath();
    sctx.arc(headCx, headCy, headR, -0.52, 0.56);
    sctx.lineTo(1074, 860);
    sctx.lineTo(1074, 670);
    sctx.closePath();
    sctx.fill();
    sctx.restore();

    // Smooth black ink head outline closing the open right cheek (matches original ~19px stroke)
    sctx.strokeStyle = '#0D0E10';
    sctx.lineWidth = 19;
    sctx.lineCap = 'round';
    sctx.beginPath();
    sctx.arc(headCx, headCy, headR, -0.38, 0.5);
    sctx.stroke();

    // 1b) Complete back-right of the charcoal baseball cap using pure charcoal cap crown grain
    const drawCapBackPath = () => {
      sctx.beginPath();
      sctx.moveTo(1072, 483);
      sctx.bezierCurveTo(1110, 514, 1128, 566, 1124, 618);
      sctx.bezierCurveTo(1120, 656, 1108, 682, 1094, 697);
      sctx.lineTo(1074, 692);
      sctx.lineTo(1074, 483);
      sctx.closePath();
    };

    sctx.save();
    // Clip to the newly added right cap sliver (starting a few px inside x=1086 for a seamless join)
    sctx.beginPath();
    sctx.rect(1080, 476, 120, 226);
    sctx.clip();
    drawCapBackPath();
    sctx.clip();

    // Base charcoal fill + two stacked pure charcoal cap-grain samples from (930..1030, 515..615)
    // (100% pure textured cap crown, completely clear of swoosh, sea, and face!)
    sctx.fillStyle = '#3B3E42';
    sctx.fillRect(1074, 476, 62, 226);
    sctx.drawImage(
      img,
      Math.floor(iw * (930 / 1086)),
      Math.floor(ih * (515 / 1448)),
      Math.floor(iw * (90 / 1086)),
      Math.floor(ih * (100 / 1448)),
      1074,
      478,
      62,
      114
    );
    sctx.drawImage(
      img,
      Math.floor(iw * (945 / 1086)),
      Math.floor(ih * (520 / 1448)),
      Math.floor(iw * (90 / 1086)),
      Math.floor(ih * (100 / 1448)),
      1074,
      588,
      62,
      114
    );

    // Subtle spherical shade darkening toward the far back rim of the cap
    const capShade = sctx.createLinearGradient(1080, 580, 1128, 580);
    capShade.addColorStop(0, 'rgba(13, 14, 16, 0.0)');
    capShade.addColorStop(1, 'rgba(13, 14, 16, 0.3)');
    sctx.fillStyle = capShade;
    sctx.fillRect(1074, 476, 62, 226);
    sctx.restore();

    // Continue the lower cap band/seam line smoothly out to the new back outline
    sctx.strokeStyle = '#0D0E10';
    sctx.lineWidth = 14;
    sctx.lineCap = 'round';
    sctx.beginPath();
    sctx.moveTo(1076, 649);
    sctx.quadraticCurveTo(1098, 652, 1116, 658);
    sctx.stroke();

    // Outer black ink contour closing the back of the cap crown cleanly down into the head outline
    sctx.strokeStyle = '#0D0E10';
    sctx.lineWidth = 18;
    sctx.lineCap = 'round';
    sctx.lineJoin = 'round';
    sctx.beginPath();
    sctx.moveTo(1072, 483);
    sctx.bezierCurveTo(1110, 514, 1128, 566, 1124, 618);
    sctx.bezierCurveTo(1120, 656, 1108, 682, 1094, 697);
    sctx.stroke();

    sctx.restore();

    // 2) Seamlessly cover the tiny white Nike swoosh on the charcoal cap crown
    //    (measured exact bounds x: 0.722..0.798, y: 0.349..0.380) using neighboring charcoal cap grain!
    const lx = Math.floor(iw * 0.722);
    const ly = Math.floor(ih * 0.349);
    const lw = Math.ceil(iw * 0.076);
    const lh = Math.ceil(ih * 0.032);
    const srcSampleY = Math.floor(ih * 0.318);
    sctx.save();
    sctx.beginPath();
    sctx.ellipse(lx + lw * 0.5, ly + lh * 0.5, lw * 0.52, lh * 0.56, -0.18, 0, Math.PI * 2);
    sctx.clip();
    sctx.drawImage(img, lx + Math.floor(iw * 0.04), srcSampleY, lw, lh, lx, ly, lw, lh);
    sctx.restore();

    // 3) Trim cleanly below the chin beard line (y > 0.662) so original neck/collar never doubles ours
    const chinCutY = Math.floor(ih * 0.662);
    sctx.clearRect(0, chinCutY, srcCanvas.width, ih - chinCutY);
  }

  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d')!;

  const minDim = Math.min(iw, ih);
  const srcSide = minDim / Math.max(0.8, crop.zoom);
  const sx = crop.cx * iw - srcSide / 2;
  const sy = crop.cy * ih - srcSide / 2;

  if (!transparentCutout) {
    // Standard circular photo crop + channel ink ring (for regular full-bleed real photos)
    const r = size * 0.45;
    const cx = size / 2;
    const cy = size / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(srcCanvas, sx, sy, srcSide, srcSide, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(8, size * 0.036);
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();
    ctx.restore();
    return off;
  }

  // Transparent cutout mode: draw cropped region directly onto transparent canvas
  const pad = size * 0.04;
  const drawW = size - pad * 2;
  ctx.drawImage(srcCanvas, sx, sy, srcSide, srcSide, pad, pad, drawW, drawW);

  // Border-seeded BFS flood-fill removes chromatic background (turquoise sea, olive bushes, sand)
  // while keeping 100% of the neutral grayscale drawn head, black ink outline, charcoal cap & face!
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  const visited = new Uint8Array(size * size);
  const queue = new Int32Array(size * size);
  let head = 0;
  let tail = 0;

  const isBgPixel = (idx: number): boolean => {
    const p = idx * 4;
    const a = d[p + 3];
    if (a < 20) return true;
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    const sat = maxC - minC;
    // Turquoise sea, green bushes, sky blue, warm sand all have clear saturation (> 20)
    // whereas the white face, black ink outline, and charcoal cap are neutral grayscale!
    return sat >= 20;
  };

  // Seed flood-fill from all 4 outer borders
  for (let x = 0; x < size; x++) {
    const top = x;
    const bot = (size - 1) * size + x;
    if (isBgPixel(top) && !visited[top]) {
      visited[top] = 1;
      queue[tail++] = top;
    }
    if (isBgPixel(bot) && !visited[bot]) {
      visited[bot] = 1;
      queue[tail++] = bot;
    }
  }
  for (let y = 1; y < size - 1; y++) {
    const left = y * size;
    const right = y * size + (size - 1);
    if (isBgPixel(left) && !visited[left]) {
      visited[left] = 1;
      queue[tail++] = left;
    }
    if (isBgPixel(right) && !visited[right]) {
      visited[right] = 1;
      queue[tail++] = right;
    }
  }

  while (head < tail) {
    const curr = queue[head++];
    d[curr * 4 + 3] = 0; // clear to transparent!
    const cx = curr % size;
    const cy = (curr - cx) / size;

    if (cx > 0) {
      const n = curr - 1;
      if (!visited[n] && isBgPixel(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (cx < size - 1) {
      const n = curr + 1;
      if (!visited[n] && isBgPixel(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (cy > 0) {
      const n = curr - size;
      if (!visited[n] && isBgPixel(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (cy < size - 1) {
      const n = curr + size;
      if (!visited[n] && isBgPixel(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  // 1-pixel anti-alias edge polish: desaturate/soften any remaining tinted fringe touching alpha=0
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const idx = y * size + x;
      const p = idx * 4;
      if (d[p + 3] === 0) continue;
      const touchesAlpha =
        d[(idx - 1) * 4 + 3] === 0 ||
        d[(idx + 1) * 4 + 3] === 0 ||
        d[(idx - size) * 4 + 3] === 0 ||
        d[(idx + size) * 4 + 3] === 0;
      if (touchesAlpha) {
        const lum = Math.round(d[p] * 0.299 + d[p + 1] * 0.587 + d[p + 2] * 0.114);
        if (lum > 110) {
          // Bright tinted sea/bush fringe pixel -> remove cleanly
          d[p + 3] = 0;
        } else {
          // Dark ink outline edge -> keep crisp neutral ink color with soft edge
          d[p] = lum;
          d[p + 1] = lum;
          d[p + 2] = lum;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return off;
}

// ---------------------------------------------------------------------------
// Text Fitting & Wrapping Helper
// ---------------------------------------------------------------------------
export function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) {
        // Put remainder on last line (auto-fit shrinks if needed)
      }
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines - 1);
    kept.push(lines.slice(maxLines - 1).join(' '));
    return kept;
  }
  return lines;
}

export function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  fontWeight: string,
  baseSize: number,
  fontFamily: string,
  fill: string,
  stroke?: { color: string; width: number },
  align: CanvasTextAlign = 'center',
  maxLines = 2
): number {
  let size = baseSize;
  let lines: string[] = [text];
  while (size >= 22) {
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
    lines = wrapLines(ctx, text, maxWidth, maxLines);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (widest <= maxWidth) break;
    size -= 3;
  }

  const lineH = size * 1.18;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const startY = y - ((lines.length - 1) * lineH) / 2;

  for (let i = 0; i < lines.length; i++) {
    const ly = startY + i * lineH;
    if (stroke) {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = stroke.width;
      ctx.strokeStyle = stroke.color;
      ctx.strokeText(lines[i], x, ly);
    }
    ctx.fillStyle = fill;
    ctx.fillText(lines[i], x, ly);
  }
  return lines.length * lineH;
}

// ---------------------------------------------------------------------------
// Overlays: PopLabel, Stamp, LowerThird, Tag, ThoughtBubble, SignatureNote
// ---------------------------------------------------------------------------
export function drawPopLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  age: number,
  opts?: {
    fill?: string;
    size?: number;
    maxW?: number;
    skew?: number;
    align?: CanvasTextAlign;
  }
) {
  if (age < 0) return;
  const pop = easeOutBack(remap(age, 0, 0.28), 2.1);
  const floatY = Math.sin(age * 3.4) * 4;
  ctx.save();
  ctx.translate(x, y + floatY);
  ctx.scale(pop, pop);
  ctx.transform(1, 0, opts?.skew ?? -0.14, 1, 0, 0);
  drawFittedText(
    ctx,
    trUpper(text),
    0,
    0,
    opts?.maxW ?? 520,
    '900 italic',
    opts?.size ?? 72,
    FONT_HAND,
    opts?.fill ?? PALETTE.amber,
    { color: PALETTE.ink, width: 15 },
    opts?.align ?? 'center',
    2
  );
  ctx.restore();
}

export function drawRubberStamp(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  age: number,
  opts?: { angle?: number; color?: string; width?: number; height?: number }
) {
  if (age < 0) return;
  const p = remap(age, 0, 0.18);
  const scale = lerp(2.55, 1.0, easeOutCubic(p));
  const alpha = clamp01(p * 3.2);
  const w = opts?.width ?? 520;
  const h = opts?.height ?? 124;
  const col = opts?.color ?? PALETTE.coral;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(opts?.angle ?? -0.11);
  ctx.scale(scale, scale);

  // Subtle translucent parchment backing so stamp pops clearly
  ctx.fillStyle = 'rgba(246, 236, 216, 0.88)';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 14);
  ctx.fill();

  // Outer double border
  ctx.strokeStyle = col;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 14);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 8);
  ctx.stroke();

  drawFittedText(
    ctx,
    trUpper(text),
    0,
    3,
    w - 52,
    '900',
    56,
    FONT_STAMP,
    col,
    undefined,
    'center',
    1
  );
  ctx.restore();
}

export function drawLowerThird(
  ctx: CanvasRenderingContext2D,
  title: string,
  subtitle: string,
  age: number,
  y = 1410
) {
  if (age < 0) return;
  const slide = easeOutCubic(remap(age, 0, 0.34));
  const x = lerp(-560, 74, slide);

  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.roundRect(0, 0, 560, 114, 14);
  ctx.fill();

  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Gold accent bar
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(18, 20, 10, 74);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `900 36px ${FONT_DISPLAY}`;
  ctx.fillStyle = PALETTE.white;
  ctx.fillText(trUpper(title), 44, 44);

  ctx.font = `700 24px ${FONT_DISPLAY}`;
  ctx.fillStyle = PALETTE.turquoiseLight;
  ctx.fillText(subtitle, 44, 82);
  ctx.restore();
}

export function drawLocationTag(
  ctx: CanvasRenderingContext2D,
  text: string,
  age: number,
  y = 264
) {
  if (age < 0) return;
  const p = easeOutCubic(remap(age, 0, 0.3));
  ctx.save();
  ctx.globalAlpha = p;
  ctx.translate(72, y + (1 - p) * 16);
  ctx.font = `800 26px ${FONT_DISPLAY}`;
  const tw = ctx.measureText(trUpper(text)).width;
  const boxW = tw + 60;

  ctx.fillStyle = 'rgba(20, 25, 31, 0.88)';
  ctx.beginPath();
  ctx.roundRect(0, 0, boxW, 56, 12);
  ctx.fill();

  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(14, 12, 7, 32);

  ctx.fillStyle = PALETTE.white;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(trUpper(text), 34, 29);
  ctx.restore();
}

export function drawThoughtBubble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tailX: number,
  tailY: number,
  age: number,
  drawInner: (ctx: CanvasRenderingContext2D) => void
) {
  if (age < 0) return;
  const pop = easeOutBack(remap(age, 0, 0.32), 1.8);
  const floatY = Math.sin(age * 2.7) * 5;

  ctx.save();
  // Trailing thought dots
  for (let i = 0; i < 3; i++) {
    const f = (i + 1) / 4;
    const dx = lerp(tailX, cx - 120, f);
    const dy = lerp(tailY, cy + 120, f);
    const dotPop = clamp01((age - i * 0.06) * 5);
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(dx, dy, (10 + i * 7) * dotPop, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.translate(cx, cy + floatY);
  ctx.scale(pop, pop);

  // Cloud shape
  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-215, -140, 430, 280, 64);
  ctx.fill();
  ctx.stroke();

  drawInner(ctx);
  ctx.restore();
}

/**
 * oriwoodkid signature_note: "Öğrenci Saha Defteri" card carrying Benim Yorumum
 */
export function drawSignatureNote(
  ctx: CanvasRenderingContext2D,
  label: string,
  body: string,
  age: number,
  y = 285
) {
  if (age < 0) return;
  const slide = easeOutBack(remap(age, 0, 0.38), 1.25);
  const cardW = 820;
  const cardH = 248;
  const cx = 480; // shifted slightly left to stay clear of right-side Reels/Shorts buttons

  ctx.save();
  ctx.translate(cx, y + (1 - slide) * -140);
  ctx.globalAlpha = clamp01(age * 4);
  ctx.rotate(-0.015);

  // Soft paper drop shadow
  ctx.fillStyle = 'rgba(20, 25, 31, 0.22)';
  ctx.beginPath();
  ctx.roundRect(-cardW / 2 + 10, 12, cardW, cardH, 18);
  ctx.fill();

  // Cream field-notebook card
  ctx.fillStyle = PALETTE.paper;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, 0, cardW, cardH, 18);
  ctx.fill();
  ctx.stroke();

  // Subtle horizontal notebook lines
  ctx.strokeStyle = 'rgba(27, 77, 137, 0.16)';
  ctx.lineWidth = 2;
  for (let ly = 84; ly < cardH - 18; ly += 42) {
    ctx.beginPath();
    ctx.moveTo(-cardW / 2 + 28, ly);
    ctx.lineTo(cardW / 2 - 28, ly);
    ctx.stroke();
  }

  // Spiral binding dots across top edge
  for (let sx = -cardW / 2 + 44; sx <= cardW / 2 - 44; sx += 52) {
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(sx, 18, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx, -10);
    ctx.lineTo(sx, 18);
    ctx.stroke();
  }

  // Magnifying glass sketch icon (top-left inside card)
  ctx.save();
  ctx.translate(-cardW / 2 + 54, 58);
  ctx.strokeStyle = PALETTE.turquoise;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(11, 11);
  ctx.lineTo(22, 22);
  ctx.stroke();
  ctx.restore();

  // Kicker label
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `900 24px ${FONT_DISPLAY}`;
  ctx.fillStyle = PALETTE.cobalt;
  ctx.fillText(trUpper(label), -cardW / 2 + 92, 60);

  // Body text (Benim yorumum)
  drawFittedText(
    ctx,
    body,
    -cardW / 2 + 40,
    158,
    cardW - 80,
    '700',
    33,
    FONT_HAND,
    PALETTE.ink,
    undefined,
    'left',
    3
  );

  ctx.restore();
}

export function drawWatermark(
  ctx: CanvasRenderingContext2D,
  handle: string,
  enabled: boolean
) {
  if (!enabled || !handle.trim()) return;
  const w = ctx.canvas.width || VIDEO_WIDTH;
  const h = ctx.canvas.height || VIDEO_HEIGHT;
  const isWide = w > h;
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.font = `800 ${isWide ? 28 : 30}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  // Top-left inside safe margins (9:16 below top 12% bar; 16:9 inside 5% YouTube title-safe)
  const x = isWide ? 54 : 64;
  const y = isWide ? 48 : 212;
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(20, 25, 31, 0.7)';
  ctx.strokeText(handle, x, y);
  ctx.fillStyle = PALETTE.white;
  ctx.fillText(handle, x, y);
  ctx.restore();
}

/**
 * Preview-only UI safe-area overlay (9:16 Shorts/Reels OR 16:9 YouTube Player — NEVER exported)
 */
export function drawSafeAreaOverlay(ctx: CanvasRenderingContext2D) {
  const w = ctx.canvas.width || VIDEO_WIDTH;
  const h = ctx.canvas.height || VIDEO_HEIGHT;
  ctx.save();

  if (w > h) {
    // 16:9 YouTube Desktop/Mobile Title-Safe & Scrub-Bar Guide
    const sideM = Math.round(w * 0.045);
    const topM = Math.round(h * 0.06);
    const botM = Math.round(h * 0.13);

    ctx.fillStyle = 'rgba(217, 72, 59, 0.18)';
    ctx.fillRect(0, 0, w, topM);
    ctx.fillRect(0, h - botM, w, botM);
    ctx.fillRect(0, topM, sideM, h - topM - botM);
    ctx.fillRect(w - sideM, topM, sideM, h - topM - botM);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.setLineDash([14, 10]);
    ctx.lineWidth = 4;
    ctx.strokeRect(sideM, topM, w - sideM * 2, h - topM - botM);
    ctx.setLineDash([]);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 24px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('16:9 GÜVENLİ BAŞLIK ALANI', w / 2, topM / 2 + 7);
    ctx.fillText('YOUTUBE OYNATICI & ALTYAZI ALANI', w / 2, h - botM / 2 + 6);
    ctx.restore();
    return;
  }

  const topH = Math.round(h * 0.12); // 230px
  const botH = Math.round(h * 0.2); // 384px
  const rightW = Math.round(w * 0.15); // 162px

  ctx.fillStyle = 'rgba(217, 72, 59, 0.22)';
  ctx.fillRect(0, 0, w, topH);
  ctx.fillRect(0, h - botH, w, botH);
  ctx.fillRect(w - rightW, topH, rightW, h - topH - botH);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 4;
  ctx.strokeRect(24, topH, w - rightW - 24, h - topH - botH);
  ctx.setLineDash([]);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 28px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText('ÜST ARAYÜZ ALANI (%12)', w / 2, topH / 2 + 8);
  ctx.fillText('ALT BAŞLIK / AÇIKLAMA ALANI (%20)', w / 2, h - botH / 2);
  ctx.save();
  ctx.translate(w - rightW / 2, h * 0.54);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('SAĞ BUTONLAR', 0, 8);
  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Cached Procedural Background Sets (with Overscan so Pan/Shake Never Clips)
// ---------------------------------------------------------------------------
export type SetKind =
  | 'forest_floor'
  | 'specimen_table'
  | 'blurred_hill'
  | 'blueprint'
  | 'mediterranean_hill';

const bgCache = new Map<SetKind, HTMLCanvasElement>();
const OVERSCAN_X = 180;
const OVERSCAN_Y = 180;

function addPaperGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  count = 550,
  color = 'rgba(20,25,31,0.06)'
) {
  const rand = mulberry32(seed);
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 1 + rand() * 2.4;
    ctx.fillRect(x, y, r, r);
  }
}

export function getCachedSet(kind: SetKind): HTMLCanvasElement {
  const existing = bgCache.get(kind);
  if (existing) return existing;

  const cw = VIDEO_WIDTH + OVERSCAN_X * 2;
  const ch = VIDEO_HEIGHT + OVERSCAN_Y * 2;
  const off = document.createElement('canvas');
  off.width = cw;
  off.height = ch;
  const ctx = off.getContext('2d')!;
  ctx.translate(OVERSCAN_X, OVERSCAN_Y);

  if (kind === 'forest_floor') {
    const rand = mulberry32(103);
    // Warm sunlit forest backdrop gradient
    const sky = ctx.createLinearGradient(0, -180, 0, 1280);
    sky.addColorStop(0, '#DDF0E1');
    sky.addColorStop(0.55, '#B7DEC0');
    sky.addColorStop(1, '#79B36B');
    ctx.fillStyle = sky;
    ctx.fillRect(-OVERSCAN_X, -OVERSCAN_Y, cw, ch);

    // Distant pine & olive tree trunks
    const trunks = [-80, 110, 340, 620, 880, 1080];
    trunks.forEach((tx, idx) => {
      const tw = 62 + (idx % 3) * 24;
      ctx.fillStyle = idx % 2 === 0 ? '#5C7D60' : '#4C6B52';
      ctx.fillRect(tx, -180, tw, 1240);
      // Soft canopy foliage circles
      ctx.fillStyle = idx % 2 === 0 ? '#6EA363' : '#588B53';
      ctx.beginPath();
      ctx.arc(tx + tw / 2, 120 + (idx % 2) * 90, 210, 0, Math.PI * 2);
      ctx.fill();
    });

    // Diagonal sunlit god-rays
    ctx.save();
    ctx.fillStyle = 'rgba(255, 246, 210, 0.24)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(140 + i * 320, -180);
      ctx.lineTo(310 + i * 320, -180);
      ctx.lineTo(40 + i * 320, 1340);
      ctx.lineTo(-140 + i * 320, 1340);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Rolling mossy forest ground
    ctx.fillStyle = '#57963A';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-OVERSCAN_X, 1140);
    ctx.quadraticCurveTo(340, 1070, 680, 1120);
    ctx.quadraticCurveTo(960, 1155, VIDEO_WIDTH + OVERSCAN_X, 1100);
    ctx.lineTo(VIDEO_WIDTH + OVERSCAN_X, VIDEO_HEIGHT + OVERSCAN_Y);
    ctx.lineTo(-OVERSCAN_X, VIDEO_HEIGHT + OVERSCAN_Y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Earthy sandy forest trail foreground
    const dirt = ctx.createLinearGradient(0, 1220, 0, 2000);
    dirt.addColorStop(0, '#E8C78E');
    dirt.addColorStop(0.6, '#D5AC6B');
    dirt.addColorStop(1, '#A98048');
    ctx.fillStyle = dirt;
    ctx.beginPath();
    ctx.moveTo(-OVERSCAN_X, 1260);
    ctx.quadraticCurveTo(540, 1210, VIDEO_WIDTH + OVERSCAN_X, 1275);
    ctx.lineTo(VIDEO_WIDTH + OVERSCAN_X, VIDEO_HEIGHT + OVERSCAN_Y);
    ctx.lineTo(-OVERSCAN_X, VIDEO_HEIGHT + OVERSCAN_Y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mossy stone where the beetle walks
    ctx.fillStyle = '#8F969A';
    ctx.beginPath();
    ctx.ellipse(540, 1365, 290, 74, -0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hard cel-shadow on stone bottom
    ctx.fillStyle = '#6C7378';
    ctx.beginPath();
    ctx.ellipse(550, 1392, 260, 40, -0.02, 0, Math.PI);
    ctx.fill();

    // Bright moss patch on stone
    ctx.fillStyle = PALETTE.olive;
    ctx.beginPath();
    ctx.ellipse(420, 1330, 125, 28, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pebbles & fern fronds
    for (let i = 0; i < 22; i++) {
      const px = -60 + rand() * 1200;
      const py = 1440 + rand() * 440;
      const rx = 10 + rand() * 20;
      const ry = rx * 0.55;
      ctx.fillStyle = i % 3 === 0 ? '#B79C78' : '#8D7759';
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, rand() * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Background olive/fern bushes behind ground line
    const bushPos = [60, 260, 860, 1020];
    bushPos.forEach((bx, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? PALETTE.olive : PALETTE.oliveDark;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(bx, 1140, 105, Math.PI, 0);
      ctx.arc(bx + 75, 1155, 82, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    addPaperGrain(ctx, cw, ch, 901, 480);
  } else if (kind === 'specimen_table') {
    // Warm sand parchment desk with olive felt top & bottom strips
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(-OVERSCAN_X, -OVERSCAN_Y, cw, ch);

    // Subtle paper warmth radial
    const g = ctx.createRadialGradient(540, 960, 180, 540, 960, 1100);
    g.addColorStop(0, 'rgba(255,255,255,0.28)');
    g.addColorStop(1, 'rgba(180,152,110,0.24)');
    ctx.fillStyle = g;
    ctx.fillRect(-OVERSCAN_X, -OVERSCAN_Y, cw, ch);

    // Olive felt top & bottom strips
    ctx.fillStyle = '#2F6B45';
    ctx.fillRect(-OVERSCAN_X, -OVERSCAN_Y, cw, 340);
    ctx.fillRect(-OVERSCAN_X, VIDEO_HEIGHT - 220, cw, 400);

    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-OVERSCAN_X, 160);
    ctx.lineTo(VIDEO_WIDTH + OVERSCAN_X, 160);
    ctx.moveTo(-OVERSCAN_X, VIDEO_HEIGHT - 220);
    ctx.lineTo(VIDEO_WIDTH + OVERSCAN_X, VIDEO_HEIGHT - 220);
    ctx.stroke();

    addPaperGrain(ctx, cw, ch, 204, 650, 'rgba(90, 68, 40, 0.08)');
  } else if (kind === 'mediterranean_hill' || kind === 'blurred_hill') {
    // Honoring user's uploaded Mediterranean coastline aesthetic!
    const sky = ctx.createLinearGradient(0, -180, 0, 740);
    sky.addColorStop(0, '#3FAEE6');
    sky.addColorStop(1, '#BCEAF9');
    ctx.fillStyle = sky;
    ctx.fillRect(-OVERSCAN_X, -OVERSCAN_Y, cw, 1100);

    // Fluffy ink-outlined clouds
    const drawCloud = (cx: number, cy: number, s: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.fillStyle = PALETTE.white;
      ctx.strokeStyle = PALETTE.cobalt;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-90, 26);
      ctx.quadraticCurveTo(-110, -10, -68, -22);
      ctx.quadraticCurveTo(-48, -68, 0, -56);
      ctx.quadraticCurveTo(46, -68, 66, -20);
      ctx.quadraticCurveTo(108, -12, 92, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawCloud(250, 320, 1.05);
    drawCloud(820, 410, 0.85);

    // Turquoise Akdeniz sea
    const sea = ctx.createLinearGradient(0, 660, 0, 1280);
    sea.addColorStop(0, '#0D90D1');
    sea.addColorStop(0.45, PALETTE.turquoise);
    sea.addColorStop(1, '#44D8DC');
    ctx.fillStyle = sea;
    ctx.fillRect(-OVERSCAN_X, 660, cw, 680);

    // Sea horizon & subtle cobalt reef patches
    ctx.strokeStyle = PALETTE.cobalt;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-OVERSCAN_X, 660);
    ctx.lineTo(VIDEO_WIDTH + OVERSCAN_X, 660);
    ctx.stroke();

    ctx.fillStyle = 'rgba(27, 77, 137, 0.25)';
    ctx.beginPath();
    ctx.ellipse(270, 920, 130, 34, -0.05, 0, Math.PI * 2);
    ctx.ellipse(420, 860, 90, 22, 0.04, 0, Math.PI * 2);
    ctx.fill();

    // Distant rocky Mediterranean peninsula (top-left)
    ctx.fillStyle = '#D9B97E';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-OVERSCAN_X, 420);
    ctx.quadraticCurveTo(220, 460, 520, 610);
    ctx.lineTo(660, 695);
    ctx.lineTo(-OVERSCAN_X, 790);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Olive shrubs dotting the distant headland
    const rand = mulberry32(77);
    for (let i = 0; i < 28; i++) {
      const sx = -90 + rand() * 640;
      const sy = 500 + (sx + 90) * 0.28 + rand() * 110;
      if (sy < 720) {
        ctx.fillStyle = i % 2 === 0 ? PALETTE.olive : '#8FD136';
        ctx.beginPath();
        ctx.arc(sx, sy, 14 + rand() * 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Foreground lush olive & yellow-green hillside ridge
    ctx.fillStyle = '#60A930';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-OVERSCAN_X, 1180);
    ctx.quadraticCurveTo(260, 1080, 620, 1190);
    ctx.quadraticCurveTo(900, 1245, VIDEO_WIDTH + OVERSCAN_X, 1170);
    ctx.lineTo(VIDEO_WIDTH + OVERSCAN_X, 1440);
    ctx.lineTo(-OVERSCAN_X, 1440);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sun-baked sandy coastal trail
    const trail = ctx.createLinearGradient(0, 1320, 0, 2000);
    trail.addColorStop(0, '#F0CA88');
    trail.addColorStop(1, '#D3A45F');
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(-OVERSCAN_X, 1340);
    ctx.quadraticCurveTo(540, 1290, VIDEO_WIDTH + OVERSCAN_X, 1365);
    ctx.lineTo(VIDEO_WIDTH + OVERSCAN_X, VIDEO_HEIGHT + OVERSCAN_Y);
    ctx.lineTo(-OVERSCAN_X, VIDEO_HEIGHT + OVERSCAN_Y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small coastal pebbles
    for (let i = 0; i < 18; i++) {
      const px = -40 + rand() * 1160;
      const py = 1430 + rand() * 440;
      ctx.fillStyle = i % 2 === 0 ? '#B7976C' : '#8A765C';
      ctx.beginPath();
      ctx.ellipse(px, py, 10 + rand() * 14, 6 + rand() * 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    addPaperGrain(ctx, cw, ch, 305, 420);

    if (kind === 'blurred_hill') {
      const blurred = document.createElement('canvas');
      blurred.width = cw;
      blurred.height = ch;
      const bctx = blurred.getContext('2d')!;
      bctx.filter = 'blur(14px)';
      bctx.drawImage(off, 0, 0);
      bctx.filter = 'none';
      // Warm rim key glow
      const glow = bctx.createRadialGradient(
        OVERSCAN_X + 340,
        OVERSCAN_Y + 860,
        60,
        OVERSCAN_X + 340,
        OVERSCAN_Y + 860,
        780
      );
      glow.addColorStop(0, 'rgba(255, 240, 200, 0.25)');
      glow.addColorStop(1, 'rgba(13, 20, 31, 0.36)');
      bctx.fillStyle = glow;
      bctx.fillRect(0, 0, cw, ch);
      bgCache.set(kind, blurred);
      return blurred;
    }
  } else if (kind === 'blueprint') {
    // Deep cobalt technical blueprint paper (#1B4D89)
    const bp = ctx.createRadialGradient(540, 920, 120, 540, 920, 1250);
    bp.addColorStop(0, '#215B9E');
    bp.addColorStop(1, '#123663');
    ctx.fillStyle = bp;
    ctx.fillRect(-OVERSCAN_X, -OVERSCAN_Y, cw, ch);

    // Fine white millimeter grid
    ctx.strokeStyle = 'rgba(247, 248, 250, 0.08)';
    ctx.lineWidth = 1.5;
    for (let x = -OVERSCAN_X; x <= VIDEO_WIDTH + OVERSCAN_X; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, -OVERSCAN_Y);
      ctx.lineTo(x, VIDEO_HEIGHT + OVERSCAN_Y);
      ctx.stroke();
    }
    for (let y = -OVERSCAN_Y; y <= VIDEO_HEIGHT + OVERSCAN_Y; y += 40) {
      ctx.beginPath();
      ctx.moveTo(-OVERSCAN_X, y);
      ctx.lineTo(VIDEO_WIDTH + OVERSCAN_X, y);
      ctx.stroke();
    }

    // Major grid lines every 160px
    ctx.strokeStyle = 'rgba(247, 248, 250, 0.18)';
    ctx.lineWidth = 2.5;
    for (let x = 0; x <= VIDEO_WIDTH; x += 160) {
      ctx.beginPath();
      ctx.moveTo(x, -OVERSCAN_Y);
      ctx.lineTo(x, VIDEO_HEIGHT + OVERSCAN_Y);
      ctx.stroke();
    }
    for (let y = 0; y <= VIDEO_HEIGHT; y += 160) {
      ctx.beginPath();
      ctx.moveTo(-OVERSCAN_X, y);
      ctx.lineTo(VIDEO_WIDTH + OVERSCAN_X, y);
      ctx.stroke();
    }

    // Technical registration border inside safe zone
    ctx.strokeStyle = 'rgba(247, 248, 250, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 248, 860, 1244);

    addPaperGrain(ctx, cw, ch, 888, 360, 'rgba(255,255,255,0.05)');
  }

  bgCache.set(kind, off);
  return off;
}

export function drawCachedSet(
  ctx: CanvasRenderingContext2D,
  kind: SetKind,
  camX = 0,
  camY = 0,
  camZoom = 1
) {
  const cached = getCachedSet(kind);
  ctx.save();
  ctx.translate(VIDEO_WIDTH / 2, VIDEO_HEIGHT / 2);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-VIDEO_WIDTH / 2 - camX, -VIDEO_HEIGHT / 2 - camY);
  ctx.drawImage(cached, -OVERSCAN_X, -OVERSCAN_Y);
  ctx.restore();
}

export function drawVignette(ctx: CanvasRenderingContext2D, strength = 0.42) {
  const w = ctx.canvas.width || VIDEO_WIDTH;
  const h = ctx.canvas.height || VIDEO_HEIGHT;
  const maxDim = Math.max(w, h);
  ctx.save();
  const g = ctx.createRadialGradient(
    w / 2,
    h * 0.48,
    Math.min(w, h) * 0.36,
    w / 2,
    h * 0.5,
    maxDim * 0.66
  );
  g.addColorStop(0, 'rgba(13,20,31,0)');
  g.addColorStop(1, `rgba(13,20,31,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Original Articulated Puppet Character (drawChar) — Mode 1 Image Head Scoped!
// ---------------------------------------------------------------------------
export type ArmPose =
  | 'idle'
  | 'explain'
  | 'think'
  | 'shocked'
  | 'magnifying'
  | 'tiphat'
  | 'confident'
  | 'point'
  | 'celebrate';

export type CharEmotion =
  | 'curious'
  | 'shocked'
  | 'thinking'
  | 'excited'
  | 'confident';

export interface DrawCharOptions {
  x: number;
  y: number;
  scale?: number;
  t: number;
  /** Facing direction: -1 left, +1 right */
  face?: number;
  pose?: ArmPose;
  emotion?: CharEmotion;
  walkPhase?: number;
  squash?: number;
  /** STRICT SCOPE: true ONLY for channel host oriwood */
  imageHead?: boolean;
  headCanvas?: HTMLCanvasElement | null;
  showMissingPlaceholder?: boolean;
  torsoColor?: string;
  torsoShadow?: string;
  neckGaiter?: boolean;
}

export function drawChar(ctx: CanvasRenderingContext2D, opts: DrawCharOptions) {
  const s = opts.scale ?? 1;
  const t = opts.t;
  const face = opts.face ?? 0.35;
  const pose = opts.pose ?? 'idle';
  const emotion = opts.emotion ?? 'curious';
  const walk = opts.walkPhase ?? 0;
  const squash = opts.squash ?? 0; // >0 squash wider/shorter, <0 stretch taller

  const breath = 2.5 + 2.5 * Math.sin(t * 3.1);
  const walkBounce = walk > 0 ? Math.abs(Math.sin(walk)) * 10 : 0;
  const headSway = 0.025 * Math.sin(t * 2.2);

  ctx.save();
  ctx.translate(opts.x, opts.y);

  // Grounded contact shadow under feet
  ctx.save();
  ctx.fillStyle = 'rgba(20, 25, 31, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 82 * s, 18 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const sx = s * (1 + squash * 0.14);
  const sy = s * (1 - squash * 0.12);
  ctx.scale(sx, sy);

  const inkW = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PALETTE.ink;

  // --- LEGS (Articulated knees + stride) ---
  const strideL = walk > 0 ? Math.sin(walk) * 38 : 0;
  const liftL = walk > 0 ? Math.max(0, Math.cos(walk)) * 22 : 0;
  const strideR = walk > 0 ? -Math.sin(walk) * 38 : 0;
  const liftR = walk > 0 ? Math.max(0, -Math.cos(walk)) * 22 : 0;

  ctx.lineWidth = 10;
  // Left leg
  ctx.beginPath();
  ctx.moveTo(-24, -134 - walkBounce);
  ctx.quadraticCurveTo(-30 + strideL * 0.4, -68 - liftL, -24 + strideL, -liftL);
  ctx.stroke();
  // Foot tick
  ctx.beginPath();
  ctx.moveTo(-24 + strideL, -liftL);
  ctx.lineTo(-24 + strideL + (face >= 0 ? 18 : -18), -liftL);
  ctx.stroke();

  // Right leg
  ctx.beginPath();
  ctx.moveTo(24, -134 - walkBounce);
  ctx.quadraticCurveTo(30 + strideR * 0.4, -68 - liftR, 24 + strideR, -liftR);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(24 + strideR, -liftR);
  ctx.lineTo(24 + strideR + (face >= 0 ? 18 : -18), -liftR);
  ctx.stroke();

  // --- BODY GROUP (breathing + walk bounce) ---
  ctx.save();
  ctx.translate(0, -walkBounce - breath);

  // Back arm drawn behind torso when appropriate
  const drawArm = (
    shoulderX: number,
    shoulderY: number,
    elbowX: number,
    elbowY: number,
    handX: number,
    handY: number,
    prop?: 'magnifying'
  ) => {
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.quadraticCurveTo(elbowX, elbowY, handX, handY);
    ctx.stroke();

    // Skin hand circle
    ctx.fillStyle = PALETTE.skin;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(handX, handY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Attached magnifying glass prop tracked directly to wrist
    if (prop === 'magnifying') {
      ctx.save();
      ctx.translate(handX, handY);
      const tilt = -0.55 + Math.sin(t * 2.5) * 0.08;
      ctx.rotate(tilt);
      // Handle
      ctx.strokeStyle = '#5D4037';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(44, -44);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.strokeRect(2, -4, 1, 1); // anchor ink
      // Lens glass
      ctx.fillStyle = 'rgba(93, 224, 232, 0.34)';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(76, -76, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glass shine arc
      ctx.strokeStyle = PALETTE.white;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(76, -76, 30, -2.5, -1.5);
      ctx.stroke();
      ctx.restore();
    }
  };

  // Torso (charcoal athletic shirt, ZERO logos, rounded pill with cel-shadow)
  const torsoCol = opts.torsoColor ?? PALETTE.charcoal;
  const torsoSh = opts.torsoShadow ?? PALETTE.charcoalShadow;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-78, -338, 156, 214, 62);
  ctx.fillStyle = torsoCol;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Hard cel-shadow on right or left side opposite light
  ctx.fillStyle = torsoSh;
  ctx.fillRect(face >= 0 ? -80 : 18, -345, 68, 230);
  ctx.restore();
  ctx.lineWidth = inkW;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
  ctx.restore();

  // Signature white neck gaiter / scarf from user's drawing!
  if (opts.neckGaiter !== false) {
    ctx.save();
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-48, -356, 96, 36, 18);
    ctx.fill();
    ctx.stroke();
    // Fold line inside neck gaiter
    ctx.strokeStyle = '#CFD6DE';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-34, -336);
    ctx.quadraticCurveTo(0, -326, 34, -336);
    ctx.stroke();
    ctx.restore();
  }

  // Short ink neck
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, -356);
  ctx.lineTo(0, -372);
  ctx.stroke();

  // --- HEAD ---
  const headY = -444;
  ctx.save();
  ctx.translate(0, headY);

  // Subtle emotion tilt & sway
  const emoTilt =
    emotion === 'thinking'
      ? -0.09
      : emotion === 'shocked'
      ? -0.06 + Math.sin(t * 28) * 0.03
      : emotion === 'excited'
      ? 0.05 * Math.sin(t * 9)
      : 0;
  ctx.rotate(headSway + emoTilt);

  if (opts.imageHead) {
    // MODE 1 IMAGE HEAD — strictly scoped to oriwood!
    // Gentle 3/4 turn horizontal squash (max 12%), NEVER mirrored!
    const hSquash = 1 - Math.min(0.12, Math.abs(face) * 0.08);
    ctx.save();
    ctx.scale(hSquash, 1);

    const headR = 104;
    if (opts.headCanvas) {
      ctx.drawImage(
        opts.headCanvas,
        -headR * 1.08,
        -headR * 1.08,
        headR * 2.16,
        headR * 2.16
      );
    } else {
      // Neutral preview-only placeholder when image unloaded
      ctx.fillStyle = PALETTE.paper;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 0, headR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (opts.showMissingPlaceholder) {
        ctx.fillStyle = PALETTE.coral;
        ctx.font = `800 20px ${FONT_DISPLAY}`;
        ctx.textAlign = 'center';
        ctx.fillText('KARAKTER', 0, -10);
        ctx.fillText('GÖRSELİ YÜKLE', 0, 16);
      }
    }
    ctx.restore();

    // Emotion overlays drawn ON TOP (never redrawing the face!)
    if (emotion === 'shocked') {
      // Animated falling sweat drop + shock lines
      const dropY = -62 + ((t * 58) % 36);
      ctx.fillStyle = PALETTE.turquoiseLight;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(94, dropY - 14);
      ctx.quadraticCurveTo(108, dropY + 8, 94, dropY + 14);
      ctx.quadraticCurveTo(80, dropY + 8, 94, dropY - 14);
      ctx.fill();
      ctx.stroke();

      // Radiating shock ticks above cap
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 6;
      for (let k = -1; k <= 1; k++) {
        const ang = -Math.PI / 2 + k * 0.42;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 116, Math.sin(ang) * 116);
        ctx.lineTo(Math.cos(ang) * 144, Math.sin(ang) * 144);
        ctx.stroke();
      }
    } else if (emotion === 'excited' || emotion === 'confident') {
      // Subtle 4-point star sparkle near cap
      const sp = 0.75 + 0.25 * Math.sin(t * 7);
      ctx.save();
      ctx.translate(106, -78);
      ctx.scale(sp, sp);
      ctx.fillStyle = PALETTE.amber;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rr = i % 2 === 0 ? 18 : 6;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Normal procedural round head for any non-imageHead secondary puppet (NO ring/frame)
    ctx.fillStyle = PALETTE.skin;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const fx = face * 26;
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.ellipse(fx - 22, -8, 7, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(fx + 22, -8, 7, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(fx, 18, 16, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  ctx.restore();

  // --- ARMS (Articulated Poses) ---
  const shL = { x: -58, y: -286 };
  const shR = { x: 58, y: -286 };
  const wave = Math.sin(t * 4.2) * 10;

  if (pose === 'magnifying') {
    drawArm(shL.x, shL.y, -108, -210, -76, -148);
    drawArm(shR.x, shR.y, 128, -245, 168, -296 + wave * 0.5, 'magnifying');
  } else if (pose === 'shocked') {
    const j = Math.sin(t * 20) * 6;
    drawArm(shL.x, shL.y, -138, -320, -118 + j, -412);
    drawArm(shR.x, shR.y, 138, -320, 118 - j, -412);
  } else if (pose === 'think') {
    drawArm(shL.x, shL.y, -116, -210, -68, -158);
    // Hand to chin!
    drawArm(shR.x, shR.y, 136, -274, 34, -342);
  } else if (pose === 'tiphat') {
    // Signature cap-tap gesture!
    const tap = Math.sin(t * 5) * 6;
    drawArm(shL.x, shL.y, -114, -220, -82, -148);
    drawArm(shR.x, shR.y, 145, -370, 58, -514 + tap);
  } else if (pose === 'explain') {
    drawArm(shL.x, shL.y, -130, -255, -148, -296 + wave);
    drawArm(shR.x, shR.y, 134, -250, 166, -310 - wave);
  } else if (pose === 'point') {
    drawArm(shL.x, shL.y, -106, -205, -74, -150);
    drawArm(shR.x, shR.y, 134, -295, 198, -338 + wave * 0.4);
  } else if (pose === 'confident') {
    // Hands on hips / confident nod
    drawArm(shL.x, shL.y, -124, -222, -74, -166);
    drawArm(shR.x, shR.y, 124, -222, 74, -166);
  } else if (pose === 'celebrate') {
    drawArm(shL.x, shL.y, -135, -355, -116, -455 + wave);
    drawArm(shR.x, shR.y, 135, -355, 116, -455 - wave);
  } else {
    // idle
    const sway = Math.sin(t * 2.4) * 8;
    drawArm(shL.x, shL.y, -104, -210, -90, -142 + sway);
    drawArm(shR.x, shR.y, 104, -210, 90, -142 - sway);
  }

  ctx.restore(); // body group
  ctx.restore(); // root
}

// ---------------------------------------------------------------------------
// Species-Specific Bombardier Beetle (Brachinus) — Original Cel-Shaded Vector
// ---------------------------------------------------------------------------
export interface BeetleOptions {
  x: number;
  y: number;
  scale?: number;
  t: number;
  facing?: 1 | -1; // 1 = head right, -1 = head left
  walkSpeed?: number;
  abdomenLift?: number; // 0..1 when aiming rear nozzle!
  sprayIntensity?: number; // 0..1 firing 100°C jet!
}

export function drawBombardierBeetle(
  ctx: CanvasRenderingContext2D,
  opts: BeetleOptions
) {
  const s = opts.scale ?? 1;
  const t = opts.t;
  const facing = opts.facing ?? -1;
  const walk = opts.walkSpeed ? t * opts.walkSpeed : 0;
  const lift = opts.abdomenLift ?? 0;
  const spray = opts.sprayIntensity ?? 0;

  ctx.save();
  ctx.translate(opts.x, opts.y);

  // Contact shadow
  ctx.fillStyle = 'rgba(20, 25, 31, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 14 * s, 72 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(facing * s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 6 articulated amber-orange legs (3 visible front side + 3 subtle far side)
  const legAnchors = [-24, 4, 30];
  legAnchors.forEach((lx, idx) => {
    const phase = walk + idx * 2.1;
    const step = opts.walkSpeed ? Math.sin(phase) * 12 : 0;
    const up = opts.walkSpeed ? Math.max(0, Math.cos(phase)) * 8 : 0;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(lx, -6);
    ctx.lineTo(lx - 12 + step * 0.5, 16 - up);
    ctx.lineTo(lx - 22 + step, 24 - up);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.amberDark;
    ctx.lineWidth = 4;
    ctx.stroke();
  });

  // --- REAR ABDOMEN & COBALT WING COVERS (ELYTRA) ---
  ctx.save();
  ctx.translate(10, -16);
  ctx.rotate(-lift * 0.36);

  // Rear nozzle tip (points left when facing = 1, right when facing = -1)
  ctx.fillStyle = PALETTE.amberDark;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(-64, 4, 16, 11, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pressurized 100°C boiling spray + billowing steam jet!
  if (spray > 0.02) {
    ctx.save();
    ctx.translate(-74, 2);
    const len = 320 * spray;
    // Outer hot steam cone
    const coneGrad = ctx.createLinearGradient(0, 0, -len, -45);
    coneGrad.addColorStop(0, 'rgba(255, 246, 220, 0.96)');
    coneGrad.addColorStop(0.35, 'rgba(244, 184, 58, 0.85)');
    coneGrad.addColorStop(0.75, 'rgba(217, 72, 59, 0.65)');
    coneGrad.addColorStop(1, 'rgba(247, 248, 250, 0.0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-len, -84 * spray);
    ctx.lineTo(-len, 52 * spray);
    ctx.closePath();
    ctx.fill();

    // Pulsed high-speed droplets & steam puffs along jet
    for (let i = 0; i < 10; i++) {
      const f = ((i / 10 + t * 5.2) % 1) * spray;
      const px = -14 - f * len * 1.05;
      const py = -12 * f + Math.sin(i * 3.1 + t * 24) * (10 + f * 34);
      const pr = 8 + f * 26;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(255,255,255,0.88)' : 'rgba(244, 184, 58, 0.78)';
      ctx.strokeStyle = 'rgba(20,25,31,0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      if (i % 2 === 0) ctx.stroke();
    }
    ctx.restore();
  }

  // Iridescent Cobalt-Navy Elytra (wing cover)
  ctx.fillStyle = PALETTE.cobalt;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(-20, -4, 48, 30, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Cel-shadow + turquoise iridescent sheen on elytra
  ctx.save();
  ctx.clip();
  ctx.fillStyle = PALETTE.cobaltDark;
  ctx.fillRect(-74, 4, 110, 32);
  ctx.fillStyle = 'rgba(20, 184, 196, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-18, -19, 32, 8, -0.1, 0, Math.PI * 2);
  ctx.fill();
  // Subtle wing ridges
  ctx.strokeStyle = 'rgba(20,25,31,0.35)';
  ctx.lineWidth = 2.5;
  for (let r = -12; r <= 12; r += 8) {
    ctx.beginPath();
    ctx.moveTo(-64, r);
    ctx.quadraticCurveTo(-20, r - 6, 26, r);
    ctx.stroke();
  }
  ctx.restore();
  ctx.stroke(); // re-stroke elytra ink outline
  ctx.restore();

  // --- AMBER PRONOTUM (THORAX) ---
  ctx.fillStyle = PALETTE.amber;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(30, -18, 22, 18, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // --- AMBER HEAD & ANTENNAE ---
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.ellipse(54, -14, 18, 15, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eye dot (no circle/frame!)
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(60, -18, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Expressive antennae wigging smoothly
  const antWig = Math.sin(t * 7.5) * 6;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(68, -20);
  ctx.quadraticCurveTo(88, -42 + antWig, 102, -32 + antWig);
  ctx.moveTo(68, -14);
  ctx.quadraticCurveTo(90, -24 - antWig * 0.6, 104, -10 - antWig * 0.6);
  ctx.stroke();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Expressive Cel-Shaded Green Tree Frog (100% Vector, NO Ring/Frame!)
// ---------------------------------------------------------------------------
export interface FrogOptions {
  x: number;
  y: number;
  scale?: number;
  t: number;
  facing?: 1 | -1; // -1 = facing left toward beetle
  state?: 'crouch' | 'leap' | 'tongue' | 'recoiling' | 'retreat';
  tongueLen?: number; // 0..1
}

export function drawTreeFrog(ctx: CanvasRenderingContext2D, opts: FrogOptions) {
  const s = opts.scale ?? 1;
  const t = opts.t;
  const facing = opts.facing ?? -1;
  const st = opts.state ?? 'crouch';
  const tongue = opts.tongueLen ?? 0;

  ctx.save();
  ctx.translate(opts.x, opts.y);

  // Contact shadow (smaller when leaping!)
  const shScale = st === 'leap' || st === 'recoiling' ? 0.65 : 1;
  ctx.fillStyle = 'rgba(20, 25, 31, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 12 * s, 95 * s * shScale, 20 * s * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(facing * s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const bodyTilt =
    st === 'leap'
      ? -0.22
      : st === 'recoiling'
      ? -0.34 + Math.sin(t * 28) * 0.08
      : st === 'tongue'
      ? 0.08
      : 0;
  ctx.rotate(bodyTilt);

  // Folded / extended hind leg
  ctx.fillStyle = PALETTE.oliveDark;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  if (st === 'leap' || st === 'recoiling') {
    ctx.ellipse(-64, 18, 52, 22, -0.45, 0, Math.PI * 2);
  } else {
    ctx.ellipse(-42, -8, 46, 30, -0.2, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // Webbed back foot
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-62, 16);
  ctx.lineTo(-92, 18);
  ctx.moveTo(-76, 17);
  ctx.lineTo(-96, 8);
  ctx.stroke();

  // Main chubby green frog body
  ctx.fillStyle = PALETTE.olive;
  ctx.beginPath();
  ctx.ellipse(0, -34, 82, 56, -0.06, 0, Math.PI * 2);
  ctx.fill();

  // Warm cream belly patch clipped inside body
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#EBF3C5';
  ctx.beginPath();
  ctx.ellipse(26, 2, 58, 34, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 6.5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Front arm/leg
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  if (st === 'recoiling') {
    // Arms flailing up in shock!
    ctx.moveTo(36, -18);
    ctx.lineTo(74, -64 + Math.sin(t * 22) * 12);
  } else {
    ctx.moveTo(36, -16);
    ctx.lineTo(54, 16);
    ctx.lineTo(72, 16);
  }
  ctx.stroke();

  // Mouth & Pink Tongue!
  if (tongue > 0.02) {
    // Open mouth interior
    ctx.fillStyle = '#7A1E2B';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(72, -30, 18, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shoot out pink tongue
    const tx = 74 + tongue * 210;
    ctx.strokeStyle = '#FF7E9D';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(72, -30);
    ctx.quadraticCurveTo(74 + tongue * 110, -44, tx, -22);
    ctx.stroke();
    ctx.fillStyle = '#FF7E9D';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(tx, -22, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (st === 'recoiling') {
    // Coughing O mouth + steam wisps
    ctx.fillStyle = '#7A1E2B';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(68, -24, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Wide frog smile/determined line
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(42, -26);
    ctx.quadraticCurveTo(64, -20, 82, -28);
    ctx.stroke();
  }

  // Bulging frog eyes on top of head
  const drawFrogEye = (ex: number, ey: number, r: number) => {
    ctx.fillStyle = PALETTE.olive;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(ex, ey, r + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.arc(ex + 2, ey, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (st === 'recoiling') {
      // Wide shocked tiny pinpoint pupil!
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      ctx.arc(ex + 2, ey, r - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(ex + 4, ey, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.ellipse(ex + 5, ey, 6, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      ctx.arc(ex + 7, ey - 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawFrogEye(34, -84, 16);
  drawFrogEye(64, -78, 17);

  ctx.restore();
}
