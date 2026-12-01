// 결과 종이의 그림(프로젝트별, 손으로 배치). 프로젝트를 추가하면 paperFigures/<slug>.ts를 만들고 아래 표에 넣는다. 표에 없는 프로젝트는 글만 나온다.
// 그림 하나 = 쪼개지 않는 블록: 쪽 나누기(paperText paginate)가 자리(사각형)만 잡고, 그릴 때마다 지금 상태(FigState)로 명령과 영역을 만든다(paperText pageOps).
// 높이는 상태와 무관해야 한다(만져도 쪽 나누기가 바뀌지 않게). 좌표는 쪽 좌표(읽기 화면 CSS px), em = 종이 글자 크기
import type { Kit } from '../blueprintKit';
import type { Region } from '../paperText';
import { netflix } from './netflix';
import { nyc } from './nyc-congestion-pricing';

export type Lang = 'en' | 'ko';
/** 만질 수 있는 영역의 값(영역의 key → 값). slug별로 메모리에만 둔다(scene3d) */
export type FigState = Record<string, string | number | boolean>;
/** 일반 조작 안내(i18n: deskHintDrag, deskHintToggle). 그림 안 작은 꼬리표로 쓴다 */
export interface FigHint { drag: string; toggle: string }
export interface FigCtx { k: Kit; x: number; y: number; w: number; em: number; lang: Lang; state: FigState; hint: FigHint }
export interface PaperFigure {
  id: string;
  /** 어느 장(본문 h2 번호)에 놓는지 */
  chapter: string;
  /** 장 안의 자리: 장 제목 바로 아래 / 차트 자리를 대체 / 장 끝 / 본문 블록 n(0부터) 뒤 / 블록 n(불릿 목록)의 항목 i 뒤 `n.i` */
  at: 'top' | 'chart' | 'end' | number | `${number}.${number}`;
  /** 바로 앞 글 블록과 같은 쪽에 둔다(그림만 다음 쪽으로 넘어가 혼자 남지 않게) */
  withPrev?: boolean;
  /** 바로 다음 글 블록 전체와 같은 쪽에 둔다(큰 결론과 그 주의 문장이 한 화면에 있게) */
  withNext?: boolean;
  height(w: number, em: number, lang: Lang): number;
  /** 사각형(x, y, w, height) 안에 그리고, 만질 수 있는 영역을 돌려준다 */
  draw(c: FigCtx): Region[];
  /** 그림의 대체 텍스트(지금 상태의 데이터 요약, 새 숫자 없이). 값이 바뀌면 이 글을 알린다 */
  alt(state: FigState, lang: Lang): string;
  /** 처음 상태 */
  init?: FigState;
}

const FIGURES: Record<string, PaperFigure[]> = { netflix, 'nyc-congestion-pricing': nyc };
export const figuresFor = (slug: string): PaperFigure[] => FIGURES[slug] ?? [];
