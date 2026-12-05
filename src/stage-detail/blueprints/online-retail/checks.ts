// 탭 05 CHECKS: 주인공 = "10 tests"(취소 상쇄 규칙만). 없는 것 셋(점선 칩), 한 것 넷(표식 줄)과 규칙을 넣을 때의 행 수 대조(화살표). 문장은 본문 06장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chip, item } from './kit';

export const checks: BpTab = {
  label: { en: 'CHECKS', ko: '검증' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('HOW IT WAS CHECKED', '어떻게 검증했나'));
    k.text(46, 230, L('10 tests', '테스트 10개'), { size: 104, font: L('mono', 'body'), w: 700, count: true });
    k.text(L(560, 616), 176, L('automated', '자동화'), { size: 18, w: 700 });
    k.text(L(560, 616), 202, L('cancellation offset rule only', '취소 상쇄 규칙만'), { size: 18, ink: 'ink2' });
    // ---- 없는 것 ----
    let x = 52;
    for (const s of L(['statistical tests: none', 'notebook asserts: none', 'recalculation in SQL: not done'], ['통계 검정 없음', '노트북 assert 없음', 'SQL로 다시 계산 안 함'])) x += chip(k, x, 284, s) + 8;
    k.text(52, 322, L('Descriptive statistics only: shares, medians, distributions.', '기술 통계만: 비중, 중앙값, 분포.'), { size: 16.2, ink: 'ink2' });
    // ---- 규칙을 넣을 때 ----
    k.label(52, 372, L('WHEN THE RULE WAS ADDED · CLAUDE CODE RERAN EACH STEP', '규칙을 넣을 때 · Claude Code가 단계별로 다시 실행'));
    k.text(52, 418, '541,909', { size: 38, font: 'mono', w: 700, count: 2 });
    k.arrow([236, 405], [348, 405], { ink: 'ink', w: 3 }, 12, 3);
    k.text(360, 418, '528,997', { size: 38, font: 'mono', w: 700, count: 4 });
    k.text(560, 412, L('matched', '일치'), { size: 18, w: 700 });
    // ---- 한 것 ----
    let y = item(k, 52, 476, L('Check cells:', '확인 셀:'), L('9,287 cancellations, all negative; 1,336 more negatives. Top 20% = ^^78.2%^^, not strict 80/20.', '취소 9,287행 모두 음수, 취소 아닌 음수 1,336행. 상위 20% = ^^78.2%^^, 엄밀한 80/20 아님.'), 896);
    y = item(k, 52, y + 6, L('December review:', '12월 점검:'), L('the notebook sum came after removing ^^507 non-country rows^^; its title said raw.', '노트북 합은 ^^비국가 507행^^을 지운 뒤 값, 제목은 원본.'), 896);
    y = item(k, 52, y + 6, L('Documents:', '문서:'), L('README, notebook and CSVs cross-checked; three fixes.', 'README, 노트북, CSV 대조, 세 곳 고침.'), 896);
    let cx = 70;
    for (const s of L(['question-timing sentence', 'cell 79 title', 'non-VIP peak'], ['질문 시점 문장', '셀 79 제목', '비VIP 피크'])) cx += chip(k, cx, y + 26, s) + 8;
    chip(k, 52, 650, L('also: non-products in the top 20%, leftover non-sale invoices, missing rate', '그 밖: 상위 20%의 비상품, 남는 비판매 인보이스, 결측 비율'));
  },
};
