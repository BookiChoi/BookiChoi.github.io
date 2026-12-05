// 뉴욕 택시 트립 분석 결과(src/data/nyc-taxi-trips/*.csv, 분석 결과의 집계값 그대로). 청사진의 숫자는 여기서 계산하고,
// 본문(en.md·ko.md)의 반올림 값과 같은지 DEV에서 확인한다. 본문에만 있는 숫자(파일 수, 행 수, 날짜, 기준값, S3, p값 등)는 탭 문구에 그대로 적는다
import concCsv from '../../../data/nyc-taxi-trips/q1_concentration.csv?raw';
import cumCsv from '../../../data/nyc-taxi-trips/q1_cumulative_share.csv?raw';
import airCsv from '../../../data/nyc-taxi-trips/q2_airport_top5_vs_overall.csv?raw';
import monthsCsv from '../../../data/nyc-taxi-trips/q3_monthly_decision_primary.csv?raw';
import pooledCsv from '../../../data/nyc-taxi-trips/q3_pooled_regression.csv?raw';
import resultsCsv from '../../../data/nyc-taxi-trips/q4_share_results.csv?raw';

const rows = (csv: string) => {
  const [head, ...lines] = csv.trim().split(/\r?\n/);
  const keys = head.split(',');
  return lines.map((l) => Object.fromEntries(l.split(',').map((v, i) => [keys[i], v])) as Record<string, string>);
};
type Sv = 'yellow' | 'fhvhv';
const by = <T>(f: (s: Sv) => T) => ({ yellow: f('yellow'), fhvhv: f('fhvhv') });

const cum = rows(cumCsv);
/** 픽업의 80%를 채우는 가장 적은 구역 수 */
export const N80 = by((s) => cum.filter((r) => r.service === s).sort((a, b) => +a.rank - +b.rank).findIndex((r) => +r.cum_share >= 0.8) + 1);
const results = rows(resultsCsv);
/** 혼잡 구역 비중: 2024→2026 변화와 그 구간, 2023→2024 기준선(pp) */
export const ZONE = by((s) => {
  const g = (t: string, p: string) => results.find((r) => r.service === s && r.row_type === t && r.period === p)!;
  const m = g('delta', 'main');
  return { main: +m.share * 100, lo: +m.share_lo * 100, hi: +m.share_hi * 100, drift: +g('delta', 'drift').share * 100 };
});
/** 합친 주말 효과와 그 구간(pp, 기본 정의) */
export const POOLED = by((s) => { const r = rows(pooledCsv).find((x) => x.service === s && x.variant === 'primary')!; return { coef: +r.coef_pp, lo: +r.ci_lo_pp, hi: +r.ci_hi_pp }; });
const months = rows(monthsCsv);
/** 기본 정의에서 두 서비스 모두 규칙을 통과한 달 수 */
export const PASS = Math.min(...(['yellow', 'fhvhv'] as Sv[]).map((s) => months.filter((r) => r.service === s && r.gap_gt_spread === 'True').length));
const air = rows(airCsv);
/** JFK·LaGuardia 모두에서 목적지 구역을 적는 판정인지 */
export const NAMES = by((s) => ['JFK', 'LaGuardia'].every((a) => air.find((r) => r.service === s && r.airport.startsWith(a))!.decision_point_estimate.startsWith('name')));

/** 혼잡 구역 비중의 수준(%): 2024년과 2026년 1~9월 */
export const LEVEL = by((s) => { const g = (p: string) => +results.find((r) => r.service === s && r.row_type === 'period' && r.period === p)!.share * 100; return { before: g('2024'), after: g('2026') }; });
/** 직접 다시 계산한 옐로캡 유효 운행 수(최근 12개월) */
export const VALID_YELLOW = +rows(concCsv).find((r) => r.service === 'yellow' && r.daypart === 'all')!.valid_trips;
/** HVFHV의 전체 상위 5개 픽업 구역 비중(%): 공항 비교의 기준 */
export const BASE_FHVHV = +air.find((r) => r.service === 'fhvhv')!.top5_overall * 100;
export const BASE_YELLOW = +air.find((r) => r.service === 'yellow')!.top5_overall * 100;

/** 본문 표기(소수 둘째 자리, 음수는 유니코드 빼기) */
export const pp = (v: number, sign = false) => `${v < 0 ? '−' : sign ? '+' : ''}${Math.abs(v).toFixed(2)}`;
/** 구간 표기 "[−2.77, −1.23]" */
export const ci = (lo: number, hi: number) => `[${pp(lo)}, ${pp(hi)}]`;

if (import.meta.env.DEV) {
  console.assert(N80.yellow === 36 && N80.fhvhv === 128, 'nyc blueprint: 80% 구역 수가 본문(36·128)과 다름', N80);
  console.assert(pp(ZONE.yellow.main) === '−1.99' && pp(ZONE.fhvhv.main) === '−4.26' && pp(ZONE.fhvhv.drift) === '−1.69' && ci(ZONE.yellow.lo, ZONE.yellow.hi) === '[−2.77, −1.23]' && ci(ZONE.fhvhv.lo, ZONE.fhvhv.hi) === '[−4.80, −3.75]', 'nyc blueprint: 혼잡 구역 변화·구간이 본문과 다름', ZONE);
  console.assert(pp(POOLED.yellow.coef) === '13.12' && pp(POOLED.fhvhv.coef) === '10.16' && ci(POOLED.yellow.lo, POOLED.yellow.hi) === '[12.36, 13.87]' && ci(POOLED.fhvhv.lo, POOLED.fhvhv.hi) === '[9.63, 10.69]', 'nyc blueprint: 합친 주말 효과·구간이 본문과 다름', POOLED);
  console.assert(LEVEL.yellow.before.toFixed(2) === '73.65' && LEVEL.yellow.after.toFixed(2) === '71.66' && LEVEL.fhvhv.before.toFixed(2) === '34.74' && LEVEL.fhvhv.after.toFixed(2) === '30.48' && VALID_YELLOW === 46415189 && BASE_FHVHV.toFixed(2) === '7.17', 'nyc blueprint: 비중 수준·유효 운행 수·HVFHV 기준이 본문과 다름', LEVEL, VALID_YELLOW, BASE_FHVHV);
  console.assert(PASS === 12 && NAMES.fhvhv && !NAMES.yellow, 'nyc blueprint: 통과한 달 수·공항 판정이 본문과 다름', PASS, NAMES);
}
