// 탭 01 RESULT: 주인공 = 큰 "84.2%"(상위 4개 구분의 매출 비중). 그 아래 18개 구분의 누적 막대(상위 4개가 차오른다),
// 오른쪽 작은 숫자 셋(성장, 미등록, 호스트), 아래 칩 둘(노트북의 권고, 추정치). 문장은 본문 01·07장, 숫자는 CSV
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { f1, HOSTS, POST, SEGS, TOP4, UNL_MH, UNL_TOTAL } from './data';
import { chip, grow } from './kit';

export const result: BpTab = {
  label: { en: 'RESULT', ko: '결과' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('THE ANSWER FIRST', '결론부터'));
    // ---- 주인공 ----
    k.text(44, 296, `${f1(TOP4)}%`, { size: 184, font: 'mono', w: 700, count: true });
    k.text(52, 334, L('of the estimated $389M · top 4 of 18 segments', '전체 추정 매출 $389M 중 · 18개 구분 가운데 상위 4개'), { size: 19, font: L('mono', 'body'), w: 600 });
    // ---- 오른쪽: 나머지 세 질문의 숫자 ----
    const rx = 650;
    const small = (y: number, big: string, label: string) => { k.text(rx, y, big, { size: 34, font: 'mono', w: 700, count: 5 }); k.text(rx, y + 25, label, { size: 16.2, ink: 'ink2', maxW: 298, lh: 20 }); };
    k.line([[rx - 22, 132], [rx - 22, 316]], { ink: 'line', w: 1 });
    small(150, `${f1(POST.Manhattan)}% · ${f1(POST.Brooklyn)}%`, L('Manhattan · Brooklyn, a year after COVID', 'Manhattan · Brooklyn, 코로나 후 연 성장률'));
    small(216, `${f1(UNL_MH)}%`, L(`Manhattan · of ${UNL_TOTAL} unlicensed, by count`, `미등록 ${UNL_TOTAL}개 중 Manhattan · 매물 수 기준`));
    small(282, `${f1(HOSTS(15))}% · ${f1(HOSTS(35))}%`, L('unlicensed revenue, top 15 · top 35 hosts', '미등록 매출 중 상위 15명 · 35명'));
    // ---- 18개 구분 누적 막대: 상위 4개가 차오른다 ----
    const bx = 52;
    const bw = 896;
    const by = 398;
    const bh = 40;
    const X = (pct: number) => bx + (bw * pct) / 100;
    k.label(bx, by - 14, L('SHARE OF REVENUE BY SEGMENT, % · 21,515 LISTINGS WITH A REVENUE VALUE', '구분별 매출 비중, % · 매출 값이 있는 매물 21,515개'));
    SEGS.slice(0, 4).forEach((s, i) => grow(k, X(s.cum - s.share), by, X(s.cum) - X(s.cum - s.share), bh, 1, i + 1)); // 상위 4개가 차례로 차오른다
    k.rect(bx, by, bw, bh, { ink: 'ink', w: 1.6 });
    SEGS.forEach((s, i) => {
      if (i < 3) k.line([[X(s.cum), by], [X(s.cum), by + bh]], { ink: 'bg', w: 3 });
      else if (i < SEGS.length - 1) k.line([[X(s.cum), by], [X(s.cum), by + bh]], { ink: 'line', w: 1 });
      if (i > 3) return;
      const x0 = X(s.cum - s.share) + 6;
      k.text(x0, by + bh + 22, f1(s.share), { size: 18, font: 'mono', w: 700 });
      k.text(x0, by + bh + 42, s.borough, { size: 16.2, ink: 'ink2' });
      k.text(x0, by + bh + 62, s.room, { size: 16.2, ink: 'ink2' });
    });
    k.text(X(TOP4) + 8, by + bh + 22, L('the other 14', '나머지 14개'), { size: 16.2, ink: 'ink2' });
    // ---- 아래: 권고와 단서 ----
    k.line([[52, 536], [948, 536]], { ink: 'line', w: 1 });
    k.label(52, 566, L('RECOMMENDATION IN THE NOTEBOOK', '노트북에 적은 권고'), { ink: 'ink' });
    k.text(52, 604, L('Start with roughly the top 35 hosts', '상위 약 35명부터'), { size: 30, w: 700 });
    const w1 = chip(k, 52, 644, L('goal: 80% of the unlicensed revenue', '목표: 미등록 매출의 80%'));
    chip(k, 52 + w1 + 8, 644, L('a contact list small enough to act on', '바로 실행할 수 있는 크기의 연락 목록'));
    chip(k, 600, 600, L('revenue = estimate for the last 365 days', '매출 = 최근 365일 추정치'), { strong: true });
    chip(k, 600, 644, L('unlicensed: $7.0M, $5.7M in Manhattan', '미등록 $7.0M, 그중 Manhattan $5.7M'));
  },
};
