// 탭 03 DATA: 주인공 = 행 수 541,909 → 528,997(둘 다 올라가고 화살표가 그려진다). 국가 38 → 36, 고객 번호 없는 행, 기간 띠, 취소 표시, 출처와 고른 이유. 문장은 본문 02·03장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chip, item } from './kit';

export const data: BpTab = {
  label: { en: 'DATA', ko: '데이터' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('UCI ONLINE RETAIL · A UK ONLINE RETAILER', 'UCI ONLINE RETAIL · 영국 온라인 소매업체'));
    // ---- 주인공: 원본 → 정제 ----
    k.text(46, 220, '541,909', { size: 104, font: 'mono', w: 700, count: true });
    k.arrow([90, 238], [90, 284], { ink: 'ink', w: 5 }, 18, 2);
    k.text(46, 372, '528,997', { size: 104, font: 'mono', w: 700, count: 3 });
    k.text(520, 176, L('rows, raw', '행, 원본'), { size: 18, w: 700 });
    k.text(520, 214, L('38 countries', '38개국'), { size: 38, font: L('mono', 'body'), w: 700 });
    k.text(520, 328, L('rows after cleaning', '행, 정제 뒤'), { size: 18, w: 700 });
    k.text(520, 366, L('36 countries', '36개국'), { size: 38, font: L('mono', 'body'), w: 700 });
    // ---- 기간 ----
    k.line([[52, 432], [948, 432]], { ink: 'ink', w: 3 }, 4);
    k.circle(56, 432, 7, { ink: 'ink', w: 2 }, { ink: 'ink' });
    k.circle(944, 432, 7, { ink: 'ink', w: 2 }, { ink: 'ink' });
    k.text(52, 418, '2010-12-01', { size: 18, font: 'mono', w: 700 });
    k.text(948, 418, '2011-12-09', { size: 18, font: 'mono', w: 700, anchor: 'end' });
    // ---- 아래 왼쪽: 고객 번호, 취소 ----
    k.text(52, 500, '24.93%', { size: 38, font: 'mono', w: 700, count: 5 });
    k.text(220, 492, L('of rows (135,080) have no customer ID', '의 행(135,080행)에 고객 번호가 없음'), { size: 16.2, w: 700 });
    k.text(220, 514, L('left out of the customer question only', '고객 질문에서만 뺐음'), { size: 16.2, ink: 'ink2' });
    chip(k, 52, 560, L('invoice starting with C = cancellation', 'C로 시작하는 인보이스 = 취소'), { strong: true });
    // ---- 아래 오른쪽: 출처, 이유 ----
    let y = item(k, 560, 492, L('Provider:', '제공처:'), L('mainly gifts for special occasions; many customers are ^^wholesalers^^.', '주로 기념일용 선물, 고객 중 ^^도매업자^^가 많음.'), 388);
    y = item(k, 560, y + 6, L('Why this data:', '고른 이유:'), L('I had worked in e-commerce, so it felt familiar.', '이커머스 관련 일을 했던 경험이 있어 친숙했음.'), 388);
    chip(k, 52, 620, L('raw data not published here · aggregates only', '원본은 올리지 않음 · 집계만'));
  },
};
