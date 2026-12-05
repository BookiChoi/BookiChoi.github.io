// 탭 03 DATA: 주인공 = 두 기간 타임라인(전후 비교의 1~9월 세 해, 최근 12개월)과 쓰지 않은 2025년 1~9월, 요금 시작일.
// 세 해를 잇는 묶음선(같은 달끼리), 아래 숫자 카드(72 → 60 파일, 행 수, 구역 38개)와 카드마다 붙는 단서, 빠진 것 한 문장. 문장은 본문 03장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { item } from './kit';

export const data: BpTab = {
  label: { en: 'DATA', ko: '데이터' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('TWO THINGS: TRIP RECORDS AND A ZONE LIST', '운행 기록과 구역 목록, 둘'));
    k.text(52, 146, L('TLC Trip Record Data and the MTA’s “Central Business District Taxi Zones” list.', 'TLC Trip Record Data와 MTA의 “Central Business District Taxi Zones” 목록.'), { size: 16.2, ink: 'ink2', maxW: 880 });
    // ---- 타임라인: 2023년 1월 ~ 2026년 12월(48개월) ----
    const x0 = 52;
    const mw = (948 - 52) / 48;
    const X = (m: number) => x0 + m * mw;
    const h = 42;
    const rowA = 206;
    const rowB = 298;
    const axis = 352;
    const fx = X(24) + (4 / 31) * mw; // 2025년 1월 5일
    k.line([[fx, 164], [fx, axis]], { ink: 'ink', w: 2.5 }, true);
    k.label(fx + 10, 176, L('5 JANUARY 2025 · THE FEE BEGINS', '2025년 1월 5일 · 혼잡통행료 시작'), { ink: 'ink', w: 700 });
    k.label(x0, rowA - 10, L('BEFORE AND AFTER · JAN–SEP', '전후 비교 · 1~9월'));
    ([[0, '2023', 0.14], [12, L('2024 BEFORE', '2024 전'), 0.26], [36, L('2026 AFTER', '2026 후'), 0.42]] as [number, string, number][]).forEach(([m, t, a]) => {
      k.rect(X(m), rowA, 9 * mw, h, { ink: 'ink', w: 1.6 }, { ink: 'ink', a });
      k.text(X(m) + 10, rowA + 27, t, { size: 16.2, font: 'mono', w: 700 });
    });
    k.rect(X(24), rowA, 9 * mw, h, { ink: 'ink', w: 2.4, dash: [7, 4] });
    k.hatch(X(24), rowA, 9 * mw, h, 12, { ink: 'line', w: 1 });
    k.plate(X(24) + 30, rowA + 8, L(98, 86), 26);
    k.text(X(24) + 36, rowA + 27, L('NOT USED', '쓰지 않음'), { size: 16.2, font: 'mono', w: 700 });
    // 같은 달끼리: 세 칸을 잇는 묶음선
    const by0 = rowA + h + 12;
    k.path([...[0, 12, 36].map((m): [number, number][] => [[X(m), by0 - 6], [X(m), by0], [X(m + 9), by0], [X(m + 9), by0 - 6]]), [[X(4.5), by0], [X(4.5), by0 + 8], [X(40.5), by0 + 8], [X(40.5), by0]], [[X(16.5), by0], [X(16.5), by0 + 8]]], { ink: 'ink2', w: 1.3 });
    k.text(x0, by0 + 28, L('Same months, so ^^season^^ is not the difference.', '같은 달끼리 비교하니 ^^계절 차이^^는 아닙니다.'), { size: 16.2, ink: 'ink2' });
    k.label(X(33), rowB - 10, L('LATEST 12 MONTHS', '최근 12개월'));
    k.rect(X(33), rowB, 12 * mw, h, { ink: 'ink', w: 1.6 }, { ink: 'ink', a: 0.26 });
    k.text(X(33) + 10, rowB + 27, L('OCT 2025 – SEP 2026', '2025년 10월~2026년 9월'), { size: 16.2, font: 'mono', w: 700 });
    k.line([[x0, axis], [948, axis]], { ink: 'line', w: 1.5 });
    [2023, 2024, 2025, 2026].forEach((yr, i) => { k.line([[X(i * 12), axis - 6], [X(i * 12), axis + 6]], { ink: 'line', w: 1.5 }); k.label(X(i * 12) + 6, axis + 22, String(yr)); });
    // ---- 숫자 카드: 숫자 + 설명 + 단서 ----
    const cy = 386;
    const cards: [string, string, string, string][] = L(
      [
        ['60', 'monthly files, 30 per service, downloaded myself', 'Proposed first:', '72 files including 2025. Then 2025 became optional.'],
        ['105 million', 'yellow-taxi rows', '', ''],
        ['604 million', 'HVFHV rows', 'HVFHV here:', 'every licensee in the files, not only the best-known apps.'],
        ['38', 'taxi zones in the MTA list, all in Manhattan', '', 'Used as published and saved before any result.'],
      ],
      [
        ['60개', '월별 파일, 서비스마다 30개, 직접 내려받음', '처음 제안:', '2025년을 넣은 72개. 2025년은 선택 사항으로 바뀌었습니다.'],
        ['약 1억 500만', '옐로캡 행', '', ''],
        ['약 6억 400만', 'HVFHV 행', '여기서 HVFHV:', '가장 알려진 앱만이 아니라 파일에 있는 모든 면허 보유자.'],
        ['38개', 'MTA 목록의 택시 구역, 모두 맨해튼', '', '공개된 그대로 쓰고 결과를 보기 전에 저장했습니다.'],
      ],
    );
    const ends = cards.map(([n, c, lead, note], i) => {
      const x = 52 + i * 228;
      if (k.lang === 'en' && (i === 1 || i === 2)) k.label(x + 16, cy + 24, 'ABOUT'); // 본문 어순: "about 105 million … rows". ko는 숫자에 "약"이 들어 있다
      const t = k.text(x + 16, cy + 54, n, { size: n.length > 5 ? 27 : 36, font: L('mono', 'body'), w: 700, count: /^\d[\d,.]*(?: million|개)?$/.test(n) ? i || true : undefined }); // 순수 숫자인 카드만 올라간다(ko의 "약 1억 500만"은 그대로)
      if (i === 0) { // 72 → 60: 처음 제안한 수에 줄을 긋는다
        const w72 = k.text(x + 16 + t.w + 26, cy + 54, '72', { size: 24, font: 'mono', ink: 'ink2' }).w;
        k.line([[x + 16 + t.w + 22, cy + 46], [x + 16 + t.w + 30 + w72, cy + 46]], { ink: 'ink', w: 1.6 });
      }
      let y = k.text(x + 16, cy + 80, c, { size: 16.2, ink: 'ink2', maxW: 180, lh: 20 }).y;
      if (note) y = item(k, x + 16, y + 6, lead, note, 180, { open: true });
      return y;
    });
    const bottom = Math.max(...ends) - 20 + 18;
    cards.forEach(([n], i) => k.card(52 + i * 228, cy, 212, bottom - cy, { ink: 'ink', w: 1.6 }, `card ${n}`, { corner: true }));
    k.text(52, bottom + 30, L('Missing: ^^January–September 2025^^, the first months of the fee. So this analysis cannot show when the change started.', '빠진 것: ^^2025년 1~9월^^, 혼잡통행료가 시작된 첫 몇 달입니다. 그래서 변화가 언제 시작됐는지는 이 분석으로 알 수 없습니다.'), { size: 16.2, maxW: 790, lh: 21 });
  },
};
