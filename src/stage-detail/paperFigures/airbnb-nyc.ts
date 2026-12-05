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
import type { Lang, PaperFigure, PaperSection } from './index';

export const MARK = '#FF385C'; // 강조색(도형만, 글자에는 쓰지 않는다). 종이색 #efe9dc 위 대비 2.91:1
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
const BODY = { segments: 18, revenue: '$389M', listings: 30259, eligible: 5540, hosts: 104, risk: '$7.0M', noRevenue: 27,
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

/**
 * 종이 구획(질문별 쪽): 1쪽 이 분석이 답하려는 것, 그다음 질문 하나씩(질문 → 큰 답 → 근거 그림 → 풀이 → 한계 한 줄), 말해주지 못하는 것, 출처(본문 10장 그대로).
 * 읽는 사람은 이 분야도 이 분석도 모른다고 보고 쓴다. 숫자·사실은 본문(en.md·ko.md)과 src/data/airbnb-nyc/*.csv에 있는 것만. 본문을 고치면 여기도 같이.
 * 그림의 at은 구획의 블록 순서를 센다. src = 스크린리더가 그 쪽에서 읽는 본문 장
 */
export const airbnbSections: Record<Lang, PaperSection[]> = {
  en: [
    { id: 'intro', src: '01', title: 'What this analysis answers', blocks: [
      '>- Four questions were answered with Inside Airbnb’s New York data, collected in June 2026.',
      'Revenue is ^^the estimate^^ included in the data for the last 365 days.',
      'The questions serve three decisions: where to spend budget first, how much revenue could be shaken by regulation, and whom the compliance team should contact first.',
      'Revenue was concentrated in a few for ^^two of the four questions^^ (Q1 and Q4).',
    ] },
    { id: 'q1', src: '07', title: 'Q1 Where is the revenue concentrated?', blocks: [
      '>- A segment is a borough combined with a room type (entire home, private room and so on).',
      'The data has ^^18^^ such combinations.',
      'In all of the top 4 segments, Superhost listings earned more on average than regular listings (^^2.8 to 6.0 times^^, p < 0.001 in all four).',
      'A ^^Superhost^^ is a host marked as a Superhost in the data.',
      '!! of the 30,259 listings, 8,744 (28.9%) have no estimated revenue and were left out of this question.',
    ] },
    { id: 'q2', src: '07', title: 'Q2 Is the growth real, and who leads it now?', blocks: [
      '>- This question checks whether the earlier picture still holds, or whether the growth story has already changed.',
      'Growth was measured with review counts, used as a ^^proxy for demand^^.',
      'The 17.1% is the average yearly growth rate from a straight line fitted to the reviews per year. ^^2020^^ was left out of the calculation.',
      'Its ^^p-value of 0.041^^ is below the 0.05 significance level, so it counts as statistically significant. But the period has only 5 years, so it is thin evidence.',
      '!! review counts are a proxy for demand, not for stays or revenue.',
    ] },
    { id: 'q3', src: '07', title: 'Q3 How much revenue sits with unlicensed hosts?', blocks: [
      '>- New York City’s rule (Local Law 18) treats only stays ^^under 30 nights^^ as needing registration.',
      'Listings offered for 30 nights or more are exempt.',
      'An empty license number field was counted as unlicensed, and “Exempt” as exempt.',
      '^^Unlicensed revenue^^ is the sum of the estimated revenue of unlicensed listings. Listings with empty revenue were counted as 0.',
      'Of the unlicensed listings, 85.8% (315 of 367) are in Manhattan. That is ^^by number of listings^^, not by revenue. In money it is $5.7M of the $7.0M.',
      '!! unlicensed means the license number field is empty. It does not prove that the listing is actually unregistered.',
    ] },
    { id: 'q4', src: '07', title: 'Q4 Which hosts should be contacted first?', blocks: [
      '>- ^^104^^ hosts have unlicensed listings.',
      '27 of them have revenue of 0 (empty revenue counted as 0), so ^^77^^ hosts have revenue.',
      'Ranked by unlicensed revenue, the top 15 hosts hold ^^half (51.3%)^^ and the top 35 hold 80.2%.',
      'So the recommendation was to start a registration support program with roughly the top 35 hosts: a contact list small enough to act on right away covers 80% of the unlicensed revenue.',
      '!! the recommendation of roughly the top 35 hosts means the contact list is a size that can be acted on. It is not evidence that contacting them leads to registration.',
    ] },
    { id: 'limits', src: '08', title: 'What this does not tell you', blocks: [
      '>> Revenue is an estimate, ^^not actual payouts^^.',
      'It is a ^^snapshot^^ from one point in June 2026. Press a box below for each limit.',
    ] },
    { id: 'sources', src: '10' },
  ],
  ko: [
    { id: 'intro', src: '01', title: '이 분석이 답하려는 것', blocks: [
      '>- Inside Airbnb의 뉴욕 데이터(2026년 6월 수집)로 네 질문에 답했습니다.',
      '매출은 데이터에 들어 있는 ^^지난 365일 추정치^^입니다.',
      '질문은 예산을 어디에 먼저 쓸지, 규제로 흔들릴 수 있는 매출이 얼마인지, 준법 팀이 누구부터 연락할지를 정하는 데 쓰입니다.',
      '매출이 소수에 몰린 것은 네 질문 중 ^^둘(Q1, Q4)^^에서였습니다.',
    ] },
    { id: 'q1', src: '07', title: 'Q1 매출은 어디에 몰려 있나?', blocks: [
      '>- 구분은 자치구와 숙소 유형(집 전체, 개인실 등)의 조합입니다.',
      '데이터에 있는 조합은 ^^18개^^입니다.',
      '상위 4개 구분 모두에서 슈퍼호스트 매물의 평균 매출이 일반 매물보다 높았습니다(^^2.8배~6.0배^^, 네 구분 모두 p < 0.001).',
      '^^슈퍼호스트^^는 데이터에 슈퍼호스트로 표시된 호스트입니다.',
      '!! 매물 30,259개 중 8,744개(28.9%)는 추정 매출이 없어 이 질문에서 뺐습니다.',
    ] },
    { id: 'q2', src: '07', title: 'Q2 성장은 진짜이고, 지금은 누가 이끄나?', blocks: [
      '>- 이 질문은 앞의 그림이 지금도 맞는지, 성장 이야기가 이미 바뀌었는지를 보려는 것입니다.',
      '성장은 리뷰 수로 봤습니다. 리뷰 수를 ^^수요의 대리 지표^^로 쓴 것입니다.',
      '17.1%는 연도별 리뷰 수에 직선을 맞춰 구한 연평균 성장률입니다. ^^2020년^^은 계산에서 뺐습니다.',
      '^^p값 0.041^^은 유의수준 0.05보다 작아 통계적으로 유의합니다. 다만 5개 연도뿐이라 얇은 근거입니다.',
      '!! 리뷰 수는 수요의 대리 지표이고 숙박 수나 매출이 아닙니다.',
    ] },
    { id: 'q3', src: '07', title: 'Q3 미등록 호스트에게 매출이 얼마나 있나?', blocks: [
      '>- 뉴욕시 규정(Local Law 18)은 ^^30박 미만^^ 숙박만 등록 대상으로 봅니다.',
      '30박 이상으로 올린 매물은 등록이 면제됩니다.',
      '등록 번호 칸이 비어 있으면 미등록, ‘Exempt’면 면제로 셌습니다.',
      '^^미등록 매출^^은 미등록 매물의 추정 매출을 더한 값이고, 매출이 비어 있는 매물은 0으로 셌습니다.',
      '미등록 매물의 85.8%(367개 중 315개)가 Manhattan에 있습니다. 매출이 아니라 ^^매물 수 기준^^입니다. 금액으로는 $7.0M 중 $5.7M입니다.',
      '!! 미등록은 등록 번호 칸이 비어 있다는 뜻이고, 실제로 등록하지 않았다는 증명은 아닙니다.',
    ] },
    { id: 'q4', src: '07', title: 'Q4 어떤 호스트부터 연락해야 하나?', blocks: [
      '>- 미등록 매물을 가진 호스트는 ^^104명^^입니다.',
      '이 중 27명은 매출이 0(빈 매출을 0으로 셈)이라, 매출이 있는 호스트는 ^^77명^^입니다.',
      '미등록 매출이 많은 순서로 줄 세우면, 상위 15명이 ^^절반(51.3%)^^, 상위 35명이 80.2%를 차지합니다.',
      '그래서 상위 약 35명부터 등록 지원 프로그램을 시작하자고 권했습니다. 바로 실행할 수 있는 크기의 연락 목록으로 미등록 매출의 80%를 다룰 수 있기 때문입니다.',
      '!! 상위 약 35명이라는 권고는 연락 목록이 실행할 수 있는 크기라는 뜻입니다. 연락하면 등록이 이뤄진다는 근거는 아닙니다.',
    ] },
    { id: 'limits', src: '08', title: '말해주지 못하는 것', blocks: [
      '>> 매출은 추정치이고 ^^실제 정산액이 아닙니다^^.',
      '2026년 6월 한 시점의 ^^스냅샷^^입니다. 아래 칸을 누르면 한계가 하나씩 나옵니다.',
    ] },
    { id: 'sources', src: '10' },
  ],
};

// ---- 문구(새 라벨, 영·한). 본문 문장을 줄인 것만 ----
type Q = 'revenue' | 'growth' | 'risk' | 'hosts';
const QS: Q[] = ['revenue', 'growth', 'risk', 'hosts'];
type Lim = 'unlicensed' | 'estimate' | 'empty' | 'scope' | 'advice' | 'superhost' | 'thin' | 'snapshot';
const LIMS: Lim[] = ['unlicensed', 'estimate', 'empty', 'scope', 'advice', 'superhost', 'thin', 'snapshot'];
const T = {
  choose: { en: 'choose', ko: '고르기' },
  ask: { en: 'Where is New York Airbnb revenue concentrated, and who carries the regulatory risk?', ko: '뉴욕 Airbnb 매출은 어디에 몰려 있고, 규제 위험은 누구에게 있을까?' },
  cardsEmpty: { en: 'Press a question and its answer appears here.', ko: '질문을 누르면 답이 여기에 나옵니다.' },
  answer: { en: 'Answer', ko: '답' },
  /** 1쪽 질문 줄: 질문과 답 한 줄 */
  cards: {
    revenue: { en: ['Where is the revenue concentrated?', `4 of the ${BODY.segments} segments hold ${p1(TOP[3].cum)}% of the revenue.`], ko: ['매출은 어디에 몰려 있나?', `${BODY.segments}개 구분 중 4개가 매출의 ${p1(TOP[3].cum)}%`] },
    growth: { en: ['Is the growth real, and who leads it now?', `Manhattan since 2024: review counts growing ${p1(POST('Manhattan'))}% a year.`], ko: ['성장은 진짜이고, 지금은 누가 이끄나?', `2024년부터 Manhattan, 리뷰 수 연 ${p1(POST('Manhattan'))}% 성장`] },
    risk: { en: ['How much revenue sits with unlicensed hosts?', `${usdM(UNL_REV.all)} in unlicensed revenue: a small part of the total ${BODY.revenue}.`], ko: ['미등록 호스트에게 매출이 얼마나 있나?', `미등록 매출 ${usdM(UNL_REV.all)}, 전체 ${BODY.revenue}에 견주면 작은 부분`] },
    hosts: { en: ['Which hosts should be contacted first?', `The top 35 hosts hold ${p1(CUM[35])}% of the unlicensed revenue.`], ko: ['어떤 호스트부터 연락해야 하나?', `상위 35명이 미등록 매출의 ${p1(CUM[35])}%`] },
  },
  segLabel: { en: `of the estimated ${BODY.revenue} in revenue · top 4 of ${BODY.segments} borough × room-type segments`, ko: `추정 매출 ${BODY.revenue} 중 · 자치구×숙소 유형 ${BODY.segments}개 구분 가운데 상위 4개` },
  segBase: { en: `revenue of the ${num(VALUED)} listings with a revenue value`, ko: `매출 값이 있는 매물 ${num(VALUED)}개의 추정 매출` },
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
  revBig: { en: 'Manhattan, since 2024', ko: 'Manhattan, 2024년부터' },
  hostTitle: { en: 'CUMULATIVE SHARE OF UNLICENSED REVENUE, % · HOSTS RANKED BY UNLICENSED REVENUE', ko: '미등록 매출 누적 비중, % · 미등록 매출이 많은 순서로 줄 세운 호스트' },
  hostHandle: { en: 'Number of hosts', ko: '호스트 수' },
  hostsWord: { en: 'hosts', ko: '명' },
  ofRisk: { en: `of ${BODY.risk} unlicensed`, ko: `미등록 매출 ${BODY.risk} 중` },
  noRev: { en: `${BODY.noRevenue} hosts with no revenue`, ko: `매출이 0인 ${BODY.noRevenue}명` },
  unlTitle: { en: `UNLICENSED LISTINGS BY BOROUGH · ${UNL_TOTAL} · BY NUMBER OF LISTINGS, NOT REVENUE`, ko: `자치구별 미등록 매물 · ${UNL_TOTAL}개 · 매출이 아니라 매물 수 기준` },
  license: { en: `${num(LICENSE('Exempt'))} exempt · ${num(LICENSE('Licensed'))} licensed · ${UNL_TOTAL} unlicensed`, ko: `면제 ${num(LICENSE('Exempt'))} · 등록 ${num(LICENSE('Licensed'))} · 미등록 ${UNL_TOTAL}` },
  funLine: { en: `A small part of the total ${BODY.revenue}.`, ko: `전체 ${BODY.revenue}에 견주면 작은 부분입니다.` },
  /** 4쪽 깔때기: 단계 이름과 눌러서 나오는 설명 한 줄 */
  fun: {
    all: { en: ['All listings', 'Every listing in Inside Airbnb’s New York data.'], ko: ['전체 매물', 'Inside Airbnb 뉴욕 데이터의 매물 전체입니다.'] },
    eligible: { en: ['Stays under 30 nights · registration required', `Only listings with a minimum stay under 30 nights need registration. They are ${BODY.scopePct}% of all listings.`], ko: ['30박 미만 · 등록 대상', `최소 숙박이 30박 미만인 매물만 등록 대상입니다. 전체의 ${BODY.scopePct}%입니다.`] },
    status: { en: ['License number field', 'Empty was counted as unlicensed, “Exempt” as exempt, and a number as licensed.'], ko: ['등록 번호 칸의 상태', '등록 번호 칸이 비어 있으면 미등록, ‘Exempt’면 면제, 번호가 있으면 등록으로 셌습니다.'] },
    revenue: { en: [`Unlicensed revenue · of the total ${BODY.revenue}`, `The estimated revenue of the ${UNL_TOTAL} unlicensed listings, added up. Listings with empty revenue were counted as 0.`], ko: [`미등록 매출 · 전체 ${BODY.revenue} 중`, `미등록 매물 ${UNL_TOTAL}개의 추정 매출을 더한 값입니다. 매출이 비어 있는 매물은 0으로 셌습니다.`] },
  },
  notProof: { en: ['NOT', 'PROOF'], ko: ['증명이', '아님'] },
  /** 08장 작은 칸: 이름(명사)과 눌러서 나오는 한 줄(본문 08장 문장) */
  lim: {
    unlicensed: { en: ['Unlicensed', 'Unlicensed means the license number field is empty. It does not prove that the listing is actually unregistered.'], ko: ['미등록', '미등록은 등록 번호 칸이 비어 있다는 뜻이고, 실제로 등록하지 않았다는 증명은 아닙니다.'] },
    estimate: { en: ['Estimate', 'Revenue is an estimate included in the data, not actual payouts.'], ko: ['추정치', '매출은 데이터에 들어 있는 추정치이고 실제 정산액이 아닙니다.'] },
    empty: { en: ['Empty revenue', `Q1 excluded listings with empty revenue. Q3 and Q4 counted them as 0.`], ko: ['빈 매출', 'Q1은 매출이 빈 매물을 뺐고, Q3와 Q4는 0으로 계산했습니다.'] },
    scope: { en: ['Eligible scope', `Only the ${BODY.scopePct}% of listings with a minimum stay under 30 nights are covered. Nothing is said about the other ${BODY.restPct}% or so.`], ko: ['등록 대상 범위', `최소 숙박 30박 미만인 ${BODY.scopePct}%의 매물만 다룹니다. 나머지 약 ${BODY.restPct}%에 대해서는 말하지 않습니다.`] },
    advice: { en: ['Recommendation', 'The recommendation of roughly the top 35 hosts means the contact list is a size that can be acted on. It is not evidence that contacting them leads to registration.'], ko: ['권고', '상위 약 35명이라는 권고는 연락 목록이 실행할 수 있는 크기라는 뜻입니다. 연락하면 등록이 이뤄진다는 근거는 아닙니다.'] },
    superhost: { en: ['Superhost', 'It does not mean that becoming a Superhost raises revenue.'], ko: ['슈퍼호스트', '슈퍼호스트가 되면 매출이 오른다는 뜻은 아닙니다.'] },
    thin: { en: ['Growth evidence', `The post-COVID period has ${BODY.years} years, so p = ${BODY.p} is thin evidence.`], ko: ['성장률의 근거', `코로나 후 구간은 ${BODY.years}개 연도라서 p = ${BODY.p}은 얇은 근거입니다.`] },
    snapshot: { en: ['Snapshot', 'It is a snapshot from one point in June 2026.'], ko: ['스냅샷', '2026년 6월 한 시점의 스냅샷입니다.'] },
  },
};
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

/** 1쪽 맨 위: 이 분석의 큰 질문(글만, 왼쪽에 강조색 막대). 줄 수 어림(한글 ≈ 0.95em, 라틴 ≈ 0.52em, 여유 12%)으로 높이를 잡는다 */
/** 큰 질문의 글자(질문 단계): 1.7em, en은 제목 서체(이탤릭), ko는 본문 서체 600 */
const ASK = 1.6;
const ASK_H = (w: number, em: number, lang: Lang) => (Math.ceil((T.ask[lang].length * (lang === 'ko' ? 0.95 : 0.42) * ASK * em * 1.12) / (w - 0.95 * em)) * ASK * 1.25 + 0.5) * em;
const ask: PaperFigure = {
  id: 'ask',
  chapter: 'intro',
  at: 'top',
  height: ASK_H,
  draw({ k, x, y, w, em, lang }) {
    k.rect(x, y + 0.2 * em, 0.32 * em, ASK_H(w, em, lang) - 0.5 * em, undefined, { ink: 'ink', c: MARK });
    k.text(x + 0.95 * em, y + 1.65 * em, T.ask[lang], { size: ASK * em, lh: ASK * em * 1.25, font: lang === 'en' ? 'display' : 'body', w: lang === 'en' ? 400 : 600, maxW: w - 0.95 * em, soft: true });
    return [];
  },
  alt: (_s, lang) => T.ask[lang],
};

/** 1쪽 끝: 질문 줄 넷. 누르면 그 질문의 답이 아래 한 칸에 펼쳐진다(처음엔 아무것도 고르지 않음). 큰 숫자는 각 질문 쪽에만 둔다. 높이는 상태와 무관 */
const CARD = (w: number, em: number) => { const n = narrow(w, em); return { h: (n ? 3.4 : 1.6) * em, ans: (n ? 4.4 : 2.1) * em, gap: (n ? 0.3 : 0.15) * em }; };
const cards: PaperFigure = {
  id: 'cards',
  chapter: 'intro',
  at: 'end',
  init: { q: '' },
  height: (w, em) => { const c = CARD(w, em); return QS.length * (c.h + c.gap) + c.ans; },
  draw({ k, x, y, w, em, lang, state }) {
    const c = CARD(w, em);
    const sel = QS.findIndex((q) => state.q === q);
    const regions: Region[] = QS.map((q, i) => {
      const cy = y + i * (c.h + c.gap);
      const on = i === sel;
      chipBox(k, x, cy, w, c.h, on);
      k.text(x + 0.6 * em, cy + 1.08 * em, `Q${i + 1}`, { size: 0.72 * em, font: 'mono', w: 700 });
      k.text(x + 2.4 * em, cy + 1.08 * em, T.cards[q][lang][0], { size: 0.8 * em, lh: 0.8 * em * 1.25, font: 'body', w: 700, maxW: w - 3.0 * em, soft: true });
      return { kind: 'press', key: 'q', value: q, on, label: `Q${i + 1} ${T.cards[q][lang][0]}`, x, y: cy, w, h: c.h };
    });
    const ay = y + QS.length * (c.h + c.gap);
    k.rect(x, ay, 0.32 * em, c.ans, undefined, sel < 0 ? { ink: 'ink', a: 0.2 } : { ink: 'ink', c: MARK });
    if (sel < 0) cap(k, x + 0.9 * em, ay + 1.4 * em, T.cardsEmpty[lang], em, { maxW: w - 0.9 * em });
    else k.text(x + 0.9 * em, ay + 0.9 * em, [[`Q${sel + 1} ${T.answer[lang]}  `, 700], [T.cards[QS[sel]][lang][1], 400]], { size: 0.76 * em, lh: 0.76 * em * 1.3, font: 'body', maxW: w - 0.9 * em, soft: true });
    return regions;
  },
  alt: (state, lang) => { const i = QS.findIndex((q) => state.q === q); return i < 0 ? QS.map((q, j) => `Q${j + 1} ${T.cards[q][lang][0]}`).join(' ') : `Q${i + 1} ${T.cards[QS[i]][lang][0]} ${T.answer[lang]}: ${T.cards[QS[i]][lang][1]}`; },
};

/** 종이의 주인공 글자 크기(em)와 그 글자가 차지하는 높이: 세 프로젝트가 같은 단계를 쓴다(CLAUDE.md 상세 페이지 디자인 규칙) */
const HERO = 5.5;
const HERO_UP = 5.0;
/** 2쪽 맨 위(큰 답): 큰 "84.2%"와 분모 + 상위 4개 구분의 매출 비중 막대(하나 선택) + 고른 구분의 슈퍼호스트·일반 매물 평균 매출과 배수 */
const segRow = (w: number, em: number) => (narrow(w, em) ? 3.4 : 2.4) * em; // 좁은 종이는 누르는 줄을 44px로
const segTop = (w: number, em: number) => (narrow(w, em) ? 6.0 : HERO_UP + 3.5) * em;
const segPanel = (w: number, em: number) => (narrow(w, em) ? 4.2 : 4.9) * em;
const asSeg = (v: unknown) => Math.max(0, Math.min(TOP.length - 1, Math.round(Number(v ?? 0)) || 0));
const segments: PaperFigure = {
  id: 'segments',
  chapter: 'q1',
  at: 'top',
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
    else { cap(k, x, by + 1.7 * em, T.segLabel[lang], em, { ink: 'ink', w: 700, maxW: w }); cap(k, x, by + 2.6 * em, T.segBase[lang], em, { maxW: w }); /* 두 줄 라벨: 옆에 두면 종이 오른쪽으로 넘친다 */ tag(k, x + w - 5.2 * em, y + 0.9 * em, T.choose[lang], em); }
    const rh = segRow(w, em);
    const y0 = y + segTop(w, em);
    const max = Math.max(...TOP.map((s) => s.share));
    const regions: Region[] = TOP.map((s, i) => {
      const ry = y0 + i * rh;
      const on = i === sel;
      cap(k, x, ry + 0.9 * em, s.name, em, { ink: 'ink', w: on ? 700 : 400 });
      cap(k, x + w, ry + 0.9 * em, `${p1(s.share)}%`, em, { ink: 'ink', w: 700, anchor: 'end' });
      k.rect(x, ry + 1.25 * em, (s.share / max) * w, (n ? 0.8 : 1.0) * em, on ? { ink: 'ink', w: 1.5 } : undefined, on ? { ink: 'ink', c: MARK } : { ink: 'ink', a: 0.28 });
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

/** 3쪽 맨 위: 큰 답 "Manhattan, 2024년부터" + 자치구(하나 선택)의 코로나 후 성장률 + 큰 꺾은선(고른 자치구가 굵은 선). 2020(성장률에서 뺀 해)·2026(연중까지)은 세로 띠, 2024년부터 Manhattan이 앞서는 지점 표시 */
type B = 'Manhattan' | 'Brooklyn';
const BS: B[] = ['Manhattan', 'Brooklyn'];
const asB = (v: unknown): B => (v === 'Brooklyn' ? 'Brooklyn' : 'Manhattan');
const revChip = (w: number, em: number) => (narrow(w, em) ? 3.4 : 2.8) * em;
const revNum = (w: number, em: number) => (narrow(w, em) ? 3.2 : 3.2) * em;
const revChart = (w: number, em: number) => (narrow(w, em) ? 0.45 : 0.24) * w;
const REV_ANS = 2.3;
const growthAlt = (b: B, lang: Lang) => { const g = G('Post', b); return `${b}: ${p1(g.pct)}% ${T.after[lang]}, p = ${g.p.toFixed(3)}, ${(g.sig ? T.sig : T.notSig)[lang]}. ${T.before[lang]} ${p1(G('Pre', b).pct)}% ${T.aYear[lang]}. 2023 → 2024 → 2025: ${[2023, 2024, 2025].map((v) => num(b === 'Manhattan' ? yr(v).mh : yr(v).bk)).join(' → ')}.`; };
const reviews: PaperFigure = {
  id: 'reviews',
  chapter: 'q2',
  at: 'top',
  init: { borough: 'Manhattan' },
  height: (w, em) => REV_ANS * em + revChip(w, em) + revNum(w, em) + 2.2 * em + revChart(w, em) + (narrow(w, em) ? 4.4 : 3.5) * em,
  draw({ k, x, y: yy, w, em, lang, state }) {
    const sel = asB(state.borough);
    const aw = k.text(x, yy + 1.55 * em, T.revBig[lang], { size: 1.35 * em, font: 'body', w: 700 }).w;
    k.rect(x, yy + 1.9 * em, aw, 0.26 * em, undefined, { ink: 'ink', c: MARK });
    const y = yy + REV_ANS * em;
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
  alt: (state, lang) => `${T.revBig[lang]}. ${growthAlt(asB(state.borough), lang)} ${T.lead[lang]}. ${T.y2020[lang]}. ${T.y2026[lang]}.`,
};

/** 4쪽 맨 위: 큰 답 "$7.0M" + 등록 대상 깔때기(전체 매물 → 30박 미만 → 면제·등록·미등록 → 미등록 매출). 단계를 누르면 그 단계의 설명 한 줄. 아래에 자치구별 미등록 매물 수(매물 수 기준) */
type Step = 'all' | 'eligible' | 'status' | 'revenue';
const STEPS: Step[] = ['all', 'eligible', 'status', 'revenue'];
const asStep = (v: unknown): Step => (STEPS.includes(v as Step) ? (v as Step) : 'eligible');
const FUN = (w: number, em: number) => { const n = narrow(w, em); return { top: (n ? 6.6 : 4.3) * em, row: (n ? 3.5 : 2.1) * em, line: (n ? 5.4 : 2.7) * em, foot: (n ? 6.4 : 3.6) * em }; };
const funnel: PaperFigure = {
  id: 'funnel',
  chapter: 'q3',
  at: 'top',
  init: { step: 'eligible' },
  height: (w, em) => { const f = FUN(w, em); return f.top + STEPS.length * f.row + 0.4 * em + f.line + f.foot; },
  draw({ k, x, y, w, em, lang, state }) {
    const n = narrow(w, em);
    const f = FUN(w, em);
    const sel = asStep(state.step);
    // 큰 답
    const size = (n ? 3.0 : 3.6) * em;
    const bw = k.text(x - 0.01 * w, y + size * 0.9, usdM(UNL_REV.all), { size, font: 'mono', w: 700 }).w;
    k.rect(x, y + size * 0.9 + 0.35 * em, bw - 0.02 * w, 0.28 * em, undefined, { ink: 'ink', c: MARK });
    k.text(n ? x : x + bw + 0.8 * em, n ? y + size * 0.9 + 1.7 * em : y + size * 0.9, T.funLine[lang], { size: 0.85 * em, lh: 0.85 * em * 1.3, font: 'body', w: 700, maxW: n ? w : w - bw - 0.8 * em, soft: true });
    if (!n) tag(k, x + w - 5.2 * em, y + 0.9 * em, T.choose[lang], em);
    // 단계 줄: 이름과 수는 위, 막대는 아래(전체 폭 = 전체 매물 30,259개. 마지막 줄만 전체 폭 = 추정 매출 $389M)
    const y0 = y + f.top;
    const counts = { exempt: LICENSE('Exempt'), licensed: LICENSE('Licensed'), unl: UNL_TOTAL };
    const regions: Region[] = STEPS.map((s, i) => {
      const ry = y0 + i * f.row;
      const on = s === sel;
      chipBox(k, x, ry, w, f.row - 0.3 * em, on);
      cap(k, x + 0.5 * em, ry + (n ? 0.95 : 0.85) * em, T.fun[s][lang][0], em, { ink: 'ink', w: on ? 700 : 400 });
      const val = s === 'all' ? num(BODY.listings) : s === 'eligible' ? `${num(BODY.eligible)} (${BODY.scopePct}%)` : s === 'status' ? T.license[lang] : usdM(UNL_REV.all);
      if (n) cap(k, x + 0.5 * em, ry + 1.8 * em, val, em, { ink: 'ink', w: 700 }); else cap(k, x + w - 0.5 * em, ry + 0.85 * em, val, em, { ink: 'ink', w: 700, anchor: 'end' });
      const bx = x + 0.5 * em;
      const full = w - em;
      const by0 = ry + (n ? 2.25 : 1.2) * em;
      const bh = (n ? 0.6 : 0.45) * em;
      k.rect(bx, by0, full, bh, undefined, { ink: 'ink', a: 0.08 });
      if (s === 'all') k.rect(bx, by0, full, bh, undefined, { ink: 'ink', a: 0.3 });
      else if (s === 'eligible') k.rect(bx, by0, (BODY.eligible / BODY.listings) * full, bh, undefined, { ink: 'ink', a: 0.6 });
      else if (s === 'status') {
        // 등록 대상 5,540개를 전체 폭으로 펼쳐 세 상태로 나눈다
        const a = (counts.exempt / BODY.eligible) * full;
        const b = (counts.licensed / BODY.eligible) * full;
        k.rect(bx, by0, a - 1.5, bh, undefined, { ink: 'ink', a: 0.22 });
        k.rect(bx + a, by0, b - 1.5, bh, undefined, { ink: 'ink', a: 0.45 });
        k.rect(bx + a + b, by0, full - a - b, bh, { ink: 'ink', w: 1 }, { ink: 'ink', c: MARK });
      } else k.rect(bx, by0, Math.max(3, (UNL_REV.all / 389e6) * full), bh, { ink: 'ink', w: 1 }, { ink: 'ink', c: MARK });
      return { kind: 'press', key: 'step', value: s, on, label: T.fun[s][lang][0], x, y: ry, w, h: f.row - 0.3 * em };
    });
    const ly = y0 + STEPS.length * f.row + 0.4 * em;
    k.rect(x, ly, 0.32 * em, f.line - 0.7 * em, undefined, { ink: 'ink', c: MARK });
    k.text(x + 0.9 * em, ly + 0.9 * em, T.fun[sel][lang][1], { size: 0.76 * em, lh: 0.76 * em * 1.35, font: 'body', maxW: w - 0.9 * em, soft: true });
    // 자치구별 미등록 매물 수(한 줄 막대)
    const uy = ly + f.line + 0.6 * em;
    cap(k, x, uy, T.unlTitle[lang], em, { maxW: w });
    let ux = x;
    UNL.forEach((r, i) => {
      const w1 = (r.n / UNL_TOTAL) * w;
      k.rect(ux, uy + 0.45 * em, Math.max(1.5, w1 - 1.5), 0.8 * em, i ? undefined : { ink: 'ink', w: 1 }, i ? { ink: 'ink', a: 0.6 - i * 0.14 } : { ink: 'ink', c: MARK });
      ux += w1;
    });
    cap(k, x, uy + 2.2 * em, `${UNL[0].borough} ${UNL[0].n} (${p1(UNL[0].pct)}%)`, em, { ink: 'ink', w: 700 });
    const rest = UNL.slice(1).map((r) => `${r.borough} ${r.n} (${p1(r.pct)}%)`).join(' · ');
    if (n) cap(k, x, uy + 3.1 * em, rest, em, { ink: 'ink', maxW: w }); else cap(k, x + w, uy + 2.2 * em, rest, em, { anchor: 'end', ink: 'ink' });
    return regions;
  },
  alt: (state, lang) => { const s = asStep(state.step); return `${usdM(UNL_REV.all)}: ${T.funLine[lang]} ${T.fun[s][lang][0]}: ${T.fun[s][lang][1]} ${T.license[lang]}. ${T.unlTitle[lang]}: ${UNL.map((r) => `${r.borough} ${r.n} (${p1(r.pct)}%)`).join(', ')}.`; },
};

/** 5쪽 맨 위(큰 답): 미등록 매출이 많은 순서로 줄 세운 호스트의 누적 비중 곡선 + 끌 수 있는 세로선(1~77명, 15·35·77에 달라붙음)과 큰 읽기 값(처음 값 35명 = 80.2%) */
const HOST = { min: 1, max: 77, step: 1, snaps: [15, 35, 77], marks: [15, 35, 77] };
const asN = (v: unknown) => Math.max(HOST.min, Math.min(HOST.max, Math.round(Number(v ?? 35)) || 35));
const hostRead = (w: number, em: number) => (narrow(w, em) ? 6.6 : 6.3) * em;
const hostChart = (w: number, em: number) => (narrow(w, em) ? 0.3 : 0.32) * w;
const hostFoot = (_w: number, em: number) => 1.9 * em; // 그래프 아래: 눈금
const hostCaption = (n: number, lang: Lang) => (lang === 'ko'
  ? `상위 ${n}명: 미등록 매출 ${BODY.risk}의 ${pct(CUM[n])}%`
  : `Top ${n} ${n === 1 ? 'host' : 'hosts'}: ${pct(CUM[n])}% of the ${BODY.risk} in unlicensed revenue`);
const hosts: PaperFigure = {
  id: 'hosts',
  chapter: 'q4',
  at: 'top',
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
    return [{ kind: 'drag', key: 'n', axis: 'x', min: HOST.min, max: HOST.max, step: HOST.step, snaps: HOST.snaps, value: n, valueText: hostCaption(n, lang), label: T.hostHandle[lang], x: X(HOST.min), y: top - 0.45 * em, w: X(HOST.max) - X(HOST.min), h: base - top + 0.45 * em }];
  },
  alt: (state, lang) => `${hostCaption(asN(state.n), lang)}. ${T.noRev[lang]}.`,
};

/** 6쪽: 큰 문장 "증명이 아님" + 작은 칸 여덟(하나 선택). 누르면 그 한계의 한 줄(본문 08장 문장)이 아래에 나온다. 08장의 사실 전체는 청사진 LIMITS 탭에 있다 */
const asLim = (v: unknown): Lim => (LIMS.includes(v as Lim) ? (v as Lim) : 'unlicensed');
const proofSize = (w: number, em: number) => (narrow(w, em) ? 5.0 : HERO) * em;
const proofRow = (w: number, em: number) => (narrow(w, em) ? 3.4 : 4.4) * em;
const proofLine = (w: number, em: number) => (narrow(w, em) ? 4.6 : 5.4) * em;
const notProof: PaperFigure = {
  id: 'notProof',
  chapter: 'limits',
  at: 1,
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

export const airbnb: PaperFigure[] = [ask, cards, segments, reviews, funnel, hosts, notProof];
