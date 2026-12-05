// 탭 05 CHECKS: 주인공 = validator의 확인 775건(칸 하나가 확인 하나, 허용 오차를 넘은 것 0).
// 실행(멈춤 조건 0, 계획과 달랐던 하나), 통계(재표집, Holm 비교 수, 회귀), 내가 직접 다시 계산한 숫자 셋, 점추정값 옆에 보고한 구간과 p값. 문장은 본문 06·07장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { ci, POOLED, pp, VALID_YELLOW, ZONE } from './data';
import { item } from './kit';

export const checks: BpTab = {
  label: { en: 'CHECKS', ko: '검증' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    const u = (v: string) => L(`${v} pp`, `${v}pp`);
    k.label(52, 118, L('HOW I TESTED IT', '어떻게 검증했나'));
    // ---- 주인공: 775칸 장부(31 × 25) ----
    const N = 775;
    const cols = 31;
    const c = 7.6;
    for (let i = 0; i < N; i++) k.rect(52 + (i % cols) * c, 136 + Math.floor(i / cols) * c, c - 1.6, c - 1.6, undefined, { ink: 'ink', a: 0.5 });
    k.text(340, 190, L(`${N} checks`, `확인 ${N}건`), { size: 96, w: 700, count: true });
    k.text(340, 226, L('none outside tolerance · overall PASS', '허용 오차를 넘은 것 0건 · 종합 PASS'), { size: 22, w: 600 });
    const v = k.text(340, 260, L('The validator recomputed the results from the 60 raw files with its own DuckDB SQL, its own validity rules and zone list, and its own bootstrap code and seeds.', 'validator가 원본 파일 60개에서 자기 DuckDB SQL, 자기 유효성 규칙과 구역 목록, 자기 bootstrap 코드와 시드로 결과를 다시 계산했습니다.'), { size: 16.2, ink: 'ink2', maxW: 600, lh: 21 });
    item(k, 340, v.y + 6, '', L('For the night question it resampled the same cells as the analyst.', '야간 질문은 analyst와 같은 셀 단위로 다시 뽑았습니다.'), 600, { open: true });
    // ---- 가운데: 실행 · 통계 · 내가 다시 계산한 것 ----
    const my = 356;
    k.line([[52, my - 22], [948, my - 22]], { ink: 'line', w: 1 });
    k.label(52, my, L('THE RUN', '실행'));
    const z = k.text(52, my + 44, L('No', '0건'), { size: 38, w: 700 });
    k.text(52 + z.w + 12, my + 30, L('stop conditions', '멈춤 조건에'), { size: 16.2, ink: 'ink2' });
    k.text(52 + z.w + 12, my + 50, L('triggered', '걸렸습니다'), { size: 16.2, ink: 'ink2' });
    const aEnd = item(k, 52, my + 80, L('One difference from the plan:', '계획과 달랐던 것 하나:'), L('the unit resampled in the night question’s bootstrap. It is listed as a limit.', '야간 질문 bootstrap의 재표집 단위. 한계에 적었습니다.'), 262);
    k.label(344, my, L('STATISTICS', '통계'));
    let y = item(k, 344, my + 28, L('Bootstrap:', 'Bootstrap:'), L('intervals that resample whole weeks, 2,000 times.', '주 단위로 다시 뽑는 구간, 2,000회.'), 270);
    y = item(k, 344, y + 4, L('Pooled weekend effect:', '합친 주말 효과:'), L('a regression with month fixed effects.', '월 고정효과 회귀.'), 270);
    // Holm 보정의 비교 수: 점 묶음 셋
    k.text(344, y + 8, L('Holm correction, comparisons:', 'Holm 보정, 비교 수:'), { size: 16.2, ink: 'ink2' });
    let dx = 344;
    ([[6, L('airports', '공항')], [24, L('nights', '야간')], [2, L('the zone', '혼잡 구역')]] as [number, string][]).forEach(([n, name]) => {
      const perRow = n > 6 ? 8 : n;
      for (let i = 0; i < n; i++) k.circle(dx + 4 + (i % perRow) * 9, y + 24 + Math.floor(i / perRow) * 9, 3, undefined, { ink: 'ink' });
      const w = Math.max(perRow * 9, k.text(dx, y + 64, `${n} ${name}`, { size: 16.2, ink: 'ink2' }).w);
      dx += w + 22;
    });
    const bEnd = y + 68;
    k.label(640, my, L('WHAT I RECOMPUTED MYSELF', '제가 직접 다시 계산한 것'));
    k.text(640, my + 36, VALID_YELLOW.toLocaleString('en-US'), { size: 34, font: 'mono', w: 700, count: 2 });
    y = k.text(640, my + 58, L('valid yellow-taxi trips. With n50 = 17 and n80 = 36, the three numbers I recomputed and matched myself.', '옐로캡 유효 운행 수. n50 = 17, n80 = 36과 함께 제가 직접 다시 계산해 맞춘 숫자 셋입니다.'), { size: 16.2, ink: 'ink2', maxW: 300, lh: 20 }).y;
    y = item(k, 640, y + 4, L('169 trips too many', '169건 많게'), L('after merging the files and then applying the date range; counting only each file’s own month matched.', '나왔습니다(파일을 합친 뒤 날짜 범위를 걸었을 때). 파일마다 자기 달만 세도록 고치자 맞았습니다.'), 300);
    // 다섯 가지 결과 중 내가 본 것 하나, 나머지는 validator
    for (let i = 0; i < 5; i++) { k.rect(640 + i * 20, y - 4, 15, 15, { ink: 'ink', w: 1.4 }, i === 0 ? { ink: 'ink' } : undefined); if (i) k.hatch(640 + i * 20, y - 4, 15, 15, 5, { ink: 'line', w: 1 }); }
    k.text(640, y + 32, L('The validator recomputed the other numbers by a separate path (DuckDB): 775 checks, none outside tolerance.', '나머지 숫자는 validator가 다른 경로(DuckDB)로 775건을 다시 계산했고, 허용 범위를 넘는 차이는 0건입니다.'), { size: 16.2, ink: 'ink2', maxW: 300, lh: 20 });
    // ---- 아래: 점추정값 옆에 보고한 것 ----
    // 아래 띠는 왼쪽·가운데 칸이 끝난 자리 아래에서 시작한다(글 줄 수가 언어마다 달라 고정 위치로 두면 선이 라벨과 겹친다)
    const by0 = Math.max(aEnd, bEnd) + 30;
    k.line([[52, by0 - 22], [620, by0 - 22]], { ink: 'line', w: 1 });
    k.label(52, by0, L('REPORTED NEXT TO THE POINT ESTIMATES', '점추정값 옆에 함께 보고한 것'));
    const p = POOLED;
    const zn = ZONE;
    const pl = k.text(52, by0 + 24, L(`Pooled weekend effect: ${u(pp(p.yellow.coef, true))} ${ci(p.yellow.lo, p.yellow.hi)}, ${u(pp(p.fhvhv.coef, true))} ${ci(p.fhvhv.lo, p.fhvhv.hi)}`, `합친 주말 효과: ${u(pp(p.yellow.coef, true))} ${ci(p.yellow.lo, p.yellow.hi)}, ${u(pp(p.fhvhv.coef, true))} ${ci(p.fhvhv.lo, p.fhvhv.hi)}`), { size: 16.2, ink: 'ink2', maxW: 568, lh: 20 });
    k.text(52, pl.y + 2, L(`Zone share: ${u(pp(zn.yellow.main))} ${ci(zn.yellow.lo, zn.yellow.hi)}, ${u(pp(zn.fhvhv.main))} ${ci(zn.fhvhv.lo, zn.fhvhv.hi)} · Holm-adjusted p 0.001 for both`, `혼잡 구역 비중: ${u(pp(zn.yellow.main))} ${ci(zn.yellow.lo, zn.yellow.hi)}, ${u(pp(zn.fhvhv.main))} ${ci(zn.fhvhv.lo, zn.fhvhv.hi)} · Holm 보정 p는 둘 다 0.001`), { size: 16.2, ink: 'ink2', maxW: 568, lh: 20 });
  },
};
