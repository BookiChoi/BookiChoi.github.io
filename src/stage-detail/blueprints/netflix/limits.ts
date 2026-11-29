// 탭 04 LIMITS: 주인공 = "Not proof that there is no seasonality. This rule, on this data, found none."
// 숫자 카드(7 half-years, 57.0%, 725, 0 / 5,040), 독립적이지 않음, 하지 않은 것(빈 네모), 큰 타이틀(Sci-Fi & Fantasy 점프 한 번, CSV 꺾은선)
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
      [['7', 'half-years only'], ['57.0%', "of labelled hours land in a group different from the title's first IMDb genre"], ['725', 'ambiguous keys, none checked by hand'], ['0 / 5,040', 'orderings pass at 2 pp: hard to pass even by chance']],
      [['7', '반기 7개뿐입니다'], ['57.0%', '라벨 시간이 그 타이틀의 첫 IMDb 장르와 다른 그룹에 들어갑니다'], ['725', '모호한 키를 손으로 확인하지 않았습니다'], ['0 / 5,040', '2pp 통과: 우연으로도 통과하기 어렵습니다']],
    );
    cards.forEach(([n, c], i) => {
      const x = 52 + i * 228;
      k.corners(x, 272, 212, 160, { ink: 'ink', w: 1.6 });
      k.text(x + 16, 326, n, { size: n.length > 5 ? 34 : 42, font: 'mono', w: 700 });
      k.text(x + 16, 358, c, { size: 16.2, ink: 'ink2', maxW: 184, lh: 20 });
    });

    // ---- 아래: 독립 아님 · 하지 않은 것 · 큰 타이틀 ----
    const gy = 476;
    k.label(52, gy, L('NOT INDEPENDENT', '독립적이지 않음'));
    k.text(52, gy + 30, L("The validator reused the analyst's cleaning and matching code. No human reproduced the key numbers.", 'validator가 analyst의 정제·매칭 코드를 재사용했습니다. 핵심 숫자를 사람이 다시 재현하지 않았습니다.'), { size: 16.2, maxW: 190, lh: 21 });

    const nx = 262;
    k.label(nx, gy, L('NOT DONE', '하지 않은 것'));
    k.list(nx, gy + 30, L(
      ['a planted-pattern test', 'an alternative genre mapping', 'a per-half scope', 'hand checks of ambiguous matches'],
      ['심어 둔 패턴 시험', '대체 장르 매핑', '반기별 범위', '모호한 매칭의 손 확인'],
    ), { size: 16.2, maxW: 170, lh: 20, mark: 'box', gap: 7 });

    const sx = 456;
    k.label(sx, gy, L('BIG TITLES', '큰 타이틀'));
    // Sci-Fi & Fantasy 점유율 꺾은선(축·값 없이 모양만): 한 번의 점프만 굵게
    const v = SHARE[SCIFI];
    const lo = Math.min(...v);
    const hi = Math.max(...v);
    const P = v.map((s, i): Pt => [sx + 4 + i * 22, gy + 92 - ((s - lo) / (hi - lo)) * 56]);
    k.line(P, { ink: 'ink2', w: 1.6, cap: 'round' }, true);
    const a = HALVES.indexOf('H1 2025');
    k.line([P[a], P[a + 1]], { ink: 'ink', w: 4, cap: 'round' }, true);
    k.circle(P[a + 1][0], P[a + 1][1], 4.5, { ink: 'ink', w: 2 }, { ink: 'bg' });
    k.text(sx, gy + 124, L('The Sci-Fi & Fantasy rise is one observation.', 'Sci-Fi & Fantasy의 상승은 한 번의 관찰입니다.'), { size: 16.2, maxW: 150, lh: 20 });
  },
};
