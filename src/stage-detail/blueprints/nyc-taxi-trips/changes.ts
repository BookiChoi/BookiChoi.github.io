// 탭 07 CHANGES: 주인공 = critic의 지적 8개 중 7개를 받아들였다(8칸 중 7칸, 나머지 한 칸은 일부만).
// critic과 impact-modeler가 바꾼 것을 전 → 후 짝으로, 아래에 내가 하지 않은 것(빈 네모). 문장은 본문 09장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { item, pair } from './kit';

export const changes: BpTab = {
  label: { en: 'CHANGES', ko: '바뀐 것' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('WHAT THE CRITIC CHANGED', 'critic이 바꾼 것'));
    // ---- 주인공: 8칸 중 7칸 ----
    for (let i = 0; i < 8; i++) {
      const x = 52 + i * 46;
      k.rect(x, 140, 38, 38, { ink: 'ink', w: 1.8 }, i < 7 ? { ink: 'ink', a: 0.85 } : undefined);
      if (i === 7) k.rect(x, 140, 19, 38, undefined, { ink: 'ink', a: 0.35 });
    }
    k.text(440, 176, L('7 of 8', '8개 중 7개'), { size: L(96, 88), w: 700 });
    k.text(52, 206, L('I accepted 7 of the critic’s 8 points and part of the other. Both the insights and the recommendations documents ^^keep their original text^^ and add an amendment at the end.', 'critic의 지적 8개 중 7개를 받아들이고 1개는 일부만 받아들였습니다. 인사이트와 권고 문서는 ^^본문을 그대로 두고^^ 끝에 정정을 붙였습니다.'), { size: 16.2, ink: 'ink2', maxW: 880, lh: 21 });
    // ---- 전 → 후 짝 ----
    let y = 248;
    y = pair(k, 52, y, 430, 402, L('a number once called “month-to-month stability”', '“월별 안정성”이라고 부른 수치'), L('renamed', '이름을 바로잡음'), 1) + 8;
    y = pair(k, 52, y, 430, 402, L('a passage that made the 12-month result look dependent on the S3 reading', '12개월 결과가 S3 해석에 달린 것처럼 읽히는 부분'), L('straightened out', '정리함'), 2) + 34;
    k.label(52, y, L('WHAT THE IMPACT-MODELER CHANGED', 'impact-modeler가 바꾼 것'));
    y += 12;
    y = pair(k, 52, y, 430, 402, L('R1: a 50-driver pilot. It showed the pilot could not test the rule under the base assumptions.', 'R1: 50명 파일럿. 기본 가정에서 규칙을 검정할 수 없다는 계산이 나왔습니다.'), L('it became a feasibility study', '타당성 조사로 바꿈'), 3) + 8;
    y = pair(k, 52, y, 430, 402, L('R2: “+2 pp” could mean users only or everyone.', 'R2: “+2pp”가 사용자만을 말하는지 전체를 말하는지 모호했습니다.'), L('it modelled both, and I said users only', '둘 다 모델링했고, 사용자만이라고 정함'), 4) + 34;
    // ---- 하지 않은 것 ----
    k.label(52, y, L('WHAT I DID NOT DO', '하지 않은 것'));
    const items = L(
      ['open the data dictionary PDF', 'check the structure of more than four files', 'run any of the recommended pilots: none has been run'],
      ['데이터 사전 PDF를 직접 열지 않음', '구조 확인은 파일 4개만', '권고의 파일럿은 하나도 실행하지 않음'],
    );
    const xs = [52, 330, 660];
    items.forEach((s, i) => item(k, xs[i] ?? 52, y + 28, '', s, i === 2 ? 220 : i === 1 ? 300 : 260, { open: true }));
  },
};
