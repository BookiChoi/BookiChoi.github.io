// 탭 05 CHECKS: 주인공 = validator의 재계산(30행 모두 일치, 불일치 0)과 그 한계(독립적인 단계, 다시 계산하지 않은 것).
// 아래: 매칭 단계와 모호한 key 725개(668 / 57), 파일럿, 통계, 400개 key 재매칭. 문장은 본문 06장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { item } from './kit';

export const checks: BpTab = {
  label: { en: 'CHECKS', ko: '검증' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('HOW IT WAS CHECKED', '어떻게 검증했나'));
    // ---- 주인공: 다시 계산한 30행이 모두 일치 ----
    for (let i = 0; i < 30; i++) k.rect(52 + (i % 10) * 26, 138 + Math.floor(i / 10) * 26, 21, 21, undefined, { ink: 'ink', a: 0.6 });
    k.text(340, 178, L('30 rows match', '30행 일치'), { size: 84, w: 700, count: true });
    k.text(340, 210, L('validator recomputation · 0 mismatches', 'validator 재계산 · 불일치 0'), { size: 22, w: 600 });
    let y = k.text(340, 240, L('An AI validator recomputed the numbers with ^^its own code^^.', 'AI validator가 ^^자기 코드^^로 숫자를 다시 계산했습니다.'), { size: 16.2, ink: 'ink2', maxW: 600, lh: 21 }).y;
    y = item(k, 340, y + 4, '', L('It reused the analyst’s cleaning, title-key and matching code, so only the steps after the hours table are independent.', 'analyst의 정제·key·매칭 코드를 재사용해서, 시청시간 표 이후 단계만 독립적입니다.'), 600) + 4;
    item(k, 340, y, L('Not recomputed:', '다시 계산하지 않음:'), L('the bootstrap interval of check 3, or the 725 ambiguous keys and their tie-breaks.', '검정 3 margin의 bootstrap 구간, 모호한 key 725개와 동점 처리.'), 600, { open: true });
    // ---- 아래 세 칸 ----
    const my = 372;
    k.line([[52, my - 22], [948, my - 22]], { ink: 'line', w: 1 });
    // 매칭: 단계 넷 + 모호한 key 띠
    k.label(52, my, L('MATCHING', '매칭'), { ink: 'ink' });
    const steps = L(
      ['IMDb’s main titles first', 'alternate titles (akas) only when none matched', 'then movie/show type and year filters', 'when several works fit, the one with the most votes won'],
      ['IMDb 기본 제목을 먼저', '맞는 게 없을 때만 대체 제목(akas)', '영화/시리즈 유형과 연도로 거름', '후보가 여럿이면 투표 수가 가장 많은 작품'],
    );
    steps.forEach((s, i) => {
      const sy = my + 28 + i * 24;
      k.circle(62, sy - 6, 9, { ink: 'ink', w: 1.4 });
      if (i < 3) k.line([[62, sy + 3], [62, sy + 9]], { ink: 'line', w: 1.4 });
      k.text(82, sy, s, { size: 16.2, ink: 'ink2' });
    });
    // 모호한 key: 투표 수로 정한 것과 나머지(띠의 나눔은 두 수의 비)
    const by0 = my + 124;
    const bw = 404;
    const a = (bw * 668) / 725;
    k.rect(52, by0, a - 2, 14, undefined, { ink: 'ink', a: 0.6 });
    k.rect(52 + a, by0, bw - a, 14, { ink: 'ink', w: 1.4 });
    y = item(k, 52, by0 + 40, L('668 of 725 ambiguous keys:', '모호한 key 725개 중 668개:'), L('the most votes won.', '투표 수가 가장 많은 작품.'), 420) + 2;
    y = item(k, 52, y, L('The other 57:', '나머지 57개:'), L('a candidate matching several parts of the title was preferred.', '제목의 여러 부분에 동시에 맞는 후보를 우선했습니다.'), 420, { open: true }) + 2;
    k.text(52, y + 2, L('These ^^725^^ were not checked by hand.', '이 ^^725개^^는 손으로 확인하지 않았습니다.'), { size: 16.2, w: 700 });
    // 파일럿
    const px = 500;
    k.label(px, my, L('PILOT', '파일럿'), { ink: 'ink' });
    y = k.text(px, my + 28, L('Pilot of 30 matches: ^^all 30^^ correct on an AI check (the bar was 27).', '파일럿 30건: AI 확인으로 ^^30건 모두^^ 맞음(기준 27건).'), { size: 16.2, ink: 'ink2', maxW: 196, lh: 20 }).y;
    item(k, px, y + 6, '', L('That is weaker evidence than a hand check, so it is also listed as a limit.', '직접 확인보다 약한 근거라서 한계에도 적어 두었습니다.'), 196, { open: true });
    // 통계 + 재매칭
    const sx = 724;
    k.label(sx, my, L('STATISTICS', '통계'), { ink: 'ink' });
    y = k.text(sx, my + 28, L('Bootstrap intervals that resample titles, not years.', '연도가 아니라 타이틀을 다시 뽑는 bootstrap 구간.'), { size: 16.2, ink: 'ink2', maxW: 224, lh: 20 }).y;
    k.label(sx, y + 20, L('RE-MATCH', '재매칭'), { ink: 'ink' });
    k.text(sx, y + 54, L('351 of 358', '358건 중 351건'), { size: L(34, 30), w: 700 });
    const rw = 220;
    const ra = (rw * 351) / 358;
    k.rect(sx, y + 66, ra - 2, 10, undefined, { ink: 'ink', a: 0.6 });
    k.rect(sx + ra, y + 66, rw - ra, 10, { ink: 'ink', w: 1.2 });
    k.text(sx, y + 100, L('comparable cases agreed (98.0%) in a 400-key re-match, but it shares the same “most votes” logic.', '400개 key 재매칭에서 비교 가능한 건이 같았지만(98.0%), 같은 “투표 수 최다” 논리를 씁니다.'), { size: 16.2, ink: 'ink2', maxW: 224, lh: 20 });
  },
};
