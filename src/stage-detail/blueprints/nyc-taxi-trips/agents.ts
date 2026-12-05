// 탭 06 AGENTS: 주인공 = 내가 승인할 때까지 멈추는 파이프라인과 승인 지점 둘(데이터 계획, 분석 계획).
// 역할 나눔 두 줄, 내가 한 것(칩), 에이전트 여섯의 표(이름 · 역할 · 남긴 것). 에이전트 사이의 순서는 본문에 다 나와 있지 않으므로 화살표로 잇지 않는다. 문장은 본문 09장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chips } from './kit';

export const agents: BpTab = {
  label: { en: 'AGENTS', ko: '에이전트' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('TWO GATES, SIX AGENTS', '승인 지점 둘, 에이전트 여섯'));
    k.text(52, 164, L('The pipeline stopped until I approved.', '파이프라인은 제가 승인할 때까지 멈췄습니다.'), { size: 36, w: 700 });
    // ---- 역할 나눔 ----
    k.text(52, 196, L('AI agents', 'AI 에이전트'), { size: 16.2, font: L('mono', 'body'), w: 700 });
    k.text(172, 196, L('did the research, planning, running, checking and critique.', '조사, 계획, 실행, 검증, 비판을 맡았습니다.'), { size: 16.2, ink: 'ink2' });
    k.text(52, 218, L('I', '저'), { size: 16.2, font: L('mono', 'body'), w: 700 });
    k.text(172, 218, L('set the ^^questions and rules^^, read the results and chose.', '^^질문과 규칙^^을 정하고 결과를 읽고 골랐습니다.'), { size: 16.2, ink: 'ink2' });
    // ---- 승인 지점 ----
    const gates: [string, string][] = L(
      [['GATE 1 · DATA PLAN', 'I settled the 60 files, the zone list and the periods.'], ['GATE 2 · ANALYSIS PLAN', 'I confirmed eight assumptions the AI listed, left 05:00 out of the night hours, kept S3, and set the neighbouring-zone rule.']],
      [['승인 지점 1 · 데이터 계획', '파일 60개, 구역 목록, 기간을 확정했습니다.'], ['승인 지점 2 · 분석 계획', 'AI가 올린 가정 8개를 확정하고, 05시 제외, S3 유지, 인접 구역 기준을 정했습니다.']],
    );
    gates.forEach(([t, s], i) => {
      const x = 52 + i * 456;
      k.card(x, 236, 440, 110, { ink: 'ink', w: 2.2 }, `gate ${i + 1}`, { fill: { ink: 'ink', a: 0.06 } });
      k.rect(x, 236, 8, 110, undefined, { ink: 'ink' });
      k.text(x + 26, 266, t, { size: 18, font: L('mono', 'body'), w: 700 });
      k.text(x + 26, 292, s, { size: 16.2, ink: 'ink2', maxW: 400, lh: 20 });
    });
    // ---- 내가 한 것 ----
    k.label(52, 378, L('WHAT I DID', '제가 한 것'));
    const cy = chips(k, 52, 406, L(
      ['picked the topic, set the decision-makers and the four decisions', 'checked the structure of sample files', 'chose the airport IDs and the zone list', 'I used GPT, Gemini and Claude chat to ask and check.', 'Claude drafted the insights document and the recommendations document in chat; I reviewed and committed them'],
      ['주제를 고르고 의사결정자와 질문 넷의 결정을 정함', '표본 파일의 구조를 확인', '공항 ID와 구역 목록을 고름', 'GPT, Gemini, Claude 채팅으로 묻고 확인했습니다.', '인사이트 문서와 권고 문서는 Claude가 채팅에서 초안을 쓰고 제가 검토해서 커밋'],
    ), 948);
    // ---- 에이전트 표: 이름 · 역할 · 남긴 것 ----
    const ty = cy + 40;
    k.label(52, ty, L('THE AI AGENTS', 'AI 에이전트'));
    k.text(L(250, 190), ty, L('The main Claude session ran them and made the commits.', '메인 Claude 세션이 이들을 돌리고 커밋했습니다.'), { size: 16.2, ink: 'ink2' });
    const rows: [string, string, string][] = [
      ['researcher', L('research and data checks', '조사와 데이터 점검'), L('could not read the data dictionary PDF', '데이터 사전 PDF를 읽지 못했다고 스스로 적음')],
      ['question-coach', L('critique of the questions', '질문 비판'), L('→ DECISION', '→ 결정')],
      ['analyst', L('analysis plan, then the run', '분석 계획과 실행'), L('reported HVFHV Newark with no p-value', 'p값이 없는 HVFHV Newark를 보고')],
      ['validator', L('recomputation', '재계산'), L('775 checks, no mismatch, seven flags', '775건 확인, 불일치 0건, 플래그 7개')],
      ['critic', L('argued against the conclusions', '결론 반박'), L('→ CHANGES', '→ 바뀐 것')],
      ['impact-modeler', L('forecast of what the recommendations could achieve', '권고의 효과 예측'), L('→ CHANGES', '→ 바뀐 것')],
    ];
    rows.forEach(([n, r, m], i) => {
      const y = ty + 28 + i * 22;
      k.line([[52, y - 17], [948, y - 17]], { ink: 'line', w: 0.8, a: 0.6 });
      k.text(52, y, n, { size: 16.2, font: 'mono', w: 700 });
      k.text(204, y, r, { size: 16.2, ink: 'ink2' });
      k.text(622, y, m, { size: 16.2, w: m.startsWith('→') ? 700 : 400, ink: m.startsWith('→') ? 'ink' : 'ink2' });
    });
  },
};
