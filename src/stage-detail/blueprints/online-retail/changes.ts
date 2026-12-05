// 탭 07 CHANGES: 주인공 = 가장 큰 주문 £168,469.60 → 12분 뒤 같은 금액 취소(화살표). 규칙과 지운 양, 전 → 후 짝 넷(차례로), 다른 날까지 지운 비교. 문장은 본문 05·06장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chip, pair } from './kit';

export const changes: BpTab = {
  label: { en: 'CHANGES', ko: '바뀐 것' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('DECEMBER 1 · CHANGED LATER', '12월 1일 · 나중에 바꾼 것'));
    // ---- 주인공 ----
    k.text(46, 206, '£168,469.60', { size: 96, font: 'mono', w: 700, count: true });
    k.text(720, 150, L('largest order (removed)', '취소돼서 지운 가장 큰 주문'), { size: 18, w: 700 });
    k.arrow([56, 240], [130, 240], { ink: 'ink', w: 4 }, 14, 1);
    k.text(144, 252, L('cancelled 12 minutes later, same amount', '12분 뒤 같은 금액으로 취소'), { size: 36, w: 700, maxW: 800 });
    // ---- 규칙과 지운 양 ----
    k.rect(52, 292, 896, 74, { ink: 'ink', w: 1.6 }, { ink: 'ink', a: 0.06 });
    k.text(66, 318, L('Rule: same customer · product · unit price · exactly opposite quantity · later that day', '규칙: 같은 고객·상품·단가 · 수량이 정확히 반대 · 같은 날 뒤'), { size: 16.2, w: 700, maxW: 870 });
    k.text(66, 348, L('removed: 600 rows · 171 invoices · £294,683.10 · 2.77% of gross revenue before the rule', '지움: 600행 · 인보이스 171건 · £294,683.10 · 규칙 전 총매출의 2.77%'), { size: 16.2, ink: 'ink2', maxW: 870 });
    // ---- 전 → 후(규칙 없음 → 있음) ----
    k.label(52, 404, L('WITHOUT THE RULE → WITH IT', '규칙 없음 → 있음'));
    let step = 2;
    const rows = L(
      [['Dec 2011 revenue £638,793', '£469,785'], ['orders > £5,000: 18.6%', '16.72%'], ['top 20%, ID’d customers: 74.6%', '73.9%'], ['non-VIP peak: December', 'November']],
      [['2011년 12월 매출 £638,793', '£469,785'], ['£5,000 초과 주문: 18.6%', '16.72%'], ['상위 20%(번호 있는 고객 매출 중): 74.6%', '73.9%'], ['비VIP 최대 달: 12월', '11월']],
    );
    rows.forEach(([a, b], i) => pair(k, i % 2 ? 504 : 52, 420 + Math.floor(i / 2) * 70, 250, 130, a, b, step++));
    // ---- 아래 ----
    const w1 = chip(k, 52, 644, L('other days too: 2,187 more rows · 16.5% · 73.8%', '다른 날까지: 2,187행 더 · 16.5% · 73.8%'), { strong: true });
    chip(k, 52 + w1 + 8, 644, L('added after the EDA · noted in the README', 'EDA 뒤 추가 · README에 적음'));
  },
};
