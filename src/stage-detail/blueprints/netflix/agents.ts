// 탭 05 AGENTS: 주인공 = 내가 결정할 때까지 두 번 멈추는 파이프라인(G1 Data plan, G2 Analysis plan).
// 에이전트 순서는 본문에 없으므로 화살표로 잇지 않고 "agents work" 덩어리로만 그린다. 에이전트 5명과 역할, 내가 한 것, 과정이 잡은 것, critic
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chip } from './kit';

export const agents: BpTab = {
  label: { en: 'AGENTS', ko: '에이전트' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    // ---- 주인공: 두 번 멈춤 ----
    k.label(52, 118, L('THE GATES', '승인 지점(게이트)'));
    k.text(52, 156, L('The pipeline stopped until I acted.', '파이프라인은 제가 움직일 때까지 멈췄습니다.'), { size: L(30, 25), w: 700, maxW: 580 });
    const by = 212;
    const bh = 70;
    const blocks: [number, number][] = [[52, 150], [262, 150], [472, 132]];
    for (const [x, w] of blocks) {
      k.rect(x, by, w, bh, { ink: 'line', w: 1.4, dash: [6, 4] });
      k.hatch(x, by, w, bh, 12, { ink: 'line', w: 0.8, a: 0.35 });
      k.plate(x + 14, by + bh / 2 - 15, w - 28, 26);
      k.text(x + w / 2, by + bh / 2 + 4, L('agents work', '에이전트 작업'), { size: 16.2, font: L('mono', 'body'), ink: 'ink2', anchor: 'middle' });
    }
    const gates = [
      { x: 232, id: 'G1', name: L('Data plan', '데이터 계획'), head: L('I DECIDED AT G1', 'G1에서 정한 것'), items: L('genre source: IMDb; a title with several genres goes to the first in the priority order; a 30-match pilot', '장르 출처는 IMDb, 장르가 여럿이면 우선순위에서 가장 앞선 하나, 매칭 표본 30건 확인(파일럿)') },
      { x: 442, id: 'G2', name: L('Analysis plan', '분석 계획'), head: L('I DECIDED AT G2', 'G2에서 정한 것'), items: L('new vs carried-over titles as a separate check; matching stages; 5,040 shuffled orders; mapping table frozen before any share', '신작과 이어진 작품을 따로 보는 검정, 매칭 단계(기본 제목 → 대체 제목), 뒤섞은 순서 5,040가지, 계산 전에 고정한 매핑표') },
    ];
    for (const g of gates) {
      k.line([[g.x - 6, by - 12], [g.x - 6, by + bh + 12]], { ink: 'ink', w: 3 });
      k.line([[g.x + 6, by - 12], [g.x + 6, by + bh + 12]], { ink: 'ink', w: 3 });
      k.circle(g.x, by - 30, 17, { ink: 'ink', w: 2 }, { ink: 'bg' });
      k.text(g.x, by - 24, g.id, { size: 17, font: 'mono', w: 700, anchor: 'middle' });
      k.text(g.x, by + bh + 38, g.name, { size: 18, font: L('mono', 'body'), w: 700, anchor: 'middle' });
    }
    gates.forEach((g, i) => {
      const x = i === 0 ? 52 : 332;
      k.text(x, 352, g.head, { size: 16.2, font: L('mono', 'body'), w: 600, ink: 'ink2' });
      k.text(x, 374, g.items, { size: 16.2, maxW: 255, lh: 21 });
    });

    // ---- 오른쪽: 에이전트 5명 ----
    const rx = 652;
    k.label(rx, 118, L('THE AI AGENTS', 'AI 에이전트'));
    const roles: [string, string][] = L(
      [['researcher', 'research and the data-feasibility check'], ['question-coach', 'critique of the questions'], ['analyst', 'analysis plan, then the run'], ['validator', 'recomputation'], ['critic', 'argued against the conclusions']],
      [['researcher', '조사, 데이터 가능성 확인'], ['question-coach', '질문 비판'], ['analyst', '분석 계획, 실행'], ['validator', '재계산'], ['critic', '결론 반박']],
    );
    let y = 148;
    for (const [n, r] of roles) {
      k.circle(rx + 6, y - 6, 4, undefined, { ink: 'ink' });
      k.text(rx + 18, y, n, { size: 17, font: 'mono', w: 600 });
      y = k.text(rx + 18, y + 21, r, { size: 16.2, ink: 'ink2', maxW: 276, lh: 19 }).y + 3;
    }
    k.line([[rx, y + 2], [rx + 296, y + 2]], { ink: 'line', w: 1, dash: [3, 4] });
    k.text(rx, y + 24, L('The main Claude session ran them and made the commits.', '메인 Claude 세션이 이들을 실행하고 커밋했습니다.'), { size: 16.2, ink: 'ink2', maxW: 296, lh: 20 });

    // ---- 아래: 내가 한 것 · 과정이 잡은 것 · critic(오른쪽 아래, 이름표 위) ----
    const gy = 476;
    k.label(52, gy, L('WHAT I DID', '제가 한 것'));
    k.list(52, gy + 28, L(
      ['decided the company and the question', 'approved the data plan and the analysis plan', 'approved the genre mapping table (Claude drafted it)', 'reviewed the conclusions and recommendations'],
      ['회사와 질문 결정', '데이터 계획과 분석 계획 승인', '장르 매핑표 승인(Claude가 초안)', '결론과 권고 검토'],
    ), { size: 16.2, maxW: 270, lh: 20, gap: 5 });

    const cx = 352;
    k.label(cx, gy, L('WHAT THE PROCESS CAUGHT', '과정이 잡은 것'));
    k.text(cx, gy + 52, '2', { size: 44, font: 'mono', w: 700 });
    k.text(cx + 42, gy + 26, L('claims the cited pages did not support (one link returned 404)', '인용된 페이지가 뒷받침하지 않는 주장 2건(링크 하나는 404)'), { size: 16.2, maxW: 230, lh: 20 });
    chip(k, cx, gy + 96, L('both were marked “do not use”', '둘 다 “사용 금지”로 표시'));
    k.text(cx, gy + 132, L('The analyst stopped ^^twice^^, as the plan required.', 'analyst는 계획대로 ^^두 번^^ 멈췄습니다.'), { size: 16.2, ink: 'ink2', maxW: 270, lh: 20 });
    const kx = 652;
    k.label(kx, gy, L('WHO DID WHAT', '누가 무엇을'));
    const ky = k.text(kx, gy + 28, L('^^AI agents^^ did most of the research, planning, running and checking.', '^^AI 에이전트^^가 조사, 계획, 실행, 검증의 대부분을 했습니다.'), { size: 16.2, w: 700, maxW: 296, lh: 20 }).y;
    const wy = k.text(kx, ky + 6, L('I ^^decided^^ from the options they laid out, and passed the results on to the next step.', '저는 에이전트가 낸 선택지 중에서 ^^결정^^했고, 결과를 받아 다음 단계로 넘겼습니다.'), { size: 16.2, ink: 'ink2', maxW: 296, lh: 20 }).y;
    // 도구 줄(네 프로젝트 공통 문장)
    k.text(kx, wy + 8, [[L('Chat: ', '채팅: '), 700], [L('I used GPT, Gemini and Claude chat to ask and check.', 'GPT, Gemini, Claude 채팅으로 묻고 확인했습니다.'), 400]], { size: 16.2, ink: 'ink2', maxW: 296, lh: 20 });
  },
};
