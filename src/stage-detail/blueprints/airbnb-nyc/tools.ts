// 탭 06 TOOLS: 주인공 = "Cursor는 제 IDE". 그 안에서 한 일(칩), SQLite 파일, 11월과 12월의 정리 커밋(선이 그려진다). 문장은 본문 09장.
// 본문에 없는 말(에이전트 사용 여부 등)은 쓰지 않는다
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { chips, item } from './kit';

export const tools: BpTab = {
  label: { en: 'TOOLS', ko: '도구' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('ME AND MY AI TOOLS', '나와 AI 도구'));
    k.text(46, 232, L('Cursor is my IDE', 'Cursor는 제 IDE'), { size: L(98, 104), w: 700 });
    chips(k, 52, 286, L(
      ['writing, fixing code', 'code and git', 'documents', 'questions while analyzing'],
      ['코드 쓰고 고치기', '코드와 git 확인', '문서 쓰기', '모르는 것 묻기'],
    ), 948);
    item(k, 52, 332, L('SQLite file:', 'SQLite 파일:'), L('built by Cursor from the downloaded CSVs. A school assignment required SQL.', '내려받은 CSV로 Cursor가 만들었습니다. 학교 과제에서 SQL을 꼭 써야 했습니다.'), 880);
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
