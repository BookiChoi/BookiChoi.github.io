// 탭 04 METHOD: 주인공 = "결과를 보기 전에 규칙을 모두 잠근 분석이 아님" + 날짜 넷의 타임라인(선이 그려진다). 날짜 아래에 그날 있던 것·정해진 것.
// 아래 칩: 라이선스 분류(나중에 셋으로), 가설은 따로 적지 않음. 문장과 날짜는 본문 05장(git 기록)
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chip, item } from './kit';

export const method: BpTab = {
  label: { en: 'METHOD', ko: '방법' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('SET FIRST, CHANGED LATER · GIT HISTORY', '먼저 정한 것, 나중에 바꾼 것 · GIT 기록'));
    k.text(52, 178, L('Not every rule was locked before the results', '결과 전에 규칙을 모두 잠근 분석이 아님'), { size: L(38, 40), w: 700 });
    // ---- 타임라인(순서만: 간격은 날짜 수와 비례하지 않는다) ----
    const ty = 300;
    const xs = [52, 282, 512, 742];
    xs.forEach((x, i) => k.line([[x, ty], [xs[i + 1] ?? 948, ty]], { ink: 'ink', w: 3 }, i + 1)); // 날짜 구간이 차례로 그려진다
    const cols: [string, string, string[]][] = L(
      [
        ['Jul 29', 'code started: already there', ['4 question topics', 'eligibility: under 30 nights', 'host revenue ranking, cumulative share']],
        ['Jul 30', 'same day as the results', ['significance level 0.05', '50% and 80% host thresholds']],
        ['Aug 2', 'code constants', ['top 4 segments, from the Q1 results', 'COVID periods 2010–2019, 2021–2025']],
        ['Aug 3', 'README', ['question wording, current form']],
      ],
      [
        ['7월 29일', '코드를 시작할 때 이미 있던 것', ['질문 4개의 주제', '등록 대상: 최소 숙박 30박 미만', '호스트별 매출 순위와 누적 비중']],
        ['7월 30일', '노트북에 처음 적힌 날, 결과도 같은 날', ['유의수준 0.05', '호스트 50%·80% 기준']],
        ['8월 2일', '코드 상수가 됨', ['상위 4개 구분, Q1 결과에서 나온 값', '코로나 전후 구간 2010–2019, 2021–2025']],
        ['8월 3일', 'README', ['질문 문구, 지금 형태']],
      ],
    );
    cols.forEach(([date, head, items], i) => {
      const x = xs[i];
      k.circle(x + 8, ty, 9, { ink: 'ink', w: 3 }, { ink: i ? 'bg' : 'ink' });
      k.text(x, ty - 30, date, { size: 46, font: L('mono', 'body'), w: 700 });
      let y = k.text(x, ty + 40, head, { size: 16.2, w: 700, maxW: 206, lh: 20 }).y + 6;
      for (const s of items) y = item(k, x, y, '', s, 206, { open: i > 0 }) + 4;
    });
    // ---- 아래 ----
    k.line([[52, 566], [948, 566]], { ink: 'line', w: 1 });
    k.label(52, 596, L('NO BASIS TO SAY JUL 30 CAME BEFORE THE RESULTS', '7월 30일 값은 결과 전에 정했다고 말할 근거가 없음'), { ink: 'ink' });
    const w1 = chip(k, 52, 644, L('license: with or without a number, later 3 groups', '라이선스: 번호 유무 2가지, 나중에 3가지로'));
    chip(k, 52 + w1 + 8, 644, L('test hypotheses not written down separately', '검정의 가설은 문서로 따로 적지 않음'), { strong: true });
  },
};
