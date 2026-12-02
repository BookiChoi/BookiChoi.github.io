// Online Retail 청사진의 데이터: src/data/online-retail/*.csv(분석 결과의 집계값만: 상품 이름·고객 번호·인보이스 번호 없음). 종이 그림(paperFigures/online-retail.ts)과 같은 파일을 읽는다.
// CSV에 없는 숫자는 탭 파일에 본문 그대로 적는다(본문을 고치면 같이 고친다)
import q1Csv from '../../../data/online-retail/q1_top_countries.csv?raw';
import q2Csv from '../../../data/online-retail/q2_monthly_revenue.csv?raw';
import q3Csv from '../../../data/online-retail/q3_product_segments.csv?raw';
import q4Csv from '../../../data/online-retail/q4_order_value_thresholds.csv?raw';
import q5Csv from '../../../data/online-retail/q5_group_seasonality.csv?raw';

const rows = (csv: string) => {
  const [head, ...body] = csv.trim().split(/\r?\n/).map((l) => l.split(','));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};
export const f1 = (v: number) => v.toFixed(1);
const q1 = rows(q1Csv);
/** 영국의 매출 비중(%) */
export const UK = +q1[0].share_of_total_pct;
/** 영국 외 상위 국가의 비중(%, 전체 매출 대비) */
export const COUNTRY = q1.slice(1).map((r) => ({ name: r.country, share: +r.share_of_total_pct }));
const month = Object.fromEntries(rows(q2Csv).map((r) => [r.month, +r.revenue_gbp]));
/** 2010-12 → 2011-11 월 매출 증가율(%) */
export const GROWTH = (month['2011-11'] / month['2010-12'] - 1) * 100;
const seg = Object.fromEntries(rows(q3Csv).map((r) => [r.segment.split('_').slice(0, 2).join('_'), +r.products]));
/** 상품 구간(사분면)별 상품 수 */
export const SEG = { ur: seg.upper_right, lr: seg.lower_right, ll: seg.lower_left, ul: seg.upper_left };
export const PRODUCTS = SEG.ur + SEG.lr + SEG.ll + SEG.ul;
/** £5,000 초과 주문의 매출 비중(%) */
export const BIG5K = +rows(q4Csv).find((r) => r.threshold_gbp === '5000')!.revenue_share_above_pct;
const q5 = rows(q5Csv);
export const CUSTOMERS = q5.reduce((a, r) => a + +r.customers, 0);

if (import.meta.env.DEV) {
  console.assert(UK === 84.4 && COUNTRY.slice(0, 4).map((c) => f1(c.share)).join() === '2.8,2.7,2.2,2.0', 'online-retail blueprint: 국가 비중이 본문과 다름', COUNTRY);
  console.assert(f1(GROWTH) === '82.6', 'online-retail blueprint: 월 매출 증가율이 본문과 다름', GROWTH);
  console.assert(PRODUCTS === 4019 && [SEG.ur, SEG.lr, SEG.ll, SEG.ul].join() === '1996,1854,167,2', 'online-retail blueprint: 상품 구간이 본문과 다름', SEG);
  console.assert(f1(BIG5K) === '16.7' && CUSTOMERS === 4331, 'online-retail blueprint: 큰 주문 비중·고객 수가 본문과 다름', BIG5K, CUSTOMERS);
}
