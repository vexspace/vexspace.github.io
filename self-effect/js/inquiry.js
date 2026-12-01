// 문의하기 창: 피드백(문제 제보)·요청사항을 서버(POST api/inquiries)로 보낸다. 서버가 Notion에 쌓는다.
// 사진은 보내기 전에 긴 변 1600px JPEG로 줄인다(서버 상한: 장당 3MB, 5장).
import { api } from './config.js';
import { t, getLang } from './i18n.js';
import { track, trackError } from './track.js';

const $ = (s) => document.querySelector(s);
const MAX_SIDE = 1600;
const CONTACT_MAIL = 'vexspace.io@gmail.com';

let maxPhotos = 5;
let photos = []; // { blob, url }
let type = 'feedback';
let sending = false;
let deps = { getContext: () => '', toast: () => {} };

async function shrink(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; // 투명한 PNG가 검게 나오지 않게
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  img.close?.();
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/jpeg', 0.85));
}

function renderPhotos() {
  const box = $('#inq-photos');
  box.innerHTML = '';
  photos.forEach((p, i) => {
    const item = document.createElement('div');
    item.className = 'inq-photo';
    const img = document.createElement('img');
    img.src = p.url;
    img.alt = '';
    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = '×';
    del.setAttribute('aria-label', t('inq.photo.remove'));
    del.addEventListener('click', () => { URL.revokeObjectURL(p.url); photos.splice(i, 1); renderPhotos(); });
    item.append(img, del);
    box.appendChild(item);
  });
  if (photos.length < maxPhotos) {
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'inq-photo-add';
    add.textContent = '+';
    add.setAttribute('aria-label', t('inq.photo.add'));
    add.addEventListener('click', () => $('#inq-file').click());
    box.appendChild(add);
  }
  $('#inq-photo-count').textContent = `${photos.length}/${maxPhotos}`;
}

function syncType() {
  $('#inq-type').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === type)));
  $('#inq-screen-field').hidden = type !== 'feedback';
  $('#inq-content-label').textContent = t(`inq.content.${type}`);
  $('#inq-detail-label').textContent = t(`inq.detail.${type}`);
}

function syncSend() {
  $('#inq-send').disabled = sending || !$('#inq-content').value.trim();
}

function setNote(remaining) {
  const el = $('#inq-quota');
  el.hidden = remaining == null;
  if (remaining != null) el.textContent = t(remaining > 0 ? 'inq.quota' : 'inq.quota.out', { n: remaining });
}

function close() {
  $('#inquiry').hidden = true;
}

function reset() {
  photos.forEach((p) => URL.revokeObjectURL(p.url));
  photos = [];
  ['#inq-content', '#inq-detail', '#inq-email'].forEach((s) => { $(s).value = ''; });
  $('#inq-screen').value = '';
  $('#inq-ai').checked = false;
  renderPhotos();
  syncSend();
}

async function open(from) {
  track('inquiry_opened', { from });
  let q = null;
  try { q = await (await fetch(api('inquiries/quota'))).json(); } catch { /* 아래에서 메일로 넘긴다 */ }
  // 문의를 받지 않는 서버(내 컴퓨터에서 띄운 경우 등)면 메일로 넘긴다
  if (!q || !q.available) { location.href = `mailto:${CONTACT_MAIL}`; return; }
  maxPhotos = q.max_photos || maxPhotos;
  setNote(q.remaining);
  syncType();
  renderPhotos();
  syncSend();
  $('#inquiry').hidden = false;
  $('#inq-content').focus();
}

async function send() {
  if (sending) return;
  const email = $('#inq-email').value.trim();
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { deps.toast(t('inq.err.email')); $('#inq-email').focus(); return; }
  const payload = {
    type,
    screen: type === 'feedback' ? ($('#inq-screen').value || null) : null,
    content: $('#inq-content').value.trim(),
    detail: $('#inq-detail').value.trim() || null,
    email: email || null,
    context: deps.getContext().slice(0, 200),
    ai_consent: $('#inq-ai').checked,
  };
  const form = new FormData();
  form.append('payload', JSON.stringify(payload));
  photos.forEach((p, i) => form.append('photos', p.blob, `photo-${i + 1}.jpg`));
  sending = true;
  syncSend();
  $('#inq-send').textContent = t('inq.sending');
  try {
    const r = await fetch(api('inquiries'), { method: 'POST', body: form });
    if (!r.ok) {
      const detail = (await r.json().catch(() => ({}))).detail;
      const key = r.status === 429 ? 'inq.err.limit' : r.status === 503 ? 'inq.err.busy' : 'inq.err.send';
      // 서버 문구는 한국어뿐이라 영어 화면에서는 화면 쪽 문구를 쓴다
      throw Object.assign(new Error(getLang() === 'ko' && typeof detail === 'string' ? detail : t(key)), { status: r.status });
    }
    track('inquiry_sent', { type, screen: payload.screen || '', photos: photos.length, email: Boolean(email), ai: payload.ai_consent });
    reset();
    close();
    deps.toast(t('inq.sent'), 4000);
  } catch (e) {
    trackError('inquiry', e, { status: e.status || 0, photos: photos.length });
    deps.toast(e.status ? e.message : t('inq.err.send'), 5000);
  } finally {
    sending = false;
    $('#inq-send').textContent = t('inq.send');
    syncSend();
  }
}

export function initInquiry(options) {
  deps = { ...deps, ...options };
  document.querySelectorAll('[data-inquiry]').forEach((el) => el.addEventListener('click', (e) => {
    e.preventDefault();
    open(el.dataset.inquiry);
  }));
  $('#inq-type').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) { type = b.dataset.v; syncType(); }
  });
  $('#inq-content').addEventListener('input', syncSend);
  $('#inq-file').addEventListener('change', async (e) => {
    const files = [...e.target.files].filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    const room = maxPhotos - photos.length;
    if (files.length > room) deps.toast(t('inq.err.maxPhotos', { n: maxPhotos }));
    for (const f of files.slice(0, room)) {
      try {
        const blob = await shrink(f);
        photos.push({ blob, url: URL.createObjectURL(blob) });
      } catch (err) {
        trackError('inquiry_photo', err);
        deps.toast(t('inq.err.photo'));
      }
    }
    renderPhotos();
  });
  $('#inq-cancel').addEventListener('click', close);
  // 창 밖(어두운 배경)을 누르면 닫는다. 적던 내용은 지우지 않아서 다시 열면 그대로 있다.
  // 누르기 시작한 곳도 배경일 때만 닫는다 — 글자를 끌어 고르다가 창 밖에서 손을 떼는 경우에 닫히지 않게.
  const modal = $('#inquiry');
  let downOnBackdrop = false;
  modal.addEventListener('pointerdown', (e) => { downOnBackdrop = e.target === modal; });
  modal.addEventListener('click', (e) => { if (e.target === modal && downOnBackdrop && !sending) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden && !sending) close(); });
  $('#inq-send').addEventListener('click', send);
}

/** 언어를 바꾼 뒤 스크립트가 채운 글자를 다시 맞춘다 */
export function syncInquiryLang() {
  syncType();
  renderPhotos();
  if (!sending) $('#inq-send').textContent = t('inq.send');
}
