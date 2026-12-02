// 탭 02 DECISION: 주인공 = 질문 넷 → 결정 넷(화살표가 그려진다). 아래에 네 질문이 한 줄로 이어진다는 문장과 왜 Airbnb인지. 문장은 본문 04·02장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chip } from './kit';

export const decision: BpTab = {
  label: { en: 'DECISION', ko: '결정' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('THE QUESTIONS BEHIND THE DECISIONS', '결정 뒤의 질문'));
    k.label(600, 118, L('DECISIONS', '쓰일 결정'));
    const rows: [string, string][] = L(
      [
        ['Where is the revenue', 'Where to spend investment and marketing budget first. Whether a Superhost program works there.'],
        ['Is the growth real', 'Whether the earlier picture still holds, or the growth story changed.'],
        ['Who carries regulatory risk', 'Whether growth rests on non-compliant listings regulators could take down.'],
        ['Whom to contact first', 'A target list teams can act on Monday morning.'],
      ],
      [
        ['매출은 어디에 있나', '투자와 마케팅 예산을 어디에 먼저 쓸지. 슈퍼호스트 프로그램이 가장 중요한 구분에서 효과가 있는지.'],
        ['성장은 진짜인가', '앞의 그림이 지금도 맞는지, 성장 이야기가 이미 바뀌었는지.'],
        ['규제 위험은 누구에게 있나', '성장의 일부가 규제 당국이 내리게 할 수 있는 비준수 매물 위에 서 있는지.'],
        ['누구부터 접촉하나', '컴플라이언스나 계정 관리팀이 월요일 아침에 바로 움직일 수 있는 대상.'],
      ],
    );
    rows.forEach(([q, d], i) => {
      const y = 142 + i * 104;
      k.text(52, y + 62, `Q${i + 1}`, { size: 64, font: 'mono', w: 700 });
      k.text(156, y + 50, q, { size: 25, w: 700, maxW: 330, lh: 30 });
      k.arrow([500, y + 44], [584, y + 44], { ink: 'ink', w: 2.2 }, 11, i + 1); // Q1 → Q4 차례로
      k.text(600, y + 34, d, { size: 16.2, ink: 'ink2', maxW: 348, lh: 21 });
      if (i < 3) k.line([[86, y + 76], [86, y + 104 + 14]], { ink: 'ink', w: 2.2 }, i + 1); // 네 질문은 한 줄로 이어진다
    });
    k.line([[52, 566], [948, 566]], { ink: 'line', w: 1 });
    k.text(52, 598, L('The four questions form one line.', '네 질문은 한 줄로 이어집니다.'), { size: 20, w: 700 });
    const w = k.label(52, 644, L('WHY THIS COMPANY', '왜 이 기업인가')).w;
    const c1 = chip(k, 52 + w + 16, 644, L('New York data', '뉴욕 데이터'));
    chip(k, 52 + w + 24 + c1, 644, L('a big company', '큰 기업'));
  },
};
