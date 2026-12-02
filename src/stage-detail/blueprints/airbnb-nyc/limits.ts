// 탭 08 LIMITS: 주인공 = "증명이 아님"(미등록 = 등록 번호 칸이 비어 있음). 오른쪽에 다룬 범위 18.3%(막대가 차오른다),
// 아래는 08장의 사실 전부를 칩으로(네 묶음, 서술 문장 없음). 문장과 숫자는 본문 08장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chips, grow } from './kit';

export const limits: BpTab = {
  label: { en: 'LIMITS', ko: '한계' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('WHAT THIS DOES NOT TELL YOU', '말해주지 못하는 것'));
    // ---- 주인공 ----
    k.text(46, 232, L('NOT PROOF', '증명이 아님'), { size: L(112, 118), font: L('mono', 'body'), w: 700 });
    k.text(52, 268, L('unlicensed = the license number field is empty', '미등록 = 등록 번호 칸이 비어 있음'), { size: 18, w: 600 });
    // ---- 다룬 범위 ----
    const rx = 690;
    const rw = 258;
    k.label(rx, 148, L('COVERED', '다룬 범위'));
    k.text(rx, 196, '18.3%', { size: 44, font: 'mono', w: 700, count: true });
    grow(k, rx, 210, rw * 0.183, 18, 1, 1);
    k.rect(rx, 210, rw, 18, { ink: 'ink', w: 1.4 });
    k.text(rx, 252, L('minimum stay under 30 nights', '최소 숙박 30박 미만'), { size: 16.2, ink: 'ink2' });
    k.text(rx, 272, L('the other 82% or so: not covered', '나머지 약 82%: 말하지 않음'), { size: 16.2, ink: 'ink2' });
    k.line([[52, 290], [948, 290]], { ink: 'line', w: 1 });
    // ---- 08장의 사실: 칩 네 묶음(왼쪽 둘, 오른쪽 둘) ----
    const group = (x: number, y: number, right: number, head: string, items: string[]) => { k.label(x, y, head, { ink: 'ink' }); return chips(k, x, y + 30, items, right); };
    let y = group(52, 318, 492, L('REVENUE NUMBERS', '매출 숫자'), L(
      ['estimate, not payouts', '28.9% empty', 'with a value: about 55% are 0', 'about 32% generated revenue', 'Q1: empty excluded', 'Q3, Q4: empty = 0', '521 of 5,540 eligible', '72 of 367 unlicensed', '$7.0M may be understated'],
      ['추정치, 정산액 아님', '28.9% 비어 있음', '값이 있는 매물의 약 55%가 0', '매출이 발생한 매물 약 32%', 'Q1: 빈 매출 뺌', 'Q3·Q4: 0으로 계산', '5,540개 중 521개', '367개 중 72개', '$7.0M은 작게 잡혔을 수 있음'],
    ));
    group(52, y + 40, 492, L('RECOMMENDATION', '권고'), L(
      ['top 35: actionable list size', 'no evidence that contacting hosts leads to registration', 'Gini 0.62, 0.63: not comparable'],
      ['상위 약 35명: 실행할 수 있는 크기', '연락하면 등록이 이뤄진다는 근거가 아님', '지니계수 0.62·0.63: 비교할 수 없음'],
    ));
    y = group(512, 318, 948, L('GROWTH · SUPERHOST', '성장 · 슈퍼호스트'), L(
      ['reviews: demand proxy', 'not stays or revenue', 'current listings only', '2020, 2026 left out', '5 years, p = 0.041: thin', 'calendar: future availability', 'Superhost: comparison only', 'top 4 segments only'],
      ['리뷰 수: 대리 지표', '숙박 수·매출 아님', '현재 매물의 리뷰만', '2020·2026년 뺌', '5개 연도 · p = 0.041', '얇은 근거', '달력: 예약 가능 구간', '슈퍼호스트: 비교일 뿐', '상위 4개 구분만'],
    ));
    group(512, y + 40, 948, L('DATA · REPRODUCIBILITY', '데이터 · 재현'), L(
      ['one snapshot, June 2026', 'Bronx Shared room: 2', 'Staten Island Shared room: 3', 'no SQLite script', 'README: tables, columns only', 'no file names', 'no download dates'],
      ['2026년 6월 스냅샷', 'Bronx Shared room 2개', 'Staten Island Shared room 3개', 'SQLite 스크립트 없음', 'README: 테이블과 열만', '파일 이름 없음', '내려받은 날짜 없음'],
    ));
  },
};
