// 탭 04 METHOD: 주인공 = 분석 계획을 승인한 날과 다음 날의 첫 결과(규칙이 결과보다 먼저). 먼저 정한 네 규칙 카드와 카드마다 붙는 단서
// (상시/계절, 1,000건 미만, 야간 시간대 띠), 아래에 S3 분기도(글자 그대로의 해석과 의도한 해석, 내가 고른 쪽). 문장은 본문 05·07장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { item } from './kit';

export const method: BpTab = {
  label: { en: 'METHOD', ko: '방법' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('THE RULE, SET IN ADVANCE', '먼저 정한 규칙'));
    k.bracket(52, 134, 204, 1, { ink: 'ink', w: 3 }, 16);
    k.text(84, 162, L('The analysis plan was approved on 13 November 2026.', '분석 계획은 2026년 11월 13일에 승인했고,'), { size: 32, w: 700, maxW: 860 });
    k.text(84, 199, L('The first results were computed the next day.', '첫 결과는 다음 날 계산됐습니다.'), { size: 32, w: 400, maxW: 860 });
    // ---- 네 규칙 ----
    const rules: [string, string, string, string][] = L(
      [
        ['PICKUPS', 'The smallest set of zones that covers 50% of trips in each part of the day, or 40% if that takes more than 30 zones.', '“Standing”:', 'a zone in all 12 monthly lists. Otherwise “seasonal”.'],
        ['AIRPORTS', 'Name destination zones only if the airport’s top five destinations take a larger share than the usual top five pickup zones.', '', 'Under 1,000 valid trips, no verdict.'],
        ['NIGHTS', 'Separate weekday and weekend night guidance only if, in all 12 months, the weekend night share is higher by more than the largest Monday–Thursday gap.', '', ''],
        ['THE ZONE', 'A real shift only if the change from 2024 to 2026 is larger in size than the change from 2023 to 2024.', '', ''],
      ],
      [
        ['픽업', '시간대마다 운행의 50%를 덮는 가장 작은 구역 묶음이 안내 목록입니다. 30개를 넘으면 40%로 낮춥니다.', '“상시”:', '12개월의 월별 목록에 모두 들어가는 구역. 아니면 “계절”.'],
        ['공항', '공항 목적지 상위 5개 비중이 평소 상위 5개 픽업 구역 비중보다 클 때만 목적지 구역 이름을 적습니다.', '', '유효 운행이 1,000건 미만이면 판정하지 않습니다.'],
        ['밤', '12개월 모두 주말 밤 비중이 평일보다 높고, 그 차이가 월~목 사이의 가장 큰 차이보다 클 때만 밤 안내를 평일용과 주말용으로 따로 만듭니다.', '', ''],
        ['혼잡 구역', '2024→2026년 변화의 크기가 2023→2024년 변화보다 클 때만 “실제 이동”으로 봅니다.', '', ''],
      ],
    );
    const cy = 212;
    const ends = rules.map(([t, s, lead, note], i) => {
      const x = 52 + i * 228;
      k.text(x + 16, cy + 32, `${i + 1} ${t}`, { size: 18, font: L('mono', 'body'), w: 700 });
      let y = k.text(x + 16, cy + 58, s, { size: 16.2, ink: 'ink2', maxW: 182, lh: 20 }).y;
      if (note) y = item(k, x + 16, y + 6, lead, note, 182, { open: true });
      if (i === 2) { // 야간 시간대 띠: 정오부터 24칸, 22:00~04:59를 칠하고 뺀 05시는 빗금
        const cw = 182 / 24;
        for (let c = 0; c < 24; c++) {
          const night = c >= 10 && c <= 16;
          k.rect(x + 16 + c * cw, y - 6, cw - 1, 12, night ? undefined : { ink: 'line', w: 0.8 }, night ? { ink: 'ink', a: 0.75 } : undefined);
        }
        k.hatch(x + 16 + 17 * cw, y - 6, cw - 1, 12, 4, { ink: 'ink', w: 1 });
        y = k.text(x + 16, y + 28, L('Night is 22:00 to 04:59. ^^05:00^^ is left out.', '밤은 22:00~04:59. ^^05시^^는 뺐습니다.'), { size: 16.2, ink: 'ink2', maxW: 182, lh: 20 }).y;
      }
      return y;
    });
    const bottom = Math.max(...ends) - 20 + 18;
    rules.forEach(([t], i) => k.card(52 + i * 228, cy, 212, bottom - cy, { ink: 'ink', w: 1.6 }, `rule ${t}`, { corner: true }));
    // ---- S3 분기도 ----
    const sy = bottom + 26;
    k.label(52, sy, L('ONE EXCEPTION · S3, THE SECOND NIGHT CHECK', '예외 하나 · S3, 밤 두 번째 확인'));
    const ry = sy + 10;
    const r = k.text(64, ry + 22, L('S3 counts the 00:00–04:59 hours as the previous day, so Friday night is a weekend night.', 'S3는 새벽 0~4시 운행을 전날로 세어 금요일 밤을 주말로 보는 확인입니다.'), { size: 16.2, maxW: 236, lh: 20 });
    const rh = r.lines * 20 + 14;
    k.rect(52, ry, 260, rh, { ink: 'ink', w: 1.6 });
    const bx = 372;
    const lit = k.text(bx + 12, ry + 22, L('Read literally, Saturday’s small hours went to Friday, a weekday: the plan’s sentence contradicted itself. 4 and 9 months pass.', '글자 그대로: 토요일 새벽이 금요일, 즉 평일로 가서 계획의 문장 스스로와 어긋났습니다. 4개월과 9개월이 통과합니다.'), { size: 16.2, ink: 'ink2', maxW: 552, lh: 20 });
    const lh1 = lit.lines * 20 + 14;
    k.rect(bx, ry, 576, lh1, { ink: 'line', w: 1.2, dash: [5, 3] });
    const iy = ry + lh1 + 6;
    const int = k.text(bx + 12, iy + 22, L('Intended reading: yellow taxis pass 12 of 12 months and HVFHV 11 of 12. I chose it ^^after seeing both results^^.', '의도한 해석: 옐로캡 12개월, HVFHV 11개월이 통과합니다. ^^두 결과를 본 뒤^^에 제가 골랐습니다.'), { size: 16.2, w: 700, maxW: 552, lh: 20 });
    const lh2 = int.lines * 20 + 14;
    k.rect(bx, iy, 576, lh2, { ink: 'ink', w: 2 }, { ink: 'ink', a: 0.06 });
    k.arrow([312, ry + rh / 2], [bx - 6, ry + lh1 / 2], { ink: 'line', w: 1.4 }, 8, 1);
    k.arrow([312, ry + rh / 2], [bx - 6, iy + lh2 / 2], { ink: 'ink', w: 1.8 }, 9, 2);
    k.text(52, Math.max(ry + rh, iy + lh2) + 22, L('The main result, by pickup date, ^^does not depend^^ on this choice.', '주 결과(픽업한 날짜 기준)는 이 선택과 ^^무관^^합니다.'), { size: 16.2, maxW: 780 });
  },
};
