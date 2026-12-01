// Netflix 청사진: 탭 8개(RESULT · DECISION · DATA · METHOD · CHECKS · AGENTS · CHANGES · LIMITS), 탭마다 주인공 하나를 크게. 오른쪽 아래에 "Netflix" 이름표.
// 숫자와 문장은 src/content/projects/netflix/{en,ko}.md 본문과 src/data/netflix/*.csv에서만 가져온다(새 사실을 만들지 않는다).
// 영어 문구는 본문 영어 표현, 한국어 문구는 ko.md 표현을 따른다
import type { BpProject } from '../index';
import { agents } from './agents';
import { changes } from './changes';
import { checks } from './checks';
import { data } from './data-tab';
import { decision } from './decision';
import { limits } from './limits';
import { method } from './method';
import { result } from './result';

export const netflix: BpProject = {
  tabs: [result, decision, data, method, checks, agents, changes, limits],
  name: 'Netflix',
  accent: '#E50914', // 표지 카드의 마크 색, 종이 그림의 강조색과 같은 값
};
