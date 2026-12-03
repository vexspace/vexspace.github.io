// 영상 길이는 장면 길이 S 하나다. 사진은 컷(칸)마다 한 장씩 넣는다: photos[i] 가 i번째 컷에 들어간다.
// 컷이 하나인 스타일은 photos[0]만 쓴다. 비어 있는 컷에는 첫 번째 사진이 대신 들어간다. 각 컷은 켄 번즈(줌/팬) 모션.
// 템플릿은 사진을 화면 전체(기본) 또는 photo(env)가 돌려주는 영역(아치/원/카드 등)에 담는다.
import { TEMPLATES } from './templates.js';
import * as FX from './effects.js';
import { shapePath } from './kit.js';
import { clamp, formatData, withTexts } from './util.js';
import { DEFAULT_CROP, cropKey, getCrop, photoRect } from './crop.js';

// 컷마다 번갈아 쓰는 카메라 무빙 (z: 줌, px/py: 확대로 생긴 여유 대비 이동 -1~1). 실제 배율·이동은 crop.js가 계산한다
export const MOTIONS = [
  { z0: 1.0, z1: 1.12, px0: 0, px1: 0, py0: 0, py1: -0.3 },
  { z0: 1.14, z1: 1.02, px0: 0, px1: 0, py0: 0, py1: 0 },
  { z0: 1.1, z1: 1.12, px0: -0.8, px1: 0.8, py0: 0, py1: 0 },
  { z0: 1.03, z1: 1.14, px0: 0.3, px1: -0.2, py0: 0.3, py1: -0.2 },
  { z0: 1.12, z1: 1.1, px0: 0.8, px1: -0.8, py0: 0, py1: 0 },
];

export const DEFAULT_SETTINGS = {
  template: 'classic', filter: 'auto', sceneDuration: 6, transition: 1.2,
  motion: 1, fadeOut: true, color: 'auto',
  volume: 1, muted: false, // 배경 음악 음량(0~1)·음소거 — 저장되는 영상에도 그대로 적용된다
};

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.photos = [];
    this.settings = { ...DEFAULT_SETTINGS };
    this.ratio = '16:9'; // 화면 비율 이름. 사진마다 맞춘 값(crops)을 찾는 키에 쓴다
    this.data = formatData({});
    this.texts = {}; // 사용자가 고친 글자: { [스타일 id]: { [원래 글자]: 새 글자 } }
    this.looks = {}; // 글자별 크기·색: { [스타일 id]: { [원래 글자]: { scale, color } } }
  }

  /** 지금 스타일이 화면에 그리는 글자 목록(원래 글자, 등장 순서, 중복 제거). 시간에 따라 바뀌는 글자는 뺀다 */
  collectTexts() {
    const run = (t) => { const log = []; this.render(t, { still: true, log }); return log; };
    const a = run(3), b = new Set(run(4.37));
    return [...new Set(a)].filter((s) => b.has(s) && /[\p{L}\p{N}]/u.test(s));
  }

  get duration() {
    return this.settings.sceneDuration;
  }

  /** draw 와 같은 환경(env)을 만든다 */
  makeEnv(t, still, tpl) {
    const W = this.canvas.width, H = this.canvas.height;
    const L = W / H > 1.2;
    const u = Math.min(W, H) / 100;
    const s = this.settings;
    return {
      t: still ? 100 : t, ft: still ? Math.max(t, 3) : t, W, H, u, s: L ? u : Math.min(W / 100, H / 135), f: this.data,
      color: s.color === 'auto' ? (tpl.ink || '#ffffff') : s.color, L, D: this.duration, still,
    };
  }

  /** 지금 스타일(과 화면 비율)에서 사진이 들어가는 컷 수. 컷마다 다른 사진을 넣을 수 있다 */
  slotCount() {
    const tpl = TEMPLATES[this.settings.template] || TEMPLATES.classic;
    if (!tpl.photo) return 1;
    const regions = [].concat(tpl.photo(this.makeEnv(3, true, tpl)));
    return Math.max(1, ...regions.map((r) => (r.offset || 0) + 1));
  }

  /** 지금 스타일에서 slot번째 컷의 사진 자리(없으면 화면 전체). 「사진 맞추기」 창이 틀의 비율·모양에 쓴다 */
  photoRegion(slot) {
    const tpl = TEMPLATES[this.settings.template] || TEMPLATES.classic;
    const full = { x: 0, y: 0, w: this.canvas.width, h: this.canvas.height };
    if (!tpl.photo) return full;
    return [].concat(tpl.photo(this.makeEnv(3, true, tpl))).find((r) => (r.offset || 0) === slot) || full;
  }

  /** 영역 r 안에 t 시점의 사진을 그린다. r.offset 번째 컷의 사진을 쓰고, 그 컷이 비어 있으면 첫 번째 사진을 쓴다 */
  drawPhotos(t, r) {
    const { ctx } = this;
    const off = r.offset || 0;
    const own = this.photos[off];
    const ph = own || this.photos.find(Boolean);
    ctx.fillStyle = '#0d0b0a';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    if (!ph) {
      const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
      const tones = [['#6d5a4c', '#b49a85', '#3b302a'], ['#58606b', '#a9b0b6', '#2c3138'], ['#6b5a55', '#c2a9a0', '#3a2d2b'], ['#5a6355', '#aab39f', '#2e352b']][off % 4];
      g.addColorStop(0, tones[0]); g.addColorStop(0.55, tones[1]); g.addColorStop(1, tones[2]);
      ctx.fillStyle = g;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      return;
    }
    // 그 컷의 사진이면 맞춘 값을 쓰고, 첫 번째 사진이 대신 들어간 컷은 기본 위치로 그린다
    const crop = own ? getCrop(own, cropKey(this.settings.template, this.ratio, off)) : DEFAULT_CROP;
    this.drawPhoto(ph, MOTIONS[off % MOTIONS.length], clamp(t / this.settings.sceneDuration), 1, r, crop);
  }

  drawPhoto(ph, m, p, alpha, r, crop = DEFAULT_CROP) {
    const { ctx } = this;
    const { x, y, w: dw, h: dh } = photoRect(ph.img.width, ph.img.height, r.w, r.h, crop, m, p, this.settings.motion);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(ph.img, r.x + x, r.y + y, dw, dh);
    ctx.restore();
  }

  /** @param still 포스터 이미지/썸네일용: 모든 텍스트가 다 나타난 상태 */
  render(t, { still = false, log = null } = {}) {
    const tpl = TEMPLATES[this.settings.template] || TEMPLATES.classic;
    withTexts(this.texts?.[tpl.id], log, () => this.draw(t, still, tpl), this.looks?.[tpl.id]);
  }

  draw(t, still, tpl) {
    const { ctx, settings: s } = this;
    const W = this.canvas.width, H = this.canvas.height;
    const fx = tpl.effects || {};
    const env = this.makeEnv(t, still, tpl);
    const { u, ft, D } = env;
    const gradeId = s.filter === 'auto' ? tpl.defaultFilter : s.filter;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    tpl.under?.(ctx, env);
    const regions = tpl.photo ? [].concat(tpl.photo(env)) : [{ x: 0, y: 0, w: W, h: H }];
    for (const r of regions) {
      ctx.save();
      if (r.rot) {
        const px = r.px ?? r.x + r.w / 2, py = r.py ?? r.y + r.h / 2;
        ctx.translate(px, py); ctx.rotate(r.rot); ctx.translate(-px, -py);
      }
      r.before?.(ctx);
      shapePath(ctx, r);
      ctx.clip();
      this.drawPhotos(t, r);
      FX.grade(ctx, W, H, r.grade || gradeId);
      if (fx.leak) FX.lightLeak(ctx, W, H, t);
      if (fx.glow) FX.glow(ctx, W, H, t);
      r.after?.(ctx);
      ctx.restore();
    }
    tpl.backdrop?.(ctx, env);
    FX.vignette(ctx, W, H, fx.vignette);
    FX.petals(ctx, W, H, ft, u, fx.petals);
    FX.sparkles(ctx, W, H, ft, u, fx.sparkles);
    tpl.overlay(ctx, env);
    FX.grain(ctx, W, H, t, fx.grain);

    if (!still) {
      const black = Math.max(1 - clamp(t / 0.8), s.fadeOut ? clamp((t - (D - 1.5)) / 1.5) : 0);
      if (black > 0) {
        ctx.globalAlpha = black;
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, H);
      }
    }
    ctx.restore();
  }
}
