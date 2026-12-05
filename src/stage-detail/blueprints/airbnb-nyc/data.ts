// Airbnb NYC 청사진의 데이터: src/data/airbnb-nyc/*.csv(분석 결과의 집계값만: 호스트·매물 ID, 제목 열 없음). 종이 그림(paperFigures/airbnb-nyc.ts)과 같은 파일을 읽는다.
// 표기는 본문을 따른다(소수 첫째 자리). CSV에 없는 숫자는 탭 파일에 본문 그대로 적는다(본문을 고치면 같이 고친다)
import segCsv from '../../../data/airbnb-nyc/q1_segment_revenue.csv?raw';
import growthCsv from '../../../data/airbnb-nyc/q2_growth_rates.csv?raw';
import unlCsv from '../../../data/airbnb-nyc/q3_unlicensed_by_borough.csv?raw';
import hostCsv from '../../../data/airbnb-nyc/q4_host_cumulative_share.csv?raw';

const rows = (csv: string) => {
  const [head, ...body] = csv.trim().split(/\r?\n/).map((l) => l.split(','));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};
export const f1 = (v: number) => v.toFixed(1);
/** 18개 구분(자치구 × 숙소 유형), 매출 비중 순: 비중(%)과 누적(%) */
export const SEGS = rows(segCsv).map((r) => ({ borough: r.borough, room: r.room_type, share: +r.revenue_share_pct, cum: +r.cumulative_share_pct }));
/** 상위 4개 구분의 누적 비중(%) */
export const TOP4 = SEGS[3].cum;
const growth = rows(growthCsv);
/** 코로나 후(2021–2025) 연 성장률(%) */
export const POST = Object.fromEntries(growth.filter((r) => r.period.startsWith('Post')).map((r) => [r.borough, +r.annual_growth_pct])) as Record<'Manhattan' | 'Brooklyn', number>;
const unl = rows(unlCsv);
export const UNL_TOTAL = unl.reduce((a, r) => a + +r.listing_count, 0);
/** 미등록 매물 중 Manhattan의 비중(%) */
export const UNL_MH = +unl.find((r) => r.borough === 'Manhattan')!.share_of_all_unlicensed_pct;
const cum = rows(hostCsv).map((r) => +r.cumulative_pct);
/** 미등록 매출이 많은 순서로 상위 n명의 누적 비중(%) */
export const HOSTS = (n: number) => cum[n - 1];

if (import.meta.env.DEV) {
  console.assert(SEGS.length === 18 && f1(TOP4) === '84.2' && SEGS.slice(0, 4).map((s) => f1(s.share)).join() === '39.0,19.3,13.3,12.7', 'airbnb blueprint: 구분 비중이 본문과 다름', SEGS.slice(0, 4));
  console.assert(f1(POST.Manhattan) === '17.1' && f1(POST.Brooklyn) === '5.2', 'airbnb blueprint: 코로나 후 성장률이 본문과 다름', POST);
  console.assert(UNL_TOTAL === 367 && f1(UNL_MH) === '85.8', 'airbnb blueprint: 미등록 매물이 본문과 다름', UNL_TOTAL, UNL_MH);
  console.assert(cum.length === 104 && f1(HOSTS(15)) === '51.3' && f1(HOSTS(35)) === '80.2', 'airbnb blueprint: 호스트 누적 비중이 본문과 다름');
}
