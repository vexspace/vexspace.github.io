// 시간 t 에 대해 결정적으로 그려지는 효과들 (스크럽해도 동일)
import { rnd, clamp } from './util.js';

export function vignette(ctx, W, H, s) {
  if (!s) return;
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.56);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${s})`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

const TILE = 192;
let tiles = null;
const patternCache = new WeakMap();
function grainTiles() {
  if (tiles) return tiles;
  tiles = Array.from({ length: 4 }, () => {
    const c = document.createElement('canvas');
    c.width = c.height = TILE;
    const x = c.getContext('2d');
    const id = x.createImageData(TILE, TILE);
    for (let i = 0; i < id.data.length; i += 4) {
      const v = Math.random() * 255;
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
      id.data[i + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    return c;
  });
  return tiles;
}

export function grain(ctx, W, H, t, amount) {
  if (!amount) return;
  let pats = patternCache.get(ctx);
  if (!pats) { pats = grainTiles().map((c) => ctx.createPattern(c, 'repeat')); patternCache.set(ctx, pats); }
  const f = Math.floor(t * 24);
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = amount;
  ctx.translate(-Math.floor(rnd(f, 1) * TILE), -Math.floor(rnd(f, 2) * TILE));
  ctx.fillStyle = pats[f % pats.length];
  ctx.fillRect(0, 0, W + TILE, H + TILE);
  ctx.restore();
}

/** 색감 보정: ctx.filter 대신 블렌드 모드로 (Safari 포함 동작). 현재 클립 영역 전체에 적용 */
export function grade(ctx, W, H, id) {
  if (!id || id === 'none') return;
  ctx.save();
  const base = ctx.globalAlpha;
  const fill = (op, c, a = 1) => { ctx.globalCompositeOperation = op; ctx.globalAlpha = base * a; ctx.fillStyle = c; ctx.fillRect(-W, -H, W * 3, H * 3); };
  switch (id) {
    case 'mono': fill('saturation', '#808080'); fill('soft-light', '#9a9a9a', 0.35); break;
    case 'noir': fill('saturation', '#808080'); fill('soft-light', '#000', 0.3); fill('soft-light', '#fff', 0.12); break;
    case 'warm': fill('soft-light', 'rgba(255,150,70,0.32)'); fill('screen', 'rgba(40,20,0,0.06)'); break;
    case 'soft': fill('screen', 'rgba(255,240,235,0.13)'); fill('soft-light', 'rgba(255,200,190,0.18)'); break;
    case 'dream': fill('screen', 'rgba(255,244,238,0.2)'); fill('soft-light', 'rgba(255,205,215,0.22)'); break;
    case 'fade': fill('saturation', '#808080', 0.22); fill('screen', 'rgba(58,52,48,0.3)'); fill('soft-light', 'rgba(235,220,200,0.16)'); break;
    case 'vintage': fill('saturation', '#808080', 0.45); fill('soft-light', 'rgba(210,150,80,0.4)'); fill('screen', 'rgba(60,35,15,0.22)'); break;
    case 'sepia': fill('saturation', '#808080', 0.85); fill('soft-light', 'rgba(190,140,80,0.55)'); fill('screen', 'rgba(50,30,10,0.16)'); break;
    case 'cool': fill('soft-light', 'rgba(90,140,220,0.3)'); fill('screen', 'rgba(10,20,40,0.08)'); break;
    case 'night': fill('multiply', 'rgba(70,90,160,0.6)'); fill('soft-light', 'rgba(40,70,170,0.45)'); break;
    case 'sunset': {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(255,150,60,0.6)'); g.addColorStop(0.55, 'rgba(225,70,120,0.5)'); g.addColorStop(1, 'rgba(70,40,140,0.6)');
      fill('soft-light', g); fill('screen', 'rgba(255,110,70,0.1)');
      break;
    }
  }
  ctx.restore();
}

export function lightLeak(ctx, W, H, t) {
  const M = Math.max(W, H);
  const blob = (x, y, r, c, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${c},${a})`);
    g.addColorStop(0.5, `rgba(${c},${a * 0.35})`);
    g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const k1 = 0.5 + 0.5 * Math.sin(t * 0.35);
  const k2 = 0.5 + 0.5 * Math.sin(t * 0.27 + 2.1);
  blob(W * (0.08 + 0.2 * Math.sin(t * 0.13)), H * (0.2 + 0.2 * Math.cos(t * 0.17)), M * 0.55, '255,140,60', 0.32 * k1);
  blob(W * (0.92 - 0.15 * Math.sin(t * 0.11)), H * (0.85 - 0.2 * Math.sin(t * 0.19)), M * 0.5, '255,90,110', 0.22 * k2);
  ctx.restore();
}

export function glow(ctx, W, H, t) {
  const M = Math.max(W, H);
  const a = 0.22 + 0.08 * Math.sin(t * 0.6);
  const x = W * 0.82, y = H * 0.08;
  const g = ctx.createRadialGradient(x, y, 0, x, y, M * 0.75);
  g.addColorStop(0, `rgba(255,248,240,${a})`);
  g.addColorStop(1, 'rgba(255,248,240,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

const PETAL_COLORS = [['#ffe3ea', '#f7b6c6'], ['#fff0f3', '#ffc9d6'], ['#fff8f2', '#f3d3cf']];
export function petals(ctx, W, H, t, u, count) {
  if (!count) return;
  const fade = clamp(t / 1.5);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const r = (k) => rnd(i, k);
    const s = u * (0.8 + r(3) * 1.4);
    const spanY = H + s * 8, spanX = W + s * 8;
    const sp = H * (0.045 + r(4) * 0.06);
    const y = ((r(1) * spanY + sp * t) % spanY) - s * 4;
    let x = r(2) * W + Math.sin(t * (0.5 + r(5) * 0.6) + r(6) * 6.28) * u * 5 + t * u * (r(7) * 2 - 0.6);
    x = (((x + s * 4) % spanX) + spanX) % spanX - s * 4;
    const rot = t * (0.3 + r(8) * 0.8) * (r(9) > 0.5 ? 1 : -1) + r(10) * 6.28;
    const flip = Math.cos(t * (0.8 + r(11)) + r(12) * 6.28);
    const [c0, c1] = PETAL_COLORS[Math.floor(r(14) * PETAL_COLORS.length)];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(0.3 + 0.7 * Math.abs(flip), 1);
    ctx.globalAlpha = fade * (0.55 + r(13) * 0.4);
    const g = ctx.createLinearGradient(0, -s, 0, s);
    g.addColorStop(0, c0);
    g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.78);
    ctx.quadraticCurveTo(s * 0.2, -s * 1.05, s * 0.42, -s * 0.9);
    ctx.bezierCurveTo(s * 0.95, -s * 0.5, s * 0.7, s * 0.6, 0, s);
    ctx.bezierCurveTo(-s * 0.7, s * 0.6, -s * 0.95, -s * 0.5, -s * 0.42, -s * 0.9);
    ctx.quadraticCurveTo(-s * 0.2, -s * 1.05, 0, -s * 0.78);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function sparkles(ctx, W, H, t, u, count) {
  if (!count) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const r = (k) => rnd(i + 500, k);
    const tw = Math.pow(Math.max(0, Math.sin(t * (1.0 + r(3) * 1.6) + r(4) * 6.28)), 4) * clamp(t - 0.5);
    if (tw < 0.02) continue;
    const x = r(1) * W, y = r(2) * H * 0.9, s = u * (0.25 + r(5) * 0.7);
    const g = ctx.createRadialGradient(x, y, 0, x, y, s * 3);
    g.addColorStop(0, `rgba(255,250,235,${0.85 * tw})`);
    g.addColorStop(1, 'rgba(255,250,235,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - s * 3, y - s * 3, s * 6, s * 6);
    ctx.globalAlpha = tw * 0.7;
    ctx.fillStyle = '#fffaf0';
    const l = s * 3.2, w = Math.max(0.6, s * 0.12);
    ctx.fillRect(x - l, y - w / 2, l * 2, w);
    ctx.fillRect(x - w / 2, y - l, w, l * 2);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
