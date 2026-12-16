import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { renderFrame, RenderState } from './engine/animationEngine';
import { bakeImageHeadCanvas } from './engine/drawingHelpers';
import { exportVideoMp4, ExportProgress } from './engine/mp4Exporter';
import { EPISODE_PUBLISH_COPY } from './engine/publishCopy';
import { renderMixedAudioBuffer, SoundMixOptions } from './engine/soundEngine';
import {
  EPISODE_COVER_PRESETS,
  renderEpisodeCover,
} from './engine/thumbnailRenderer';
import {
  analyzeAudioBuffer,
  AudioAnalysisResult,
  CLOSING_HOLD_SEC,
  DEFAULT_CHARACTER_IMAGE_URL,
  DEFAULT_HEAD_CROP,
  EpisodeId,
  EPISODES,
  rescaleShotsToDuration,
  ShotSpec,
  VIDEO_FPS,
} from './engine/timeline';

declare global {
  interface Window {
    DURATION: number;
    renderAt: (t: number) => void;
    __STUDIO_READY__?: boolean;
  }
}

type CopyField = 'ytTitle' | 'ytDesc' | 'igDesc';

const EPISODE_LIST: EpisodeId[] = [
  'soz',
  'lightning',
  'earworm',
  'tea',
  'sinan',
  'voice',
  'hypnic',
  'badger',
  'oilfire',
  'mirror',
  'biology',
  'jellyfish',
  'woodpecker',
  'beetle',
];

const DEFAULT_MIX_OPTIONS: SoundMixOptions = {
  musicEnabled: true,
  musicVolume: 0.85,
  sfxEnabled: true,
  sfxVolume: 1.0,
  muted: false,
};

function formatTime(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

async function copyTextReliable(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted preview iframes
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

async function saveBlobMultiPath(
  blob: Blob,
  blobUrl: string,
  filename: string,
  mimeDesc: string,
  ext: string
): Promise<'shared' | 'picked' | 'downloaded' | 'cancelled'> {
  // 1) Mobile iOS / Android native Share Sheet
  try {
    const file = new File([blob], filename, { type: blob.type });
    const nav = navigator as Navigator & {
      canShare?: (data: { files?: File[] }) => boolean;
    };
    if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], title: filename });
      return 'shared';
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') return 'cancelled';
  }

  // 2) Desktop Chrome / Edge native OS Save As dialog (bypasses iframe download blocks)
  try {
    const win = window as Window & {
      showSaveFilePicker?: (opts: Record<string, unknown>) => Promise<{
        createWritable: () => Promise<{
          write: (data: Blob) => Promise<void>;
          close: () => Promise<void>;
        }>;
      }>;
    };
    if (typeof win.showSaveFilePicker === 'function') {
      const handle = await win.showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: mimeDesc,
            accept: { [blob.type || 'application/octet-stream']: [ext] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return 'picked';
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') return 'cancelled';
  }

  // 3) Standard user-gesture anchor download fallback
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return 'downloaded';
}

export default function App() {
  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const coverPreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const coverLightboxCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Audio playback refs (invisible background engine)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const narrationBufRef = useRef<AudioBuffer | null>(null);
  const mixedBufRef = useRef<AudioBuffer | null>(null);
  const mixPromiseRef = useRef<Promise<AudioBuffer> | null>(null);
  const loadGenRef = useRef<number>(0);
  const playStartWallRef = useRef<number>(0);
  const playStartOffsetRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const exportAbortRef = useRef<AbortController | null>(null);

  // Active episode & player state
  const [episodeId, setEpisodeId] = useState<EpisodeId>('soz');
  const activeEpisode = EPISODES[episodeId];
  const isWideEpisode = activeEpisode.aspect === '16:9';

  const [shots, setShots] = useState<ShotSpec[]>(EPISODES.soz.shots);
  const [duration, setDuration] = useState<number>(EPISODES.soz.defaultDuration);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);

  // Background character head (required by Episodes 1–5) & audio readiness
  const [headCanvas, setHeadCanvas] = useState<HTMLCanvasElement | null>(null);
  const [audioStatus, setAudioStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [audioAnalysis, setAudioAnalysis] = useState<AudioAnalysisResult | null>(null);

  // MP4 Export & Cover states
  const [exportRes, setExportRes] = useState<'1080p' | '720p'>('1080p');
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportError, setExportError] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string>('');
  const [lastMp4Download, setLastMp4Download] = useState<{
    blob: Blob;
    url: string;
    filename: string;
    mb: string;
  } | null>(null);
  const [coverLightboxOpen, setCoverLightboxOpen] = useState<boolean>(false);

  // Publishing Copy state (editable & synced with selected episode)
  const [ytTitle, setYtTitle] = useState<string>(EPISODE_PUBLISH_COPY.soz.youtubeTitle);
  const [ytDesc, setYtDesc] = useState<string>(EPISODE_PUBLISH_COPY.soz.youtubeDescription);
  const [igDesc, setIgDesc] = useState<string>(EPISODE_PUBLISH_COPY.soz.instagramDescription);
  const [copiedField, setCopiedField] = useState<CopyField | null>(null);

  const currentTimeRef = useRef<number>(0);
  currentTimeRef.current = currentTime;
  const isPlayingRef = useRef<boolean>(false);
  isPlayingRef.current = isPlaying;
  const mutedRef = useRef<boolean>(false);
  mutedRef.current = muted;

  const renderState: RenderState = useMemo(
    () => ({
      shots,
      headCanvas,
      watermarkText: '@oriwoodkid',
      showWatermark: true,
      showSafeArea: false,
      isExporting: false,
    }),
    [shots, headCanvas]
  );

  const renderStateRef = useRef<RenderState>(renderState);
  renderStateRef.current = renderState;

  const drawAt = useCallback((t: number) => {
    const c = stageCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    renderFrame(ctx, t, renderStateRef.current);
  }, []);

  // Deterministic window hooks + frame sync
  useEffect(() => {
    window.DURATION = duration;
    window.renderAt = (t: number) => {
      currentTimeRef.current = t;
      setCurrentTime(t);
      drawAt(t);
    };
    window.__STUDIO_READY__ = true;
    drawAt(currentTimeRef.current);
  }, [duration, renderState, drawAt, activeEpisode.width, activeEpisode.height]);

  // Silently preload default character head for Episodes 1–5
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const baked = bakeImageHeadCanvas(img, DEFAULT_HEAD_CROP, 320, {
        transparentCutout: true,
        cleanDefaultDrawing: true,
      });
      setHeadCanvas(baked);
    };
    img.onerror = () => setHeadCanvas(null);
    img.src = DEFAULT_CHARACTER_IMAGE_URL;
  }, []);

  // Sync publishing copy when switching episode
  useEffect(() => {
    const copy = EPISODE_PUBLISH_COPY[episodeId];
    setYtTitle(copy.youtubeTitle);
    setYtDesc(copy.youtubeDescription);
    setIgDesc(copy.instagramDescription);
    setCopiedField(null);
  }, [episodeId]);

  // Render episode cover preview + lightbox whenever episode or render state updates
  useEffect(() => {
    const preset = EPISODE_COVER_PRESETS[episodeId];
    const coverOpts = {
      episodeId,
      renderState,
      kicker: preset.kicker,
      line1: preset.line1,
      line2: preset.line2,
      timeOverride: null,
      showGridGuide: false,
    };
    if (coverPreviewCanvasRef.current) {
      renderEpisodeCover(coverPreviewCanvasRef.current, coverOpts);
    }
    if (coverLightboxOpen && coverLightboxCanvasRef.current) {
      renderEpisodeCover(coverLightboxCanvasRef.current, coverOpts);
    }
  }, [episodeId, renderState, coverLightboxOpen]);

  // Background audio load & stereo mix when episode changes
  useEffect(() => {
    let cancelled = false;
    const gen = ++loadGenRef.current;
    const ep = EPISODES[episodeId];
    mixedBufRef.current = null;
    narrationBufRef.current = null;
    setAudioAnalysis(null);
    setShots(ep.shots);
    setDuration(ep.defaultDuration);
    setCurrentTime(0);
    currentTimeRef.current = 0;
    setAudioStatus('loading');
    setExportError('');
    setSavedNotice('');

    const runMix = async (
      narration: AudioBuffer | null,
      totalDur: number,
      activeShots: ShotSpec[],
      analysis: AudioAnalysisResult | null
    ) => {
      const promise = renderMixedAudioBuffer(
        narration,
        totalDur,
        activeShots,
        analysis?.speechIntervals ?? [],
        DEFAULT_MIX_OPTIONS
      );
      mixPromiseRef.current = promise;
      const mixed = await promise;
      if (mixPromiseRef.current === promise) {
        mixPromiseRef.current = null;
      }
      if (!cancelled && gen === loadGenRef.current) {
        mixedBufRef.current = mixed;
        setAudioStatus('ready');
      }
    };

    if (!ep.audioUrl) {
      runMix(null, ep.defaultDuration, ep.shots, null).catch(() => {
        if (!cancelled && gen === loadGenRef.current) setAudioStatus('error');
      });
      return () => {
        cancelled = true;
      };
    }

    fetch(ep.audioUrl)
      .then((res) => {
        if (!res.ok) throw new Error('Audio fetch failed');
        return res.arrayBuffer();
      })
      .then(async (arr) => {
        if (cancelled || gen !== loadGenRef.current) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContext();
        }
        const decoded = await audioCtxRef.current.decodeAudioData(arr.slice(0));
        if (cancelled || gen !== loadGenRef.current) return;
        narrationBufRef.current = decoded;
        const analysis = analyzeAudioBuffer(decoded);
        const totalDur = Number(
          (decoded.duration + (ep.closingHoldSec ?? CLOSING_HOLD_SEC)).toFixed(2)
        );
        const rescaled = rescaleShotsToDuration(ep.shots, totalDur);
        setAudioAnalysis(analysis);
        setDuration(totalDur);
        setShots(rescaled);
        await runMix(decoded, totalDur, rescaled, analysis);
      })
      .catch(() => {
        if (!cancelled && gen === loadGenRef.current) {
          setAudioStatus('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [episodeId]);

  const stopPlayback = useCallback(() => {
    setIsPlaying(false);
    cancelAnimationFrame(rafRef.current);
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.stop();
        activeSourceRef.current.disconnect();
      } catch {
        // already stopped
      }
      activeSourceRef.current = null;
    }
  }, []);

  const startPlayback = useCallback(
    async (fromTime?: number) => {
      stopPlayback();
      const startAt =
        fromTime !== undefined
          ? fromTime
          : currentTimeRef.current >= duration - 0.05
          ? 0
          : currentTimeRef.current;

      setCurrentTime(startAt);
      currentTimeRef.current = startAt;
      setIsPlaying(true);

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      if (audioCtxRef.current.state === 'suspended') {
        await audioCtxRef.current.resume();
      }
      if (!mixedBufRef.current && mixPromiseRef.current) {
        try {
          await mixPromiseRef.current;
        } catch {
          // continue with available buffer
        }
        if (!isPlayingRef.current) return;
      }

      const bufToPlay = mixedBufRef.current || narrationBufRef.current;
      if (bufToPlay && !mutedRef.current) {
        const src = audioCtxRef.current.createBufferSource();
        src.buffer = bufToPlay;
        src.connect(audioCtxRef.current.destination);
        src.start(0, Math.min(startAt, Math.max(0, bufToPlay.duration - 0.02)));
        activeSourceRef.current = src;
        playStartWallRef.current = audioCtxRef.current.currentTime;
        playStartOffsetRef.current = startAt;
      } else {
        playStartWallRef.current = performance.now() / 1000;
        playStartOffsetRef.current = startAt;
      }

      const tick = () => {
        const elapsed =
          activeSourceRef.current && audioCtxRef.current
            ? audioCtxRef.current.currentTime - playStartWallRef.current
            : performance.now() / 1000 - playStartWallRef.current;
        const nextT = playStartOffsetRef.current + elapsed;

        if (nextT >= duration) {
          currentTimeRef.current = duration;
          setCurrentTime(duration);
          drawAt(duration);
          stopPlayback();
          return;
        }
        currentTimeRef.current = nextT;
        setCurrentTime(nextT);
        drawAt(nextT);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [duration, drawAt, stopPlayback]
  );

  // Stop playback & revoke blob URL on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, [stopPlayback]);

  useEffect(() => {
    if (isPlaying) {
      startPlayback(currentTimeRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [muted]);

  const handleSeek = (nextT: number) => {
    const clamped = Math.max(0, Math.min(duration, nextT));
    if (isPlaying) {
      startPlayback(clamped);
    } else {
      currentTimeRef.current = clamped;
      setCurrentTime(clamped);
      drawAt(clamped);
    }
  };

  const handleSelectEpisode = (nextId: EpisodeId) => {
    if (nextId === episodeId) return;
    stopPlayback();
    if (exportAbortRef.current) {
      exportAbortRef.current.abort();
    }
    if (lastMp4Download) {
      URL.revokeObjectURL(lastMp4Download.url);
      setLastMp4Download(null);
    }
    setExportError('');
    setSavedNotice('');
    setEpisodeId(nextId);
  };

  const isCustomCastEpisode =
    episodeId === 'oilfire' ||
    episodeId === 'badger' ||
    episodeId === 'hypnic' ||
    episodeId === 'voice' ||
    episodeId === 'sinan' ||
    episodeId === 'tea' ||
    episodeId === 'earworm' ||
    episodeId === 'lightning' ||
    episodeId === 'soz';

  const canExportMp4 =
    (Boolean(headCanvas) || isCustomCastEpisode) &&
    audioStatus === 'ready' &&
    !exportProgress;

  const handleExportMp4 = async () => {
    if (!canExportMp4) return;
    if (!narrationBufRef.current && activeEpisode.audioUrl) {
      setExportError('Ses hazırlanıyor, birkaç saniye sonra tekrar dene.');
      return;
    }

    stopPlayback();
    setExportError('');
    setSavedNotice('');
    if (lastMp4Download) {
      URL.revokeObjectURL(lastMp4Download.url);
      setLastMp4Download(null);
    }

    const totalF = Math.ceil(duration * VIDEO_FPS);
    setExportProgress({
      phase: 'preparing',
      frame: 0,
      totalFrames: totalF,
      percent: 1,
    });

    const abort = new AbortController();
    exportAbortRef.current = abort;

    try {
      const freshMix =
        mixedBufRef.current ||
        (await renderMixedAudioBuffer(
          narrationBufRef.current,
          duration,
          shots,
          audioAnalysis?.speechIntervals ?? [],
          DEFAULT_MIX_OPTIONS
        ));

      const suffix =
        exportRes === '720p'
          ? '-720p'
          : isWideEpisode
          ? '-16x9-hd'
          : '-shorts';

      const result = await exportVideoMp4({
        duration,
        resolution: exportRes,
        width: activeEpisode.width,
        height: activeEpisode.height,
        renderState: renderStateRef.current,
        mixedAudio: freshMix,
        filename: `${activeEpisode.slug}${suffix}.mp4`,
        signal: abort.signal,
        onProgress: (p) => setExportProgress(p),
      });

      const mb = (result.bytes / (1024 * 1024)).toFixed(2);
      setLastMp4Download({
        blob: result.blob,
        url: result.blobUrl,
        filename: result.filename,
        mb,
      });
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'MP4 oluşturulurken bir hata oluştu.'
      );
    } finally {
      setExportProgress(null);
      exportAbortRef.current = null;
      drawAt(currentTimeRef.current);
    }
  };

  const handleSaveGeneratedMp4 = async () => {
    if (!lastMp4Download) return;
    const outcome = await saveBlobMultiPath(
      lastMp4Download.blob,
      lastMp4Download.url,
      lastMp4Download.filename,
      'MP4 Video',
      '.mp4'
    );
    if (outcome === 'picked' || outcome === 'shared') {
      setSavedNotice('Video kaydedildi.');
    }
  };

  const handleDownloadCover = async () => {
    try {
      const preset = EPISODE_COVER_PRESETS[episodeId];
      const off = document.createElement('canvas');
      renderEpisodeCover(off, {
        episodeId,
        renderState: renderStateRef.current,
        kicker: preset.kicker,
        line1: preset.line1,
        line2: preset.line2,
        timeOverride: null,
        showGridGuide: false,
      });

      const blob = await new Promise<Blob | null>((resolve) =>
        off.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blob) return;

      const blobUrl = URL.createObjectURL(blob);
      const filename = `${activeEpisode.slug}-kapak.png`;
      await saveBlobMultiPath(blob, blobUrl, filename, 'PNG Görsel', '.png');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 6000);
    } catch {
      setExportError('Kapak fotoğrafı indirilemedi, tekrar dene.');
    }
  };

  const handleCopyField = async (field: CopyField, value: string) => {
    const ok = await copyTextReliable(value);
    if (ok) {
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#11151C]">
      {/* Single-Row Top Bar */}
      <header className="sticky top-0 z-20 h-14 bg-white border-b border-[#E2E6EE] px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-extrabold tracking-tight text-[15px] text-[#11151C] whitespace-nowrap">
            oriwoodkid
          </span>
          <span className="text-[#CBD3DF] select-none">/</span>
          <label htmlFor="episode-select" className="sr-only">
            Bölüm Seç
          </label>
          <select
            id="episode-select"
            value={episodeId}
            onChange={(e) => handleSelectEpisode(e.target.value as EpisodeId)}
            className="text-sm font-semibold text-[#11151C] bg-[#F6F7F9] hover:bg-[#EDF0F5] border border-[#DFE4EC] rounded-lg px-3 py-1.5 max-w-[230px] sm:max-w-[360px] truncate cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F8E98]/30 focus:border-[#0F8E98]"
          >
            {EPISODE_LIST.map((id) => (
              <option key={id} value={id}>
                {EPISODES[id].shortLabel} — {EPISODES[id].title}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportMp4}
          disabled={!canExportMp4}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F8E98] hover:bg-[#0C757D] disabled:bg-[#99B5B8] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <Download className="w-4 h-4" />
          <span>{exportProgress ? `%${exportProgress.percent}` : 'MP4 İndir'}</span>
        </button>
      </header>

      {/* Main Publishing Workspace */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Video Preview & MP4 Download */}
        <section className="lg:col-span-5 bg-white border border-[#E2E6EE] rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-sm font-bold tracking-tight text-[#11151C]">
              Video İndir
            </h1>
            <div
              className="inline-flex rounded-lg border border-[#E2E6EE] p-0.5 bg-[#F6F7F9]"
              role="group"
              aria-label="Çözünürlük"
            >
              {(['1080p', '720p'] as const).map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={() => setExportRes(res)}
                  disabled={Boolean(exportProgress)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    exportRes === res
                      ? 'bg-white text-[#11151C] shadow-xs'
                      : 'text-[#5A6474] hover:text-[#11151C]'
                  }`}
                >
                  {res}
                </button>
              ))}
            </div>
          </div>

          {/* Live Video Stage */}
          <div className="w-full rounded-xl bg-[#11151C] p-3 flex items-center justify-center">
            <canvas
              ref={stageCanvasRef}
              width={activeEpisode.width}
              height={activeEpisode.height}
              onClick={() => (isPlaying ? stopPlayback() : startPlayback())}
              className={`rounded-lg cursor-pointer block ${
                isWideEpisode
                  ? 'w-full aspect-video'
                  : 'w-full max-w-[260px] aspect-[9/16]'
              }`}
            />
          </div>

          {/* Minimal Player Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => (isPlaying ? stopPlayback() : startPlayback())}
              aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
              className="w-9 h-9 rounded-lg border border-[#E2E6EE] bg-[#F6F7F9] hover:bg-[#EAEFF5] text-[#11151C] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </button>

            <input
              type="range"
              min={0}
              max={duration}
              step={0.05}
              value={Math.min(currentTime, duration)}
              onChange={(e) => handleSeek(parseFloat(e.target.value))}
              aria-label="Video zamanı"
              className="flex-1 h-1.5 cursor-pointer"
            />

            <span className="font-mono text-xs text-[#5A6474] tabular-nums whitespace-nowrap">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
              className="w-8 h-8 rounded-lg text-[#5A6474] hover:text-[#11151C] hover:bg-[#F6F7F9] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Primary MP4 Download CTA / Progress */}
          {!exportProgress ? (
            <button
              type="button"
              onClick={handleExportMp4}
              disabled={!canExportMp4}
              className="w-full py-3 px-4 rounded-xl bg-[#0F8E98] hover:bg-[#0C757D] disabled:bg-[#B2C6C9] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" />
              <span>
                {audioStatus === 'loading'
                  ? 'Video hazırlanıyor...'
                  : `MP4 Olarak İndir (${exportRes})`}
              </span>
            </button>
          ) : (
            <div className="flex flex-col gap-2.5 pt-1">
              <div className="flex items-center justify-between text-xs font-semibold text-[#11151C]">
                <span>MP4 hazırlanıyor</span>
                <span className="font-mono tabular-nums text-[#0F8E98]">
                  %{exportProgress.percent}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E8ECF2] overflow-hidden">
                <div
                  className="h-full bg-[#0F8E98] transition-all duration-150"
                  style={{ width: `${Math.max(2, exportProgress.percent)}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => exportAbortRef.current?.abort()}
                className="self-end text-xs font-semibold text-[#5A6474] hover:text-[#DC2626] cursor-pointer"
              >
                İptal et
              </button>
            </div>
          )}

          {/* Ready MP4 Save Box + Embedded Video Preview */}
          {lastMp4Download && !exportProgress && (
            <div className="border-t border-[#ECEFF4] pt-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#16A34A]">
                  {savedNotice || 'MP4 hazır'}
                </span>
                <span className="font-mono text-xs text-[#5A6474] tabular-nums">
                  {lastMp4Download.mb} MB
                </span>
              </div>

              <button
                type="button"
                onClick={handleSaveGeneratedMp4}
                className="w-full py-2.5 px-4 rounded-xl bg-[#11151C] hover:bg-[#232A36] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>MP4 Dosyasını Kaydet</span>
              </button>

              <video
                controls
                playsInline
                src={lastMp4Download.url}
                className={`rounded-xl bg-black mx-auto ${
                  isWideEpisode
                    ? 'w-full aspect-video'
                    : 'w-full max-w-[220px] aspect-[9/16]'
                }`}
              />
            </div>
          )}

          {exportError && (
            <p className="text-xs font-medium text-[#DC2626]">{exportError}</p>
          )}
        </section>

        {/* RIGHT COLUMN: Cover Photo + YouTube Title/Description + Instagram Description */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* 1. Cover Photo */}
          <section className="bg-white border border-[#E2E6EE] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center gap-5">
            <button
              type="button"
              onClick={() => setCoverLightboxOpen(true)}
              aria-label="Kapak fotoğrafını büyüt"
              className={`group relative rounded-xl overflow-hidden bg-[#11151C] shrink-0 cursor-pointer border border-[#E2E6EE] ${
                isWideEpisode
                  ? 'w-full sm:w-[220px] aspect-video'
                  : 'w-[126px] aspect-[9/16]'
              }`}
            >
              <canvas
                ref={coverPreviewCanvasRef}
                width={activeEpisode.width}
                height={activeEpisode.height}
                className="w-full h-full block object-cover"
              />
              <span className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                <Maximize2 className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </span>
            </button>

            <div className="flex-1 flex flex-col gap-3 min-w-0">
              <div>
                <h2 className="text-sm font-bold text-[#11151C]">
                  Kapak Fotoğrafı
                </h2>
                <p className="font-mono text-xs text-[#5A6474] tabular-nums mt-0.5">
                  {activeEpisode.width} × {activeEpisode.height} PNG
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleDownloadCover}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#11151C] hover:bg-[#232A36] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Kapak İndir (PNG)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCoverLightboxOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E2E6EE] hover:bg-[#F6F7F9] text-[#11151C] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Önizle</span>
                </button>
              </div>
            </div>
          </section>

          {/* 2. YouTube Title + Description */}
          <section className="bg-white border border-[#E2E6EE] rounded-2xl p-5 flex flex-col gap-4">
            <h2 className="text-sm font-bold text-[#11151C]">YouTube</h2>

            {/* YouTube Title */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="yt-title-input"
                  className="text-xs font-semibold text-[#5A6474]"
                >
                  Başlık
                </label>
                <button
                  type="button"
                  onClick={() => handleCopyField('ytTitle', ytTitle)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E6EE] hover:bg-[#F6F7F9] text-xs font-semibold text-[#11151C] transition-colors cursor-pointer"
                >
                  {copiedField === 'ytTitle' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                      <span className="text-[#16A34A]">Kopyalandı</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#5A6474]" />
                      <span>Kopyala</span>
                    </>
                  )}
                </button>
              </div>
              <input
                id="yt-title-input"
                type="text"
                value={ytTitle}
                onChange={(e) => setYtTitle(e.target.value)}
                className="w-full rounded-xl border border-[#E2E6EE] bg-[#FAFBFD] px-3.5 py-2.5 text-sm font-semibold text-[#11151C] focus:outline-none focus:bg-white focus:border-[#0F8E98] focus:ring-2 focus:ring-[#0F8E98]/20"
              />
            </div>

            <div className="border-t border-[#ECEFF4]" />

            {/* YouTube Description */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="yt-desc-input"
                  className="text-xs font-semibold text-[#5A6474]"
                >
                  Açıklama
                </label>
                <button
                  type="button"
                  onClick={() => handleCopyField('ytDesc', ytDesc)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E6EE] hover:bg-[#F6F7F9] text-xs font-semibold text-[#11151C] transition-colors cursor-pointer"
                >
                  {copiedField === 'ytDesc' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                      <span className="text-[#16A34A]">Kopyalandı</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#5A6474]" />
                      <span>Kopyala</span>
                    </>
                  )}
                </button>
              </div>
              <textarea
                id="yt-desc-input"
                rows={7}
                value={ytDesc}
                onChange={(e) => setYtDesc(e.target.value)}
                className="w-full rounded-xl border border-[#E2E6EE] bg-[#FAFBFD] px-3.5 py-3 text-[13px] leading-relaxed text-[#1E2530] resize-y focus:outline-none focus:bg-white focus:border-[#0F8E98] focus:ring-2 focus:ring-[#0F8E98]/20"
              />
            </div>
          </section>

          {/* 3. Instagram Description */}
          <section className="bg-white border border-[#E2E6EE] rounded-2xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="ig-desc-input"
                className="text-sm font-bold text-[#11151C]"
              >
                Instagram Açıklama
              </label>
              <button
                type="button"
                onClick={() => handleCopyField('igDesc', igDesc)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E6EE] hover:bg-[#F6F7F9] text-xs font-semibold text-[#11151C] transition-colors cursor-pointer"
              >
                {copiedField === 'igDesc' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    <span className="text-[#16A34A]">Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#5A6474]" />
                    <span>Kopyala</span>
                  </>
                )}
              </button>
            </div>
            <textarea
              id="ig-desc-input"
              rows={7}
              value={igDesc}
              onChange={(e) => setIgDesc(e.target.value)}
              className="w-full rounded-xl border border-[#E2E6EE] bg-[#FAFBFD] px-3.5 py-3 text-[13px] leading-relaxed text-[#1E2530] resize-y focus:outline-none focus:bg-white focus:border-[#0F8E98] focus:ring-2 focus:ring-[#0F8E98]/20"
            />
          </section>
        </div>
      </main>

      {/* Quiet Footer Strictly Outside Canvas */}
      <footer className="py-4 px-6 text-center text-xs text-[#7A8494]">
        Prompt: @furkanxtopal
      </footer>

      {/* Cover Photo Full-Size Preview Modal */}
      {coverLightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCoverLightboxOpen(false)}
        >
          <div
            className="bg-white rounded-2xl p-4 max-w-[92vw] max-h-[92vh] flex flex-col items-center gap-4 border border-[#E2E6EE]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between gap-4">
              <span className="text-sm font-bold text-[#11151C]">
                Kapak Fotoğrafı
              </span>
              <button
                type="button"
                onClick={() => setCoverLightboxOpen(false)}
                aria-label="Kapat"
                className="w-8 h-8 rounded-lg hover:bg-[#F6F7F9] flex items-center justify-center text-[#5A6474] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <canvas
              ref={coverLightboxCanvasRef}
              width={activeEpisode.width}
              height={activeEpisode.height}
              className={`rounded-xl bg-[#11151C] block ${
                isWideEpisode
                  ? 'max-w-[82vw] max-h-[68vh] aspect-video'
                  : 'max-h-[70vh] aspect-[9/16]'
              }`}
            />

            <button
              type="button"
              onClick={handleDownloadCover}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F8E98] hover:bg-[#0C757D] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Kapak İndir (PNG)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
