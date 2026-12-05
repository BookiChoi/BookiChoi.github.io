// Airbnb NYC 결과 종이의 그림. 숫자는 src/data/airbnb-nyc/*.csv(분석 결과의 집계값만: 호스트·매물 ID, 제목 열 없음)와 본문(en.md·ko.md)에서만 온다.
//   q4_host_cumulative_share.csv = 매출 순으로 줄 세운 호스트의 순위(position)와 누적 비중뿐(호스트를 가리키는 값 없음)
// 표기는 본문을 따른다(소수 첫째 자리: 13.25 → 13.3, 51.27 → 51.3). 그림 안 라벨(새 문구)은 이 파일의 T에 영·한으로 둔다(본문 문장을 줄인 것만)
// 종이에는 종이 전용 짧은 글(airbnbCopy)과 큰 그림을 싣는다. 열릴 때의 움직임은 없다(종이는 조작할 때만 다시 그려진다)
import segCsv from '../../data/airbnb-nyc/q1_segment_revenue.csv?raw';
import superCsv from '../../data/airbnb-nyc/q1_superhost_effect.csv?raw';
import trendCsv from '../../data/airbnb-nyc/q2_borough_review_trend.csv?raw';
import growthCsv from '../../data/airbnb-nyc/q2_growth_rates.csv?raw';
import riskCsv from '../../data/airbnb-nyc/q3_license_risk_distribution.csv?raw';
import unlCsv from '../../data/airbnb-nyc/q3_unlicensed_by_borough.csv?raw';
import hostCsv from '../../data/airbnb-nyc/q4_host_cumulative_share.csv?raw';
import type { Kit, Pt } from '../blueprintKit';
import type { Region } from '../paperText';
import type { Lang, PaperCopy, PaperFigure } from './index';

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
/** 등록 대상 매물의 라이선스 상태별 수(자치구 합), 미등록 매물의 추정 매출(전체와 Manhattan, $M 한 자리) */
const risk = rows(riskCsv);
const LICENSE = (status: string) => risk.filter((r) => r.license_status === status).reduce((a, r) => a + +r.listing_count, 0);
const usdM = (v: number) => `$${(v / 1e6).toFixed(1)}M`;
const UNL_REV = { all: rows(unlCsv).reduce((a, r) => a + +r.total_revenue, 0), manhattan: +rows(unlCsv).find((r) => r.borough === 'Manhattan')!.total_revenue };
/** 매출 값이 있는 매물 수(18개 구분의 합) */
const VALUED = seg.reduce((a, r) => a + +r.listing_count, 0);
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

/** 성장률(연 %), p값, 유의 여부: 코로나 전(2010–2019)·후(2021–2025) */
const G = (period: 'Pre' | 'Post', b: string) => { const r = growth.find((x) => x.period.startsWith(period) && x.borough === b)!; return { pct: +r.annual_growth_pct, p: +r.p_value, sig: r.significant === 'True' }; };
const LIFT = { min: Math.min(...SUPER.map((s) => s.lift)), max: Math.max(...SUPER.map((s) => s.lift)) };

if (import.meta.env.DEV) {
  console.assert(p1(G('Pre', 'Brooklyn').pct) === '76.6' && p1(G('Pre', 'Manhattan').pct) === '71.9' && G('Pre', 'Brooklyn').sig && G('Pre', 'Manhattan').sig, 'airbnb figures: 코로나 전 성장률이 본문과 다름');
  console.assert(G('Post', 'Manhattan').p.toFixed(3) === '0.041' && G('Post', 'Brooklyn').p.toFixed(3) === '0.583' && G('Post', 'Manhattan').sig && !G('Post', 'Brooklyn').sig, 'airbnb figures: 코로나 후 p값이 본문과 다름');
  console.assert(VALUED === 21515 && LICENSE('Exempt') === 2905 && LICENSE('Licensed') === 2268 && LICENSE('Unlicensed') === UNL_TOTAL && LICENSE('Exempt') + LICENSE('Licensed') + UNL_TOTAL === BODY.eligible, 'airbnb figures: 매출 값이 있는 매물·라이선스 상태별 수가 본문과 다름', VALUED, LICENSE('Exempt'), LICENSE('Licensed'));
  console.assert(usdM(UNL_REV.all) === BODY.risk && usdM(UNL_REV.manhattan) === '$5.7M' && UNL.slice(1).map((r) => p1(r.pct)).join() === '6.8,5.2,2.2', 'airbnb figures: 미등록 매출·자치구 비중이 본문과 다름', UNL_REV);
  console.assert(LIFT.min.toFixed(1) === '2.8' && LIFT.max.toFixed(1) === '6.0', 'airbnb figures: 슈퍼호스트 배수 범위가 본문과 다름', LIFT);
}

// ---- 종이 전용 짧은 글(01·07·08장): 본문(en.md·ko.md) 문장을 줄인 것만, 새 숫자 없이. 그림에 나오는 숫자는 글에서 뺐다. 본문을 고치면 여기도 같이.
// 그림의 at은 이 블록 순서를 센다(01장 첫 문단 뒤, 07장 문단마다 뒤, 08장 문단 뒤). 줄인 사실은 그림의 칩·눌러서 나오는 한 줄과 청사진 탭에 있다 ----
export const airbnbCopy: Record<Lang, PaperCopy> = {
  en: {
    '01': ['Revenue is concentrated in a few segments and a few hosts. That held for two of the four questions (Q1 and Q4).', 'Revenue is an estimate for the last 365 days. Chapter 08 covers the limits.'],
    '07': [
      '**Revenue is concentrated in a few segments.** Superhost listings earned more on average in all 4.',
      '**Manhattan has led growth since 2024.** Review counts are a proxy for demand.',
      '**The hosts to contact first are few.** Unlicensed listings are few, and most are in Manhattan.',
    ],
    '08': ['Revenue is an estimate, not actual payouts. It is a snapshot from one point in June 2026.'],
  },
  ko: {
    '01': ['매출은 소수의 자치구·숙소 유형과 소수의 호스트에 몰려 있었습니다. 네 질문 중 둘(Q1, Q4)에서 그랬습니다.', '매출은 데이터에 들어 있는 최근 365일 추정치입니다. 한계는 08장에 적었습니다.'],
    '07': [
      '**매출은 소수의 구분에 몰려 있습니다.** 상위 4개 구분 모두에서 슈퍼호스트 매물의 평균 매출이 더 높았습니다.',
      '**성장은 2024년부터 Manhattan이 앞섭니다.** 리뷰 수는 수요의 대리 지표입니다.',
      '**먼저 접촉할 호스트는 소수입니다.** 미등록 매물은 적고, 대부분 Manhattan에 있습니다.',
    ],
    '08': ['매출은 추정치이고 실제 정산액이 아닙니다. 2026년 6월 한 시점의 스냅샷입니다.'],
  },
};

// ---- 문구(새 라벨, 영·한). 본문 문장을 줄인 것만 ----
type Q = 'revenue' | 'growth' | 'risk' | 'hosts';
const QS: Q[] = ['revenue', 'growth', 'risk', 'hosts'];
type Lim = 'unlicensed' | 'estimate' | 'empty' | 'scope' | 'advice' | 'superhost' | 'thin' | 'snapshot';
const LIMS: Lim[] = ['unlicensed', 'estimate', 'empty', 'scope', 'advice', 'superhost', 'thin', 'snapshot'];
const T = {
  choose: { en: 'choose', ko: '고르기' },
  /** 01장 칩: 위 줄 = 질문(줄인 이름), 아래 줄 = 큰 숫자가 가리키는 대상 */
  chip: {
    revenue: { en: ['Revenue', 'top 4 segments'], ko: ['매출', '상위 4개 구분'] },
    growth: { en: ['Growth', 'Manhattan, a year'], ko: ['성장', 'Manhattan, 연'] },
    risk: { en: ['Regulatory risk', 'in Manhattan'], ko: ['규제 위험', 'Manhattan 비중'] },
    hosts: { en: ['First contact', 'top 15 hosts'], ko: ['먼저 접촉', '상위 15명'] },
  },
  /** 큰 숫자 바로 아래: 그 숫자가 무엇인지 */
  heroLabel: {
    revenue: { en: `of the estimated ${BODY.revenue} · top 4 of ${BODY.segments} segments`, ko: `전체 추정 매출 ${BODY.revenue} 중 · ${BODY.segments}개 구분 가운데 상위 4개` },
    growth: { en: 'a year in Manhattan · after COVID (2021–2025)', ko: 'Manhattan의 연 성장률 · 코로나 후(2021–2025)' },
    risk: { en: `of the ${UNL_TOTAL} unlicensed listings · in Manhattan`, ko: `미등록 ${UNL_TOTAL}개 중 · Manhattan` },
    hosts: { en: `of the ${BODY.risk} in at-risk revenue · 15 of ${BODY.hosts} hosts`, ko: `위험 매출 ${BODY.risk} 중 · 위험 호스트 ${BODY.hosts}명 중 15명` },
  },
  /** 그 아래 한 줄: 큰 숫자를 되풀이하지 않고 같은 불릿의 나머지를 */
  heroLine: {
    revenue: { en: `Superhost listings there averaged ${LIFT.min.toFixed(1)} to ${LIFT.max.toFixed(1)} times regular listings.`, ko: `이 4개에서 슈퍼호스트 매물의 평균 매출은 일반 매물의 ${LIFT.min.toFixed(1)}배에서 ${LIFT.max.toFixed(1)}배였습니다.` },
    growth: { en: `Brooklyn's ${p1(POST('Brooklyn'))}% a year was not significant.`, ko: `Brooklyn은 연 ${p1(POST('Brooklyn'))}%로 유의하지 않았습니다.` },
    risk: { en: `Eligible listings are ${BODY.scopePct}% of all listings.`, ko: `등록 대상 매물은 전체의 ${BODY.scopePct}%입니다.` },
    hosts: { en: `35 hosts account for 80%. 77 of the ${BODY.hosts} have revenue.`, ko: `35명이 80%를 차지합니다. ${BODY.hosts}명 중 매출이 있는 호스트는 77명입니다.` },
  },
  advice: { en: 'NOTEBOOK RECOMMENDATION · START WITH ROUGHLY THE TOP 35 HOSTS', ko: '노트북의 권고 · 상위 약 35명부터' },
  segLabel: { en: `of the total ${BODY.revenue} · top 4 of ${BODY.segments} segments`, ko: `전체 ${BODY.revenue} 중 · ${BODY.segments}개 구분 가운데 상위 4개` },
  segBase: { en: `${num(VALUED)} listings with a revenue value`, ko: `매출 값이 있는 매물 ${num(VALUED)}개` },
  superTitle: { en: 'AVERAGE REVENUE PER LISTING', ko: '매물당 평균 매출' },
  superhost: { en: 'Superhost', ko: '슈퍼호스트' },
  regular: { en: 'Regular', ko: '일반' },
  pAll: { en: 'p < 0.001 in all four segments', ko: '네 구분 모두 p < 0.001' },
  revTitle: { en: 'REVIEWS PER YEAR', ko: '연도별 리뷰 수' },
  after: { en: 'a year after COVID (2021–2025)', ko: '코로나 후(2021–2025) 연 성장률' },
  sig: { en: 'significant', ko: '유의함' },
  notSig: { en: 'not significant', ko: '유의하지 않음' },
  before: { en: 'before COVID (2010–2019)', ko: '코로나 전(2010–2019)' },
  aYear: { en: 'a year', ko: '연' },
  y2020: { en: '2020 left out of the growth rates', ko: '2020년은 성장률 계산에서 뺌' },
  y2026: { en: '2026 covers only part of the year', ko: '2026년은 연중까지만' },
  lead: { en: 'Manhattan ahead from 2024', ko: '2024년부터 Manhattan이 앞섬' },
  hostTitle: { en: 'CUMULATIVE SHARE OF AT-RISK REVENUE, % · HOSTS RANKED BY REVENUE', ko: '위험 매출 누적 비중, % · 매출 순 호스트' },
  hostHandle: { en: 'Number of hosts', ko: '호스트 수' },
  hostsWord: { en: 'hosts', ko: '명' },
  ofRisk: { en: `of the ${BODY.risk} at risk`, ko: `위험 매출 ${BODY.risk} 중` },
  noRev: { en: `${BODY.noRevenue} hosts with no revenue`, ko: `매출이 0인 ${BODY.noRevenue}명` },
  unlTitle: { en: `UNLICENSED LISTINGS BY BOROUGH · ${UNL_TOTAL}`, ko: `자치구별 미등록 매물 · ${UNL_TOTAL}개` },
  /** 07장 미등록 문단을 줄인 두 줄(본문의 수와 금액 그대로) */
  license: { en: `Of ${num(BODY.eligible)} eligible: ${num(LICENSE('Exempt'))} exempt · ${num(LICENSE('Licensed'))} licensed · ${UNL_TOTAL} unlicensed`, ko: `등록 대상 ${num(BODY.eligible)}개: 면제 ${num(LICENSE('Exempt'))} · 등록 ${num(LICENSE('Licensed'))} · 미등록 ${UNL_TOTAL}` },
  unlRev: { en: `Unlicensed revenue ${usdM(UNL_REV.all)}, ${usdM(UNL_REV.manhattan)} of it in Manhattan: a small part of ${BODY.revenue}`, ko: `미등록 매출 ${usdM(UNL_REV.all)}, 그중 Manhattan ${usdM(UNL_REV.manhattan)}: 전체 ${BODY.revenue}에 견주면 작은 부분` },
  notProof: { en: ['NOT', 'PROOF'], ko: ['증명이', '아님'] },
  /** 08장 작은 칸: 이름(명사)과 눌러서 나오는 한 줄(본문 08장 문장) */
  lim: {
    unlicensed: { en: ['Unlicensed', 'Unlicensed means the license number field is empty. It does not prove the listing is unregistered.'], ko: ['미등록', '미등록은 등록 번호 칸이 비어 있다는 뜻입니다. 실제로 등록하지 않았다는 증명은 아닙니다.'] },
    estimate: { en: ['Estimate', 'Revenue is an estimate included in the data, not actual payouts.'], ko: ['추정치', '매출은 데이터에 들어 있는 추정치이고 실제 정산액이 아닙니다.'] },
    empty: { en: ['Empty revenue', `Q1 excluded listings with empty revenue. Q3 and Q4 counted them as 0.`], ko: ['빈 매출', 'Q1은 매출이 빈 매물을 뺐고, Q3와 Q4는 0으로 계산했습니다.'] },
    scope: { en: [`${BODY.scopePct}%`, `Only listings with a minimum stay under 30 nights are covered. Nothing is said about the other ${BODY.restPct}% or so.`], ko: [`${BODY.scopePct}%`, `최소 숙박 30박 미만인 매물만 다룹니다. 나머지 약 ${BODY.restPct}%에 대해서는 말하지 않습니다.`] },
    advice: { en: ['Recommendation', 'No evidence that contacting hosts leads to registration.'], ko: ['권고', '연락하면 등록이 이뤄진다는 근거는 아닙니다.'] },
    superhost: { en: ['Superhost', 'It does not mean that becoming a Superhost raises revenue.'], ko: ['슈퍼호스트', '슈퍼호스트가 되면 매출이 오른다는 뜻은 아닙니다.'] },
    thin: { en: [`p = ${BODY.p}`, `The post-COVID period has ${BODY.years} years, so this is thin evidence.`], ko: [`p = ${BODY.p}`, `코로나 후 구간은 ${BODY.years}개 연도라서 얇은 근거입니다.`] },
    snapshot: { en: ['Snapshot', 'It is a snapshot from one point in June 2026.'], ko: ['스냅샷', '2026년 6월 한 시점의 스냅샷입니다.'] },
  },
};
const BIG: Record<Q, string> = { revenue: `${p1(TOP[3].cum)}%`, growth: `${p1(POST('Manhattan'))}%`, risk: `${p1(UNL[0].pct)}%`, hosts: `${p1(CUM[15])}%` };
const times = (v: number, lang: Lang) => `${v.toFixed(1)}${lang === 'ko' ? '배' : 'x'}`; // 본문 표기: en "6.0x", ko "6.0배"
const pct = (v: number) => (v >= 100 ? '100' : p1(v));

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
/** 누르는 칩(칸): 고른 것은 잉크 테두리 + 강조색 바탕 */
const chipBox = (k: Kit, x: number, y: number, w: number, h: number, on: boolean) => k.rect(x, y, w, h, { ink: on ? 'ink' : 'line', w: on ? 1.5 : 1 }, on ? { ink: 'ink', c: MARK, a: 0.25 } : { ink: 'ink', a: 0.03 });
const asQ = (v: unknown): Q => (QS.includes(v as Q) ? (v as Q) : 'revenue');

/** 01장: 큰 숫자 하나 + 선택 칩 넷(누르면 큰 숫자와 그 아래 두 줄이 바뀐다). 아래에 노트북의 권고 한 줄. 다음 문단(추정치 문장)과 같은 쪽에(withNext) */
/** 종이의 주인공 글자 크기(em)와 그 글자가 차지하는 높이: 세 프로젝트가 같은 단계를 쓴다(CLAUDE.md 상세 페이지 디자인 규칙) */
const HERO = 5.5;
const HERO_UP = 5.0;
const heroChips = (w: number, em: number) => (narrow(w, em) ? 2 * 3.5 : 2.9) * em + 0.3 * em;
const hero: PaperFigure = {
  id: 'hero',
  chapter: '01',
  at: 0,
  withNext: true,
  init: { q: 'revenue' },
  height: (w, em) => heroChips(w, em) + HERO_UP * em + (narrow(w, em) ? 9.4 : 8.0) * em,
  draw({ k, x, y, w, em, lang, state }) {
    const n = narrow(w, em);
    const cols = n ? 2 : 4;
    const gap = 0.3 * em;
    const tw = (w - gap * (cols - 1)) / cols;
    const sel = asQ(state.q);
    const regions: Region[] = QS.map((q, i) => {
      const tx = x + (i % cols) * (tw + gap);
      const ty = y + Math.floor(i / cols) * (n ? 3.5 : 2.9) * em;
      const on = q === sel;
      chipBox(k, tx, ty, tw, 2.6 * em, on);
      cap(k, tx + 0.4 * em, ty + 1.05 * em, T.chip[q][lang][0], em, { ink: 'ink', w: 700 });
      cap(k, tx + 0.4 * em, ty + 1.95 * em, T.chip[q][lang][1], em, { ink: on ? 'ink' : 'ink2' });
      return { kind: 'press', key: 'q', value: q, on, label: T.chip[q][lang].join(', '), x: tx, y: ty, w: tw, h: 2.6 * em };
    });
    const by = y + heroChips(w, em) + HERO_UP * em;
    const bw = k.text(x - 0.012 * w, by, BIG[sel], { size: HERO * em, font: 'mono', w: 700 }).w;
    k.rect(x, by + 0.45 * em, bw - 0.02 * w, 0.32 * em, undefined, { ink: 'ink', c: MARK });
    const l = k.text(x, by + 2.1 * em, T.heroLabel[sel][lang], { size: 0.8 * em, lh: 0.8 * em * 1.3, font: 'mono', w: 700, maxW: w, soft: true });
    k.text(x, by + 2.1 * em + l.lines * 0.8 * em * 1.3 + 0.5 * em, T.heroLine[sel][lang], { size: 0.8 * em, lh: 0.8 * em * 1.35, font: 'body', ink: 'ink2', maxW: w, soft: true });
    const fy = y + heroChips(w, em) + HERO_UP * em + (n ? 9.4 : 8.0) * em;
    k.rect(x, fy - (n ? 2.6 : 1.8) * em, w, 1, undefined, { ink: 'line' });
    cap(k, x, fy - (n ? 1.6 : 0.8) * em, T.advice[lang], em, { maxW: w });
    return regions;
  },
  alt: (state, lang) => { const q = asQ(state.q); return `${T.chip[q][lang][0]}: ${BIG[q]} ${T.heroLabel[q][lang]}. ${T.heroLine[q][lang]} ${T.advice[lang]}.`; },
};

/** 07장 첫 쪽: 큰 "84.2%" + 상위 4개 구분의 매출 비중 막대(하나 선택) + 고른 구분의 슈퍼호스트·일반 매물 평균 매출과 배수 */
const segRow = (w: number, em: number) => (narrow(w, em) ? 3.4 : 3.9) * em; // 좁은 종이는 누르는 줄을 44px로
const segTop = (w: number, em: number) => (narrow(w, em) ? 6.0 : HERO_UP + 3.8) * em;
const segPanel = (w: number, em: number) => (narrow(w, em) ? 4.2 : 5.2) * em;
const asSeg = (v: unknown) => Math.max(0, Math.min(TOP.length - 1, Math.round(Number(v ?? 0)) || 0));
const segments: PaperFigure = {
  id: 'segments',
  chapter: '07',
  at: 0,
  init: { seg: '0' },
  height: (w, em) => segTop(w, em) + TOP.length * segRow(w, em) + 0.6 * em + segPanel(w, em) + 0.2 * em,
  draw({ k, x, y, w, em, lang, state }) {
    const n = narrow(w, em);
    const sel = asSeg(state.seg);
    // 큰 숫자: 넓은 종이는 위에 크게 + 아래 라벨, 좁은 종이는 숫자 옆에 라벨
    const size = (n ? 5.0 : HERO) * em;
    const by = y + (n ? 4.6 : HERO_UP) * em;
    const bw = k.text(x - 0.01 * w, by, `${p1(TOP[3].cum)}%`, { size, font: 'mono', w: 700 }).w;
    k.rect(x, by + 0.4 * em, bw - 0.02 * w, 0.3 * em, undefined, { ink: 'ink', c: MARK });
    if (n) cap(k, x + bw + 0.5 * em, by - size * 0.62, `${T.segLabel[lang]} · ${T.segBase[lang]}`, em, { ink: 'ink', w: 700, maxW: w - bw - 0.5 * em });
    else { cap(k, x, by + 1.7 * em, T.segLabel[lang], em, { ink: 'ink', w: 700 }); cap(k, x, by + 2.6 * em, T.segBase[lang], em, { maxW: w }); /* 두 줄 라벨: 옆에 두면 종이 오른쪽으로 넘친다 */ tag(k, x + w - 5.2 * em, y + 0.9 * em, T.choose[lang], em); }
    const rh = segRow(w, em);
    const y0 = y + segTop(w, em);
    const max = Math.max(...TOP.map((s) => s.share));
    const regions: Region[] = TOP.map((s, i) => {
      const ry = y0 + i * rh;
      const on = i === sel;
      cap(k, x, ry + 0.9 * em, s.name, em, { ink: 'ink', w: on ? 700 : 400 });
      cap(k, x + w, ry + 0.9 * em, `${p1(s.share)}%`, em, { ink: 'ink', w: 700, anchor: 'end' });
      k.rect(x, ry + 1.25 * em, (s.share / max) * w, (n ? 0.8 : 1.8) * em, on ? { ink: 'ink', w: 1.5 } : undefined, on ? { ink: 'ink', c: MARK } : { ink: 'ink', a: 0.28 });
      return { kind: 'press', key: 'seg', value: String(i), on, label: s.name, x, y: ry, w, h: rh };
    });
    // 고른 구분: 슈퍼호스트 대 일반
    const py = y0 + TOP.length * rh + 0.6 * em;
    const s = SUPER[sel];
    k.rect(x, py, w, segPanel(w, em), { ink: 'line', w: 1 });
    cap(k, x + 0.6 * em, py + 1.0 * em, n ? T.superTitle[lang] : `${TOP[sel].name} · ${T.superTitle[lang]}`, em, { ink: 'ink', w: 700 });
    if (n) {
      cap(k, x + 0.6 * em, py + 2.2 * em, `${T.superhost[lang]} ${usd(s.sh)}`, em, { ink: 'ink', w: 700 });
      cap(k, x + 0.6 * em, py + 3.1 * em, `${T.regular[lang]} ${usd(s.reg)}`, em, { ink: 'ink' });
      cap(k, x + w - 0.6 * em, py + 3.7 * em, T.pAll[lang], em, { anchor: 'end' });
      k.text(x + w - 0.6 * em, py + 2.7 * em, times(s.lift, lang), { size: 1.6 * em, font: 'mono', w: 700, anchor: 'end' });
    } else {
      const bx = x + 6.2 * em;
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
    }
    return regions;
  },
  alt: (state, lang) => { const i = asSeg(state.seg); const s = SUPER[i]; return `${p1(TOP[3].cum)}% ${T.segLabel[lang]}. ${T.segBase[lang]}. ${TOP[i].name}: ${p1(TOP[i].share)}%. ${T.superTitle[lang]}: ${T.superhost[lang]} ${usd(s.sh)}, ${T.regular[lang]} ${usd(s.reg)} (${times(s.lift, lang)}). ${T.pAll[lang]}.`; },
};

/** 07장 둘째 쪽: 자치구(하나 선택)의 코로나 후 성장률 + 큰 꺾은선(고른 자치구가 굵은 선). 2020(성장률에서 뺀 해)·2026(연중까지)은 세로 띠, 2024년부터 Manhattan이 앞서는 지점 표시 */
type B = 'Manhattan' | 'Brooklyn';
const BS: B[] = ['Manhattan', 'Brooklyn'];
const asB = (v: unknown): B => (v === 'Brooklyn' ? 'Brooklyn' : 'Manhattan');
const revChip = (w: number, em: number) => (narrow(w, em) ? 3.4 : 2.8) * em;
const revNum = (w: number, em: number) => (narrow(w, em) ? 3.2 : 4.2) * em;
const revChart = (w: number, em: number) => (narrow(w, em) ? 0.45 : 0.74) * w;
const growthAlt = (b: B, lang: Lang) => { const g = G('Post', b); return `${b}: ${p1(g.pct)}% ${T.after[lang]}, p = ${g.p.toFixed(3)}, ${(g.sig ? T.sig : T.notSig)[lang]}. ${T.before[lang]} ${p1(G('Pre', b).pct)}% ${T.aYear[lang]}. 2023 → 2024 → 2025: ${[2023, 2024, 2025].map((v) => num(b === 'Manhattan' ? yr(v).mh : yr(v).bk)).join(' → ')}.`; };
const reviews: PaperFigure = {
  id: 'reviews',
  chapter: '07',
  at: 1,
  withPrev: true,
  init: { borough: 'Manhattan' },
  height: (w, em) => revChip(w, em) + revNum(w, em) + 2.2 * em + revChart(w, em) + (narrow(w, em) ? 4.4 : 3.5) * em,
  draw({ k, x, y, w, em, lang, state }) {
    const sel = asB(state.borough);
    const ch = revChip(w, em);
    const cw = 6.6 * em;
    const regions: Region[] = BS.map((b, i) => {
      const on = b === sel;
      chipBox(k, x + i * (cw + 0.3 * em), y, cw, ch, on);
      const cx = x + i * (cw + 0.3 * em);
      cap(k, cx + cw / 2, y + ch / 2 + 0.05 * em, b, em, { ink: 'ink', w: on ? 700 : 400, anchor: 'middle' });
      k.line([[cx + cw * 0.3, y + ch - 0.5 * em], [cx + cw * 0.7, y + ch - 0.5 * em]], on ? { ink: 'ink', w: 2.8 } : { ink: 'ink', w: 1.5, dash: [4, 3] }); // 칩 안의 선 표본이 범례
      return { kind: 'press', key: 'borough', value: b, on, label: b, x: x + i * (cw + 0.3 * em), y, w: cw, h: ch };
    });
    if (!narrow(w, em)) tag(k, x + 2 * cw + 1.0 * em, y + ch / 2 + 0.22 * em, T.choose[lang], em);
    // 고른 자치구의 성장률(코로나 후)과 옆 세 줄
    const g = G('Post', sel);
    const size = revNum(w, em);
    const ny = y + ch + size * 0.95 + 0.3 * em;
    const nw = k.text(x - 0.01 * w, ny, `${p1(g.pct)}%`, { size, font: 'mono', w: 700 }).w;
    k.rect(x, ny + 0.35 * em, nw - 0.02 * w, 0.26 * em, undefined, { ink: 'ink', c: MARK });
    const lx = x + nw + 0.6 * em;
    cap(k, lx, ny - 1.9 * em, T.after[lang], em, { ink: 'ink', w: 700 });
    cap(k, lx, ny - 1.0 * em, `p = ${g.p.toFixed(3)} · ${(g.sig ? T.sig : T.notSig)[lang]}`, em, { ink: 'ink' });
    cap(k, lx, ny - 0.1 * em, `${T.before[lang]} ${p1(G('Pre', sel).pct)}%`, em);
    // 꺾은선
    const left = x + 3.4 * em;
    const top = y + ch + size + 2.2 * em;
    const base = top + revChart(w, em);
    const y0 = TREND[0].y;
    const step = (x + w - left - 0.9 * em) / (TREND.length - 1);
    const X = (year: number) => left + 0.4 * em + (year - y0) * step;
    const Y = (v: number) => base - (v / 60000) * (base - top);
    cap(k, left, top - 0.6 * em, T.revTitle[lang], em);
    const three = `2023 → 2024 → 2025: ${[2023, 2024, 2025].map((v) => num(sel === 'Manhattan' ? yr(v).mh : yr(v).bk)).join(' → ')}`; // 고른 자치구의 세 해(본문 07장)
    if (narrow(w, em)) cap(k, x + w, base + 3.9 * em, three, em, { anchor: 'end', ink: 'ink', w: 700 }); else cap(k, x + w, top - 0.6 * em, three, em, { anchor: 'end', ink: 'ink', w: 700 });
    for (const year of [2020, 2026]) k.rect(X(year) - step * 0.45, top, step * 0.9, base - top, undefined, { ink: 'ink', a: 0.08 });
    for (const v of [0, 20000, 40000, 60000]) { k.rect(left, Y(v), x + w - left, 1, undefined, { ink: 'ink', a: v ? 0.08 : 0.3 }); cap(k, left - 0.4 * em, Y(v) + 0.22 * em, num(v), em, { anchor: 'end' }); }
    for (const year of [2010, 2015, 2020, 2025]) cap(k, X(year), base + 1.05 * em, String(year), em, { anchor: 'middle' });
    cap(k, X(2020), base + 2.1 * em, T.y2020[lang], em, { anchor: 'middle' });
    cap(k, x + w, base + 3.0 * em, T.y2026[lang], em, { anchor: 'end' });
    const pts = (b: B) => TREND.map((r): Pt => [X(r.y), Y(b === 'Manhattan' ? r.mh : r.bk)]);
    const other: B = sel === 'Manhattan' ? 'Brooklyn' : 'Manhattan';
    k.line(pts(other), { ink: 'ink', w: 1.5, dash: [4, 3] });
    k.line(pts(sel), { ink: 'ink', w: 9, c: MARK, a: 0.55, cap: 'round' }); // 굵은 바탕 띠(검은 선 아래)
    k.line(pts(sel), { ink: 'ink', w: 2.8 });
    // 2024: Manhattan이 앞서기 시작한 해
    const m = yr(2024);
    k.line([[X(2024), Y(m.mh)], [X(2024), base - 1.5 * em]], { ink: 'ink', w: 1 });
    k.circle(X(2024), Y(m.mh), 0.3 * em, { ink: 'ink', w: 1.5 }, { ink: 'ink', c: MARK });
    cap(k, X(2024) + 0.4 * em, base - 0.6 * em, T.lead[lang], em, { anchor: 'end', ink: 'ink', w: 700 });
    return regions;
  },
  alt: (state, lang) => `${growthAlt(asB(state.borough), lang)} ${T.lead[lang]}. ${T.y2020[lang]}. ${T.y2026[lang]}.`,
};

/** 07장 셋째 쪽(장의 주인공): 매출 순 호스트의 누적 비중 곡선 + 끌 수 있는 세로선(1~77명, 15·35·77에 달라붙음)과 큰 읽기 값. 아래에 작은 미등록 막대 */
const HOST = { min: 1, max: 77, step: 1, snaps: [15, 35, 77], marks: [15, 35, 77] };
const asN = (v: unknown) => Math.max(HOST.min, Math.min(HOST.max, Math.round(Number(v ?? 35)) || 35));
const hostRead = (w: number, em: number) => (narrow(w, em) ? 6.6 : 7.4) * em;
const hostChart = (w: number, em: number) => (narrow(w, em) ? 0.3 : 0.6) * w;
const hostFoot = (w: number, em: number) => (narrow(w, em) ? 10.0 : 7.3) * em; // 그래프 아래: 눈금, 미등록 막대, 작은 줄들
const hostCaption = (n: number, lang: Lang) => (lang === 'ko'
  ? `상위 ${n}명: 위험 매출 ${BODY.risk}의 ${pct(CUM[n])}%`
  : `Top ${n} ${n === 1 ? 'host' : 'hosts'}: ${pct(CUM[n])}% of the ${BODY.risk} in at-risk revenue`);
const hosts: PaperFigure = {
  id: 'hosts',
  chapter: '07',
  at: 2,
  withPrev: true,
  init: { n: 35 },
  height: (w, em) => hostRead(w, em) + 1.7 * em + hostChart(w, em) + hostFoot(w, em),
  draw({ k, x, y, w, em, lang, state, hint }) {
    const n = asN(state.n);
    const t = cap(k, x, y + 0.9 * em, T.hostTitle[lang], em, { maxW: w });
    tag(k, x, y + 1.3 * em + t.lines * 0.62 * em * 1.3, hint.drag, em);
    // 큰 읽기 값: 호스트 수 → 누적 비중
    const ry = y + hostRead(w, em);
    const size = (narrow(w, em) ? 3.0 : 3.8) * em;
    const a = k.text(x + w, ry, `${pct(CUM[n])}%`, { size, font: 'mono', w: 700, anchor: 'end' }).w;
    const b = cap(k, x + w - a - 0.6 * em, ry, T.ofRisk[lang], em, { anchor: 'end' }).w;
    const c = cap(k, x + w - a - b - 1.2 * em, ry, T.hostsWord[lang], em, { anchor: 'end', ink: 'ink', w: 700 }).w;
    k.text(x + w - a - b - c - 1.5 * em, ry, String(n), { size: size * 0.62, font: 'mono', w: 700, anchor: 'end' });
    k.rect(x + w - a + 0.02 * w, ry + 0.35 * em, a - 0.02 * w, 0.26 * em, undefined, { ink: 'ink', c: MARK });
    const left = x + 2.4 * em;
    const right = x + w - 0.5 * em;
    const top = ry + 1.7 * em; // 그래프 위(세로선 손잡이 자리 포함)
    const base = top + hostChart(w, em);
    const X = (i: number) => left + (i / BODY.hosts) * (right - left);
    const Y = (v: number) => base - (v / 100) * (base - top - 1.2 * em);
    k.rect(X(77), Y(100), X(BODY.hosts) - X(77), base - Y(100), undefined, { ink: 'ink', a: 0.07 }); // 매출이 0인 호스트 구간
    for (const v of [0, 100]) { k.rect(left, Y(v), right - left, 1, undefined, { ink: 'ink', a: v ? 0.08 : 0.3 }); cap(k, left - 0.4 * em, Y(v) + 0.22 * em, String(v), em, { anchor: 'end' }); }
    for (const i of [1, ...HOST.marks, BODY.hosts]) cap(k, X(i), base + 1.1 * em, String(i), em, { anchor: 'middle' });
    k.path([[[X(0), base], ...CUM.slice(0, n + 1).map((v, i): Pt => [X(i), Y(v)]), [X(n), base]]], undefined, { ink: 'ink', c: MARK, a: 0.3 }, { close: true });
    k.line(CUM.map((v, i): Pt => [X(i), Y(v)]), { ink: 'ink', w: 2.8 });
    for (const i of HOST.marks) {
      // 표시한 점: 축까지 점선을 내리고 값은 세로축에 적는다(점 옆에 적으면 좁은 종이에서 서로 겹친다)
      if (i < 77) { k.line([[left, Y(CUM[i])], [X(i), Y(CUM[i])], [X(i), base]], { ink: 'ink', w: 1, dash: [2, 3], a: 0.6 }); cap(k, left - 0.4 * em, Y(CUM[i]) + 0.22 * em, pct(CUM[i]), em, { anchor: 'end', ink: 'ink', w: 700 }); }
      k.circle(X(i), Y(CUM[i]), 0.26 * em, { ink: 'ink', w: 1.5 }, { ink: 'bg' });
    }
    cap(k, X(77) + 0.4 * em, Y(100) + 1.6 * em, T.noRev[lang], em, { maxW: X(BODY.hosts) - X(77) - 0.6 * em });
    // 세로선(끌기)
    const lx = X(n);
    k.rect(lx - 1.25, top, 2.5, base - top, undefined, { ink: 'ink', c: MARK });
    k.rect(lx - 0.7 * em, top - 0.45 * em, 1.4 * em, 0.9 * em, { ink: 'ink', w: 1 }, { ink: 'ink', c: MARK });
    // 아래 작은 조각: 자치구별 미등록 매물(한 줄 막대)
    const uy = base + 2.6 * em;
    cap(k, x, uy, T.unlTitle[lang], em);
    let ux = x;
    UNL.forEach((r, i) => {
      const bw = (r.n / UNL_TOTAL) * w;
      k.rect(ux, uy + 0.45 * em, Math.max(1.5, bw - 1.5), 0.8 * em, i ? undefined : { ink: 'ink', w: 1 }, i ? { ink: 'ink', a: 0.6 - i * 0.14 } : { ink: 'ink', c: MARK });
      ux += bw;
    });
    const nw = narrow(w, em);
    cap(k, x, uy + 2.2 * em, `${UNL[0].borough} ${UNL[0].n}`, em, { ink: 'ink', w: 700 });
    const rest = UNL.slice(1).map((r) => `${r.borough} ${r.n} (${p1(r.pct)}%)`).join(' · ');
    if (nw) cap(k, x, uy + 3.1 * em, rest, em, { ink: 'ink' }); else cap(k, x + w, uy + 2.2 * em, rest, em, { anchor: 'end', ink: 'ink' });
    const l1 = cap(k, x, uy + (nw ? 4.2 : 3.3) * em, T.license[lang], em, { maxW: w });
    cap(k, x, uy + (nw ? 4.2 : 3.3) * em + l1.lines * 0.62 * em * 1.3 + 0.1 * em, T.unlRev[lang], em, { maxW: w });
    return [{ kind: 'drag', key: 'n', axis: 'x', min: HOST.min, max: HOST.max, step: HOST.step, snaps: HOST.snaps, value: n, valueText: hostCaption(n, lang), label: T.hostHandle[lang], x: X(HOST.min), y: top - 0.45 * em, w: X(HOST.max) - X(HOST.min), h: base - top + 0.45 * em }];
  },
  alt: (state, lang) => `${hostCaption(asN(state.n), lang)}. ${T.noRev[lang]}. ${T.unlTitle[lang]}: ${UNL.map((r) => `${r.borough} ${r.n} (${p1(r.pct)}%)`).join(', ')}. ${T.license[lang]}. ${T.unlRev[lang]}.`,
};

/** 08장: 큰 문장 "증명이 아님" + 작은 칸 여덟(하나 선택). 누르면 그 한계의 한 줄(본문 08장 문장)이 아래에 나온다. 08장의 사실 전체는 청사진 LIMITS 탭에 있다 */
const asLim = (v: unknown): Lim => (LIMS.includes(v as Lim) ? (v as Lim) : 'unlicensed');
const proofSize = (w: number, em: number) => (narrow(w, em) ? 5.0 : HERO) * em;
const proofRow = (w: number, em: number) => (narrow(w, em) ? 3.4 : 4.4) * em;
const proofLine = (w: number, em: number) => (narrow(w, em) ? 4.6 : 5.4) * em;
const notProof: PaperFigure = {
  id: 'notProof',
  chapter: '08',
  at: 0,
  withPrev: true,
  init: { lim: 'unlicensed' },
  height: (w, em) => 1.84 * proofSize(w, em) + 1.4 * em + 2 * proofRow(w, em) + 0.4 * em + proofLine(w, em),
  draw({ k, x, y, w, em, lang, state }) {
    const sel = asLim(state.lim);
    const size = proofSize(w, em);
    const font = lang === 'ko' ? 'body' : 'mono';
    k.text(x - 0.01 * w, y + size * 0.86, T.notProof[lang][0], { size, font, w: 700 });
    const bw = k.text(x - 0.01 * w, y + size * 1.78, T.notProof[lang][1], { size, font, w: 700 }).w;
    k.rect(x, y + 1.84 * size + 0.2 * em, bw - 0.02 * w, 0.32 * em, undefined, { ink: 'ink', c: MARK });
    const cy = y + 1.84 * size + 1.4 * em;
    const gap = 0.3 * em;
    const tw = (w - 3 * gap) / 4;
    const rh = proofRow(w, em);
    const regions: Region[] = LIMS.map((l, i) => {
      const tx = x + (i % 4) * (tw + gap);
      const ty = cy + Math.floor(i / 4) * rh;
      const on = l === sel;
      chipBox(k, tx, ty, tw, rh - gap, on);
      const t = T.lim[l][lang][0];
      cap(k, tx + tw / 2, ty + (rh - gap) / 2 + 0.22 * em, t, em, { ink: 'ink', w: on ? 700 : 400, anchor: 'middle' });
      return { kind: 'press', key: 'lim', value: l, on, label: t, x: tx, y: ty, w: tw, h: rh - gap };
    });
    const ly = cy + 2 * rh + 0.4 * em;
    k.rect(x, ly, 0.32 * em, proofLine(w, em) - 0.6 * em, undefined, { ink: 'ink', c: MARK });
    k.text(x + 0.9 * em, ly + 1.0 * em, T.lim[sel][lang][1], { size: 0.82 * em, lh: 0.82 * em * 1.35, font: 'body', maxW: w - 0.9 * em, soft: true });
    return regions;
  },
  alt: (state, lang) => { const l = asLim(state.lim); return `${T.notProof[lang].join(' ')}. ${T.lim[l][lang][0]}: ${T.lim[l][lang][1]}`; },
};

export const airbnb: PaperFigure[] = [hero, segments, reviews, hosts, notProof];
