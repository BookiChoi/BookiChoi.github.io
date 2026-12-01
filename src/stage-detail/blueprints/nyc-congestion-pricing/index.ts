// NYC 혼잡통행료 청사진: 탭 8개(RESULT · DECISION · DATA · METHOD · CHECKS · AGENTS · CHANGES · LIMITS), 탭마다 주인공 하나를 크게. 오른쪽 아래에 "NYC TLC" 이름표.
// 숫자와 문장은 src/content/projects/nyc-congestion-pricing/{en,ko}.md 본문과 src/data/nyc-congestion-pricing/*.csv에서만 가져온다(새 사실을 만들지 않는다).
// 영어 문구는 본문 영어 표현, 한국어 문구는 ko.md 표현을 따른다. 종이(01·07·08장)에 없는 본문 사실은 모두 이 탭들에 있다(06장 = CHECKS, 09장의 바뀐 것 = CHANGES)
import type { BpProject } from '../index';
import { agents } from './agents';
import { changes } from './changes';
import { checks } from './checks';
import { data } from './data-tab';
import { decision } from './decision';
import { limits } from './limits';
import { method } from './method';
import { result } from './result';

export const nyc: BpProject = {
  tabs: [result, decision, data, method, checks, agents, changes, limits],
  name: 'NYC TLC',
  accent: '#309185', // 종이 그림의 강조색과 같은 값(표지 택시 색을 어둡게 한 것)
};
