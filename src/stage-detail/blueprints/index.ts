// 프로젝트별 청사진(손으로 그린 탭 그림, 자동 배치 없음). 프로젝트를 추가하면 blueprints/<slug>/를 만들고 아래 표에 넣는다.
// 표에 없는 프로젝트는 표제란만 있는 기본 청사진(blueprint.ts). 좌표는 SVG 단위(폭 1000, 높이 707, 안쪽 테두리 28)
import type { Kit } from '../blueprintKit';
import { netflix } from './netflix';

/** 탭 하나: 이름(en·ko)과 그리기(탭 띠 아래, 표제란을 피해서) */
export interface BpTab { label: { en: string; ko: string }; draw(k: Kit): void }
export interface BpProject {
  tabs: BpTab[];
  /** 표제란 폭(오른쪽 아래 모서리에 붙는다) */
  titleW: number;
  /** 페이지 표제란 행([라벨, 값], 첫 행 = 제목) → 이 청사진의 표제란 행 */
  titleRows(lang: 'en' | 'ko', rows: [string, string][]): [string, string][];
}

export const BLUEPRINTS: Record<string, BpProject> = { netflix };
