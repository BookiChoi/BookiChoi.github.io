// Online Retail 결과 종이의 그림. 숫자는 src/data/online-retail/*.csv(분석 결과의 집계값만: 상품 이름·고객 번호·인보이스 번호 없음)와 본문(en.md·ko.md)에서만 온다.
// 그림 안 라벨(새 문구)은 이 파일의 T에 영·한으로 둔다(본문 문장을 줄인 것만). 종이에는 종이 전용 짧은 글(retailCopy)과 큰 그림을 싣는다.
// 열릴 때의 움직임은 없다(종이는 조작할 때만 다시 그려진다). 강조색은 도형에만.
import q1Csv from '../../data/online-retail/q1_top_countries.csv?raw';
import q2Csv from '../../data/online-retail/q2_monthly_revenue.csv?raw';
import q3Csv from '../../data/online-retail/q3_product_segments.csv?raw';
import q4Csv from '../../data/online-retail/q4_order_value_thresholds.csv?raw';
import q5Csv from '../../data/online-retail/q5_group_seasonality.csv?raw';
import type { Kit, Pt } from '../blueprintKit';
import type { Region } from '../paperText';
import type { Lang, PaperCopy, PaperFigure } from './index';

const MARK = '#E8BE72'; // 표지 마크 색. 크림 종이 위 대비가 낮아 도형에만 쓰고 글자에는 쓰지 않는다
const rows = (csv: string) => {
  const [head, ...body] = csv.trim().split(/\r?\n/).map((l) => l.split(','));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};
const num = (n: number) => n.toLocaleString('en-US');
const gbp = (v: number) => `£${num(Math.round(v))}`;
const p1 = (v: number) => v.toFixed(1);

// ---- 데이터 ----
const q1 = rows(q1Csv);
const UK = +q1[0].share_of_total_pct;
/** 영국을 뺀 상위 5개국(금액, 전체 매출 대비 비중) */
const COUNTRIES = q1.slice(1).map((r) => ({ name: r.country, rev: +r.revenue_gbp, share: +r.share_of_total_pct }));
const MONTHS = rows(q2Csv).map((r) => ({ m: r.month, rev: +r.revenue_gbp, partial: r.partial === 'true' }));
const FULL = MONTHS.filter((r) => !r.partial);
const mo = (m: string) => MONTHS.find((r) => r.m === m)!;
const GROWTH = (mo('2011-11').rev / mo('2010-12').rev - 1) * 100;
const SEGS = rows(q3Csv).map((r) => ({ seg: r.segment, n: +r.products }));
const PRODUCTS = SEGS.reduce((a, r) => a + r.n, 0);
const segN = (s: string) => SEGS.find((r) => r.seg.startsWith(s))!.n;
const THRESH = rows(q4Csv).map((r) => ({ t: +r.threshold_gbp, pct: +r.revenue_share_above_pct }));
const GROUPS = rows(q5Csv).map((r) => ({ g: r.group, n: +r.customers, nov: +r.nov_2011_share_of_group_revenue_pct, fall: +r.sep_nov_2011_share_of_group_revenue_pct }));
const CUSTOMERS = GROUPS.reduce((a, r) => a + r.n, 0);
/** 본문에만 있는 숫자(CSV 없음). 본문을 고치면 여기도 같이 */
const BODY = {
  ukRev: '£8.7M', total: '£10.4M', top20: 78.2, top20n: 803, to80: 21.6, to80n: 868, // 07장 Q1·Q3
  freqTop: 113, inTop: 18, r11: 333, r12: 3706, // 07장 Q3: 매출 상위 20개 상품의 빈도 순위
  orders: 19873, median: 303.78, mean: 521.05, big: 182, bigPct: 0.92, p99: 4792.44, p99n: 199, p99pct: 17.52, maxOrder: 52941, // 07장 Q4
  custTop: 866, custPct: 73.9, // 07장 Q5
};

if (import.meta.env.DEV) {
  console.assert(UK === 84.4 && COUNTRIES.map((c) => `${c.name} ${gbp(c.rev)} ${c.share}`).join('|') === 'Netherlands £285,446 2.76|Ireland £278,940 2.69|Germany £227,211 2.19|France £207,693 2.01|Australia £138,220 1.33', 'online-retail figures: Q1 국가가 본문과 다름', COUNTRIES);
  console.assert(COUNTRIES.slice(0, 4).map((c) => p1(c.share)).join() === '2.8,2.7,2.2,2.0', 'online-retail figures: 04장 순위 비중이 본문과 다름');
  console.assert(p1(GROWTH) === '82.6' && gbp(mo('2010-12').rev) === '£821,870' && gbp(mo('2011-11').rev) === '£1,500,763' && FULL.every((r) => r.rev <= mo('2011-11').rev), 'online-retail figures: Q2 성장률·최대 달이 본문과 다름', GROWTH);
  console.assert([...FULL].sort((a, b) => a.rev - b.rev).slice(0, 2).map((r) => `${r.m} ${gbp(r.rev)}`).join() === '2011-02 £523,465,2011-04 £528,302', 'online-retail figures: Q2 가장 낮은 달이 본문과 다름');
  console.assert(['2011-08', '2011-09', '2011-10', '2011-11'].map((m) => gbp(mo(m).rev)).join() === '£742,998,£1,057,643,£1,141,034,£1,500,763' && mo('2011-09').rev > mo('2011-08').rev && mo('2011-10').rev > mo('2011-09').rev && mo('2011-11').rev > mo('2011-10').rev, 'online-retail figures: Q2 석 달 연속 상승이 본문과 다름');
  console.assert(MONTHS.length === 13 && mo('2011-12').partial && gbp(mo('2011-12').rev) === '£469,785', 'online-retail figures: 2011-12 부분 월이 본문과 다름');
  console.assert(PRODUCTS === 4019 && [segN('upper_right'), segN('lower_right'), segN('lower_left'), segN('upper_left')].join() === '1996,1854,167,2' && Math.floor(PRODUCTS * 0.2) === BODY.top20n, 'online-retail figures: Q3 상품 수가 본문과 다름');
  console.assert(THRESH.map((r) => `${r.t}:${r.pct}`).join() === '500:66.95,1000:46.65,5000:16.72,10000:8.33' && p1(THRESH[2].pct) === '16.7', 'online-retail figures: Q4 기준선 비중이 본문과 다름');
  console.assert(GROUPS.map((g) => `${g.g} ${g.n} ${g.nov} ${g.fall}`).join() === 'vip 1720 13.1 35.5,non_vip 2611 15.3 41.5' && CUSTOMERS === 4331 && Math.floor(CUSTOMERS * 0.2) === BODY.custTop, 'online-retail figures: Q5 집단이 본문과 다름', GROUPS);
  console.assert(Math.round(BODY.median) === 304 && Math.round(BODY.mean) === 521 && BODY.bigPct.toFixed(1) === '0.9' && (BODY.big / BODY.orders * 100).toFixed(2) === '0.92', 'online-retail figures: Q4 본문 상수가 01장과 다름');
}

// ---- 종이 전용 짧은 글(01·07·08장): 본문 문장을 줄인 것만, 새 숫자 없이. 그림에 나오는 숫자는 글에서 뺐다. 본문을 고치면 여기도 같이.
// 그림의 at은 이 블록 순서를 센다(01장 첫 문단 뒤, 07장 문단마다 뒤, 08장 문단 뒤). 줄인 사실은 그림의 칩·눌러서 나오는 한 줄과 청사진 탭에 있다 ----
export const retailCopy: Record<Lang, PaperCopy> = {
  en: {
    '01': ['Online retail revenue is concentrated in a few countries, products and customers. That held for three of the five questions.'],
    '07': [
      '**Revenue is concentrated in the UK.** I did not calculate the growth potential of markets outside the UK.',
      '**Monthly revenue was highest in November 2011.** The surge coincides with the pre-Christmas season, but I did not test the cause.',
      '**The top products make most of the revenue, short of 80/20.** High revenue does not mean a product sells often.',
      '**Order values are skewed toward a few large orders.** An order is one invoice.',
      '**The top 20% of customers make most of their revenue.** I did not test why November peaks.',
    ],
    '08': ['This is one retailer’s transactions over one year, in the UK. Only same-day exact cancellations were removed.'],
  },
  ko: {
    '01': ['온라인 소매 매출은 국가, 상품, 고객에서 소수에 몰려 있었습니다. 다섯 질문 중 셋에서 그랬습니다.'],
    '07': [
      '**매출은 영국에 몰려 있습니다.** 영국 외 시장의 성장 가능성은 계산하지 않았습니다.',
      '**월 매출은 2011년 11월에 가장 컸습니다.** 크리스마스 전 시즌과 겹치지만, 원인은 검정하지 않았습니다.',
      '**상위 상품이 매출 대부분을 만들지만 80/20에는 못 미칩니다.** 매출이 크다고 자주 팔리는 것은 아닙니다.',
      '**주문 금액은 소수의 큰 주문 쪽으로 치우쳐 있습니다.** 주문은 인보이스 단위입니다.',
      '**상위 20% 고객이 이들 매출 대부분을 만듭니다.** 11월 피크의 이유는 검정하지 않았습니다.',
    ],
    '08': ['영국 한 업체의 한 해 거래입니다. 취소는 같은 날 정확히 상쇄되는 경우만 지웠습니다.'],
  },
};

// ---- 문구(새 라벨, 영·한). 본문 문장을 줄인 것만 ----
type Q = 'where' | 'when' | 'what' | 'much' | 'who';
const QS: Q[] = ['where', 'when', 'what', 'much', 'who'];
const BIG: Record<Q, string> = { where: `${UK}%`, when: `+${p1(GROWTH)}%`, what: `${BODY.top20}%`, much: `${p1(THRESH[2].pct)}%`, who: `${BODY.custPct}%` };
const T = {
  choose: { en: 'choose', ko: '고르기' },
  chip: {
    where: { en: ['Where', 'UK share'], ko: ['어디서', '영국 비중'] },
    when: { en: ['When', 'monthly growth'], ko: ['언제', '월 매출 증가'] },
    what: { en: ['What', 'top 20% products'], ko: ['무엇이', '상위 20% 상품'] },
    much: { en: ['How much', 'orders > £5,000'], ko: ['얼마에', '£5,000 초과 주문'] },
    who: { en: ['Who', 'top 20% customers'], ko: ['누가', '상위 20% 고객'] },
  },
  heroLabel: {
    where: { en: 'of revenue · the UK', ko: '매출 중 · 영국' },
    when: { en: 'monthly revenue · December 2010 → November 2011', ko: '월 매출 · 2010년 12월 → 2011년 11월' },
    what: { en: `of revenue · top 20% of ${num(PRODUCTS)} products (${BODY.top20n})`, ko: `매출 중 · 상품 ${num(PRODUCTS)}개 중 상위 20%(${BODY.top20n}개)` },
    much: { en: `of revenue · ${BODY.big} orders above £5,000 (${BODY.bigPct.toFixed(1)}%)`, ko: `매출 중 · £5,000 초과 주문 ${BODY.big}건(${BODY.bigPct.toFixed(1)}%)` },
    who: { en: `of their revenue · top 20% of ${num(CUSTOMERS)} customers with an ID (${BODY.custTop})`, ko: `이들 매출 중 · 고객 번호가 있는 ${num(CUSTOMERS)}명 중 상위 20%(${BODY.custTop}명)` },
  },
  heroLine: {
    where: { en: `The UK accounts for ${BODY.ukRev} of ${BODY.total}.`, ko: `영국이 ${BODY.total} 중 ${BODY.ukRev}입니다.` },
    when: { en: 'November 2011 is the biggest month. December 2011 has data only up to the 9th.', ko: '2011년 11월이 가장 큰 달입니다. 2011년 12월은 9일까지의 데이터입니다.' },
    what: { en: 'That falls short of 80%.', ko: '80%에는 못 미칩니다.' },
    much: { en: `Across ${num(BODY.orders)} orders, the median is £${Math.round(BODY.median)} and the mean is £${Math.round(BODY.mean)}.`, ko: `주문 ${num(BODY.orders)}건의 금액 중앙값은 £${Math.round(BODY.median)}, 평균은 £${Math.round(BODY.mean)}입니다.` },
    who: { en: 'Rows without a customer ID were left out of the customer question.', ko: '고객 번호가 없는 행은 고객 질문에서 뺐습니다.' },
  },
  rule: { en: 'NUMBERS LEAVE OUT SAME-DAY CANCELLED ORDERS · LIMITS IN CHAPTER 08', ko: '같은 날 취소된 주문을 뺀 숫자 · 한계는 08장' },
  ukLabel: { en: `of revenue · the UK · ${BODY.ukRev} of ${BODY.total}`, ko: `매출 중 · 영국 · ${BODY.total} 중 ${BODY.ukRev}` },
  incl: { en: 'TOP COUNTRIES OUTSIDE THE UK · SHARE OF TOTAL REVENUE, INCLUDING THE UK', ko: '영국을 뺀 상위 국가 · 영국을 포함한 전체 매출 대비 비중' },
  country: { Netherlands: { en: 'Netherlands', ko: '네덜란드' }, Ireland: { en: 'Ireland', ko: '아일랜드' }, Germany: { en: 'Germany', ko: '독일' }, France: { en: 'France', ko: '프랑스' }, Australia: { en: 'Australia', ko: '호주' } } as Record<string, Record<Lang, string>>,
  dec: { en: 'December 2011 (9 days)', ko: '2011년 12월(9일치)' },
  growLabel: { en: 'monthly revenue · December 2010 → November 2011', ko: '월 매출 · 2010년 12월 → 2011년 11월' },
  lowest: { en: `Lowest: February ${gbp(mo('2011-02').rev)} · April ${gbp(mo('2011-04').rev)}`, ko: `가장 낮음: 2월 ${gbp(mo('2011-02').rev)} · 4월 ${gbp(mo('2011-04').rev)}` },
  rise: { en: `Three months up: Aug ${gbp(mo('2011-08').rev)} → Sep ${gbp(mo('2011-09').rev)} → Oct ${gbp(mo('2011-10').rev)} → Nov`, ko: `석 달 연속 상승: 8월 ${gbp(mo('2011-08').rev)} → 9월 ${gbp(mo('2011-09').rev)} → 10월 ${gbp(mo('2011-10').rev)} → 11월` },
  partial: { en: `${gbp(mo('2011-12').rev)} · to the 9th, not a fall`, ko: `${gbp(mo('2011-12').rev)} · 9일까지, 감소 아님` },
  top20: { en: ['Top 20%', `${BODY.top20n} of ${num(PRODUCTS)}`], ko: ['상위 20%', `${num(PRODUCTS)}개 중 ${BODY.top20n}개`] },
  to80: { en: ['To reach 80%', `${BODY.to80}% (${BODY.to80n})`], ko: ['80%까지', `${BODY.to80}%(${BODY.to80n}개)`] },
  top20Label: { en: `of revenue · top 20% of products (${BODY.top20n} of ${num(PRODUCTS)})`, ko: `매출 중 · 상품 상위 20%(${num(PRODUCTS)}개 중 ${BODY.top20n}개)` },
  to80Label: { en: `of products (${BODY.to80n}) to reach 80% of revenue`, ko: `매출 80%에 닿는 데 필요한 상품 비율(${BODY.to80n}개)` },
  cell: { en: '1 cell = 1% of products', ko: '한 칸 = 상품의 1%' },
  freqTitle: { en: 'TOP 20 PRODUCTS BY REVENUE · RANK BY FREQUENCY (ROWS)', ko: '매출 상위 20개 상품 · 빈도(행 수) 순위' },
  inTop: { en: `${BODY.inTop} within the top ${BODY.freqTop} by frequency`, ko: `${BODY.inTop}개는 빈도 ${BODY.freqTop}위 안` },
  r11: { en: `#11 → ${BODY.r11}rd`, ko: `11위 → ${BODY.r11}위` },
  r12: { en: `#12 → ${num(BODY.r12)}th`, ko: `12위 → ${num(BODY.r12)}위` },
  above: { en: (t: number) => `of revenue · orders above £${num(t)}`, ko: (t: number) => `매출 중 · £${num(t)} 초과 주문` },
  bigNote: { en: `${BODY.big} orders · ${BODY.bigPct}% of all orders`, ko: `${BODY.big}건 · 전체 주문의 ${BODY.bigPct}%` },
  handle: { en: 'Order value threshold', ko: '주문 금액 기준선' },
  median: { en: `median £${BODY.median}`, ko: `중앙값 £${BODY.median}` },
  mean: { en: `mean £${BODY.mean}`, ko: `평균 £${BODY.mean}` },
  p99: { en: `top 1% (> £${num(BODY.p99)}): ${BODY.p99n} orders, ${BODY.p99pct}%`, ko: `상위 1%(£${num(BODY.p99)} 초과): ${BODY.p99n}건, ${BODY.p99pct}%` },
  max: { en: `largest £${num(BODY.maxOrder)}`, ko: `최대 £${num(BODY.maxOrder)}` },
  orders: { en: `${num(BODY.orders)} ORDERS · ONE ORDER = ONE INVOICE`, ko: `주문 ${num(BODY.orders)}건 · 주문 = 인보이스` },
  wholesale: { en: 'Wholesale? Cannot be checked: no customer-type column', ko: '도매인가? 고객 유형 열이 없어 확인 불가' },
  vip: { en: ['VIP', `${num(GROUPS[0].n)} customers`], ko: ['VIP', `${num(GROUPS[0].n)}명`] },
  rest: { en: ['Others', `${num(GROUPS[1].n)} customers`], ko: ['나머지', `${num(GROUPS[1].n)}명`] },
  whoLabel: { en: `of their revenue · top 20% of ${num(CUSTOMERS)} customers with an ID (${BODY.custTop})`, ko: `이들 매출 중 · 고객 번호가 있는 ${num(CUSTOMERS)}명 중 상위 20%(${BODY.custTop}명)` },
  shareOfGroup: { en: 'SHARE OF THE GROUP’S REVENUE', ko: '그 집단 매출 중 비중' },
  nov: { en: 'November 2011', ko: '2011년 11월' },
  fall: { en: 'September–November', ko: '9–11월' },
  vipRule: { en: 'VIP: revenue and order count both above the median · both groups peak in November 2011', ko: 'VIP: 매출과 주문 수 모두 중앙값 초과 · 두 집단 모두 2011년 11월이 최대' },
  causes: { en: ['CAUSES', 'NOT', 'TESTED'], ko: ['원인은', '검정 안 함'] },
  groups: { en: ['REVENUE NUMBERS AND CLEANING', 'SCOPE AND PERIOD', 'INTERPRETATION AND CHECKS'], ko: ['매출 숫자와 정제', '범위와 기간', '해석과 검증'] },
  segTitle: { en: `PRODUCT GROUPS · ${num(PRODUCTS)}`, ko: `상품 구간 · ${num(PRODUCTS)}개` },
};
/** 08장 칩: [묶음, 이름, 눌러서 나오는 한 줄(본문 08장 문장을 줄인 것)] */
type Lim = { g: number; en: [string, string]; ko: [string, string] };
const LIMS: Record<string, Lim> = {
  sameDay: { g: 0, en: ['Same day only', 'Only exact same-day cancellations were removed. Partial cancellations were not.'], ko: ['같은 날만', '같은 날 정확히 상쇄되는 취소만 지웠고, 부분 취소는 지우지 않았습니다.'] },
  unpaired: { g: 0, en: ['6,117 · 383', '6,117 cancellation rows with an ID have no matching sale. 383 without an ID, and pre-December 2010 orders, cannot be paired.'], ko: ['6,117 · 383', '고객 번호가 있는 취소 6,117행은 대응 판매가 없습니다. 번호 없는 383행과 2010년 12월 이전 주문은 짝지을 수 없습니다.'] },
  gross: { g: 0, en: ['Gross', 'Revenue is gross, so net revenue and returns were not examined.'], ko: ['총매출', '총매출 기준이라 순매출과 반품은 보지 않았습니다.'] },
  rule: { g: 0, en: ['18.6%', 'The rule came after the EDA. Without it, orders above £5,000 make 18.6%, not 16.7%; with other days, 16.5%.'], ko: ['18.6%', '규칙은 EDA 뒤에 추가했습니다. 규칙이 없으면 £5,000 초과 주문 비중은 16.7%가 아니라 18.6%, 다른 날까지 지우면 16.5%입니다.'] },
  noId: { g: 0, en: ['24.93%', 'Rows without a customer ID (24.93%) were left out of the customer question.'], ko: ['24.93%', '고객 번호가 없는 행(24.93%)은 고객 질문에서 뺐습니다.'] },
  one: { g: 1, en: ['One retailer', `The UK is ${UK}% of revenue, so the findings cannot be stretched to other countries or businesses.`], ko: ['한 업체', `영국이 매출의 ${UK}%라서 다른 국가나 다른 업체로 넓혀 말할 수 없습니다.`] },
  q1: { g: 1, en: ['Q1, second half', 'Growth outside the UK was not answered: no per-country trend was calculated.'], ko: ['Q1 뒷부분', '국가별 추이를 계산하지 않아 영국 외 성장 가능성에는 답하지 못했습니다.'] },
  year: { g: 1, en: ['One year', 'December 2011 runs to the 9th and November appears once. Seasonality is one year’s flow.'], ko: ['한 해', '2011년 12월은 9일까지, 11월은 한 번만 나옵니다. 계절성은 한 해의 흐름입니다.'] },
  untested: { g: 2, en: ['Not tested', 'The November surge, the VIP November peak and the wholesale look were not tested. There is no customer-type column.'], ko: ['미검정', '11월 급등, VIP의 11월 피크, 도매로 보인다는 설명은 검정하지 않았습니다. 고객 유형 열이 없습니다.'] },
  chance: { g: 2, en: ['No stats test', 'With no statistical tests, I cannot say the concentration is not due to chance.'], ko: ['통계 검정 없음', '통계 검정이 없어서 집중이 우연이 아니라는 말은 하지 못합니다.'] },
  tests: { g: 2, en: ['Tests', 'No asserts. The only automated tests cover the cancellation rule. No recalculation in another tool.'], ko: ['테스트', 'assert가 없고 자동화 테스트는 취소 규칙 하나뿐이며, 다른 도구로 다시 계산하지 않았습니다.'] },
  cut: { g: 2, en: ['≥ vs >', 'Products split at or above the median, VIP above it. Changing the rules changes the group sizes.'], ko: ['이상 vs 초과', '상품은 중앙값 이상, VIP는 초과로 나눴습니다. 기준을 바꾸면 구간 크기가 달라집니다.'] },
};
const LIM_KEYS = Object.keys(LIMS);

// ---- 그리기 도우미(airbnb-nyc.ts와 같은 모양) ----
const cap = (k: Kit, x: number, y: number, s: string, em: number, o: { anchor?: 'start' | 'middle' | 'end'; maxW?: number; w?: 400 | 700; ink?: 'ink' | 'ink2' } = {}) =>
  k.text(x, y, s, { size: 0.62 * em, lh: 0.62 * em * 1.3, font: 'mono', ink: o.ink ?? 'ink2', w: o.w, anchor: o.anchor, maxW: o.maxW, soft: true });
const tag = (k: Kit, x: number, y: number, s: string, em: number) => {
  const size = 0.55 * em;
  const w = k.text(x + 0.5 * em, y, s.toUpperCase(), { size, font: 'mono', ink: 'ink2' }).w;
  k.rect(x, y - size * 1.15, w + em, size * 1.7, { ink: 'line', w: 1, dash: [3, 2], c: MARK });
  return w + em;
};
const narrow = (w: number, em: number) => w < 26 * em;
const chipBox = (k: Kit, x: number, y: number, w: number, h: number, on: boolean) => k.rect(x, y, w, h, { ink: on ? 'ink' : 'line', w: on ? 1.5 : 1 }, on ? { ink: 'ink', c: MARK, a: 0.45 } : { ink: 'ink', a: 0.03 });
/** 큰 숫자(주인공) + 밑줄. 돌려주는 값은 글 폭 */
const HERO = 5.5;
const HERO_UP = 5.0;
/** 좁은 종이: 큰 숫자 5.0em(허용 하한), 차지하는 높이 4.6em */
const up = (w: number, em: number) => (w < 26 * em ? 4.6 : HERO_UP) * em;
const heroSize = (w: number, em: number) => (w < 26 * em ? 5.0 : HERO) * em;
const big = (k: Kit, x: number, by: number, w: number, s: string, em: number, size = heroSize(w, em)) => {
  const bw = k.text(x - 0.01 * w, by, s, { size, font: 'mono', w: 700 }).w;
  k.rect(x, by + 0.42 * em, bw - 0.02 * w, 0.3 * em, undefined, { ink: 'ink', c: MARK });
  return bw;
};
const pairH = (w: number, em: number) => (w < 26 * em ? 3.4 : 2.8) * em;
/** 두 칸 고르기 칩(왼쪽 위): 위 줄 굵게, 아래 줄 보조 */
const pair = (k: Kit, x: number, y: number, w: number, em: number, key: string, opts: [string, [string, string]][], sel: string): Region[] => {
  const cw = Math.min(9.5 * em, (w - 0.3 * em) / 2);
  const ch = pairH(w, em);
  const out = opts.map(([v, [a, b]], i): Region => {
    const cx = x + i * (cw + 0.3 * em);
    const on = v === sel;
    chipBox(k, cx, y, cw, ch, on);
    cap(k, cx + 0.5 * em, y + 1.1 * em, a, em, { ink: 'ink', w: 700 });
    cap(k, cx + 0.5 * em, y + 2.0 * em, b, em, { ink: on ? 'ink' : 'ink2' });
    return { kind: 'press', key, value: v, on, label: `${a}, ${b}`, x: cx, y, w: cw, h: ch };
  });
  return out;
};

/** 01장: 큰 숫자 하나 + 칩 다섯(누르면 큰 숫자와 아래 두 줄이 바뀐다) + 같은 시야에 규칙·한계 한 줄 */
const asQ = (v: unknown): Q => (QS.includes(v as Q) ? (v as Q) : 'where');
const heroChips = (w: number, em: number) => (narrow(w, em) ? 2 * 3.5 : 3.7) * em + 0.3 * em;
const hero: PaperFigure = {
  id: 'hero',
  chapter: '01',
  at: 0,
  withPrev: true,
  init: { q: 'where' },
  height: (w, em) => heroChips(w, em) + up(w, em) + (narrow(w, em) ? 9.0 : 8.0) * em,
  draw({ k, x, y, w, em, lang, state }) {
    const n = narrow(w, em);
    const cols = n ? 3 : 5;
    const gap = 0.3 * em;
    const tw = (w - gap * (cols - 1)) / cols;
    const sel = asQ(state.q);
    const regions: Region[] = QS.map((q, i) => {
      const tx = x + (i % cols) * (tw + gap);
      const ty = y + Math.floor(i / cols) * (n ? 3.5 : 2.9) * em;
      const on = q === sel;
      const h = (n ? 3.2 : 3.4) * em; // 넓은 종이는 아래 줄이 두 줄까지
      chipBox(k, tx, ty, tw, h, on);
      cap(k, tx + 0.4 * em, ty + 1.05 * em, T.chip[q][lang][0], em, { ink: 'ink', w: 700 });
      cap(k, tx + 0.4 * em, ty + 1.95 * em, T.chip[q][lang][1], em, { ink: on ? 'ink' : 'ink2', maxW: tw - 0.6 * em });
      return { kind: 'press', key: 'q', value: q, on, label: T.chip[q][lang].join(', '), x: tx, y: ty, w: tw, h };
    });
    const by = y + heroChips(w, em) + up(w, em);
    big(k, x, by, w, BIG[sel], em);
    const l = k.text(x, by + 2.1 * em, T.heroLabel[sel][lang], { size: 0.8 * em, lh: 0.8 * em * 1.3, font: 'mono', w: 700, maxW: w, soft: true });
    k.text(x, by + 2.1 * em + l.lines * 0.8 * em * 1.3 + 0.5 * em, T.heroLine[sel][lang], { size: 0.8 * em, lh: 0.8 * em * 1.35, font: 'body', ink: 'ink2', maxW: w, soft: true });
    const fy = y + heroChips(w, em) + up(w, em) + (n ? 9.0 : 8.0) * em;
    k.rect(x, fy - (n ? 2.2 : 1.8) * em, w, 1, undefined, { ink: 'line' });
    cap(k, x, fy - (n ? 1.3 : 0.8) * em, T.rule[lang], em, { maxW: w });
    return regions;
  },
  alt: (state, lang) => { const q = asQ(state.q); return `${T.chip[q][lang][0]}: ${BIG[q]} ${T.heroLabel[q][lang]}. ${T.heroLine[q][lang]} ${T.rule[lang]}.`; },
};

/** 07장 Q1: 큰 84.4% + 매출 100% 가로 막대(영국 + 상위 5개국 + 나머지) + 나라 줄 다섯(하나 선택 → 막대에서 그 나라 칸이 강조된다) */
const asC = (v: unknown) => Math.max(0, Math.min(COUNTRIES.length - 1, Math.round(Number(v ?? 0)) || 0));
const cRow = (w: number, em: number) => (narrow(w, em) ? 3.4 : 3.6) * em;
const q1Top = (w: number, em: number) => up(w, em) + (2.9 + (narrow(w, em) ? 2.0 : 3.0) + (narrow(w, em) ? 4.6 : 2.8)) * em;
const cRows = (w: number, em: number) => (narrow(w, em) ? Math.ceil(COUNTRIES.length / 2) : COUNTRIES.length);
const where: PaperFigure = {
  id: 'where',
  chapter: '07',
  at: 0,
  withPrev: true,
  init: { c: '0' },
  height: (w, em) => q1Top(w, em) + cRows(w, em) * cRow(w, em) + 0.4 * em,
  draw({ k, x, y, w, em, lang, state }) {
    const n = narrow(w, em);
    const sel = asC(state.c);
    const by = y + up(w, em);
    big(k, x, by, w, `${UK}%`, em);
    cap(k, x, by + 1.7 * em, T.ukLabel[lang], em, { ink: 'ink', w: 700, maxW: w });
    if (!n) tag(k, x + w - 5.2 * em, y + 0.9 * em, T.choose[lang], em);
    // 100% 막대: 영국(강조색) → 상위 5개국(고른 나라는 잉크 테두리 + 진하게) → 나머지(옅게)
    const barY = by + 2.9 * em;
    const barH = (n ? 1.6 : 2.2) * em;
    const X = (p: number) => x + (p / 100) * w;
    k.rect(x, barY, X(UK) - x, barH, { ink: 'ink', w: 1 }, { ink: 'ink', c: MARK });
    let acc = UK;
    COUNTRIES.forEach((c, i) => {
      const on = i === sel;
      k.rect(X(acc), barY, X(acc + c.share) - X(acc), barH, on ? { ink: 'ink', w: 1.5 } : { ink: 'bg', w: 0.6 }, { ink: 'ink', a: on ? 0.75 : 0.35 - i * 0.04 });
      acc += c.share;
    });
    k.rect(X(acc), barY, x + w - X(acc), barH, { ink: 'line', w: 1 }, { ink: 'ink', a: 0.06 });
    // 고른 나라 칸에서 아래 줄로 잇는 짧은 선
    const sx = X(UK + COUNTRIES.slice(0, sel).reduce((a, c) => a + c.share, 0) + COUNTRIES[sel].share / 2);
    const y0 = y + q1Top(w, em);
    k.line([[sx, barY + barH], [sx, barY + barH + 0.8 * em]], { ink: 'ink', w: 1.5 });
    cap(k, x, y0 - (n ? 1.8 : 0.9) * em, T.incl[lang], em, { maxW: w }); // 좁은 종이는 두 줄
    const rh = cRow(w, em);
    const max = COUNTRIES[0].share;
    const labelW = (n ? 6.2 : 7.4) * em;
    const valW = (n ? 7.6 : 9.2) * em;
    if (n) {
      const cw = (w - 0.3 * em) / 2;
      return COUNTRIES.map((c, i): Region => {
        const cx = x + (i % 2) * (cw + 0.3 * em);
        const ry = y0 + Math.floor(i / 2) * rh;
        const on = i === sel;
        chipBox(k, cx, ry, cw, rh - 0.3 * em, on);
        const nm = T.country[c.name][lang];
        cap(k, cx + 0.4 * em, ry + 1.15 * em, nm, em, { ink: 'ink', w: 700 });
        cap(k, cx + 0.4 * em, ry + 2.15 * em, `${gbp(c.rev)} · ${c.share}%`, em, { ink: on ? 'ink' : 'ink2' });
        return { kind: 'press', key: 'c', value: String(i), on, label: `${nm}: ${gbp(c.rev)}, ${c.share}%`, x: cx, y: ry, w: cw, h: rh - 0.3 * em };
      });
    }
    return COUNTRIES.map((c, i): Region => {
      const ry = y0 + i * rh;
      const on = i === sel;
      if (on) k.rect(x, ry + 0.15 * em, w, rh - 0.3 * em, { ink: 'ink', w: 1.5 }, { ink: 'ink', c: MARK, a: 0.18 });
      const nm = T.country[c.name][lang];
      cap(k, x + 0.4 * em, ry + rh / 2 + 0.22 * em, nm, em, { ink: 'ink', w: on ? 700 : 400 });
      k.rect(x + labelW, ry + rh / 2 - 0.45 * em, ((w - labelW - valW) * c.share) / max, 0.9 * em, on ? { ink: 'ink', w: 1 } : undefined, on ? { ink: 'ink', c: MARK } : { ink: 'ink', a: 0.3 });
      cap(k, x + w - 0.4 * em, ry + rh / 2 + 0.22 * em, `${gbp(c.rev)} · ${c.share}%`, em, { ink: 'ink', w: on ? 700 : 400, anchor: 'end' });
      return { kind: 'press', key: 'c', value: String(i), on, label: `${nm}: ${gbp(c.rev)}, ${c.share}%`, x, y: ry, w, h: rh };
    });
  },
  alt: (state, lang) => { const c = COUNTRIES[asC(state.c)]; return `${UK}% ${T.ukLabel[lang]}. ${T.incl[lang]}: ${COUNTRIES.map((r) => `${T.country[r.name][lang]} ${gbp(r.rev)} (${r.share}%)`).join(', ')}. ${T.country[c.name][lang]}: ${gbp(c.rev)}, ${c.share}%.`; },
};

/** 07장 Q2: 큰 +82.6% + 월별 막대(2010-12와 2011-11 강조, 2월·4월 최저, 8월부터 석 달 상승 화살표). 토글을 켜면 2011-12(9일치)가 빗금 막대로 나타난다 */
const q2Chart = (w: number, em: number) => (narrow(w, em) ? 0.4 : 0.5) * w;
const q2Top = (w: number, em: number) => (2.8 + 0.6 + 3.6) * em + up(w, em);
const MON = { en: ['D', 'J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'], ko: ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] };
const when: PaperFigure = {
  id: 'when',
  chapter: '07',
  at: 1,
  withPrev: true,
  init: { dec: false },
  height: (w, em) => q2Top(w, em) + q2Chart(w, em) + (narrow(w, em) ? 7.8 : 6.0) * em,
  draw({ k, x, y, w, em, lang, state, hint }) {
    const n = narrow(w, em);
    const on = !!state.dec;
    // 토글(스위치 + 이름 + 꼬리표)
    const sh = 1.3 * em;
    const sw = 2.4 * em;
    const sy = y + 0.75 * em;
    k.rect(x, sy, sw, sh, { ink: 'ink', w: 1.5 }, on ? { ink: 'ink', c: MARK } : { ink: 'ink', a: 0.05 });
    k.circle(on ? x + sw - sh / 2 : x + sh / 2, sy + sh / 2, sh * 0.36, { ink: 'ink', w: 1.5 }, { ink: on ? 'ink' : 'bg' });
    const lw = cap(k, x + sw + 0.5 * em, sy + sh * 0.75, T.dec[lang], em, { ink: 'ink', w: 700 }).w;
    const tw = n ? 0 : tag(k, x + sw + lw + 1.2 * em, sy + sh * 0.75, hint.toggle, em);
    const regions: Region[] = [{ kind: 'toggle', key: 'dec', on, label: T.dec[lang], x, y: y + 0.3 * em, w: sw + lw + tw + 1.7 * em, h: 2.2 * em }];
    const by = y + (2.8 + 0.6) * em + up(w, em);
    big(k, x, by, w, `+${p1(GROWTH)}%`, em);
    cap(k, x, by + 1.7 * em, T.growLabel[lang], em, { ink: 'ink', w: 700, maxW: w });
    // 막대
    const top = y + q2Top(w, em);
    const base = top + q2Chart(w, em);
    const left = x + 0.2 * em;
    const slot = (w - 0.2 * em) / MONTHS.length;
    const bw = slot * 0.64;
    const Y = (v: number) => base - (v / 1.6e6) * (base - top);
    for (const v of [0, 500000, 1000000, 1500000]) k.rect(x, Y(v), w, 1, undefined, { ink: 'ink', a: v ? 0.08 : 0.3 });
    const hot = ['2010-12', '2011-11'];
    const low = ['2011-02', '2011-04'];
    const cx = (i: number) => left + i * slot + slot / 2;
    MONTHS.forEach((r, i) => {
      if (r.partial && !on) { k.rect(cx(i) - bw / 2, base - 0.6 * em, bw, 0.6 * em, { ink: 'line', w: 1, dash: [3, 2] }); return; } // 꺼짐: 자리만 점선
      const bx = cx(i) - bw / 2;
      const h = base - Y(r.rev);
      if (r.partial) { k.rect(bx, base - h, bw, h, { ink: 'ink', w: 1.2 }); k.hatch(bx, base - h, bw, h, 0.45 * em, { ink: 'ink', w: 1, c: MARK }); }
      else if (hot.includes(r.m)) k.rect(bx, base - h, bw, h, { ink: 'ink', w: 1.2 }, { ink: 'ink', c: MARK });
      else k.rect(bx, base - h, bw, h, undefined, { ink: 'ink', a: low.includes(r.m) ? 0.55 : 0.25 });
      cap(k, cx(i), base + 1.0 * em, MON[lang][i], em, { anchor: 'middle', ink: hot.includes(r.m) ? 'ink' : 'ink2', w: hot.includes(r.m) ? 700 : 400 });
    });
    cap(k, cx(0), base + 1.9 * em, '2010', em, { anchor: 'middle' });
    cap(k, cx(1) - slot * 0.3, base + 1.9 * em, '2011', em);
    cap(k, cx(0) - bw / 2, Y(mo('2010-12').rev) - 0.5 * em, gbp(mo('2010-12').rev), em, { ink: 'ink', w: 700 });
    cap(k, cx(11) + bw / 2, Y(mo('2011-11').rev) - 0.5 * em, gbp(mo('2011-11').rev), em, { ink: 'ink', w: 700, anchor: 'end' });
    // 8월 → 11월 석 달 상승: 막대 위로 띄운 꺾은 화살표
    const rise: Pt[] = [8, 9, 10].map((i) => [cx(i), Y(MONTHS[i].rev) - 1.2 * em]);
    k.line(rise, { ink: 'ink', w: 2 });
    k.arrow(rise[2], [cx(11) - bw * 0.75, Y(mo('2011-11').rev) + 0.4 * em], { ink: 'ink', w: 2 }, 0.45 * em); // 11월 막대 옆에서 멈춘다(위 금액과 겹치지 않게)
    // 2월·4월 최저 표시(막대 아래 점)
    const fy = base + (n ? 3.6 : 3.4) * em;
    const a = cap(k, x, fy, T.lowest[lang], em, { maxW: w });
    const b = cap(k, x, fy + a.lines * 0.62 * em * 1.3 + 0.2 * em, T.rise[lang], em, { maxW: w, ink: 'ink' });
    if (on) cap(k, x, fy + (a.lines + b.lines) * 0.62 * em * 1.3 + 0.4 * em, `${T.dec[lang]}: ${T.partial[lang]}`, em, { maxW: w, ink: 'ink', w: 700 }); // 부분 월 설명(켰을 때만, 그림 높이 안)
    return regions;
  },
  alt: (state, lang) => `+${p1(GROWTH)}% ${T.growLabel[lang]}: ${gbp(mo('2010-12').rev)} → ${gbp(mo('2011-11').rev)}. ${T.lowest[lang]}. ${T.rise[lang]}.${state.dec ? ` ${T.dec[lang]}: ${T.partial[lang]}.` : ''}`,
};

/** 07장 Q3: 상품 100칸 격자(칸 = 상품의 1%) + 고르기 둘(상위 20% / 80%까지) → 칠한 칸과 큰 숫자가 바뀐다. 아래 작은 띠: 매출 상위 20개 상품의 빈도 순위(세 사실만) */
type Cut = 'top20' | 'to80';
const asCut = (v: unknown): Cut => (v === 'to80' ? 'to80' : 'top20');
const gridW = (w: number, em: number) => (narrow(w, em) ? 0.4 : 0.5) * w;
const what: PaperFigure = {
  id: 'what',
  chapter: '07',
  at: 2,
  withPrev: true,
  init: { cut: 'top20' },
  height: (w, em) => pairH(w, em) + up(w, em) + 3.2 * em + gridW(w, em) + 7.6 * em,
  draw({ k, x, y, w, em, lang, state }) {
    const n = narrow(w, em);
    const sel = asCut(state.cut);
    const regions = pair(k, x, y, w, em, 'cut', [['top20', T.top20[lang] as [string, string]], ['to80', T.to80[lang] as [string, string]]], sel);
    if (!n) tag(k, x + w - 5.2 * em, y + 1.7 * em, T.choose[lang], em);
    const by = y + pairH(w, em) + up(w, em);
    big(k, x, by, w, `${sel === 'top20' ? BODY.top20 : BODY.to80}%`, em);
    cap(k, x, by + 1.7 * em, (sel === 'top20' ? T.top20Label : T.to80Label)[lang], em, { ink: 'ink', w: 700, maxW: w });
    // 격자: 위 왼쪽부터 칠한다(정수 칸 + 마지막 칸은 비율만큼)
    const gy = by + 3.2 * em;
    const g = gridW(w, em);
    const c = g / 10;
    const fill = sel === 'top20' ? 20 : BODY.to80;
    for (let i = 0; i < 100; i++) {
      const cx = x + (i % 10) * c;
      const cy = gy + Math.floor(i / 10) * c;
      k.rect(cx + 1, cy + 1, c - 2, c - 2, { ink: 'line', w: 1 }, { ink: 'ink', a: 0.03 });
      const f = Math.max(0, Math.min(1, fill - i));
      if (f > 0) k.rect(cx + 1, cy + 1, (c - 2) * f, c - 2, f === 1 ? { ink: 'ink', w: 1 } : undefined, { ink: 'ink', c: MARK });
    }
    // 격자 오른쪽(좁은 종이는 아래 줄에 합침): 칸 설명과 두 기준
    const rx = x + g + 1.0 * em;
    const rw = x + w - rx;
    if (!n) {
      cap(k, rx, gy + 0.6 * em, T.cell[lang], em, { maxW: rw });
      cap(k, rx, gy + 2.2 * em, `${T.top20[lang][0]}: ${T.top20[lang][1]}`, em, { ink: 'ink', w: sel === 'top20' ? 700 : 400, maxW: rw });
      cap(k, rx, gy + 3.2 * em, `${T.to80[lang][0]}: ${T.to80[lang][1]}`, em, { ink: 'ink', w: sel === 'to80' ? 700 : 400, maxW: rw });
    } else cap(k, rx, gy + 0.6 * em, T.cell[lang], em, { maxW: rw });
    // 아래 띠: 매출 순위 1~20(18개는 빈도 113위 안, 11위·12위만 밖)
    const fy = gy + g + 1.6 * em;
    cap(k, x, fy, T.freqTitle[lang], em, { maxW: w });
    const dy = fy + 2.0 * em;
    const step = (w - 1.0 * em) / 19;
    const X = (r: number) => x + 0.5 * em + (r - 1) * step;
    k.rect(x, dy, w, 1, undefined, { ink: 'line' });
    for (let r = 1; r <= 20; r++) {
      const out = r === 11 || r === 12;
      k.circle(X(r), dy, 0.32 * em, { ink: 'ink', w: out ? 1.8 : 1 }, out ? { ink: 'ink', c: MARK } : { ink: 'ink' });
    }
    cap(k, X(1), dy + 1.3 * em, '1', em, { anchor: 'middle' });
    cap(k, X(20), dy + 1.3 * em, '20', em, { anchor: 'middle' });
    cap(k, X(11) - 0.5 * em, dy - 0.8 * em, T.r11[lang], em, { anchor: 'end', ink: 'ink', w: 700 });
    cap(k, X(12) + 0.5 * em, dy - 0.8 * em, T.r12[lang], em, { ink: 'ink', w: 700 });
    cap(k, x, dy + 2.5 * em, `● ${T.inTop[lang]}`, em, { maxW: w });
    return regions;
  },
  alt: (state, lang) => { const s = asCut(state.cut); return `${s === 'top20' ? BODY.top20 : BODY.to80}% ${(s === 'top20' ? T.top20Label : T.to80Label)[lang]}. ${T.freqTitle[lang]}: ${T.inTop[lang]}; ${T.r11[lang]}; ${T.r12[lang]}.`; },
};

/** 07장 Q4: 주문 금액 로그 축 + 끄는 기준선(£500·£1,000·£5,000·£10,000에만 선다) → 기준선 위 주문의 매출 비중이 큰 숫자로. 축 아래 작은 표식(중앙값, 평균, 상위 1%, 최대) */
// 끌기 값 = round(100 × log10(기준)): 270·300·370·400. 사이 값은 가장 가까운 기준으로 읽는다(그림은 늘 네 기준 중 하나에 선다)
const LV = THRESH.map((r) => Math.round(100 * Math.log10(r.t)));
const asT = (v: unknown) => { const x = Number(v ?? LV[2]); return LV.reduce((b, l, i) => (Math.abs(l - x) < Math.abs(LV[b] - x) ? i : b), 0); };
const q4Band = (w: number, em: number) => (narrow(w, em) ? 0.34 : 0.4) * w;
const much: PaperFigure = {
  id: 'much',
  chapter: '07',
  at: 3,
  withPrev: true,
  init: { t: LV[2] },
  height: (w, em) => (2.0 + 4.6) * em + up(w, em) + q4Band(w, em) + (narrow(w, em) ? 10.4 : 9.6) * em,
  draw({ k, x, y, w, em, lang, state, hint }) {
    const n = narrow(w, em);
    const i = asT(state.t);
    const th = THRESH[i];
    tag(k, x, y + 0.9 * em, hint.drag, em);
    const by = y + 2.0 * em + up(w, em);
    big(k, x, by, w, `${th.pct}%`, em);
    cap(k, x, by + 1.7 * em, T.above[lang](th.t), em, { ink: 'ink', w: 700, maxW: w });
    if (th.t === 5000) cap(k, x, by + 2.6 * em, T.bigNote[lang], em, { ink: 'ink' });
    // 로그 축 £100 ~ £60,000
    const top = by + 4.6 * em;
    const base = top + q4Band(w, em);
    const lo = 2;
    const hi = Math.log10(60000);
    const X = (v: number) => x + ((Math.log10(v) - lo) / (hi - lo)) * w;
    const tx = X(th.t);
    k.rect(tx, top, x + w - tx, base - top, undefined, { ink: 'ink', c: MARK, a: 0.45 }); // 기준선 위 주문
    k.rect(x, base, w, 1.5, undefined, { ink: 'ink' });
    THRESH.forEach((r, j) => {
      k.rect(X(r.t) - 0.5, base - 0.3 * em, 1, 0.3 * em, undefined, { ink: 'ink' }); // 기준 값은 축 위에(아래는 표식 자리)
      cap(k, j === 3 ? X(r.t) + 0.25 * em : X(r.t) - 0.25 * em, base - 0.7 * em, `£${num(r.t)}`, em, { anchor: j === 3 ? 'start' : 'end', ink: 'ink', w: j === i ? 700 : 400 }); // 눈금 왼쪽에(손잡이 선과 겹치지 않게), £10,000만 오른쪽
    });
    // 기준선 손잡이
    k.rect(tx - 1.25, top - 0.4 * em, 2.5, base - top + 0.4 * em, undefined, { ink: 'ink' });
    k.rect(tx - 0.7 * em, top - 0.85 * em, 1.4 * em, 0.9 * em, { ink: 'ink', w: 1 }, { ink: 'ink', c: MARK });
    // 표식: 축 위 작은 삼각형 + 아래 줄로 내린 이름
    // 줄 순서: mean이 첫 줄, median이 둘째 줄(mean 점선이 첫 줄에서 끝나 median 라벨을 지나지 않는다)
    const marks: [number, string][] = [[BODY.mean, T.mean[lang]], [BODY.median, T.median[lang]], [BODY.p99, T.p99[lang]], [BODY.maxOrder, T.max[lang]]];
    marks.forEach(([v, s], j) => {
      const mx = X(v);
      const ly = base + (1.6 + (j === 3 ? 0 : j) * 1.0) * em; // 최대는 오른쪽 끝이라 첫 줄에
      k.path([[[mx, base + 0.1 * em], [mx - 0.3 * em, base + 0.6 * em], [mx + 0.3 * em, base + 0.6 * em]]], undefined, { ink: 'ink' }, { close: true });
      k.line([[mx, base + 0.6 * em], [mx, ly - 0.5 * em]], { ink: 'ink', w: 1, dash: [2, 2], a: 0.6 });
      cap(k, j === 3 ? mx - 0.3 * em : mx + 0.3 * em, ly, s, em, { anchor: j === 3 ? 'end' : 'start', ink: 'ink', maxW: j === 3 ? mx - x : x + w - mx - 0.3 * em });
    });
    const fy = base + (n ? 7.4 : 6.8) * em;
    k.rect(x, fy - 0.9 * em, w, 1, undefined, { ink: 'line' });
    cap(k, x, fy, T.orders[lang], em, { maxW: w });
    cap(k, x, fy + (n ? 1.9 : 1.0) * em, T.wholesale[lang], em, { maxW: w, ink: 'ink' });
    return [{ kind: 'drag', key: 't', axis: 'x', min: LV[0], max: LV[3], step: 10, snaps: LV, value: LV[i], valueText: `£${num(th.t)}: ${th.pct}%`, label: T.handle[lang], x: X(THRESH[0].t), y: top - 0.85 * em, w: X(THRESH[3].t) - X(THRESH[0].t), h: base - top + 0.85 * em }];
  },
  alt: (state, lang) => { const th = THRESH[asT(state.t)]; return `${th.pct}% ${T.above[lang](th.t)}.${th.t === 5000 ? ` ${T.bigNote[lang]}.` : ''} ${THRESH.map((r) => `£${num(r.t)}: ${r.pct}%`).join(', ')}. ${T.median[lang]}, ${T.mean[lang]}, ${T.p99[lang]}, ${T.max[lang]}. ${T.wholesale[lang]}.`; },
};

/** 07장 Q5: 큰 73.9% + 집단 고르기(VIP / 나머지) → 그 집단의 11월·9–11월 비중 막대(다른 집단은 얇은 표식) */
type Grp = 'vip' | 'non_vip';
const asG = (v: unknown): Grp => (v === 'non_vip' ? 'non_vip' : 'vip');
const g5Row = (w: number, em: number) => (narrow(w, em) ? 4.6 : 6.4) * em;
const who: PaperFigure = {
  id: 'who',
  chapter: '07',
  at: 4,
  withPrev: true,
  init: { g: 'vip' },
  height: (w, em) => pairH(w, em) + up(w, em) + 4.2 * em + 2 * g5Row(w, em) + (narrow(w, em) ? 3.6 : 2.6) * em,
  draw({ k, x, y, w, em, lang, state }) {
    const n = narrow(w, em);
    const sel = asG(state.g);
    const regions = pair(k, x, y, w, em, 'g', [['vip', T.vip[lang] as [string, string]], ['non_vip', T.rest[lang] as [string, string]]], sel);
    if (!n) tag(k, x + w - 5.2 * em, y + 1.7 * em, T.choose[lang], em);
    const by = y + pairH(w, em) + up(w, em);
    big(k, x, by, w, `${BODY.custPct}%`, em);
    cap(k, x, by + 1.7 * em, T.whoLabel[lang], em, { ink: 'ink', w: 700, maxW: w });
    const ty = by + 4.2 * em;
    cap(k, x, ty - 0.6 * em, T.shareOfGroup[lang], em);
    const g = GROUPS.find((r) => r.g === sel)!;
    const o = GROUPS.find((r) => r.g !== sel)!;
    const labelW = (n ? 6.4 : 8.4) * em;
    const bx = x + labelW;
    const full = w - labelW - 3.6 * em;
    const X = (p: number) => bx + (p / 50) * full;
    ([['nov', g.nov, o.nov], ['fall', g.fall, o.fall]] as ['nov' | 'fall', number, number][]).forEach(([key, v, ov], j) => {
      const ry = ty + j * g5Row(w, em);
      const bh = 1.8 * em;
      cap(k, x, ry + 1.25 * em, T[key][lang], em, { ink: 'ink', w: 700, maxW: labelW - 0.4 * em });
      k.rect(bx, ry + 0.2 * em, X(v) - bx, bh, { ink: 'ink', w: 1.2 }, { ink: 'ink', c: MARK });
      k.text(X(v) + 0.4 * em, ry + 1.5 * em, `${v}%`, { size: 1.2 * em, font: 'mono', w: 700 });
      // 다른 집단: 얇은 막대 + 작은 값
      k.rect(bx, ry + bh + 0.5 * em, X(ov) - bx, 0.5 * em, undefined, { ink: 'ink', a: 0.35 });
      cap(k, X(ov) + 0.4 * em, ry + bh + 1.0 * em, `${(sel === 'vip' ? T.rest : T.vip)[lang][0]} ${ov}%`, em);
    });
    cap(k, x, ty + 2 * g5Row(w, em) + 0.6 * em, T.vipRule[lang], em, { maxW: w });
    return regions;
  },
  alt: (state, lang) => { const g = GROUPS.find((r) => r.g === asG(state.g))!; const nm = (asG(state.g) === 'vip' ? T.vip : T.rest)[lang]; return `${BODY.custPct}% ${T.whoLabel[lang]}. ${nm.join(', ')}: ${T.nov[lang]} ${g.nov}%, ${T.fall[lang]} ${g.fall}%. ${T.vipRule[lang]}.`; },
};

/** 08장: 큰 구 "원인 검정 안 함" + 세 묶음 칩(누르면 그 한계의 한 줄) + 상품 구간 크기(점 넷, 사분면 자리) */
const asL = (v: unknown) => (LIM_KEYS.includes(v as string) ? (v as string) : 'untested');
/** 큰 구의 줄: en 넓은 종이는 세 줄(5.0em, 허용 하한), 좁은 종이는 두 줄(폭에 맞춰 줄어든다: "NOT TESTED" 10자), ko는 두 줄 */
const cText = (w: number, em: number, lang: Lang) => (lang === 'en' && narrow(w, em) ? ['CAUSES', 'NOT TESTED'] : T.causes[lang]);
const cSize = (w: number, em: number, lang: Lang) => (lang === 'en' ? (narrow(w, em) ? Math.min(5.0 * em, w / (10 * 0.62)) : 5.0 * em) : (narrow(w, em) ? 5.0 : HERO) * em);
const cHead = (w: number, em: number, lang: Lang) => cText(w, em, lang).length * 0.92 * cSize(w, em, lang);
/** 칩: 묶음마다 한 줄(칸 수 = 그 묶음의 칩 수). 묶음 이름은 넓은 종이에만 */
const limRow = (w: number, em: number) => (narrow(w, em) ? 3.2 : 2.4) * em;
const limHead = (w: number, em: number) => (narrow(w, em) ? 0 : 1.3) * em;
const quad = (w: number, em: number) => (narrow(w, em) ? 5.0 : 6.2) * em;
const causes: PaperFigure = {
  id: 'causes',
  chapter: '08',
  at: 0,
  withPrev: true,
  init: { lim: 'untested' },
  height: (w, em, lang) => cHead(w, em, lang) + 1.2 * em + 3 * (limHead(w, em) + limRow(w, em)) + 0.6 * em + quad(w, em) + 1.6 * em,
  draw({ k, x, y, w, em, lang, state }) {
    const sel = asL(state.lim);
    const size = cSize(w, em, lang);
    const font = lang === 'ko' ? 'body' : 'mono';
    let bw = 0;
    cText(w, em, lang).forEach((s, i) => { bw = Math.max(bw, k.text(x - 0.01 * w, y + size * (0.86 + i * 0.92), s, { size, font, w: 700 }).w); });
    const ly = y + cHead(w, em, lang);
    k.rect(x, ly + 0.1 * em, bw - 0.02 * w, 0.3 * em, undefined, { ink: 'ink', c: MARK });
    let cy = ly + 1.2 * em;
    const gap = 0.3 * em;
    const rh = limRow(w, em);
    const regions: Region[] = [];
    [0, 1, 2].forEach((g) => {
      if (!narrow(w, em)) cap(k, x, cy + 0.9 * em, T.groups[lang][g], em, { ink: 'ink', w: 700 });
      cy += limHead(w, em);
      const keys = LIM_KEYS.filter((key) => LIMS[key].g === g);
      const tw = (w - gap * (keys.length - 1)) / keys.length;
      keys.forEach((key, i) => {
        const tx = x + i * (tw + gap);
        const on = key === sel;
        chipBox(k, tx, cy, tw, rh - gap, on);
        const t = LIMS[key][lang][0];
        const lines = Math.ceil(t.length * 0.62 * 0.62 * em / (tw - 0.4 * em)) > 1 ? 2 : 1; // 좁은 칸에서는 두 줄
        cap(k, tx + tw / 2, cy + (rh - gap) / 2 + 0.22 * em - (lines - 1) * 0.4 * em, t, em, { ink: 'ink', w: on ? 700 : 400, anchor: 'middle', maxW: tw - 0.4 * em });
        regions.push({ kind: 'press', key: 'lim', value: key, on, label: t, x: tx, y: cy, w: tw, h: rh - gap });
      });
      cy += rh;
    });
    // 아래: 왼쪽 상품 구간 사분면(점 크기 = 상품 수), 오른쪽 고른 칩의 한 줄
    const qy = cy + 0.6 * em;
    const q = quad(w, em);
    k.rect(x, qy, q, q, { ink: 'line', w: 1 });
    k.line([[x + q / 2, qy], [x + q / 2, qy + q]], { ink: 'line', w: 1, dash: [3, 2] });
    k.line([[x, qy + q / 2], [x + q, qy + q / 2]], { ink: 'line', w: 1, dash: [3, 2] });
    const rMax = q * 0.13;
    const dots: [string, number, number][] = [['upper_right', 0.75, 0.22], ['lower_right', 0.75, 0.68], ['lower_left', 0.25, 0.68], ['upper_left', 0.25, 0.22]];
    dots.forEach(([s, fx, fy]) => {
      const v = segN(s);
      const r = Math.max(0.08 * em, rMax * Math.sqrt(v / segN('upper_right')));
      k.circle(x + fx * q, qy + fy * q, r, { ink: 'ink', w: 1 }, s === 'upper_left' ? { ink: 'ink' } : { ink: 'ink', c: MARK });
      cap(k, x + fx * q, qy + fy * q + rMax + 0.7 * em, num(v), em, { anchor: 'middle', ink: 'ink', w: 700 });
    });
    cap(k, x, qy + q + 1.1 * em, T.segTitle[lang], em);
    const tx = x + q + 1.0 * em;
    k.rect(tx, qy, 0.32 * em, q, undefined, { ink: 'ink', c: MARK });
    k.text(tx + 0.9 * em, qy + 1.0 * em, LIMS[sel][lang][1], { size: 0.82 * em, lh: 0.82 * em * 1.35, font: 'body', maxW: x + w - tx - 0.9 * em, soft: true });
    return regions;
  },
  alt: (state, lang) => { const l = LIMS[asL(state.lim)]; return `${T.causes[lang].join(' ')}. ${l[lang][0]}: ${l[lang][1]} ${T.segTitle[lang]}: ${[segN('upper_right'), segN('lower_right'), segN('lower_left'), segN('upper_left')].map(num).join(', ')}.`; },
};

export const retail: PaperFigure[] = [hero, where, when, what, much, who, causes];
