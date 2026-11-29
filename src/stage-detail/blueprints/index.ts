// 프로젝트별 청사진 배치(손으로 정한다, 자동 배치 없음). 프로젝트를 추가하면 파일을 하나 만들고 아래 표에 넣는다.
// 없는 프로젝트(본문이 아직 TODO)는 표제란만 있는 청사진. 좌표는 SVG 단위(폭 1000, 높이 707, 안쪽 테두리 28)
import { netflix } from './netflix';

/** 본문 칸 하나. 같은 num이 두 번이면 그 챕터를 split에서 나눠 이어 쓴다. font: 본문 글자(단위, 프로젝트·언어마다 모든 칸 같게), zoom: 그 칸 맞춤 줌에 곱하는 배율(기본 1) */
export interface BpCell { num: string; x: number; y: number; w: number; h: number; font: number; pad?: number; zoom?: number }
export interface BpLayout {
  /** 읽는 순서(= 카메라 정류장 순서). 표제란은 마지막 정류장 */
  cells: BpCell[];
  /** 표제란 자리. scale: 표제란 글자 배율(기본 1 = 라벨 10, 값 12, 제목 15 단위) */
  title: { x: number; y: number; w: number; h: number; scale?: number; zoom?: number };
  /** 챕터 → 둘째 칸이 시작하는 블록 번호(문단 하나, 또는 목록 항목 하나 + 그 중첩이 블록 하나) */
  split?: Record<string, number>;
}

export const BLUEPRINTS: Record<string, { en: BpLayout; ko: BpLayout }> = { netflix };
