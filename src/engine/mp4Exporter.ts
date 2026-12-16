import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { renderFrame, RenderState } from './animationEngine';
import { VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';

export interface ExportProgress {
  phase: 'preparing' | 'encoding_video' | 'encoding_audio' | 'finalizing';
  frame: number;
  totalFrames: number;
  percent: number;
}

export interface ExportOptions {
  duration: number;
  resolution: '1080p' | '720p';
  width?: number;
  height?: number;
  renderState: RenderState;
  mixedAudio: AudioBuffer;
  filename: string;
  signal: AbortSignal;
  onProgress: (p: ExportProgress) => void;
}

export interface ExportResult {
  bytes: number;
  frames: number;
  blob: Blob;
  blobUrl: string;
  filename: string;
}

async function pickSupportedH264Config(
  width: number,
  height: number,
  bitrate: number
): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined') return null;

  const candidates = [
    'avc1.64002a',
    'avc1.4d402a',
    'avc1.640028',
    'avc1.4d4028',
    'avc1.42e028',
    'avc1.42001f',
  ];
  const accelModes: Array<HardwareAcceleration | undefined> = [
    undefined,
    'prefer-software',
    'prefer-hardware',
  ];

  for (const hardwareAcceleration of accelModes) {
    for (const codec of candidates) {
      const cfg: VideoEncoderConfig = {
        codec,
        width,
        height,
        bitrate,
        framerate: VIDEO_FPS,
        latencyMode: 'quality',
        ...(hardwareAcceleration ? { hardwareAcceleration } : {}),
      };
      try {
        const support = await VideoEncoder.isConfigSupported(cfg);
        if (support.supported) return cfg;
      } catch {
        // Try next profile
      }
    }
  }
  return null;
}

function triggerBlobDownload(blobUrl: string, filename: string) {
  try {
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {
    // Fallback manual download link remains visible in UI
  }
}

/**
 * Fallback real-time MediaRecorder export for browsers without full WebCodecs H.264+AAC
 * (e.g., iOS Safari or restricted mobile browsers).
 */
async function exportWithMediaRecorderFallback(
  opts: ExportOptions,
  outW: number,
  outH: number,
  logicalW: number,
  logicalH: number
): Promise<ExportResult> {
  const { duration, renderState, mixedAudio, filename, signal, onProgress } = opts;

  if (typeof MediaRecorder === 'undefined') {
    throw new Error(
      'Bu tarayıcı video kodlamasını desteklemiyor. Güncel Chrome, Safari veya Edge kullanabilirsin.'
    );
  }

  const mimeCandidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';
  const finalFilename =
    mimeType.includes('webm') && filename.endsWith('.mp4')
      ? filename.replace(/\.mp4$/i, '.webm')
      : filename;

  const logicalCanvas = document.createElement('canvas');
  logicalCanvas.width = logicalW;
  logicalCanvas.height = logicalH;
  const logicalCtx = logicalCanvas.getContext('2d')!;

  const outCanvas =
    outW === logicalW && outH === logicalH ? logicalCanvas : document.createElement('canvas');
  if (outCanvas !== logicalCanvas) {
    outCanvas.width = outW;
    outCanvas.height = outH;
  }
  const outCtx = outCanvas.getContext('2d')!;

  const exportRenderState: RenderState = {
    ...renderState,
    showSafeArea: false,
    isExporting: true,
  };

  renderFrame(logicalCtx, 0, exportRenderState);
  if (outCanvas !== logicalCanvas) {
    outCtx.drawImage(logicalCanvas, 0, 0, outW, outH);
  }

  const videoStream = outCanvas.captureStream(VIDEO_FPS);
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  const dest = audioCtx.createMediaStreamDestination();
  const src = audioCtx.createBufferSource();
  src.buffer = mixedAudio;
  src.connect(dest);

  const combined = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(
    combined,
    mimeType ? { mimeType, videoBitsPerSecond: 5_000_000 } : { videoBitsPerSecond: 5_000_000 }
  );
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const totalFrames = Math.ceil(duration * VIDEO_FPS);
  const donePromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType || 'video/mp4' }));
    };
    recorder.onerror = () => reject(new Error('Tarayıcı video kaydı sırasında hata oluştu.'));
  });

  recorder.start(250);
  const startWall = performance.now();
  src.start(0);

  let rafId = 0;
  try {
    await new Promise<void>((resolve, reject) => {
      const tick = () => {
        if (signal.aborted) {
          reject(new Error('Dışa aktarım kullanıcı tarafından iptal edildi.'));
          return;
        }
        const elapsed = (performance.now() - startWall) / 1000;
        const clamped = Math.min(duration, elapsed);
        renderFrame(logicalCtx, clamped, exportRenderState);
        if (outCanvas !== logicalCanvas) {
          outCtx.drawImage(logicalCanvas, 0, 0, outW, outH);
        }
        const curFrame = Math.min(totalFrames, Math.floor(clamped * VIDEO_FPS));
        onProgress({
          phase: 'encoding_video',
          frame: curFrame,
          totalFrames,
          percent: Math.min(95, Math.round((clamped / Math.max(0.1, duration)) * 94) + 1),
        });
        if (elapsed >= duration) {
          resolve();
        } else {
          rafId = requestAnimationFrame(tick);
        }
      };
      rafId = requestAnimationFrame(tick);
    });
  } finally {
    cancelAnimationFrame(rafId);
    try {
      src.stop();
    } catch {
      // ignore
    }
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    combined.getTracks().forEach((tr) => tr.stop());
    await audioCtx.close().catch(() => {});
  }

  onProgress({ phase: 'finalizing', frame: totalFrames, totalFrames, percent: 97 });
  const blob = await donePromise;
  if (!blob || blob.size < 1024) {
    throw new Error('Video çıktısı boş oluştu.');
  }

  const blobUrl = URL.createObjectURL(blob);
  triggerBlobDownload(blobUrl, finalFilename);
  onProgress({ phase: 'finalizing', frame: totalFrames, totalFrames, percent: 100 });

  return {
    bytes: blob.size,
    frames: totalFrames,
    blob,
    blobUrl,
    filename: finalFilename,
  };
}

/**
 * Exports genuine 30fps H.264 + AAC MP4 using WebCodecs + locally bundled mp4-muxer,
 * with automatic MediaRecorder fallback for iOS Safari / non-WebCodecs browsers.
 */
export async function exportVideoMp4(opts: ExportOptions): Promise<ExportResult> {
  const {
    duration,
    resolution,
    width: logicalW = VIDEO_WIDTH,
    height: logicalH = VIDEO_HEIGHT,
    renderState,
    mixedAudio,
    filename,
    signal,
    onProgress,
  } = opts;

  const isWide = logicalW > logicalH;
  const outW = resolution === '720p' ? (isWide ? 1280 : 720) : logicalW;
  const outH = resolution === '720p' ? (isWide ? 720 : 1280) : logicalH;
  const bitrate = resolution === '720p' ? 4_500_000 : isWide ? 8_500_000 : 8_000_000;
  const totalFrames = Math.ceil(duration * VIDEO_FPS);

  onProgress({ phase: 'preparing', frame: 0, totalFrames, percent: 1 });

  const h264Config = await pickSupportedH264Config(outW, outH, bitrate);
  let aacSupported = false;
  if (typeof AudioEncoder !== 'undefined') {
    try {
      const aacCheck = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        sampleRate: mixedAudio.sampleRate,
        numberOfChannels: 2,
        bitrate: 128_000,
      });
      aacSupported = Boolean(aacCheck.supported);
    } catch {
      aacSupported = false;
    }
  }

  if (!h264Config || !aacSupported) {
    return exportWithMediaRecorderFallback(opts, outW, outH, logicalW, logicalH);
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width: outW,
      height: outH,
    },
    audio: {
      codec: 'aac',
      numberOfChannels: 2,
      sampleRate: mixedAudio.sampleRate,
    },
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  videoEncoder.configure(h264Config);

  audioEncoder.configure({
    codec: 'mp4a.40.2',
    sampleRate: mixedAudio.sampleRate,
    numberOfChannels: 2,
    bitrate: 128_000,
  });

  const logicalCanvas = document.createElement('canvas');
  logicalCanvas.width = logicalW;
  logicalCanvas.height = logicalH;
  const logicalCtx = logicalCanvas.getContext('2d')!;

  const outCanvas =
    outW === logicalW && outH === logicalH ? logicalCanvas : document.createElement('canvas');
  if (outCanvas !== logicalCanvas) {
    outCanvas.width = outW;
    outCanvas.height = outH;
  }
  const outCtx = outCanvas.getContext('2d')!;

  const exportRenderState: RenderState = {
    ...renderState,
    showSafeArea: false,
    isExporting: true,
  };

  try {
    const frameDurUs = Math.round(1_000_000 / VIDEO_FPS);
    for (let i = 0; i < totalFrames; i++) {
      if (signal.aborted) {
        throw new Error('Dışa aktarım kullanıcı tarafından iptal edildi.');
      }
      if (encodeError) throw encodeError;

      const t = i / VIDEO_FPS;
      renderFrame(logicalCtx, t, exportRenderState);
      if (outCanvas !== logicalCanvas) {
        outCtx.drawImage(logicalCanvas, 0, 0, outW, outH);
      }

      const timestampUs = Math.round((i / VIDEO_FPS) * 1_000_000);
      const vf = new VideoFrame(outCanvas, {
        timestamp: timestampUs,
        duration: frameDurUs,
      });

      while (videoEncoder.encodeQueueSize > 10) {
        await new Promise((r) => setTimeout(r, 8));
        if (signal.aborted) {
          vf.close();
          throw new Error('Dışa aktarım iptal edildi.');
        }
      }

      videoEncoder.encode(vf, { keyFrame: i % 60 === 0 });
      vf.close();

      if (i % 6 === 0 || i === totalFrames - 1) {
        onProgress({
          phase: 'encoding_video',
          frame: i + 1,
          totalFrames,
          percent: Math.round(((i + 1) / totalFrames) * 86) + 2,
        });
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    onProgress({
      phase: 'encoding_audio',
      frame: totalFrames,
      totalFrames,
      percent: 90,
    });

    const sr = mixedAudio.sampleRate;
    const chL = mixedAudio.getChannelData(0);
    const chR = mixedAudio.numberOfChannels > 1 ? mixedAudio.getChannelData(1) : chL;
    const totalSamples = mixedAudio.length;
    const chunkSize = 2048;

    for (let offset = 0; offset < totalSamples; offset += chunkSize) {
      if (signal.aborted) throw new Error('Dışa aktarım iptal edildi.');
      if (encodeError) throw encodeError;

      const len = Math.min(chunkSize, totalSamples - offset);
      const planar = new Float32Array(len * 2);
      planar.set(chL.subarray(offset, offset + len), 0);
      planar.set(chR.subarray(offset, offset + len), len);

      const timestampUs = Math.round((offset / sr) * 1_000_000);
      const ad = new AudioData({
        format: 'f32-planar',
        sampleRate: sr,
        numberOfChannels: 2,
        numberOfFrames: len,
        timestamp: timestampUs,
        data: planar,
      });

      while (audioEncoder.encodeQueueSize > 16) {
        await new Promise((r) => setTimeout(r, 5));
      }

      audioEncoder.encode(ad);
      ad.close();
    }

    onProgress({
      phase: 'finalizing',
      frame: totalFrames,
      totalFrames,
      percent: 96,
    });

    await videoEncoder.flush();
    await audioEncoder.flush();
    if (encodeError) throw encodeError;

    muxer.finalize();
    const mp4Buf = target.buffer;
    if (!mp4Buf || mp4Buf.byteLength < 1024) {
      throw new Error('MP4 çıktısı boş oluştu.');
    }

    const blob = new Blob([mp4Buf], { type: 'video/mp4' });
    const blobUrl = URL.createObjectURL(blob);
    triggerBlobDownload(blobUrl, filename);

    onProgress({
      phase: 'finalizing',
      frame: totalFrames,
      totalFrames,
      percent: 100,
    });

    return {
      bytes: mp4Buf.byteLength,
      frames: totalFrames,
      blob,
      blobUrl,
      filename,
    };
  } finally {
    try {
      if (videoEncoder.state !== 'closed') videoEncoder.close();
    } catch {
      // ignore cleanup error
    }
    try {
      if (audioEncoder.state !== 'closed') audioEncoder.close();
    } catch {
      // ignore cleanup error
    }
  }
}
