// 포스터 디자인용 빌딩 블록: 도형/프레임, 장식(잎·리스·달력·스탬프), 텍스트 배치
import { txt, rich, appear, clamp, rnd, setFont, note, heart, tx, quiet, lookOf, FONTS as F } from './util.js';

export const TAU = Math.PI * 2;
export const up = (s) => (s || '').toUpperCase();
/** "2027. 05. 22   SAT   PM 1:00" */
export const dl = (f, sep = '   ') => [f.dateDot, f.dowShort, f.timeEn].filter(Boolean).join(sep);

// ── 도형 ──
export function shapePath(ctx, r) {
  const { x, y, w, h } = r;
  ctx.beginPath();
  switch (r.shape) {
    case 'arch':
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + w / 2);
      ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      break;
    case 'oval': ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, TAU); break;
    case 'circle': ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, TAU); break;
    case 'round': ctx.roundRect(x, y, w, h, r.r || 0); break;
    default: ctx.rect(x, y, w, h);
  }
}
export const grow = (r, o) => ({ ...r, x: r.x - o, y: r.y - o, w: r.w + o * 2, h: r.h + (r.shape === 'arch' ? o : o * 2) });
export function rect(ctx, x, y, w, h, color, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = color; ctx.fillRect(x, y, w, h); ctx.restore();
}
export function paper(ctx, e, color) { rect(ctx, 0, 0, e.W, e.H, color); }
export function fillShape(ctx, r, color, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; shapePath(ctx, r); ctx.fillStyle = color; ctx.fill(); ctx.restore();
}
export function strokeShape(ctx, r, lw, color, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; shapePath(ctx, r); ctx.lineWidth = Math.max(1, lw); ctx.strokeStyle = color; ctx.stroke(); ctx.restore();
}
export function line(ctx, x1, y1, x2, y2, lw, color, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineWidth = Math.max(1, lw); ctx.strokeStyle = color; ctx.stroke(); ctx.restore();
}
/** 그림자가 있는 카드(종이) */
export function card(ctx, r, { color = '#fff', blur = 20, dy = 6, shadow = 'rgba(0,0,0,0.28)' } = {}) {
  ctx.save();
  ctx.shadowColor = shadow; ctx.shadowBlur = blur; ctx.shadowOffsetY = dy;
  shapePath(ctx, r); ctx.fillStyle = color; ctx.fill();
  ctx.restore();
}
export function rotAround(ctx, cx, cy, rot) { ctx.translate(cx, cy); ctx.rotate(rot); ctx.translate(-cx, -cy); }

// ── 레이아웃 ──
/** 가로형: 좌(사진)/우(텍스트), 세로형: 상(사진)/하(텍스트) 영역 분할. 단위 s */
export function areas(e, { m = 6, split = 0.5, splitP = 0.6, gap = 4 } = {}) {
  const { W, H, L, s } = e;
  const M = m * s, g = gap * s;
  if (L) {
    const pw = (W - 2 * M) * split;
    return { M, ph: { x: M, y: M, w: pw - g / 2, h: H - 2 * M }, tx: { x: M + pw + g / 2, y: M, w: (W - 2 * M) - pw - g / 2, h: H - 2 * M } };
  }
  const phh = (H - 2 * M) * splitP;
  return { M, ph: { x: M, y: M, w: W - 2 * M, h: phh - g / 2 }, tx: { x: M, y: M + phh + g / 2, w: W - 2 * M, h: (H - 2 * M) - phh - g / 2 } };
}
/** box 안에 가로세로비 ar(w/h)로 들어가는 가장 큰 사각형 (가운데 정렬) */
export function fitBox(box, ar, scale = 1) {
  const w = Math.min(box.w, box.h * ar) * scale, h = w / ar;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

/**
 * 텍스트 줄들을 box 안에 세로로 쌓는다. 넘치면 자동 축소.
 * line: { t, f, z(크기 s단위), w, st, sp, c, a, up, g(윗 간격), h(줄 높이), sh(그림자), d(등장 시각) }
 *     | { draw(ctx, x, y, U, alpha, box), h, g } | { rich(U) => parts, z, h, g }
 */
export function stack(ctx, e, box, lines, o = {}) {
  const { align = 'center', valign = 'center', t0 = 1.0, dt = 0.25, dur = 1.4, color = e.color } = o;
  lines = lines.filter((l) => l && (l.draw || l.rich || l.t));
  let total = 0;
  // 사용자가 키우거나 줄인 줄은 그만큼 자리를 더(덜) 차지하게 해서 위아래 줄과 겹치지 않게 한다
  const lineK = (l) => {
    if (l.t) return lookOf(l.up ? up(l.t) : l.t).k;
    if (l.rich) return Math.max(...l.rich(1).filter((p) => p.text).map((p) => lookOf(p.text).k), 0) || 1;
    return 1;
  };
  let total0 = 0; // 사용자가 크기를 바꾸기 전의 높이
  lines.forEach((l, i) => { l._k = lineK(l); l._g = i === 0 ? 0 : (l.g ?? 1.2); l._h = (l.h ?? l.z) * l._k; total += l._g + l._h; total0 += l._g + (l.h ?? l.z); });
  const sc = e.L ? (o.ls ?? 1) : (o.ps ?? 1); // 가로형/세로형별 텍스트 블록 확대 (넘치면 아래에서 자동 축소)
  // 자동 축소는 원래 높이로 정한다. 키운 높이로 정하면 한 줄을 키울 때 블록 전체가 줄어 키운 효과가 사라진다
  const U = e.s * sc * Math.min(1, box.h / (total0 * e.s * sc));
  let y = valign === 'top' ? box.y : valign === 'bottom' ? box.y + box.h - total * U : box.y + (box.h - total * U) / 2;
  const x = align === 'left' ? box.x : align === 'right' ? box.x + box.w : box.x + box.w / 2;
  lines.forEach((l, i) => {
    y += l._g * U;
    const a = appear(e.t, l.d ?? (t0 + i * dt), dur);
    const by = y + (l.z ? l.z * l._k : l._h) * U * 0.82 + (1 - a) * U * 1.5;
    if (l.draw) { l.align = align; l.color ??= l.c || color; l.draw(ctx, x, y, U, a, box); }
    else if (l.rich) rich(ctx, l.rich(U), x, by, { align, color: l.c || color, alpha: a * (l.a ?? 1), maxW: box.w, shadow: l.sh ? l.sh * U : 0 });
    else {
      txt(ctx, l.up ? up(l.t) : l.t, x, by, {
        family: l.f, size: l.z * U, weight: l.w, style: l.st, spacing: (l.sp || 0) * U, color: l.c || color, align,
        alpha: a * (l.a ?? 1), maxW: box.w, shadow: l.sh ? l.sh * U : 0, shadowColor: l.shc,
      });
    }
    y += l._h * U;
  });
  return U;
}
/** stack용 가는 구분선 */
export const rule = (w = 10, g = 2, color, lw = 0.12, alpha = 0.8) => ({
  g, h: 0.2,
  draw(ctx, x, y, U, a, box) {
    const ww = Math.min(w * U, box.w) * a;
    const align = this.align || 'center';
    const x0 = align === 'left' ? x : align === 'right' ? x - ww : x - ww / 2;
    rect(ctx, x0, y, ww, Math.max(1, lw * U), color || this.color || '#fff', a * alpha);
  },
});
/** 이름 ♥ 이름 */
export const heartNames = (f, family, z, weight = 400, heartColor = '#e58a94') => ({
  z, rich: (U) => [
    { text: f.groom, family, size: z * U, weight },
    { heart: z * U * 0.55, size: z * U, gap: z * U * 0.4, color: heartColor },
    { text: f.bride, family, size: z * U, weight },
  ],
});

// ── 텍스트 변형 ──
/** 원을 따라 쓰는 글자. center: 글 중앙의 각도(라디안, -PI/2 = 위). fit: 원 전체를 채우도록 자간 자동 */
export function arcText(ctx, text, cx, cy, r, center, o = {}) {
  const look = lookOf(text);
  const { family = F.ksans, weight = 400, style = 'normal', spacing = 0, alpha = 1, fit = false } = o;
  const size = (o.size ?? 16) * look.k, color = look.color || o.color || '#fff';
  text = tx(text) || '';
  note(text);
  ctx.save();
  setFont(ctx, style, weight, size, family);
  if (alpha <= 0.002) { ctx.restore(); return; }
  ctx.fillStyle = color; ctx.globalAlpha *= alpha; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const chars = [...text];
  let ws = chars.map((c) => ctx.measureText(c).width);
  const sum = ws.reduce((a, b) => a + b, 0);
  const sp = fit ? (TAU * r - sum) / chars.length : spacing;
  ws = ws.map((w) => w + sp);
  const total = ws.reduce((a, b) => a + b, 0);
  let acc = 0;
  chars.forEach((c, i) => {
    const ang = center + (acc + ws[i] / 2 - total / 2) / r;
    acc += ws[i];
    ctx.save();
    ctx.translate(cx + r * Math.cos(ang), cy + r * Math.sin(ang));
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillText(c, 0, 0);
    ctx.restore();
  });
  ctx.restore();
}
/** 세로쓰기 */
export function vtext(ctx, text, x, yTop, o = {}) {
  const look = lookOf(text);
  const { family = F.kserif, weight = 400, alpha = 1, lh = 1.2 } = o;
  const size = (o.size ?? 16) * look.k, color = look.color || o.color || '#000';
  text = tx(text) || '';
  note(text);
  ctx.save();
  setFont(ctx, 'normal', weight, size, family);
  if (alpha <= 0.002) { ctx.restore(); return 0; }
  ctx.fillStyle = color; ctx.globalAlpha *= alpha; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  [...text].forEach((c, i) => ctx.fillText(c, x, yTop + size * lh * (i + 0.5)));
  ctx.restore();
  return [...text].length * size * lh;
}
/** 자동 줄바꿈(영문 단어 기준). 그린 줄 수 반환 */
export function wrapText(ctx, text, x, y, maxW, lh, o = {}) {
  const look = lookOf(text);
  const { family = F.eserif, weight = 400, style = 'normal', alpha = 1, justify = false, maxLines = 99 } = o;
  const size = (o.size ?? 16) * look.k, color = look.color || o.color || '#000';
  lh *= look.k;
  text = tx(text) || '';
  note(text);
  ctx.save();
  setFont(ctx, style, weight, size, family);
  ctx.fillStyle = color; ctx.globalAlpha *= alpha; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const words = text.split(/\s+/);
  const lines = [];
  let cur = [];
  for (const w of words) {
    if (cur.length && ctx.measureText([...cur, w].join(' ')).width > maxW) { lines.push(cur); cur = [w]; } else cur.push(w);
  }
  if (cur.length) lines.push(cur);
  const n = Math.min(lines.length, maxLines);
  if (alpha > 0.002) {
    for (let i = 0; i < n; i++) {
      const ws = lines[i];
      if (justify && i < lines.length - 1 && ws.length > 1) {
        const tw = ws.reduce((a, w) => a + ctx.measureText(w).width, 0);
        const gap = (maxW - tw) / (ws.length - 1);
        let cx = x;
        ws.forEach((w) => { ctx.fillText(w, cx, y + i * lh); cx += ctx.measureText(w).width + gap; });
      } else ctx.fillText(ws.join(' '), x, y + i * lh);
    }
  }
  ctx.restore();
  return n;
}

// ── 장식 ──
export function leaf(ctx, x, y, len, ang, color) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -len * 0.3, len, 0);
  ctx.quadraticCurveTo(len * 0.45, len * 0.3, 0, 0);
  ctx.fillStyle = color; ctx.fill();
  ctx.restore();
}
/** 휘어진 가지 + 잎. p(0~1)만큼 자라남 */
export function sprig(ctx, x0, y0, x1, y1, bend, o = {}) {
  const { color = '#8f9c7a', n = 7, size = 20, p = 1, lw = 1.2, alpha = 1 } = o;
  if (p <= 0) return;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / d) * bend, cy = my + (dx / d) * bend;
  const B = (t) => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1];
  const T = (t) => Math.atan2(2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy), 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx));
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath(); ctx.moveTo(x0, y0);
  for (let i = 1; i <= 24; i++) { const t = (i / 24) * p; const [px, py] = B(t); ctx.lineTo(px, py); }
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / (n + 0.6);
    if (t > p) break;
    const g = clamp((p - t) * 5);
    const [px, py] = B(t), a = T(t), sz = size * (1 - 0.45 * t) * g;
    leaf(ctx, px, py, sz, a + (i % 2 ? 0.75 : -0.75), color);
    if (i % 2 === 0 && i < n - 1) leaf(ctx, px, py, sz * 0.8, a + 0.75, color);
  }
  if (p >= 0.98) { const [px, py] = B(1); leaf(ctx, px, py, size * 0.55, T(1), color); }
  ctx.restore();
}
/** 타원을 따라 양쪽으로 올라가는 리스(월계관) */
export function wreath(ctx, cx, cy, rx, ry, o = {}) {
  const { color = '#8fa37f', color2, n = 13, size = 18, p = 1, gap = 0.45, start = 0.2, stem = 1, alpha = 1 } = o;
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  for (const side of [1, -1]) {
    const span = Math.PI - start - gap;
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) {
      const ang = Math.PI / 2 + side * (start + (i / 30) * span * p);
      const px = cx + rx * Math.cos(ang), py = cy + ry * Math.sin(ang);
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.strokeStyle = color; ctx.lineWidth = stem; ctx.stroke();
    for (let i = 0; i < n; i++) {
      const fr = (i + 0.5) / n;
      if (fr > p) break;
      const g = clamp((p - fr) * 6);
      const ang = Math.PI / 2 + side * (start + fr * span);
      const px = cx + rx * Math.cos(ang), py = cy + ry * Math.sin(ang);
      const dir = Math.atan2(ry * Math.cos(ang) * side, -rx * Math.sin(ang) * side);
      const sz = size * (1 - 0.3 * fr) * g;
      leaf(ctx, px, py, sz, dir + side * 0.6, color);
      leaf(ctx, px, py, sz * 0.85, dir - side * 0.6, color2 || color);
    }
  }
  ctx.restore();
}
export function star4(ctx, x, y, s, color, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.28 : s, an = (i / 8) * TAU - Math.PI / 2; ctx.lineTo(x + r * Math.cos(an), y + r * Math.sin(an)); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
/** ◆ 가 가운데 있는 구분선 */
export function diamondRule(ctx, cx, y, w, color, a = 1, lw = 1) {
  if (a <= 0) return;
  const d = lw * 4;
  rect(ctx, cx - w / 2, y - lw / 2, w / 2 - d * 2, lw, color, a);
  rect(ctx, cx + d * 2, y - lw / 2, w / 2 - d * 2, lw, color, a);
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = color; ctx.translate(cx, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-d * 0.7, -d * 0.7, d * 1.4, d * 1.4); ctx.restore();
}
export function barcode(ctx, x, y, w, h, seed, color = '#111', a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = color;
  const unit = w / 90;
  let cx = x, i = 0;
  while (cx < x + w) {
    const bw = (1 + Math.floor(rnd(i, seed) * 3)) * unit;
    if (i % 2 === 0) ctx.fillRect(cx, y, Math.min(bw, x + w - cx), h);
    cx += bw; i++;
  }
  ctx.restore();
}
/** 마스킹 테이프 */
export function tape(ctx, cx, cy, w, h, rot, color = 'rgba(233,214,150,0.78)') {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.fillStyle = color; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-w / 2, -h / 2, w, h * 0.3);
  ctx.restore();
}
export function strokeHeart(ctx, cx, cy, s, color, lw, a = 1, fill = false) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  if (fill) { ctx.fillStyle = color; heart(ctx, cx, cy, s); } else {
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.35);
    ctx.bezierCurveTo(cx - s * 0.95, cy - s * 0.25, cx - s * 0.45, cy - s * 0.98, cx, cy - s * 0.45);
    ctx.bezierCurveTo(cx + s * 0.45, cy - s * 0.98, cx + s * 0.95, cy - s * 0.25, cx, cy + s * 0.35);
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke();
  }
  ctx.restore();
}
/** 붉은 낙관(도장): 2×2 글자 */
export function seal(ctx, x, y, s, text, color = '#b3372b', a = 1) {
  if (a <= 0) return;
  const look = lookOf(text);
  text = tx(text) || '';
  note(text);
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, s, s, s * 0.08); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = s * 0.025; ctx.strokeRect(x + s * 0.07, y + s * 0.07, s * 0.86, s * 0.86);
  setFont(ctx, 'normal', 400, s * 0.36 * Math.min(1.25, look.k), F.song); // 도장 안에 들어가야 해서 키우는 폭을 제한한다
  ctx.fillStyle = look.color || '#fff6ea'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const c = [...text];
  // 전통 방식: 오른쪽 위 → 오른쪽 아래 → 왼쪽 위 → 왼쪽 아래
  [[0.71, 0.3], [0.71, 0.72], [0.29, 0.3], [0.29, 0.72]].forEach(([px, py], i) => c[i] && ctx.fillText(c[i], x + s * px, y + s * py));
  ctx.restore();
}

export function calendarHeight(f, w) {
  if (!f.y) return 0;
  const first = new Date(f.y, f.mo - 1, 1).getDay(), days = new Date(f.y, f.mo, 0).getDate();
  return (w / 7) * (0.95 + Math.ceil((first + days) / 7) * 0.8);
}
/** 예식 달 달력. 예식일에 하트 */
export function calendar(ctx, cx, top, w, f, o = {}) {
  const { color = '#fff', accent = '#f29aa7', on = '#fff', sunday = '#f0a79b', family = F.eserif, weight = 500, a = 1, t = 0 } = o;
  if (!f.y || a <= 0) return;
  const cell = w / 7, rowH = cell * 0.8;
  const first = new Date(f.y, f.mo - 1, 1).getDay(), days = new Date(f.y, f.mo, 0).getDate();
  quiet(() => {
  ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d, i) => txt(ctx, d, cx - w / 2 + cell * (i + 0.5), top + cell * 0.4, { family, size: cell * 0.3, weight: 600, color: i === 0 ? sunday : color, alpha: a * 0.8 }));
  rect(ctx, cx - w / 2, top + cell * 0.62, w * a, Math.max(1, cell * 0.012), color, a * 0.5);
  for (let d = 1; d <= days; d++) {
    const idx = first + d - 1, col = idx % 7, row = Math.floor(idx / 7);
    const x = cx - w / 2 + cell * (col + 0.5), y = top + cell * 0.95 + rowH * (row + 0.62);
    const ra = clamp(a * 2 - row * 0.15);
    if (d === f.da) {
      const pulse = 1 + 0.07 * Math.sin(t * 3.2);
      strokeHeart(ctx, x, y - cell * 0.1, cell * 0.44 * pulse, accent, 0, ra, true);
      txt(ctx, String(d), x, y, { family, size: cell * 0.34, weight: 700, color: on, alpha: ra });
    } else txt(ctx, String(d), x, y, { family, size: cell * 0.34, weight, color: col === 0 ? sunday : color, alpha: ra * 0.92 });
  }
  });
}
