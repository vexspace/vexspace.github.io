import { t } from './i18n.js';
// 캔버스 + 음악을 실시간 녹화 (MediaRecorder) → Blob
const MIME_CANDIDATES = [
  'video/mp4;codecs=avc3.640028,mp4a.40.2',
  'video/mp4;codecs=avc3,mp4a',
  'video/mp4;codecs=avc1.640028,mp4a.40.2',
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4;codecs=avc1,mp4a',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

export function pickMime() {
  if (!window.MediaRecorder) return null;
  return MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m)) || '';
}

/** <audio> 를 WebAudio 로 연결: 스피커 + 녹화용 스트림, 페이드아웃용 gain */
export class AudioBus {
  constructor(el) { this.el = el; this.ctx = null; this.volume = 1; }
  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.src = this.ctx.createMediaElementSource(this.el);
    // vol: 사용자가 고른 음량(미리보기와 저장되는 영상에 똑같이 적용) → gain: 끝에서 줄어드는 페이드
    this.vol = this.ctx.createGain();
    this.vol.gain.value = this.volume;
    this.gain = this.ctx.createGain();
    this.dest = this.ctx.createMediaStreamDestination();
    this.src.connect(this.vol);
    this.vol.connect(this.gain);
    this.gain.connect(this.ctx.destination);
    this.gain.connect(this.dest);
  }
  /** 음량 0~1. 스피커와 녹화 양쪽에 적용된다. 오디오 그래프를 만들기 전이면 기억해 두었다가 만들 때 넣는다 */
  setVolume(v) {
    this.volume = Math.min(1, Math.max(0, v));
    if (this.vol) this.vol.gain.setValueAtTime(this.volume, this.ctx.currentTime);
  }
  async resume() {
    this.ensure();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
  }
  resetGain() {
    if (!this.ctx) return;
    const g = this.gain.gain;
    g.cancelScheduledValues(this.ctx.currentTime);
    g.setValueAtTime(1, this.ctx.currentTime);
  }
}

export async function exportVideo({ canvas, render, duration, fps = 30, bus, withAudio, onProgress, signal }) {
  const mime = pickMime();
  if (mime === null || !canvas.captureStream) {
    throw new Error(t('err.noRecorder'));
  }
  const tracks = [...canvas.captureStream(fps).getVideoTracks()];
  if (withAudio) {
    await bus.resume();
    tracks.push(...bus.dest.stream.getAudioTracks());
  }
  const stream = new MediaStream(tracks);
  const bitrate = Math.min(20e6, Math.round(canvas.width * canvas.height * fps * 0.25));
  const rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: bitrate, audioBitsPerSecond: 192000 });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };

  return new Promise((resolve, reject) => {
    let raf = 0, stopped = false;
    const cleanup = () => {
      cancelAnimationFrame(raf);
      tracks.forEach((tr) => { if (tr.kind === 'video') tr.stop(); });
      if (withAudio) { bus.el.pause(); bus.resetGain(); }
    };
    const stop = () => {
      if (stopped) return;
      stopped = true;
      setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, 120);
    };
    rec.onerror = (e) => { cleanup(); reject(e.error || new Error(t('err.record'))); };
    rec.onstop = () => {
      cleanup();
      if (signal?.aborted) return reject(new DOMException('취소됨', 'AbortError'));
      const type = (rec.mimeType || mime || 'video/webm').split(';')[0];
      resolve({ blob: new Blob(chunks, { type }), ext: type.includes('mp4') ? 'mp4' : 'webm' });
    };
    signal?.addEventListener('abort', stop, { once: true });

    const begin = async () => {
      render(0);
      if (withAudio) {
        bus.el.loop = true;
        bus.el.currentTime = 0;
        const now = bus.ctx.currentTime;
        const g = bus.gain.gain;
        g.cancelScheduledValues(now);
        g.setValueAtTime(1, now);
        g.setValueAtTime(1, now + Math.max(0, duration - 2.5));
        g.linearRampToValueAtTime(0.0001, now + duration);
        try { await bus.el.play(); } catch { /* 자동재생 차단 시 무음 */ }
      }
      rec.start(500);
      const t0 = performance.now();
      const tick = () => {
        if (stopped) return;
        const t = (performance.now() - t0) / 1000;
        if (t >= duration) { render(duration); onProgress?.(1); stop(); return; }
        render(t);
        onProgress?.(t / duration);
        raf = requestAnimationFrame(tick);
      };
      tick();
    };
    begin().catch((e) => { cleanup(); reject(e); });
  });
}
