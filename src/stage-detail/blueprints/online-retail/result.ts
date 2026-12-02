// 탭 01 RESULT: 주인공 = 큰 "84.4%"(영국의 매출 비중). 오른쪽에 나머지 네 답(차례로 올라간다), 아래 다섯 질문 띠(집중이 나온 셋이 차오른다)와 단서 칩. 문장은 본문 01장, 숫자는 CSV와 본문
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { BIG5K, CUSTOMERS, f1, GROWTH, PRODUCTS, UK } from './data';
import { chip, grow } from './kit';

export const result: BpTab = {
  label: { en: 'RESULT', ko: '결과' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('THE ANSWER FIRST', '결론부터'));
    // ---- 주인공 ----
    k.text(44, 296, `${UK}%`, { size: 184, font: 'mono', w: 700, count: true });
    k.text(52, 334, L('of revenue · the UK', '매출 중 · 영국'), { size: 19, font: L('mono', 'body'), w: 600 });
    // ---- 오른쪽: 나머지 네 답 ----
    const rx = 650;
    k.line([[rx - 22, 120], [rx - 22, 350]], { ink: 'line', w: 1 });
    const small = (y: number, big: string, label: string, step: number) => { k.text(rx, y, big, { size: 34, font: 'mono', w: 700, count: step }); k.text(rx, y + 23, label, { size: 16.2, ink: 'ink2', maxW: 298, lh: 20 }); };
    small(146, `+${f1(GROWTH)}%`, L('monthly revenue, Dec 2010 → Nov 2011', '월 매출, 2010년 12월 → 2011년 11월'), 2);
    small(206, `${78.2}%`, L(`top 20% of ${PRODUCTS.toLocaleString('en-US')} products (803)`, `상품 ${PRODUCTS.toLocaleString('en-US')}개 중 상위 20%(803개)`), 3);
    small(266, `${f1(BIG5K)}%`, L('182 orders above £5,000 (0.9%)', '£5,000 초과 주문 182건(0.9%)'), 4);
    small(326, `${73.9}%`, L(`top 20% of ${CUSTOMERS.toLocaleString('en-US')} customers (866)`, `고객 ${CUSTOMERS.toLocaleString('en-US')}명 중 상위 20%(866명)`), 5);
    // ---- 다섯 질문 띠: 집중이 나온 셋(국가, 상품, 고객)이 차오른다 ----
    const qs = L(['Where', 'When', 'What', 'How much', 'Who'], ['어디서', '언제', '무엇이', '얼마에', '누가']);
    const hot = [0, 2, 4];
    k.label(52, 410, L('CONCENTRATED IN A FEW · THREE OF THE FIVE QUESTIONS', '소수에 몰림 · 다섯 질문 중 셋'));
    const bw = 172;
    qs.forEach((q, i) => {
      const x = 52 + i * (bw + 9);
      if (hot.includes(i)) grow(k, x, 426, bw, 46, 0.85, hot.indexOf(i) + 6);
      k.rect(x, 426, bw, 46, { ink: 'ink', w: hot.includes(i) ? 1.6 : 1, dash: hot.includes(i) ? undefined : [5, 3] });
      k.text(x + 12, 456, q, { size: 20, w: 700, ink: hot.includes(i) ? 'bg' : 'ink2' });
    });
    k.text(52, 500, L('countries · products · customers', '국가 · 상품 · 고객'), { size: 16.2, ink: 'ink2' });
    // ---- 아래: 단서 ----
    k.line([[52, 540], [948, 540]], { ink: 'line', w: 1 });
    chip(k, 52, 590, L('numbers leave out orders cancelled on the same day', '같은 날 취소된 주문을 뺀 숫자'), { strong: true });
    chip(k, 52, 638, L('rule: chapter 06', '규칙: 06장'));
    chip(k, 220, 638, L('limits: chapter 08', '한계: 08장'));
  },
};
