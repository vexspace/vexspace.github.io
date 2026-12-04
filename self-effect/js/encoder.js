// 브라우저에서 바로 MP4 만들기 (WebCodecs + mp4-muxer)
// 실시간 녹화가 아니라 프레임을 하나씩 그려 인코딩하므로 영상 길이보다 빨리 끝나고, 탭을 옮겨도 끊기지 않는다.
// 지원하지 않는 브라우저(canEncode false)에서는 만들지 않고 안내만 한다(app.js). 서버 변환 경로는 없다.
import { Muxer, ArrayBufferTarget } from './vendor/mp4-muxer.mjs';

// H.264 High → Main → Baseline, 레벨 4.0(1080p 30fps까지)
const VIDEO_CODECS = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'];
const AUDIO = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 };
const FADE = 2.5; // 끝에서 음악이 줄어드는 시간(녹화 방식과 같다)

const bitrateOf = (w, h, fps) => Math.min(20e6, Math.round(w * h * fps * 0.25));

async function videoConfig(width, height, fps) {
  if (!window.VideoEncoder || !window.VideoFrame) return null;
  for (const codec of VIDEO_CODECS) {
    const config = { codec, width, height, framerate: fps, bitrate: bitrateOf(width, height, fps), bitrateMode: 'variable', latencyMode: 'quality', avc: { format: 'avc' } };
    try {
      if ((await VideoEncoder.isConfigSupported(config)).supported) return config;
    } catch { /* 다음 코덱 */ }
  }
  return null;
}

async function audioSupported() {
  if (!window.AudioEncoder || !window.AudioData || !window.OfflineAudioContext) return false;
  try { return (await AudioEncoder.isConfigSupported(AUDIO)).supported === true; } catch { return false; }
}

/** 이 브라우저에서 바로 MP4를 만들 수 있는지. 음악이 있으면 AAC 인코딩도 되어야 한다 */
export async function canEncode({ width, height, fps = 30, withAudio }) {
  if (!(await videoConfig(width, height, fps))) return false;
  return !withAudio || audioSupported();
}

// 백그라운드 탭에서도 느려지지 않는 양보(setTimeout은 백그라운드에서 1초로 늘어난다)
const yieldNow = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

/** 음악을 영상 길이만큼 반복하고, 음량과 끝 페이드를 넣어 미리 합성한다 */
async function renderMusic(url, duration, volume) {
  const data = await (await fetch(url)).arrayBuffer();
  const decoded = await new OfflineAudioContext(2, 1, AUDIO.sampleRate).decodeAudioData(data);
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * AUDIO.sampleRate), AUDIO.sampleRate);
  const src = ctx.createBufferSource();
  src.buffer = decoded;
  src.loop = true;
  const g = ctx.createGain();
  g.gain.setValueAtTime(volume, 0);
  g.gain.setValueAtTime(volume, Math.max(0, duration - FADE));
  g.gain.linearRampToValueAtTime(volume * 0.0001, duration);
  src.connect(g).connect(ctx.destination);
  src.start(0);
  return ctx.startRendering();
}

function abortError() { return new DOMException('취소됨', 'AbortError'); }

/**
 * @param {object} o
 * @param {HTMLCanvasElement} o.canvas  render(t) 가 그리는 캔버스(내보낼 크기로 맞춰 둔 상태)
 * @param {(t:number)=>void} o.render
 * @param {string|null} o.musicUrl     배경 음악(없으면 소리 없는 영상)
 * @returns {Promise<{blob: Blob, ext: 'mp4'}>}
 */
export async function encodeMp4({ canvas, render, duration, fps = 30, musicUrl, volume = 1, onProgress, signal }) {
  const { width, height } = canvas;
  const vcfg = await videoConfig(width, height, fps);
  if (!vcfg) throw new Error('VideoEncoder unsupported');
  const withAudio = Boolean(musicUrl);

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
    video: { codec: 'avc', width, height, frameRate: fps },
    ...(withAudio ? { audio: { codec: 'aac', numberOfChannels: AUDIO.numberOfChannels, sampleRate: AUDIO.sampleRate } } : {}),
  });
  let failure = null;
  const fail = (e) => { failure = failure || e; };

  // ── 소리: 먼저 합성해서 한 번에 인코딩한다 ──
  if (withAudio) {
    const buf = await renderMusic(musicUrl, duration, volume);
    if (signal?.aborted) throw abortError();
    const aenc = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: fail });
    aenc.configure(AUDIO);
    const ch = [buf.getChannelData(0), buf.getChannelData(1)];
    const step = 4800; // 0.1초씩
    for (let i = 0; i < buf.length; i += step) {
      const n = Math.min(step, buf.length - i);
      const planar = new Float32Array(n * 2);
      planar.set(ch[0].subarray(i, i + n), 0);
      planar.set(ch[1].subarray(i, i + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: AUDIO.sampleRate, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / AUDIO.sampleRate) * 1e6), data: planar });
      aenc.encode(ad);
      ad.close();
    }
    await aenc.flush();
    aenc.close();
    if (failure) throw failure;
  }

  // ── 영상: 프레임마다 그려서 인코딩 ──
  const venc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: fail });
  venc.configure(vcfg);
  const total = Math.max(1, Math.round(duration * fps));
  const frameUs = 1e6 / fps;
  const waitQueue = () => new Promise((r) => {
    if ('ondequeue' in venc) venc.addEventListener('dequeue', r, { once: true });
    else yieldNow().then(r);
  });
  try {
    for (let i = 0; i < total; i++) {
      if (signal?.aborted) throw abortError();
      if (failure) throw failure;
      render(i / fps);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * frameUs), duration: Math.round(frameUs) });
      venc.encode(frame, { keyFrame: i % (fps * 2) === 0 }); // 2초마다 키프레임(되감기·재생 장비 호환)
      frame.close();
      while (venc.encodeQueueSize > 6 && !failure) await waitQueue();
      if (i % 3 === 0) { onProgress?.(i / total); await yieldNow(); }
    }
    await venc.flush();
  } finally {
    if (venc.state !== 'closed') venc.close();
  }
  if (failure) throw failure;
  onProgress?.(1);
  muxer.finalize();
  return { blob: new Blob([target.buffer], { type: 'video/mp4' }), ext: 'mp4' };
}
