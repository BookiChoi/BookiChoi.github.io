// 탭 05 AGENTS: 주인공 = 내가 승인할 때까지 멈추는 파이프라인과 승인 지점 둘(데이터 계획, 분석 계획).
// 에이전트 사이의 순서는 본문에 다 나와 있지 않으므로 화살표로 잇지 않고 여섯 칸으로만 둔다. 문장은 본문 09장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';

export const agents: BpTab = {
  label: { en: 'AGENTS', ko: '에이전트' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('TWO GATES, SIX AGENTS', '승인 지점 둘, 에이전트 여섯'));
    k.text(52, 172, L('The pipeline stopped until I approved.', '파이프라인은 제가 승인할 때까지 멈췄습니다.'), { size: L(38, 36), w: 700 });
    const gates: [string, string][] = L(
      [['GATE 1 · DATA PLAN', 'I settled the 60 files, the zone list and the periods.'], ['GATE 2 · ANALYSIS PLAN', 'I confirmed eight assumptions the AI listed, left 05:00 out of the night hours, kept S3, and set the neighbouring-zone rule.']],
      [['승인 지점 1 · 데이터 계획', '파일 60개, 구역 목록, 기간을 확정했습니다.'], ['승인 지점 2 · 분석 계획', 'AI가 올린 가정 8개를 확정하고, 05시 제외, S3 유지, 인접 구역 기준을 정했습니다.']],
    );
    gates.forEach(([t, s], i) => {
      const x = 52 + i * 456;
      k.card(x, 200, 440, 132, { ink: 'ink', w: 2.2 }, `gate ${i + 1}`, { fill: { ink: 'ink', a: 0.06 } });
      k.rect(x, 200, 8, 132, undefined, { ink: 'ink' });
      k.text(x + 26, 236, t, { size: 18, font: L('mono', 'body'), w: 700 });
      k.text(x + 26, 266, s, { size: 16.2, ink: 'ink2', maxW: 396, lh: 21 });
    });
    k.label(52, 370, L('THE AI AGENTS', 'AI 에이전트'));
    const ag: [string, string][] = [
      ['researcher', L('research and data checks', '조사와 데이터 점검')],
      ['question-coach', L('critique of the questions', '질문 비판')],
      ['analyst', L('analysis plan, then the run', '분석 계획과 실행')],
      ['validator', L('recomputation', '재계산')],
      ['critic', L('argued against the conclusions', '결론 반박')],
      ['impact-modeler', L('forecast of what the recommendations could achieve', '권고의 효과 예측')],
    ];
    ag.forEach(([n, r], i) => {
      const x = 52 + (i % 3) * 304;
      const y = 388 + Math.floor(i / 3) * 124;
      k.card(x, y, 288, 108, { ink: 'ink', w: 1.6 }, `agent ${n}`, { corner: true });
      k.text(x + 18, y + 40, n, { size: 21, font: 'mono', w: 700 });
      k.text(x + 18, y + 68, r, { size: 16.2, ink: 'ink2', maxW: 252, lh: 20 });
    });
  },
};
