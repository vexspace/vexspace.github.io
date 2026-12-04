// 미리보기 음악 재생(WebAudio). 영상 만들기는 encoder.js 가 한다.
/** <audio> 를 WebAudio 로 연결: 미리보기 재생의 음량과 끝 페이드 */
export class AudioBus {
  constructor(el) { this.el = el; this.ctx = null; this.volume = 1; }
  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.src = this.ctx.createMediaElementSource(this.el);
    // vol: 사용자가 고른 음량 → gain: 끝에서 줄어드는 페이드. 저장되는 영상의 음악은 encoder.js 가 같은 값으로 따로 합성한다
    this.vol = this.ctx.createGain();
    this.vol.gain.value = this.volume;
    this.gain = this.ctx.createGain();
    this.src.connect(this.vol);
    this.vol.connect(this.gain);
    this.gain.connect(this.ctx.destination);
  }
  /** 음량 0~1. 오디오 그래프를 만들기 전이면 기억해 두었다가 만들 때 넣는다 */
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
