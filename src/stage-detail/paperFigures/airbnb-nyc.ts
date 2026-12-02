// Airbnb NYC 결과 종이의 그림. 숫자는 src/data/airbnb-nyc/*.csv(분석 결과의 집계값만: 호스트·매물 ID, 제목 열 없음)와 본문(en.md·ko.md)에서만 온다.
//   q4_host_cumulative_share.csv = 매출 순으로 줄 세운 호스트의 순위(position)와 누적 비중뿐(호스트를 가리키는 값 없음)
// 표기는 본문을 따른다(소수 첫째 자리: 13.25 → 13.3, 51.27 → 51.3). 그림 안 라벨(새 문구)은 이 파일의 T에 영·한으로 둔다(본문 문장을 줄인 것만)
import segCsv from '../../data/airbnb-nyc/q1_segment_revenue.csv?raw';
import superCsv from '../../data/airbnb-nyc/q1_superhost_effect.csv?raw';
import trendCsv from '../../data/airbnb-nyc/q2_borough_review_trend.csv?raw';
import growthCsv from '../../data/airbnb-nyc/q2_growth_rates.csv?raw';
import unlCsv from '../../data/airbnb-nyc/q3_unlicensed_by_borough.csv?raw';
import hostCsv from '../../data/airbnb-nyc/q4_host_cumulative_share.csv?raw';
import type { Kit, Pt } from '../blueprintKit';
import type { Region } from '../paperText';
import type { Lang, PaperFigure } from './index';

const MARK = '#FF385C'; // 강조색(도형만, 글자에는 쓰지 않는다). 종이색 #efe9dc 위 대비 2.91:1
const rows = (csv: string) => {
  const [head, ...body] = csv.trim().split(/\r?\n/).map((l) => l.split(','));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};

// ---- 데이터 ----
/** 매출 비중 순 구분(자치구 × 숙소 유형). 앞의 4개가 본문의 "상위 4개 구분" */
const seg = rows(segCsv);
const TOP = seg.slice(0, 4).map((r) => ({ name: `${r.borough} ${r.room_type}`, share: +r.revenue_share_pct, cum: +r.cumulative_share_pct }));
const growth = rows(growthCsv);
const POST = (b: string) => +growth.find((r) => r.period.startsWith('Post') && r.borough === b)!.annual_growth_pct;
/** 자치구별 미등록 매물 수와 비중(%) */
const UNL = rows(unlCsv).map((r) => ({ borough: r.borough, n: +r.listing_count, pct: +r.share_of_all_unlicensed_pct }));
const UNL_TOTAL = UNL.reduce((a, r) => a + r.n, 0);
/** 누적 비중(%): CUM[n] = 매출 순 상위 n명 */
const hostRows = rows(hostCsv);
const CUM = [0, ...hostRows.map((r) => +r.cumulative_pct)];
const p1 = (v: number) => v.toFixed(1);
const num = (n: number) => n.toLocaleString('en-US');
const usd = (v: number) => `$${num(Math.round(v))}`;
/** 상위 4개 구분의 슈퍼호스트·일반 매물 평균 매출(매물당 최근 365일 추정 매출), 배수, p값. TOP과 같은 순서 */
const sup = rows(superCsv);
const SUPER = TOP.map((s) => { const r = sup.find((x) => `${x.borough} ${x.room_type}` === s.name)!; return { sh: +r.superhost_mean, reg: +r.regular_mean, lift: +r.lift_x, p: +r.p_value }; });
/** 연도별 리뷰 수(Brooklyn, Manhattan) */
const TREND = rows(trendCsv).map((r) => ({ y: +r.review_year, bk: +r.Brooklyn, mh: +r.Manhattan }));
const yr = (y: number) => TREND.find((r) => r.y === y)!;
/** 본문에만 있는 숫자(CSV 없음). 본문을 고치면 여기도 같이: 01장 "18개 구분", "$389M", "5,540", "104명", "$7.0M", 07장 "27명은 매출이 0" */
const BODY = { segments: 18, revenue: '$389M', eligible: 5540, hosts: 104, risk: '$7.0M', noRevenue: 27,
  // 08장: "5,540개 중 521개, 367개 중 72개", "28.9%", "약 55%", "약 32%", "18.3%", "약 82%", "5개 연도", "p = 0.041", "2개나 3개", "0.62", "0.63"
  empty: { eligible: 521, unlicensed: 72 }, emptyPct: 28.9, zeroPct: 55, earnPct: 32, scopePct: 18.3, restPct: 82, years: 5, p: '0.041', gini: ['0.62', '0.63'] };

if (import.meta.env.DEV) {
  console.assert(seg.length === BODY.segments && p1(TOP[3].cum) === '84.2' && TOP.map((s) => p1(s.share)).join() === '39.0,19.3,13.3,12.7', 'airbnb figures: 상위 4개 구분 비중이 본문과 다름', TOP);
  console.assert(p1(POST('Manhattan')) === '17.1' && p1(POST('Brooklyn')) === '5.2', 'airbnb figures: 코로나 후 성장률이 본문과 다름');
  console.assert(UNL[0].borough === 'Manhattan' && p1(UNL[0].pct) === '85.8' && UNL.map((r) => r.n).join() === '315,25,19,8' && UNL_TOTAL === 367, 'airbnb figures: 미등록 매물이 본문과 다름', UNL);
  console.assert(hostRows.length === BODY.hosts && p1(CUM[15]) === '51.3' && p1(CUM[35]) === '80.2' && CUM.findIndex((v) => v >= 100) === 77, 'airbnb figures: 호스트 누적 비중이 본문과 다름', CUM[15], CUM[35]);
  console.assert(SUPER.map((s) => `${usd(s.sh)} ${usd(s.reg)} ${s.lift.toFixed(1)}`).join('|') === '$48,832 $14,709 3.3|$40,327 $11,071 3.6|$32,028 $5,320 6.0|$29,010 $10,457 2.8' && SUPER.every((s) => s.p < 0.001), 'airbnb figures: 슈퍼호스트 평균 매출이 본문과 다름', SUPER);
  console.assert([2023, 2024, 2025].map((y) => yr(y).bk).join() === '59663,42473,48075' && [2023, 2024, 2025].map((y) => yr(y).mh).join() === '49682,46313,55718', 'airbnb figures: 2023–2025 리뷰 수가 본문과 다름');
  console.assert(TREND.filter((r) => r.y >= 2010).every((r) => (r.mh > r.bk) === (r.y === 2013 || r.y >= 2024)), 'airbnb figures: 연도별로 앞선 자치구가 본문과 다름');
  console.assert(BODY.hosts - 77 === BODY.noRevenue && CUM[77] === 100 && CUM[104] === 100, 'airbnb figures: 매출이 0인 호스트 수가 본문과 다름');
}

// ---- 문구(새 라벨, 영·한). 질문 이름은 본문 01장 불릿의 이름 그대로 ----
type Q = 'revenue' | 'growth' | 'risk' | 'hosts';
const QS: Q[] = ['revenue', 'growth', 'risk', 'hosts'];
const T = {
  q: {
    revenue: { en: 'Where is the revenue', ko: '매출은 어디에 있나' },
    growth: { en: 'Is the growth real', ko: '성장은 진짜인가' },
    risk: { en: 'Who carries regulatory risk', ko: '규제 위험은 누구에게 있나' },
    hosts: { en: 'Whom to contact first', ko: '누구부터 접촉하나' },
  },
  unit: {
    revenue: { en: 'top 4 segments', ko: '상위 4개 구분' },
    growth: { en: 'Manhattan', ko: 'Manhattan' },
    risk: { en: 'in Manhattan', ko: 'Manhattan' },
    hosts: { en: '15 hosts', ko: '15명' },
  },
  /** 타일을 누르면 나오는 한 줄 답: 본문 01장 불릿을 줄인 문장 */
  answer: {
    revenue: {
      en: `The top 4 of ${BODY.segments} segments hold ${p1(TOP[3].cum)}% of the estimated ${BODY.revenue} in revenue.`,
      ko: `${BODY.segments}개 구분 가운데 상위 4개가 전체 추정 매출 ${BODY.revenue}의 ${p1(TOP[3].cum)}%입니다.`,
    },
    growth: {
      en: `After COVID (2021–2025), Manhattan grew a significant ${p1(POST('Manhattan'))}% a year, while Brooklyn's ${p1(POST('Brooklyn'))}% a year was not significant.`,
      ko: `코로나 후(2021–2025)에는 Manhattan이 연 ${p1(POST('Manhattan'))}%로 유의하게 늘었고, Brooklyn은 연 ${p1(POST('Brooklyn'))}%로 유의하지 않았습니다.`,
    },
    risk: {
      en: `Of the ${num(BODY.eligible)} eligible listings, ${UNL_TOTAL} are unlicensed, and ${p1(UNL[0].pct)}% of those (${UNL[0].n}) are in Manhattan.`,
      ko: `등록 대상 ${num(BODY.eligible)}개 중 미등록은 ${UNL_TOTAL}개이고, 그중 ${p1(UNL[0].pct)}%(${UNL[0].n}개)가 Manhattan에 있습니다.`,
    },
    hosts: {
      en: `Of the ${BODY.hosts} at-risk hosts, 15 account for more than half (${p1(CUM[15])}%) of the ${BODY.risk} in at-risk revenue.`,
      ko: `위험 호스트 ${BODY.hosts}명 중 15명이 위험 매출 ${BODY.risk}의 절반 넘게(${p1(CUM[15])}%)를 차지합니다.`,
    },
  },
  choose: { en: 'choose', ko: '고르기' },
  segTitle: { en: 'SHARE OF ESTIMATED REVENUE, % · TOP 4 SEGMENTS', ko: '추정 매출 비중, % · 상위 4개 구분' },
  top4: { en: 'top 4 together', ko: '상위 4개 합계' },
  superTitle: { en: 'AVERAGE REVENUE PER LISTING', ko: '매물당 평균 매출' },
  superhost: { en: 'Superhost', ko: '슈퍼호스트' },
  regular: { en: 'Regular', ko: '일반' },
  pAll: { en: 'p < 0.001 in all four segments', ko: '네 구분 모두 p < 0.001' },
  revTitle: { en: 'REVIEWS PER YEAR', ko: '연도별 리뷰 수' },
  y2020: { en: '2020 left out of the growth rates', ko: '2020년은 성장률 계산에서 뺌' },
  y2026: { en: '2026 covers only part of the year', ko: '2026년은 연중까지만' },
  lead: { en: 'Manhattan ahead from 2024', ko: '2024년부터 Manhattan이 앞섬' },
  unlTitle: { en: `UNLICENSED LISTINGS BY BOROUGH · ${UNL_TOTAL}`, ko: `자치구별 미등록 매물 · ${UNL_TOTAL}개` },
  hostTitle: { en: 'CUMULATIVE SHARE OF AT-RISK REVENUE, % · HOSTS RANKED BY REVENUE', ko: '위험 매출 누적 비중, % · 매출 순 호스트' },
  hostHandle: { en: 'Number of hosts', ko: '호스트 수' },
  cEmpty: { en: 'EMPTY REVENUE: LEFT OUT IN Q1, COUNTED AS 0 IN Q3 AND Q4', ko: '빈 매출: Q1은 뺌, Q3·Q4는 0으로 계산' },
  emptyElig: { en: 'eligible listings', ko: '등록 대상' },
  emptyUnl: { en: 'unlicensed', ko: '미등록' },
  cValues: { en: 'REVENUE VALUES', ko: '매출 값' },
  vEmpty: { en: 'no estimated revenue', ko: '추정 매출이 비어 있음' },
  vZero: { en: 'of those with a value are 0', ko: '값이 있는 매물 중 0' },
  vEarn: { en: 'of listings generated revenue', ko: '매출이 발생한 매물' },
  cScope: { en: 'COVERED: MINIMUM STAY UNDER 30 NIGHTS', ko: '다룬 범위: 최소 숙박 30박 미만' },
  rest: { en: `the other ${BODY.restPct}% or so: not covered`, ko: `나머지 약 ${BODY.restPct}%: 말하지 않음` },
  cThin: { en: 'THIN EVIDENCE', ko: '얇은 근거' },
  years: { en: `${BODY.years} years after COVID (2021–2025)`, ko: `코로나 후 ${BODY.years}개 연도(2021–2025)` },
  tiny: { en: 'Some segments have only 2 or 3 listings', ko: '일부 구분은 매물이 2개나 3개뿐' },
  cSnap: { en: 'ONE SNAPSHOT', ko: '한 시점의 스냅샷' },
  june: { en: 'June 2026', ko: '2026년 6월' },
  noScript: { en: 'The script that built the SQLite file is not in the repository', ko: 'SQLite 파일을 만든 스크립트는 레포에 없음' },
  cNotSaid: { en: 'NOT SAID', ko: '하지 않은 말' },
  notSaid: {
    en: ['Unlicensed is not proof of being unregistered', 'Contacting hosts is not evidence of registration', 'Becoming a Superhost is not shown to raise revenue', `Gini ${BODY.gini[0]} and ${BODY.gini[1]} are not comparable`],
    ko: ['미등록은 등록하지 않았다는 증명이 아님', '연락하면 등록이 이뤄진다는 근거가 아님', '슈퍼호스트가 되면 매출이 오른다는 뜻이 아님', `지니계수 ${BODY.gini[0]}와 ${BODY.gini[1]}은 비교할 수 없음`],
  },
  noRev: { en: `${BODY.noRevenue} hosts with no revenue`, ko: `매출이 0인 ${BODY.noRevenue}명` },
};
const times = (v: number, lang: Lang) => `${v.toFixed(1)}${lang === 'ko' ? '배' : 'x'}`; // 본문 표기: en "6.0x", ko "6.0배"
const pct = (v: number) => (v >= 100 ? '100' : p1(v));
const hostCaption = (n: number, lang: Lang) => (lang === 'ko'
  ? `상위 ${n}명: 위험 매출 ${BODY.risk}의 ${pct(CUM[n])}%`
  : `Top ${n} ${n === 1 ? 'host' : 'hosts'}: ${pct(CUM[n])}% of the ${BODY.risk} in at-risk revenue`);
const BIG: Record<Q, string> = { revenue: `${p1(TOP[3].cum)}%`, growth: `${p1(POST('Manhattan'))}%`, risk: `${p1(UNL[0].pct)}%`, hosts: `${p1(CUM[15])}%` };

// ---- 그리기 도우미(netflix.ts와 같은 모양) ----
const cap = (k: Kit, x: number, y: number, s: string, em: number, o: { anchor?: 'start' | 'middle' | 'end'; maxW?: number; w?: 400 | 700; ink?: 'ink' | 'ink2' } = {}) =>
  k.text(x, y, s, { size: 0.62 * em, lh: 0.62 * em * 1.3, font: 'mono', ink: o.ink ?? 'ink2', w: o.w, anchor: o.anchor, maxW: o.maxW, soft: true });
/** 조작 안내 꼬리표(점선 알약) */
const tag = (k: Kit, x: number, y: number, s: string, em: number) => {
  const size = 0.55 * em;
  const w = k.text(x + 0.5 * em, y, s.toUpperCase(), { size, font: 'mono', ink: 'ink2' }).w;
  k.rect(x, y - size * 1.15, w + em, size * 1.7, { ink: 'line', w: 1, dash: [3, 2], c: MARK });
  return w + em;
};
/** 좁은 종이(모바일): 옆에 두던 것을 아래로 내리고 줄을 나눈다 */
const narrow = (w: number, em: number) => w < 26 * em;
const asQ = (v: unknown): Q => (QS.includes(v as Q) ? (v as Q) : 'revenue');

/** 01장 권고 문단 뒤: 질문 넷의 타일(하나 선택), 타일마다 큰 숫자 하나. 누르면 그 질문의 한 줄 답. 바로 다음 문단("매출은 … 추정치입니다")과 같은 쪽에 놓인다(withNext) */
const TILE_H = 5.9;
const ANS = { size: 0.78, lh: 0.78 * 1.35 };
const ansLines = (w: number, em: number) => (narrow(w, em) ? 3 : 2);
const answers: PaperFigure = {
  id: 'answers',
  chapter: '01',
  at: 2,
  withNext: true,
  init: { q: 'revenue' },
  height: (w, em) => ((narrow(w, em) ? 2 : 1) * (TILE_H + 0.3) + 0.9 + ansLines(w, em) * ANS.lh) * em,
  draw({ k, x, y, w, em, lang, state }) {
    const cols = narrow(w, em) ? 2 : 4;
    const gap = 0.3 * em;
    const tw = (w - gap * (cols - 1)) / cols;
    const h = TILE_H * em;
    const sel = asQ(state.q);
    const regions: Region[] = QS.map((q, i) => {
      const tx = x + (i % cols) * (tw + gap);
      const ty = y + Math.floor(i / cols) * (h + gap);
      const on = q === sel;
      k.rect(tx, ty, tw, h, { ink: on ? 'ink' : 'line', w: on ? 1.5 : 1 }, on ? { ink: 'ink', c: MARK, a: 0.22 } : { ink: 'ink', a: 0.03 });
      cap(k, tx + 0.4 * em, ty + 1.0 * em, T.q[q][lang], em, { maxW: tw - 0.8 * em, ink: 'ink', w: on ? 700 : 400 });
      k.text(tx + 0.4 * em, ty + 3.75 * em, BIG[q], { size: 1.35 * em, font: 'mono', w: 700 });
      cap(k, tx + 0.4 * em, ty + 4.65 * em, T.unit[q][lang], em, { maxW: tw - 0.8 * em });
      if (q === 'growth') cap(k, tx + 0.4 * em, ty + 5.45 * em, `Brooklyn ${p1(POST('Brooklyn'))}%`, em, { maxW: tw - 0.8 * em });
      return { kind: 'press', key: 'q', value: q, on, label: T.q[q][lang], x: tx, y: ty, w: tw, h };
    });
    const ay = y + Math.ceil(QS.length / cols) * (h + gap) + 0.9 * em;
    k.text(x, ay, T.answer[sel][lang], { size: ANS.size * em, lh: ANS.lh * em, font: 'body', maxW: w, soft: true });
    return regions;
  },
  alt: (state, lang) => { const q = asQ(state.q); return `${T.q[q][lang]}: ${T.answer[q][lang]}`; },
};

/** 07장 "평균이고 … p < 0.001" 문단 뒤: 상위 4개 구분의 매출 비중 막대(하나 선택). 누르면 그 구분의 슈퍼호스트·일반 매물 평균 매출과 배수 */
const segRow = (w: number, em: number) => (narrow(w, em) ? 3.4 : 2.6); // 줄끼리 누르는 칸(44px)이 겹치지 않게 좁은 종이는 높인다
const asSeg = (v: unknown) => Math.max(0, Math.min(TOP.length - 1, Math.round(Number(v ?? 0)) || 0));
const segments: PaperFigure = {
  id: 'segments',
  chapter: '07',
  at: 2,
  init: { seg: '0' },
  height: (w, em) => (1.6 + TOP.length * segRow(w, em) + 1.9 + 5.4) * em,
  draw({ k, x, y, w, em, lang, state }) {
    const sel = asSeg(state.seg);
    const tw = cap(k, x, y + 0.9 * em, T.segTitle[lang], em).w;
    if (x + tw + 6.5 * em < x + w) tag(k, x + tw + 0.8 * em, y + 0.9 * em, T.choose[lang], em);
    const rh = segRow(w, em) * em;
    const max = Math.max(...TOP.map((s) => s.share));
    const regions: Region[] = TOP.map((s, i) => {
      const ry = y + 1.6 * em + i * rh;
      const on = i === sel;
      cap(k, x, ry + 0.9 * em, s.name, em, { ink: 'ink', w: on ? 700 : 400 });
      cap(k, x + w, ry + 0.9 * em, `${p1(s.share)}%`, em, { ink: 'ink', w: 700, anchor: 'end' });
      k.rect(x, ry + 1.25 * em, (s.share / max) * w, 0.8 * em, on ? { ink: 'ink', w: 1.5 } : undefined, on ? { ink: 'ink', c: MARK } : { ink: 'ink', a: 0.28 });
      return { kind: 'press', key: 'seg', value: String(i), on, label: s.name, x, y: ry, w, h: rh };
    });
    const y0 = y + 1.6 * em + TOP.length * rh;
    k.rect(x, y0 + 0.25 * em, w, 1, undefined, { ink: 'line' });
    const bw = k.text(x, y0 + 1.4 * em, `${p1(TOP[3].cum)}%`, { size: 0.95 * em, font: 'mono', w: 700 }).w;
    cap(k, x + bw + 0.5 * em, y0 + 1.4 * em, T.top4[lang], em);
    // 선택한 구분: 슈퍼호스트 대 일반
    const py = y0 + 1.9 * em;
    const s = SUPER[sel];
    k.rect(x, py, w, 5.2 * em, { ink: 'line', w: 1 });
    cap(k, x + 0.6 * em, py + 1.0 * em, `${TOP[sel].name} · ${T.superTitle[lang]}`, em, { ink: 'ink', w: 700 });
    const bx = x + 0.6 * em + 5.6 * em;
    const full = w - 1.2 * em - 5.6 * em - 4.5 * em - 5.5 * em;
    const top = Math.max(...SUPER.map((v) => v.sh));
    ([[T.superhost[lang], s.sh, true], [T.regular[lang], s.reg, false]] as [string, number, boolean][]).forEach(([label, v, hot], i) => {
      const ry = py + (1.75 + i * 1.2) * em;
      cap(k, x + 0.6 * em, ry + 0.62 * em, label, em, { ink: 'ink' });
      k.rect(bx, ry, (v / top) * full, 0.8 * em, hot ? { ink: 'ink', w: 1 } : undefined, hot ? { ink: 'ink', c: MARK } : { ink: 'ink', a: 0.28 });
      cap(k, bx + (v / top) * full + 0.4 * em, ry + 0.62 * em, usd(v), em, { ink: 'ink', w: 700 });
    });
    k.text(x + w - 0.6 * em, py + 3.3 * em, times(s.lift, lang), { size: 1.7 * em, font: 'mono', w: 700, anchor: 'end' });
    cap(k, x + 0.6 * em, py + 4.6 * em, T.pAll[lang], em);
    return regions;
  },
  alt: (state, lang) => { const i = asSeg(state.seg); const s = SUPER[i]; return `${TOP[i].name}: ${p1(TOP[i].share)}%. ${T.superTitle[lang]}: ${T.superhost[lang]} ${usd(s.sh)}, ${T.regular[lang]} ${usd(s.reg)} (${times(s.lift, lang)}). ${T.pAll[lang]}.`; },
};

/** 07장 성장 문단 뒤: Brooklyn(점선)·Manhattan(굵은 선) 연도별 리뷰 수. 2020(성장률에서 뺀 해)과 2026(연중까지)은 세로 띠, 2024년부터 Manhattan이 앞서는 지점 표시. 정적 */
const reviews: PaperFigure = {
  id: 'reviews',
  chapter: '07',
  at: 3,
  height: (_w, em) => 13.1 * em,
  draw({ k, x, y, w, em, lang }) {
    cap(k, x, y + 0.9 * em, T.revTitle[lang], em);
    // 범례
    const gy = y + 2.0 * em;
    k.line([[x, gy - 0.25 * em], [x + 1.6 * em, gy - 0.25 * em]], { ink: 'ink', w: 2.5 });
    const mw = cap(k, x + 1.9 * em, gy, 'Manhattan', em, { ink: 'ink' }).w;
    k.line([[x + 2.9 * em + mw, gy - 0.25 * em], [x + 4.5 * em + mw, gy - 0.25 * em]], { ink: 'ink', w: 1.5, dash: [4, 3] });
    cap(k, x + 4.8 * em + mw, gy, 'Brooklyn', em, { ink: 'ink' });
    const left = x + 3.4 * em;
    const top = y + 3.1 * em;
    const base = y + 9.7 * em;
    const y0 = TREND[0].y;
    const step = (x + w - left - 0.9 * em) / (TREND.length - 1);
    const X = (year: number) => left + 0.4 * em + (year - y0) * step;
    const Y = (v: number) => base - (v / 60000) * (base - top);
    for (const year of [2020, 2026]) k.rect(X(year) - step * 0.45, top, step * 0.9, base - top, undefined, { ink: 'ink', a: 0.08 });
    for (const v of [0, 20000, 40000, 60000]) { k.rect(left, Y(v), x + w - left, 1, undefined, { ink: 'ink', a: v ? 0.08 : 0.3 }); cap(k, left - 0.4 * em, Y(v) + 0.22 * em, num(v), em, { anchor: 'end' }); }
    for (const year of [2010, 2015, 2020, 2025]) cap(k, X(year), base + 1.05 * em, String(year), em, { anchor: 'middle' });
    cap(k, X(2020), base + 2.1 * em, T.y2020[lang], em, { anchor: 'middle' });
    cap(k, x + w, base + 3.0 * em, T.y2026[lang], em, { anchor: 'end' });
    k.line(TREND.map((r): Pt => [X(r.y), Y(r.bk)]), { ink: 'ink', w: 1.5, dash: [4, 3] });
    k.line(TREND.filter((r) => r.y >= 2024).map((r): Pt => [X(r.y), Y(r.mh)]), { ink: 'ink', w: 8, c: MARK, a: 0.6, cap: 'round' }); // 굵은 바탕 띠(검은 선 아래)
    k.line(TREND.map((r): Pt => [X(r.y), Y(r.mh)]), { ink: 'ink', w: 2.5 });
    // 2024: Manhattan이 앞서기 시작한 해
    const m = yr(2024);
    k.line([[X(2024), Y(m.mh)], [X(2024), gy + 0.3 * em]], { ink: 'ink', w: 1 });
    k.circle(X(2024), Y(m.mh), 0.28 * em, { ink: 'ink', w: 1.5 }, { ink: 'ink', c: MARK });
    cap(k, x + w, gy, T.lead[lang], em, { anchor: 'end', ink: 'ink', w: 700 }); // 범례 줄 오른쪽(선과 겹치지 않는 자리)
    return [];
  },
  alt: (_s, lang) => `${T.revTitle[lang]}, 2023 → 2024 → 2025: Brooklyn ${[2023, 2024, 2025].map((v) => num(yr(v).bk)).join(' → ')}, Manhattan ${[2023, 2024, 2025].map((v) => num(yr(v).mh)).join(' → ')}. ${T.lead[lang]}. ${T.y2020[lang]}. ${T.y2026[lang]}.`,
};

/** 07장 미등록 문단 뒤: 자치구별 미등록 매물 수 막대(Manhattan 강조). 정적 */
const unlicensed: PaperFigure = {
  id: 'unlicensed',
  chapter: '07',
  at: 4,
  height: (_w, em) => (1.5 + UNL.length * 1.35 + 0.3) * em,
  draw({ k, x, y, w, em, lang }) {
    cap(k, x, y + 0.9 * em, T.unlTitle[lang], em);
    const lw = 5.6 * em;
    const full = w - lw - 6.6 * em;
    UNL.forEach((r, i) => {
      const ry = y + (1.5 + i * 1.35) * em;
      const bw = Math.max(2, (r.n / UNL[0].n) * full);
      cap(k, x + lw - 0.4 * em, ry + 0.85 * em, r.borough, em, { anchor: 'end', ink: 'ink', w: i ? 400 : 700 });
      k.rect(x + lw, ry + 0.2 * em, bw, 0.85 * em, i ? undefined : { ink: 'ink', w: 1 }, i ? { ink: 'ink', a: 0.28 } : { ink: 'ink', c: MARK });
      cap(k, x + lw + bw + 0.4 * em, ry + 0.85 * em, `${r.n} (${p1(r.pct)}%)`, em, { ink: 'ink', w: 700 });
    });
    return [];
  },
  alt: (_s, lang) => `${T.unlTitle[lang]}: ${UNL.map((r) => `${r.borough} ${r.n} (${p1(r.pct)}%)`).join(', ')}.`,
};

/** 07장의 주인공(차트 자리): 매출 순 호스트의 누적 비중 곡선 + 끌 수 있는 세로선(1~77명, 15·35·77에 달라붙음). 77명에서 100에 닿고 104명까지 평평하다 */
const HOST = { min: 1, max: 77, step: 1, snaps: [15, 35, 77], marks: [15, 35, 77] };
const asN = (v: unknown) => Math.max(HOST.min, Math.min(HOST.max, Math.round(Number(v ?? 35)) || 35));
const hosts: PaperFigure = {
  id: 'hosts',
  chapter: '07',
  at: 'chart',
  withPrev: true, // 호스트 문단과 같은 쪽에
  init: { n: 35 },
  height: (_w, em) => 15.5 * em,
  draw({ k, x, y, w, em, lang, state, hint }) {
    const n = asN(state.n);
    const t = cap(k, x, y + 0.9 * em, T.hostTitle[lang], em, { maxW: w });
    tag(k, x, y + 1.3 * em + t.lines * 0.62 * em * 1.3, hint.drag, em);
    const left = x + 2.4 * em;
    const right = x + w - 0.5 * em;
    const top = y + 4.7 * em; // 그래프 위(세로선 손잡이·라벨 자리 포함)
    const base = y + 11.7 * em;
    const X = (i: number) => left + (i / BODY.hosts) * (right - left);
    const Y = (v: number) => base - (v / 100) * (base - top - 1.2 * em);
    k.rect(X(77), Y(100), X(BODY.hosts) - X(77), base - Y(100), undefined, { ink: 'ink', a: 0.07 }); // 매출이 0인 호스트 구간
    for (const v of [0, 100]) { k.rect(left, Y(v), right - left, 1, undefined, { ink: 'ink', a: v ? 0.08 : 0.3 }); cap(k, left - 0.4 * em, Y(v) + 0.22 * em, String(v), em, { anchor: 'end' }); }
    for (const i of [1, ...HOST.marks, BODY.hosts]) cap(k, X(i), base + 1.1 * em, String(i), em, { anchor: 'middle' });
    k.path([[[X(0), base], ...CUM.slice(0, n + 1).map((v, i): Pt => [X(i), Y(v)]), [X(n), base]]], undefined, { ink: 'ink', c: MARK, a: 0.3 }, { close: true });
    k.line(CUM.map((v, i): Pt => [X(i), Y(v)]), { ink: 'ink', w: 2.5 });
    for (const i of HOST.marks) {
      // 표시한 점: 축까지 점선을 내리고 값은 세로축에 적는다(점 옆에 적으면 좁은 종이에서 서로 겹친다)
      if (i < 77) { k.line([[left, Y(CUM[i])], [X(i), Y(CUM[i])], [X(i), base]], { ink: 'ink', w: 1, dash: [2, 3], a: 0.6 }); cap(k, left - 0.4 * em, Y(CUM[i]) + 0.22 * em, pct(CUM[i]), em, { anchor: 'end', ink: 'ink', w: 700 }); }
      k.circle(X(i), Y(CUM[i]), 0.24 * em, { ink: 'ink', w: 1.5 }, { ink: 'bg' });
    }
    cap(k, X(77) + 0.4 * em, Y(100) + 1.6 * em, T.noRev[lang], em, { maxW: X(BODY.hosts) - X(77) - 0.6 * em });
    // 세로선(끌기)
    const lx = X(n);
    k.rect(lx - 1.25, top, 2.5, base - top, undefined, { ink: 'ink', c: MARK });
    k.rect(lx - 0.7 * em, top - 0.45 * em, 1.4 * em, 0.9 * em, { ink: 'ink', w: 1 }, { ink: 'ink', c: MARK });
    const toRight = lx + 6 * em < x + w;
    k.text(lx + (toRight ? 0.95 : -0.95) * em, top + 0.28 * em, `${n} · ${pct(CUM[n])}%`, { size: 0.78 * em, font: 'mono', w: 700, anchor: toRight ? 'start' : 'end' });
    // 아래 한 줄
    const cy = y + 13.3 * em;
    k.rect(x, cy, w, 2.2 * em, { ink: 'line', w: 1 });
    cap(k, x + 0.6 * em, cy + 0.95 * em, hostCaption(n, lang), em, { maxW: w - 1.2 * em, ink: 'ink' });
    return [{ kind: 'drag', key: 'n', axis: 'x', min: HOST.min, max: HOST.max, step: HOST.step, snaps: HOST.snaps, value: n, valueText: hostCaption(n, lang), label: T.hostHandle[lang], x: X(HOST.min), y: top - 0.45 * em, w: X(HOST.max) - X(HOST.min), h: base - top + 0.45 * em }];
  },
  alt: (state, lang) => `${hostCaption(asN(state.n), lang)}. ${T.noRev[lang]}.`,
};

// ---- 08장: 한계를 칸 그림으로(두 칸씩 세 줄, 전부 정적). 값과 문장은 본문 08장에서만 ----
type Cell = { title: (l: Lang) => string; alt: (l: Lang) => string; draw(k: Kit, x: number, y: number, w: number, em: number, lang: Lang): void };
/** 두 칸 줄: 칸마다 위 선 + 작은 제목, 내용은 draw(칸 x, 제목 아래 y, 칸 폭) */
const row2 = (id: string, at: PaperFigure['at'], rowH: (w: number, em: number) => number, cells: Cell[]): PaperFigure => ({
  id,
  chapter: '08',
  at,
  height: (w, em) => rowH(w, em) * em,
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
const about = (v: number, lang: Lang) => (lang === 'ko' ? `약 ${v}%` : `about ${v}%`);

const limitsA = row2('limitsA', '1.2', () => 8.0, [
  { // 빈 매출 처리: Q3·Q4에서 0으로 센 매물(등록 대상 중, 미등록 중)
    title: (l) => T.cEmpty[l],
    alt: (l) => `${T.cEmpty[l]}: ${BODY.empty.eligible} / ${num(BODY.eligible)} ${T.emptyElig[l]}, ${BODY.empty.unlicensed} / ${UNL_TOTAL} ${T.emptyUnl[l]}.`,
    draw(k, x, y, w, em, lang) {
      ([[BODY.empty.eligible, BODY.eligible, T.emptyElig[lang]], [BODY.empty.unlicensed, UNL_TOTAL, T.emptyUnl[lang]]] as [number, number, string][]).forEach(([n, total, label], i) => {
        const ey = y + (0.5 + i * 2.3) * em;
        const nw = k.text(x, ey + 0.95 * em, `${num(n)} / ${num(total)}`, { size: 0.95 * em, font: 'mono', w: 700 }).w;
        cap(k, x + nw + 0.5 * em, ey + 0.95 * em, label, em);
        k.rect(x + 0.5, ey + 1.35 * em, w - 1, 0.55 * em, { ink: 'line', w: 1 });
        k.rect(x, ey + 1.35 * em, (n / total) * w, 0.55 * em, undefined, { ink: 'ink', c: MARK });
      });
    },
  },
  { // 매출 값의 구성: 본문에 있는 세 숫자만(다른 비율은 계산해 넣지 않는다)
    title: (l) => T.cValues[l],
    alt: (l) => `${T.cValues[l]}: ${BODY.emptyPct}% ${T.vEmpty[l]}, ${about(BODY.zeroPct, l)} ${T.vZero[l]}, ${about(BODY.earnPct, l)} ${T.vEarn[l]}.`,
    draw(k, x, y, w, em, lang) {
      [[`${BODY.emptyPct}%`, T.vEmpty[lang]], [about(BODY.zeroPct, lang), T.vZero[lang]], [about(BODY.earnPct, lang), T.vEarn[lang]]].forEach(([n, label], i) => {
        const ey = y + (0.5 + i * 2.0) * em;
        k.text(x, ey + 0.95 * em, n, { size: 0.95 * em, font: lang === 'ko' && i ? 'body' : 'mono', w: 700 });
        cap(k, x, ey + 1.75 * em, label, em, { maxW: w });
      });
    },
  },
]);
const limitsB = row2('limitsB', '5.3', () => 7.6, [
  { // 다룬 범위: 18.3% 대 나머지(막대 길이는 18.3 대 81.7, 라벨은 본문의 "약 82%")
    title: (l) => T.cScope[l],
    alt: (l) => `${T.cScope[l]}: ${BODY.scopePct}%. ${T.rest[l]}.`,
    draw(k, x, y, w, em, lang) {
      big(k, x, y + 2.3 * em, `${BODY.scopePct}%`, em);
      const a = (BODY.scopePct / 100) * w;
      k.rect(x, y + 3.0 * em, a, 0.9 * em, undefined, { ink: 'ink' });
      k.rect(x + a + 1.5, y + 3.0 * em + 0.5, w - a - 2, 0.9 * em - 1, { ink: 'line', w: 1 });
      cap(k, x + a + 0.4 * em, y + 4.9 * em, T.rest[lang], em, { maxW: w - a - 0.4 * em });
    },
  },
  { // 얇은 근거: 코로나 후 5개 연도(점 5개)의 p값, 매물이 2개·3개뿐인 구분
    title: (l) => T.cThin[l],
    alt: (l) => `${T.cThin[l]}: p = ${BODY.p}, ${T.years[l]}. ${T.tiny[l]}.`,
    draw(k, x, y, w, em, lang) {
      big(k, x, y + 2.0 * em, `p = ${BODY.p}`, em, 1.45);
      for (let i = 0; i < BODY.years; i++) k.circle(x + 0.4 * em + i * 1.25 * em, y + 2.9 * em, 0.34 * em, undefined, { ink: 'ink' });
      cap(k, x, y + 4.0 * em, T.years[lang], em, { maxW: w });
      body(k, x, y + 5.1 * em, T.tiny[lang], em, w);
    },
  },
]);
const limitsC = row2('limitsC', 'end', () => 11, [
  { // 한 시점, 재현 스크립트 없음(빈 네모)
    title: (l) => T.cSnap[l],
    alt: (l) => `${T.cSnap[l]}: ${T.june[l]}. ${T.noScript[l]}.`,
    draw(k, x, y, w, em, lang) {
      k.text(x, y + 2.0 * em, T.june[lang], { size: 1.45 * em, font: lang === 'ko' ? 'body' : 'mono', w: 700 });
      k.rect(x + 0.5, y + 3.5 * em - 0.62 * em, 0.7 * em, 0.7 * em, { ink: 'ink', w: 1 });
      body(k, x + 1.1 * em, y + 3.5 * em, T.noScript[lang], em, w - 1.1 * em, 0.72);
    },
  },
  { // 하지 않은 말: 빈 네모 넷
    title: (l) => T.cNotSaid[l],
    alt: (l) => `${T.cNotSaid[l]}: ${T.notSaid[l].join(', ')}.`,
    draw(k, x, y, w, em, lang) {
      let ty = y + 1.5 * em;
      for (const s of T.notSaid[lang]) {
        k.rect(x + 0.5, ty - 0.62 * em, 0.7 * em, 0.7 * em, { ink: 'ink', w: 1 });
        ty += body(k, x + 1.1 * em, ty, s, em, w - 1.1 * em, 0.72).lines * 0.72 * em * 1.35 + 0.25 * em;
      }
    },
  },
]);

export const airbnb: PaperFigure[] = [answers, segments, reviews, unlicensed, hosts, limitsA, limitsB, limitsC];
