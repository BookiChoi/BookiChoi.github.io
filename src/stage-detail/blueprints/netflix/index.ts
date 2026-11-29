// Netflix 청사진: 탭 4개(RESULT · METHOD · AGENTS · LIMITS), 탭마다 주인공 하나를 크게.
// 숫자와 문장은 src/content/projects/netflix/{en,ko}.md 본문과 src/data/netflix/*.csv에서만 가져온다(새 사실을 만들지 않는다).
// 영어 문구는 본문 영어 표현, 한국어 문구는 ko.md 표현을 따른다
import type { BpProject } from '../index';
import { agents } from './agents';
import { limits } from './limits';
import { method } from './method';
import { result } from './result';

export const netflix: BpProject = {
  tabs: [result, method, agents, limits],
  titleW: 330,
  // 표제란: 페이지 메타의 Company·Dataset은 아직 TODO라, 본문 02·03에서 확인되는 사실로 채운다(Tags·Status·제목은 페이지 그대로)
  titleRows(lang, rows) {
    const out = rows.map((r): [string, string] => [...r]);
    if (out[1]) out[1][1] = 'Netflix';
    if (out[2]) out[2][1] = lang === 'ko' ? 'What We Watched 보고서, 2023년 상반기~2026년 상반기' : 'What We Watched reports, H1 2023 to H1 2026';
    return out;
  },
};
