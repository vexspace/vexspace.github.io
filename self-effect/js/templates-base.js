// 무빙포스터 템플릿. 각 템플릿은 backdrop(사진 위 그라데이션/레터박스) + overlay(타이포 애니메이션)
// env: { t, ft, W, H, u, f(포맷된 정보), color, L(가로형 여부), D(전체 길이), still }
import { txt, rich, appear, clamp, easeOut, easeInOut, fillGrad, rnd, tx, note, FONTS as F, lookOf } from './util.js';

const rise = (a, u, k = 2) => (1 - a) * u * k;

const classic = {
  id: 'classic', cat: 'elegant', ink: '#ffffff', name: '클래식', desc: '세리프 타이포 · 은은한 줌',
  defaultFilter: 'soft',
  effects: { vignette: 0.45, grain: 0.05 },
  backdrop(ctx, { W, H }) {
    fillGrad(ctx, W, H, 0, H * 0.3, 'rgba(0,0,0,0.45)', 'rgba(0,0,0,0)');
    fillGrad(ctx, W, H, H * 0.45, H, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.72)');
  },
  overlay(ctx, { t, W, H, u, f, color, L }) {
    let a = appear(t, 0.6, 1.8);
    const yT = H * 0.095;
    txt(ctx, 'THE WEDDING OF', W / 2, yT + rise(a, u), { family: F.eserif, size: u * 2.3, weight: 600, spacing: u * 0.9, color, alpha: a * 0.92 });
    a = appear(t, 1.0, 1.8);
    txt(ctx, f.message, W / 2, yT + u * 4.6 + rise(a, u), { family: F.kserif, size: u * 2.4, spacing: u * 0.15, color, alpha: a * 0.88, maxW: W * 0.8 });

    const yN = L ? H * 0.745 : H * 0.735;
    a = appear(t, 1.5, 2.0);
    rich(ctx, [
      { text: f.groom, family: F.kserif, size: u * 6.6, weight: 700, spacing: u * 0.3 },
      { text: '  &  ', family: F.eserif, style: 'italic', size: u * 6, weight: 400 },
      { text: f.bride, family: F.kserif, size: u * 6.6, weight: 700, spacing: u * 0.3 },
    ], W / 2, yN + rise(a, u), { color, alpha: a, shadow: u * 1.2, maxW: W * 0.88 });

    a = appear(t, 2.1, 1.6);
    const lw = u * 14 * a;
    ctx.save();
    ctx.globalAlpha = a * 0.8;
    ctx.fillStyle = color;
    ctx.fillRect(W / 2 - lw / 2, yN + u * 3.2, lw, Math.max(1, u * 0.14));
    ctx.restore();

    a = appear(t, 2.4, 1.6);
    const dl = [f.dateDot && `${f.dateDot}  ${f.dowShort}`, f.timeEn].filter(Boolean).join('   |   ');
    txt(ctx, dl, W / 2, yN + u * 8 + rise(a, u), { family: F.eserif, size: u * 3, weight: 600, spacing: u * 0.35, color, alpha: a, maxW: W * 0.9 });
    a = appear(t, 2.8, 1.6);
    txt(ctx, f.venue, W / 2, yN + u * 12.2 + rise(a, u), { family: F.kserif, size: u * 2.4, spacing: u * 0.1, color, alpha: a * 0.9, maxW: W * 0.86 });
  },
};

const film = {
  id: 'film', cat: 'film', ink: '#ffffff', name: '시네마', desc: '레터박스 · 필름 그레인 · 영화 타이틀',
  defaultFilter: 'warm',
  effects: { vignette: 0.5, grain: 0.14, leak: true },
  bar({ W, H, L }) { return L ? Math.max(H * 0.1, (H - W / 2.39) / 2) : H * 0.12; },
  backdrop(ctx, e) {
    const bh = this.bar(e) * easeInOut(clamp(e.t / 1.6));
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, e.W, bh);
    ctx.fillRect(0, e.H - bh, e.W, bh);
    ctx.restore();
  },
  overlay(ctx, e) {
    const { t, W, H, u, f, color, D, still } = e;
    const bh = this.bar(e);
    let a = appear(t, 1.4, 1.4);
    txt(ctx, 'A  WEDDING  FILM', W / 2, bh / 2, { family: F.eserif, size: u * 1.7, weight: 600, spacing: u * 0.8, color, alpha: a * 0.75, baseline: 'middle' });

    // 가운데 영화 타이틀: 나타났다가 사라짐
    const tIn = 1.2, tOut = Math.max(4, Math.min(7, D * 0.4));
    const ta = appear(t, tIn, 2.0) * (still ? 1 : 1 - clamp((t - tOut) / 1.5));
    if (ta > 0) {
      const lift = (1 - appear(t, tIn, 3)) * u * 1.5;
      txt(ctx, 'Our Wedding Day', W / 2, H * 0.48 + lift, { family: F.display, style: 'italic', size: u * 7, color, alpha: ta, shadow: u * 2, shadowColor: 'rgba(0,0,0,0.5)', baseline: 'middle', maxW: W * 0.85, spacing: u * 0.1 });
      txt(ctx, f.message, W / 2, H * 0.48 + u * 6.5 + lift, { family: F.kserif, size: u * 2.4, spacing: u * 0.5, color, alpha: ta * 0.9, shadow: u, shadowColor: 'rgba(0,0,0,0.5)', baseline: 'middle', maxW: W * 0.8 });
    }

    // 하단 바: 이름 타자 효과 → 날짜/장소
    const names = `${f.groom}   ·   ${f.bride}`;
    const len = [...names].length;
    const rv = clamp((t - 2.2) * 10 / len);
    txt(ctx, names, W / 2, H - bh / 2 - u * 1.3, { family: F.kserif, size: u * 2.8, weight: 700, spacing: u * 0.6, color, reveal: rv, baseline: 'middle', maxW: W * 0.9 });
    a = appear(t, 2.5 + len * 0.1, 1.2);
    const info = [f.dateDot && `${f.dateDot} ${f.dowShort}`, f.timeEn, f.venue].filter(Boolean).join('   ·   ');
    txt(ctx, info, W / 2, H - bh / 2 + u * 2.3, { family: F.ksans, size: u * 1.6, weight: 300, spacing: u * 0.25, color, alpha: a * 0.8, baseline: 'middle', maxW: W * 0.9 });
  },
};

const romantic = {
  id: 'romantic', cat: 'elegant', ink: '#ffffff', name: '로맨틱', desc: '흩날리는 꽃잎 · 반짝임 · 캘리그라피',
  defaultFilter: 'soft',
  effects: { vignette: 0.25, grain: 0.03, petals: 26, sparkles: 36, glow: true },
  backdrop(ctx, { W, H }) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = 'rgba(255,180,200,0.35)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    fillGrad(ctx, W, H, 0, H * 0.22, 'rgba(70,30,40,0.35)', 'rgba(70,30,40,0)');
    fillGrad(ctx, W, H, H * 0.48, H, 'rgba(70,30,40,0)', 'rgba(70,30,40,0.62)');
  },
  overlay(ctx, { t, W, H, u, f, color, L }) {
    let a = appear(t, 0.8, 1.6);
    txt(ctx, f.message, W / 2, H * 0.1 + rise(a, u), { family: F.kserif, size: u * 2.4, spacing: u * 0.4, color, alpha: a * 0.9, shadow: u, maxW: W * 0.85 });

    const yS = L ? H * 0.68 : H * 0.69;
    // 손글씨가 써지듯 왼쪽→오른쪽 마스크
    const p = easeInOut(clamp((t - 1.2) / 2.8));
    if (p > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W * 0.06 + W * 0.94 * p, H);
      ctx.clip();
      txt(ctx, "We're getting married", W / 2, yS, { family: F.script, size: L ? u * 11 : u * 10, color, alpha: clamp((t - 1.2) / 0.8), shadow: u * 1.6, shadowColor: 'rgba(80,20,40,0.4)', maxW: W * 0.9 });
      ctx.restore();
    }
    a = appear(t, 3.0, 1.6);
    rich(ctx, [
      { text: f.groom, family: F.kserif, size: u * 4.4, weight: 700, spacing: u * 0.2 },
      { heart: u * 2.6, size: u * 4.4, gap: u * 2, color: '#ffc4d2' },
      { text: f.bride, family: F.kserif, size: u * 4.4, weight: 700, spacing: u * 0.2 },
    ], W / 2, yS + u * 9 + rise(a, u), { color, alpha: a, shadow: u, shadowColor: 'rgba(80,20,40,0.4)', maxW: W * 0.85 });
    a = appear(t, 3.5, 1.6);
    txt(ctx, [f.korDate, f.timeKo].filter(Boolean).join('  '), W / 2, yS + u * 13.6 + rise(a, u), { family: F.kserif, size: u * 2.4, spacing: u * 0.1, color, alpha: a * 0.92, shadow: u * 0.8, maxW: W * 0.9 });
    a = appear(t, 3.9, 1.6);
    txt(ctx, f.venue, W / 2, yS + u * 17.2 + rise(a, u), { family: F.kserif, size: u * 2.2, spacing: u * 0.1, color, alpha: a * 0.85, shadow: u * 0.8, maxW: W * 0.9 });
  },
};

const modern = {
  id: 'modern', cat: 'modern', ink: '#ffffff', name: '모던', desc: '흑백 · 빅 타이포 · 미니멀',
  defaultFilter: 'mono',
  effects: { vignette: 0.3, grain: 0.06 },
  backdrop(ctx, { W, H }) {
    fillGrad(ctx, W, H, H * 0.4, H, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.78)');
  },
  overlay(ctx, { t, W, H, u, f, color, L }) {
    const pad = u * 6;
    const big = L ? u * 25 : u * 27;
    const bigBase = L ? H - pad : H - pad - u * 18;

    let a = appear(t, 0.8, 1.2);
    txt(ctx, `SAVE THE DATE${f.year ? '   —   ' + f.year : ''}`, pad, bigBase - big * 0.78 - u * 1.6 + rise(a, u, 1.5), { family: F.ksans, size: u * 1.8, weight: 700, spacing: u * 0.7, color, alpha: a, align: 'left' });

    // 큰 날짜 숫자가 마스크 안에서 올라옴
    const p = easeOut(clamp((t - 1.1) / 1.4));
    if (p > 0 && f.dateShort) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, bigBase - big * 0.86, W, big * 1.02);
      ctx.clip();
      txt(ctx, f.dateShort, pad - big * 0.04, bigBase + (1 - p) * big * 0.95, { family: F.ksans, size: big, weight: 200, color, align: 'left', maxW: W - pad * 2, spacing: -big * 0.02 });
      ctx.restore();
    }

    const al = L ? 'right' : 'left';
    const x = L ? W - pad : pad;
    a = appear(t, 2.0, 1.4);
    const lw = (L ? u * 26 : W - pad * 2) * a;
    const ly = L ? H - pad - u * 12.5 : bigBase + u * 4;
    ctx.save();
    ctx.globalAlpha = 0.7 * a;
    ctx.fillStyle = color;
    ctx.fillRect(L ? x - lw : x, ly, lw, Math.max(1, u * 0.15));
    ctx.restore();

    const yNm = L ? H - pad - u * 7 : bigBase + u * 10;
    const mw = L ? W * 0.4 : W - pad * 2;
    a = appear(t, 2.3, 1.4);
    txt(ctx, `${f.groom}  &  ${f.bride}`, x, yNm + rise(a, u), { family: F.ksans, size: u * 4, weight: 300, spacing: u * 0.2, color, align: al, alpha: a, maxW: mw });
    a = appear(t, 2.6, 1.4);
    txt(ctx, [f.dowEn, f.timeEn].filter(Boolean).join('  ·  '), x, yNm + u * 4.2 + rise(a, u), { family: F.ksans, size: u * 1.9, weight: 400, spacing: u * 0.5, color, align: al, alpha: a * 0.85, maxW: mw });
    a = appear(t, 2.9, 1.4);
    txt(ctx, f.venue, x, yNm + u * 7.4 + rise(a, u), { family: F.ksans, size: u * 2.1, weight: 300, spacing: u * 0.1, color, align: al, alpha: a * 0.85, maxW: mw });
    txt(ctx, f.message, x, L ? pad + u * 2 : pad + u * 2, { family: F.ksans, size: u * 1.8, weight: 300, spacing: u * 0.4, color, align: al, alpha: appear(t, 3.2, 1.4) * 0.8, maxW: mw });
  },
};

const magazine = {
  id: 'magazine', cat: 'modern', ink: '#ffffff', name: '매거진', desc: '잡지 커버 · 마스트헤드 · 바코드',
  defaultFilter: 'none',
  effects: { vignette: 0.2, grain: 0.04 },
  backdrop(ctx, { W, H }) {
    fillGrad(ctx, W, H, 0, H * 0.4, 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0)');
    fillGrad(ctx, W, H, H * 0.55, H, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.65)');
  },
  overlay(ctx, { t, W, H, u, f, color, L }) {
    const pad = u * 5;
    const accent = '#f1d9a6';
    let a = appear(t, 0.4, 1.2);
    const top = pad + u * 1.2;
    txt(ctx, 'SPECIAL WEDDING ISSUE', pad, top, { family: F.eserif, size: u * 1.6, weight: 700, spacing: u * 0.5, color, alpha: a, align: 'left' });
    txt(ctx, f.dateDot ? `VOL. ${f.year}  ·  ${f.dateDot}` : '', W - pad, top, { family: F.eserif, size: u * 1.6, weight: 700, spacing: u * 0.5, color, alpha: a, align: 'right' });

    // 마스트헤드: 글자별로 순차 등장
    const mLook = lookOf('WEDDING');
    const word = tx('WEDDING');
    note(word);
    ctx.save();
    ctx.font = `900 100px ${F.display}`;
    const w100 = ctx.measureText(word).width;
    const ms = Math.min((W - pad * 2) / w100 * 100, L ? H * 0.26 : H * 0.17) * mLook.k; // 폭 맞춤 뒤에 사용자가 고른 크기를 곱한다
    const mBase = top + u * 1.5 + ms * 0.74;
    ctx.font = `900 ${ms}px ${F.display}`;
    const total = ctx.measureText(word).width;
    ctx.textAlign = 'left';
    ctx.fillStyle = mLook.color || color;
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = u;
    for (let i = 0; i < word.length; i++) {
      const la = appear(t, 0.7 + i * 0.09, 1.0);
      if (la <= 0) continue;
      ctx.globalAlpha = la;
      ctx.fillText(word[i], W / 2 - total / 2 + ctx.measureText(word.slice(0, i)).width, mBase + (1 - la) * u * 3);
    }
    ctx.restore();

    // 커버 라인
    const blocks = [
      { k: 'The Big Day', v: f.korDate, v2: f.timeKo },
      { k: 'Where', v: f.venue },
    ].filter((b) => b.v);
    let y = L ? H * 0.5 : H * 0.55;
    const cw = L ? W * 0.36 : W * 0.6;
    blocks.forEach((b, j) => {
      const ba = appear(t, 1.7 + j * 0.4, 1.3);
      const dx = (1 - ba) * -u * 3;
      txt(ctx, b.k, pad + dx, y, { family: F.eserif, style: 'italic', size: u * 2.4, weight: 600, color: accent, alpha: ba, align: 'left' });
      txt(ctx, b.v, pad + dx, y + u * 3.6, { family: F.kserif, size: u * 2.7, weight: 700, color, alpha: ba, align: 'left', maxW: cw, shadow: u * 0.8 });
      if (b.v2) txt(ctx, b.v2, pad + dx, y + u * 7, { family: F.kserif, size: u * 2.2, color, alpha: ba * 0.9, align: 'left', maxW: cw });
      y += b.v2 ? u * 12 : u * 8.5;
    });

    // 하단 이름 + 메시지
    a = appear(t, 2.4, 1.6);
    const nb = H - pad - u * 4.6;
    rich(ctx, [
      { text: f.groom, family: F.kserif, size: u * 6.5, weight: 700 },
      { text: ' & ', family: F.display, style: 'italic', size: u * 5.5, color: accent },
      { text: f.bride, family: F.kserif, size: u * 6.5, weight: 700 },
    ], pad, nb + rise(a, u), { align: 'left', color, alpha: a, shadow: u, maxW: W - pad * 2 - u * 16 });
    txt(ctx, f.message, pad, H - pad, { family: F.kserif, size: u * 2.3, spacing: u * 0.3, color, alpha: appear(t, 2.8, 1.4) * 0.9, align: 'left', maxW: W - pad * 2 - u * 16 });

    // 바코드
    a = appear(t, 3.0, 1.2);
    if (a > 0) {
      const bw = u * 13, bh = u * 4.6, bx = W - pad - bw, by = H - pad - bh - u * 2;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fff';
      ctx.fillRect(bx - u * 0.8, by - u * 0.8, bw + u * 1.6, bh + u * 3.6);
      ctx.fillStyle = '#111';
      const unit = bw / 90;
      let cx = bx, i = 0;
      const seed = Number(f.compact || 7);
      while (cx < bx + bw) {
        const w = (1 + Math.floor(rnd(i, seed) * 3)) * unit;
        if (i % 2 === 0) ctx.fillRect(cx, by, Math.min(w, bx + bw - cx), bh);
        cx += w; i++;
      }
      ctx.restore();
      txt(ctx, `8 ${f.compact || '00000000'} 0`, bx + bw / 2, by + bh + u * 2, { family: F.ksans, size: u * 1.3, weight: 400, spacing: u * 0.3, color: '#111', alpha: a });
    }
  },
};

export const BASE = [classic, romantic, film, modern, magazine];
