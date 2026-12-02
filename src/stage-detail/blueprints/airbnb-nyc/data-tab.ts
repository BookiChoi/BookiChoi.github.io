// 탭 03 DATA: 주인공 = 큰 "30,259"(listings 행 수)와 90열. 테이블 셋(행 수와 쓰임), 스냅샷 기간, 추정 매출이 비어 있는 28.9%(막대가 차오른다),
// 칩(0은 쉬는 매물, SQLite, 원본은 올리지 않음). 문장과 숫자는 본문 03장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chip, grow } from './kit';

export const data: BpTab = {
  label: { en: 'DATA', ko: '데이터' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('INSIDE AIRBNB · NEW YORK CITY', 'INSIDE AIRBNB · NEW YORK CITY'));
    // ---- 주인공 ----
    k.text(44, 268, '30,259', { size: 150, font: 'mono', w: 700, count: true });
    k.text(610, 186, L('listings', '매물'), { size: 34, w: 700 });
    k.text(610, 226, L('90 columns', '90열'), { size: 26, font: L('mono', 'body'), w: 600 });
    k.text(610, 262, L('snapshot, June 14 to 23, 2026', '스냅샷, 2026년 6월 14일~23일 수집'), { size: 16.2, ink: 'ink2', maxW: 330, lh: 20 });
    // ---- 테이블 셋 ----
    const cards: [string, string, string][] = L(
      [
        ['listings', '30,259 rows', 'location, room type, minimum nights, license number, estimated revenue'],
        ['calendar', '11,152,576 rows', 'June 14, 2026 to June 22, 2027: availability, not actual stays. Supporting indicator only'],
        ['reviews', '990,170 rows', 'May 2009 to June 2026: review counts as a proxy for demand'],
      ],
      [
        ['listings', '30,259행', '위치, 숙소 유형, 최소 숙박일, 등록 번호, 최근 365일 추정 매출'],
        ['calendar', '11,152,576행', '2026년 6월 14일~2027년 6월 22일의 예약 가능 달력, 묵은 기록이 아님: 보조 지표로만'],
        ['reviews', '990,170행', '2009년 5월~2026년 6월: 리뷰 수를 수요의 대리 지표로'],
      ],
    );
    cards.forEach(([name, n, note], i) => {
      const x = 52 + i * 304;
      k.card(x, 300, 288, 132, { ink: i ? 'line' : 'ink', w: i ? 1.2 : 1.8 }, name);
      k.text(x + 14, 330, name, { size: 20, font: 'mono', w: 700 });
      k.text(x + 14, 358, n, { size: 20, font: L('mono', 'body'), w: 600 });
      k.text(x + 14, 384, note, { size: 16.2, ink: 'ink2', maxW: 260, lh: 20 });
    });
    // ---- 비어 있는 추정 매출 ----
    const by = 492;
    k.label(52, by - 16, L('NO ESTIMATED REVENUE', '추정 매출이 비어 있는 매물'));
    k.text(52, by + 44, '28.9%', { size: 52, font: 'mono', w: 700, count: 2 });
    k.text(52, by + 70, L('8,744 listings', '8,744개'), { size: 18, font: L('mono', 'body'), w: 600, count: 2 });
    const bx = 260;
    const bw = 688;
    grow(k, bx, by, bw * 0.289, 34, 0.75, 2);
    k.rect(bx, by, bw, 34, { ink: 'ink', w: 1.6 });
    for (let i = 1; i < 10; i++) k.line([[bx + (bw * i) / 10, by], [bx + (bw * i) / 10, by + 34]], { ink: 'bg', w: 2 });
    chip(k, bx, by + 66, L('revenue of 0 = resting listings, left as they are', '매출 0 = 쉬고 있는 매물, 그대로 둠'));
    // ---- 아래 칩 ----
    const w1 = chip(k, 52, 644, L('3 tables loaded into SQLite, analyzed with SQL', '테이블 3개를 SQLite로 불러와 SQL로 분석'));
    chip(k, 52 + w1 + 8, 644, L('raw data not published · aggregated results only', '원본은 올리지 않음 · 집계 결과만'), { strong: true });
  },
};
