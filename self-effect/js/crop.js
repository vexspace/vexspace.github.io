// 사진 맞추기 계산. 그리기(renderer.js)와 「사진 맞추기」 창(crop-dialog.js)이 같은 함수를 쓴다.
// 맞춘 값 { cx, cy, zoom }: 틀의 가운데가 사진의 어디인지(0~1)와 확대(1 = 자리를 가득 채우는 가장 작은 크기).
// 「틀」은 영상에서 가장 넓게 보이는 순간의 범위다. 움직임(확대·이동)은 틀 안에서만 일어나 틀 밖은 나오지 않는다.
// 다른 모듈을 불러오지 않는다(DOM 없이도 돌려 볼 수 있게).

export const DEFAULT_CROP = Object.freeze({ cx: 0.5, cy: 0.4, zoom: 1 });
export const MAX_ZOOM = 3;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, p) => a + (b - a) * p;
const EPS = 1e-9;

/** 맞춘 값을 찾는 키: 스타일 × 화면 비율 × 컷 */
export const cropKey = (styleId, ratio, slot) => `${styleId}|${ratio}|${slot}`;

/** 사진에 그 키로 맞춘 값이 있으면 그 값, 없으면 기본값 */
export const getCrop = (photo, key) => photo?.crops?.[key] || DEFAULT_CROP;

/** 사진(iw×ih)을 자리(rw×rh)에 확대 zoom으로 넣었을 때의 배율과, 틀이 보는 사진 범위(비율) */
function fit(iw, ih, rw, rh, zoom) {
  const s = Math.max(rw / iw, rh / ih) * zoom;
  return { s, vw: rw / (iw * s), vh: rh / (ih * s) };
}

/** 확대를 1~3으로, 가운데를 사진이 틀을 다 채우는 범위로 맞춘 새 값 */
export function clampCrop(crop, iw, ih, rw, rh) {
  const zoom = clamp(Number(crop.zoom) || 1, 1, MAX_ZOOM);
  const { vw, vh } = fit(iw, ih, rw, rh, zoom);
  const pin = (c, v) => (v < 1 - EPS ? clamp(Number.isFinite(c) ? c : 0.5, v / 2, 1 - v / 2) : 0.5);
  return { cx: pin(crop.cx, vw), cy: pin(crop.cy, vh), zoom };
}

/** 움직임의 확대 배율. 그 장면에서 가장 넓은 순간이 1이 되게 맞춘다(그 순간에 정확히 틀이 보인다) */
export function motionZ(m, p, k) {
  const raw = (v) => 1 + (v - 1) * k;
  return raw(lerp(m.z0, m.z1, p)) / raw(Math.min(m.z0, m.z1));
}

/** 틀 안에서의 이동(틀 크기 대비 비율). 확대로 생긴 여유 안에서만 움직인다 */
function pan(a, b, p, z, k) {
  return lerp(a, b, p) * (z - 1) * 0.5 * Math.min(1, k);
}

/** 진행도 p(0~1)에서 사진을 그릴 위치·크기. 자리의 왼쪽 위가 (0, 0) */
export function photoRect(iw, ih, rw, rh, crop, m, p, k) {
  const c = clampCrop(crop, iw, ih, rw, rh);
  const { s } = fit(iw, ih, rw, rh, c.zoom);
  const z = motionZ(m, p, k);
  const w = iw * s * z, h = ih * s * z;
  return {
    x: rw / 2 - c.cx * w + pan(m.px0, m.px1, p, z, k) * rw,
    y: rh / 2 - c.cy * h + pan(m.py0, m.py1, p, z, k) * rh,
    w, h,
  };
}

/** 영상 내내 보이는 범위(틀 대비 비율 0~1). 움직임이 클수록 작아진다 */
export function safeArea(m, k, steps = 24) {
  const a = { l: 0, t: 0, r: 1, b: 1 };
  for (let i = 0; i <= steps; i++) {
    const p = i / steps, z = motionZ(m, p, k);
    const dx = pan(m.px0, m.px1, p, z, k), dy = pan(m.py0, m.py1, p, z, k);
    a.l = Math.max(a.l, 0.5 + (-0.5 - dx) / z);
    a.r = Math.min(a.r, 0.5 + (0.5 - dx) / z);
    a.t = Math.max(a.t, 0.5 + (-0.5 - dy) / z);
    a.b = Math.min(a.b, 0.5 + (0.5 - dy) / z);
  }
  return a;
}
