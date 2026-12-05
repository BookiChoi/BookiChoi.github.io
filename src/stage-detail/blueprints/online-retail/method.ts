// 탭 04 METHOD: 주인공 = 타임라인(7월 6–8일 → 7월 8일 → 7월 11–12일 → 12월 1일, 화살표가 차례로). 정제 규칙 일곱은 7월 11–12일 아래 칩 줄, 매출 기준과 고객 기준은 아래 두 줄. 문장은 본문 05·06장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chips, item } from './kit';

export const method: BpTab = {
  label: { en: 'METHOD', ko: '방법' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('WHAT CAME FIRST, WHAT CAME LATER', '먼저 한 것, 그다음 정한 것'));
    const xs = [52, 290, 528, 766];
    const ty = 214;
    const dates = L(['Jul 6–8', 'Jul 8', 'Jul 11–12', 'Dec 1'], ['7월 6–8일', '7월 8일', '7월 11–12일', '12월 1일']);
    k.line([[52, ty], [948, ty]], { ink: 'line', w: 1.2 });
    xs.forEach((x, i) => {
      k.text(x, ty - 22, dates[i], { size: 38, font: L('mono', 'body'), w: 700 });
      k.circle(x + 8, ty, 8, { ink: 'ink', w: 2.5 }, { ink: i === 3 ? 'bg' : 'ink' });
      if (i === 0) k.text(120, ty + 20, L('too slow →', '오래 걸림 →'), { size: 16.2, w: 700 }); // 처음 며칠이 오래 걸려 질문을 정함
      if (i < 3) k.arrow([x + 22, ty], [xs[i + 1] - 8, ty], { ink: 'ink', w: 3 }, 12, i + 1);
    });
    const col = (i: number, lead: string, text: string) => item(k, xs[i], ty + 40, lead, text, 182);
    col(0, L('No questions.', '질문 없음.'), L('First cell: check every unusual value before objectives.', '첫 셀: 목표 전에 이상한 값부터 조사.'));
    col(1, L('5 questions.', '질문 5개.'), L('From GPT’s candidates; wording unchanged. Top-20% product cut already in them.', 'GPT 후보에서 고름, 문구 그대로. 상위 20% 상품 기준 포함.'));
    col(2, L('Cleaning rules.', '정제 규칙.'), L('I pointed, AI proposed, ^^I approved^^.', '제가 짚고 AI가 제안, ^^제가 승인^^.'));
    col(3, L('Same-day rule.', '같은 날 규칙.'), L('Q1–Q5 recalculated after the EDA.', 'EDA 뒤 추가, Q1–Q5 재계산.'));
    // ---- 정제 규칙 일곱(실행 순서) ----
    k.label(52, 404, L('SEVEN CLEANING RULES, IN EXECUTION ORDER · 541,909 → 528,997 ROWS', '정제 규칙 일곱, 실행 순서 · 541,909 → 528,997행'));
    chips(k, 52, 438, L(
      ['country names: 8,254 changed', 'non-country: −507', 'same-day offset: −600', 'quantity ≤ 0: −10,623', 'unit price ≤ 0: −1,181', 'non-sale invoice: −1', 'revenue column added'],
      ['국가명 정규화: 8,254행 변경', '비국가: −507', '같은 날 상쇄: −600', '수량 0 이하: −10,623', '단가 0 이하: −1,181', '판매 아닌 인보이스: −1', '매출 열 만들기'],
    ), 948);
    // ---- 기준 ----
    k.line([[52, 530], [948, 530]], { ink: 'line', w: 1 });
    const y = item(k, 52, 566, L('Revenue basis (Jul 11):', '매출 기준(7월 11일):'), L('gross: cancellations out, originals kept; pairing judged hard to do reliably.', '총매출: 취소 행만 빼고 원래 주문은 둠. 짝짓기는 구현이 어렵다고 봄.'), 896);
    item(k, 52, y + 8, L('Top-20% customers and VIP:', '고객 상위 20%와 VIP:'), L('same commit as the results; git ^^cannot prove the order^^.', '결과와 같은 커밋, git으로 ^^순서 증명 불가^^.'), 896);
  },
};
