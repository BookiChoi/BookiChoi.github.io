// 결과 종이의 그림(프로젝트별, 손으로 배치). 프로젝트를 추가하면 paperFigures/<slug>.ts를 만들고 아래 표에 넣는다. 표에 없는 프로젝트는 글만 나온다.
// 그림 하나 = 쪼개지 않는 블록: 쪽 나누기(paperText paginate)가 자리(사각형)만 잡고, 그릴 때마다 지금 상태(FigState)로 명령과 영역을 만든다(paperText pageOps).
// 높이는 상태와 무관해야 한다(만져도 쪽 나누기가 바뀌지 않게). 좌표는 쪽 좌표(읽기 화면 CSS px), em = 종이 글자 크기
import type { Kit } from '../blueprintKit';
import type { Region } from '../paperText';
import { netflix } from './netflix';

export type Lang = 'en' | 'ko';
/** 만질 수 있는 영역의 값(영역의 key → 값). slug별로 메모리에만 둔다(scene3d) */
export type FigState = Record<string, string | number | boolean>;
export interface FigCtx { k: Kit; x: number; y: number; w: number; em: number; lang: Lang; state: FigState }
export interface PaperFigure {
  id: string;
  /** 어느 장(본문 h2 번호)에 놓는지 */
  chapter: string;
  /** 장 안의 자리: 장 제목 바로 아래 / 차트 자리를 대체 / 장 끝 / 본문 블록 n(0부터) 뒤 */
  at: 'top' | 'chart' | 'end' | number;
  height(w: number, em: number, lang: Lang): number;
  /** 사각형(x, y, w, height) 안에 그리고, 만질 수 있는 영역을 돌려준다 */
  draw(c: FigCtx): Region[];
  /** 그림의 대체 텍스트(지금 상태의 데이터 요약, 새 숫자 없이). 값이 바뀌면 이 글을 알린다 */
  alt(state: FigState, lang: Lang): string;
  /** 처음 상태 */
  init?: FigState;
}

/** 개발 서버 + ?figtest 전용 확인 그림(끌기·토글 영역의 동작과 다시 그리기 시간 측정용, 빌드에는 들어가지 않는다). 2단계에서 실제 끌기 그림이 생기면 지운다 */
const probe: PaperFigure = {
  id: 'probe', chapter: '07', at: 'top', init: { probeV: 2, probeOn: false },
  height: (_w, em) => 4 * em,
  draw({ k, x, y, w, em, state }) {
    const v = Number(state.probeV);
    const on = !!state.probeOn;
    const tw = w - 6 * em;
    k.rect(x, y + 1.9 * em, tw, 2, undefined, { ink: 'ink', a: 0.3 });
    k.rect(x + ((v - 1) / 2) * tw - 1, y + 0.6 * em, 2, 2.6 * em, undefined, { ink: 'ink' });
    k.rect(x + tw + em, y + 0.8 * em, 4 * em, 2.2 * em, { ink: 'line', w: 1 }, on ? { ink: 'ink', a: 0.5 } : undefined);
    k.text(x, y + 3.8 * em, `${v.toFixed(2)} ${on ? 'on' : 'off'}`, { size: 0.7 * em, font: 'mono' });
    return [
      { kind: 'drag', key: 'probeV', axis: 'x', min: 1, max: 3, step: 0.01, snaps: [1.5, 2, 3], value: v, valueText: v.toFixed(2), label: 'probe', x, y: y + 0.6 * em, w: tw, h: 2.6 * em },
      { kind: 'toggle', key: 'probeOn', on, label: 'probe toggle', x: x + tw + em, y: y + 0.8 * em, w: 4 * em, h: 2.2 * em },
    ];
  },
  alt: (st) => `probe ${Number(st.probeV).toFixed(2)} ${st.probeOn ? 'on' : 'off'}`,
};

const FIGURES: Record<string, PaperFigure[]> = { netflix };
export const figuresFor = (slug: string): PaperFigure[] => [...(FIGURES[slug] ?? []), ...(import.meta.env.DEV && FIGURES[slug] && location.search.includes('figtest') ? [probe] : [])];
