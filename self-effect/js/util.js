import { getLang } from './i18n.js';
// 공용 유틸: 수학/이징, 텍스트 그리기, 날짜 포맷, 폰트 로딩
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, p) => a + (b - a) * p;
export const easeOut = (p) => 1 - Math.pow(1 - p, 3);
export const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
/** t초 시점에 delay 후 dur 동안 0→1 로 나타나는 값 */
export const appear = (t, delay, dur = 1.2) => easeOut(clamp((t - delay) / dur));
/** 결정적 의사난수 (프레임/스크럽과 무관하게 같은 결과) */
export function rnd(i, k = 0) {
  const x = Math.sin(i * 127.1 + k * 311.7 + 0.123) * 43758.5453;
  return x - Math.floor(x);
}

const KS = '"Gowun Batang", "Nanum Myeongjo", serif';
const KG = '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
export const FONTS = {
  kserif: KS, ksans: KG,
  nserif: `"Noto Serif KR", ${KS}`, myeongjo: `"Nanum Myeongjo", ${KS}`, song: `"Song Myung", ${KS}`,
  pen: `"Nanum Pen Script", ${KG}`, gaegu: `"Gaegu", ${KG}`, khead: `"Black Han Sans", ${KG}`,
  script: `"Great Vibes", ${KS}`, pinyon: `"Pinyon Script", ${KS}`, delafield: `"Mrs Saint Delafield", ${KS}`,
  eserif: `"Cormorant Garamond", ${KS}`, display: `"Playfair Display", ${KS}`, italiana: `"Italiana", ${KS}`,
  cinzel: `"Cinzel", ${KS}`, bodoni: `"Bodoni Moda", ${KS}`, fraunces: `"Fraunces", ${KS}`, tenor: `"Tenor Sans", ${KG}`,
  oldstd: `"Old Standard TT", ${KS}`, fraktur: `"UnifrakturCook", ${KS}`, limelight: `"Limelight", ${KS}`, poiret: `"Poiret One", ${KG}`,
  mont: `"Montserrat", ${KG}`, bebas: `"Bebas Neue", ${KG}`, oswald: `"Oswald", ${KG}`,
  elite: `"Special Elite", ${KS}`, vt: `"VT323", ${KG}`, caveat: `"Caveat", ${KG}`, mono: `"Space Mono", ${KG}`,
};

// 렌더링 중 실제로 쓰인 폰트/글자를 기록해 두었다가 필요한 것만 로드한다
const seenFonts = new Set();
const seenChars = new Set();
let loadedKey = '';
export function setFont(ctx, style, weight, size, family) {
  ctx.font = `${style || 'normal'} ${weight || 400} ${Math.max(1, size).toFixed(2)}px ${family}`;
  seenFonts.add(`${style || 'normal'} ${weight || 400} 40px ${family}`);
}
export function note(s) { for (const c of String(s)) seenChars.add(c); }

// ── 글자 바꿔 쓰기 ──
// 모든 글자는 tx()를 거쳐 그려진다. 그리는 동안 원래 글자를 기록(log)하고, 사용자가 고친 글자(map: 원래 글자 → 새 글자)로 바꿔 준다.
// 스타일 코드는 원래 글자만 알면 된다. 렌더러가 withTexts()로 감싸 한 번의 렌더 안에서만 적용한다.
let textMap = null, textLog = null, textQuiet = 0, textLook = null;
export function withTexts(map, log, fn, look) {
  const pm = textMap, pl = textLog, pk = textLook;
  textMap = map || null; textLog = log || null; textLook = look || null;
  try { return fn(); } finally { textMap = pm; textLog = pl; textLook = pk; }
}
// ── 글자별 크기·색 ──
// 사용자가 문구마다 고른 모양(look: 원래 글자 → { scale, color }). 글자를 그리는 공통 함수가 tx()로 바꾸기 전의 원래 글자로 찾아 쓴다.
const NO_LOOK = { k: 1, color: undefined };
export function lookOf(s) {
  const v = textLook && typeof s === 'string' && !textQuiet ? textLook[s] : null;
  if (!v) return NO_LOOK;
  return { k: Number(v.scale) > 0 ? Number(v.scale) : 1, color: v.color || undefined };
}
/** 달력 숫자처럼 편집 대상이 아닌 글자를 그릴 때 감싼다 */
export function quiet(fn) { textQuiet++; try { return fn(); } finally { textQuiet--; } }
export function tx(s) {
  if (!s || typeof s !== 'string' || textQuiet) return s;
  if (textLog) textLog.push(s);
  const v = textMap ? textMap[s] : undefined;
  return typeof v === 'string' ? v : s;
}
export const fontsDirty = () => `${seenFonts.size}/${seenChars.size}` !== loadedKey;
export async function loadSeenFonts() {
  if (!document.fonts) return;
  const key = `${seenFonts.size}/${seenChars.size}`;
  const sample = [...seenChars].join('') || 'A';
  await Promise.all([...seenFonts].map((f) => document.fonts.load(f, sample).catch(() => {})));
  loadedKey = key;
}

const HAS_SPACING = typeof document !== 'undefined' &&
  'letterSpacing' in document.createElement('canvas').getContext('2d');

export function setSpacing(ctx, px) { if (HAS_SPACING) ctx.letterSpacing = `${px || 0}px`; }

/**
 * 텍스트 1줄. 옵션: family,size,weight,style,color,align,spacing,alpha,shadow,maxW,baseline,reveal(0~1 타자효과)
 */
export function txt(ctx, s, x, y, o = {}) {
  const look = lookOf(s);
  s = tx(s);
  if (!s) return;
  const {
    family = FONTS.ksans, size = 16, weight = 400, style = 'normal',
    align = 'center', spacing = 0, alpha = 1, shadow = 0, shadowColor = 'rgba(0,0,0,0.35)',
    maxW, baseline = 'alphabetic', reveal,
  } = o;
  const color = look.color || o.color || '#fff';
  note(s);
  ctx.save();
  let sz = size, sp = spacing;
  setFont(ctx, style, weight, sz, family);
  if (alpha <= 0.002) { ctx.restore(); return; }
  setSpacing(ctx, sp);
  if (maxW) {
    const w = ctx.measureText(s).width;
    if (w > maxW) { const k = maxW / w; sz *= k; sp *= k; }
  }
  // 사용자가 고른 크기는 폭 맞춤(maxW) 뒤에 곱한다. 먼저 곱하면 폭 맞춤이 다시 줄여서 키워도 그대로인 것처럼 보인다
  sz *= look.k; sp *= look.k;
  setFont(ctx, style, weight, sz, family);
  setSpacing(ctx, sp);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.textBaseline = baseline;
  if (shadow) { ctx.shadowColor = shadowColor; ctx.shadowBlur = shadow; }
  const trail = HAS_SPACING ? sp : 0;
  if (reveal !== undefined) {
    const chars = [...s];
    const n = Math.floor(clamp(reveal) * chars.length + 1e-6);
    const full = ctx.measureText(s).width - trail;
    const start = align === 'center' ? x - full / 2 : align === 'right' ? x - full : x;
    ctx.textAlign = 'left';
    ctx.fillText(chars.slice(0, n).join(''), start, y);
  } else {
    ctx.textAlign = align;
    const dx = align === 'center' ? trail / 2 : align === 'right' ? trail : 0;
    ctx.fillText(s, x + dx, y);
  }
  ctx.restore();
}

export function heart(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.35);
  ctx.bezierCurveTo(cx - s * 0.95, cy - s * 0.25, cx - s * 0.45, cy - s * 0.98, cx, cy - s * 0.45);
  ctx.bezierCurveTo(cx + s * 0.45, cy - s * 0.98, cx + s * 0.95, cy - s * 0.25, cx, cy + s * 0.35);
  ctx.closePath();
  ctx.fill();
}

/** 여러 폰트가 섞인 한 줄. part: {text,family,size,weight,style,spacing,color} 또는 {heart,size,gap,color} */
export function rich(ctx, parts, x, y, o = {}) {
  const { align = 'center', color = '#fff', alpha = 1, shadow = 0, shadowColor = 'rgba(0,0,0,0.35)', maxW } = o;
  parts = parts.filter((p) => p.heart || p.text).map((p) => {
    if (!p.text) return p;
    const look = lookOf(p.text);
    return { ...p, text: tx(p.text), lk: look.k, color: look.color || p.color };
  }).filter((p) => p.heart || p.text);
  parts.forEach((p) => p.text && note(p.text));
  ctx.save();
  // 폭 맞춤(maxW)은 원래 크기로 계산하고, 사용자가 고른 크기(lk)는 그 뒤에 곱한다
  const measure = (k, useLook) => parts.map((p) => {
    if (p.heart) return (p.gap * 2 + p.heart) * k;
    const pk = k * (useLook ? p.lk : 1);
    setFont(ctx, p.style, p.weight, p.size * pk, p.family);
    setSpacing(ctx, (p.spacing || 0) * pk);
    return ctx.measureText(p.text).width;
  });
  let k = 1;
  const base = measure(1, false).reduce((a, b) => a + b, 0);
  if (maxW && base > maxW) k = maxW / base;
  const ws = measure(k, true);
  const total = ws.reduce((a, b) => a + b, 0);
  if (alpha <= 0.002) { ctx.restore(); return; }
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  ctx.globalAlpha *= alpha;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (shadow) { ctx.shadowColor = shadowColor; ctx.shadowBlur = shadow; }
  parts.forEach((p, i) => {
    ctx.fillStyle = p.color || color;
    if (p.heart) {
      heart(ctx, cx + ws[i] / 2, y - p.size * k * 0.36 + p.heart * k * 0.3, p.heart * k);
    } else {
      setFont(ctx, p.style, p.weight, p.size * k * p.lk, p.family);
      setSpacing(ctx, (p.spacing || 0) * k * p.lk);
      ctx.fillText(p.text, cx, y);
    }
    cx += ws[i];
  });
  ctx.restore();
}

export function fillGrad(ctx, W, H, y0, y1, c0, c1) {
  ctx.save();
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);
  ctx.fillStyle = g;
  ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
  ctx.restore();
}

const DOW_EN = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const DOW_KO = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
const MON_EN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
const p2 = (n) => String(n).padStart(2, '0');

// ── 한글 이름 → 영문 표기 (성씨는 관용 표기, 이름은 로마자 표기법) ──
const R_INI = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const R_MED = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const R_FIN = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
const SURNAMES = { 김: 'Kim', 이: 'Lee', 박: 'Park', 최: 'Choi', 정: 'Jung', 강: 'Kang', 조: 'Cho', 윤: 'Yoon', 장: 'Jang', 임: 'Lim', 한: 'Han', 오: 'Oh', 서: 'Seo', 신: 'Shin', 권: 'Kwon', 황: 'Hwang', 안: 'Ahn', 송: 'Song', 류: 'Ryu', 유: 'Yoo', 전: 'Jeon', 홍: 'Hong', 고: 'Ko', 문: 'Moon', 양: 'Yang', 손: 'Son', 배: 'Bae', 백: 'Baek', 허: 'Heo', 남: 'Nam', 심: 'Shim', 노: 'Noh', 하: 'Ha', 곽: 'Kwak', 성: 'Sung', 차: 'Cha', 주: 'Joo', 우: 'Woo', 구: 'Koo', 민: 'Min', 나: 'Na', 진: 'Jin', 지: 'Ji', 엄: 'Um', 채: 'Chae', 원: 'Won', 천: 'Chun', 방: 'Bang', 공: 'Kong', 현: 'Hyun', 함: 'Ham', 변: 'Byun', 염: 'Yeom', 여: 'Yeo', 추: 'Choo', 도: 'Do', 소: 'So', 석: 'Seok', 선: 'Sun', 설: 'Seol', 마: 'Ma', 길: 'Gil', 연: 'Yeon', 위: 'Wi', 표: 'Pyo', 명: 'Myung', 기: 'Ki', 반: 'Ban', 라: 'Ra', 왕: 'Wang', 금: 'Keum', 옥: 'Ok', 육: 'Yook', 인: 'In', 맹: 'Maeng', 제: 'Je', 모: 'Mo', 남궁: 'Namgoong', 황보: 'Hwangbo', 제갈: 'Jegal', 선우: 'Sunwoo', 독고: 'Dokgo', 사공: 'Sagong' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function romanSyl(str) {
  let out = '';
  for (const ch of str) {
    const c = ch.charCodeAt(0) - 0xac00;
    if (c < 0 || c > 11171) { out += ch; continue; }
    out += R_INI[Math.floor(c / 588)] + R_MED[Math.floor((c % 588) / 28)] + R_FIN[c % 28];
  }
  return out;
}
/** @returns {{given:string, full:string}} */
export function romanizeName(name) {
  const n = (name || '').trim();
  if (!/^[가-힣]{2,4}$/.test(n)) return { given: n, full: n };
  let sur = SURNAMES[n.slice(0, 2)] && n.length > 2 ? n.slice(0, 2) : n[0];
  if (!SURNAMES[sur]) return { given: cap(romanSyl(n)), full: cap(romanSyl(n)) };
  const given = cap(romanSyl(n.slice(sur.length)));
  return { given, full: `${SURNAMES[sur]} ${given}` };
}

/** 입력값 → 템플릿에서 쓰는 포맷 문자열 모음 */
/** 포스터 안에 그리는 기본 글자를 화면 언어에 맞춰 고른다 */
export const L = (ko, en) => (getLang() === 'en' ? en : ko);

const tc = (x) => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase();
export function formatData(d = {}) {
  const en_ = getLang() === 'en';
  const f = {
    groom: (d.groom || '').trim() || L('신랑', 'Groom'), bride: (d.bride || '').trim() || L('신부', 'Bride'),
    venue: (d.venue || '').trim(), message: (d.message || '').trim(),
    dateDot: '', dateShort: '', year: '', dowEn: '', dowShort: '', dowKo: '', korDate: '', compact: '',
    monthEn: '', dateEn: '', dateEnLong: '', y: 0, mo: 0, da: 0, timeKo: '', timeEn: '',
  };
  const en = (ko, custom) => {
    const c = (custom || '').trim();
    return c ? { given: c, full: c } : romanizeName(ko);
  };
  const g = en(f.groom, d.groomEn), b = en(f.bride, d.brideEn);
  Object.assign(f, { gEn: g.given, gFull: g.full, bEn: b.given, bFull: b.full, gI: (g.given[0] || 'G').toUpperCase(), bI: (b.given[0] || 'B').toUpperCase() });
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d.date || '');
  if (m) {
    const y = +m[1], mo = +m[2], da = +m[3];
    const w = new Date(y, mo - 1, da).getDay();
    Object.assign(f, {
      y, mo, da, year: String(y), dateDot: `${y}. ${p2(mo)}. ${p2(da)}`, dateShort: `${p2(mo)}.${p2(da)}`,
      dowEn: DOW_EN[w], dowShort: DOW_EN[w].slice(0, 3), dowKo: en_ ? tc(DOW_EN[w]) : DOW_KO[w],
      korDate: en_ ? `${tc(DOW_EN[w])}, ${tc(MON_EN[mo - 1])} ${da}, ${y}` : `${y}년 ${mo}월 ${da}일 ${DOW_KO[w]}`, compact: `${y}${p2(mo)}${p2(da)}`,
      monthEn: MON_EN[mo - 1], dateEn: `${MON_EN[mo - 1]} ${da}, ${y}`, dateEnLong: `${DOW_EN[w]}, ${MON_EN[mo - 1]} ${da}, ${y}`,
    });
  }
  const tm = /^(\d{1,2}):(\d{2})/.exec(d.time || '');
  if (tm) {
    const h = +tm[1], mi = +tm[2], h12 = h % 12 || 12;
    f.timeKo = `${h < 12 ? '오전' : '오후'} ${h12}시${mi ? ` ${mi}분` : ''}`;
    f.timeEn = `${h < 12 ? 'AM' : 'PM'} ${h12}:${p2(mi)}`;
    if (en_) f.timeKo = `${h12}:${p2(mi)} ${h < 12 ? 'AM' : 'PM'}`; // 영어 화면에서는 한글 시각 자리에 영어 표기
  }
  return f;
}
