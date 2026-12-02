// 탭 02 DECISION: 주인공 = "의뢰인은 없습니다". 맨 위 띠에 왜 뉴욕 데이터인지(02장), 가정한 두 사람, 질문 넷 → 결정 넷.
// question-coach의 지적 셋과 고쳐진 곳(대기 시간 질문 → 구역 질문)은 표식으로 단다. 문장은 본문 02·04장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chip, chips } from './kit';

export const decision: BpTab = {
  label: { en: 'DECISION', ko: '결정' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    // ---- 맨 위 띠: 왜 이 데이터인가(02장) ----
    k.rect(52, 96, 896, 52, undefined, { ink: 'ink', a: 0.06 });
    k.rect(52, 96, 6, 52, undefined, { ink: 'ink2' });
    k.text(72, 117, [[L('I want to work in New York, so I looked for New York data. The Taxi and Limousine Commission (TLC) publishes trip records: ', '뉴욕에서 일하고 싶어서 뉴욕 데이터를 찾았습니다. 뉴욕시 택시·리무진 위원회(TLC)는 운행 기록을 공개합니다. '), 400], [L('real trips by real people, up to September 2026.', '사람들이 실제로 이동한 기록이고, 2026년 9월까지 있습니다.'), 700]], { size: 16.2, ink: 'ink2', maxW: 860, lh: 21 });
    // ---- 주인공 ----
    k.label(52, 180, L('THE QUESTION BEHIND THE DECISION', '결정 뒤의 질문'));
    k.bracket(52, 196, 300, 1, { ink: 'ink', w: 3 }, 16);
    k.text(84, 240, L('There is no client.', '의뢰인은 없습니다.'), { size: 42, w: 700 });
    k.text(84, 270, L('I assumed two people who could use the answers: a yellow-taxi fleet operations manager and an operations manager at a ride-hail platform such as Uber or Lyft.', '답을 쓸 사람 둘을 가정하고 질문을 만들었습니다. 옐로캡 차량 운영 관리자와 Uber·Lyft 같은 호출 플랫폼의 운영 관리자입니다.'), { size: 16.2, ink: 'ink2', maxW: 560, lh: 21 });
    chip(k, 668, 281, L('Neither assigns drivers to zones.', '둘 다 기사를 구역에 배치하지는 않습니다.'));
    // ---- 질문 넷 → 결정 넷 ----
    k.label(52, 348, L('FOUR QUESTIONS', '질문 넷'));
    k.label(604, 348, L('FOUR DECISIONS', '결정 넷'));
    const rows: [string, string][] = L(
      [
        ['Which pickup zones have the most trips in each part of the day, and how concentrated are they?', 'which zones the guidance lists'],
        ['Where do trips that start at an airport end?', 'whether airport guidance names destination zones'],
        ['Does the night share of trips differ between weekdays and weekends?', 'whether night guidance is split in two'],
        ['How did the share of trips starting or ending in the congestion zone change after the fee began?', 'whether to review guidance for the zone and its neighbours'],
      ],
      [
        ['시간대마다 어느 픽업 구역에 운행이 많고 얼마나 몰려 있나?', '안내 목록에 넣을 구역'],
        ['공항에서 출발한 운행은 어디서 끝나나?', '공항 안내에 목적지 구역을 적을지'],
        ['야간 운행 비중이 평일과 주말에 다른가?', '야간 안내를 둘로 나눌지'],
        ['요금이 시작된 뒤 혼잡 구역에서 출발하거나 도착한 운행의 비중이 어떻게 바뀌었나?', '그 구역과 주변 구역의 안내를 다시 볼지'],
      ],
    );
    rows.forEach(([q, d], i) => {
      const y = 376 + i * 46;
      k.text(52, y, String(i + 1), { size: 20, font: 'mono', w: 700 });
      const a = k.text(84, y, q, { size: 16.2, ink: 'ink2', maxW: 410, lh: 20 });
      const mid = y - 6 + ((a.lines - 1) * 20) / 2;
      k.arrow([510, mid], [588, mid], { ink: 'ink', w: 1.8 }, 10, i + 1); // 질문 → 결정이 차례로
      k.text(604, y, d, { size: 16.2, w: 700, maxW: 336, lh: 20 });
    });
    // 고쳐진 곳: 넷째 질문은 원래 대기 시간 질문이었다
    k.line([[66, 538], [66, 560], [80, 560]], { ink: 'ink2', w: 1.4 });
    chip(k, 84, 566, L('REVISED · a question about wait times became the zone question', '고쳐진 곳 · 대기 시간 질문이 구역 질문으로 바뀌었습니다'), { strong: true });
    // ---- question-coach의 지적과 남긴 것 ----
    k.label(52, 602, L('THE QUESTION-COACH POINTED OUT', 'question-coach의 지적'));
    const y2 = chips(k, 52, 630, L(['none of the questions mentioned the fee or the zone', 'the cutoffs had no reasons', 'one rule was circular'], ['어느 질문에도 요금이나 구역이 없음', '기준값에 이유가 없음', '규칙 하나가 순환적']), 948);
    chips(k, 52, y2 + 32, [L('Trip counts stayed as the measure, written down as a limit.', '운행 건수는 그대로 기준으로 남기고 한계로 적었습니다.')], 948);
  },
};
