// 탭 06 TOOLS: 주인공 = "14"(Claude와 함께 쓴 커밋, 12월 1일 7개 포함)와 점 14개. 도구 세 줄(Cursor, 채팅, Claude Code. 네 프로젝트가 같은 순서·형식), 출처 없는 추정 셋(칩), 커밋 내용(칩). 문장은 본문 09장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chip, chips, item } from './kit';

export const tools: BpTab = {
  label: { en: 'TOOLS', ko: '도구' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('ME AND MY AI TOOLS', '나와 AI 도구'));
    // ---- 주인공: 14 + 점 14개(채운 점 = 12월 1일의 7개) ----
    k.text(46, 232, '14', { size: 104, font: 'mono', w: 700, count: true });
    for (let i = 0; i < 14; i++) k.circle(204 + (i % 7) * 30, 166 + Math.floor(i / 7) * 32, 10, { ink: 'ink', w: 1.8 }, i >= 7 ? { ink: 'ink' } : undefined);
    k.text(204, 232, L('Nov–Dec commits written with Claude · ● 7 on Dec 1', '11–12월 Claude와 함께 쓴 커밋 · ● 12월 1일 7개'), { size: 16.2, w: 700 });
    k.text(204, 254, L('analysis commits (Jul 6–Aug 3): no note', '분석 커밋(7월 6일–8월 3일): 표기 없음'), { size: 16.2, ink: 'ink2' });
    // ---- 오른쪽: 커밋 내용 ----
    // 칩 영역은 왼쪽 줄(오른쪽 끝 약 602)에서 12 이상 띄운다
    k.label(620, 150, L('WHAT THE 14 DID', '14개 커밋이 한 일'));
    chips(k, 620, 184, L(['.gitignore · README refs', 'no logs, title/ID outputs', 'customer IDs → ranks', 'customer files local'], ['.gitignore · README 참조', '로그·제목/ID 출력 막기', '고객 ID → 순위', '고객 파일 로컬 전용']), 948);
    // ---- 누가 무엇을(질문 고르기와 정제 규칙의 역할은 METHOD 탭에) ----
    k.line([[52, 300], [948, 300]], { ink: 'line', w: 1 });
    let y = item(k, 52, 336, 'Cursor:', L('My IDE. Cursor’s AI wrote ^^most of the code^^; I wrote the early code and set the direction. I also used it to ask about unfamiliar code and to review code.', 'IDE로 썼습니다. 코드는 ^^대부분^^ Cursor의 AI가 쓰고 저는 초반 코드와 방향을 정했습니다. 모르는 코드를 묻고 코드를 평가받는 데도 썼습니다.'), 430);
    y = item(k, 52, y + 6, L('Chat:', '채팅:'), L('I used GPT, Gemini and Claude chat to ask and check.', 'GPT, Gemini, Claude 채팅으로 묻고 확인했습니다.'), 430);
    let y2 = item(k, 518, 336, 'Claude Code:', L('After the analysis, I used Claude Code for cleanup: correcting documented numbers, removing identifiers, adding aggregate CSVs, adding the same-day cancellation rule and regenerating results.', '분석이 끝난 뒤 Claude Code로 정리했습니다: 문서 숫자 정정, 식별자 제거, 집계 CSV 추가, 같은 날 취소 규칙을 넣고 결과를 다시 만든 작업.'), 430);
    y2 = item(k, 518, y2 + 6, '', L('^^The AI designed^^ the customer quadrants and the VIP rule.', '고객 4분면과 VIP 기준은 ^^AI가 설계^^했습니다.'), 430);
    // ---- 출처 없는 추정 셋 ----
    const gy = Math.max(y, y2) + 30;
    k.label(52, gy, L('THREE GUESSES, WHO SAID IT FIRST · NO SOURCE · NOT CHECKED IN CODE', '추정 셋, 먼저 말한 쪽 · 출처 없음 · 코드로 확인 안 함'));
    let x = 52;
    x += chip(k, x, gy + 36, L('Black Friday: me', '블랙프라이데이: 나')) + 8;
    x += chip(k, x, gy + 36, L('VIP November peak: AI', 'VIP 11월 피크: AI')) + 8;
    chip(k, x, gy + 36, L('wholesale look: AI', '도매로 보임: AI'));
    k.text(52, gy + 80, L('In December the VIP and large-order wording was changed to “the cause was not tested” and “an estimate based on order values”.', 'VIP와 대형 주문에 대한 서술은 12월에 "원인은 검정하지 않았다", "주문 금액에서 나온 추정"으로 고쳤습니다.'), { size: 18, w: 700, maxW: 860 });
  },
};
