// Online Retail 청사진: 탭 8개(RESULT · DECISION · DATA · METHOD · CHECKS · TOOLS · CHANGES · LIMITS), 탭마다 주인공 하나를 크게. 오른쪽 아래에 "ONLINE RETAIL" 이름표.
// 숫자와 문장은 src/content/projects/online-retail/{en,ko}.md 본문과 src/data/online-retail/*.csv에서만 가져온다(새 사실을 만들지 않는다).
// 움직임: 큰 순수 숫자는 올라가고(count), 화살표·선·막대(굵은 선)는 단계 번호로 차례로 그려진다. 점·칸 격자·점선은 정지
import type { BpProject } from '../index';
import { changes } from './changes';
import { checks } from './checks';
import { data } from './data-tab';
import { decision } from './decision';
import { limits } from './limits';
import { method } from './method';
import { result } from './result';
import { tools } from './tools';

export const retail: BpProject = {
  tabs: [result, decision, data, method, checks, tools, changes, limits],
  name: 'RETAIL', // 이름표 폭 상한(시트 폭 10%) 안에 들도록 한 단어
  accent: '#E8BE72', // 표지 마크 색(종이 그림의 강조색과 같은 값). 탭 띠의 고른 탭 선과 이름표 테두리에만
};
