// Netflix 분석 결과(src/data/netflix/*.csv, 분석 레포 outputs/q1에서 복사한 집계값만: 제목·ID·IMDb 열 없음).
// 청사진 그래프와 숫자(점프, 가장 가까운 값)는 여기서 계산한다. 본문(en.md·ko.md)의 반올림 값과 같은지 DEV에서 확인한다
import sharesCsv from '../../../data/netflix/shares_c1.csv?raw';
import checkCsv from '../../../data/netflix/check_matrix.csv?raw';
import shiftCsv from '../../../data/netflix/shift_bars.csv?raw';

const rows = (csv: string) => {
  const [head, ...lines] = csv.trim().split(/\r?\n/);
  const keys = head.split(',');
  return lines.map((l) => Object.fromEntries(l.split(',').map((v, i) => [keys[i], v])) as Record<string, string>);
};

const shares = rows(sharesCsv);
/** 반기 순서(CSV 그대로: H1 2023 … H1 2026) */
export const HALVES = [...new Set(shares.map((r) => r.half))];
/** 검정 대상 7그룹(Drama는 평균 5% 미만이라 제외), CSV 순서 */
export const GROUPS = [...new Set(shares.map((r) => r.genre))].filter((g) => g !== 'Drama');
export const SCIFI = 'Sci-Fi & Fantasy';
/** 그룹 → 반기별 점유율(%) */
export const SHARE: Record<string, number[]> = Object.fromEntries(GROUPS.map((g) => [g, HALVES.map((h) => Number(shares.find((r) => r.genre === g && r.half === h)!.share_pct))]));

/** 장르 그룹 8개, 본문(05장)의 우선순위 순서 */
export const PRIORITY = ['Documentary & Reality', 'Kids & Family', 'Animation', SCIFI, 'Crime & Thriller', 'Action & Adventure', 'Comedy & Romance', 'Drama'];
/** 그룹별 반기 평균 점유율(%), Drama 포함 56행 전부 */
export const MEAN: Record<string, number> = Object.fromEntries(PRIORITY.map((g) => { const v = shares.filter((r) => r.genre === g).map((r) => Number(r.share_pct)); return [g, v.reduce((a, b) => a + b, 0) / v.length]; }));

const checks = rows(checkCsv);
/** Sci-Fi & Fantasy, H1 2025 → H2 2025 점유율 변화(pp) */
export const JUMP = SHARE[SCIFI][HALVES.indexOf('H2 2025')] - SHARE[SCIFI][HALVES.indexOf('H1 2025')];
/** 첫 번째 검정(c1)에서 가장 가까웠던 margin(pp, 모든 그룹 중 최대)과 그 그룹 */
const c1 = checks.filter((r) => r.check === 'c1').sort((a, b) => Number(b.margin_pp) - Number(a.margin_pp))[0];
export const CLOSEST = { group: c1.genre, pp: Number(c1.margin_pp) };
/** 같은 그룹, 반기마다 상위 10개를 뺀 검정(c2) margin */
export const CLOSEST_C2 = Number(checks.find((r) => r.check === 'c2' && r.genre === c1.genre && r.direction === c1.direction)!.margin_pp);
/** 본문 표기(소수 둘째 자리, 음수는 유니코드 빼기) */
export const pp = (v: number, sign = false) => `${v < 0 ? '−' : sign ? '+' : ''}${Math.abs(v).toFixed(2)}`;

if (import.meta.env.DEV) {
  console.assert(HALVES.length === 7 && GROUPS.length === 7 && shares.length === 56 && checks.length === 28, 'netflix data: 행 수');
  const shift = Number(rows(shiftCsv).find((r) => r.genre === SCIFI && r.transition === 'H1 2025 -> H2 2025')!.shift_pp);
  console.assert(Math.abs(shift - JUMP) < 1e-9, 'netflix data: 점유율 차이 ≠ shift_bars', shift, JUMP);
  console.assert(MEAN['Crime & Thriller'].toFixed(2) === '30.94' && MEAN.Drama.toFixed(2) === '4.88', 'netflix data: 평균 점유율이 본문 반올림과 다름', MEAN);
  console.assert(pp(JUMP, true) === '+4.86' && pp(CLOSEST.pp) === '0.49' && CLOSEST.group === SCIFI && pp(CLOSEST_C2) === '−0.54', 'netflix data: 본문 반올림과 다름', JUMP, CLOSEST, CLOSEST_C2);
}
