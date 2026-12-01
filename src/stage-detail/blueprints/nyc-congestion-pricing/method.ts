// 탭 04 METHOD: 주인공 = 분석 계획을 승인한 날과 다음 날의 첫 결과(규칙이 결과보다 먼저). 먼저 정한 네 규칙 카드, 아래 띠에 점추정값 옆에 보고한 것(신뢰구간, Holm p, S3: 종이에서 뺀 상세). 문장은 본문 05·07장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { ci, POOLED, pp, ZONE } from './data';

export const method: BpTab = {
  label: { en: 'METHOD', ko: '방법' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    const u = (v: string) => L(`${v} pp`, `${v}pp`);
    k.label(52, 118, L('THE RULE, SET IN ADVANCE', '먼저 정한 규칙'));
    k.bracket(52, 138, 222, 1, { ink: 'ink', w: 3 }, 16);
    k.text(84, 176, L('The analysis plan was approved on 13 November 2026.', '분석 계획은 2026년 11월 13일에 승인했고,'), { size: L(31, 32), w: 700, maxW: 860 });
    k.text(84, 214, L('The first results were computed the next day.', '첫 결과는 다음 날 계산됐습니다.'), { size: L(31, 32), w: 400, maxW: 860 });
    // ---- 네 규칙 ----
    const rules: [string, string][] = L(
      [
        ['PICKUPS', 'The smallest set of zones that covers 50% of trips in each part of the day, or 40% if that takes more than 30 zones.'],
        ['AIRPORTS', 'Name destination zones only if the top five destinations take a larger share than the top five pickup zones do overall.'],
        ['NIGHTS', 'Split the guidance only if, in every one of the 12 months, the weekend night share is higher by more than the largest gap among Monday to Thursday.'],
        ['THE ZONE', 'A real shift only if the change from 2024 to 2026 is larger in size than the change from 2023 to 2024.'],
      ],
      [
        ['픽업', '시간대마다 운행의 50%를 덮는 가장 작은 구역 묶음이 안내 목록입니다. 30개를 넘으면 40%로 낮춥니다.'],
        ['공항', '상위 5개 목적지 비중이 전체 상위 5개 픽업 구역의 비중보다 클 때만 목적지 구역을 적습니다.'],
        ['야간', '12개월 모두 주말 야간 비중이 평일보다 높고, 그 차이가 월~목 사이의 가장 큰 차이보다 클 때만 안내를 나눕니다.'],
        ['혼잡 구역', '2024→2026년 변화의 크기가 2023→2024년 변화보다 클 때만 “실제 이동”으로 봅니다.'],
      ],
    );
    const ends = rules.map(([t, s], i) => { const x = 52 + i * 228; k.text(x + 16, 284, `${i + 1} ${t}`, { size: 18, font: L('mono', 'body'), w: 700 }); return k.text(x + 16, 314, s, { size: 16.2, ink: 'ink2', maxW: 182, lh: 20 }).y; });
    const bottom = Math.max(...ends) - 20 + 18;
    rules.forEach(([t], i) => k.card(52 + i * 228, 250, 212, bottom - 250, { ink: 'ink', w: 1.6 }, `rule ${t}`, { corner: true }));
    // ---- 점추정값 옆에 보고한 것 ----
    const sy = bottom + 40;
    k.line([[52, sy - 22], [948, sy - 22]], { ink: 'line', w: 1 });
    k.label(52, sy, L('RULES APPLY TO POINT ESTIMATES · INTERVALS AND P-VALUES ARE REPORTED NEXT TO THEM', '규칙은 점추정값에 적용 · 신뢰구간과 p값은 옆에 함께 보고'));
    const y = POOLED.yellow;
    const f = POOLED.fhvhv;
    const zy = ZONE.yellow;
    const zf = ZONE.fhvhv;
    const cols = L(
      [
        `Pooled weekend effect: ${u(pp(y.coef, true))} ${ci(y.lo, y.hi)} for yellow taxis, ${u(pp(f.coef, true))} ${ci(f.lo, f.hi)} for HVFHV.`,
        `Zone share, 2024 to 2026: ${u(pp(zy.main))} ${ci(zy.lo, zy.hi)} and ${u(pp(zf.main))} ${ci(zf.lo, zf.hi)}. Holm-adjusted p is 0.001 for both.`,
        'S3 check: under the intended reading, yellow taxis pass 12 of 12 months and HVFHV 11 of 12; under the literal reading, 4 and 9.',
      ],
      [
        `합친 주말 효과: 옐로캡 ${u(pp(y.coef, true))} ${ci(y.lo, y.hi)}, HVFHV ${u(pp(f.coef, true))} ${ci(f.lo, f.hi)}.`,
        `혼잡 구역 비중, 2024→2026년: ${u(pp(zy.main))} ${ci(zy.lo, zy.hi)}, ${u(pp(zf.main))} ${ci(zf.lo, zf.hi)}. Holm 보정 p는 둘 다 0.001입니다.`,
        'S3: 의도한 해석에서는 옐로캡 12개월, HVFHV 11개월이 통과합니다. 글자 그대로의 해석에서는 4개월과 9개월입니다.',
      ],
    );
    cols.forEach((s, i) => k.text(52 + i * 304, sy + 28, s, { size: 16.2, ink: 'ink2', maxW: i === 2 ? 268 : 280, lh: 20 }));
  },
};
