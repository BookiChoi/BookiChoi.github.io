// 탭 07 CHANGES: 주인공 = 라이선스 분류 "2 → 3"(화살표가 그려진다). 그 아래 전 → 후 짝 넷(Q1의 범위, 질문 문구, 차트의 ID, 어긋난 숫자),
// 아래 칩 둘(결과와 같은 날 적힌 기준, 코드 상수가 된 날). 문장은 본문 05·06·09장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chip, pair } from './kit';

export const changes: BpTab = {
  label: { en: 'CHANGES', ko: '바뀐 것' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('WHAT CHANGED LATER', '나중에 바뀐 것'));
    // ---- 주인공: 라이선스 분류 2 → 3 ----
    k.text(48, 250, '2', { size: 104, font: 'mono', w: 700, count: true });
    k.arrow([134, 214], [270, 214], { ink: 'ink', w: 6 }, 24, 1);
    k.text(292, 250, '3', { size: 104, font: 'mono', w: 700, count: 2 });
    k.label(500, 168, L('LICENSE CLASSIFICATION', '라이선스 분류'), { ink: 'ink' });
    k.text(500, 204, L('with or without a license number', '등록 번호가 있는지 없는지'), { size: 18, ink: 'ink2' });
    k.arrow([500, 226], [540, 226], { ink: 'ink', w: 1.8 }, 9, 2);
    k.text(552, 232, L('unlicensed · exempt · licensed', '미등록 · 면제 · 등록'), { size: 24, w: 700 });
    // ---- 전 → 후 ----
    let y = 320;
    let step = 3; // 전 → 후 화살표는 큰 화살표 뒤에 차례로
    for (const [a, b] of L(
      [
        ['Q1: the Superhost effect', 'revenue concentration, with Superhost as a sub-analysis'],
        ['question wording', 'current form in the README, August 3'],
        ['host IDs in charts · customer IDs in another project’s charts', 'ranks'],
        ['mismatches: missing rate, meaning of 85.8% (a count of listings)', 'fixed in the analysis repository’s documents'],
      ],
      [
        ['Q1: 슈퍼호스트 효과', '매출 집중(슈퍼호스트는 그 안의 하위 분석)'],
        ['질문 문구', '8월 3일 README에서 지금 형태'],
        ['차트의 호스트 ID · 다른 프로젝트의 고객 ID', '순위'],
        ['어긋난 곳: 결측률, 85.8%의 뜻(매물 수 기준)', '분석 레포 문서에서 고침'],
      ],
    )) y = pair(k, 52, y, 380, 452, a, b, step++) + 12;
    // ---- 아래 ----
    const w1 = chip(k, 52, 644, L('0.05 · 50% · 80%: same day as the results', '0.05 · 50% · 80%: 결과와 같은 날'), { strong: true });
    chip(k, 52 + w1 + 8, 644, L('top 4 and COVID periods: constants on August 2', '상위 4개와 코로나 전후 구간: 8월 2일 상수'));
  },
};
