// 결과 종이의 그림(프로젝트별, 손으로 배치). 프로젝트를 추가하면 paperFigures/<slug>.ts를 만들고 아래 표에 넣는다. 표에 없는 프로젝트는 글만 나온다.
// 그림 하나 = 쪼개지 않는 블록: 쪽 나누기(paperText paginate)가 자리(사각형)만 잡고, 그릴 때마다 지금 상태(FigState)로 명령과 영역을 만든다(paperText pageOps).
// 높이는 상태와 무관해야 한다(만져도 쪽 나누기가 바뀌지 않게). 좌표는 쪽 좌표(읽기 화면 CSS px), em = 종이 글자 크기
import type { Kit } from '../blueprintKit';
import type { PaperDoc, Region } from '../paperText';
import { airbnb, airbnbSections, MARK as airbnbMark } from './airbnb-nyc';
import { netflix, netflixSections, MARK as netflixMark } from './netflix';
import { nyc, nycSections, MARK as nycMark } from './nyc-taxi-trips';
import { retail, retailSections, MARK as retailMark } from './online-retail';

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

const FIGURES: Record<string, PaperFigure[]> = { netflix, 'nyc-taxi-trips': nyc, 'airbnb-nyc': airbnb, 'online-retail': retail };
export const figuresFor = (slug: string): PaperFigure[] => FIGURES[slug] ?? [];

/**
 * 종이 전용 짧은 글(프로젝트별, 선택): 장 번호 → 블록 목록. 문자열 = 문단, 문자열 배열 = 불릿 목록, `**…**` = 굵게.
 * 등록한 장만 종이에서 이 글로 바뀐다(본문 md, 폴백 화면, 스크린리더용 HTML 종이는 그대로). 그림의 at은 이 블록 순서를 기준으로 센다
 */
export type PaperCopy = Record<string, (string | string[])[]>;
const COPY: Record<string, Record<Lang, PaperCopy>> = {}; // 지금은 쓰는 프로젝트가 없다(네 프로젝트 모두 종이 구획). 기능은 남겨 둔다
/**
 * 종이 구획(프로젝트별, 선택): 본문의 장 대신 프로젝트가 정한 쪽 묶음(질문별 쪽 등). 구획마다 새 쪽에서 시작한다(paginate가 장마다 새 쪽을 여는 것과 같다).
 * id = 그림의 chapter가 가리키는 이름, title·blocks = 제목과 글(PaperCopy와 같은 꼴, 없으면 본문 src장의 것 그대로), src = 스크린리더가 이 쪽에서 읽을 본문 장 번호.
 * 등록한 프로젝트는 COPY를 쓰지 않는다. 등록하지 않은 프로젝트는 예전 그대로다
 */
export interface PaperSection { id: string; title?: string; blocks?: PaperCopy[string]; src: string }
const SECTIONS: Record<string, Record<Lang, PaperSection[]>> = { netflix: netflixSections, 'nyc-taxi-trips': nycSections, 'airbnb-nyc': airbnbSections, 'online-retail': retailSections };
type Blocks = PaperDoc['chapters'][number]['blocks'];
type Inl = Extract<Blocks[number], { t: 'p' }>['inl'];
/** `**…**` = 굵게, `^^…^^` = 인라인 강조(1.3배 + 형광펜: 답의 숫자·말, 처음 풀이하는 용어, 핵심 분모에만. 쪽마다 2~4곳) */
const inl = (s: string): Inl => s.split(/(\*\*.+?\*\*|\^\^.+?\^\^)/).map((t): Inl[number] => (t.startsWith('**') ? [t.slice(2, -2), 'b'] : t.startsWith('^^') ? [t.slice(2, -2), 'e'] : [t, 'n'])).filter(([t]) => t);
/** 문단 맨 앞 표기: `>> ` = 리드(풀이의 첫 문장, 1.25em), `>- ` = 줄인 리드(1.15em: 그 쪽이 넘칠 때만), `!! ` = 한계 줄(라벨은 엔진이 붙인다) */
const toBlocks = (bs: PaperCopy[string]): Blocks => bs.map((b): Blocks[number] => (typeof b !== 'string' ? { t: 'ul', items: b.map(inl) } : b.startsWith('>> ') ? { t: 'lead', inl: inl(b.slice(3)) } : b.startsWith('>- ') ? { t: 'lead', inl: inl(b.slice(3)), size: 1.15 } : b.startsWith('!! ') ? { t: 'limit', inl: inl(b.slice(3)) } : { t: 'p', inl: inl(b) }));
/** 형광펜 밑줄의 색 = 그 프로젝트 종이 그림의 강조색 */
const MARKS: Record<string, string> = { netflix: netflixMark, 'nyc-taxi-trips': nycMark, 'airbnb-nyc': airbnbMark, 'online-retail': retailMark };
export function withCopy(doc: PaperDoc, slug: string, lang: Lang): PaperDoc {
  const secs = SECTIONS[slug]?.[lang];
  if (secs) return { ...doc, mark: MARKS[slug], chapters: secs.map((s) => { const from = doc.chapters.find((c) => c.num === s.src); return { num: s.id, title: s.title ?? from?.title ?? '', src: s.src, q: /\?$/.test(s.title ?? ''), blocks: s.blocks ? toBlocks(s.blocks) : from?.blocks ?? [] }; }) };
  const copy = COPY[slug]?.[lang];
  if (!copy) return doc;
  return { ...doc, chapters: doc.chapters.map((c) => (copy[c.num] ? { ...c, blocks: toBlocks(copy[c.num]) } : c)) };
}
