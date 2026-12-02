// 탭 02 DECISION: 주인공 = "Five questions". 질문 다섯 → 화살표가 차례로 그려지고, 쓰임이 적힌 것은 Q3·Q5뿐(실선 칸). 나머지 셋은 점선 빈 칸, Q1 칸에는 답하지 못한 뒷부분과 현재 순위. 문장은 본문 04장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { COUNTRY, f1 } from './data';

export const decision: BpTab = {
  label: { en: 'DECISION', ko: '결정' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('QUESTIONS IN THE NOTEBOOK', '노트북에 적은 질문'));
    k.text(46, 222, L('Five questions', '질문 다섯'), { size: 104, w: 700 });
    const qs = L(
      [['Q1 Where', 'country revenue'], ['Q2 When', 'monthly trend'], ['Q3 What', 'top products'], ['Q4 How much', 'order values'], ['Q5 Who', 'valuable customers']],
      [['Q1 어디서', '국가별 매출'], ['Q2 언제', '월별 추이'], ['Q3 무엇이', '상위 상품'], ['Q4 얼마에', '주문 금액'], ['Q5 누가', '가치 있는 고객']],
    );
    const cw = 172;
    const X = (i: number) => 52 + i * (cw + 9);
    qs.forEach(([a, b], i) => {
      k.rect(X(i), 262, cw, 58, { ink: 'ink', w: 1.6 });
      k.text(X(i) + 10, 286, a, { size: 17, w: 700 });
      k.text(X(i) + 10, 309, b, { size: 16.2, ink: 'ink2' });
      k.arrow([X(i) + cw / 2, 324], [X(i) + cw / 2, 362], { ink: 'ink', w: 1.8 }, 9, i + 1);
    });
    // ---- 쓰임 ----
    const use: Record<number, string[]> = {
      2: L(['4 product groups:', 'stock and marketing', 'check bulk orders', 'review price', 'trim the long tail'], ['상품 4구간:', '재고·마케팅 집중', '대량 주문 확인', '가격 검토', '롱테일 정리']),
      4: L(['4 customer groups:', 'loyalty first', 're-engage', 'upsell', 'low engagement'], ['고객 4구간:', '로열티 우선', '다시 접촉', '업셀링', '참여 낮음']),
    };
    for (let i = 0; i < 5; i++) {
      const used = use[i];
      k.rect(X(i), 366, cw, 170, used ? { ink: 'ink', w: 1.6 } : { ink: 'line', w: 1.2, dash: [5, 3] }, used ? { ink: 'ink', a: 0.06 } : undefined);
      if (used) used.forEach((s, j) => k.text(X(i) + 10, 392 + j * 26, s, { size: 16.2, w: j ? 400 : 700, ink: j ? 'ink2' : 'ink' }));
      else if (i === 0) {
        k.text(X(i) + 10, 392, L('second half', '뒷부분'), { size: 16.2, w: 700 });
        k.text(X(i) + 10, 414, L('not answered', '답하지 못함'), { size: 16.2, ink: 'ink2' });
        COUNTRY.slice(0, 4).forEach((c, j) => k.text(X(i) + 10, 446 + j * 22, `${L(['Netherlands', 'Ireland', 'Germany', 'France'], ['네덜란드', '아일랜드', '독일', '프랑스'])[j]} ${f1(c.share)}%`, { size: 16.2, font: 'mono', ink: 'ink2' }));
      } else k.text(X(i) + 10, 392, L('no use stated', '쓰임 없음'), { size: 16.2, ink: 'ink2' });
    }
    k.text(X(4) + 10, 524, L('wholesale? seasonal?', '도매? 시즌?'), { size: 16.2, ink: 'ink2' });
    k.text(X(2) + 10, 524, L('frequency first', '빈도부터 확인'), { size: 16.2, w: 700 });
    // ---- 아래 ----
    k.line([[52, 572], [948, 572]], { ink: 'line', w: 1 });
    k.text(52, 608, L('“Where, when, what, how much, who”: a flow the AI added after the questions were chosen.', '"어디서, 언제, 무엇이, 얼마에, 누가": 질문을 고른 뒤 AI가 붙인 설명.'), { size: 18, w: 700, maxW: 760, lh: 24 });
  },
};
