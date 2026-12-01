// 「사진 맞추기」 창: 사진 전체를 어둡게 깔고, 밝은 틀 안쪽이 영상에 나오는 부분이다.
// 틀은 가운데에 그대로 있고 사진을 끌어 옮기거나 확대한다. 「적용」을 눌러야 값이 돌아간다.
// 위치·크기 계산은 crop.js의 것을 그대로 쓴다(영상을 그리는 renderer.js와 같은 함수).
import { shapePath } from './kit.js';
import { DEFAULT_CROP, clampCrop, photoRect, safeArea } from './crop.js';

const $ = (s) => document.querySelector(s);
const STILL = { z0: 1, z1: 1, px0: 0, px1: 0, py0: 0, py1: 0 }; // 틀 = 움직임이 없을 때(가장 넓은 순간)의 범위
const FRAME_SHARE = 0.68; // 작업 영역에서 틀이 차지하는 최대 비율(나머지에 잘려 나가는 부분이 보인다)
const PHOTO_SHARE = 0.94; // 확대 100%일 때 사진 전체가 작업 영역의 이만큼 안에 들어오게 틀을 줄인다
const MIN_FRAME = 88; // 그래도 틀의 짧은 변은 이보다 작게 하지 않는다(아주 길쭉한 사진)

let S = null; // 창이 열려 있는 동안: { photo, region, motion, k, draft, reset, resolve, view, back }
let observer = null;
const pointers = new Map(); // 눌려 있는 손가락·마우스: id → { x, y }

const center = () => {
  let x = 0, y = 0;
  pointers.forEach((p) => { x += p.x; y += p.y; });
  return { x: x / pointers.size, y: y / pointers.size };
};
const spread = () => {
  if (pointers.size < 2) return 0;
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
};

function draw() {
  if (!S) return;
  const cv = $('#crop-canvas'), box = cv.parentElement;
  const W = box.clientWidth, H = box.clientHeight;
  if (!W || !H) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#171513';
  ctx.fillRect(0, 0, W, H);

  const { photo, region, motion, k, draft } = S;
  const aspect = region.w / region.h;
  let fw = Math.min(W * FRAME_SHARE, H * FRAME_SHARE * aspect), fh = fw / aspect;
  // 사진과 자리의 비율이 많이 다르면(16:9에 세로 사진) 사진이 작업 영역 밖으로 넘친다 → 사진 전체가 보이도록 틀을 줄인다
  const whole = photoRect(photo.img.width, photo.img.height, fw, fh, { cx: 0.5, cy: 0.5, zoom: 1 }, STILL, 0, k);
  const shrink = Math.min(1, (W * PHOTO_SHARE) / whole.w, (H * PHOTO_SHARE) / whole.h);
  const scale = Math.min(1, Math.max(shrink, MIN_FRAME / Math.min(fw, fh)));
  fw *= scale; fh *= scale;
  const fx = (W - fw) / 2, fy = (H - fh) / 2;
  const r = photoRect(photo.img.width, photo.img.height, fw, fh, draft, STILL, 0, k);
  S.view = { fw, fh, pw: r.w, ph: r.h };
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(photo.img, fx + r.x, fy + r.y, r.w, r.h);

  // 틀 밖을 어둡게 덮는다. 틀은 사진 자리와 같은 모양(기울기는 무시하고 똑바로 보여 준다)
  const frame = { x: fx, y: fy, w: fw, h: fh, shape: region.shape, r: ((region.r || 0) * fw) / region.w };
  shapePath(ctx, frame);
  ctx.rect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,.62)';
  ctx.fill('evenodd');
  shapePath(ctx, frame);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#fff';
  ctx.stroke();

  // 점선: 영상이 움직이는 동안에도 끝까지 보이는 부분
  const s = safeArea(motion, k);
  const sw = (s.r - s.l) * fw, sh = (s.b - s.t) * fh;
  shapePath(ctx, { ...frame, x: fx + s.l * fw, y: fy + s.t * fh, w: sw, h: sh, r: frame.r * (sw / fw) });
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.stroke();
  ctx.restore();
}

function set(next, reset = false) {
  const { photo, region } = S;
  S.draft = clampCrop(next, photo.img.width, photo.img.height, region.w, region.h);
  S.reset = reset;
  $('#crop-zoom').value = String(S.draft.zoom);
  $('#crop-zoom-out').textContent = `${Math.round(S.draft.zoom * 100)}%`;
  draw();
}

function close(result) {
  if (!S) return;
  const { resolve, back } = S;
  S = null;
  pointers.clear();
  observer?.disconnect();
  $('#crop').hidden = true;
  back?.focus?.();
  resolve(result);
}

/** 창이 열려 있으면 취소로 닫는다(영상 만들기를 시작할 때) */
export function closeCrop() { close(null); }

/** 창을 연다. 「적용」이면 { cx, cy, zoom, reset }, 취소(바깥 누르기·Escape 포함)면 null */
export function openCrop({ photo, title, region, motion, k, crop }) {
  if (S) close(null);
  return new Promise((resolve) => {
    S = { photo, region, motion, k, draft: crop, reset: false, resolve, view: null, back: document.activeElement };
    $('#crop-title').textContent = title;
    $('#crop').hidden = false;
    set(crop);
    observer.observe($('#crop-canvas').parentElement);
    $('#crop-canvas').focus();
  });
}

export function initCropDialog() {
  const modal = $('#crop'), cv = $('#crop-canvas');
  observer = new ResizeObserver(draw);

  // 끌기(한 손가락·마우스)와 두 손가락 확대. 눌린 점들의 가운데가 움직인 만큼 옮기고, 벌어진 비율만큼 확대한다.
  // 움직일 때마다 직전 값과 비교하므로, 손가락 수가 바뀌는 순간(둘 → 하나)에도 사진이 튀지 않는다.
  cv.addEventListener('pointerdown', (e) => {
    if (!S) return;
    cv.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  cv.addEventListener('pointermove', (e) => {
    if (!S || !pointers.has(e.pointerId)) return;
    const c0 = center(), d0 = spread();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const c1 = center(), d1 = spread();
    const { cx, cy, zoom } = S.draft;
    set({
      cx: cx - (c1.x - c0.x) / S.view.pw,
      cy: cy - (c1.y - c0.y) / S.view.ph,
      zoom: d0 > 0 && d1 > 0 ? zoom * (d1 / d0) : zoom,
    });
  });
  const lift = (e) => { pointers.delete(e.pointerId); };
  cv.addEventListener('pointerup', lift);
  cv.addEventListener('pointercancel', lift);

  cv.addEventListener('wheel', (e) => {
    if (!S) return;
    e.preventDefault();
    set({ ...S.draft, zoom: S.draft.zoom * Math.exp(-e.deltaY * 0.0015) });
  }, { passive: false });

  cv.addEventListener('keydown', (e) => {
    if (!S) return;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const { cx, cy, zoom } = S.draft;
    if (move) set({ cx: cx + (move[0] * 0.02 * S.view.fw) / S.view.pw, cy: cy + (move[1] * 0.02 * S.view.fh) / S.view.ph, zoom });
    else if (e.key === '+' || e.key === '=') set({ cx, cy, zoom: zoom * 1.1 });
    else if (e.key === '-') set({ cx, cy, zoom: zoom / 1.1 });
    else return;
    e.preventDefault();
  });

  $('#crop-zoom').addEventListener('input', (e) => { if (S) set({ ...S.draft, zoom: Number(e.target.value) }); });
  $('#crop-reset').addEventListener('click', () => { if (S) set(DEFAULT_CROP, true); });
  $('#crop-cancel').addEventListener('click', () => close(null));
  $('#crop-apply').addEventListener('click', () => { if (S) close({ ...S.draft, reset: S.reset }); });

  // 창 밖(어두운 배경)을 누르면 취소. 누르기 시작한 곳도 배경일 때만 — 사진을 끌다가 창 밖에서 손을 떼는 경우에 닫히지 않게.
  let downOnBackdrop = false;
  modal.addEventListener('pointerdown', (e) => { downOnBackdrop = e.target === modal; });
  modal.addEventListener('click', (e) => { if (e.target === modal && downOnBackdrop) close(null); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S) close(null); });
}
