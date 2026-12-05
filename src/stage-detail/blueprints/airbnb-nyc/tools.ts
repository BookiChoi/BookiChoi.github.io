// 탭 06 TOOLS: 주인공 = 도구 세 줄(Cursor, 채팅, Claude Code. 네 프로젝트가 같은 순서·형식). SQLite 파일, 11월과 12월의 정리 커밋(선이 그려진다). 문장은 본문 09장.
// 본문에 없는 말(에이전트 사용 여부 등)은 쓰지 않는다
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { item } from './kit';

export const tools: BpTab = {
  label: { en: 'TOOLS', ko: '도구' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('ME AND MY AI TOOLS', '나와 AI 도구'));
    const rows: [string, string][] = L(
      [
        ['Cursor', 'My IDE. Cursor’s AI wrote most of the code; I wrote the early code and set the direction. I also used it to ask about unfamiliar code and to review code.'],
        ['Chat', 'I used GPT, Gemini and Claude chat to ask and check.'],
        ['Claude Code', 'After the analysis, I used Claude Code for cleanup: correcting documented numbers, removing identifiers, adding aggregate CSVs.'],
      ],
      [
        ['Cursor', 'IDE로 썼습니다. 코드는 대부분 Cursor의 AI가 쓰고 저는 초반 코드와 방향을 정했습니다. 모르는 코드를 묻고 코드를 평가받는 데도 썼습니다.'],
        ['채팅', 'GPT, Gemini, Claude 채팅으로 묻고 확인했습니다.'],
        ['Claude Code', '분석이 끝난 뒤 Claude Code로 정리했습니다: 문서 숫자 정정, 식별자 제거, 집계 CSV 추가.'],
      ],
    );
    let ly = 168;
    for (const [n, s] of rows) {
      k.text(52, ly, n, { size: 40, w: 700 });
      const t = k.text(320, ly - 14, s, { size: 18, ink: 'ink2', maxW: 628, lh: 23 });
      ly += Math.max(52, t.lines * 23 + 8);
    }
    item(k, 52, 314, '', L('Checking code and git and writing documents also happened inside Cursor. Cursor built the SQLite file from the downloaded CSVs. A school assignment ^^required SQL^^.', '코드와 git 확인, 문서 쓰기도 Cursor 안에서 했습니다. SQLite 파일은 내려받은 CSV로 Cursor가 만들었습니다. 학교 과제에서 ^^SQL을 꼭 써야^^ 했습니다.'), 880);
    // ---- 레포 정리: 11월 → 12월. 아래 글의 자리는 목록이 끝난 곳에서 정한다(줄이 늘어도 겹치지 않게) ----
    const ty = 412;
    k.line([[52, ty], [948, ty]], { ink: 'ink', w: 3 }, true);
    k.circle(60, ty, 9, { ink: 'ink', w: 3 }, { ink: 'ink' });
    k.circle(548, ty, 9, { ink: 'ink', w: 3 }, { ink: 'bg' });
    k.text(52, ty - 26, L('November', '11월'), { size: 40, w: 700 });
    k.text(540, ty - 26, L('December', '12월'), { size: 40, w: 700 });
    k.text(52, ty + 112, '3', { size: 96, font: 'mono', w: 700, count: 2 });
    k.text(150, ty + 42, L('commits written together with Claude', 'Claude와 함께 쓴 커밋'), { size: 16.2, w: 700 });
    let y = ty + 70;
    for (const s of L(
      ['.gitignore strengthened', 'run logs and title- or ID-level outputs kept from being pushed', 'host IDs in charts, and customer IDs in another project’s charts, replaced with ranks'],
      ['.gitignore 강화', '실행 로그와 제목·ID 단위 출력을 올라가지 않게', '차트의 호스트 ID와 다른 프로젝트의 고객 ID를 순위로'],
    )) y = item(k, 150, y, '', s, 372) + 5;
    let y2 = ty + 42;
    for (const s of L(
      ['mismatched numbers and wording fixed in documents and notebooks', 'identifying values removed'],
      ['문서와 노트북에서 어긋난 숫자와 표기를 고침', '식별 값을 지움'],
    )) y2 = item(k, 540, y2, '', s, 400) + 5;
    const ry = Math.max(y, y2, ty + 150) + 2;
    k.line([[52, ry], [948, ry]], { ink: 'line', w: 1 });
    k.text(52, ry + 32, L('The commits carry a note that Claude co-wrote them.', '이 커밋들에는 Claude가 함께 썼다는 표기가 있습니다.'), { size: 18, w: 700, maxW: 820 });
  },
};
