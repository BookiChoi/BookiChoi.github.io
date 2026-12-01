// 탭 02 DECISION: 주인공 = "의뢰인은 없습니다". 가정한 두 사람과, 질문 넷 → 결정 넷 연결. 문장은 본문 04장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';

export const decision: BpTab = {
  label: { en: 'DECISION', ko: '결정' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('THE QUESTION BEHIND THE DECISION', '결정 뒤의 질문'));
    k.bracket(52, 138, 252, 1, { ink: 'ink', w: 3 }, 16);
    k.text(84, 190, L('There is no client.', '의뢰인은 없습니다.'), { size: 46, w: 700 });
    k.text(84, 226, L('I assumed two people who could use the answers: a yellow-taxi fleet operations manager and an operations manager at a ride-hail platform such as Uber or Lyft.', '답을 쓸 사람 둘을 가정하고 질문을 만들었습니다. 옐로캡 차량 운영 관리자와 Uber·Lyft 같은 호출 플랫폼의 운영 관리자입니다.'), { size: 18, ink: 'ink2', maxW: 840, lh: 24 });
    k.label(52, 308, L('FOUR QUESTIONS', '질문 넷'));
    k.label(604, 308, L('FOUR DECISIONS', '결정 넷'));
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
      const y = 344 + i * 76;
      k.text(52, y, String(i + 1), { size: 20, font: 'mono', w: 700 });
      const a = k.text(84, y, q, { size: 17, ink: 'ink2', maxW: 410, lh: 22 });
      const mid = y - 6 + ((a.lines - 1) * 22) / 2;
      k.arrow([510, mid], [588, mid], { ink: 'ink', w: 1.8 }, 10, true);
      k.text(604, y, d, { size: 18, w: 700, maxW: 330, lh: 23 });
    });
  },
};
