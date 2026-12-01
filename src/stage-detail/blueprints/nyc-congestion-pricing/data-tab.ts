// 탭 03 DATA: 주인공 = 두 기간 타임라인(전후 비교의 1~9월 세 해, 최근 12개월)과 쓰지 않은 2025년 1~9월, 요금 시작일. 아래 숫자 카드와 빠진 것 한 문장. 문장은 본문 03장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';

export const data: BpTab = {
  label: { en: 'DATA', ko: '데이터' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('TWO THINGS: TRIP RECORDS AND A ZONE LIST', '운행 기록과 구역 목록, 둘'));
    k.text(52, 150, L('TLC Trip Record Data and the MTA’s “Central Business District Taxi Zones” list.', 'TLC Trip Record Data와 MTA의 “Central Business District Taxi Zones” 목록.'), { size: 18, ink: 'ink2', maxW: 880 });
    // ---- 타임라인: 2023년 1월 ~ 2026년 12월(48개월) ----
    const x0 = 52;
    const mw = (948 - 52) / 48;
    const X = (m: number) => x0 + m * mw;
    const h = 46;
    const rowA = 232;
    const rowB = 326;
    const axis = 392;
    const fx = X(24) + (4 / 31) * mw; // 2025년 1월 5일
    k.line([[fx, 186], [fx, axis]], { ink: 'ink', w: 2.5 }, true);
    k.label(fx + 10, 198, L('5 JANUARY 2025 · THE FEE BEGINS', '2025년 1월 5일 · 요금 시작'), { ink: 'ink', w: 700 });
    k.label(x0, rowA - 10, L('BEFORE AND AFTER · JAN–SEP', '전후 비교 · 1~9월'));
    ([[0, '2023', 0.14], [12, L('2024 BEFORE', '2024 전'), 0.26], [36, L('2026 AFTER', '2026 후'), 0.42]] as [number, string, number][]).forEach(([m, t, a]) => {
      k.rect(X(m), rowA, 9 * mw, h, { ink: 'ink', w: 1.6 }, { ink: 'ink', a });
      k.text(X(m) + 10, rowA + 29, t, { size: 16.2, font: 'mono', w: 700 });
    });
    k.rect(X(24), rowA, 9 * mw, h, { ink: 'ink', w: 2.4, dash: [7, 4] });
    k.hatch(X(24), rowA, 9 * mw, h, 12, { ink: 'line', w: 1 });
    const nu = L('NOT USED', '쓰지 않음');
    k.plate(X(24) + 30, rowA + 10, L(98, 86), 26);
    k.text(X(24) + 36, rowA + 29, nu, { size: 16.2, font: 'mono', w: 700 });
    k.label(X(33), rowB - 10, L('LATEST 12 MONTHS', '최근 12개월'));
    k.rect(X(33), rowB, 12 * mw, h, { ink: 'ink', w: 1.6 }, { ink: 'ink', a: 0.26 });
    k.text(X(33) + 10, rowB + 29, L('OCT 2025 – SEP 2026', '2025년 10월~2026년 9월'), { size: 16.2, font: 'mono', w: 700 });
    k.line([[x0, axis], [948, axis]], { ink: 'line', w: 1.5 });
    [2023, 2024, 2025, 2026].forEach((yr, i) => { k.line([[X(i * 12), axis - 6], [X(i * 12), axis + 6]], { ink: 'line', w: 1.5 }); k.label(X(i * 12) + 6, axis + 22, String(yr)); });
    // ---- 숫자 카드 ----
    const cards: [string, string][] = L(
      [['60', 'monthly files, 30 per service, downloaded myself'], ['105 million', 'yellow-taxi rows, about'], ['604 million', 'HVFHV rows, about'], ['38', 'taxi zones in the MTA list, all in Manhattan']],
      [['60개', '월별 파일, 서비스마다 30개, 직접 내려받음'], ['약 1억 500만', '옐로캡 행'], ['약 6억 400만', 'HVFHV 행'], ['38개', 'MTA 목록의 택시 구역, 모두 맨해튼']],
    );
    const ends = cards.map(([n, c], i) => {
      const x = 52 + i * 228;
      k.text(x + 16, 488, n, { size: n.length > 5 ? 27 : 38, font: L('mono', 'body'), w: 700 });
      return k.text(x + 16, 518, c, { size: 16.2, ink: 'ink2', maxW: 180, lh: 20 }).y;
    });
    const bottom = Math.max(...ends) - 20 + 18;
    cards.forEach(([n], i) => k.card(52 + i * 228, 444, 212, bottom - 444, { ink: 'ink', w: 1.6 }, `card ${n}`, { corner: true }));
    k.text(52, bottom + 40, L('Missing: January–September 2025, the first months of the fee. So this analysis cannot show when the change started.', '빠진 것: 2025년 1~9월, 요금이 시작된 첫 몇 달입니다. 그래서 변화가 언제 시작됐는지는 이 분석으로 알 수 없습니다.'), { size: 17, maxW: 780, lh: 23 });
  },
};
