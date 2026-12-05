// Netflix 결과 종이의 그림. 숫자는 src/data/netflix/*.csv(분석 레포 outputs/q1에서 복사한 집계값만: 제목·ID 열 없음)와 본문(en.md·ko.md)에서만 온다.
//   check_matrix.csv, shares_c1.csv, shift_bars.csv: 청사진과 같은 파일(blueprints/netflix/data.ts가 읽는다)
//   perm_null_c1.csv  = chart4a_perm_null_check1.csv 그대로(반기 순서 5,040가지 각각에서 "가장 나은 그룹의 첫 번째 검정 margin" M과 그 개수 n)
//   shares_c2.csv     = shares_all_variants.csv의 variant c2 행(반기마다 시청시간 상위 10개 key를 뺀 점유율, 56행)
// 그림 안 라벨(새 문구)은 이 파일의 T에 영·한으로 둔다. 본문보다 넓게 읽히는 말을 쓰지 않는다(첫 번째 검정의 값에는 그 이름을 붙인다)
import checkCsv from '../../data/netflix/check_matrix.csv?raw';
import permCsv from '../../data/netflix/perm_null_c1.csv?raw';
import c2Csv from '../../data/netflix/shares_c2.csv?raw';
import type { Kit, Pt } from '../blueprintKit';
import { CLOSEST, CLOSEST_C2, GROUPS, HALVES, JUMP, MEAN, SCIFI, SHARE, pp } from '../blueprints/netflix/data';
import type { Region } from '../paperText';
import type { Lang, PaperFigure } from './index';

const MARK = '#E50914'; // 강조색(도형만): netflix 표지 카드의 마크 색, 청사진 강조색과 같다(coverArt, blueprints/netflix)
const rows = (csv: string) => csv.trim().split(/\r?\n/).slice(1).map((l) => l.split(','));

// ---- 데이터 ----
const checks = rows(checkCsv);
/** 그룹 → 첫 번째 검정(c1)의 margin(pp): 여섯 전환을 패턴 방향에 맞춰 봤을 때 가장 작은 값. 음수 = 적어도 한 전환이 반대로 움직였다 */
const C1: Record<string, number> = Object.fromEntries(checks.filter((r) => r[2] === 'c1').map((r) => [r[0], Number(r[3])]));
/** 네 검정을 모두 통과한 그룹 수(2pp) */
const PASSED = GROUPS.filter((g) => checks.filter((r) => r[0] === g).every((r) => r[6] === 'True')).length;
/** 우연 분포: [M, 개수] */
const PERM = rows(permCsv).map((r): [number, number] => [Number(r[0]), Number(r[1])]);
const TOTAL = PERM.reduce((a, [, n]) => a + n, 0);
/** 기준 th(pp) 이상인 순서의 수 */
const passAt = (th: number) => PERM.reduce((a, [m, n]) => a + (m >= th - 1e-9 ? n : 0), 0);
/** Sci-Fi & Fantasy의 반기별 점유율(%), 반기마다 상위 10개를 뺀 것 */
const c2 = rows(c2Csv);
const SCIFI_C2 = HALVES.map((h) => Number(c2.find((r) => r[0] === SCIFI && r[1] === h)![2]));
/** 여섯 전환을 "하반기에 오른다" 방향에 맞춘 값(d1, −d2, d3, −d4, d5, −d6) */
const aligned = (s: number[]) => s.slice(1).map((v, i) => (v - s[i]) * (i % 2 ? -1 : 1));
/** 평균 정렬 이동(pp, 첫 번째 검정) */
const MEAN_ALIGNED = aligned(SHARE[SCIFI]).reduce((a, b) => a + b, 0) / 6;
const num = (n: number) => n.toLocaleString('en-US');
/** 본문에만 있는 숫자(CSV 없음). 본문을 고치면 여기도 같이: 08장 "57.0%", "725", "3.08% … 4.49%", 05장 "668 of 725" */
const BODY = { relabelPct: 57.0, keys: 725, byVotes: 668, unlabelled: [3.08, 4.49] };
const CRIME = 'Crime & Thriller';

if (import.meta.env.DEV) {
  console.assert(GROUPS.every((g) => g in C1) && pp(C1[SCIFI]) === '0.49' && PASSED === 0, 'netflix figures: c1 값·통과 수가 본문과 다름', C1, PASSED);
  console.assert(PERM.length === 108 && TOTAL === 5040 && passAt(2) === 0 && passAt(1.5) === 24 && passAt(3) === 0, 'netflix figures: 우연 분포가 본문(0, 24 / 5,040)과 다름', TOTAL, passAt(1.5), passAt(2));
  console.assert(c2.length === 56 && pp(Math.min(...aligned(SCIFI_C2))) === pp(CLOSEST_C2) && pp(CLOSEST_C2) === '−0.54' && pp(Math.min(...aligned(SHARE[SCIFI]))) === '0.49', 'netflix figures: 상위 10개 제외 점유율의 margin이 본문(−0.54)과 다름', aligned(SCIFI_C2));
  console.assert(MEAN_ALIGNED.toFixed(2) === '1.85', 'netflix figures: 평균 정렬 이동이 본문(1.85)과 다름', MEAN_ALIGNED);
}

// ---- 문구(새 라벨, 영·한) ----
const T = {
  weakest: { en: 'Weakest step toward the pattern, first check', ko: '패턴 방향으로 가장 약한 전환, 첫 번째 검정' },
  weakestTop10: { en: 'Weakest step toward the pattern, top 10 removed', ko: '패턴 방향으로 가장 약한 전환, 상위 10개 제외' },
  no: { en: 'NO', ko: '없음' }, // 청사진 RESULT 탭과 같은 말
  noSub: { en: `${PASSED} of ${GROUPS.length} genres pass`, ko: `${GROUPS.length}개 장르 중 통과 ${PASSED}` },
  c7: { en: 'SEVEN HALF-YEARS ONLY', ko: '반기 7개뿐' },
  cCoarse: { en: 'COARSE GENRES', ko: '거친 장르' },
  coarseNote: { en: "of labelled hours land in a genre different from the one the title's first IMDb genre would give", ko: '라벨 시간이 그 타이틀의 첫 IMDb 장르로 정했을 때와 다른 장르에 들어갑니다' },
  cLarge: { en: 'A LARGE GENRE CAN HIDE OPPOSITE MOVES · AVERAGE SHARE', ko: '큰 장르 안의 반대 움직임이 가려질 수 있음 · 평균 점유율' },
  cMatch: { en: 'MATCHING · AMBIGUOUS KEYS', ko: '매칭 · 모호한 key' },
  byVotes: { en: 'settled by most votes', ko: '투표 수가 가장 많은 작품으로 정함' },
  noHand: { en: 'none checked by hand', ko: '손으로 확인하지 않음' },
  cCover: { en: 'COVERAGE · UNLABELLED HOURS, % OF IN-SCOPE HOURS', ko: '커버리지 · 범위 안 시간 중 라벨 없는 시간, %' },
  notSteady: { en: 'not rising steadily', ko: '꾸준히 오른 것은 아님' },
  cNotDone: { en: 'NOT DONE', ko: '하지 않은 것' },
  notDone: { en: ['a planted-pattern test', 'an alternative genre mapping', 'a per-half scope', 'hand checks of ambiguous matches'], ko: ['심어 둔 패턴 시험', '대체 장르 매핑', '반기별 범위', '모호한 매칭의 손 확인'] },
  stripPass: { en: 'genres pass at 2 pp', ko: '2pp를 통과한 장르' },
  stripClosest: { en: 'the closest, first check', ko: '가장 가까웠던 값, 첫 번째 검정' },
  stripChance: { en: 'orderings pass at 1.5 pp, first check', ko: '1.5pp를 통과한 순서, 첫 번째 검정' },
  histTitle: { en: `${num(TOTAL)} ORDERINGS OF THE HALF-YEARS · FIRST CHECK`, ko: `반기 순서 ${num(TOTAL)}가지 · 첫 번째 검정` },
  histAxis: { en: "best genre's weakest step toward the pattern, pp", ko: '장르 중 가장 높은 값(패턴 방향 최소 전환), pp' },
  observed: { en: 'observed', ko: '관측' },
  threshold: { en: 'Pass threshold', ko: '통과 기준' },
  linesTitle: { en: 'SHARE OF VIEWING HOURS, % · SCI-FI & FANTASY IN BOLD', ko: '시청시간 점유율, % · 굵은 선이 SCI-FI & FANTASY' },
  top10: { en: "Without each half-year's top 10 titles", ko: '반기마다 상위 10개 타이틀 제외' },
  meanAligned: { en: 'average aligned shift, first check', ko: '평균 정렬 이동, 첫 번째 검정' },
  predTitle: { en: 'FIRST-HALF 2026 SHARE, % · BAND = WITHIN 2 PP', ko: '2026년 상반기 점유율, % · 띠 = 2pp 안' },
};
const ppU = (v: string, lang: Lang) => (lang === 'ko' ? `${v}pp` : `${v} pp`); // 본문 표기: en "2 pp", ko "2pp"
const th = (v: number) => String(+v.toFixed(2));
/** 반기 표기: en "H1 ’25", ko "2025 상반기"(본문과 같은 말) */
const half = (h: string, lang: Lang) => { const [a, y] = h.split(' '); return lang === 'ko' ? `${y} ${a === 'H1' ? '상반기' : '하반기'}` : `${a} ’${y.slice(2)}`; };

// ---- 그리기 도우미 ----
const cap = (k: Kit, x: number, y: number, s: string, em: number, o: { anchor?: 'start' | 'middle' | 'end'; maxW?: number; w?: 400 | 700; ink?: 'ink' | 'ink2' } = {}) =>
  k.text(x, y, s, { size: 0.62 * em, lh: 0.62 * em * 1.3, font: 'mono', ink: o.ink ?? 'ink2', w: o.w, anchor: o.anchor, maxW: o.maxW, soft: true });
/** 조작 안내 꼬리표(점선 알약) */
const tag = (k: Kit, x: number, y: number, s: string, em: number) => {
  const size = 0.55 * em;
  const w = k.text(x + 0.5 * em, y, s.toUpperCase(), { size, font: 'mono', ink: 'ink2' }).w;
  k.rect(x, y - size * 1.15, w + em, size * 1.7, { ink: 'line', w: 1, dash: [3, 2], c: MARK });
  return w + em;
};
const line = (g: string, lang: Lang) => `${g}: ${T.weakest[lang]} ${ppU(pp(C1[g]), lang)}`;
const short = (g: string) => g.split(' ')[0]; // 좁은 칸의 그룹 이름(첫 단어)

/** 01장의 큰 결론("NO" + 통과한 그룹 수). 바로 다음 문단(본문의 "증거를 찾지 못했다는 뜻이지 없다는 증명이 아니다")과 항상 같은 쪽에 놓인다(withNext) */
const no: PaperFigure = {
  id: 'no',
  chapter: '01',
  at: 0,
  withNext: true,
  height: (_w, em) => 6.3 * em,
  draw({ k, x, y, em, lang }) {
    k.text(x - 0.05 * em, y + 4.5 * em, T.no[lang], { size: 5.5 * em, font: 'body', w: 700 }); // 종이 주인공 단계 5.5em
    k.text(x, y + 6.0 * em, T.noSub[lang], { size: 0.95 * em, font: 'mono', w: 700 });
    return [];
  },
  alt: (_s, lang) => `${T.no[lang]}. ${T.noSub[lang]}.`,
};

/** 그룹 타일 7개(하나 선택): 선택한 그룹의 첫 번째 검정 값을 아래 한 줄로. 넓은 종이는 한 줄, 좁은 종이(모바일)는 4 + 3 두 줄. 결론 문단과 같은 쪽에(withPrev) */
const tileCols = (w: number, em: number) => (w / 7 >= 3.9 * em ? 7 : 4);
const tileH = (w: number, em: number) => (tileCols(w, em) === 7 ? 2.3 : 3.4) * em; // 두 줄일 때(좁은 종이)는 줄끼리 누르는 칸(44px)이 겹치지 않게 높인다
const tiles: PaperFigure = {
  id: 'tiles',
  chapter: '01',
  at: 'end',
  withPrev: true,
  init: { group: SCIFI },
  height: (w, em) => Math.ceil(7 / tileCols(w, em)) * (tileH(w, em) + 0.3 * em) + 2.3 * em,
  draw({ k, x, y, w, em, lang, state }) {
    const cols = tileCols(w, em);
    const gap = 0.3 * em;
    const tw = (w - gap * (cols - 1)) / cols;
    const h = tileH(w, em);
    const sel = String(state.group ?? SCIFI);
    const regions: Region[] = [];
    GROUPS.forEach((g, i) => {
      const tx = x + (i % cols) * (tw + gap);
      const ty = y + Math.floor(i / cols) * (h + gap);
      const on = g === sel;
      k.rect(tx, ty, tw, h, { ink: 'line', w: on ? 1.5 : 1, c: on ? MARK : undefined }, on ? { ink: 'ink', c: MARK, a: 0.22 } : { ink: 'ink', a: 0.03 });
      k.text(tx + tw / 2, ty + h / 2 + 0.2 * em, short(g), { size: (cols === 7 ? 0.52 : 0.6) * em, // 한 줄 7칸에서는 "Documentary"가 칸 가장자리에 닿지 않게
        font: 'body', w: on ? 700 : 400, anchor: 'middle' });
      regions.push({ kind: 'press', key: 'group', value: g, on, label: g, x: tx, y: ty, w: tw, h });
    });
    const n = Math.ceil(GROUPS.length / cols);
    k.text(x, y + n * (h + gap) + 1.0 * em, [[`${sel}  `, 700], [`${T.weakest[lang]}  `, 400], [ppU(pp(C1[sel]), lang), 700]], { size: 0.68 * em, lh: 0.68 * em * 1.3, font: 'mono', ink: 'ink2', maxW: w, soft: true });
    return regions;
  },
  alt: (state, lang) => line(String(state.group ?? SCIFI), lang),
};

/** 07장 맨 위 숫자 띠: 통과한 그룹 수, 가장 가까웠던 값, 우연히 통과한 순서 수(1.5pp). 본문 07장의 세 문장과 같은 숫자 */
const strip: PaperFigure = {
  id: 'strip',
  chapter: '07',
  at: 'top',
  height: (_w, em) => 5 * em,
  draw({ k, x, y, w, em, lang }) {
    const cells: [string, string][] = [[`${PASSED} / ${GROUPS.length}`, T.stripPass[lang]], [ppU(pp(CLOSEST.pp), lang), T.stripClosest[lang]], [`${passAt(1.5)} / ${num(TOTAL)}`, T.stripChance[lang]]];
    const cw = w / 3;
    const size = Math.min(1.7 * em, (cw - 0.9 * em) / (10 * 0.6)); // 가장 긴 숫자("24 / 5,040", 10자)가 칸에 들어가게
    k.rect(x, y, w, 2, undefined, { ink: 'ink' });
    k.rect(x, y + 5 * em - 1, w, 1, undefined, { ink: 'line' });
    cells.forEach(([big, label], i) => {
      const cx = x + i * cw + (i ? 0.6 * em : 0);
      if (i) k.rect(x + i * cw, y + 2, 1, 5 * em - 3, undefined, { ink: 'line' });
      k.text(cx, y + 0.55 * em + size, big, { size, font: 'mono', w: 700 });
      cap(k, cx, y + 0.55 * em + size + 1.05 * em, label, em, { maxW: cw - (i ? 0.9 : 0.4) * em });
    });
    return [];
  },
  alt: (_s, lang) => `${PASSED} / ${GROUPS.length} ${T.stripPass[lang]}. ${ppU(pp(CLOSEST.pp), lang)} ${T.stripClosest[lang]}. ${passAt(1.5)} / ${num(TOTAL)} ${T.stripChance[lang]}.`,
};

/** 우연 분포 히스토그램 + 끌 수 있는 통과 기준선. 기준 이상인 순서(막대)를 강조하고 아래 한 줄에 개수를 적는다 */
const HIST = { lo: -1, hi: 3.2, bin: 0.1, min: 0, max: 3, step: 0.05, snaps: [1.5, 2, 3] };
const histCaption = (v: number, lang: Lang) => (lang === 'ko'
  ? `${ppU(th(v), lang)} 기준, 첫 번째 검정: 순서 ${num(TOTAL)}가지 중 ${num(passAt(v))}가지 통과 · ${T.observed.ko} ${ppU(pp(CLOSEST.pp), lang)}`
  : `At ${ppU(th(v), lang)}, first check: ${num(passAt(v))} of ${num(TOTAL)} orderings pass · ${T.observed.en} ${ppU(pp(CLOSEST.pp), lang)}`);
const hist: PaperFigure = {
  id: 'hist',
  chapter: '07',
  at: 'top',
  init: { theta: 2 },
  height: (_w, em) => 14.7 * em,
  draw({ k, x, y, w, em, lang, state, hint }) {
    const v = Number(state.theta ?? 2);
    const tw = cap(k, x, y + 0.9 * em, T.histTitle[lang], em).w;
    tag(k, Math.min(x + tw + 0.8 * em, x + w - 8 * em), y + 0.9 * em + (x + tw + 0.8 * em > x + w - 8 * em ? 1.1 * em : 0), hint.drag, em);
    const top = y + 3.1 * em; // 그래프 위(기준선 손잡이·라벨 자리 포함)
    const base = y + 9.8 * em;
    const X = (m: number) => x + ((m - HIST.lo) / (HIST.hi - HIST.lo)) * w;
    const n = Math.round((HIST.hi - HIST.lo) / HIST.bin);
    const bins = Array.from({ length: n }, () => [0, 0]); // [기준 미만, 기준 이상]
    for (const [m, c] of PERM) bins[Math.min(n - 1, Math.max(0, Math.floor((m - HIST.lo) / HIST.bin + 1e-9)))][m >= v - 1e-9 ? 1 : 0] += c;
    const max = Math.max(...bins.map(([a, b]) => a + b));
    const bw = w / n;
    const H = base - top - 1.2 * em;
    bins.forEach(([a, b], i) => {
      const bx = x + i * bw + 0.5;
      const ha = (a / max) * H;
      const hb = (b / max) * H;
      if (a) k.rect(bx, base - ha, bw - 1, ha, undefined, { ink: 'ink', a: 0.24 });
      if (b) k.rect(bx, base - ha - Math.max(hb, 2), bw - 1, Math.max(hb, 2), undefined, { ink: 'ink', c: MARK }); // 통과한 순서는 적어도 2px로 보이게
    });
    k.rect(x, base, w, 1, undefined, { ink: 'line' });
    for (let t = -1; t <= 3; t++) cap(k, X(t), base + 1.1 * em, String(t).replace('-', '−'), em, { anchor: 'middle' });
    cap(k, x + w, base + 2.2 * em, T.histAxis[lang], em, { anchor: 'end' });
    // 관측값
    const ox = X(CLOSEST.pp);
    k.rect(ox - 0.75, top + 1.2 * em, 1.5, base - top - 1.2 * em, undefined, { ink: 'ink' });
    k.circle(ox, top + 1.2 * em, 0.22 * em, undefined, { ink: 'ink' });
    cap(k, ox - 0.4 * em, top + 1.0 * em, `${T.observed[lang]} ${pp(CLOSEST.pp)}`, em, { anchor: 'end', w: 700, ink: 'ink' });
    // 기준선(끌기)
    const lx = X(v);
    k.rect(lx - 1.25, top, 2.5, base - top, undefined, { ink: 'ink', c: MARK });
    k.rect(lx - 0.7 * em, top - 0.45 * em, 1.4 * em, 0.9 * em, undefined, { ink: 'ink', c: MARK });
    const right = lx + 5 * em < x + w;
    k.text(lx + (right ? 0.95 : -0.95) * em, top + 0.28 * em, ppU(th(v), lang), { size: 0.78 * em, font: 'mono', w: 700, anchor: right ? 'start' : 'end' });
    // 아래 한 줄
    const cy = y + 12.5 * em;
    k.rect(x, cy, w, 2.2 * em, { ink: 'line', w: 1 });
    cap(k, x + 0.6 * em, cy + 0.95 * em, histCaption(v, lang), em, { maxW: w - 1.2 * em, ink: 'ink' });
    return [{ kind: 'drag', key: 'theta', axis: 'x', min: HIST.min, max: HIST.max, step: HIST.step, snaps: HIST.snaps, value: v, valueText: histCaption(v, lang), label: `${T.threshold[lang]}, pp`, x: X(HIST.min), y: top - 0.45 * em, w: X(HIST.max) - X(HIST.min), h: base - top + 0.45 * em }];
  },
  alt: (state, lang) => histCaption(Number(state.theta ?? 2), lang),
};

/** 7개 그룹 점유율 선 그래프(Sci-Fi & Fantasy 강조, +4.86pp 구간 표시) + "상위 10개 제외" 토글(켜면 제외 점유율이 점선으로 겹친다) + 평균 정렬 이동 */
const linesAlt = (on: boolean, lang: Lang) => {
  const m = ppU(pp(on ? CLOSEST_C2 : CLOSEST.pp), lang);
  const year = 'H1 2025'.split(' ')[1];
  return lang === 'ko'
    ? `Sci-Fi & Fantasy 점유율은 ${year}년 상반기에서 하반기로 ${ppU(pp(JUMP), lang)} 올랐습니다. ${on ? '반기마다 상위 10개 타이틀을 빼면' : '첫 번째 검정에서'} 패턴 방향으로 가장 약한 전환은 ${m}입니다.`
    : `Sci-Fi & Fantasy share: ${ppU(pp(JUMP, true), lang)} from ${half('H1 2025', lang)} to ${half('H2 2025', lang)}. ${(on ? T.weakestTop10 : T.weakest).en} ${m}.`;
};
const lines: PaperFigure = {
  id: 'lines',
  chapter: '07',
  at: '0.2',
  init: { top10: false },
  height: (_w, em) => 13.5 * em,
  draw({ k, x, y, w, em, lang, state, hint }) {
    const on = !!state.top10;
    cap(k, x, y + 0.9 * em, T.linesTitle[lang], em, { maxW: w });
    // 토글 줄
    const ty = y + 1.6 * em;
    const sw = 2.1 * em;
    const sh = 1.1 * em;
    k.rect(x, ty, sw, sh, { ink: 'ink', w: 1 }, on ? { ink: 'ink', c: MARK, a: 0.55 } : undefined);
    k.rect(x + (on ? sw - sh + 2 : 2), ty + 2, sh - 4, sh - 4, undefined, { ink: 'ink' }); // 손잡이: 꺼짐 = 왼쪽, 켜짐 = 오른쪽
    const lw = cap(k, x + sw + 0.5 * em, ty + 0.8 * em, T.top10[lang], em, { ink: 'ink' }).w;
    const tagW = x + sw + lw + 7 * em < x + w ? tag(k, x + sw + 0.5 * em + lw + 0.7 * em, ty + 0.8 * em, hint.toggle, em) : 0;
    // 그래프
    const left = x + 1.8 * em;
    const top = y + 3.7 * em;
    const base = y + (lang === 'ko' ? 7.8 : 8.4) * em; // ko 눈금은 두 줄("2025" / "상반기")
    const X = (i: number) => left + (i / (HALVES.length - 1)) * (x + w - left - 1.3 * em);
    const Y = (s: number) => base - (s / 36) * (base - top);
    for (const s of [0, 10, 20, 30]) { k.rect(left, Y(s), x + w - left, 1, undefined, { ink: 'ink', a: s ? 0.08 : 0.3 }); cap(k, left - 0.4 * em, Y(s) + 0.22 * em, String(s), em, { anchor: 'end' }); }
    HALVES.forEach((h, i) => half(h, lang).split(lang === 'ko' ? ' ' : '\n').forEach((t, n) => cap(k, X(i), base + (1.05 + n * 0.8) * em, t, em, { anchor: 'middle' })));
    for (const g of GROUPS) if (g !== SCIFI) k.line(SHARE[g].map((s, i): Pt => [X(i), Y(s)]), { ink: 'ink', w: 1, a: 0.28 });
    const s1 = SHARE[SCIFI];
    if (on) k.line(SCIFI_C2.map((s, i): Pt => [X(i), Y(s)]), { ink: 'ink', w: 1.5, dash: [4, 3] });
    const a = HALVES.indexOf('H1 2025');
    k.line([[X(a), Y(s1[a])], [X(a + 1), Y(s1[a + 1])]], { ink: 'ink', w: 9, c: MARK, cap: 'round' }); // 굵은 바탕 띠(곱하기 합성이라 검은 선 아래에 둔다)
    k.line(s1.map((s, i): Pt => [X(i), Y(s)]), { ink: 'ink', w: 2.5 });
    s1.forEach((s, i) => k.circle(X(i), Y(s), 0.2 * em, { ink: 'ink', w: 1.5 }, { ink: 'bg' }));
    k.text(X(a + 1), Y(s1[a + 1]) - 0.7 * em, ppU(pp(JUMP, true), lang), { size: 0.8 * em, font: 'mono', w: 700, anchor: 'middle' });
    // 아래: 지금 보는 검정의 가장 약한 전환 + 평균 정렬 이동(첫 번째 검정)
    const by = y + 10.0 * em; // 아래 숫자 칸: 라벨이 두 줄까지(그림 높이 안에서)
    k.rect(x, by, w, 1, undefined, { ink: 'line' });
    const cw = w / 2;
    k.text(x, by + 1.6 * em, ppU(pp(on ? CLOSEST_C2 : CLOSEST.pp, true), lang), { size: 1.25 * em, font: 'mono', w: 700 });
    cap(k, x, by + 2.45 * em, on ? T.weakestTop10[lang] : T.weakest[lang], em, { maxW: cw - 0.8 * em });
    k.rect(x + cw, by + 1, 1, 3.3 * em - 1, undefined, { ink: 'line' });
    k.text(x + cw + 0.6 * em, by + 1.6 * em, ppU(MEAN_ALIGNED.toFixed(2), lang), { size: 1.25 * em, font: 'mono', w: 700 });
    cap(k, x + cw + 0.6 * em, by + 2.45 * em, T.meanAligned[lang], em, { maxW: cw - 0.8 * em });
    return [{ kind: 'toggle', key: 'top10', on, label: T.top10[lang], x, y: ty - 0.2 * em, w: sw + 0.5 * em + lw + tagW + 0.7 * em, h: sh + 0.4 * em }];
  },
  alt: (state, lang) => linesAlt(!!state.top10, lang),
};

/** 날짜가 있는 예측의 그림: 관측된 2026년 상반기 점유율(숫자 + 굵은 눈금)과 그 위아래 2pp 띠만. 미래 값은 그리지 않는다. 띠는 그룹마다 같은 크기(높이가 점유율을 뜻하지 않는다) */
const predict: PaperFigure = {
  id: 'predict',
  chapter: '07',
  at: 'chart',
  withPrev: true, // 예측 문장과 같은 쪽에
  height: (_w, em) => 5.7 * em,
  draw({ k, x, y, w, em, lang }) {
    cap(k, x + 0.6 * em, y + 1.0 * em, T.predTitle[lang], em, { maxW: w - 1.2 * em });
    k.rect(x, y, w, 5.7 * em, { ink: 'line', w: 1 });
    const mid = y + 3.5 * em;
    const cw = (w - 1.2 * em) / GROUPS.length;
    const i = HALVES.indexOf('H1 2026');
    GROUPS.forEach((g, n) => {
      const cx = x + 0.6 * em + (n + 0.5) * cw;
      const bw = Math.min(cw * 0.62, 2.4 * em);
      k.rect(cx - bw / 2, mid - 0.55 * em, bw, 1.1 * em, undefined, { ink: 'ink', c: MARK, a: 0.45 });
      k.rect(cx - bw / 2, mid - 1, bw, 2, undefined, { ink: 'ink' });
      cap(k, cx, mid - 0.85 * em, SHARE[g][i].toFixed(1), em, { anchor: 'middle', ink: 'ink', w: 700 });
      cap(k, cx, mid + 1.55 * em, g.split(' ')[0], em, { anchor: 'middle' });
    });
    return [];
  },
  alt: (_s, lang) => `${T.predTitle[lang]}: ${GROUPS.map((g) => `${g} ${SHARE[g][HALVES.indexOf('H1 2026')].toFixed(1)}`).join(', ')}.`,
};

// ---- 08장: 한계를 칸 그림으로(두 칸씩 세 줄, 줄마다 그림 하나라 쪽 사이에서 나뉠 수 있다). 값은 본문 08장 문장과 CSV에서만 ----
const ROW_H = 7.6;
/** 두 칸 줄: 칸마다 위 선 + 작은 제목, 내용은 draw(칸 x, 칸 폭, 제목 아래 y) */
const row2 = (id: string, cells: { title: (l: Lang) => string; alt: (l: Lang) => string; draw(k: Kit, x: number, y: number, w: number, em: number, lang: Lang): void }[]): PaperFigure => ({
  id,
  chapter: '08',
  at: 0,
  height: (_w, em) => ROW_H * em,
  draw({ k, x, y, w, em, lang }) {
    const gap = 1.2 * em;
    const cw = (w - gap) / 2;
    cells.forEach((c, i) => {
      const cx = x + i * (cw + gap);
      k.rect(cx, y, cw, 1, undefined, { ink: 'line' });
      const t = cap(k, cx, y + 1.0 * em, c.title(lang), em, { maxW: cw });
      c.draw(k, cx, y + 1.0 * em + (t.lines - 1) * 0.62 * em * 1.3, cw, em, lang);
    });
    return [];
  },
  alt: (_s, lang) => cells.map((c) => c.alt(lang)).join(' '),
});
const body = (k: Kit, x: number, y: number, s: string, em: number, maxW: number, size = 0.7) => k.text(x, y, s, { size: size * em, lh: size * em * 1.35, font: 'body', ink: 'ink2', maxW, soft: true });
const big = (k: Kit, x: number, y: number, s: string, em: number, size = 1.9) => k.text(x, y, s, { size: size * em, font: 'mono', w: 700 });

const limitsA = row2('limitsA', [
  { // 반기 7개: 점 7개
    title: (l) => T.c7[l],
    alt: (l) => `${T.c7[l]}: ${half(HALVES[0], l)} – ${half(HALVES[HALVES.length - 1], l)}.`,
    draw(k, x, y, w, em, l) {
      big(k, x, y + 2.3 * em, String(HALVES.length), em);
      const step = Math.min(1.25 * em, (w - 0.8 * em) / (HALVES.length - 1));
      HALVES.forEach((_h, i) => k.circle(x + 0.4 * em + i * step, y + 3.7 * em, 0.34 * em, undefined, { ink: 'ink' }));
      cap(k, x, y + 5.1 * em, half(HALVES[0], l), em);
      cap(k, x + 0.8 * em + (HALVES.length - 1) * step, y + 5.1 * em, half(HALVES[HALVES.length - 1], l), em, { anchor: 'end' });
    },
  },
  { // 57.0%: 100칸 와플
    title: (l) => T.cCoarse[l],
    alt: (l) => `${BODY.relabelPct.toFixed(1)}% ${T.coarseNote[l]}.`,
    draw(k, x, y, w, em, lang) {
      const c = 0.5 * em;
      const filled = Math.round(BODY.relabelPct);
      for (let i = 0; i < 100; i++) {
        const cx = x + (i % 10) * c;
        const cy = y + 0.7 * em + Math.floor(i / 10) * c;
        k.rect(cx + 0.5, cy + 0.5, c - 1.5, c - 1.5, i < filled ? undefined : { ink: 'line', w: 1 }, i < filled ? { ink: 'ink' } : undefined);
      }
      const tx = x + 10 * c + 0.7 * em;
      big(k, tx, y + 2.0 * em, `${BODY.relabelPct.toFixed(1)}%`, em, 1.45);
      body(k, tx, y + 3.1 * em, T.coarseNote[lang], em, x + w - tx, 0.62);
    },
  },
]);
const limitsB = row2('limitsB', [
  { // 그룹별 평균 점유율: 큰 그룹(Crime & Thriller) 강조
    title: (l) => T.cLarge[l],
    alt: (l) => `${T.cLarge[l]}: ${CRIME} ${MEAN[CRIME].toFixed(2)}%.`,
    draw(k, x, y, w, em) {
      const lw = 5.4 * em;
      const max = Math.max(...GROUPS.map((g) => MEAN[g]));
      const rh = (ROW_H - 2.6) * em / GROUPS.length;
      GROUPS.forEach((g, i) => {
        const ry = y + 0.6 * em + i * rh;
        const on = g === CRIME;
        cap(k, x + lw - 0.4 * em, ry + rh * 0.72, short(g), em, { anchor: 'end', ink: on ? 'ink' : 'ink2', w: on ? 700 : 400 });
        const bw = (MEAN[g] / max) * (w - lw - 3.6 * em);
        k.rect(x + lw, ry + rh * 0.18, bw, rh * 0.64, undefined, { ink: 'ink', a: on ? 1 : 0.28 });
        if (on) cap(k, x + lw + bw + 0.3 * em, ry + rh * 0.72, `${MEAN[g].toFixed(2)}%`, em, { ink: 'ink', w: 700 });
      });
    },
  },
  { // 모호한 key 725개 중 668개는 투표 수로
    title: (l) => T.cMatch[l],
    alt: (l) => `${T.cMatch[l]}: ${BODY.keys}. ${BODY.byVotes} ${T.byVotes[l]}. ${T.noHand[l]}.`,
    draw(k, x, y, w, em, lang) {
      big(k, x, y + 2.3 * em, String(BODY.keys), em);
      const a = (BODY.byVotes / BODY.keys) * w;
      k.rect(x, y + 3.0 * em, a - 1, 0.9 * em, undefined, { ink: 'ink' });
      k.rect(x + a + 1, y + 3.0 * em, w - a - 1, 0.9 * em, undefined, { ink: 'ink', c: MARK });
      const t = cap(k, x, y + 4.8 * em, `${BODY.byVotes} ${T.byVotes[lang]}`, em, { maxW: w, ink: 'ink' });
      body(k, x, y + 4.8 * em + t.lines * 0.62 * em * 1.3 + 0.2 * em, T.noHand[lang], em, w);
    },
  },
]);
const limitsC = row2('limitsC', [
  { // 라벨 없는 시간: 첫 반기와 마지막 반기 값만(본문이 "꾸준히 오른 것은 아님"이라 했으므로 둘을 선으로 잇지 않는다)
    title: (l) => T.cCover[l],
    alt: (l) => `${T.cCover[l]}: ${half(HALVES[0], l)} ${BODY.unlabelled[0]}%, ${half(HALVES[HALVES.length - 1], l)} ${BODY.unlabelled[1]}%. ${T.notSteady[l]}.`,
    draw(k, x, y, w, em, lang) {
      const [a, b] = BODY.unlabelled;
      const Y = (v: number) => y + 4.3 * em - ((v - a) / (b - a)) * 1.3 * em;
      const xs = [x + 1.2 * em, x + w - 1.6 * em];
      [a, b].forEach((v, i) => {
        k.circle(xs[i], Y(v), 0.26 * em, undefined, { ink: 'ink' });
        cap(k, xs[i], Y(v) - 0.6 * em, `${v.toFixed(2)}%`, em, { anchor: 'middle', ink: 'ink', w: 700 });
        cap(k, xs[i], y + 5.4 * em, half(HALVES[i ? HALVES.length - 1 : 0], lang), em, { anchor: 'middle' });
      });
      cap(k, (xs[0] + xs[1]) / 2, y + 3.9 * em, T.notSteady[lang], em, { anchor: 'middle', maxW: xs[1] - xs[0] - 3 * em });
    },
  },
  { // 하지 않은 것: 빈 네모 넷
    title: (l) => T.cNotDone[l],
    alt: (l) => `${T.cNotDone[l]}: ${T.notDone[l].join(', ')}.`,
    draw(k, x, y, w, em, lang) {
      let ty = y + 1.5 * em;
      for (const s of T.notDone[lang]) {
        k.rect(x + 0.5, ty - 0.62 * em, 0.7 * em, 0.7 * em, { ink: 'ink', w: 1 });
        ty += body(k, x + 1.1 * em, ty, s, em, w - 1.1 * em, 0.72).lines * 0.72 * em * 1.35 + 0.25 * em;
      }
    },
  },
]);

export const netflix: PaperFigure[] = [no, tiles, strip, hist, lines, predict, limitsA, limitsB, limitsC];
