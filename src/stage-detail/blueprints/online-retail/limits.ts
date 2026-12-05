// 탭 08 LIMITS: 주인공 = 큰 구 "Causes not tested". 08장의 사실 전부를 세 묶음의 짧은 표식 줄로(매출 숫자와 정제 / 범위와 기간 / 해석과 검증). 문장은 본문 08장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { item } from './kit';
import { SEG, UK } from './data';

export const limits: BpTab = {
  label: { en: 'LIMITS', ko: '한계' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('WHAT THIS DOES NOT TELL YOU', '말해주지 못하는 것'));
    k.text(46, 212, L('CAUSES', '원인은'), { size: 96, font: L('mono', 'body'), w: 700 });
    k.text(46, 300, L('NOT TESTED', '검정 안 함'), { size: 96, font: L('mono', 'body'), w: 700 });
    k.text(700, 196, L('November surge', '11월 급등'), { size: 18, w: 700 });
    k.text(700, 222, L('VIP November peak', 'VIP의 11월 피크'), { size: 18, w: 700 });
    k.text(700, 248, L('large orders look wholesale', '큰 주문 = 도매?'), { size: 18, w: 700 });
    k.text(700, 280, L('no source · no customer-type column', '출처 없음 · 유형 열 없음'), { size: 16.2, ink: 'ink2', maxW: 248 });
    const col = (x: number, title: string, items: string[]) => {
      k.label(x, 360, title, { ink: 'ink' });
      let y = 392;
      for (const s of items) y = item(k, x, y, '', s, 280) + 6;
    };
    col(52, L('REVENUE AND CLEANING', '매출 숫자와 정제'), L(
      ['same-day exact only', 'partial cancels kept', '6,117 with ID: unmatched', '383 no ID: unpairable', 'pre-Dec 2010: unpairable', 'gross: no net, returns', 'no rule 18.6% · other days 16.5%', 'no ID 24.93%: excluded'],
      ['같은 날 정확한 상쇄만', '부분 취소는 남음', '번호 있는 6,117행: 짝 없음', '번호 없는 383행: 짝 불가', '2010년 12월 이전: 짝 불가', '총매출: 순매출·반품 안 봄', '규칙 없음 18.6% · 다른 날 16.5%', '번호 없음 24.93%: 제외'],
    ));
    col(370, L('SCOPE AND PERIOD', '범위와 기간'), L(
      ['one retailer, one year', `UK ${UK}%: no wider claims`, 'Q1 second half: unanswered', 'Dec 2011: to the 9th', 'one November only'],
      ['한 업체, 한 해', `영국 ${UK}%: 넓혀 말 못 함`, 'Q1 뒷부분: 미답', '12월은 9일까지, 11월 한 번'],
    ));
    col(688, L('INTERPRETATION', '해석과 검증'), L(
      ['no stats test: chance', 'no asserts · one tested rule', 'products ≥ · VIP > median', `Star ${SEG.ur.toLocaleString('en-US')} · Niche ${SEG.ul}`, `Low-price ${SEG.lr.toLocaleString('en-US')} · General ${SEG.ll}`],
      ['통계 검정 없음: 우연', 'assert 없음 · 테스트 하나', '상품 이상 · VIP 초과', `Star ${SEG.ur.toLocaleString('en-US')} · Niche ${SEG.ul}`, `Low-price ${SEG.lr.toLocaleString('en-US')} · General ${SEG.ll}`],
    ));
  },
};
