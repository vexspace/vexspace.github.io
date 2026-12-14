import { Renderer, DEFAULT_SETTINGS, MOTIONS } from './renderer.js';
import { TEMPLATES, CATEGORIES } from './templates.js';
import { formatData, fontsDirty, loadSeenFonts } from './util.js';
import { AudioBus } from './audio.js';
import { canEncode, encodeMp4 } from './encoder.js';
import { api } from './config.js';
import { track, trackSettled, trackError, newId } from './track.js';
import { initAnalytics, bindAnalyticsBanner, bindRequiredConsent } from './analytics.js';
import { LANGS, t, getLang, setLang, detectLang, applyDom, tplName, tplDesc } from './i18n.js';
import { cropKey, getCrop } from './crop.js';
import { initCropDialog, openCrop, closeCrop } from './crop-dialog.js';

const $ = (s) => document.querySelector(s);
const RATIOS = { '16:9': [1920, 1080], '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080] };
const STORE_KEY = 'self-effect:v1';
const LOOK_COLORS = ['#ffffff', '#f8f1e4', '#ead6a6', '#ffd9e1', '#1f1c1a']; // 글자별 색 견본(전체 글자 색과 같은 목록)
const OLD_STORE_KEY = 'moving-poster:v2'; // 이름을 바꾸기 전의 키. 남아 있으면 한 번 옮겨 온 뒤 지운다.
// 영상 만들기 전 확인(만 14세 이상 + 이용약관 + 개인정보 처리방침 동의)의 버전. 약관이나 처리방침이 중요하게 바뀌면 올려서 다시 동의받는다.
const CONSENT_VERSION = '5';
// 모든 스타일의 기본 글자(언어별). 사용자는 스타일별 글자 칸에서 직접 고친다(정보 입력란 없음).
const DEFAULT_INFO = {
  ko: { groom: '김민준', bride: '이서연', groomEn: '', brideEn: '', date: '2027-05-22', time: '13:00', venue: '그랜드 웨딩홀 5층 루체홀', message: '저희 결혼합니다' },
  en: { groom: 'James', bride: 'Emily', groomEn: 'James', brideEn: 'Emily', date: '2027-05-22', time: '13:00', venue: 'Grand Hall, 5th Floor', message: "We're getting married" },
};

const saved = (() => {
  try {
    const old = localStorage.getItem(OLD_STORE_KEY);
    if (old !== null) {
      if (localStorage.getItem(STORE_KEY) === null) localStorage.setItem(STORE_KEY, old);
      localStorage.removeItem(OLD_STORE_KEY);
    }
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch { return {}; }
})();
setLang(LANGS.some((l) => l.id === saved.lang) ? saved.lang : detectLang());
const state = {
  photos: [],
  lang: getLang(),
  info: { ...DEFAULT_INFO[getLang()] },
  settings: { ...DEFAULT_SETTINGS, ...saved.settings },
  texts: saved.texts && typeof saved.texts === 'object' ? saved.texts : {}, // 고친 글자: { [효과 id]: { [원래 글자]: 새 글자 } }
  looks: saved.looks && typeof saved.looks === 'object' ? saved.looks : {}, // 글자별 크기·색: { [효과 id]: { [원래 글자]: { scale, color } } }
  ratio: RATIOS[saved.ratio] ? saved.ratio : '16:9',
  quality: saved.quality || '1080',
  consent: saved.consent || '',
  aiConsent: saved.aiConsent === true, // [선택] 문의 내용을 AI로 검토·답변 작성하는 데 동의(처리방침 제1·2·8·9조)
  playing: false,
  t: 0,
  apiUp: false, // 서버(하루 횟수·변환)에 연결되는지
  cat: 'all',
  exporting: false,
};
if (!TEMPLATES[state.settings.template]) state.settings.template = 'classic';

const canvas = $('#preview');
const renderer = new Renderer(canvas);
const audio = $('#audio');
const bus = new AudioBus(audio);
let musicUrl = null;
let musicName = '';

function persist() {
  localStorage.setItem(STORE_KEY, JSON.stringify({ settings: state.settings, texts: state.texts, looks: state.looks, ratio: state.ratio, quality: state.quality, consent: state.consent, aiConsent: state.aiConsent, lang: state.lang }));
}

function toast(msg, ms = 3200) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), ms);
}

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function exportDims() {
  const [w, h] = RATIOS[state.ratio];
  const k = state.quality === '720' ? 720 / 1080 : 1;
  const even = (n) => Math.round((n * k) / 2) * 2;
  return [even(w), even(h)];
}

// ── 미리보기 캔버스 크기 (표시 크기 × DPR, 최대 출력 해상도) ──
function sizePreview() {
  if (state.exporting) return;
  const wrap = $('#canvas-wrap');
  const [W, H] = RATIOS[state.ratio];
  // 좁은 화면(세로로 쌓는 배치)에서는 칸 높이가 정해져 있지 않으므로, 폭에 맞춘 뒤 칸 높이를 캔버스에 맞춘다.
  // 미리보기가 맨 위에 붙어 따라다니므로 높이는 화면의 36%까지만 쓴다
  // 전체 화면에서는 칸 높이가 정해져 있으므로 넓은 화면과 같은 방식으로 맞춘다
  const fs = document.body.classList.contains('fs');
  const narrow = !fs && window.matchMedia('(max-width: 900px)').matches;
  const pad = fs ? 0 : 32; // 전체 화면에서는 여백 없이 채운다
  const availW = wrap.clientWidth - pad;
  const availH = narrow ? Math.round(window.innerHeight * 0.36) - 32 : wrap.clientHeight - pad;
  const scale = Math.min(availW / W, availH / H);
  const cssW = Math.max(80, W * scale), cssH = Math.max(80, H * scale);
  wrap.style.height = narrow ? `${Math.round(cssH) + 32}px` : '';
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const k = Math.min(1, (cssW * dpr) / W);
  const pw = Math.round(W * k), ph = Math.round(H * k);
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
  renderer.ratio = state.ratio;
  draw();
}

function draw() { renderer.render(state.t); }

// 렌더링에 쓰인 폰트를 필요한 만큼만 불러오고, 도착하면 다시 그린다
let fontBusy = false;
const fontProbe = new Renderer(Object.assign(document.createElement('canvas'), { width: 320, height: 180 }));
function syncProbe() {
  const [W, H] = RATIOS[state.ratio];
  const k = 320 / Math.max(W, H);
  const pw = Math.round(W * k), ph = Math.round(H * k);
  if (fontProbe.canvas.width !== pw || fontProbe.canvas.height !== ph) { fontProbe.canvas.width = pw; fontProbe.canvas.height = ph; }
  Object.assign(fontProbe, { ratio: state.ratio, photos: state.photos, settings: { ...state.settings }, data: renderer.data, texts: state.texts, looks: state.looks });
}
async function syncFonts() {
  if (fontBusy) return;
  fontBusy = true;
  try {
    syncProbe();
    fontProbe.render(3, { still: true });
    for (let i = 0; i < 4 && fontsDirty(); i++) {
      await loadSeenFonts();
      if (!state.exporting) draw();
      renderThumbCanvases();
    }
  } finally { fontBusy = false; }
}

function applyAll() {
  renderer.photos = state.photos;
  renderer.ratio = state.ratio;
  renderer.settings = { ...state.settings };
  renderer.data = formatData(state.info);
  renderer.texts = state.texts;
  renderer.looks = state.looks;
  state.t = Math.min(state.t, renderer.duration);
  $('#export-btn').disabled = !hasPhoto();
  renderPhotoPanel();
  updateTimeUI();
  draw();
  scheduleThumbs();
  renderTexts();
  syncFonts();
}

// ── 재생 ──
let raf = 0, wall0 = 0, t0 = 0;
function syncAudio(t) {
  if (!audio.src) return;
  if (audio.duration) audio.currentTime = t % audio.duration;
}
async function play() {
  if (state.playing || state.exporting) return;
  if (state.t >= renderer.duration - 0.05) state.t = 0;
  state.playing = true;
  document.body.classList.add('playing');
  wall0 = performance.now();
  t0 = state.t;
  if (audio.src) {
    try { await bus.resume(); bus.resetGain(); audio.loop = true; syncAudio(t0); await audio.play(); } catch { /* ignore */ }
  }
  const loop = () => {
    raf = requestAnimationFrame(loop);
    let t = t0 + (performance.now() - wall0) / 1000;
    if (t >= renderer.duration) { t0 = 0; wall0 = performance.now(); t = 0; syncAudio(0); }
    state.t = t;
    draw();
    updateTimeUI();
    if (fontsDirty()) syncFonts();
  };
  loop();
}
// 처음(0초)으로 되감는다. 재생 중이면 재생 기준 시각과 음악도 함께 처음으로 돌린다
// (state.t만 0으로 바꾸면 재생 루프가 다음 프레임에 원래 위치로 덮어쓴다).
function restartFromStart() {
  state.t = 0;
  if (state.playing) { t0 = 0; wall0 = performance.now(); syncAudio(0); }
}
function pause() {
  state.playing = false;
  document.body.classList.remove('playing');
  cancelAnimationFrame(raf);
  audio.pause();
}
function updateTimeUI() {
  const D = renderer.duration;
  const scrub = $('#scrub');
  scrub.value = String(Math.round((state.t / D) * 1000));
  scrub.style.setProperty('--p', `${(state.t / D) * 100}%`);
  $('#timecode').textContent = `${fmtTime(state.t)} / ${fmtTime(D)}`;
}

$('#play').addEventListener('click', () => (state.playing ? pause() : play()));
$('#scrub').addEventListener('input', (e) => {
  state.t = (Number(e.target.value) / 1000) * renderer.duration;
  if (state.playing) { t0 = state.t; wall0 = performance.now(); syncAudio(state.t); }
  draw();
  updateTimeUI();
});
// ── 음량: 미리보기와 저장되는 영상에 똑같이 적용된다(AudioBus의 vol) ──
function syncVolumeUI() {
  const s = state.settings;
  const v = s.muted ? 0 : s.volume;
  bus.setVolume(v);
  const slider = $('#volume'), mute = $('#mute');
  slider.value = String(Math.round(v * 100));
  slider.style.setProperty('--p', `${v * 100}%`);
  mute.dataset.level = v === 0 ? 'off' : v < 0.5 ? 'low' : 'high';
  const label = t(v === 0 ? 'unmute' : 'mute');
  mute.title = label;
  mute.setAttribute('aria-label', label);
  // 음악이 없으면 조절해도 들리는 것이 없다 — 흐리게 보이고 이유를 알려 준다
  $('#vol').classList.toggle('no-music', !audio.src);
  slider.title = audio.src ? t('volume') : t('vol.noMusic');
}
function setVolume(patch) {
  Object.assign(state.settings, patch);
  persist();
  syncVolumeUI();
  trackSettled('set:volume', 'setting_changed', { key: 'volume', value: state.settings.muted ? 0 : state.settings.volume });
}
$('#volume').addEventListener('input', (e) => {
  const v = Number(e.target.value) / 100;
  setVolume(v > 0 ? { volume: v, muted: false } : { muted: true });
});
const toggleMute = () => setVolume(state.settings.muted || state.settings.volume === 0 ? { muted: false, volume: state.settings.volume || 1 } : { muted: true });
$('#mute').addEventListener('click', toggleMute);

// ── 전체 화면: 미리보기와 재생 줄만 화면을 채운다 ──
// 전체 화면 API가 없으면(아이폰 Safari) body.fs 스타일만으로 창을 가득 채운다.
const stageEl = $('.stage');
const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
function syncFullscreenUI() {
  const on = document.body.classList.contains('fs');
  const label = t(on ? 'fullscreen.exit' : 'fullscreen');
  $('#fullscreen').title = label;
  $('#fullscreen').setAttribute('aria-label', label);
}
function setFullscreen(on) {
  document.body.classList.toggle('fs', on);
  syncFullscreenUI();
  sizePreview();
}
async function toggleFullscreen() {
  if (state.exporting) return;
  if (document.body.classList.contains('fs')) {
    if (fsElement()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document).catch(() => {});
    setFullscreen(false);
    return;
  }
  setFullscreen(true);
  track('setting_changed', { key: 'fullscreen', value: true });
  const request = stageEl.requestFullscreen || stageEl.webkitRequestFullscreen;
  if (request) { try { await request.call(stageEl); } catch { /* 거절되면 body.fs 모습 그대로 쓴다 */ } }
}
$('#fullscreen').addEventListener('click', toggleFullscreen);
['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => {
  // Esc 등으로 브라우저가 전체 화면을 끝낸 경우
  if (!fsElement() && document.body.classList.contains('fs')) setFullscreen(false);
}));

document.addEventListener('keydown', (e) => {
  // 창(사진 맞추기 등)이 열려 있거나 글자를 입력하는 중에는 단축키를 쓰지 않는다
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.modal:not([hidden])')) return;
  const tag = document.activeElement.tagName;
  if (e.code === 'Space' && !['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(tag)) {
    e.preventDefault();
    state.playing ? pause() : play();
    return;
  }
  const typing = tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !['range', 'checkbox'].includes(document.activeElement.type));
  if (typing) return;
  if (e.code === 'KeyF') { e.preventDefault(); toggleFullscreen(); }
  else if (e.code === 'KeyM') { e.preventDefault(); toggleMute(); }
  else if (e.key === 'Escape' && document.body.classList.contains('fs') && !fsElement()) setFullscreen(false);
});

// ── 사진 ──
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));
async function loadPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const max = 2560;
    const sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * sc);
    c.height = Math.round(img.naturalHeight * sc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const ts = Math.min(1, 480 / Math.max(c.width, c.height));
    const th = document.createElement('canvas');
    th.width = Math.round(c.width * ts);
    th.height = Math.round(c.height * ts);
    th.getContext('2d').drawImage(c, 0, 0, th.width, th.height);
    return { id: uid(), name: file.name, img: c, thumb: th.toDataURL('image/jpeg', 0.82), crops: {}, ow: img.naturalWidth, oh: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// 사진은 컷(칸)마다 한 장. state.photos[i] 가 i번째 컷의 사진이다(없으면 null → 첫 번째 사진이 대신 들어간다).
// 컷이 하나인 스타일은 0번만 쓴다. 다른 스타일로 바꿔도 올려 둔 사진은 그대로 남는다.
const hasPhoto = () => state.photos.some(Boolean);
function slotCount() { syncProbe(); return fontProbe.slotCount(); }
let pendingSlot = null; // 파일 선택 창을 연 컷 번호(null이면 0번부터 채운다)

async function addFiles(files, slot = null) {
  const list = [...files].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
  if (!list.length) return toast(t('toast.notImage'));
  const slots = slotCount();
  // 컷을 지정했으면 그 컷에 한 장, 아니면 0번 컷부터 차례로 채운다
  const targets = slot !== null ? [slot] : Array.from({ length: Math.min(list.length, slots) }, (_, i) => i);
  const wasEmpty = !hasPhoto();
  let added = 0;
  for (const [n, index] of targets.entries()) {
    const file = list[n];
    try {
      const photo = await loadPhoto(file);
      while (state.photos.length <= index) state.photos.push(null);
      state.photos[index] = photo;
      added += 1;
      track('photo_added', { w: photo.ow, h: photo.oh, slot: index, slots });
    } catch (e) {
      const heic = /\.(heic|heif)$/i.test(file.name);
      trackError('photo_load', e, { reason: heic ? 'heic' : 'decode', type: file.type || 'unknown', slot: index });
      toast(t(heic ? 'toast.heic' : 'toast.loadFail', { name: file.name }));
    }
  }
  if (!added) return;
  if (list.length > targets.length) toast(t('toast.maxPhotos', { n: slot !== null ? 1 : slots }));
  state.t = 0;
  applyAll();
  if (wasEmpty) play(); else if (state.playing) { pause(); play(); }
}

function removePhoto(index) {
  state.photos[index] = null;
  while (state.photos.length && !state.photos[state.photos.length - 1]) state.photos.pop();
  track('photo_removed', { slot: index });
  applyAll();
}

// 「사진 맞추기」 창을 열어 i번째 컷의 사진에서 영상에 나올 부분(위치·확대)을 정한다.
// 맞춘 값은 그 사진의 crops에 스타일 × 화면 비율 × 컷마다 따로 둔다(사진과 함께 메모리에만 있다).
async function openCropFor(i) {
  const p = state.photos[i];
  if (!p || state.exporting) return;
  if (state.playing) pause();
  syncProbe();
  const style_id = state.settings.template, ratio = state.ratio;
  const key = cropKey(style_id, ratio, i);
  const before = getCrop(p, key);
  track('photo_crop_opened', { slot: i, style_id, ratio });
  const res = await openCrop({
    photo: p,
    title: slotCount() > 1 ? t('crop.title.slot', { n: i + 1 }) : t('crop.title'),
    region: fontProbe.photoRegion(i),
    motion: MOTIONS[i % MOTIONS.length],
    k: state.settings.motion,
    crop: before,
  });
  if (!res || state.photos[i] !== p || state.exporting) return;
  const { cx, cy, zoom, reset } = res;
  if (reset) delete p.crops[key]; else p.crops[key] = { cx, cy, zoom };
  const after = getCrop(p, key);
  const moved = Math.abs(after.cx - before.cx) > 0.001 || Math.abs(after.cy - before.cy) > 0.001;
  track('photo_cropped', { slot: i, style_id, ratio, zoom: Math.round(after.zoom * 100), moved, reset });
  applyAll();
}

// 왼쪽 사진 패널: 지금 스타일의 컷 수만큼 칸을 보여 준다. 칸의 사진을 누르면 「사진 맞추기」 창이 열린다.
let photoKey = '';
function renderPhotoPanel() {
  const any = hasPhoto();
  const slots = slotCount();
  // 여러 컷 스타일은 사진을 올리기 전에도 컷 수만큼 칸을 보여 준다. 컷이 하나면 큰 올리기 칸 하나.
  const showSlots = any || slots > 1;
  $('#dropzone').hidden = showSlots;
  $('#photo-slots').hidden = !showSlots;
  $('#photo-hint').hidden = !any;
  if (!showSlots) { photoKey = ''; return; }
  const key = `${getLang()}|${slots}|${Array.from({ length: slots }, (_, i) => state.photos[i]?.id || '-').join(',')}`;
  const box = $('#photo-slots');
  if (key !== photoKey) {
    photoKey = key;
    box.innerHTML = '';
    box.classList.toggle('multi', slots > 1);
    for (let i = 0; i < slots; i++) {
      const p = state.photos[i];
      const tile = document.createElement('div');
      tile.className = 'photo-slot';
      const pick = () => { pendingSlot = i; $('#file-input').click(); };
      if (slots > 1) {
        const label = document.createElement('span');
        label.className = 'slot-label';
        label.textContent = t('photo.slot', { n: i + 1 });
        tile.appendChild(label);
      }
      if (p) {
        const wrap = document.createElement('div');
        wrap.className = 'focus-img';
        const img = document.createElement('img');
        img.src = p.thumb;
        img.alt = t('photo.alt');
        wrap.append(img);
        wrap.addEventListener('click', () => openCropFor(i));
        tile.appendChild(wrap);
        if (slots === 1) {
          const name = document.createElement('b');
          name.textContent = p.name;
          tile.appendChild(name);
        }
        const actions = document.createElement('div');
        actions.className = 'slot-actions';
        const fit = document.createElement('button');
        fit.type = 'button';
        fit.className = 'btn ghost small crop';
        fit.textContent = t('photo.crop');
        fit.addEventListener('click', () => openCropFor(i));
        actions.appendChild(fit);
        const change = document.createElement('button');
        change.type = 'button';
        change.className = 'btn ghost small';
        change.textContent = t(slots > 1 ? 'photo.change.short' : 'photo.change');
        change.addEventListener('click', pick);
        actions.appendChild(change);
        if (i > 0) {
          const remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'btn ghost small';
          remove.textContent = t('photo.remove');
          remove.addEventListener('click', () => removePhoto(i));
          actions.appendChild(remove);
        }
        tile.appendChild(actions);
      } else {
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'slot-add';
        add.innerHTML = `<span>＋</span>${t('photo.add')}${i > 0 ? `<small>${t('photo.fallback')}</small>` : ''}`;
        add.addEventListener('click', pick);
        tile.appendChild(add);
      }
      box.appendChild(tile);
    }
  }
}

const dz = $('#dropzone');
$('#file-input').addEventListener('change', (e) => { const slot = pendingSlot; pendingSlot = null; addFiles(e.target.files, slot); e.target.value = ''; });
dz.addEventListener('click', () => { pendingSlot = null; });
['dragenter', 'dragover'].forEach((ev) => document.addEventListener(ev, (e) => {
  if (!e.dataTransfer?.types.includes('Files')) return;
  e.preventDefault();
  dz.classList.add('hover');
}));
['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, () => dz.classList.remove('hover')));
document.addEventListener('drop', (e) => {
  if (!e.dataTransfer?.files?.length) return;
  e.preventDefault();
  dz.classList.remove('hover');
  addFiles(e.dataTransfer.files);
});

// ── 스타일 ──
function bindSeg() {
  const sel = $('#ratio');
  const mark = () => { sel.value = state.ratio; };
  sel.addEventListener('change', () => {
    if (!RATIOS[sel.value]) return;
    state.ratio = sel.value;
    track('setting_changed', { key: 'ratio', value: state.ratio });
    persist();
    sizePreview();
    buildTemplateCards();
  });
  mark();
}

let thumbRenderers = {};
function buildTemplateCards() {
  const chips = $('#cats');
  chips.innerHTML = '';
  CATEGORIES.forEach((c) => {
    const b = document.createElement('button');
    const n = c.id === 'all' ? Object.keys(TEMPLATES).length : Object.values(TEMPLATES).filter((t) => t.cat === c.id).length;
    b.innerHTML = `${t(`cat.${c.id}`)} <small>${n}</small>`;
    b.setAttribute('aria-pressed', String(c.id === state.cat));
    b.addEventListener('click', () => { state.cat = c.id; buildTemplateCards(); });
    chips.appendChild(b);
  });
  const box = $('#templates');
  box.innerHTML = '';
  thumbRenderers = {};
  const [W, H] = RATIOS[state.ratio];
  const tw = Math.round((200 * W) / H); // 띠에서 카드 높이가 같도록 높이 200px 기준으로 그린다
  Object.values(TEMPLATES).filter((t) => state.cat === 'all' || t.cat === state.cat).forEach((tpl) => {
    const b = document.createElement('button');
    b.className = 'tpl';
    b.dataset.id = tpl.id;
    b.title = tplDesc(tpl);
    b.setAttribute('aria-pressed', String(tpl.id === state.settings.template));
    const c = document.createElement('canvas');
    c.width = tw;
    c.height = Math.round((tw * H) / W);
    b.appendChild(c);
    b.insertAdjacentHTML('beforeend', `<span class="tpl-name">${tplName(tpl)}</span><span class="tpl-desc">${tplDesc(tpl)}</span>`);
    b.addEventListener('click', () => {
      state.settings.template = tpl.id;
      textKey = '';
      box.querySelectorAll('.tpl').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.id === tpl.id)));
      persist();
      restartFromStart();
      track('style_selected', { style_id: tpl.id });
      applyAll();
      if (hasPhoto() && !state.playing) play();
    });
    box.appendChild(b);
    thumbRenderers[tpl.id] = new Renderer(c);
  });
  scheduleThumbs();
  // 고른 스타일이 띠 가운데쯤 보이게 맞춘다
  const cur = box.querySelector('.tpl[aria-pressed=true]');
  box.scrollLeft = cur ? Math.max(0, cur.offsetLeft - (box.clientWidth - cur.offsetWidth) / 2) : 0;
  syncSlideButtons();
}

// ── 스타일 띠(좌우 슬라이드) ──
function syncSlideButtons() {
  const box = $('#templates');
  $('#tpl-prev').disabled = box.scrollLeft <= 2;
  $('#tpl-next').disabled = box.scrollLeft + box.clientWidth >= box.scrollWidth - 2;
}
function bindSlider() {
  const box = $('#templates');
  const move = (dir) => box.scrollBy({ left: dir * box.clientWidth * 0.8, behavior: 'smooth' });
  $('#tpl-prev').addEventListener('click', () => move(-1));
  $('#tpl-next').addEventListener('click', () => move(1));
  box.addEventListener('scroll', syncSlideButtons, { passive: true });
  // 마우스 휠(세로)로도 좌우로 넘긴다
  box.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    box.scrollLeft += e.deltaY;
  }, { passive: false });
  new ResizeObserver(syncSlideButtons).observe(box);
}
function renderThumbCanvases() {
  Object.entries(thumbRenderers).forEach(([id, r]) => {
    r.photos = state.photos;
    r.ratio = state.ratio;
    r.settings = { ...state.settings, template: id };
    r.texts = state.texts;
    r.looks = state.looks;
    r.data = renderer.data;
    r.render(2.5, { still: true });
  });
}
let thumbTimer = 0;
function scheduleThumbs() {
  clearTimeout(thumbTimer);
  thumbTimer = setTimeout(() => { renderThumbCanvases(); if (fontsDirty()) syncFonts(); }, 120);
}

function bindSettings() {
  const s = state.settings;
  const set = (k, v) => { s[k] = v; persist(); applyAll(); trackSettled(`set:${k}`, 'setting_changed', { key: k, value: v }); };
  $('#filter').value = s.filter;
  $('#filter').addEventListener('change', (e) => set('filter', e.target.value));
  $('#motion').value = String(s.motion);
  $('#motion').addEventListener('change', (e) => set('motion', Number(e.target.value)));
  const scene = $('#scene');
  const outs = () => { $('#scene-out').textContent = t('sec', { n: s.sceneDuration }); };
  syncLangUI.outs = outs;
  scene.value = s.sceneDuration;
  scene.addEventListener('input', () => { set('sceneDuration', Number(scene.value)); outs(); });
  outs();
  const sw = $('#swatches');
  const markColor = () => sw.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === s.color)));
  sw.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { set('color', b.dataset.c); markColor(); } });
  if (s.color !== 'auto') $('#color-custom').value = s.color;
  $('#color-custom').addEventListener('input', (e) => { set('color', e.target.value); markColor(); });
  markColor();
  $('#fadeout').checked = s.fadeOut;
  $('#fadeout').addEventListener('change', (e) => set('fadeOut', e.target.checked));
  $('#quality').value = state.quality;
  $('#quality').addEventListener('change', (e) => { state.quality = e.target.value; persist(); });
}

// ── 글자: 지금 효과가 화면에 그리는 글자를 모아 칸으로 보여 주고, 고친 값은 효과별로 기억한다 ──
let textKey = '';
function renderTexts() {
  const id = state.settings.template;
  syncProbe();
  const list = fontProbe.collectTexts();
  const key = `${id}\n${list.join('\n')}`;
  const box = $('#texts');
  const map = () => state.texts[id] || {};
  const looks = () => state.looks[id] || {};
  const anyEdited = () => list.some((o) => o in map() || o in looks());
  if (key !== textKey) {
    textKey = key;
    box.innerHTML = '';
    list.forEach((orig) => {
      const item = document.createElement('div');
      item.className = 'text-item';
      const row = document.createElement('div');
      row.className = 'text-row';
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 600;
      input.placeholder = orig;
      input.setAttribute('aria-label', t('text.aria', { orig }));
      const undo = document.createElement('button');
      undo.type = 'button';
      undo.textContent = '↺';
      undo.title = t('text.undo');
      // 이 문구의 크기·색 (Aa 를 누르면 펼쳐진다)
      const lookBtn = document.createElement('button');
      lookBtn.type = 'button';
      lookBtn.className = 'look-btn';
      lookBtn.textContent = 'Aa';
      lookBtn.title = t('text.look');
      lookBtn.setAttribute('aria-label', t('text.look'));
      lookBtn.setAttribute('aria-expanded', 'false');
      const panel = document.createElement('div');
      panel.className = 'text-look';
      panel.hidden = true;
      const sizeLabel = document.createElement('label');
      sizeLabel.className = 'look-size';
      const sizeName = document.createElement('span');
      sizeName.textContent = t('text.size');
      const size = document.createElement('input');
      Object.assign(size, { type: 'range', min: 50, max: 200, step: 5 });
      const sizeOut = document.createElement('output');
      sizeLabel.append(sizeName, size, sizeOut);
      const colors = document.createElement('div');
      colors.className = 'swatches look-colors';
      colors.setAttribute('role', 'group');
      colors.setAttribute('aria-label', t('text.color'));
      const auto = document.createElement('button');
      auto.type = 'button'; auto.className = 'auto'; auto.dataset.c = ''; auto.textContent = t('color.auto');
      colors.append(auto, ...LOOK_COLORS.map((c) => {
        const b = document.createElement('button');
        b.type = 'button'; b.dataset.c = c; b.style.setProperty('--c', c); b.setAttribute('aria-label', c);
        return b;
      }));
      const custom = document.createElement('label');
      custom.className = 'custom';
      custom.title = t('color.custom');
      const pick = document.createElement('input');
      pick.type = 'color';
      pick.setAttribute('aria-label', t('color.custom'));
      custom.append(pick);
      colors.append(custom);
      panel.append(sizeLabel, colors);
      const syncLook = () => {
        const l = looks()[orig] || {};
        const pct = Math.round((l.scale || 1) * 100);
        size.value = pct;
        sizeOut.textContent = `${pct}%`;
        colors.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === (l.color || ''))));
        if (l.color) pick.value = l.color;
        lookBtn.classList.toggle('edited', orig in looks());
      };
      const setLook = (patch) => {
        const m = { ...looks() };
        const cur = { ...(m[orig] || {}), ...patch };
        if (!cur.scale || cur.scale === 1) delete cur.scale;
        if (!cur.color) delete cur.color;
        if (Object.keys(cur).length) m[orig] = cur; else delete m[orig];
        if (Object.keys(m).length) state.looks[id] = m; else delete state.looks[id];
        persist();
        syncLook();
        mark();
        applyAll();
        const [key, value] = 'scale' in patch ? ['text_size', cur.scale || 1] : ['text_color', cur.color || 'auto'];
        trackSettled(`look:${key}:${id}:${list.indexOf(orig)}`, 'setting_changed', { key, value, style_id: id, field: list.indexOf(orig) });
      };
      lookBtn.addEventListener('click', () => {
        panel.hidden = !panel.hidden;
        lookBtn.setAttribute('aria-expanded', String(!panel.hidden));
      });
      size.addEventListener('input', () => setLook({ scale: Number(size.value) / 100 }));
      colors.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setLook({ color: b.dataset.c }); });
      pick.addEventListener('input', () => setLook({ color: pick.value }));
      const mark = () => {
        const edited = orig in map();
        input.classList.toggle('edited', edited);
        undo.disabled = !edited && !(orig in looks());
        $('#texts-reset').disabled = !anyEdited();
      };
      const commit = (v) => {
        const m = { ...map() };
        if (v === orig) delete m[orig]; else m[orig] = v;
        if (Object.keys(m).length) state.texts[id] = m; else delete state.texts[id];
        persist();
        mark();
        applyAll();
      };
      input.value = orig in map() ? map()[orig] : orig;
      input.addEventListener('input', () => commit(input.value));
      // 칸을 떠날 때 한 번: 어느 칸을(기본 글자), 어떻게(지움/고침/되돌림, 글자 수) 바꿨는지 남긴다. 입력한 내용은 보내지 않는다.
      const report = (action) => track('text_edited', {
        style_id: id, field: list.indexOf(orig), orig: orig.slice(0, 40), action, len_from: orig.length, len_to: input.value.length,
      });
      input.addEventListener('change', () => report(input.value === orig ? 'restored' : input.value === '' ? 'cleared' : 'edited'));
      undo.addEventListener('click', () => {
        if (orig in looks()) { const m = { ...looks() }; delete m[orig]; if (Object.keys(m).length) state.looks[id] = m; else delete state.looks[id]; syncLook(); }
        input.value = orig; commit(orig); report('reset');
      });
      row.append(input, lookBtn, undo);
      item.append(row, panel);
      box.appendChild(item);
      syncLook();
      mark();
    });
    if (!list.length) box.innerHTML = `<p class="hint">${t('text.none')}</p>`;
  }
  $('#texts-reset').disabled = !anyEdited();
}
$('#texts-reset').addEventListener('click', () => {
  track('text_edited', { style_id: state.settings.template, action: 'reset_all' });
  delete state.texts[state.settings.template];
  delete state.looks[state.settings.template];
  persist();
  textKey = '';
  applyAll();
});

// ── 음악 ──
$('#music-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  if (musicUrl) URL.revokeObjectURL(musicUrl);
  musicUrl = URL.createObjectURL(file);
  audio.src = musicUrl;
  musicName = file.name;
  track('setting_changed', { key: 'music', value: true });
  $('#music-name').textContent = file.name;
  $('#music-clear').hidden = false;
  syncVolumeUI();
  if (state.playing) { pause(); play(); }
});
$('#music-clear').addEventListener('click', () => {
  track('setting_changed', { key: 'music', value: false });
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  if (musicUrl) URL.revokeObjectURL(musicUrl);
  musicUrl = null;
  $('#music-name').textContent = t('music.none');
  $('#music-clear').hidden = true;
  syncVolumeUI();
});

// ── 내보내기 ──
const safeName = () => 'selfeffect';
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return a.href;
}

let abortCtrl = null;
const modal = {
  open() {
    $('#modal').hidden = false;
    $('#modal-title').textContent = t('modal.making.title');
    $('#modal-desc').textContent = t('modal.encode.desc');
    $('#progress-bar').style.width = '0%';
    $('#progress-label').textContent = '0%';
    $('.progress').classList.remove('indeterminate');
    $('#result-video').hidden = true;
    $('#modal-download').hidden = true;
    $('#modal-close').hidden = true;
    $('#modal-cancel').hidden = false;
  },
  progress(p, label) {
    $('#progress-bar').style.width = `${Math.round(p * 100)}%`;
    $('#progress-label').textContent = label ?? `${Math.round(p * 100)}%`;
  },
  done(url, name, note) {
    $('#modal-title').textContent = t('modal.done.title');
    $('#modal-desc').textContent = note;
    $('.progress').classList.remove('indeterminate');
    $('#progress-label').textContent = '';
    const v = $('#result-video');
    v.src = url;
    v.hidden = false;
    const a = $('#modal-download');
    a.href = url;
    a.download = name;
    a.hidden = false;
    $('#modal-close').hidden = false;
    $('#modal-cancel').hidden = true;
  },
  close() {
    $('#modal').hidden = true;
    const v = $('#result-video');
    v.pause();
  },
};
$('#modal-cancel').addEventListener('click', () => abortCtrl?.abort());
$('#modal-close').addEventListener('click', () => modal.close());

// 하루 무료 횟수(서버가 IP로 센다). 서버에 연결되지 않거나 내 컴퓨터에서 띄운 경우 remaining은 null.
async function refreshQuota() {
  let q = { remaining: null };
  if (state.apiUp) { try { q = await (await fetch(api('quota'))).json(); } catch { /* 확인 실패 시 막지 않는다 */ } }
  const el = $('#quota');
  el.hidden = q.remaining == null;
  if (q.remaining != null) el.textContent = t('quota', { n: q.remaining, limit: q.limit });
  return q;
}

// ── 문의: 작은 창에서 [선택] AI 동의를 받은 뒤 메일 앱을 연다 ──
// 동의 여부는 메일 제목·본문에 표시한다 — 운영자는 표시가 있는 메일만 AI로 처리한다(처리방침).
// 받는 주소의 +selfeffect 와 제목의 [SelfEffect] 로 Gmail 필터가 라벨을 붙인다.
const CONTACT_ADDR = 'vexspace.io+selfeffect@gmail.com';
function contactHref(ai) {
  const subject = `[SelfEffect] ${t('contact.subject')}${ai ? ` (${t('contact.subject.ai')})` : ''}`;
  const body = `\n\n\n---\n${t(ai ? 'contact.body.ai' : 'contact.body.noai')}`;
  return `mailto:${CONTACT_ADDR}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
function syncContact() { $('#contact-mail').href = contactHref($('#contact-ai').checked); }
function openContact() {
  $('#contact-ai').checked = state.aiConsent;
  syncContact();
  $('#contact').hidden = false;
}
const closeContact = () => { $('#contact').hidden = true; };
document.querySelectorAll('[data-contact]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); openContact(); }));
$('#contact-ai').addEventListener('change', (e) => { state.aiConsent = e.target.checked; persist(); syncContact(); });
$('#contact-mail').addEventListener('click', () => { track('setting_changed', { key: 'contact_mail', value: state.aiConsent }); setTimeout(closeContact, 300); });
$('#contact-cancel').addEventListener('click', closeContact);
$('#contact').addEventListener('click', (e) => { if (e.target.id === 'contact') closeContact(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#contact').hidden) closeContact(); });

// 영상 만들기 전 확인. 동의한 버전을 브라우저에 기억해 두고, 같은 버전이면 다시 묻지 않는다.
function askConsent() {
  if (state.consent === CONSENT_VERSION) return Promise.resolve(true);
  const all = $('#consent-all'), items = [$('#consent-age'), $('#consent-terms'), $('#consent-privacy')], ok = $('#consent-ok');
  // [선택] AI 동의는 전체 동의로 함께 켜지지만 「동의하고 영상 만들기」를 켜는 데는 필요 없다
  const ai = $('#consent-ai');
  const sync = () => { all.checked = items.every((i) => i.checked) && ai.checked; ok.disabled = !items.every((i) => i.checked); };
  [all, ...items].forEach((i) => { i.checked = false; });
  ai.checked = state.aiConsent;
  sync();
  all.onchange = () => { [...items, ai].forEach((i) => { i.checked = all.checked; }); sync(); };
  [...items, ai].forEach((i) => { i.onchange = sync; });
  $('#consent').hidden = false;
  return new Promise((resolve) => {
    const close = (v) => { $('#consent').hidden = true; resolve(v); };
    ok.onclick = () => { state.consent = CONSENT_VERSION; state.aiConsent = ai.checked; persist(); close(true); };
    $('#consent-cancel').onclick = () => close(false);
  });
}

// 브라우저에서 만든 영상을 저장하기 전에 서버에서 한 번을 쓴다. 다 썼으면 저장하지 않는다.
// 서버에 닿지 않으면(서버 장애) 막지 않는다 — 서버가 멈춰도 영상은 만들 수 있게.
class QuotaOutError extends Error {}
async function claimExport() {
  let r;
  try { r = await fetch(api('exports'), { method: 'POST' }); } catch { return; }
  if (r.status === 429) {
    const j = await r.json().catch(() => ({}));
    throw new QuotaOutError(t('quota.out', { limit: j.limit ?? '' }));
  }
}

$('#export-btn').addEventListener('click', async () => {
  closeCrop(); // 맞추던 창이 열려 있으면 닫는다(만드는 중에 값이 바뀌지 않게)
  if (!hasPhoto()) return toast(t('toast.needPhoto'));
  const exportId = newId();
  const [w, h] = exportDims();
  const withAudio = Boolean(audio.src && musicUrl);
  track('export_clicked', { export_id: exportId, style_id: state.settings.template, ratio: state.ratio, sec: state.settings.sceneDuration, quality: state.quality, music: withAudio });
  // 영상은 브라우저에서만 만든다. 만들 수 없는 브라우저는 안내만 하고 횟수를 쓰지 않는다.
  if (!(await canEncode({ width: w, height: h, fps: 30, withAudio }))) {
    track('export_unsupported', { export_id: exportId, w, h, music: withAudio });
    return alert(t('err.unsupported'));
  }
  const q = await refreshQuota();
  if (q.remaining === 0) { track('quota_blocked', { export_id: exportId, limit: q.limit }); return toast(t('quota.out', { limit: q.limit }), 5000); }
  if (!(await askConsent())) { track('consent_canceled', { export_id: exportId }); return; }
  let stage = 'prepare'; // prepare → encode → claim → save
  const startedAt = performance.now();
  pause();
  state.exporting = true;
  document.body.classList.add('exporting');
  canvas.width = w;
  canvas.height = h;
  modal.open();
  abortCtrl = new AbortController();
  try {
    renderer.render(3, { still: true });
    while (fontsDirty()) await loadSeenFonts();
    const duration = renderer.duration;
    const s = state.settings;
    stage = 'encode';
    const { blob: out, ext: outExt } = await encodeMp4({
      canvas, duration, fps: 30, signal: abortCtrl.signal,
      render: (t) => { state.t = t; renderer.render(t); },
      onProgress: (p) => modal.progress(p, `${Math.round(p * 100)}%  ·  ${fmtTime(p * duration)} / ${fmtTime(duration)}`),
      musicUrl: withAudio ? musicUrl : null, volume: s.muted ? 0 : s.volume,
    });
    // 다 만든 뒤에만 횟수를 쓴다(만들다 실패하거나 취소하면 쓰지 않는다)
    stage = 'claim';
    await claimExport();
    stage = 'save';
    const name = `${safeName()}.${outExt}`;
    const url = download(out, name);
    modal.done(url, name, t('note.mp4'));
    track('export_done', { export_id: exportId, style_id: s.template, ext: outExt, mb: Math.round(out.size / 1048576), took: Math.round((performance.now() - startedAt) / 1000) });
  } catch (e) {
    modal.close();
    const took = Math.round((performance.now() - startedAt) / 1000);
    if (e.name === 'AbortError') track('export_canceled', { export_id: exportId, stage, took });
    else if (e instanceof QuotaOutError) track('quota_blocked', { export_id: exportId, stage });
    else {
      if (stage === 'encode') trackError('encode', e, { export_id: exportId });
      track('export_failed', { export_id: exportId, stage, kind: String(e.name || 'Error').slice(0, 40), msg: String(e.message || '').slice(0, 120), took });
    }
    const msg = e.name === 'AbortError' ? t('toast.canceled') : e instanceof QuotaOutError ? e.message : t('toast.exportErr');
    toast(msg, e instanceof QuotaOutError ? 5000 : undefined);
  } finally {
    state.exporting = false;
    document.body.classList.remove('exporting');
    state.t = 0;
    sizePreview();
    updateTimeUI();
    refreshQuota();
  }
});

// ── 언어 ──
// 화면 글자(data-i18n)와 스크립트가 만든 글자를 지금 언어로 다시 채운다
initCropDialog();
function syncLangUI() {
  applyDom();
  $('#lang-current').textContent = LANGS.find((l) => l.id === state.lang).label;
  if (audio.src) $('#music-name').textContent = musicName;
  syncLangUI.outs?.();
  syncVolumeUI();
  syncFullscreenUI();
  refreshQuota();
}
function changeLang(id) {
  if (id === state.lang || state.exporting) return;
  state.lang = setLang(id);
  track('lang_changed', { lang: state.lang });
  state.info = { ...DEFAULT_INFO[state.lang] }; // 포스터의 기본 글자도 언어를 따라간다(고친 글자는 원래 글자가 같을 때만 다시 적용됨)
  persist();
  textKey = '';
  syncLangUI();
  buildTemplateCards();
  applyAll();
}
function bindLang() {
  const btn = $('#lang-btn'), menu = $('#lang-menu');
  const open = (v) => { menu.hidden = !v; btn.setAttribute('aria-expanded', String(v)); };
  const paint = () => {
    menu.innerHTML = '';
    LANGS.forEach((l) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'menuitemradio');
      b.setAttribute('aria-checked', String(l.id === state.lang));
      b.lang = l.id;
      b.textContent = l.label;
      b.addEventListener('click', () => { open(false); changeLang(l.id); });
      menu.appendChild(b);
    });
  };
  btn.addEventListener('click', (e) => { e.stopPropagation(); paint(); open(menu.hidden); });
  document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) open(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
}

// ── 시작 ──
async function init() {
  bindLang();
  applyDom();
  $('#lang-current').textContent = LANGS.find((l) => l.id === state.lang).label;
  bindSeg();
  bindSlider();
  bindSettings();
  buildTemplateCards();
  new ResizeObserver(sizePreview).observe($('#canvas-wrap'));
  applyAll();
  sizePreview();
  try {
    const r = await fetch(api('health'));
    state.apiUp = r.ok;
  } catch { state.apiUp = false; }
  syncLangUI();
  track('visit', { lang: state.lang, w: window.innerWidth, h: window.innerHeight, is_mobile: window.innerWidth <= 900 });
}
init();
// Google Analytics(Firebase): release 는 동의한 경우에만, develop 은 열자마자 불러온다(env.js). 실패해도 화면에는 영향 없음 — analytics.js
bindAnalyticsBanner($('#ga-consent'), [$('#ga-settings')]);
bindRequiredConsent($('#ga-required')); // develop 만: 필수 동의 창
initAnalytics();

// 테스트/자동화용 훅
window.__poster = { state, renderer, addFiles, applyAll, bus };
