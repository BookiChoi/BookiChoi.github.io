// 탭 04 METHOD: 주인공 = 계절 규칙 지그재그(개념 도식, 값 아님) + "at least 2 pp" 치수선.
// 세 검정이 모두 통과해야 함(괄호), 민감도 1.5·3 pp, 5,040 순서 permutation, 2 pp는 사업적 근거 없이 고정한 값, 규칙·매핑표를 점유율 계산 전에 확정,
// 어떻게 검증했나 카드 넷(06장: 매칭, 파일럿, 통계, 검증). 검정 대상 8개 중 7개는 03 DATA 탭의 우선순위 막대가 설명한다
import type { BpTab } from '../index';
import type { Kit, Pt } from '../../blueprintKit';

export const method: BpTab = {
  label: { en: 'METHOD', ko: '방법' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    // ---- 주인공: 규칙 도식 ----
    k.label(52, 118, L('THE RULE, SET IN ADVANCE', '먼저 정한 규칙'));
    const xs = [74, 140, 206, 272, 338, 404, 470];
    const hi = 214;
    const lo = 318;
    const pts = xs.map((x, i): Pt => [x, i % 2 ? hi : lo]); // 상반기(아래) → 하반기(위) → … 개념만
    k.line([[56, 362], [490, 362]], { ink: 'line', w: 1.2 });
    k.line(pts, { ink: 'ink', w: 4, cap: 'round' }, true);
    pts.forEach((p, i) => {
      k.circle(p[0], p[1], 5, { ink: 'ink', w: 2 }, { ink: 'bg' });
      k.line([[p[0], 356], [p[0], 368]], { ink: 'line', w: 1 });
      k.text(p[0], 388, L(i % 2 ? 'H2' : 'H1', i % 2 ? '하반기' : '상반기'), { size: 16.2, font: L('mono', 'body'), ink: 'ink2', anchor: 'middle' });
    });
    // 오르는 전환·내리는 전환 화살표와 문구(본문 표현)
    k.arrow([pts[0][0] + 12, pts[0][1] - 26], [pts[1][0] - 12, pts[1][1] - 6], { ink: 'ink2', w: 1.4 });
    k.text(56, 182, L('same direction every H1 → H2', '상반기→하반기마다 한 방향'), { size: 16.2, font: L('mono', 'body'), ink: 'ink2' });
    k.arrow([pts[3][0] + 14, pts[3][1] - 4], [pts[4][0] - 2, pts[4][1] - 30], { ink: 'ink2', w: 1.4 });
    k.text(220, 344, L('the opposite every H2 → H1', '하반기→상반기마다 반대 방향'), { size: 16.2, font: L('mono', 'body'), ink: 'ink2' });
    // 치수선: 한 번의 전환 높이 = 2 pp 이상
    const dx = 506;
    k.line([[pts[6][0] + 8, lo], [dx + 6, lo]], { ink: 'ink', w: 1, dash: [2, 3] });
    k.line([[pts[5][0] + 8, hi], [dx + 6, hi]], { ink: 'ink', w: 1, dash: [2, 3] });
    k.dim([dx, hi], [dx, lo], { ink: 'ink', w: 1.6 });
    k.text(dx + 14, (hi + lo) / 2 - 2, L('≥ 2 pp', '≥ 2pp'), { size: 24, font: 'mono', w: 700 });
    k.text(dx + 14, (hi + lo) / 2 + 22, L('each time', '매번'), { size: 16.2, font: L('mono', 'body'), ink: 'ink2' });
    // 개념 도식 도장(안쪽 여백 12·8)
    const stamp = L('CONCEPT SKETCH · NOT DATA', '개념 도식 · 실제 값 아님');
    const sw = k.text(0, -1000, stamp, { size: 16.2, font: L('mono', 'body'), w: 600 }).w + 24;
    k.ops.pop();
    k.boxes.pop();
    k.card(602 - sw, 128, sw, 34, { ink: 'ink2', w: 1.2, dash: [5, 4] }, 'concept stamp');
    k.text(602 - sw / 2, 128 + 8 + 16.2 * 0.78, stamp, { size: 16.2, font: L('mono', 'body'), w: 600, ink: 'ink2', anchor: 'middle' });
    // 민감도·permutation·2 pp 근거
    k.text(52, 412, [[L('SENSITIVITY  ', '민감도  '), 600], ['1.5 pp · 3 pp', 400]], { size: 17, font: 'mono' });
    k.text(52, 436, [[L('PERMUTATION  ', 'PERMUTATION  '), 600], [L('5,040 orderings of the half-years, first check', '반기 순서 5,040가지, 첫 번째 검정 기준'), 400]], { size: 17, font: L('mono', 'body') });
    k.text(52, 460, L('The 2 pp: a fixed value with no business basis.', '2pp: 사업상 근거 없이 고정한 값입니다.'), { size: 16.2, ink: 'ink2' });

    // ---- 오른쪽: 세 검정 ----
    const rx = 640;
    k.label(rx, 118, L('ALL THREE CHECKS MUST PASS', '세 검정을 모두 통과해야 합니다'));
    const checks = L(
      ['all labelled titles', "without each half-year's top 10 titles", 'new and carried-over titles separately'],
      ['라벨된 전체 타이틀', '반기마다 상위 10개 타이틀을 뺀 경우', '신작과 이어진 타이틀을 따로'],
    );
    checks.forEach((c, i) => {
      const y = 138 + i * 84;
      k.rect(rx, y, 270, 62, { ink: 'line', w: 1.4 });
      k.circle(rx + 26, y + 31, 15, { ink: 'ink', w: 1.6 });
      k.text(rx + 26, y + 38, String(i + 1), { size: 19, font: 'mono', w: 700, anchor: 'middle' });
      k.text(rx + 54, y + 27, c, { size: 17, maxW: 206, lh: 21 });
      if (i < 2) k.text(rx + 135, y + 78, 'AND', { size: 16.2, font: 'mono', w: 600, ink: 'ink2', anchor: 'middle' });
    });
    k.bracket(rx + 284, 138, 138 + 2 * 84 + 62, -1, { ink: 'ink', w: 2 });
    k.arrow([rx + 284, 138 + 84 + 31], [rx + 304, 138 + 84 + 31], { ink: 'ink', w: 2 });
    k.text(rx + 135, 412, L('one direction, the opposite, at least 2 pp: in all three', '한 방향, 반대 방향, 매번 2pp 이상: 세 검정 모두'), { size: 16.2, ink: 'ink2', anchor: 'middle', maxW: 300 });

    // ---- 순서: 규칙·매핑표 → 점유율 계산(한 줄) ----
    const oy = 486;
    let ox = 52 + k.label(52, oy, L('BEFORE ANY SHARE', '점유율 계산 전에')).w + 18;
    k.circle(ox + 6, oy - 6, 6, undefined, { ink: 'ink' });
    ox += 20 + k.text(ox + 20, oy, L('analysis plan approved, mapping table committed', '분석 계획 승인, 매핑표 커밋'), { size: 16.2 }).w;
    k.arrow([ox + 10, oy - 6], [ox + 58, oy - 6], { ink: 'ink', w: 2 });
    k.text(ox + 68, oy, L('then genre shares computed', '그다음 장르 점유율 계산'), { size: 16.2, ink: 'ink2' });

    // ---- 아래: 어떻게 검증했나(06장) ----
    const cy = 516;
    const cards: [string, string][] = L(
      [['MATCHING', 'IMDb main titles first, akas only when none matched; 668 of 725 ambiguous keys: the most votes won.'], ['PILOT', '30 of 30 were correct (the bar was 27), checked by an AI.'], ['STATISTICS', 'Bootstrap intervals that resample titles, not years.'], ['VALIDATION', 'An AI validator recomputed the numbers: 30 rows PASS, 0 FAIL.']],
      [['매칭', 'IMDb 기본 제목 먼저, 맞는 게 없을 때만 대체 제목(akas). 모호한 키 725개 중 668개는 투표 수 최다.'], ['파일럿', '30건 중 30건이 맞았습니다(통과 기준 27건). AI가 확인했습니다.'], ['통계', '연도가 아니라 타이틀을 다시 뽑는 bootstrap 구간.'], ['검증', 'AI validator가 숫자를 다시 계산했습니다: 30행 PASS, FAIL 0.']],
    );
    k.label(52, cy - 6, L('HOW IT WAS CHECKED', '어떻게 검증했나'), { ink: 'ink' });
    const widths = [296, 184, 176, 204]; // 글 길이에 맞춘 폭(합 + 간격 = 시트 안쪽 폭): 카드가 이름표 위에서 끝나게
    let x = 52;
    cards.forEach(([h, t], i) => {
      const cw = widths[i];
      const top = cy + 6;
      k.label(x + 14, top + 26, h, { ink: 'ink' });
      const end = k.text(x + 14, top + 52, t, { size: 16.2, ink: 'ink2', maxW: cw - 28, lh: 18 }).y;
      k.card(x, top, cw, end - top - 18 + 16, { ink: 'line', w: 1.3 }, h);
      x += cw + 12;
    });
  },
};
