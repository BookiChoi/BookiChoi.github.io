// NYC 혼잡통행료 청사진: 탭 6개(RESULT · DECISION · DATA · METHOD · AGENTS · LIMITS), 탭마다 주인공 하나를 크게. 오른쪽 아래에 "NYC TLC" 이름표.
// 숫자와 문장은 src/content/projects/nyc-congestion-pricing/{en,ko}.md 본문과 src/data/nyc-congestion-pricing/*.csv에서만 가져온다(새 사실을 만들지 않는다).
// 영어 문구는 본문 영어 표현, 한국어 문구는 ko.md 표현을 따른다. 종이(01·07·08장)에서 뺀 상세(신뢰구간, Holm p, S3, 08장 불릿 셋)는 METHOD와 LIMITS에 작게 있다
import type { BpProject } from '../index';
import { agents } from './agents';
import { data } from './data-tab';
import { decision } from './decision';
import { limits } from './limits';
import { method } from './method';
import { result } from './result';

export const nyc: BpProject = {
  tabs: [result, decision, data, method, agents, limits],
  name: 'NYC TLC',
};
