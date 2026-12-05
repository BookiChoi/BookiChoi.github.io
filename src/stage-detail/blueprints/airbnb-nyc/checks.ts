// 탭 05 CHECKS: 주인공 = 큰 "27"(pytest)과 그 구성 10·7·6·4(칸이 채워진다). 아래 세 칸: 데이터 정리, 통계 검정, 코드와 숫자 대조.
// 빈 네모 = 검정이 아닌 것·테스트가 없는 것. 문장과 숫자는 본문 06장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { grow, item } from './kit';

export const checks: BpTab = {
  label: { en: 'CHECKS', ko: '검증' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('HOW IT WAS CHECKED', '어떻게 검증했나'));
    // ---- 주인공: pytest 27개 = 10 + 7 + 6 + 4 ----
    k.text(48, 250, '27', { size: 104, font: 'mono', w: 700, count: true });
    k.text(52, 290, L('pytest tests', 'pytest 테스트'), { size: 22, font: L('mono', 'body'), w: 600 });
    const groups: [number, string][] = L(
      [[10, 'analysis functions'], [7, 'loading'], [6, 'cleaning'], [4, 'cross-validation']],
      [[10, '분석 함수'], [7, '불러오기'], [6, '정제'], [4, '교차 검증']],
    );
    const gx = 300;
    const cell = 34;
    groups.forEach(([n, name], i) => {
      const y = 142 + i * 44;
      grow(k, gx, y, n * cell - 6, 28, 0.85, i + 1); // 10 · 7 · 6 · 4 줄이 차례로 채워진다
      for (let c = 1; c < n; c++) k.line([[gx + c * cell - 3, y - 1], [gx + c * cell - 3, y + 29]], { ink: 'bg', w: 6 }); // 막대를 칸으로 자른다
      k.text(gx + 10 * cell + 14, y + 21, String(n), { size: 22, font: 'mono', w: 700, count: i + 1 });
      k.text(gx + 10 * cell + 52, y + 21, name, { size: 18, ink: 'ink2' });
    });
    // ---- 아래 세 칸 ----
    const my = 372;
    k.line([[52, my - 26], [948, my - 26]], { ink: 'line', w: 1 });
    const col = (x: number, w: number, head: string, items: [string, boolean?][]) => {
      k.label(x, my, head, { ink: 'ink' });
      let y = my + 28;
      for (const [s, open] of items) y = item(k, x, y, '', s, w, { open }) + 4;
    };
    col(52, 276, L('DATA CLEANING', '데이터 정리'), L(
      [['5,540 eligible (18.3%): 2,905 exempt · 2,268 licensed · 367 unlicensed'], ['license: empty = unlicensed, “Exempt” = exempt, number = licensed'], ['0 duplicate rows, 3 tables'], ['2026 left out of growth rates']],
      [['등록 대상 5,540개(18.3%): 면제 2,905 · 등록 2,268 · 미등록 367'], ['등록 번호: 비어 있으면 미등록, “Exempt”면 면제, 번호가 있으면 등록'], ['중복 행 0, 테이블 3개'], ['2026년은 성장률에서 뺌']],
    ));
    col(352, 300, L('STATISTICAL TESTS', '통계 검정'), L(
      [['Superhost: Mann-Whitney U, p < 0.001 in all 4'], ['Boroughs, Entire home/apt: Kruskal-Wallis, H = 55.43, p < 0.001'], ['Growth: log-linear regression, R² 0.80 · 0.11'], ['Borough × license: χ² = 2,646.2, df 8, p < 0.001'], ['Calendar: r = −0.108, supporting only'], ['Gini: a metric, not a test', true]],
      [['슈퍼호스트: Mann-Whitney U, 4개 모두 p < 0.001'], ['자치구 간(Entire home/apt): Kruskal-Wallis, H = 55.43, p < 0.001'], ['성장률: 로그선형 회귀, R² 0.80 · 0.11'], ['자치구 × 라이선스: χ² = 2,646.2, 자유도 8, p < 0.001'], ['캘린더: r = −0.108, 보조 신호로만'], ['지니계수: 검정이 아니라 지표', true]],
    ));
    col(676, 272, L('CODE AND NUMBERS', '코드와 숫자'), L(
      [['cleaning in pandas and SQL, cross-validated on the real database'], ['SQL functions Q1–Q4: no unit tests', true], ['numbers cross-checked: README, notebook, CSVs'], ['fixed: missing rate, meaning of 85.8% (a count of listings)']],
      [['정제는 pandas와 SQL 두 곳, 실제 DB에서 교차 검증'], ['SQL로 쓴 Q1~Q4 함수: 단위 테스트 없음', true], ['숫자 대조: README, 노트북, CSV'], ['고친 곳: 결측률, 85.8%의 뜻(매물 수 기준)']],
    ));
  },
};
