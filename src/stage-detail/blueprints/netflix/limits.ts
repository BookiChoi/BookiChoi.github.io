// 탭 06 LIMITS: 주인공 = "Not proof that there is no seasonality. This rule, on this data, found none."
// 숫자 카드(7 half-years, 57.0%, 725, 0 / 5,040), 독립적이지 않음, 하지 않은 것(빈 네모), 커버리지(라벨 없는 시간, 점유율이 반영하는 것),
// 점프 하나(Sci-Fi & Fantasy 점프 한 번, CSV 꺾은선, 평균 정렬 이동 1.85 pp와 구간)
import type { BpTab } from '../index';
import type { Kit, Pt } from '../../blueprintKit';
import { HALVES, SCIFI, SHARE } from './data';

export const limits: BpTab = {
  label: { en: 'LIMITS', ko: '한계' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    // ---- 주인공 문장 ----
    k.label(52, 118, L("WHAT IT CAN'T TELL YOU", '말해주지 못하는 것'));
    k.bracket(52, 138, 246, 1, { ink: 'ink', w: 3 }, 16);
    const r = k.text(84, 184, L('Not proof that there is no seasonality.', '계절성이 없다는 증명이 아니라,'), { size: L(40, 38), w: 700, maxW: 860, lh: 50 });
    k.text(84, r.y, L('This rule, on this data, found none.', '이 규칙과 이 데이터에서 찾지 못했다는 뜻입니다.'), { size: L(40, 38), w: 400, maxW: 860, lh: 50 });

    // ---- 숫자 카드 ----
    const cards: [string, string][] = L(
      [['7', 'half-years only'], ['57.0%', 'of viewing hours land in a genre different from the one the first-listed IMDb genre would give'], ['725', 'ambiguous keys, none checked by hand'], ['0 / 5,040', 'shuffled orders cleared 2 pp: hard to pass even by chance']],
      [['7', '반기 7개뿐입니다'], ['57.0%', '시청시간이, IMDb에 첫 번째로 적힌 장르로 정했을 때와 다른 장르에 들어갑니다'], ['725', '모호한 key를 손으로 확인하지 않았습니다'], ['0 / 5,040', '2pp를 넘은 뒤섞은 순서: 우연으로도 통과하기 어렵습니다']],
    );
    // 카드 높이 = 가장 긴 글 아래 + 여백(꺾쇠와 글 사이 PAD_MIN 이상)
    const ends = cards.map(([n, c], i) => {
      const x = 52 + i * 228;
      k.text(x + 16, 326, n, { size: n.length > 5 ? 34 : 42, font: 'mono', w: 700, count: i || true }); // 카드 숫자가 차례로 올라간다
      return k.text(x + 16, 358, c, { size: 16.2, ink: 'ink2', maxW: 184, lh: 20 }).y;
    });
    const cardBottom = Math.max(...ends) - 20 + 18;
    cards.forEach(([n], i) => k.card(52 + i * 228, 272, 212, cardBottom - 272, { ink: 'ink', w: 1.6 }, `card ${n}`, { corner: true }));

    // ---- 아래: 독립 아님 · 하지 않은 것 · 커버리지 · 점프 하나 ----
    const gy = cardBottom + 36;
    k.label(52, gy, L('NOT INDEPENDENT', '독립적이지 않음'));
    k.text(52, gy + 30, L("The validator reused the analyst's cleaning and matching code. ^^No human^^ reproduced the key numbers.", 'validator가 analyst의 정제·매칭 코드를 재사용했습니다. 핵심 숫자를 ^^사람^^이 다시 재현하지 않았습니다.'), { size: 16.2, maxW: 190, lh: 21 });

    const nx = 262;
    k.label(nx, gy, L('CHECKS NOT RUN', '해 보지 않은 확인'));
    k.list(nx, gy + 30, L(
      ['a fake-pattern test of the rule', 'an alternative genre mapping', 'a per-half scope', 'hand checks of ambiguous matches'],
      ['가짜 계절 패턴 시험', '대체 장르 매핑', '반기별 범위', '모호한 매칭의 손 확인'],
    ), { size: 16.2, maxW: 170, lh: 20, mark: 'box', gap: 7 });

    const vx = 456;
    k.label(vx, gy, L('COVERAGE', '커버리지'));
    const cy = k.text(vx, gy + 30, L('Unlabelled hours are 3.08% of in-scope hours in the first half-year and 4.49% in the last, not rising steadily.', '범위 안 시간 중 라벨 없는 시간이 첫 반기 3.08%에서 마지막 반기 4.49%로 올랐지만, 꾸준히 오른 것은 아닙니다.'), { size: 16.2, maxW: 190, lh: 20 }).y;
    k.text(vx, cy + 8, L('Shares reflect what Netflix released and licensed, not only what viewers wanted.', '점유율은 시청자가 원한 것만이 아니라 Netflix가 공개하고 라이선스한 것을 반영합니다.'), { size: 16.2, ink: 'ink2', maxW: 190, lh: 20 });

    const sx = 660;
    k.label(sx, gy, L('ONE JUMP', '점프 하나'));
    // Sci-Fi & Fantasy 점유율 꺾은선(축·값 없이 모양만): 한 번의 점프만 굵게
    const v = SHARE[SCIFI];
    const lo = Math.min(...v);
    const hi = Math.max(...v);
    const P = v.map((s, i): Pt => [sx + 104 + i * 30, gy + 40 - ((s - lo) / (hi - lo)) * 48]); // 라벨 오른쪽 옆(글이 이름표 위에서 끝나게)
    k.line(P, { ink: 'ink2', w: 1.6, cap: 'round' }, true);
    const a = HALVES.indexOf('H1 2025');
    k.line([P[a], P[a + 1]], { ink: 'ink', w: 4, cap: 'round' }, 2); // 꺾은선 다음에 점프 구간
    k.circle(P[a + 1][0], P[a + 1][1], 4.5, { ink: 'ink', w: 2 }, { ink: 'bg' });
    const oy = k.text(sx, gy + 70, L('The Sci-Fi & Fantasy rise is ^^one observation^^.', 'Sci-Fi & Fantasy의 상승은 ^^한 번의 관찰^^입니다.'), { size: 16.2, w: 600, maxW: 280, lh: 20 }).y;
    k.text(sx, oy + 6, L('Average of the six moves (average aligned shift) 1.85 pp (95% interval 0.33 to 3.46), resampling titles, not years.', '여섯 움직임의 평균(평균 정렬 이동) 1.85pp(95% 구간 0.33~3.46), 연도가 아니라 작품을 다시 뽑은 구간입니다.'), { size: 16.2, ink: 'ink2', maxW: 280, lh: 20 });
  },
};
