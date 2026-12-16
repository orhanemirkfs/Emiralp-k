import {
  PALETTE,
  PROJECT_SLUG,
  PROJECT_TITLE,
  ShotSpec,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from './timeline';

export interface StandaloneHtmlParams {
  shots: ShotSpec[];
  duration: number;
  watermarkText: string;
  showWatermark: boolean;
  headDataUrl: string | null;
  title?: string;
  slug?: string;
  width?: number;
  height?: number;
  aspect?: '9:16' | '16:9';
}

/**
 * Generates a completely self-contained single-file HTML production app
 * for the active oriwoodkid episode (9:16 Shorts or 16:9 Widescreen).
 */
export function buildStandaloneHtml(params: StandaloneHtmlParams): string {
  const activeTitle = params.title || PROJECT_TITLE;
  const activeSlug = params.slug || PROJECT_SLUG;
  const outWidth = params.width || VIDEO_WIDTH;
  const outHeight = params.height || VIDEO_HEIGHT;
  const isWide = (params.aspect ?? (outWidth > outHeight ? '16:9' : '9:16')) === '16:9';
  const formatLabel = isWide ? '16:9 Yatay' : '9:16 Shorts';
  const safeShotsJson = JSON.stringify(params.shots).replace(/</g, '\\u003c');
  const safePaletteJson = JSON.stringify(PALETTE);
  const safeWatermark = JSON.stringify(params.watermarkText);
  const safeHeadData = JSON.stringify(params.headDataUrl || '');
  const endTag = '</' + 'script>';

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>oriwoodkid — ${activeTitle} (${formatLabel})</title>
<style>
  :root { --bg:#f3f5f8; --surf:#ffffff; --bdr:#dfe4ec; --ink:#14191f; --muted:#566270; --acc:#14b8c4; --coral:#d9483b; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ink); font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif; }
  header { background:var(--surf); border-bottom:1px solid var(--bdr); padding:14px 24px; display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; }
  .brand { font-weight:800; font-size:18px; letter-spacing:-0.02em; }
  .meta { font-size:13px; color:var(--muted); font-variant-numeric:tabular-nums; }
  main { max-width:1360px; margin:20px auto; padding:0 20px 32px; display:grid; grid-template-columns: ${isWide ? 'minmax(440px, 1.45fr) 1fr' : 'minmax(280px, 420px) 1fr'}; gap:24px; align-items:start; }
  @media (max-width:960px) { main { grid-template-columns:1fr; } }
  .stage-card, .panel { background:var(--surf); border:1px solid var(--bdr); border-radius:14px; padding:16px; }
  .canvas-wrap { position:relative; width:100%; aspect-ratio:${isWide ? '16/9' : '9/16'}; background:#101e1b; border-radius:10px; overflow:hidden; }
  canvas#stage { width:100%; height:100%; display:block; }
  .transport { display:flex; align-items:center; gap:8px; margin-top:12px; flex-wrap:wrap; }
  button { cursor:pointer; border:1px solid var(--bdr); background:var(--surf); color:var(--ink); padding:8px 14px; border-radius:8px; font-weight:600; font-size:13px; }
  button.primary { background:var(--ink); color:#fff; border-color:var(--ink); }
  button.accent { background:var(--acc); color:#fff; border-color:var(--acc); }
  button:disabled { opacity:0.45; cursor:not-allowed; }
  input[type="range"] { accent-color:var(--acc); }
  .scrub { flex:1; min-width:120px; }
  .timecode { font-size:12px; font-variant-numeric:tabular-nums; color:var(--muted); min-width:92px; text-align:right; }
  .section { padding:14px 0; border-bottom:1px solid var(--bdr); }
  .section:last-child { border-bottom:none; padding-bottom:0; }
  .section h3 { margin:0 0 10px; font-size:14px; font-weight:700; }
  .row { display:flex; align-items:center; justify-content:space-between; gap:12px; margin:8px 0; font-size:13px; }
  .status { font-size:12px; color:var(--muted); margin-top:6px; line-height:1.45; }
  .err { color:var(--coral); font-weight:600; }
  input[type="text"] { border:1px solid var(--bdr); border-radius:8px; padding:7px 10px; font-size:13px; width:180px; }
  .shot-list { max-height:260px; overflow:auto; border:1px solid var(--bdr); border-radius:8px; }
  .shot-item { padding:8px 10px; border-bottom:1px solid var(--bdr); font-size:12px; cursor:pointer; display:flex; justify-content:space-between; gap:8px; }
  .shot-item:hover { background:#f7f9fc; }
  .shot-item:last-child { border-bottom:none; }
  footer { text-align:center; padding:16px; font-size:12px; color:var(--muted); border-top:1px solid var(--bdr); }
</style>
</head>
<body>
<header>
  <div class="brand">oriwoodkid Stüdyo</div>
  <div class="meta">${formatLabel} · ${outWidth}×${outHeight} · 30 fps · ${activeTitle}</div>
  <button id="btnExportTop" class="primary">MP4 İndir</button>
</header>

<main>
  <section class="stage-card">
    <div class="canvas-wrap">
      <canvas id="stage" width="${outWidth}" height="${outHeight}"></canvas>
    </div>
    <div class="transport">
      <button id="btnPlay" class="primary">Oynat</button>
      <button id="btnRestart">Başa Sar</button>
      <input id="scrubber" class="scrub" type="range" min="0" max="${params.duration}" step="0.033" value="0" />
      <span id="timecode" class="timecode">00.0 / ${params.duration.toFixed(1)} sn</span>
    </div>
    <div class="transport">
      <label style="font-size:12px;display:flex;align-items:center;gap:6px;"><input id="chkSafe" type="checkbox" /> Güvenli alan rehberi</label>
      <label style="font-size:12px;display:flex;align-items:center;gap:6px;"><input id="chkMute" type="checkbox" /> Sessize al</label>
    </div>
    <div id="captionBar" class="status"></div>
  </section>

  <section class="panel">
    <div class="section">
      <h3>1. Seslendirme Dosyası (MP3 / WAV / M4A)</h3>
      <div class="row"><input id="audioInput" type="file" accept="audio/*" /></div>
      <div id="audioStatus" class="status">Seslendirme seçilmedi — sanal saatle önizleyebilir veya ses dosyanı yükleyip MP4 indirebilirsin.</div>
    </div>

    <div class="section">
      <h3>2. Karakter Görseli (oriwood · Mod 1)</h3>
      <div class="row"><input id="charInput" type="file" accept="image/png,image/jpeg,image/webp" /></div>
      <div class="row"><span>Yakınlaştır</span><input id="cropZoom" type="range" min="1" max="4" step="0.05" value="2.25" /></div>
      <div class="row"><span>Yatay (X)</span><input id="cropX" type="range" min="0.1" max="0.95" step="0.01" value="0.815" /></div>
      <div class="row"><span>Dikey (Y)</span><input id="cropY" type="range" min="0.1" max="0.9" step="0.01" value="0.49" /></div>
    </div>

    <div class="section">
      <h3>3. Kanal Filigranı & Dışa Aktarım</h3>
      <div class="row"><label>Kanal etiketi</label><input id="watermarkInput" type="text" value="" /></div>
      <div class="row">
        <label style="display:flex;align-items:center;gap:6px;"><input id="chkWatermark" type="checkbox" ${params.showWatermark ? 'checked' : ''} /> Filigranı göster</label>
        <select id="resSelect" style="padding:6px 10px;border-radius:8px;border:1px solid var(--bdr);font-size:13px;">
          <option value="1080p">${outWidth}×${outHeight} (Full HD)</option>
          <option value="720p">${isWide ? '1280×720' : '720×1280'} (Hızlı Taslak)</option>
        </select>
      </div>
      <div class="row" style="margin-top:12px;">
        <button id="btnExport" class="accent">MP4 İndir (30 fps)</button>
        <button id="btnCancelExport" style="display:none;">İptal Et</button>
      </div>
      <div id="exportStatus" class="status"></div>
    </div>

    <div class="section">
      <h3>4. Sahne Akışı</h3>
      <div id="shotList" class="shot-list"></div>
    </div>
  </section>
</main>

<footer>Prompt: @furkanxtopal</footer>

<script>
(() => {
  const W = ${outWidth}, H = ${outHeight}, FPS = ${VIDEO_FPS}, IS_WIDE = ${isWide ? 'true' : 'false'};
  const PALETTE = ${safePaletteJson};
  let SHOTS = ${safeShotsJson};
  window.DURATION = ${params.duration};

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const scrubber = document.getElementById('scrubber');
  const timecode = document.getElementById('timecode');
  const captionBar = document.getElementById('captionBar');
  const audioStatus = document.getElementById('audioStatus');
  const exportStatus = document.getElementById('exportStatus');
  const watermarkInput = document.getElementById('watermarkInput');
  const chkWatermark = document.getElementById('chkWatermark');
  const chkSafe = document.getElementById('chkSafe');
  const chkMute = document.getElementById('chkMute');
  const resSelect = document.getElementById('resSelect');
  const btnPlay = document.getElementById('btnPlay');
  const btnRestart = document.getElementById('btnRestart');
  const btnExport = document.getElementById('btnExport');
  const btnExportTop = document.getElementById('btnExportTop');
  const btnCancelExport = document.getElementById('btnCancelExport');
  const shotListEl = document.getElementById('shotList');

  watermarkInput.value = ${safeWatermark};

  let headImg = null, headCanvas = null, audioCtx = null, narrationBuffer = null;
  let playing = false, currentT = 0, playStartWall = 0, playStartOffset = 0, activeSource = null, rafId = 0, abortCtrl = null;

  const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const remap = (t, a, b) => b <= a ? (t >= b ? 1 : 0) : clamp01((t - a) / (b - a));
  const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  const trUp = (s) => s.toLocaleUpperCase('tr-TR');

  function bakeHead() {
    if (!headImg) return;
    const size = 320, r = size * 0.45, cx = size / 2, cy = size / 2;
    const off = document.createElement('canvas'); off.width = size; off.height = size;
    const c = off.getContext('2d');
    c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
    c.fillStyle = PALETTE.paper; c.fillRect(0, 0, size, size);
    const iw = headImg.naturalWidth || headImg.width, ih = headImg.naturalHeight || headImg.height;
    const zoom = parseFloat(document.getElementById('cropZoom').value);
    const rx = parseFloat(document.getElementById('cropX').value);
    const ry = parseFloat(document.getElementById('cropY').value);
    const side = Math.min(iw, ih) / zoom;
    c.drawImage(headImg, rx * iw - side / 2, ry * ih - side / 2, side, side, cx - r, cy - r, r * 2, r * 2);
    c.restore();
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.lineWidth = 11; c.strokeStyle = PALETTE.ink; c.stroke();
    headCanvas = off; window.renderAt(currentT);
  }

  const embeddedHead = ${safeHeadData};
  if (embeddedHead) {
    const im = new Image();
    im.onload = () => { headCanvas = document.createElement('canvas'); headCanvas.width = 320; headCanvas.height = 320; headCanvas.getContext('2d').drawImage(im, 0, 0, 320, 320); window.renderAt(currentT); };
    im.src = embeddedHead;
  }

  function drawChar(c, x, y, s, t, pose, walkPhase) {
    const breath = 2.5 + 2.5 * Math.sin(t * 3.1);
    const bounce = walkPhase ? Math.abs(Math.sin(walkPhase)) * 10 : 0;
    c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = PALETTE.ink; c.lineWidth = 10;
    const st = walkPhase ? Math.sin(walkPhase) * 34 : 0;
    c.beginPath(); c.moveTo(-24, -134 - bounce); c.lineTo(-24 + st, 0); c.moveTo(24, -134 - bounce); c.lineTo(24 - st, 0); c.stroke();
    c.translate(0, -bounce - breath);
    c.fillStyle = PALETTE.charcoal; c.beginPath(); c.roundRect(-78, -338, 156, 214, 62); c.fill(); c.lineWidth = 7; c.stroke();
    c.fillStyle = PALETTE.white; c.beginPath(); c.roundRect(-48, -356, 96, 36, 18); c.fill(); c.stroke();
    c.save(); c.translate(0, -444);
    if (headCanvas) c.drawImage(headCanvas, -112, -112, 224, 224);
    else { c.fillStyle = PALETTE.paper; c.beginPath(); c.arc(0, 0, 102, 0, Math.PI * 2); c.fill(); c.stroke(); }
    c.restore();
    const arm = (x0, y0, x1, y1, x2, y2) => {
      c.strokeStyle = PALETTE.ink; c.lineWidth = 10; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke();
      c.fillStyle = PALETTE.skin; c.lineWidth = 5; c.beginPath(); c.arc(x2, y2, 15, 0, Math.PI * 2); c.fill(); c.stroke();
    };
    if (pose === 'point') { arm(-58, -286, -106, -205, -74, -150); arm(58, -286, 134, -295, 198, -338); }
    else if (pose === 'tiphat') { arm(-58, -286, -114, -220, -82, -148); arm(58, -286, 145, -370, 58, -514); }
    else { arm(-58, -286, -124, -250, -140, -288); arm(58, -286, 128, -250, 160, -296); }
    c.restore();
  }

  function drawBird(c, x, y, s, facing, peck, sponge) {
    c.save(); c.translate(x, y); c.scale(facing * s, s); c.lineCap = 'round'; c.lineJoin = 'round';
    c.fillStyle = PALETTE.white; c.strokeStyle = PALETTE.ink; c.lineWidth = 7;
    c.beginPath(); c.ellipse(0, -10, 48, 72, 0.22, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = PALETTE.charcoal; c.beginPath(); c.ellipse(-20, -2, 34, 62, 0.28, 0, Math.PI * 2); c.fill(); c.stroke();
    c.save(); c.translate(18, -68); c.rotate(peck ? Math.pow(Math.max(0, Math.sin(peck)), 3) * 0.42 - 0.14 : 0);
    c.fillStyle = '#394654'; c.beginPath(); c.moveTo(28, -26); c.lineTo(116, -12); c.lineTo(28, 2); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = PALETTE.white; c.beginPath(); c.ellipse(2, -22, 38, 34, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = PALETTE.coral; c.beginPath(); c.arc(-24, -34, 16, 0, Math.PI * 2); c.fill();
    c.fillStyle = PALETTE.ink; c.beginPath(); c.arc(16, -24, 6, 0, Math.PI * 2); c.fill();
    if (sponge) { c.fillStyle = '#F7D44C'; c.beginPath(); c.roundRect(-48, -94, 102, 50, 12); c.fill(); c.stroke(); }
    c.restore(); c.restore();
  }

  function drawPop(c, txt, x, y, fill, size) {
    c.save(); c.translate(x, y); c.transform(1, 0, -0.14, 1, 0, 0);
    c.font = '900 italic ' + size + 'px "Comic Sans MS", cursive, sans-serif';
    c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = PALETTE.ink; c.strokeText(trUp(txt), 0, 0);
    c.fillStyle = fill; c.fillText(trUp(txt), 0, 0); c.restore();
  }

  function renderAtInternal(t, targetCtx, isExporting) {
    const safeT = Math.max(0, t);
    let shot = SHOTS[SHOTS.length - 1];
    for (let i = 0; i < SHOTS.length; i++) { if (safeT < SHOTS[i].end) { shot = SHOTS[i]; break; } }
    const lt = Math.max(0, safeT - shot.start);
    const dur = Math.max(0.01, shot.end - shot.start);
    targetCtx.clearRect(0, 0, W, H);

    if (shot.kind === 'versus_myth') {
      targetCtx.fillStyle = '#CFEAF5'; targetCtx.fillRect(0, 0, W, 935);
      targetCtx.fillStyle = '#F6D2B8'; targetCtx.fillRect(0, 935, W, H - 935);
      drawBird(targetCtx, 470, 660, 1.85, 1, 0, true);
      drawBird(targetCtx, 610, 1340, 1.5, 1, lt * 18, false);
      drawChar(targetCtx, 225, 1515, 0.92, lt, 'point', 0);
      drawPop(targetCtx, lt > dur * 0.5 ? 'EFSANE!' : 'SÜNGER KASK?', 475, 340, PALETTE.coralLight, 64);
    } else if (shot.kind === 'trunk_hammer') {
      targetCtx.fillStyle = '#599B7F'; targetCtx.fillRect(0, 0, W, H);
      targetCtx.fillStyle = PALETTE.wood; targetCtx.fillRect(685, 0, 420, H);
      drawBird(targetCtx, 525, 1005, 2.0, 1, lt * 26, false);
      drawPop(targetCtx, '20 VURUŞ / SANİYE', 360, 480, PALETTE.amber, 58);
    } else if (shot.kind === 'chalkboard_hammer_lab') {
      targetCtx.fillStyle = PALETTE.chalkboard; targetCtx.fillRect(0, 0, W, H);
      drawChar(targetCtx, 245, 1515, 1.05, lt, 'point', 0);
      drawPop(targetCtx, 'SERT ÇEKİÇ GİBİ!', 500, 460, PALETTE.amber, 64);
    } else if (shot.kind === 'skull_impact_xray') {
      targetCtx.fillStyle = '#172330'; targetCtx.fillRect(0, 0, W, H);
      targetCtx.strokeStyle = PALETTE.white; targetCtx.lineWidth = 8;
      targetCtx.beginPath(); targetCtx.ellipse(390, 900, 170, 140, 0, 0, Math.PI * 2); targetCtx.stroke();
      drawPop(targetCtx, 'DOĞRUDAN BEYNE İLETİLİR!', 475, 440, PALETTE.coralLight, 54);
    } else if (shot.kind === 'brain_scale_balance') {
      targetCtx.fillStyle = PALETTE.paper; targetCtx.fillRect(0, 0, W, H);
      drawPop(targetCtx, 'YALNIZCA ~2 GRAM!', 475, 460, PALETTE.turquoise, 64);
    } else if (shot.kind === 'pressure_chart_board') {
      targetCtx.fillStyle = PALETTE.chalkboard; targetCtx.fillRect(0, 0, W, H);
      targetCtx.fillStyle = PALETTE.coral; targetCtx.fillRect(240, 620, 160, 520);
      targetCtx.fillStyle = PALETTE.turquoise; targetCtx.fillRect(540, 990, 160, 150);
      drawChar(targetCtx, 205, 1555, 0.88, lt, 'point', 0);
      drawPop(targetCtx, 'SARSINTI EŞİĞİNİN ALTINDA', 475, 360, PALETTE.turquoiseLight, 48);
    } else if (shot.kind === 'woodland_opinion') {
      targetCtx.fillStyle = '#4FA9D8'; targetCtx.fillRect(0, 0, W, 1100);
      targetCtx.fillStyle = '#E6C287'; targetCtx.fillRect(0, 1100, W, 820);
      drawBird(targetCtx, 695, 910, 1.38, -1, 0, false);
      drawChar(targetCtx, lerp(-100, 275, easeOut(remap(lt, 0, 1.0))), 1495, 1.18, lt, lt < 2 ? 'tiphat' : 'explain', lt < 1 ? lt * 10 : 0);
      targetCtx.fillStyle = PALETTE.paper; targetCtx.strokeStyle = PALETTE.ink; targetCtx.lineWidth = 6;
      targetCtx.beginPath(); targetCtx.roundRect(70, 272, 820, 220, 18); targetCtx.fill(); targetCtx.stroke();
      targetCtx.fillStyle = PALETTE.cobalt; targetCtx.font = '900 24px sans-serif'; targetCtx.fillText('ÖĞRENCİ SAHA DEFTERİ · BENİM YORUMUM', 110, 330);
      targetCtx.fillStyle = PALETTE.ink; targetCtx.font = '700 32px "Comic Sans MS", cursive, sans-serif'; targetCtx.fillText('Bu milimetrik fizik uyumu tam bir yaratılış harikası.', 110, 408);
    } else if (shot.kind.startsWith('beetle_')) {
      const bgCol =
        shot.kind === 'beetle_two_chambers' || shot.kind === 'beetle_reaction_chamber'
          ? PALETTE.cobaltDark
          : shot.kind === 'beetle_specimen_card'
          ? PALETTE.paper
          : shot.kind === 'beetle_comic_finale'
          ? PALETTE.nightBg
          : '#57963A';
      targetCtx.fillStyle = bgCol; targetCtx.fillRect(0, 0, W, H);
      if (shot.kind === 'beetle_curious_question' || shot.kind === 'beetle_pulsed_jet' || shot.kind === 'beetle_mediterranean_opinion' || shot.kind === 'beetle_comic_finale') {
        drawChar(targetCtx, 260, 1500, 1.05, lt, shot.kind === 'beetle_comic_finale' ? 'tiphat' : 'explain', 0);
      }
      drawPop(targetCtx, shot.title, 480, 440, PALETTE.amber, 50);
    } else if (shot.kind.startsWith('jelly_')) {
      const bgCol =
        shot.kind === 'jelly_scale_mediterranean' || shot.kind === 'jelly_butterfly_gag'
          ? PALETTE.paper
          : shot.kind === 'jelly_comic_finale'
          ? PALETTE.nightBg
          : '#0F6A8C';
      targetCtx.fillStyle = bgCol; targetCtx.fillRect(0, 0, W, H);
      if (shot.kind === 'jelly_butterfly_gag' || shot.kind === 'jelly_akdeniz_opinion' || shot.kind === 'jelly_comic_finale') {
        drawChar(targetCtx, 260, 1500, 1.05, lt, shot.kind === 'jelly_comic_finale' ? 'tiphat' : 'explain', 0);
      }
      drawPop(targetCtx, shot.title, 480, 440, PALETTE.amber, 50);
    } else if (shot.kind.startsWith('bio_')) {
      const bgCol = shot.kind === 'bio_color_vision' ? PALETTE.paper : shot.kind === 'bio_energy_strategy' ? PALETTE.chalkboardDark : '#111A26';
      targetCtx.fillStyle = bgCol; targetCtx.fillRect(0, 0, W, H);
      drawChar(targetCtx, 280, H - 120, 0.92, lt, shot.kind === 'bio_closing_harmony' ? 'tiphat' : 'explain', 0);
      drawPop(targetCtx, shot.title, W * 0.56, H * 0.34, PALETTE.amber, 54);
    } else {
      targetCtx.fillStyle = PALETTE.nightBg; targetCtx.fillRect(0, 0, W, H);
      targetCtx.fillStyle = PALETTE.paper; targetCtx.strokeStyle = PALETTE.white; targetCtx.lineWidth = 10;
      targetCtx.beginPath(); targetCtx.roundRect(62, 680, 836, 760, 16); targetCtx.fill(); targetCtx.stroke();
      drawChar(targetCtx, 275, 1420, 1.05, lt, 'explain', 0);
      drawPop(targetCtx, 'SÜNGER DEĞİL, ÖLÇEK!', 480, 440, PALETTE.amber, 62);
    }

    if (chkWatermark.checked && watermarkInput.value.trim()) {
      targetCtx.save(); targetCtx.globalAlpha = 0.42; targetCtx.font = '800 28px sans-serif';
      targetCtx.fillStyle = '#fff'; targetCtx.strokeStyle = 'rgba(0,0,0,0.6)'; targetCtx.lineWidth = 5;
      const wx = IS_WIDE ? 54 : 64, wy = IS_WIDE ? 48 : 212;
      targetCtx.strokeText(watermarkInput.value, wx, wy); targetCtx.fillText(watermarkInput.value, wx, wy); targetCtx.restore();
    }
    if (chkSafe.checked && !isExporting) {
      targetCtx.fillStyle = 'rgba(217,72,59,0.22)';
      if (IS_WIDE) { targetCtx.fillRect(0, 0, W, 65); targetCtx.fillRect(0, H - 140, W, 140); }
      else { targetCtx.fillRect(0, 0, W, 230); targetCtx.fillRect(0, H - 384, W, 384); targetCtx.fillRect(W - 162, 230, 162, H - 614); }
    }
    if (!isExporting) captionBar.textContent = 'Sahne ' + shot.index + ': ' + shot.spoken;
  }

  window.renderAt = (t) => renderAtInternal(t, ctx, false);

  function renderShotList() {
    shotListEl.innerHTML = '';
    SHOTS.forEach((s) => {
      const div = document.createElement('div');
      div.className = 'shot-item';
      div.innerHTML = '<span><strong>' + s.index + '.</strong> ' + s.title + '</span><span>' + s.start.toFixed(1) + '–' + s.end.toFixed(1) + ' sn</span>';
      div.onclick = () => { stopPlayback(); currentT = s.start; scrubber.value = String(currentT); updateTimeLabel(); window.renderAt(currentT); };
      shotListEl.appendChild(div);
    });
  }

  function updateTimeLabel() { timecode.textContent = currentT.toFixed(1).padStart(4, '0') + ' / ' + window.DURATION.toFixed(1) + ' sn'; }
  function stopPlayback() { playing = false; btnPlay.textContent = 'Oynat'; cancelAnimationFrame(rafId); if (activeSource) { try { activeSource.stop(); } catch {} activeSource = null; } }

  function startPlayback() {
    if (currentT >= window.DURATION - 0.05) currentT = 0;
    playing = true; btnPlay.textContent = 'Duraklat'; playStartOffset = currentT; playStartWall = performance.now() / 1000;
    if (narrationBuffer && !chkMute.checked) {
      if (!audioCtx) audioCtx = new AudioContext();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const src = audioCtx.createBufferSource(); src.buffer = narrationBuffer; src.connect(audioCtx.destination); src.start(0, currentT); activeSource = src;
    }
    const tick = () => {
      if (!playing) return;
      currentT = playStartOffset + (performance.now() / 1000 - playStartWall);
      if (currentT >= window.DURATION) { currentT = window.DURATION; stopPlayback(); }
      scrubber.value = String(currentT); updateTimeLabel(); window.renderAt(currentT);
      if (playing) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  btnPlay.onclick = () => playing ? stopPlayback() : startPlayback();
  btnRestart.onclick = () => { stopPlayback(); currentT = 0; scrubber.value = '0'; updateTimeLabel(); window.renderAt(0); };
  scrubber.oninput = () => { stopPlayback(); currentT = parseFloat(scrubber.value); updateTimeLabel(); window.renderAt(currentT); };
  chkSafe.onchange = () => window.renderAt(currentT);
  chkWatermark.onchange = () => window.renderAt(currentT);
  watermarkInput.oninput = () => window.renderAt(currentT);
  ['cropZoom', 'cropX', 'cropY'].forEach((id) => { document.getElementById(id).oninput = bakeHead; });

  document.getElementById('charInput').onchange = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { const im = new Image(); im.onload = () => { headImg = im; bakeHead(); }; im.src = reader.result; };
    reader.readAsDataURL(file);
  };

  document.getElementById('audioInput').onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    stopPlayback(); audioStatus.textContent = 'Ses dosyası çözümleniyor...';
    try {
      if (!audioCtx) audioCtx = new AudioContext();
      const arr = await file.arrayBuffer(); narrationBuffer = await audioCtx.decodeAudioData(arr);
      const oldDur = window.DURATION; window.DURATION = narrationBuffer.duration;
      const scale = window.DURATION / oldDur;
      SHOTS = SHOTS.map((s, idx) => ({ ...s, start: idx === 0 ? 0 : +(s.start * scale).toFixed(2), end: idx === SHOTS.length - 1 ? +window.DURATION.toFixed(2) : +(s.end * scale).toFixed(2) }));
      scrubber.max = String(window.DURATION); currentT = 0; scrubber.value = '0';
      renderShotList(); updateTimeLabel(); window.renderAt(0);
      audioStatus.textContent = 'Ses hazır: ' + file.name + ' (' + window.DURATION.toFixed(2) + ' sn)';
    } catch { audioStatus.innerHTML = '<span class="err">Ses dosyası okunamadı.</span>'; }
  };

  async function doExport() {
    if (!headCanvas) { exportStatus.innerHTML = '<span class="err">Önce karakter görselini yükle.</span>'; return; }
    if (!narrationBuffer) { exportStatus.innerHTML = '<span class="err">Önce seslendirme dosyanı yükle.</span>'; return; }
    if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') { exportStatus.innerHTML = '<span class="err">Tarayıcınız WebCodecs desteklemiyor.</span>'; return; }
    stopPlayback(); abortCtrl = new AbortController();
    btnExport.disabled = true; btnExportTop.disabled = true; btnCancelExport.style.display = 'inline-block';
    exportStatus.textContent = 'MP4 kodlayıcı hazırlanıyor...';
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/build/mp4-muxer.mjs');
      const is720 = resSelect.value === '720p';
      const outW = is720 ? (IS_WIDE ? 1280 : 720) : W, outH = is720 ? (IS_WIDE ? 720 : 1280) : H;
      const totalFrames = Math.ceil(window.DURATION * FPS);
      const target = new mod.ArrayBufferTarget();
      const muxer = new mod.Muxer({ target, video: { codec: 'avc', width: outW, height: outH }, audio: { codec: 'aac', numberOfChannels: 2, sampleRate: narrationBuffer.sampleRate }, fastStart: 'in-memory' });
      const ve = new VideoEncoder({ output: (ch, m) => muxer.addVideoChunk(ch, m), error: (e) => { throw e; } });
      const ae = new AudioEncoder({ output: (ch, m) => muxer.addAudioChunk(ch, m), error: (e) => { throw e; } });
      ve.configure({ codec: 'avc1.4d402a', width: outW, height: outH, bitrate: is720 ? 4500000 : 8000000, framerate: FPS });
      ae.configure({ codec: 'mp4a.40.2', sampleRate: narrationBuffer.sampleRate, numberOfChannels: 2, bitrate: 128000 });
      const lc = document.createElement('canvas'); lc.width = W; lc.height = H; const lctx = lc.getContext('2d');
      const oc = is720 ? document.createElement('canvas') : lc; if (is720) { oc.width = outW; oc.height = outH; } const octx = oc.getContext('2d');
      for (let i = 0; i < totalFrames; i++) {
        if (abortCtrl.signal.aborted) throw new Error('İptal edildi.');
        renderAtInternal(i / FPS, lctx, true);
        if (is720) octx.drawImage(lc, 0, 0, outW, outH);
        const vf = new VideoFrame(oc, { timestamp: Math.round((i / FPS) * 1e6), duration: Math.round(1e6 / FPS) });
        while (ve.encodeQueueSize > 10) await new Promise((r) => setTimeout(r, 8));
        ve.encode(vf, { keyFrame: i % 60 === 0 }); vf.close();
        if (i % 10 === 0) { exportStatus.textContent = 'Video işleniyor: ' + (i + 1) + ' / ' + totalFrames + ' kare'; await new Promise((r) => setTimeout(r, 0)); }
      }
      const chL = narrationBuffer.getChannelData(0);
      const chR = narrationBuffer.numberOfChannels > 1 ? narrationBuffer.getChannelData(1) : chL;
      for (let off = 0; off < narrationBuffer.length; off += 2048) {
        const len = Math.min(2048, narrationBuffer.length - off);
        const planar = new Float32Array(len * 2); planar.set(chL.subarray(off, off + len), 0); planar.set(chR.subarray(off, off + len), len);
        const ad = new AudioData({ format: 'f32-planar', sampleRate: narrationBuffer.sampleRate, numberOfChannels: 2, numberOfFrames: len, timestamp: Math.round((off / narrationBuffer.sampleRate) * 1e6), data: planar });
        ae.encode(ad); ad.close();
      }
      await ve.flush(); await ae.flush(); muxer.finalize();
      const blob = new Blob([target.buffer], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = '${activeSlug}' + (IS_WIDE ? '-16x9.mp4' : '-shorts.mp4'); a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
      exportStatus.textContent = 'Tamamlandı! MP4 dosyası indirildi.';
    } catch (err) { exportStatus.innerHTML = '<span class="err">' + (err.message || 'Dışa aktarım başarısız.') + '</span>'; }
    finally { btnExport.disabled = false; btnExportTop.disabled = false; btnCancelExport.style.display = 'none'; }
  }

  btnExport.onclick = doExport; btnExportTop.onclick = doExport; btnCancelExport.onclick = () => abortCtrl && abortCtrl.abort();
  renderShotList(); updateTimeLabel(); window.renderAt(0);
})();
${endTag}
</body>
</html>`;
}

export function downloadStandaloneHtml(params: StandaloneHtmlParams) {
  const html = buildStandaloneHtml(params);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${params.slug || PROJECT_SLUG}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
