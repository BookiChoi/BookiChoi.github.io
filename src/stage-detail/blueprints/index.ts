// 프로젝트별 청사진(손으로 그린 탭 그림, 자동 배치 없음). 프로젝트를 추가하면 blueprints/<slug>/를 만들고 아래 표에 넣는다.
// 표에 없는 프로젝트는 표제란만 있는 기본 청사진(blueprint.ts). 좌표는 SVG 단위(폭 1000, 높이 707, 안쪽 테두리 28)
import type { Kit } from '../blueprintKit';
import { airbnb } from './airbnb-nyc';
import { netflix } from './netflix';
import { nyc } from './nyc-taxi-trips';
import { retail } from './online-retail';

/** 탭 하나: 이름(en·ko)과 그리기(탭 띠 아래, 오른쪽 아래 이름표를 피해서) */
export interface BpTab { label: { en: string; ko: string }; draw(k: Kit): void }
export interface BpProject {
  tabs: BpTab[];
  /** 오른쪽 아래 이름표의 한 단어(표제란 대신) */
  name: string;
  /** 강조색(선택, CSS 색): 시트 탭 띠의 고른 탭 선과 이름표 테두리에 쓴다. 없으면 잉크만 */
  accent?: string;
}

export const BLUEPRINTS: Record<string, BpProject> = { netflix, 'nyc-taxi-trips': nyc, 'airbnb-nyc': airbnb, 'online-retail': retail };
