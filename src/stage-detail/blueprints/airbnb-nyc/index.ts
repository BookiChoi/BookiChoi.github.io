// Airbnb NYC 청사진: 탭 8개(RESULT · DECISION · DATA · METHOD · CHECKS · TOOLS · CHANGES · LIMITS), 탭마다 주인공 하나를 크게. 오른쪽 아래에 "AIRBNB" 이름표.
// 숫자와 문장은 src/content/projects/airbnb-nyc/{en,ko}.md 본문과 src/data/airbnb-nyc/*.csv에서만 가져온다(새 사실을 만들지 않는다).
// 움직임은 선이 그려지는 것뿐이다(k.line·k.arrow의 draw, 막대는 굵은 선). 숫자 올라감·순서 지연·탭 안 조작은 엔진에 없다
import type { BpProject } from '../index';
import { changes } from './changes';
import { checks } from './checks';
import { data } from './data-tab';
import { decision } from './decision';
import { limits } from './limits';
import { method } from './method';
import { result } from './result';
import { tools } from './tools';

export const airbnb: BpProject = {
  tabs: [result, decision, data, method, checks, tools, changes, limits],
  name: 'AIRBNB',
  accent: '#FF385C', // 종이 그림의 강조색과 같은 값(탭 띠의 고른 탭 선과 이름표 테두리에만)
};
