// 종이 배경 위에 사진을 프레임/카드/도형으로 담는 스타일들
import { txt, appear, clamp, easeOut, rnd, FONTS as F, L } from './util.js';
import {
  up, dl, rect, paper, line, card, fillShape, strokeShape, grow, rotAround, areas, fitBox, stack, rule, heartNames,
  arcText, vtext, wrapText, sprig, wreath, star4, diamondRule, barcode, tape, strokeHeart, seal, TAU,
} from './kit.js';

const pstack = (ctx, e, box, lines, o = {}) => stack(ctx, e, box, lines, { ls: 1.3, ps: 1.4, ...o });

const arch = {
  id: 'arch', cat: 'elegant', ink: '#4a3f35', name: '아치', desc: '아치 창 · 크림 페이퍼 · 올리브 가지',
  defaultFilter: 'soft', effects: { grain: 0.05 },
  geo(e) {
    const a = areas(e, { m: 7, split: 0.48, splitP: 0.62, gap: 5 });
    return { ph: { ...fitBox(a.ph, 0.7, 0.94), shape: 'arch' }, tx: a.tx };
  },
  photo(e) { return this.geo(e).ph; },
  under(ctx, e) {
    paper(ctx, e, '#f3ede4');
    strokeShape(ctx, grow(this.geo(e).ph, e.s * 1.3), e.s * 0.12, '#a58a6a', appear(e.t, 0.3, 1.6));
  },
  overlay(ctx, e) {
    const { t, s, f, color } = e;
    const { ph, tx } = this.geo(e);
    const p = appear(t, 0.8, 2.6), o = { color: '#8f9c7a', size: s * 2.6, n: 8, p, lw: Math.max(1, s * 0.12) };
    const by = ph.y + ph.h + s * 1.2;
    sprig(ctx, ph.x + s * 2, by, ph.x - s * 4.5, by - s * 19, s * 4, o);
    sprig(ctx, ph.x + ph.w - s * 2, by, ph.x + ph.w + s * 4.5, by - s * 19, -s * 4, o);
    pstack(ctx, e, tx, [
      { t: 'SAVE THE DATE', f: F.tenor, z: 1.4, sp: 0.9, c: '#a58a6a' },
      { t: `${f.gEn} & ${f.bEn}`, f: F.pinyon, z: 7.4, g: 2.2, h: 7 },
      rule(8, 2, '#a58a6a'),
      { t: `${f.groom}  ·  ${f.bride}`, f: F.kserif, z: 2.4, sp: 0.5, g: 2.4 },
      { t: dl(f), f: F.eserif, w: 600, z: 2.3, sp: 0.3, g: 1.6 },
      { t: f.venue, f: F.kserif, z: 1.9, g: 1.1, a: 0.82 },
    ], { t0: 1.2 });
  },
};

const gallery = {
  id: 'gallery', cat: 'modern', ink: '#1c1b1a', name: '갤러리', desc: '전시 포스터 · 넓은 여백 · 산세리프',
  defaultFilter: 'none', effects: { grain: 0.03 },
  geo(e) {
    const a = areas(e, { m: 7, split: 0.6, splitP: 0.66, gap: 6 });
    return a;
  },
  photo(e) { return this.geo(e).ph; },
  under(ctx, e) { paper(ctx, e, '#f6f5f2'); },
  overlay(ctx, e) {
    const { t, s, f, color, L } = e;
    const { tx, ph } = this.geo(e);
    if (L) txt(ctx, 'N°01', tx.x, tx.y + s * 1.2, { family: F.mont, weight: 600, size: s * 1.2, spacing: s * 0.4, color, align: 'left', alpha: appear(t, 0.5, 1.2) });
    pstack(ctx, e, tx, [
      { t: 'A WEDDING EXHIBITION', f: F.mont, w: 600, z: 1.15, sp: 0.5, a: 0.6 },
      { t: up(f.gFull), f: F.mont, w: 300, z: 4.2, sp: 0.15, g: 1.8 },
      { t: `& ${up(f.bFull)}`, f: F.mont, w: 300, z: 4.2, sp: 0.15, g: 1 },
      rule(L ? tx.w / s : (ph.w / s), 2.2, color, 0.1, 1),
      { t: dl(f), f: F.mont, w: 500, z: 1.5, sp: 0.25, g: 1.6 },
      { t: f.venue, f: F.ksans, w: 400, z: 1.6, g: 0.9 },
      { t: f.message, f: F.ksans, w: 300, z: 1.5, g: 0.8, a: 0.6 },
    ], { align: 'left', valign: L ? 'bottom' : 'center', t0: 0.9 });
  },
};

const polaroid = {
  id: 'polaroid', cat: 'film', ink: '#3a322b', name: '폴라로이드', desc: '즉석 사진 · 손글씨 · 마스킹 테이프',
  defaultFilter: 'warm', effects: { grain: 0.05, vignette: 0.18 },
  geo(e) {
    const a = areas(e, { m: 6, split: 0.52, splitP: 0.64, gap: 4 });
    const c = fitBox(a.ph, 0.82, 0.84);
    const mk = (dx, dy, rot, offset) => {
      const cd = { x: c.x + dx, y: c.y + dy, w: c.w, h: c.h };
      return { cd, rot, offset, x: cd.x + c.w * 0.06, y: cd.y + c.w * 0.06, w: c.w * 0.88, h: c.w * 0.92, px: cd.x + c.w / 2, py: cd.y + c.h / 2 };
    };
    return { back: mk(c.w * 0.13, -c.w * 0.03, 0.09, 1), front: mk(-c.w * 0.05, c.w * 0.02, -0.045, 0), tx: a.tx, cw: c.w };
  },
  photo(e) {
    const g = this.geo(e), s = e.s;
    return [g.back, g.front].map((r) => ({ ...r, before: (ctx) => card(ctx, r.cd, { color: '#fdfcf8', blur: s * 2.5, dy: s * 0.8, shadow: 'rgba(60,40,20,0.3)' }) }));
  },
  under(ctx, e) {
    paper(ctx, e, '#e7dfd2');
    const g = ctx.createRadialGradient(e.W * 0.3, e.H * 0.3, 0, e.W * 0.3, e.H * 0.3, Math.max(e.W, e.H) * 0.8);
    g.addColorStop(0, 'rgba(255,250,240,0.5)'); g.addColorStop(1, 'rgba(255,250,240,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, e.W, e.H);
  },
  overlay(ctx, e) {
    const { t, s, f, color } = e;
    const { front: r, tx, cw } = this.geo(e);
    ctx.save();
    rotAround(ctx, r.px, r.py, r.rot);
    txt(ctx, `${f.gEn} & ${f.bEn}`, r.px, r.cd.y + r.cd.h - cw * 0.085, { family: F.caveat, weight: 600, size: cw * 0.1, color: '#3a322b', alpha: appear(t, 1.2, 1.2), maxW: cw * 0.84 });
    ctx.restore();
    tape(ctx, r.px - cw * 0.02, r.cd.y + cw * 0.015, cw * 0.3, cw * 0.075, r.rot - 0.05);
    pstack(ctx, e, tx, [
      { t: f.message || L('우리 결혼해요', "We're getting married"), f: F.pen, z: 6.4, h: 5.6 },
      { ...heartNames(f, F.pen, 4.6), g: 1.4, h: 4.2 },
      {
        g: 0.8, h: 1.2,
        draw: (c, x, y, U, a) => {
          c.save(); c.globalAlpha = a; c.strokeStyle = '#d9838d'; c.lineWidth = Math.max(1.5, U * 0.25); c.lineCap = 'round'; c.beginPath();
          const w = U * 22 * a;
          for (let i = 0; i <= 40; i++) { const px = x - U * 11 + (w * i) / 40, py = y + U * 0.6 + Math.sin(i * 0.9) * U * 0.35; i ? c.lineTo(px, py) : c.moveTo(px, py); }
          c.stroke(); c.restore();
        },
      },
      { t: [f.korDate, f.timeKo].filter(Boolean).join(' '), f: F.pen, z: 3.3, g: 1.6, h: 3 },
      { t: f.venue, f: F.pen, z: 3.1, g: 0.8, h: 2.8, a: 0.85 },
    ], { t0: 1.4 });
  },
};

const filmstrip = {
  id: 'filmstrip', cat: 'film', ink: '#2a2420', name: '필름 스트립', desc: '35mm 필름 3컷 · 타자기 서체',
  defaultFilter: 'warm', effects: { grain: 0.09 },
  geo(e) {
    const { W, H, L, s } = e;
    const n = 3, frames = [];
    let strip, tx;
    if (L) {
      const sh = H * 0.5, fh = sh * 0.7, gap = s * 1.6, fw = Math.min(fh * 1.42, (W - gap * (n + 1)) / n);
      const y = H * 0.1, total = fw * n + gap * (n - 1), x0 = (W - total) / 2;
      strip = { x: 0, y, w: W, h: sh, horiz: true, band: sh * 0.15 };
      for (let i = 0; i < n; i++) frames.push({ x: x0 + i * (fw + gap), y: y + (sh - fh) / 2, w: fw, h: fh });
      tx = { x: s * 8, y: y + sh + s * 3, w: W - s * 16, h: H - (y + sh) - s * 7 };
    } else {
      const top = H * 0.045, avail = H * 0.69, gap = s * 1.4;
      const fh = (avail - gap * (n + 1)) / n, fw = Math.min(fh * 1.38, W * 0.62), sw = fw / 0.7;
      const x = (W - sw) / 2;
      strip = { x, y: 0, w: sw, h: top + avail + s * 2, horiz: false, band: sw * 0.15 };
      for (let i = 0; i < n; i++) frames.push({ x: x + (sw - fw) / 2, y: top + gap + i * (fh + gap), w: fw, h: fh });
      tx = { x: s * 7, y: strip.h + s * 3, w: W - s * 14, h: H - strip.h - s * 8 };
    }
    return { strip, frames, tx };
  },
  photo(e) { return this.geo(e).frames.map((r, i) => ({ ...r, shape: 'round', r: e.s * 0.5, offset: i })); },
  under(ctx, e) {
    const { s } = e;
    paper(ctx, e, '#e9e1d2');
    const { strip: st, frames } = this.geo(e);
    ctx.save();
    ctx.shadowColor = 'rgba(40,25,10,0.35)'; ctx.shadowBlur = s * 3; ctx.shadowOffsetY = s * 0.8;
    ctx.fillStyle = '#12100e'; ctx.fillRect(st.x, st.y, st.w, st.h);
    ctx.restore();
    // 퍼포레이션
    const pw = st.band * 0.42, ph = st.band * 0.55, pitch = pw * 2.1;
    ctx.fillStyle = '#e9e1d2';
    const len = st.horiz ? st.w : st.h;
    for (let p = pitch * 0.4; p < len; p += pitch) {
      for (const side of [0, 1]) {
        const c = st.band * 0.5;
        ctx.beginPath();
        if (st.horiz) ctx.roundRect(st.x + p, (side ? st.y + st.h - c : st.y + c) - ph / 2, pw, ph, pw * 0.2);
        else ctx.roundRect((side ? st.x + st.w - c : st.x + c) - ph / 2, st.y + p, ph, pw, pw * 0.2);
        ctx.fill();
      }
    }
    // 필름 엣지 마킹
    const amber = '#e8a13a', fz = st.band * 0.26;
    frames.forEach((fr, i) => {
      const label = `▸ ${21 + i}A      WEDDING 400`;
      if (st.horiz) txt(ctx, label, fr.x, fr.y - st.band * 0.12, { family: F.mono, weight: 700, size: fz, color: amber, align: 'left', alpha: 0.9 });
      else {
        ctx.save(); ctx.translate(fr.x - st.band * 0.12, fr.y + fr.h); ctx.rotate(-Math.PI / 2);
        txt(ctx, label, 0, 0, { family: F.mono, weight: 700, size: fz, color: amber, align: 'left', alpha: 0.9 });
        ctx.restore();
      }
    });
  },
  overlay(ctx, e) {
    const { f } = e;
    pstack(ctx, e, this.geo(e).tx, [
      { t: `${f.gEn} & ${f.bEn}`, f: F.elite, z: 4.2, h: 3.8 },
      { t: 'a love story, now showing', f: F.elite, z: 1.6, g: 1.2, a: 0.65 },
      rule(8, 1.8, e.color, 0.12, 0.6),
      { t: dl(f, '  ·  '), f: F.elite, z: 2, g: 1.8 },
      { t: [f.groom && `${f.groom} ♥ ${f.bride}`, f.venue].filter(Boolean).join('   |   '), f: F.ksans, w: 400, z: 1.6, g: 1.1, a: 0.85 },
    ], { t0: 1.0 });
  },
};

const photobooth = {
  id: 'photobooth', cat: 'film', ink: '#2b2622', name: '네컷 사진', desc: '포토부스 2×2 프레임',
  defaultFilter: 'soft', effects: { grain: 0.04 },
  geo(e) {
    const a = areas(e, { m: 5, split: 0.64, splitP: 0.76, gap: 4 });
    const g = e.s * 1.4, cw = (a.ph.w - g) / 2, ch = (a.ph.h - g) / 2;
    const cells = [0, 1, 2, 3].map((i) => ({ x: a.ph.x + (i % 2) * (cw + g), y: a.ph.y + Math.floor(i / 2) * (ch + g), w: cw, h: ch, offset: i }));
    return { cells, tx: a.tx };
  },
  photo(e) { return this.geo(e).cells; },
  under(ctx, e) { paper(ctx, e, '#f5f0e8'); },
  overlay(ctx, e) {
    const { t, ft, s, f, color } = e;
    const { tx } = this.geo(e);
    pstack(ctx, e, tx, [
      { t: `${f.gEn} & ${f.bEn}`, f: F.pinyon, z: 6.4, h: 6 },
      { t: 'OUR WEDDING DAY', f: F.mont, w: 600, z: 1.2, sp: 0.9, g: 1.4 },
      { t: dl(f), f: F.mont, w: 400, z: 1.5, sp: 0.2, g: 1.6 },
      { t: f.venue, f: F.ksans, w: 300, z: 1.5, g: 0.9 },
    ], { t0: 0.9 });
    const a = appear(t, 1.6, 1);
    strokeHeart(ctx, tx.x + tx.w - s * 3, tx.y + s * 2.4, s * 1.5 * (1 + 0.08 * Math.sin(ft * 3)), '#e58a94', 0, a, true);
    star4(ctx, tx.x + s * 2.6, tx.y + tx.h - s * 2.4, s * 1.1, '#d8b56a', a * (0.6 + 0.4 * Math.sin(ft * 2.4)));
  },
};

const ticket = {
  id: 'ticket', cat: 'unique', ink: '#2a2a26', name: '티켓', desc: '입장권 · 절취선 · 바코드',
  defaultFilter: 'none', effects: { grain: 0.05, vignette: 0.2 },
  geo(e) {
    const { W, H, L, s } = e;
    const M = s * 7, pm = s * 2.2;
    const cd = { x: M, y: M * (L ? 1.3 : 1), w: W - 2 * M, h: H - 2 * M * (L ? 1.3 : 1), shape: 'round', r: s * 2 };
    let ph, tx, perf;
    if (L) {
      ph = { x: cd.x + pm, y: cd.y + pm, w: cd.w * 0.57, h: cd.h - 2 * pm };
      perf = { x: ph.x + ph.w + pm, v: true };
      tx = { x: perf.x + s * 3.5, y: cd.y + s * 4, w: cd.x + cd.w - perf.x - s * 7, h: cd.h - s * 8 };
    } else {
      ph = { x: cd.x + pm, y: cd.y + pm, w: cd.w - 2 * pm, h: cd.h * 0.56 };
      perf = { y: ph.y + ph.h + pm, v: false };
      tx = { x: cd.x + s * 4, y: perf.y + s * 3, w: cd.w - s * 8, h: cd.y + cd.h - perf.y - s * 6 };
    }
    return { cd, ph: { ...ph, shape: 'round', r: s }, tx, perf };
  },
  photo(e) { return this.geo(e).ph; },
  under(ctx, e) {
    const { s } = e, bg = '#2f4034';
    paper(ctx, e, bg);
    const { cd, perf } = this.geo(e);
    card(ctx, cd, { color: '#f6f0e4', blur: s * 3, dy: s, shadow: 'rgba(0,0,0,0.4)' });
    ctx.save();
    ctx.fillStyle = bg; ctx.strokeStyle = 'rgba(42,42,38,0.4)'; ctx.lineWidth = Math.max(1, s * 0.14); ctx.setLineDash([s * 0.8, s * 0.8]);
    const pts = perf.v ? [[perf.x, cd.y], [perf.x, cd.y + cd.h]] : [[cd.x, perf.y], [cd.x + cd.w, perf.y]];
    pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, s * 1.7, 0, TAU); ctx.fill(); });
    ctx.beginPath(); ctx.moveTo(pts[0][0] + (perf.v ? 0 : s * 2.2), pts[0][1] + (perf.v ? s * 2.2 : 0)); ctx.lineTo(pts[1][0] - (perf.v ? 0 : s * 2.2), pts[1][1] - (perf.v ? s * 2.2 : 0)); ctx.stroke();
    ctx.restore();
  },
  overlay(ctx, e) {
    const { f, color } = e, accent = '#a8643f';
    const { tx } = this.geo(e);
    const rows = [['DATE', [f.dateDot, f.dowShort].filter(Boolean).join(' ')], ['TIME', f.timeEn], ['PLACE', f.venue]].filter((r) => r[1]);
    pstack(ctx, e, tx, [
      { t: 'WEDDING TICKET  ·  ADMIT ALL', f: F.mono, w: 700, z: 1.1, sp: 0.3, c: accent },
      { t: `${f.gEn} & ${f.bEn}`, up: 1, f: F.bebas, z: 6, sp: 0.3, g: 1.6, h: 5.2 },
      { t: `${f.groom}  ♥  ${f.bride}`, f: F.kserif, w: 700, z: 2, sp: 0.3, g: 0.9 },
      rule(tx.w / e.s, 1.6, color, 0.1, 0.35),
      ...rows.map(([k, v], i) => ({
        g: i ? 1.3 : 1.8, h: 2,
        draw: (c, x, y, U, a) => {
          txt(c, k, x, y + U * 1.5, { family: F.mono, size: U * 1.05, weight: 700, spacing: U * 0.3, color: accent, align: 'left', alpha: a });
          txt(c, v, x + U * 8, y + U * 1.6, { family: F.ksans, size: U * 1.85, weight: 500, color, align: 'left', alpha: a, maxW: tx.w - U * 8 });
        },
      })),
      { g: 2.2, h: 4.4, draw: (c, x, y, U, a) => barcode(c, x, y, Math.min(tx.w, U * 30), U * 4.4, Number(f.compact || 7), color, a) },
      { t: `NO. ${f.compact || '00000000'}  ·  ${f.message || 'FOREVER'}`, f: F.mono, z: 1.05, sp: 0.2, g: 0.9, a: 0.7 },
    ], { align: 'left', t0: 0.9, dt: 0.2 });
  },
};

const NEWS_BODY = (f) => `After years of laughter, long walks and countless cups of coffee, ${f.gFull} and ${f.bFull} have decided to spend the rest of their lives together. Family and friends are warmly invited to witness the beginning of their new chapter. Sources close to the couple report that both said yes without a moment of hesitation, and that the celebration is expected to be the happiest day of the year. Dress warmly in love, bring your brightest smile, and join us as two families become one.`;
const newspaper = {
  id: 'newspaper', cat: 'unique', ink: '#1d1a16', name: '신문 1면', desc: '호외 · 헤드라인 · 흑백 보도사진',
  defaultFilter: 'mono', effects: { grain: 0.08 },
  geo(e) {
    const { W, H, L, s } = e;
    const M = s * 6, mastH = s * (L ? 8 : 9), yB = M + mastH + s * 4.6;
    if (L) {
      const ph = { x: M, y: yB, w: (W - 2 * M) * 0.57, h: H - M - yB - s * 3 };
      return { M, mastH, yB, ph, col: { x: ph.x + ph.w + s * 3, y: yB, w: W - M - (ph.x + ph.w + s * 3), h: H - M - yB } };
    }
    const headH = s * 10.5;
    const ph = { x: M, y: yB + headH, w: W - 2 * M, h: H - M - (yB + headH) - s * 33 };
    return { M, mastH, yB, headH, ph, col: { x: M, y: ph.y + ph.h + s * 3.4, w: W - 2 * M, h: H - M - (ph.y + ph.h + s * 3.4) } };
  },
  photo(e) { return this.geo(e).ph; },
  under(ctx, e) { paper(ctx, e, '#efe9dc'); },
  overlay(ctx, e) {
    const { t, W, H, s, f, color, L } = e;
    const g = this.geo(e), { M, ph, col } = g;
    let a = appear(t, 0.4, 1.2);
    txt(ctx, 'The Wedding Times', W / 2, M + g.mastH * 0.8, { family: F.fraktur, weight: 700, size: g.mastH, color, alpha: a, maxW: W - 2 * M });
    const y1 = M + g.mastH + s * 1.2;
    rect(ctx, M, y1, W - 2 * M, Math.max(2, s * 0.3), color, a);
    rect(ctx, M, y1 + s * 0.55, W - 2 * M, Math.max(1, s * 0.08), color, a);
    const dlo = { family: F.oldstd, size: s * 1.25, color, alpha: a, spacing: s * 0.15 };
    txt(ctx, 'SPECIAL EDITION', M, y1 + s * 2.4, { ...dlo, align: 'left', weight: 700 });
    txt(ctx, f.dateEnLong, W / 2, y1 + s * 2.4, dlo);
    txt(ctx, 'PRICELESS', W - M, y1 + s * 2.4, { ...dlo, align: 'right', weight: 700 });
    rect(ctx, M, y1 + s * 3.1, W - 2 * M, Math.max(1, s * 0.08), color, a);

    const head = `${up(f.gEn)} & ${up(f.bEn)} TO WED`;
    const body = NEWS_BODY(f);
    const box = (bx, by, bw, al) => {
      strokeShape(ctx, { x: bx, y: by, w: bw, h: s * 9.6 }, s * 0.12, color, al);
      txt(ctx, 'WHEN & WHERE', bx + bw / 2, by + s * 2.1, { family: F.oldstd, weight: 700, size: s * 1.2, spacing: s * 0.4, color, alpha: al });
      txt(ctx, [f.korDate, f.timeKo].filter(Boolean).join(' '), bx + bw / 2, by + s * 5.2, { family: F.nserif, weight: 600, size: s * 1.9, color, alpha: al, maxW: bw - s * 2 });
      txt(ctx, f.venue, bx + bw / 2, by + s * 8, { family: F.nserif, weight: 400, size: s * 1.7, color, alpha: al, maxW: bw - s * 2 });
    };
    const cap = `${f.groom} · ${f.bride}  —  ${f.message || L('저희 결혼합니다', "We're getting married")}`;
    txt(ctx, cap, ph.x, ph.y + ph.h + s * 2, { family: F.nserif, size: s * 1.3, color, align: 'left', alpha: appear(t, 1.2, 1.2) * 0.8, maxW: ph.w });
    if (L) {
      a = appear(t, 0.9, 1.4);
      const n = wrapText(ctx, head, col.x, col.y + s * 4.2, col.w, s * 5, { family: F.oldstd, weight: 700, size: s * 4.6, color, alpha: a, maxLines: 3 });
      let y = col.y + s * 4.2 + (n - 1) * s * 5 + s * 3;
      txt(ctx, 'A love story years in the making', col.x, y, { family: F.oldstd, style: 'italic', size: s * 1.9, color, align: 'left', alpha: a, maxW: col.w });
      rect(ctx, col.x, y + s * 1.2, col.w, Math.max(1, s * 0.08), color, a);
      y += s * 3.6;
      const boxY = col.y + col.h - s * 9.6;
      const maxLines = Math.max(0, Math.floor((boxY - s * 1.5 - y) / (s * 2.8)) + 1);
      wrapText(ctx, body, col.x, y, col.w, s * 2.8, { family: F.oldstd, size: s * 1.95, color, alpha: appear(t, 1.4, 1.4) * 0.9, justify: true, maxLines });
      box(col.x, boxY, col.w, appear(t, 1.8, 1.4));
    } else {
      a = appear(t, 0.9, 1.4);
      txt(ctx, head, W / 2, g.yB + s * 5.2, { family: F.oldstd, weight: 700, size: s * 5.2, color, alpha: a, maxW: W - 2 * M });
      txt(ctx, 'A love story years in the making', W / 2, g.yB + s * 8.4, { family: F.oldstd, style: 'italic', size: s * 2, color, alpha: a });
      const cw = (col.w - s * 3) / 2;
      const maxLines = Math.max(0, Math.floor(col.h / (s * 2.6)));
      wrapText(ctx, body, col.x, col.y + s * 1.6, cw, s * 2.6, { family: F.oldstd, size: s * 1.8, color, alpha: appear(t, 1.4, 1.4) * 0.9, justify: true, maxLines });
      line(ctx, col.x + cw + s * 1.5, col.y, col.x + cw + s * 1.5, col.y + col.h, s * 0.08, color, 0.6 * a);
      const bx = col.x + cw + s * 3;
      box(bx, col.y, cw, appear(t, 1.8, 1.4));
      wrapText(ctx, 'Together with their families, the couple request the honour of your presence. Reception to follow.', bx, col.y + s * 12.8, cw, s * 2.6,
        { family: F.oldstd, style: 'italic', size: s * 1.8, color, alpha: appear(t, 2, 1.4) * 0.85, maxLines: Math.max(0, Math.floor((col.h - s * 11) / (s * 2.6))) });
    }
  },
};

const TRACKS = (f) => [['01', 'First Hello', ''], ['02', 'Falling For You', ''], ['03', 'The Proposal', ''], ['04', 'Our Wedding Day', f.dateShort]];
const vinyl = {
  id: 'vinyl', cat: 'film', ink: '#25211d', name: 'LP 앨범', desc: '돌아가는 레코드 · 트랙리스트',
  defaultFilter: 'fade', effects: { grain: 0.06 },
  geo(e) {
    const { W, H, L, s } = e;
    const M = s * 7;
    if (L) {
      const c = Math.min(H * 0.62, W * 0.34), x = W * 0.08, y = (H - c) / 2;
      return { cv: { x, y, w: c, h: c }, rec: { cx: x + c * 1.02, cy: y + c / 2, r: c * 0.46 }, tx: { x: x + c * 1.62, y: H * 0.2, w: W - M - (x + c * 1.62), h: H * 0.6 } };
    }
    const c = Math.min(W * 0.62, H * 0.38), x = W * 0.07, y = H * 0.08;
    return { cv: { x, y, w: c, h: c }, rec: { cx: x + c * 1.02, cy: y + c / 2, r: c * 0.46 }, tx: { x: M, y: y + c + s * 5, w: W - 2 * M, h: H - M - (y + c + s * 5) } };
  },
  photo(e) {
    const { cv } = this.geo(e), s = e.s;
    return { ...cv, before: (ctx) => card(ctx, cv, { color: '#222', blur: s * 3, dy: s, shadow: 'rgba(30,20,10,0.4)' }) };
  },
  under(ctx, e) {
    const { ft, s, f } = e, accent = '#b8553a';
    paper(ctx, e, '#e8e0d2');
    const { rec } = this.geo(e), { cx, cy, r } = rec;
    ctx.save();
    ctx.shadowColor = 'rgba(30,20,10,0.35)'; ctx.shadowBlur = s * 2.5; ctx.shadowOffsetY = s * 0.6;
    ctx.fillStyle = '#131211'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = Math.max(0.6, r * 0.004);
    for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc(cx, cy, r * (0.4 + i * 0.022), 0, TAU); ctx.stroke(); }
    // 고정된 빛 반사
    for (const a0 of [-0.6, 2.54]) {
      const g = ctx.createConicGradient(a0, cx, cy);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.05, 'rgba(255,255,255,0.13)'); g.addColorStop(0.1, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 0.97, 0, TAU); ctx.arc(cx, cy, r * 0.38, 0, TAU, true); ctx.fill();
    }
    ctx.restore();
    // 회전하는 라벨
    const rot = ft * 1.1;
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(cx, cy, r * 0.34, 0, TAU); ctx.fill();
    arcText(ctx, `${up(f.gEn)} & ${up(f.bEn)}  ✦  THE WEDDING ALBUM  ✦  `, cx, cy, r * 0.25, rot, { family: F.mont, weight: 600, size: r * 0.055, color: '#f6ead9', fit: true });
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    txt(ctx, f.dateShort || '♥', 0, -r * 0.08, { family: F.bebas, size: r * 0.09, color: '#f6ead9' });
    ctx.restore();
    ctx.fillStyle = '#e8e0d2'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.035, 0, TAU); ctx.fill();
  },
  overlay(ctx, e) {
    const { f, color, s } = e, accent = '#b8553a';
    const { tx } = this.geo(e);
    pstack(ctx, e, tx, [
      { t: 'SIDE A  —  THE WEDDING ALBUM', f: F.mont, w: 700, z: 1.1, sp: 0.5, c: accent },
      { t: `${f.gEn} & ${f.bEn}`, f: F.bodoni, st: 'italic', w: 500, z: 5.4, g: 1.6, h: 5 },
      rule(tx.w / s, 1.8, color, 0.1, 0.5),
      ...TRACKS(f).map(([n, title, v], i) => ({
        g: i ? 1.1 : 1.8, h: 2.3,
        draw: (c, x, y, U, a) => {
          const last = i === 3;
          txt(c, n, x, y + U * 1.8, { family: F.mono, size: U * 1.15, weight: 700, color: accent, align: 'left', alpha: a });
          txt(c, title, x + U * 4, y + U * 1.85, { family: F.eserif, size: U * 2.3, weight: last ? 700 : 500, style: last ? 'normal' : 'italic', color, align: 'left', alpha: a });
          txt(c, v, x + tx.w, y + U * 1.8, { family: F.mono, size: U * 1.2, weight: 700, color, align: 'right', alpha: a });
        },
      })),
      rule(tx.w / s, 1.6, color, 0.1, 0.5),
      { t: [f.dowShort, f.timeEn].filter(Boolean).join('  ') + (f.venue ? `   LIVE AT  ${f.venue}` : ''), f: F.ksans, w: 500, z: 1.5, g: 1.6 },
      { t: `${f.groom} ♥ ${f.bride}${f.message ? '  —  ' + f.message : ''}`, f: F.ksans, w: 300, z: 1.5, g: 0.8, a: 0.75 },
    ], { align: 'left', t0: 0.9, dt: 0.2 });
  },
};

const postcard = {
  id: 'postcard', cat: 'unique', ink: '#2c3e6b', name: '에어메일', desc: '항공 엽서 · 우표 · 소인',
  defaultFilter: 'warm', effects: { grain: 0.05 },
  geo(e) {
    const { s } = e;
    const a = areas(e, { m: 8.5, split: 0.52, splitP: 0.5, gap: 5 });
    return a;
  },
  photo(e) {
    const { ph } = this.geo(e), s = e.s, o = s * 1.1;
    return { ...ph, before: (ctx) => card(ctx, { x: ph.x - o, y: ph.y - o, w: ph.w + 2 * o, h: ph.h + 2 * o }, { color: '#fff', blur: s * 1.6, dy: s * 0.4, shadow: 'rgba(40,30,10,0.25)' }) };
  },
  under(ctx, e) {
    const { W, H, s } = e, red = '#c8473d', blue = '#34558b';
    paper(ctx, e, '#f8f3e8');
    // 에어메일 줄무늬 테두리
    const b = s * 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(b, b, W - 2 * b, H - 2 * b); ctx.clip('evenodd');
    const st = s * 2.4;
    for (let i = -H / st - 2, k = 0; i < W / st + 2; i++, k++) {
      if (k % 3 === 2) continue;
      ctx.fillStyle = k % 3 === 0 ? red : blue;
      ctx.beginPath(); ctx.moveTo(i * st, 0); ctx.lineTo(i * st + st, 0); ctx.lineTo(i * st + st + H, H); ctx.lineTo(i * st + H, H); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  },
  overlay(ctx, e) {
    const { t, s, f, color } = e, red = '#c8473d', blue = '#34558b';
    const { tx } = this.geo(e);
    // PAR AVION
    let a = appear(t, 0.6, 1.2);
    const lw = s * 13, lh = s * 4.4;
    fillShape(ctx, { x: tx.x, y: tx.y, w: lw, h: lh }, blue, a);
    txt(ctx, 'AIR MAIL', tx.x + lw / 2, tx.y + s * 1.9, { family: F.mont, weight: 700, size: s * 1.25, spacing: s * 0.3, color: '#fff', alpha: a });
    txt(ctx, 'PAR AVION', tx.x + lw / 2, tx.y + s * 3.6, { family: F.mont, weight: 500, size: s * 1.0, spacing: s * 0.3, color: '#fff', alpha: a });
    // 우표
    a = appear(t, 0.9, 1.2);
    const sw = s * 8.4, sh = s * 10.4, sx = tx.x + tx.w - sw, sy = tx.y;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.2)'; ctx.shadowBlur = s * 0.8; ctx.fillRect(sx, sy, sw, sh); ctx.shadowBlur = 0;
    ctx.fillStyle = '#f8f3e8';
    const d = s * 0.42;
    for (let x = sx; x <= sx + sw + 1; x += sw / 10) { ctx.beginPath(); ctx.arc(x, sy, d, 0, TAU); ctx.arc(x, sy + sh, d, 0, TAU); ctx.fill(); }
    for (let y = sy; y <= sy + sh + 1; y += sh / 12) { ctx.beginPath(); ctx.arc(sx, y, d, 0, TAU); ctx.arc(sx + sw, y, d, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#f3d9d4'; ctx.fillRect(sx + s * 0.9, sy + s * 0.9, sw - s * 1.8, sh - s * 1.8);
    ctx.restore();
    strokeHeart(ctx, sx + sw / 2, sy + sh * 0.44, s * 2.5, red, 0, a, true);
    txt(ctx, 'LOVE', sx + sw / 2, sy + sh - s * 1.8, { family: F.mont, weight: 700, size: s * 1.1, spacing: s * 0.3, color: red, alpha: a });
    // 소인
    a = appear(t, 1.3, 1.0);
    const pcx = sx - s * 2.5, pcy = sy + sh * 0.62, pr = s * 4.6;
    ctx.save(); ctx.globalAlpha = a * 0.75; ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, s * 0.16);
    ctx.beginPath(); ctx.arc(pcx, pcy, pr, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(pcx, pcy, pr * 0.66, 0, TAU); ctx.stroke();
    for (let i = 0; i < 4; i++) { ctx.beginPath(); for (let k = 0; k <= 20; k++) { const x = pcx + pr + k * s * 0.5, y = pcy - s * 2.1 + i * s * 1.4 + Math.sin(k * 0.8) * s * 0.3; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.restore();
    arcText(ctx, 'WEDDING DAY ✦ SAVE THE DATE ✦ ', pcx, pcy, pr * 0.83, -Math.PI / 2, { family: F.mont, weight: 600, size: s * 0.85, color, alpha: a * 0.75, fit: true });
    txt(ctx, f.dateShort, pcx, pcy + s * 0.5, { family: F.mono, weight: 700, size: s * 1.5, color, alpha: a * 0.8 });
    // 손글씨
    const top = tx.y + s * 13.5;
    const ruled = (text, z = 3.3, extra = {}) => ({
      h: z * 1.05, g: 1.0, ...extra,
      draw: (c, x, y, U, al, box) => {
        txt(c, text, x + U * 0.5, y + z * U * 0.82, { family: F.pen, size: z * U, color, align: 'left', alpha: al, maxW: box.w - U });
        rect(c, x, y + z * U * 1.05, box.w * al, Math.max(1, U * 0.08), color, 0.3 * al);
      },
    });
    pstack(ctx, e, { x: tx.x, y: top, w: tx.w, h: tx.y + tx.h - top }, [
      { t: L('To. 소중한 분들께', 'To. our dear friends'), f: F.pen, z: 4.4, h: 4 },
      ruled(f.message || L('저희 결혼합니다', "We're getting married"), 3.5, { g: 1.4 }),
      ruled(`${f.groom} ♥ ${f.bride}`),
      ruled([f.korDate, f.timeKo].filter(Boolean).join(' ')),
      ruled(f.venue || L('함께해 주세요', 'Please join us')),
    ], { align: 'left', valign: 'center', t0: 1.4 });
  },
};

const botanical = {
  id: 'botanical', cat: 'elegant', ink: '#f2ecdd', name: '보태니컬', desc: '딥 그린 · 타원 프레임 · 자라나는 리스',
  defaultFilter: 'soft', effects: { grain: 0.05, vignette: 0.3 },
  geo(e) {
    const a = areas(e, { m: 8, split: 0.48, splitP: 0.6, gap: 6 });
    return { ph: { ...fitBox(a.ph, 0.78, 0.8), shape: 'oval' }, tx: a.tx };
  },
  photo(e) { return this.geo(e).ph; },
  under(ctx, e) { paper(ctx, e, '#2e3a30'); },
  overlay(ctx, e) {
    const { t, s, f } = e, gold = '#cbb47f';
    const { ph, tx } = this.geo(e);
    strokeShape(ctx, grow(ph, s * 1.1), s * 0.12, gold, appear(t, 0.3, 1.6));
    const cx = ph.x + ph.w / 2, cy = ph.y + ph.h / 2;
    wreath(ctx, cx, cy, ph.w / 2 + s * 3.2, ph.h / 2 + s * 3.2, { color: '#8fa680', color2: '#a9b98f', n: 16, size: s * 3.2, p: appear(t, 0.6, 3.2), gap: 0.5, start: 0.12, stem: Math.max(1, s * 0.12) });
    pstack(ctx, e, tx, [
      { t: 'TOGETHER WITH THEIR FAMILIES', f: F.tenor, z: 1.25, sp: 0.8, c: gold },
      { t: `${f.gEn} & ${f.bEn}`, f: F.script, z: 7.6, g: 2, h: 7.4 },
      { g: 1.8, h: 0.4, draw: (c, x, y, U, a) => diamondRule(c, x, y, U * 18 * a, gold, a, Math.max(1, U * 0.12)) },
      { t: `${f.groom}  ·  ${f.bride}`, f: F.kserif, z: 2.3, sp: 0.5, g: 2.2 },
      { t: dl(f), f: F.eserif, w: 500, z: 2.2, sp: 0.3, g: 1.5 },
      { t: f.venue, f: F.kserif, z: 1.9, g: 1.1, a: 0.85 },
    ], { t0: 1.4 });
  },
};

const orbit = {
  id: 'orbit', cat: 'elegant', ink: '#3d332b', name: '오르빗', desc: '원형 사진 · 회전하는 원형 타이포',
  defaultFilter: 'soft', effects: { grain: 0.05 },
  geo(e) {
    const a = areas(e, { m: 7, split: 0.5, splitP: 0.62, gap: 5 });
    return { ph: { ...fitBox(a.ph, 1, 0.76), shape: 'circle' }, tx: a.tx };
  },
  photo(e) { return this.geo(e).ph; },
  under(ctx, e) { paper(ctx, e, '#efe7dc'); },
  overlay(ctx, e) {
    const { t, ft, s, f, color } = e, accent = '#b08d57';
    const { ph, tx } = this.geo(e);
    const cx = ph.x + ph.w / 2, cy = ph.y + ph.h / 2, r = ph.w / 2;
    const a = appear(t, 0.4, 1.8);
    strokeShape(ctx, { shape: 'circle', x: cx - r - s * 1.2, y: cy - r - s * 1.2, w: (r + s * 1.2) * 2, h: (r + s * 1.2) * 2 }, s * 0.1, accent, a);
    const base = `SAVE THE DATE  ·  ${f.dateDot || 'OUR WEDDING DAY'}  ·  ${up(f.gEn)} & ${up(f.bEn)}  ·  `;
    const rr = r + s * 3.6, fz = s * 1.35;
    const reps = Math.max(1, Math.round((TAU * rr) / (base.length * fz * 0.78)));
    arcText(ctx, base.repeat(reps), cx, cy, rr, -Math.PI / 2 + ft * 0.1, { family: F.tenor, size: fz, color, alpha: a * 0.9, fit: true });
    const oa = ft * 0.45;
    fillShape(ctx, { shape: 'circle', x: cx + (r + s * 1.2) * Math.cos(oa) - s * 0.5, y: cy + (r + s * 1.2) * Math.sin(oa) - s * 0.5, w: s, h: s }, accent, a);
    pstack(ctx, e, tx, [
      { t: f.gEn, up: 1, f: F.italiana, z: 5.6, sp: 0.8 },
      { t: 'and', f: F.pinyon, z: 3.4, g: 0.6, h: 2.8, c: accent },
      { t: f.bEn, up: 1, f: F.italiana, z: 5.6, sp: 0.8, g: 0.9 },
      rule(7, 2.4, accent),
      { t: `${f.groom}  ·  ${f.bride}`, f: F.kserif, z: 2.1, sp: 0.5, g: 2.2 },
      { t: dl(f), f: F.tenor, z: 1.6, sp: 0.3, g: 1.4 },
      { t: f.venue, f: F.kserif, z: 1.8, g: 1, a: 0.85 },
    ], { t0: 1.2 });
  },
};

const deco = {
  id: 'deco', cat: 'unique', ink: '#dcc083', name: '아르데코', desc: '블랙 & 골드 · 1920s 개츠비',
  defaultFilter: 'mono', effects: { grain: 0.06, vignette: 0.3 },
  geo(e) {
    const a = areas(e, { m: 9, split: 0.46, splitP: 0.6, gap: 6 });
    return { ph: { ...fitBox(a.ph, 0.72, 0.86), shape: 'arch' }, tx: a.tx };
  },
  photo(e) { return this.geo(e).ph; },
  under(ctx, e) {
    const { W, H, s, t, ft } = e, gold = '#d4b572';
    paper(ctx, e, '#101317');
    const { ph } = this.geo(e);
    // 선버스트
    const cx = ph.x + ph.w / 2, cy = ph.y + ph.w / 2, a = appear(t, 0.3, 2);
    ctx.save(); ctx.strokeStyle = gold; ctx.lineWidth = Math.max(1, s * 0.1);
    for (let i = 0; i <= 24; i++) {
      const an = Math.PI + (i / 24) * Math.PI, r0 = ph.w / 2 + s * 2.4, r1 = r0 + s * (i % 2 ? 3 : 5.5) * a;
      ctx.globalAlpha = a * (0.45 + 0.3 * Math.sin(ft * 1.5 + i * 0.7));
      ctx.beginPath(); ctx.moveTo(cx + r0 * Math.cos(an), cy + r0 * Math.sin(an)); ctx.lineTo(cx + r1 * Math.cos(an), cy + r1 * Math.sin(an)); ctx.stroke();
    }
    ctx.restore();
    strokeShape(ctx, grow(ph, s * 0.8), s * 0.18, gold, a);
    strokeShape(ctx, grow(ph, s * 1.6), s * 0.08, gold, a * 0.8);
    // 테두리 + 모서리 부채꼴
    const m = s * 3;
    strokeShape(ctx, { x: m, y: m, w: W - 2 * m, h: H - 2 * m }, s * 0.16, gold, a);
    strokeShape(ctx, { x: m + s * 0.8, y: m + s * 0.8, w: W - 2 * m - s * 1.6, h: H - 2 * m - s * 1.6 }, s * 0.07, gold, a * 0.8);
    ctx.save(); ctx.strokeStyle = gold; ctx.lineWidth = Math.max(1, s * 0.1); ctx.globalAlpha = a;
    [[m, m, 0], [W - m, m, Math.PI / 2], [W - m, H - m, Math.PI], [m, H - m, -Math.PI / 2]].forEach(([x, y, st]) => {
      for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(x, y, s * (2 + k * 1.6), st, st + Math.PI / 2); ctx.stroke(); }
    });
    ctx.restore();
  },
  overlay(ctx, e) {
    const { f, color } = e;
    pstack(ctx, e, this.geo(e).tx, [
      { t: 'THE WEDDING OF', f: F.poiret, z: 1.8, sp: 1 },
      { t: f.gEn, up: 1, f: F.limelight, z: 6, sp: 0.4, g: 2.2 },
      { t: '&', f: F.limelight, z: 3, g: 1 },
      { t: f.bEn, up: 1, f: F.limelight, z: 6, sp: 0.4, g: 1 },
      { g: 2.6, h: 0.4, draw: (c, x, y, U, a) => diamondRule(c, x, y, U * 20 * a, color, a, Math.max(1, U * 0.14)) },
      { t: dl(f), f: F.poiret, z: 2.1, sp: 0.4, g: 2.4 },
      { t: f.venue, f: F.kserif, z: 1.9, g: 1.2, a: 0.9 },
    ], { t0: 1.0 });
  },
};

const split = {
  id: 'split', cat: 'modern', ink: '#f6ead9', name: '컬러 블록', desc: '테라코타 면 분할 · 큰 숫자',
  defaultFilter: 'warm', effects: { grain: 0.06 },
  photo({ W, H, L }) { return L ? { x: 0, y: 0, w: W * 0.54, h: H } : { x: 0, y: 0, w: W, h: H * 0.58 }; },
  under(ctx, e) { paper(ctx, e, '#b4533a'); },
  overlay(ctx, e) {
    const { t, W, H, s, f, color, L } = e;
    const ph = this.photo(e), pad = s * 7;
    const tx = L ? { x: ph.w + pad, y: pad, w: W - ph.w - pad * 2, h: H - pad * 2 } : { x: pad, y: ph.h + s * 4, w: W - pad * 2, h: H - ph.h - s * 9 };
    // 경계선 세로 글자
    ctx.save();
    ctx.translate(L ? ph.w + s * 2.6 : W - s * 2.6, L ? H - pad : ph.h + s * 4);
    ctx.rotate(L ? -Math.PI / 2 : Math.PI / 2);
    txt(ctx, 'THE WEDDING DAY  —  ' + (f.year || ''), 0, 0, { family: F.mont, weight: 600, size: s * 1.1, spacing: s * 0.6, color, align: 'left', alpha: appear(t, 0.8, 1.4) * 0.8 });
    ctx.restore();
    pstack(ctx, e, tx, [
      { t: 'SAVE THE DATE', f: F.mont, w: 700, z: 1.3, sp: 0.8 },
      { t: f.dateShort || 'W-DAY', f: F.bebas, z: 21, h: 18.4, g: 1.2, sp: 0.2 },
      rule(8, 1.8, color, 0.25, 1),
      { t: `${f.groom} & ${f.bride}`, f: F.ksans, w: 500, z: 3, g: 2.2 },
      { t: [f.dowEn, f.timeEn].filter(Boolean).join('  '), f: F.mont, w: 500, z: 1.5, sp: 0.35, g: 1.3 },
      { t: f.venue, f: F.ksans, w: 300, z: 1.75, g: 0.9 },
      { t: f.message, f: F.ksans, w: 300, z: 1.5, g: 0.8, a: 0.7 },
    ], { align: 'left', valign: 'center', t0: 0.8, dt: 0.2 });
  },
};

const invitation = {
  id: 'invitation', cat: 'elegant', ink: '#5a4a3c', name: '청첩장', desc: '아이보리 카드 · 모노그램 · 정갈한 명조',
  defaultFilter: 'soft', effects: { grain: 0.04 },
  geo(e) {
    const { L, s } = e;
    const a = areas(e, { m: 9, split: 0.46, splitP: 0.56, gap: 5 });
    const box = L ? a.ph : { ...a.ph, y: a.ph.y + s * 11, h: a.ph.h - s * 11 };
    return { ph: { ...fitBox(box, L ? 0.8 : 0.95, L ? 0.9 : 1), shape: 'round', r: s * 0.6 }, tx: a.tx, mono: L ? null : { cx: e.W / 2, cy: a.ph.y + s * 4.6 } };
  },
  photo(e) { return this.geo(e).ph; },
  under(ctx, e) {
    const { W, H, s, t } = e, a = appear(t, 0.3, 1.6), gold = '#b99a68';
    paper(ctx, e, '#faf6ef');
    strokeShape(ctx, { x: s * 3, y: s * 3, w: W - s * 6, h: H - s * 6 }, s * 0.12, gold, a);
    strokeShape(ctx, { x: s * 3.7, y: s * 3.7, w: W - s * 7.4, h: H - s * 7.4 }, s * 0.06, gold, a * 0.8);
  },
  monogram(ctx, cx, cy, U, a, f, color) {
    const gold = '#b99a68';
    strokeShape(ctx, { shape: 'circle', x: cx - U * 4, y: cy - U * 4, w: U * 8, h: U * 8 }, U * 0.1, gold, a);
    line(ctx, cx, cy - U * 1.8, cx, cy + U * 1.8, U * 0.08, gold, a);
    txt(ctx, f.gI, cx - U * 1.9, cy + U * 1.15, { family: F.eserif, weight: 500, size: U * 3.4, color, alpha: a });
    txt(ctx, f.bI, cx + U * 1.9, cy + U * 1.15, { family: F.eserif, weight: 500, size: U * 3.4, color, alpha: a });
  },
  overlay(ctx, e) {
    const { t, s, f, color } = e, gold = '#b08d57';
    const g = this.geo(e), self = this;
    if (g.mono) this.monogram(ctx, g.mono.cx, g.mono.cy, s, appear(t, 0.5, 1.6), f, color);
    pstack(ctx, e, g.tx, [
      g.mono ? null : { h: 8, draw: (c, x, y, U, a) => self.monogram(c, x, y + U * 4, U, a, f, color) },
      { t: 'WEDDING INVITATION', f: F.tenor, z: 1.25, sp: 0.9, c: gold, g: g.mono ? 0 : 2.4 },
      { t: `${f.groom}  ·  ${f.bride}`, f: F.kserif, w: 700, z: 3.6, sp: 0.4, g: 2.2 },
      { t: f.message || L('저희 두 사람 결혼합니다', 'We are getting married'), f: F.kserif, z: 2.1, g: 1.8 },
      { t: L('소중한 분들을 초대합니다', 'We joyfully invite you'), f: F.kserif, z: 1.9, g: 0.9, a: 0.8 },
      rule(6, 2, gold),
      { t: [f.korDate, f.timeKo].filter(Boolean).join(' '), f: F.kserif, z: 2.1, g: 2 },
      { t: f.venue, f: F.kserif, z: 2, g: 0.9 },
    ], { t0: 0.9 });
  },
};

const scrap = {
  id: 'scrap', cat: 'unique', ink: '#3b3a45', name: '스크랩북', desc: '다이어리 꾸미기 · 테이프 · 손글씨',
  defaultFilter: 'warm', effects: { grain: 0.04 },
  geo(e) {
    const { W, H, L, s } = e;
    const q = L ? H : Math.min(W, H * 0.6);
    const defs = L
      ? [[0.36, 0.34, 0.56, 1.3, 0.04, 1], [0.17, 0.5, 0.42, 0.8, -0.05, 0], [0.42, 0.74, 0.36, 1.05, -0.06, 2]]
      : [[0.6, 0.47, 0.5, 1.2, 0.06, 1], [0.4, 0.22, 0.6, 0.82, -0.045, 0], [0.3, 0.6, 0.4, 0.9, -0.08, 2]];
    const cards = defs.map(([cx, cy, w, ar, rot, offset]) => {
      const cw = w * q, ch = cw / ar, b = cw * 0.05;
      const cd = { x: cx * W - cw / 2, y: cy * H - ch / 2, w: cw, h: ch };
      return { cd, rot, offset, x: cd.x + b, y: cd.y + b, w: cw - 2 * b, h: ch - 2 * b, px: cx * W, py: cy * H };
    });
    const tx = L ? { x: W * 0.64, y: s * 9, w: W * 0.36 - s * 7, h: H - s * 18 } : { x: s * 7, y: H * 0.765, w: W - s * 14, h: H * 0.235 - s * 5 };
    return { cards, tx };
  },
  photo(e) {
    const s = e.s;
    return this.geo(e).cards.map((r) => ({ ...r, before: (ctx) => card(ctx, r.cd, { color: '#fff', blur: s * 2, dy: s * 0.6, shadow: 'rgba(40,40,60,0.28)' }) }));
  },
  under(ctx, e) {
    const { W, H, s } = e;
    paper(ctx, e, '#f4f1ea');
    ctx.save(); ctx.strokeStyle = 'rgba(110,135,175,0.2)'; ctx.lineWidth = 1; ctx.beginPath();
    const st = s * 3;
    for (let x = st; x < W; x += st) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = st; y < H; y += st) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke(); ctx.restore();
  },
  overlay(ctx, e) {
    const { t, ft, s, f, color } = e;
    const { cards, tx } = this.geo(e);
    const tapes = ['rgba(240,170,170,0.8)', 'rgba(233,214,150,0.82)', 'rgba(160,200,190,0.8)'];
    cards.forEach((c, i) => {
      ctx.save(); rotAround(ctx, c.px, c.py, c.rot);
      tape(ctx, c.px + (i === 1 ? -c.cd.w * 0.3 : 0), c.cd.y + c.cd.w * 0.01, c.cd.w * 0.3, c.cd.w * 0.07, i === 1 ? -0.5 : 0.04, tapes[i]);
      if (i === 1) tape(ctx, c.px + c.cd.w * 0.3, c.cd.y + c.cd.w * 0.01, c.cd.w * 0.3, c.cd.w * 0.07, 0.5, tapes[i]);
      ctx.restore();
    });
    const a = appear(t, 1.6, 1);
    const c0 = cards[0].cd, c2 = cards[2].cd;
    strokeHeart(ctx, c0.x + c0.w + s * 1, c0.y + s * 2, s * 2 * (1 + 0.08 * Math.sin(ft * 3)), '#e2717f', Math.max(2, s * 0.3), a);
    star4(ctx, c2.x - s * 0.5, c2.y + c2.h + s * 1, s * 1.6, '#e9c46a', a * (0.7 + 0.3 * Math.sin(ft * 2.2)));
    star4(ctx, c0.x - s * 1.5, c0.y + c0.h * 0.5, s * 1, '#8fb7b0', a);
    pstack(ctx, e, tx, [
      { t: f.message || L('우리 결혼해요!', "We're getting married!"), f: F.gaegu, w: 700, z: 5, h: 4.6 },
      { ...heartNames(f, F.gaegu, 3.6, 700, '#e2717f'), g: 1.1 },
      {
        g: 1.3, h: 3.8,
        draw: (c, x, y, U, al, box) => {
          const text = [f.dateDot, f.dowShort, f.timeEn].filter(Boolean).join(' ');
          txt(c, text, x, y + U * 2.7, { family: F.gaegu, weight: 700, size: U * 2.8, color: '#d5576a', alpha: al, maxW: box.w });
          c.save(); c.globalAlpha = al * 0.8; c.strokeStyle = '#d5576a'; c.lineWidth = Math.max(1.5, U * 0.2);
          c.beginPath(); c.ellipse(x, y + U * 1.8, Math.min(box.w / 2, U * 15) * al, U * 2.3, -0.03, 0.2, TAU * al + 0.5); c.stroke(); c.restore();
        },
      },
      { t: f.venue, f: F.pen, z: 3, g: 0.9, h: 2.8 },
    ], { t0: 1.3 });
  },
};

const hanji = {
  id: 'hanji', cat: 'unique', ink: '#2b221a', name: '한지', desc: '세로쓰기 · 낙관 · 전통 혼례 느낌',
  defaultFilter: 'fade', effects: { grain: 0.08 },
  geo(e) {
    const { W, H, L, s } = e;
    const M = s * 6;
    if (L) {
      const ph = { x: M, y: M, w: (W - 2 * M) * 0.58, h: H - 2 * M };
      const rx = ph.x + ph.w + s * 4;
      return { ph, col: { x: rx, y: M, w: W - M - rx, h: (H - 2 * M) * 0.66 }, tx: { x: rx, y: M + (H - 2 * M) * 0.7, w: W - M - rx, h: (H - 2 * M) * 0.3 } };
    }
    const ph = { x: M, y: M, w: (W - 2 * M) * 0.7, h: (H - 2 * M) * 0.72 };
    return { ph, col: { x: ph.x + ph.w + s * 2, y: M, w: W - M - (ph.x + ph.w + s * 2), h: ph.h }, tx: { x: M, y: ph.y + ph.h + s * 3, w: W - 2 * M, h: H - M - (ph.y + ph.h + s * 3) } };
  },
  photo(e) { return this.geo(e).ph; },
  under(ctx, e) {
    const { W, H, s } = e;
    paper(ctx, e, '#ede4d0');
    // 한지 섬유
    ctx.save(); ctx.strokeStyle = 'rgba(150,125,85,0.16)'; ctx.lineWidth = Math.max(0.8, s * 0.07);
    for (let i = 0; i < 70; i++) {
      const x = rnd(i, 1) * W, y = rnd(i, 2) * H, an = rnd(i, 3) * TAU, l = s * (2 + rnd(i, 4) * 5);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(an) * l * 0.5 + s, y + Math.sin(an) * l * 0.5, x + Math.cos(an) * l, y + Math.sin(an) * l); ctx.stroke();
    }
    ctx.restore();
    const { ph } = this.geo(e);
    strokeShape(ctx, { x: ph.x - s * 0.8, y: ph.y - s * 0.8, w: ph.w + s * 1.6, h: ph.h + s * 1.6 }, s * 0.1, '#2b221a', appear(e.t, 0.3, 1.5) * 0.7);
    // 단청색 띠
    ['#9c3b2e', '#31594a', '#2e4a73'].forEach((c, i) => rect(ctx, 0, H - s * (1.5 - i * 0.5), W, s * 0.5, c, 0.85));
  },
  overlay(ctx, e) {
    const { t, s, f, color } = e;
    const { col, tx } = this.geo(e);
    const z = Math.min(s * 6, col.w * 0.3, (col.h - s * 12) / (Math.max([...f.groom].length, [...f.bride].length) * 1.25));
    const cx = col.x + col.w / 2, gapX = Math.max(z * 1.5, s * 7), top = col.y + s * 5;
    [[f.groom, L('신랑', 'GROOM'), 1, 0.8], [f.bride, L('신부', 'BRIDE'), -1, 1.2]].forEach(([name, label, side, d]) => {
      const a = appear(t, d, 1.8), x = cx + side * gapX / 2;
      txt(ctx, label, x, top - s * 1.6, { family: F.nserif, weight: 400, size: s * 1.5, color: '#9c3b2e', alpha: a });
      ctx.save(); ctx.beginPath(); ctx.rect(x - z, top, z * 2, [...name].length * z * 1.25 * easeOut(clamp((t - d) / 1.8)) + 1); ctx.clip();
      vtext(ctx, name, x, top, { family: F.song, size: z, color, lh: 1.25 });
      ctx.restore();
    });
    const nameH = Math.max([...f.groom].length, [...f.bride].length) * z * 1.25;
    seal(ctx, cx - gapX / 2 - s * 2.4, Math.min(top + nameH + s * 2.5, col.y + col.h - s * 5), s * 4.8, '백년가약', '#b3372b', appear(t, 2.4, 0.8));
    pstack(ctx, e, tx, [
      { t: f.message || L('저희 두 사람 혼인합니다', 'We are getting married'), f: F.nserif, w: 600, z: 2.4, sp: 0.3 },
      rule(6, 1.6, '#9c3b2e'),
      { t: [f.korDate, f.timeKo].filter(Boolean).join(' '), f: F.nserif, w: 400, z: 2, g: 1.8 },
      { t: f.venue, f: F.nserif, w: 400, z: 1.9, g: 0.9, a: 0.9 },
    ], { t0: 1.8 });
  },
};

export const PAPER = [arch, gallery, polaroid, filmstrip, photobooth, ticket, newspaper, vinyl, postcard, botanical, orbit, deco, split, invitation, scrap, hanji];
