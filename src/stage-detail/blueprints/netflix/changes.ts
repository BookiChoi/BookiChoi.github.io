// 탭 07 CHANGES: 주인공 = critic은 숫자는 맞다고 보면서 읽는 방식을 문제 삼았다. 그 뒤에 바뀐 것을 전 → 후 짝으로,
// 받아들인 정도(통째로 거부한 것 없음, 하나는 일부만), 아래에 하지 않은 것. 문장은 본문 09장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { item, pair } from './kit';

export const changes: BpTab = {
  label: { en: 'CHANGES', ko: '바뀐 것' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('WHERE THE CRITIC CHANGED THE CONCLUSIONS', '비판으로 결론이 바뀐 곳'));
    k.bracket(52, 136, 212, 1, { ink: 'ink', w: 3 }, 16);
    const r = k.text(84, 168, L('The critic agreed the numbers were right', 'critic은 숫자는 맞다고 보면서'), { size: 36, w: 700, maxW: 860, lh: 42 });
    k.text(84, r.y, L('but challenged how they were read.', '해석을 문제 삼았습니다.'), { size: 36, w: 400, maxW: 860, lh: 42 });
    k.text(52, 244, L('The insights were revised after it.', '인사이트는 그 뒤에 고쳤습니다.'), { size: 16.2, ink: 'ink2' });
    // ---- 전 → 후 ----
    let y = 262;
    y = pair(k, 52, y, 380, 452, L('the claim about big titles', '큰 타이틀 주장'), L('cut to one observation', '한 번의 관찰로 줄임'), 1) + 8;
    y = pair(k, 52, y, 380, 452, L('“recomputed independently”', '“독립 재계산”'), L('“recomputed by the validator” (only the steps after the hours table are independent)', '“validator가 재계산”(시청시간 표 이후 단계만 독립적입니다)'), 2) + 14;
    y = item(k, 52, y + 14, L('Added:', '더함:'), L('a weak Sci-Fi & Fantasy lead.', 'Sci-Fi & Fantasy의 약한 단서.'), 860) + 26;
    // ---- 받아들인 정도 ----
    k.line([[52, y - 22], [948, y - 22]], { ink: 'line', w: 1 });
    k.text(52, y + 6, L('None was rejected outright.', '통째로 거부한 지적은 없습니다.'), { size: 22, w: 700 });
    k.text(52, y + 32, L('^^Most points^^ were accepted, some as limits.', '^^지적 대부분^^은 받아들이거나 한계로 적었습니다.'), { size: 16.2, ink: 'ink2' });
    // 일부만 받아들인 하나: 반만 칠한 칸
    k.rect(500, y - 10, 30, 30, { ink: 'ink', w: 1.8 });
    k.rect(500, y - 10, 15, 30, undefined, { ink: 'ink', a: 0.6 });
    k.text(544, y + 2, L('^^Only partly accepted^^: the point about the small “new titles” group, because the first check fails on its own.', '^^일부만 받아들임^^: 작은 “신작” 그룹 지적. 첫 번째 검정만으로 이미 실패하기 때문입니다.'), { size: 16.2, ink: 'ink2', maxW: 400, lh: 20 });
    // ---- 하지 않은 것 ----
    const ny = y + 92;
    k.label(52, ny, L('WHAT I DID NOT DO', '하지 않은 것'));
    const items = L(
      ['open IMDb pages for the pilot (an AI did it)', 'reproduce the key numbers myself. The pipeline lists reproducing one or two as a working agreement, which I did not follow.', 'Step 10, the impact forecast, was skipped because there is no validated effect to model.'],
      ['파일럿 매칭을 IMDb에서 직접 확인하지 않았습니다(AI가 했습니다).', '핵심 숫자를 직접 재현하지 않았습니다. 파이프라인에는 1~2개를 재현한다는 작업 약속이 있지만 지키지 않았습니다.', '10단계(영향 예측)는 검증된 효과가 없어 건너뛰었습니다.'],
    );
    [52, 330, 660].forEach((x, i) => item(k, x, ny + 28, '', items[i], i === 1 ? 310 : i === 0 ? 258 : 288, { open: true }));
  },
};
