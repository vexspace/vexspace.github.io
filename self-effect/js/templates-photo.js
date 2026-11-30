// 사진을 화면 가득 쓰는 스타일들
import { txt, appear, clamp, easeOut, easeInOut, fillGrad, rnd, tx, FONTS as F } from './util.js';
import { up, dl, rect, line, strokeShape, stack, rule, wreath, star4, diamondRule, calendar, calendarHeight, TAU } from './kit.js';

const whiteline = {
  id: 'whiteline', cat: 'elegant', ink: '#ffffff', name: '화이트 라인', desc: '얇은 프레임 · 세리프 대문자',
  defaultFilter: 'fade', effects: { vignette: 0.35, grain: 0.04 },
  backdrop(ctx, { W, H }) {
    rect(ctx, 0, 0, W, H, 'rgba(0,0,0,0.14)');
    fillGrad(ctx, W, H, H * 0.38, H, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.6)');
  },
  overlay(ctx, e) {
    const { t, W, H, u, f, color } = e;
    const m = u * 4;
    strokeShape(ctx, { x: m, y: m, w: W - 2 * m, h: H - 2 * m }, u * 0.12, color, appear(t, 0.3, 1.8) * 0.9);
    txt(ctx, 'SAVE THE DATE', W / 2, m + u * 6, { family: F.tenor, size: u * 1.6, spacing: u * 1, color, alpha: appear(t, 0.7, 1.6) });
    stack(ctx, e, { x: m + u * 4, y: H * 0.42, w: W - 2 * m - u * 8, h: H * 0.58 - m - u * 4 }, [
      { t: f.gEn, up: 1, f: F.italiana, z: 8.5, sp: 0.9, sh: 1.5 },
      { t: '&', f: F.pinyon, z: 4.6, g: 0.5, h: 4 },
      { t: f.bEn, up: 1, f: F.italiana, z: 8.5, sp: 0.9, g: 0.9, sh: 1.5 },
      rule(9, 3.2),
      { t: dl(f), f: F.tenor, z: 1.8, sp: 0.4, g: 2.6 },
      { t: f.venue, f: F.kserif, z: 1.9, g: 1.3, a: 0.9 },
    ], { valign: 'bottom', t0: 1.1 });
  },
};

const signature = {
  id: 'signature', cat: 'elegant', ink: '#ffffff', name: '시그니처', desc: '손글씨 서명 · 화사한 톤',
  defaultFilter: 'dream', effects: { vignette: 0.25, grain: 0.03, glow: true },
  backdrop(ctx, { W, H }) {
    fillGrad(ctx, W, H, 0, H * 0.25, 'rgba(40,25,20,0.3)', 'rgba(40,25,20,0)');
    fillGrad(ctx, W, H, H * 0.42, H, 'rgba(40,25,20,0)', 'rgba(40,25,20,0.68)');
  },
  overlay(ctx, e) {
    const { t, W, H, u, f, color } = e;
    txt(ctx, 'The Wedding Day', W / 2, u * 9, { family: F.eserif, style: 'italic', size: u * 2.6, color, alpha: appear(t, 0.6, 1.6) * 0.95 });
    stack(ctx, e, { x: u * 6, y: H * 0.5, w: W - u * 12, h: H * 0.5 - u * 7 }, [
      {
        h: 12, d: 0,
        draw(c, x, y, U, a, box) {
          const p = easeInOut(clamp((t - 1.2) / 3));
          if (p <= 0) return;
          c.save(); c.beginPath(); c.rect(0, 0, box.x + box.w * p * 1.03, H); c.clip();
          txt(c, `${f.gEn} & ${f.bEn}`, x, y + U * 8.6, { family: F.delafield, size: U * 13, color, maxW: box.w, shadow: U * 1.6, shadowColor: 'rgba(40,20,10,0.45)' });
          c.restore();
        },
      },
      rule(8, 1.6),
      { t: 'ARE GETTING MARRIED', f: F.mont, w: 500, z: 1.35, sp: 0.9, g: 2.2, d: 3.4 },
      { t: [f.dateEnLong, f.timeEn].filter(Boolean).join('  ·  '), f: F.mont, w: 300, z: 1.5, sp: 0.3, g: 1.5, d: 3.7 },
      { t: f.venue, f: F.kserif, z: 1.9, g: 1.2, a: 0.9, d: 4.0 },
    ], { valign: 'bottom' });
  },
};

const BILLING = (f) => [
  `A WEDDING PRODUCTION     A FILM BY ${up(f.gFull)} & ${up(f.bFull)}`,
  `STARRING ${up(f.gFull)}   ${up(f.bFull)}   WITH FAMILY AND FRIENDS`,
  'MUSIC BY OUR HEARTS     DIRECTED BY LOVE     PRODUCED BY BOTH FAMILIES',
];
const movie = {
  id: 'movie', cat: 'film', ink: '#f6f0e4', name: '무비 포스터', desc: '영화 포스터 · 크레딧 · 수상 리스',
  defaultFilter: 'warm', effects: { vignette: 0.55, grain: 0.1 },
  backdrop(ctx, { W, H }) {
    fillGrad(ctx, W, H, 0, H * 0.32, 'rgba(0,0,0,0.6)', 'rgba(0,0,0,0)');
    fillGrad(ctx, W, H, H * 0.4, H * 0.95, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.92)');
    rect(ctx, 0, H * 0.95, W, H * 0.05, 'rgba(0,0,0,0.92)');
  },
  overlay(ctx, e) {
    const { t, W, H, u, f, color } = e;
    const gold = '#e3c58a';
    [['OFFICIAL', 'SELECTION', -1], ['BEST', 'COUPLE', 0], ['A TRUE', 'LOVE STORY', 1]].forEach(([l1, l2, k], i) => {
      const a = appear(t, 0.5 + i * 0.2, 1.4), cx = W / 2 + k * u * 15, cy = u * 9.5;
      wreath(ctx, cx, cy, u * 4.6, u * 4.6, { color, n: 9, size: u * 1.5, p: a, gap: 0.5, start: 0.25, alpha: 0.9 });
      txt(ctx, l1, cx, cy - u * 0.5, { family: F.oswald, size: u * 1.05, weight: 400, spacing: u * 0.12, color, alpha: a });
      txt(ctx, l2, cx, cy + u * 1.0, { family: F.oswald, size: u * 1.05, weight: 400, spacing: u * 0.12, color, alpha: a });
      txt(ctx, f.year, cx, cy + u * 2.7, { family: F.oswald, size: u * 0.9, weight: 300, color, alpha: a * 0.8 });
    });
    const bill = BILLING(f);
    stack(ctx, e, { x: u * 7, y: H * 0.5, w: W - u * 14, h: H * 0.5 - u * 4.5 }, [
      { t: f.message ? `“ ${f.message} ”` : '', f: F.kserif, z: 2.3, sp: 0.3, a: 0.92 },
      { t: `${f.gEn}  &  ${f.bEn}`, up: 1, f: F.bebas, z: 12, sp: 0.5, g: 1.4, h: 10.4, sh: 2 },
      ...bill.map((b, i) => ({ t: b, f: F.oswald, w: 300, z: 1.45, sp: 0.16, g: i ? 0.7 : 2.2, a: 0.82 })),
      { t: dl(f, '     '), f: F.bebas, z: 3.3, sp: 0.5, g: 2.6, c: gold },
      { t: f.venue, f: F.ksans, w: 400, z: 1.6, sp: 0.2, g: 1.1, a: 0.85 },
    ], { valign: 'bottom', t0: 1.0, dt: 0.3 });
  },
};

const vhs = {
  id: 'vhs', cat: 'film', ink: '#ffffff', name: '캠코더', desc: 'REC · 타임코드 · 날짜 스탬프',
  defaultFilter: 'vintage', effects: { vignette: 0.4, grain: 0.12 },
  backdrop(ctx, { W, H, ft, u }) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    const st = Math.max(3, Math.round(u * 0.45));
    for (let y = 0; y < H; y += st) ctx.fillRect(0, y, W, st * 0.45);
    const by = ((ft * 0.13) % 1.2) * H - H * 0.1;
    const g = ctx.createLinearGradient(0, by, 0, by + H * 0.07);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, by, W, H * 0.07);
    ctx.restore();
    fillGrad(ctx, W, H, H * 0.6, H, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.5)');
  },
  overlay(ctx, e) {
    const { t, ft, W, H, u, f, color } = e;
    const m = u * 5, a = appear(t, 0.3, 0.6), sh = { shadow: u * 0.6, shadowColor: 'rgba(0,0,0,0.6)' };
    // 뷰파인더 모서리
    ctx.save();
    ctx.globalAlpha = a * 0.9; ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5, u * 0.22);
    const c = u * 5;
    [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(([x, y, sx, sy]) => {
      ctx.beginPath(); ctx.moveTo(x + sx * c, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * c); ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(W / 2 - u * 1.4, H / 2); ctx.lineTo(W / 2 + u * 1.4, H / 2); ctx.moveTo(W / 2, H / 2 - u * 1.4); ctx.lineTo(W / 2, H / 2 + u * 1.4);
    ctx.globalAlpha = a * 0.5; ctx.stroke();
    ctx.restore();
    // REC
    const blink = Math.sin(ft * 4) > -0.2 ? 1 : 0.15;
    ctx.save(); ctx.globalAlpha = a * blink; ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(m + u * 3.2, m + u * 3.9, u * 0.95, 0, TAU); ctx.fill(); ctx.restore();
    txt(ctx, 'REC', m + u * 5, m + u * 5, { family: F.vt, size: u * 3.8, color, align: 'left', alpha: a, ...sh });
    const fr = Math.floor(ft * 30), p2 = (n) => String(n).padStart(2, '0');
    txt(ctx, `00:${p2(Math.floor(ft / 60))}:${p2(Math.floor(ft) % 60)}:${p2(fr % 30)}`, W / 2, m + u * 5, { family: F.vt, size: u * 3.4, color, alpha: a, ...sh });
    // 배터리
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(1.5, u * 0.2);
    const bx = W - m - u * 8.5, by = m + u * 2.6;
    ctx.strokeRect(bx, by, u * 5.4, u * 2.6); ctx.fillRect(bx + u * 5.4, by + u * 0.8, u * 0.5, u * 1);
    for (let i = 0; i < 3; i++) ctx.fillRect(bx + u * 0.45 + i * u * 1.6, by + u * 0.45, u * 1.25, u * 1.7);
    ctx.restore();
    txt(ctx, 'SP', bx - u * 1.5, m + u * 5, { family: F.vt, size: u * 3.2, color, align: 'right', alpha: a, ...sh });
    // 좌하단: 이름
    let b = appear(t, 1.0, 0.8);
    txt(ctx, '▶ PLAY', m + u * 3, H - m - u * 13.5, { family: F.vt, size: u * 3, color, align: 'left', alpha: b * 0.9, ...sh });
    txt(ctx, `${up(f.gEn)} ♥ ${up(f.bEn)}`, m + u * 3, H - m - u * 8.2, { family: F.vt, size: u * 5.4, color, align: 'left', alpha: b, maxW: W * 0.55, ...sh });
    txt(ctx, [f.message, f.venue].filter(Boolean).join('  ·  '), m + u * 3, H - m - u * 4, { family: F.ksans, weight: 500, size: u * 1.9, color, align: 'left', alpha: appear(t, 1.5, 0.8) * 0.95, maxW: W * 0.6, ...sh });
    // 우하단: 날짜 스탬프
    b = appear(t, 1.3, 0.8);
    const amber = '#ffb23e', glow = { shadow: u * 1.2, shadowColor: 'rgba(255,150,30,0.7)' };
    txt(ctx, f.timeEn, W - m - u * 3, H - m - u * 8.6, { family: F.vt, size: u * 4.2, color: amber, align: 'right', alpha: b, ...glow });
    txt(ctx, f.monthEn ? `${f.monthEn.slice(0, 3)}. ${f.da} ${f.y}` : '', W - m - u * 3, H - m - u * 4, { family: F.vt, size: u * 5, color: amber, align: 'right', alpha: b, ...glow });
  },
};

const editorial = {
  id: 'editorial', cat: 'modern', ink: '#ffffff', name: '에디토리얼', desc: '패션 화보 · 이탤릭 세리프 · 3단 정보',
  defaultFilter: 'fade', effects: { vignette: 0.3, grain: 0.05 },
  backdrop(ctx, { W, H }) {
    rect(ctx, 0, 0, W, H, 'rgba(0,0,0,0.1)');
    fillGrad(ctx, W, H, 0, H * 0.2, 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0)');
    fillGrad(ctx, W, H, H * 0.4, H, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.75)');
  },
  overlay(ctx, e) {
    const { t, W, H, u, s, f, color, L } = e;
    const pad = u * 5.5;
    let a = appear(t, 0.5, 1.4);
    const top = { family: F.mont, size: u * 1.25, weight: 600, spacing: u * 0.5, color, alpha: a };
    txt(ctx, `N° ${f.compact ? f.compact.slice(4) : '01'}`, pad, pad + u * 1.5, { ...top, align: 'left' });
    txt(ctx, 'THE WEDDING ISSUE', W - pad, pad + u * 1.5, { ...top, align: 'right' });
    rect(ctx, pad, pad + u * 3, (W - pad * 2) * a, Math.max(1, u * 0.1), color, 0.6 * a);

    const colY = H - pad - s * 6.5;
    const big = Math.min(L ? u * 17 : u * 19, (colY - H * 0.3) * 0.5);
    const base = colY - s * 4.5;
    a = appear(t, 1.0, 1.8);
    txt(ctx, 'the', pad + big * 0.05, base - big * 0.82 + (1 - a) * u * 2, { family: F.bodoni, style: 'italic', size: big * 0.36, color, align: 'left', alpha: a });
    const p = easeOut(clamp((t - 1.2) / 1.6));
    ctx.save(); ctx.beginPath(); ctx.rect(0, base - big * 0.9, W, big * 1.16); ctx.clip();
    txt(ctx, 'Wedding', pad - big * 0.03, base + (1 - p) * big, { family: F.bodoni, style: 'italic', weight: 500, size: big, color, align: 'left', maxW: W - pad * 2 });
    ctx.restore();
    a = appear(t, 2.2, 1.4);
    rect(ctx, pad, colY - s * 1.8, (W - pad * 2) * a, Math.max(1, u * 0.1), color, 0.6 * a);
    const cols = [['WHO', `${f.groom} & ${f.bride}`], ['WHEN', [f.dateDot, f.dowShort, f.timeEn].filter(Boolean).join(' ')], ['WHERE', f.venue]];
    const cw = (W - pad * 2) / 3;
    cols.forEach(([k, v], i) => {
      const ca = appear(t, 2.4 + i * 0.25, 1.4), x = pad + cw * i;
      txt(ctx, k, x, colY + s * 0.6, { family: F.mont, size: s * 1.15, weight: 700, spacing: s * 0.5, color, align: 'left', alpha: ca * 0.75 });
      txt(ctx, v, x, colY + s * 4.2, { family: /[가-힣]/.test(v) ? F.kserif : F.eserif, size: s * 2.2, weight: 600, color, align: 'left', alpha: ca, maxW: cw - s * 2 });
    });
    txt(ctx, f.message, W - pad, base - big * 0.82, { family: F.kserif, size: u * 1.9, spacing: u * 0.3, color, align: 'right', alpha: appear(t, 2.0, 1.4) * 0.9, maxW: W * 0.4 });
  },
};

const marquee = {
  id: 'marquee', cat: 'modern', ink: '#f4f0e6', name: '마키', desc: '흐르는 띠 자막 · 볼드 타이포',
  defaultFilter: 'none', effects: { vignette: 0.3, grain: 0.05 },
  backdrop(ctx, { W, H }) { fillGrad(ctx, W, H, H * 0.35, H, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.78)'); },
  band(ctx, e, y, h, dir, a) {
    const { W, u, f, ft, color } = e;
    rect(ctx, 0, y, W, h, color, a);
    const seg = `SAVE THE DATE  ✦  ${f.dateDot || 'OUR WEDDING DAY'}  ✦  ${up(f.gEn)} & ${up(f.bEn)}  ✦  `;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, y, W, h); ctx.clip();
    const o = { family: F.bebas, size: h * 0.62, spacing: h * 0.08, color: '#141210', align: 'left', baseline: 'middle', alpha: a };
    txt(ctx, seg, -9999, y, { ...o, alpha: 0.003 });
    ctx.font = `normal 400 ${(h * 0.62).toFixed(2)}px ${F.bebas}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${h * 0.08}px`;
    const sw = Math.max(10, ctx.measureText(tx(seg)).width); // 고친 글자의 폭으로 반복 간격을 잡는다
    let x = -(((ft * u * 6) % sw) + sw) % sw;
    if (dir < 0) x = -sw - x;
    for (; x < W; x += sw) txt(ctx, seg, x, y + h * 0.54, o);
    ctx.restore();
  },
  overlay(ctx, e) {
    const { t, W, H, u, f, color } = e;
    const bh = u * 4.6;
    const a = appear(t, 0.4, 1.0);
    this.band(ctx, e, 0, bh, 1, a);
    this.band(ctx, e, H - bh, bh, -1, a);
    stack(ctx, e, { x: u * 5, y: H * 0.42, w: W - u * 10, h: H * 0.58 - bh - u * 3.5 }, [
      { t: f.message || 'WE ARE GETTING MARRIED', f: F.ksans, w: 500, z: 1.8, sp: 0.5, a: 0.92 },
      { t: f.gEn, up: 1, f: F.bebas, z: 15, h: 12, g: 1.6, sh: 2 },
      { t: `& ${up(f.bEn)}`, f: F.bebas, z: 15, h: 12, g: 0.3, sh: 2 },
      { t: [dl(f, '  /  '), f.venue].filter(Boolean).join('  /  '), f: F.ksans, w: 400, z: 1.7, sp: 0.15, g: 2.2, a: 0.9 },
    ], { align: 'left', valign: 'bottom', t0: 0.9, dt: 0.22 });
  },
};

const sunset = {
  id: 'sunset', cat: 'modern', ink: '#fff6ea', name: '선셋', desc: '노을빛 그라데이션 · 감성 세리프',
  defaultFilter: 'sunset', effects: { vignette: 0.35, grain: 0.07, leak: true },
  backdrop(ctx, { W, H }) {
    fillGrad(ctx, W, H, 0, H * 0.3, 'rgba(60,20,60,0.4)', 'rgba(60,20,60,0)');
    fillGrad(ctx, W, H, H * 0.4, H, 'rgba(50,15,60,0)', 'rgba(40,12,55,0.78)');
  },
  overlay(ctx, e) {
    const { t, W, H, u, f, color } = e;
    const a = appear(t, 0.5, 1.6), ty = u * 8;
    const o = { family: F.mont, size: u * 1.5, weight: 500, spacing: u * 0.8, color, alpha: a };
    txt(ctx, up(f.gEn), W / 2 - u * 6, ty, { ...o, align: 'right' });
    txt(ctx, up(f.bEn), W / 2 + u * 6, ty, { ...o, align: 'left' });
    rect(ctx, W / 2 - u * 4 * a, ty - u * 0.55, u * 8 * a, Math.max(1, u * 0.1), color, a * 0.8);
    stack(ctx, e, { x: u * 6, y: H * 0.45, w: W - u * 12, h: H * 0.55 - u * 7 }, [
      { t: 'THE BEGINNING OF', f: F.mont, w: 500, z: 1.4, sp: 1 },
      { t: 'forever', f: F.fraunces, st: 'italic', w: 300, z: 16, h: 15, g: 0, sh: 2.5, shc: 'rgba(60,10,50,0.45)' },
      { t: `${f.groom}  ·  ${f.bride}`, f: F.ksans, w: 300, z: 2.6, sp: 0.8, g: 2.6 },
      rule(7, 2),
      { t: dl(f), f: F.mont, w: 400, z: 1.6, sp: 0.4, g: 2 },
      { t: f.venue, f: F.ksans, w: 300, z: 1.7, g: 1.1, a: 0.9 },
    ], { valign: 'bottom', t0: 1.0 });
  },
};

const nightsky = {
  id: 'nightsky', cat: 'elegant', ink: '#f1deb0', name: '밤하늘', desc: '별빛 · 초승달 · 골드 타이포',
  defaultFilter: 'night', effects: { vignette: 0.5, grain: 0.05, sparkles: 70 },
  backdrop(ctx, { W, H }) {
    fillGrad(ctx, W, H, 0, H * 0.45, 'rgba(8,14,40,0.75)', 'rgba(8,14,40,0)');
    fillGrad(ctx, W, H, H * 0.45, H, 'rgba(8,12,34,0)', 'rgba(6,9,28,0.88)');
  },
  overlay(ctx, e) {
    const { t, ft, W, H, u, f, color } = e;
    // 별똥별
    const cyc = (ft % 5.5) / 1.1;
    if (cyc < 1) {
      const k = Math.floor(ft / 5.5), x0 = W * (0.25 + rnd(k, 1) * 0.6), y0 = H * (0.05 + rnd(k, 2) * 0.2);
      const x = x0 - cyc * u * 40, y = y0 + cyc * u * 20, g = ctx.createLinearGradient(x, y, x + u * 14, y - u * 7);
      g.addColorStop(0, `rgba(255,250,230,${Math.sin(cyc * Math.PI)})`); g.addColorStop(1, 'rgba(255,250,230,0)');
      ctx.save(); ctx.strokeStyle = g; ctx.lineWidth = Math.max(1, u * 0.18); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + u * 14, y - u * 7); ctx.stroke(); ctx.restore();
    }
    // 초승달
    let a = appear(t, 0.5, 2);
    const mx = W / 2, my = u * 10, mr = u * 3.6;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.shadowColor = 'rgba(255,225,150,0.7)'; ctx.shadowBlur = u * 3;
    ctx.beginPath(); ctx.arc(mx, my, mr, 0.35 * Math.PI, 1.65 * Math.PI); ctx.arc(mx + mr * 0.55, my, mr * 0.85, 1.42 * Math.PI, 0.58 * Math.PI, true); ctx.closePath(); ctx.fill(); ctx.restore();
    star4(ctx, mx + u * 4.2, my - u * 2.4, u * 0.9, color, a * (0.6 + 0.4 * Math.sin(ft * 3)));
    star4(ctx, mx + u * 2.6, my + u * 2.6, u * 0.5, color, a * (0.6 + 0.4 * Math.sin(ft * 2.3 + 1)));
    txt(ctx, 'UNDER THE SAME STARS', W / 2, my + u * 8.5, { family: F.cinzel, size: u * 1.45, spacing: u * 0.9, color, alpha: appear(t, 0.9, 1.6) * 0.9 });
    stack(ctx, e, { x: u * 6, y: H * 0.5, w: W - u * 12, h: H * 0.5 - u * 7 }, [
      { t: f.gEn, up: 1, f: F.cinzel, z: 6.4, sp: 0.8, sh: 2, shc: 'rgba(0,0,20,0.6)' },
      { t: 'and', f: F.pinyon, z: 3.6, g: 0.8, h: 3 },
      { t: f.bEn, up: 1, f: F.cinzel, z: 6.4, sp: 0.8, g: 1.1, sh: 2, shc: 'rgba(0,0,20,0.6)' },
      { g: 2.8, h: 0.4, draw: (c, x, y, U, al) => diamondRule(c, x, y, U * 22 * al, color, al, Math.max(1, U * 0.12)) },
      { t: dl(f), f: F.cinzel, z: 1.7, sp: 0.4, g: 2.4 },
      { t: f.venue, f: F.kserif, z: 1.9, g: 1.2, a: 0.9 },
    ], { valign: 'bottom', t0: 1.3 });
  },
};

const cal = {
  id: 'calendar', cat: 'modern', ink: '#ffffff', name: '캘린더', desc: '예식 달 달력 · 두근거리는 하트',
  defaultFilter: 'soft', effects: { vignette: 0.3, grain: 0.04 },
  backdrop(ctx, { W, H, L }) {
    if (L) {
      ctx.save();
      const g = ctx.createLinearGradient(W * 0.42, 0, W, 0);
      g.addColorStop(0, 'rgba(20,16,14,0)'); g.addColorStop(0.55, 'rgba(20,16,14,0.62)'); g.addColorStop(1, 'rgba(20,16,14,0.78)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    } else fillGrad(ctx, W, H, H * 0.3, H * 0.75, 'rgba(20,16,14,0)', 'rgba(20,16,14,0.76)'), rect(ctx, 0, H * 0.75, W, H * 0.25, 'rgba(20,16,14,0.76)');
  },
  overlay(ctx, e) {
    const { t, ft, W, H, u, s, f, color, L } = e;
    const box = L ? { x: W * 0.64, y: u * 7, w: W * 0.36 - u * 8, h: H - u * 14 } : { x: u * 8, y: H * 0.46, w: W - u * 16, h: H * 0.54 - u * 6 };
    const cwS = Math.min(box.w / s, L ? 34 : 60);
    stack(ctx, e, box, [
      { t: f.year, f: F.eserif, w: 500, z: 2, sp: 1.2, a: 0.85 },
      { t: f.monthEn || 'WEDDING DAY', f: F.eserif, w: 500, z: 7, sp: 1, g: 0.6, h: 6 },
      {
        g: 1.6, h: calendarHeight(f, cwS),
        draw: (c, x, y, U, a) => calendar(c, x, y, cwS * U, f, { color, a, t: ft }),
      },
      rule(cwS, 1.4, null, 0.1, 0.5),
      { t: `${f.groom}  ♥  ${f.bride}`, f: F.kserif, w: 700, z: 2.7, sp: 0.3, g: 2 },
      { t: [f.dowKo, f.timeKo].filter(Boolean).join(' '), f: F.kserif, z: 1.9, g: 1.2, a: 0.92 },
      { t: f.venue, f: F.kserif, z: 1.9, g: 0.8, a: 0.92 },
    ], { valign: L ? 'center' : 'bottom', t0: 0.9, dt: 0.3 });
  },
};

export const PHOTO = [whiteline, signature, movie, vhs, editorial, marquee, sunset, nightsky, cal];
