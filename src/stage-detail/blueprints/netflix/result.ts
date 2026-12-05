// 탭 01 RESULT: 주인공 = 큰 "NO". 반기별 점유율 꺾은선(7그룹, Sci-Fi & Fantasy만 굵게, H1→H2 2025 점프 치수선),
// 가장 가까웠던 값 게이지(0.49 / 2 pp), 우연 검정(5,040 중 2 pp 0개, 1.5 pp 24개). 숫자는 본문·CSV에서만
import type { BpTab } from '../index';
import type { Kit, Pt } from '../../blueprintKit';
import { CLOSEST, CLOSEST_C2, GROUPS, HALVES, JUMP, pp, SCIFI, SHARE } from './data';

export const result: BpTab = {
  label: { en: 'RESULT', ko: '결과' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    // ---- 왼쪽: 답 ----
    k.label(52, 118, L('THE ANSWER FIRST', '결론부터'));
    k.text(48, 282, L('NO', '없음'), { size: L(200, 128), font: L('mono', 'body'), w: 700 });
    k.dim([52, 304], [300, 304], { ink: 'ink2', w: 1 });
    k.text(52, 346, L('0 of 7 genres pass', '7개 장르 중 통과 0'), { size: 25, font: 'mono', w: 600 });
    k.text(52, 384, L('Not at 2 pp, not at 1.5 pp or 3 pp. An ^^absence of evidence^^ under a strict rule, not proof that no seasonality exists.', '2pp도, 1.5pp와 3pp도 마찬가지입니다. 엄격한 규칙 아래서 ^^증거를 찾지 못했다^^는 뜻이고, 계절성이 없다는 증명은 아닙니다.'),
      { size: 17, maxW: 268, ink: 'ink2', lh: 23 });

    // ---- 오른쪽: 반기별 점유율 ----
    const px0 = 420;
    const px1 = 940;
    const py0 = 172;
    const py1 = 392;
    const top = Math.ceil(Math.max(...GROUPS.flatMap((g) => SHARE[g])) / 10) * 10; // 축 위 끝: 최댓값 위의 10 단위
    const X = (i: number) => px0 + (i / (HALVES.length - 1)) * (px1 - px0);
    const Y = (v: number) => py1 - (v / top) * (py1 - py0);
    k.label(370, 118, L('SHARE OF LABELLED VIEWING HOURS, %', '라벨된 시청시간 중 점유율, %'));
    k.corners(366, 132, 588, 330, { ink: 'line', w: 1.2 });
    for (let v = 0; v <= top; v += 10) {
      k.line([[px0, Y(v)], [px1, Y(v)]], { ink: 'line', w: 1, a: v === 0 ? 0.9 : 0.35, dash: v === 0 ? undefined : [3, 5] });
      k.text(px0 - 10, Y(v) + 6, String(v), { size: 16.2, font: 'mono', ink: 'ink2', anchor: 'end' });
    }
    HALVES.forEach((h, i) => {
      const [half, year] = h.split(' ');
      k.line([[X(i), py1], [X(i), py1 + 6]], { ink: 'line', w: 1 });
      const last = i === HALVES.length - 1; // 마지막 눈금의 글은 오른쪽 끝에 맞춘다(가운데 맞춤이면 내용 영역을 넘는다)
      const tx = last ? 948 : X(i);
      const anchor = last ? 'end' : 'middle';
      k.text(tx, py1 + 26, year, { size: 16.2, font: 'mono', ink: 'ink2', anchor });
      k.text(tx, py1 + 46, L(half, half === 'H1' ? '상반기' : '하반기'), { size: 16.2, font: L('mono', 'body'), ink: 'ink2', anchor });
    });
    for (const g of GROUPS) if (g !== SCIFI) k.line(SHARE[g].map((v, i): Pt => [X(i), Y(v)]), { ink: 'ink2', w: 1.6, a: 0.5, cap: 'round' }, 1); // 굵은 선 다음에
    const sf = SHARE[SCIFI].map((v, i): Pt => [X(i), Y(v)]);
    k.line(sf, { ink: 'ink', w: 4, cap: 'round' }, true);
    for (const p of sf) k.circle(p[0], p[1], 4.5, { ink: 'ink', w: 2 }, { ink: 'bg' });
    // 점프: H1 → H2 2025 치수선(값은 CSV에서 계산)
    const a = HALVES.indexOf('H1 2025');
    const b = HALVES.indexOf('H2 2025');
    const dx = X(b) + 20;
    k.line([[X(a), sf[a][1]], [dx + 6, sf[a][1]]], { ink: 'ink', w: 1, dash: [2, 3] });
    k.line([[X(b), sf[b][1]], [dx + 6, sf[b][1]]], { ink: 'ink', w: 1, dash: [2, 3] });
    k.dim([dx, sf[a][1]], [dx, sf[b][1]], { ink: 'ink', w: 1.5 });
    const ly = sf[b][1] - 64;
    k.plate(X(b) - 112, ly - 26, 150, 58);
    k.text(X(b) + 34, ly, L(`${pp(JUMP, true)} pp`, `${pp(JUMP, true)}pp`), { size: 26, font: 'mono', w: 700, anchor: 'end' });
    k.text(X(b) + 34, ly + 24, L('H1 → H2 2025', '2025년 상반기→하반기'), { size: 16.2, font: L('mono', 'body'), ink: 'ink2', anchor: 'end' });
    k.line([[X(b) - 30, ly + 32], [X(b) - 6, sf[b][1] - 8]], { ink: 'ink', w: 1 });
    // 범례(그래프 제목 아래)
    const lgY = 148;
    k.line([[372, lgY - 6], [400, lgY - 6]], { ink: 'ink', w: 4, cap: 'round' });
    const lw = k.text(408, lgY, SCIFI, { size: 16.2, font: 'mono', w: 600 }).w;
    k.line([[430 + lw, lgY - 6], [458 + lw, lgY - 6]], { ink: 'ink2', w: 1.6, a: 0.5 });
    k.text(466 + lw, lgY, L('the other genres', '나머지 장르'), { size: 16.2, font: L('mono', 'body'), ink: 'ink2' });

    // ---- 아래 왼쪽: 가장 가까웠던 값(게이지 0 ~ 필요한 2 pp). 아래 줄은 시트 폭을 둘로 나눠 쓴다(표제란이 있던 오른쪽 아래까지) ----
    const gy = 500;
    k.label(52, gy, L('THE CLOSEST · MARGIN = WEAKEST OF THE SIX MOVES', '가장 가까웠던 것 · margin = 여섯 번 중 가장 약한 움직임'));
    k.text(52, gy + 44, L(`${pp(CLOSEST.pp)} pp`, `${pp(CLOSEST.pp)}pp`), { size: 38, font: 'mono', w: 700, count: true });
    const bx = 52;
    const bw = 400;
    const by = gy + 60;
    const fill = (bw * CLOSEST.pp) / 2;
    k.rect(bx, by, bw, 14, { ink: 'line', w: 1.2 });
    k.rect(bx, by, fill, 14, undefined, { ink: 'ink' });
    k.hatch(bx + fill, by, bw - fill, 14, 7, { ink: 'line', w: 1, a: 0.6 });
    k.line([[bx + bw, by - 8], [bx + bw, by + 22]], { ink: 'ink', w: 2 });
    k.text(bx, by + 36, '0', { size: 16.2, font: 'mono', ink: 'ink2' });
    k.text(bx + bw, by + 36, L('2 pp needed', '필요한 2pp'), { size: 16.2, font: L('mono', 'body'), ink: 'ink2', anchor: 'end' });
    k.text(52, by + 58, L(`${SCIFI}, first check`, `${SCIFI}, 첫 번째 검정`), { size: 16.2, ink: 'ink2', maxW: bw });
    k.text(52, by + 80, L(`Without each half-year's top 10 titles: ${pp(CLOSEST_C2)} pp`, `반기마다 상위 10개 타이틀을 빼면 ${pp(CLOSEST_C2)}pp`), { size: 16.2, ink: 'ink2', maxW: bw, lh: 20 });

    // ---- 아래 오른쪽: 우연 ----
    const cx = 520;
    k.label(cx, gy, L('CHANCE · FIRST CHECK', '우연 · 첫 번째 검정 기준')); // 아래 두 숫자(5,040가지 순서)는 첫 번째 검정 기준(본문 07장)
    k.text(cx, gy + 44, '0 / 5,040', { size: 38, font: 'mono', w: 700, count: 1 });
    k.text(cx, gy + 72, L('shuffled orders of the half-years cleared 2 pp', '반기 순서를 뒤섞은 5,040가지 중 2pp를 넘은 순서'), { size: 16.2, ink: 'ink2', maxW: 420, lh: 20 });
    k.line([[cx, gy + 96], [cx + 420, gy + 96]], { ink: 'line', w: 1, dash: [3, 4] });
    k.text(cx, gy + 126, L('24 cleared 1.5 pp (0.48%)', '1.5pp를 넘은 순서는 24가지(0.48%)'), { size: 18, font: 'mono', w: 600 });
  },
};
