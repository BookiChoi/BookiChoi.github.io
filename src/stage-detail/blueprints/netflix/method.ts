// 탭 02 METHOD: 주인공 = 계절 규칙 지그재그(개념 도식, 값 아님) + "at least 2 pp" 치수선.
// 세 검정이 모두 통과해야 함(괄호), 7 of 8 그룹(Drama 4.88% < 5%, 빗금), 규칙·매핑표를 점유율 계산 전에 확정, 민감도 1.5·3 pp, 5,040 순서 permutation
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
    // 개념 도식 도장
    k.rect(380, 132, 222, 28, { ink: 'ink2', w: 1.2, dash: [5, 4] });
    k.text(491, 152, L('CONCEPT SKETCH · NOT DATA', '개념 도식 · 실제 값 아님'), { size: 16.2, font: L('mono', 'body'), w: 600, ink: 'ink2', anchor: 'middle' });
    // 민감도·permutation
    k.text(52, 428, [[L('SENSITIVITY  ', '민감도  '), 600], ['1.5 pp · 3 pp', 400]], { size: 17, font: 'mono' });
    k.text(52, 454, [[L('PERMUTATION  ', 'PERMUTATION  '), 600], [L('5,040 orderings of the half-years', '반기 순서 5,040가지'), 400]], { size: 17, font: L('mono', 'body') });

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

    // ---- 아래 왼쪽: 검정 대상 7 of 8 ----
    const gy = 512;
    k.label(52, gy, L('TESTED: 7 OF 8 GROUPS', '검정 대상: 8개 중 7개'));
    for (let i = 0; i < 8; i++) {
      const x = 52 + i * 34;
      k.rect(x, gy + 18, 28, 28, { ink: i < 7 ? 'ink' : 'ink2', w: 1.4 }, i < 7 ? { ink: 'ink', a: 0.18 } : undefined);
      if (i === 7) k.hatch(x, gy + 18, 28, 28, 6, { ink: 'ink2', w: 1 });
    }
    k.text(52 + 7 * 34 + 14, gy + 72, L('Drama 4.88% < 5%', 'Drama 4.88% < 5%'), { size: 16.2, font: 'mono', w: 600, anchor: 'end' });
    k.text(52, gy + 100, L('Genre groups averaging at least a 5% share.', '평균 점유율 5% 이상인 장르 그룹.'), { size: 16.2, ink: 'ink2', maxW: 270 });

    // ---- 아래 가운데: 순서(규칙·매핑표 → 점유율 계산) ----
    const tx = 352;
    k.label(tx, gy, L('BEFORE ANY SHARE', '점유율 계산 전에'));
    k.line([[tx, gy + 40], [tx + 240, gy + 40]], { ink: 'line', w: 1.5 });
    k.circle(tx + 8, gy + 40, 7, { ink: 'ink', w: 2 }, { ink: 'ink' });
    k.arrow([tx + 150, gy + 40], [tx + 232, gy + 40], { ink: 'ink', w: 2 });
    k.text(tx, gy + 70, L('Analysis plan approved, mapping table committed', '분석 계획 승인, 매핑표 커밋'), { size: 16.2, maxW: 150, lh: 20 });
    k.text(tx + 240, gy + 70, L('then genre shares computed', '그다음 장르 점유율 계산'), { size: 16.2, ink: 'ink2', maxW: 96, lh: 20, anchor: 'end' });
  },
};
