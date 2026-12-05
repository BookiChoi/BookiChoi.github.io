// 결과 종이 글 배치 엔진(three 없음): 페이지의 .desk-paper DOM을 읽어(readPaper) 블록으로 만들고, 쪽에 나눠 담아(paginate) 쪽마다 그리기 명령 목록을 낸다.
// 같은 명령을 paperArt.ts가 canvas에 그려 책상 위 묶음·넘어가는 종이의 질감이 된다.
// 단위는 "읽기 화면의 CSS px"(종이 폭 geo.w, A4 높이 geo.h, 글자 크기 geo.pf): 간격·크기는 detail.css의 종이 규칙(.desk-js .desk-paper …)을
// 그대로 옮긴 값이라 같은 글·같은 폭이면 브라우저와 줄바꿈이 같다. CSS를 바꾸면 여기 값도 같이 바꾼다.
// 모델: 블록(Block) = 줄(Row)들의 묶음(글 문단은 줄 단위로 쪽을 넘고, 불릿 항목·그림·제목부는 쪼개지 않는다), 쪽(PaperPage) = 놓인 줄의 명령 + 영역(Region) 목록.
// 영역은 지금 링크뿐이고, 만질 수 있는 요소(슬라이더·토글 등)가 같은 형식으로 들어올 자리다. 장(챕터)은 새 종이에서 시작하고 첫 장은 표제부와 같은 쪽을 쓴다
import type { FigHint, FigState, Lang, PaperFigure } from './paperFigures';
import { emphSeg, fam, fontCss, Kit, measure, type Font, type Op, type Rich, type SegStyle, type Weight } from './blueprintKit';
import { DESK } from './desk.config';

const PAGES = DESK.desk3d.sheets.pages;
const TODO = 'TODO: 내 확인 필요';

/** 읽기 화면 기하(CSS px): 종이 폭, A4 높이, 글자 크기(--pf) */
export interface PaperGeo { w: number; h: number; pf: number }
/** kind: n 보통, b 굵게, a 링크, e 인라인 강조(1.3배 + 형광펜, 종이 구획의 `^^…^^`) */
type Inline = [text: string, kind: 'n' | 'b' | 'a' | 'e', href?: string];
/** lead = 풀이의 첫 문장(1.25em, 굵기 600. size로 그 쪽만 줄일 수 있다), limit = 쪽 끝의 한계 한 줄(0.9em, 옅은 잉크, 앞에 모노 라벨) */
type Para = { t: 'p'; inl: Inline[] } | { t: 'lead'; inl: Inline[]; size?: number } | { t: 'limit'; inl: Inline[] } | { t: 'todo' } | { t: 'ul'; items: Inline[][] } | { t: 'chart' } | { t: 'attr'; label: string; ps: string[] };
/** chapters[].src: 종이 구획(paperFigures의 PaperSection)일 때만 있다. 스크린리더가 읽을 본문 장 번호 */
export interface PaperDoc { title: string; meta: [string, string][]; chapters: { num: string; title: string; blocks: Para[]; src?: string; /** 질문 문장인 제목(종이 구획): 질문 단계 글자로 그린다 */ q?: boolean }[]; chartAr: number; /** 형광펜 밑줄의 색(프로젝트 강조색, 종이 구획) */ mark?: string }
export interface Rect { x: number; y: number; w: number; h: number }
/**
 * 쪽 위의 만질 수 있는 자리(쪽 좌표). label = 접근성 이름. link는 본문 글의 링크, 나머지는 그림(paperFigures)이 낸다:
 * press = 여러 개 중 하나 고르기(상태 key를 value로), toggle = 켜고 끄기, drag = 한 축으로 끌어 값 바꾸기(min~max, step, snaps = 달라붙는 값. 사각형이 값의 범위)
 */
export type Region = Rect & { label: string } & (
  | { kind: 'link'; href: string }
  | { kind: 'press'; key: string; value: string; on: boolean }
  | { kind: 'toggle'; key: string; on: boolean }
  | { kind: 'drag'; key: string; axis: 'x' | 'y'; min: number; max: number; step: number; snaps?: number[]; value: number; valueText: string });
type LinkRegion = Extract<Region, { kind: 'link' }>;
/** 쪽에 놓인 그림의 자리 */
export interface FigBox extends Rect { fig: PaperFigure }
/** 줄: 자기 위 끝을 y = 0으로 그린 명령(x는 쪽 좌표), 높이, 영역, 대조용 글(k = 어느 요소의 줄인지) */
interface Row { h: number; ops: Op[]; regions: Region[]; k?: string; s?: string; fig?: PaperFigure }
/** 블록: 위·아래 여백(이웃과는 큰 쪽 하나로 겹친다), split = 줄 사이에서 쪽을 넘어도 되는지, keepWithNext = 다음 블록(의 첫 줄)과 같은 쪽에 */
export interface Block { kind: 'title' | 'heading' | 'text' | 'item' | 'figure' | 'attr' | 'todo'; mt: number; mb: number; split?: boolean; keepWithNext?: boolean; /** keepWithNext일 때 다음 블록의 첫 줄이 아니라 전체와 같은 쪽에 */ nextWhole?: boolean; rows: Row[] }
/** 한 쪽: 명령, 영역, 표지 그림 자리(첫 쪽만), 속한 장(0부터)과 그 장의 첫 쪽인지, 줄 목록(대조·검사용), 채움 비율, 쪽 밖으로 넘친 높이(쪼갤 수 없는 블록이 쪽보다 클 때만 > 0) */
export interface PaperPage { ops: Op[]; regions: Region[]; figs: FigBox[]; cover: Rect | null; chapter: number; first: boolean; lines: { k: string; s: string }[]; fill: number; over: number }
/** 쪽 묶음과 쪽 ↔ 장 대응표(chapterStart[c] = c장의 첫 쪽, chapterOf[p] = p쪽의 장) */
export interface PaperBook { pages: PaperPage[]; chapterStart: number[]; chapterOf: number[] }
/** count(p, n): 러닝 헤더의 쪽 번호 글(p쪽 / 전체 n). link: 링크 색 */
export interface PaperUi { count(page: number, total: number): string; link: string }

const warn = (what: string, el: Element) => { if (import.meta.env.DEV) console.warn(`paperText: ${what}`, el.tagName, el.className); };
const flat = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ');
/** 읽기 화면에서만 JS가 넣는 요소(러닝 헤더, 장 끝 안내 버튼): 종이 글이 아니다 */
const isUi = (el: Element) => el.hasAttribute('data-pp-ui');

/** 인라인 내용: 글·strong·a만. 그 밖의 태그는 개발 모드에서 경고하고 글자만 살린다. 공백은 HTML처럼 하나로 접고 양끝은 자른다 */
function inline(el: Element): Inline[] {
  const out: Inline[] = [];
  const walk = (n: Node, kind: Inline[1], href?: string) => {
    if (n.nodeType === Node.TEXT_NODE) { out.push([flat(n.textContent), kind, href]); return; }
    if (!(n instanceof Element) || isUi(n)) return;
    const tag = n.tagName;
    const k = tag === 'STRONG' || tag === 'B' ? 'b' : tag === 'A' ? 'a' : kind;
    if (k === kind && tag !== 'SPAN') warn('모르는 인라인 태그', n);
    for (const c of n.childNodes) walk(c, k, tag === 'A' ? (n as HTMLAnchorElement).href : href);
  };
  for (const c of el.childNodes) walk(c, 'n');
  // 조각 경계의 겹친 공백을 접는다("a </strong> b" → "a b")
  const res: Inline[] = [];
  for (const [s, k, href] of out) {
    const prev = res[res.length - 1];
    const t = prev ? (prev[0].endsWith(' ') ? s.replace(/^ /, '') : s) : s.replace(/^ /, '');
    if (t) res.push([t, k, href]);
  }
  const last = res[res.length - 1];
  if (last) last[0] = last[0].replace(/ $/, '');
  return res.filter(([s]) => s);
}

/** 제목 글(번호 .num 제외) */
const heading = (h: Element | null) => flat([...(h?.childNodes ?? [])].filter((c) => !(c instanceof Element && c.classList.contains('num'))).map((c) => c.textContent).join('')).trim();

/** .desk-paper DOM → 종이 글. 읽는 중(dialog 안, 다른 장 display: none)에도 같은 결과다(글과 태그만 읽는다) */
export function readPaper(paper: Element): PaperDoc {
  const dts = [...paper.querySelectorAll('.meta dt')].slice(0, 2); // 종이에 보이는 메타는 앞 2쌍(Company, Dataset)
  const meta = dts.map((dt): [string, string] => [flat(dt.textContent).trim(), flat(dt.nextElementSibling?.textContent).trim()]);
  const chapters = PAGES.map((num) => {
    const ch = paper.querySelector(`.chapter[data-num="${num}"]`);
    const blocks: Para[] = [];
    for (const el of ch?.children ?? []) {
      if (isUi(el) || el.tagName === 'H2') continue;
      if (el.tagName === 'P') blocks.push(flat(el.textContent).trim() === TODO ? { t: 'todo' } : { t: 'p', inl: inline(el) });
      else if (el.tagName === 'UL') blocks.push({ t: 'ul', items: [...el.children].filter((li) => li.tagName === 'LI').map(inline) });
      else if (el.classList.contains('chart-slot')) blocks.push({ t: 'chart' });
      else if (el.classList.contains('attribution')) blocks.push({ t: 'attr', label: flat(el.querySelector('.label')?.textContent).trim(), ps: [...el.querySelectorAll('p')].map((p) => flat(p.textContent).trim()) });
      else { warn('모르는 블록 태그', el); const inl = inline(el); if (inl.length) blocks.push({ t: 'p', inl }); }
    }
    return { num, title: heading(ch?.querySelector('h2') ?? null), blocks };
  });
  const frame = paper.querySelector('.chart-frame');
  const [a, b] = (frame ? getComputedStyle(frame).aspectRatio : '').split('/').map(Number);
  return { title: flat(paper.querySelector('h1')?.textContent).trim(), meta, chapters, chartAr: a > 0 && b > 0 ? a / b : 16 / 7 };
}

// 글줄 상자 안 기준선: 줄 높이에서 글꼴의 위·아래 높이(fontBoundingBox)를 뺀 나머지를 위아래로 반씩(CSS half-leading)
let mctx: CanvasRenderingContext2D | null = null;
const metrics = new Map<string, [number, number]>();
function fontBox(font: Font, w: Weight): [number, number] {
  const f = fam();
  const key = `${font}|${w}|${font === 'body' ? f.body : f.mono}`;
  let m = metrics.get(key);
  if (!m) {
    mctx ??= document.createElement('canvas').getContext('2d');
    mctx!.font = fontCss(font, w, 100, f);
    const t = mctx!.measureText('Hg');
    m = [t.fontBoundingBoxAscent / 100, t.fontBoundingBoxDescent / 100];
    metrics.set(key, m);
  }
  return m;
}
/** 글꼴이 바뀐 뒤(웹폰트 로드) 다시 재도록 */
export const resetPaperMetrics = () => metrics.clear();

interface TextSpec { size: number; lh: number; font?: Font; w?: Weight; ink?: 'ink' | 'ink2'; maxW?: number }
const shift = (ops: Op[], dy: number): Op[] => ops.map((o) => (o.t === 'text' ? { ...o, y: o.y + dy } : { ...o, d: o.d.map((seg) => seg.map(([x, y]): [number, number] => [x, y + dy])) }));

/** 종이 글 전체를 쪽에 나눠 담는다. 프로젝트와 무관하다(doc의 장 수만큼). figures: 이 프로젝트의 그림(자리만 잡는다, 내용은 pageOps가 그릴 때) */
export function paginate(doc: PaperDoc, geo: PaperGeo, lang: Lang, ui: PaperUi, figures: PaperFigure[] = []): PaperBook {
  const { w: W, h: H, pf } = geo;
  const em = (v: number) => v * pf;
  const x0 = em(2.2);
  const cw = W - 2 * x0;
  // 최소 글자 검사 끔, 글 폭은 실제 크기로 잰다(브라우저 줄바꿈과 같게). 형광펜은 프로젝트 강조색 채움(강조색은 종이 위 글자 대비가 4.5:1에 못 미쳐 글자색으로는 쓰지 않는다)
  const kit = () => { const k = new Kit(lang, 0, 1); k.hl = doc.mark ? { ink: 'ink', c: doc.mark, a: 0.7 } : null; return k; };
  const rich = (inl: Inline[], base: Weight = 400): Rich => inl.map(([s, kind, href]): [string, Weight, SegStyle?] => (kind === 'b' ? [s, 700] : kind === 'e' ? emphSeg(s) : kind === 'a' ? [s, base, { c: ui.link, u: true, r: href }] : [s, base]));
  const probe = (r: Rich, o: TextSpec) => kit().text(0, 0, r, { size: em(o.size), font: o.font, w: o.w, maxW: o.maxW, soft: true });
  /** 글 한 덩이를 줄(Row)들로: 줄마다 자기 위 끝이 y = 0. 링크 조각은 영역이 된다 */
  const para = (key: string, x: number, r: Rich, o: TextSpec): Row[] => {
    const size = em(o.size);
    const lh = size * o.lh;
    const font = o.font ?? 'body';
    const [asc, desc] = fontBox(font, o.w ?? 400);
    const k = kit();
    k.text(x, (lh - (asc + desc) * size) / 2 + asc * size, r, { size, lh, font, w: o.w, ink: o.ink, maxW: o.maxW, soft: true });
    const rows: Row[] = [];
    let under: Op[] = []; // 글 줄 앞에 온 도형(형광펜)은 그 줄과 함께 움직인다
    for (const op of k.ops) {
      if (op.t !== 'text') { under.push(op); continue; }
      const i = rows.length;
      const regions: LinkRegion[] = [];
      for (const g of op.segs) {
        if (!g.r) continue;
        const last = regions[regions.length - 1];
        const gx = op.x + g.x;
        const gw = measure(g.s, font, g.w, size, 1);
        if (last && last.href === g.r && Math.abs(last.x + last.w - gx) < 0.5) { last.w += gw; last.label += g.s; } // 같은 링크의 이어진 조각
        else regions.push({ kind: 'link', x: gx, y: 0, w: gw, h: lh, href: g.r, label: g.s });
      }
      rows.push({ h: lh, ops: shift([...under, op], -i * lh), regions, k: key, s: op.segs.map((g) => g.s).join('') });
      under = [];
    }
    return rows;
  };
  /** 그림으로 된 한 줄(쪼개지 않는 덩이): draw가 위 끝 0에서 그리고 높이를 돌려준다 */
  const box = (draw: (k: Kit, rows: Row[]) => number): Row => {
    const k = kit();
    const inner: Row[] = [];
    const h = draw(k, inner);
    return { h, ops: [...k.ops, ...inner.flatMap((r) => r.ops)], regions: inner.flatMap((r) => r.regions) };
  };
  /** box 안에 글을 놓는다(top에서). 돌려주는 값: 아래 끝. 글 줄은 대조용으로 rows에 남긴다 */
  const put = (rows: Row[], out: Row[], top: number) => { let y = top; for (const r of rows) { out.push({ ...r, ops: shift(r.ops, y), regions: r.regions.map((g) => ({ ...g, y: g.y + y })) }); y += r.h; } return y; };
  const rule = (k: Kit, y: number, x = x0, w = cw) => k.rect(x, y, w, 1, undefined, { ink: 'line' });
  /** 확인 안 된 글 자리: 글자 대신 회색 막대 */
  const bar = (k: Kit, x: number, top: number, w: number, lh: number) => k.rect(x, top + lh * 0.3, w, lh * 0.4, undefined, { ink: 'ink', a: 0.16 });
  const textLines = (rows: Row[]) => rows.filter((r) => r.s !== undefined);

  // ---- 블록 만들기 ----
  /** 표제부(첫 쪽): 글은 왼쪽 70%(오른쪽 30%는 표지 자리), 높이는 최소 종이의 24% */
  const hero = (): Block => {
    const inner: Row[] = [];
    const row = box((k, rows) => {
      const hw = cw * 0.7;
      const h1: TextSpec = { size: 2, lh: 1.1, w: 700, maxW: hw };
      // text-wrap: balance 근사: 줄 수가 늘지 않는 가장 좁은 폭
      const n = probe(doc.title, h1).lines;
      let lo = hw / (n + 1);
      let hi = hw;
      for (let i = 0; i < 14 && n > 1; i++) { const mid = (lo + hi) / 2; if (probe(doc.title, { ...h1, maxW: mid }).lines <= n) hi = mid; else lo = mid; }
      let y = put(para('h1', x0, doc.title, { ...h1, maxW: hi }), rows, 0) + em(1);
      if (doc.meta.length) {
        rule(k, y, x0, hw);
        y += 1 + em(0.5);
        const dt: TextSpec = { size: 0.8, lh: 1.45, font: 'mono', ink: 'ink2' };
        const dtW = Math.max(...doc.meta.map(([label]) => probe(label, dt).w));
        const ddX = x0 + dtW + em(1) + 40; // 열 간격 1em + dd의 브라우저 기본 들여쓰기 40px
        const ddW = x0 + hw - ddX;
        doc.meta.forEach(([label, value], i) => {
          if (i) y += em(0.2);
          put(para('dt', x0, label, dt), rows, y);
          const end = value.startsWith('TODO') ? (bar(k, ddX, y, ddW * 0.5, em(1.45)), y + em(1.45)) : put(para('dd', ddX, value, { size: 1, lh: 1.45, maxW: ddW }), rows, y);
          y = Math.max(end, y + em(0.8 * 1.45));
        });
        y += em(0.5);
        rule(k, y, x0, hw);
        y += 1;
      }
      inner.push(...textLines(rows));
      return Math.max(y, H * 0.24);
    });
    return { kind: 'title', mt: 0, mb: em(1.2), rows: [{ ...row, k: undefined }, ...inner.map((r): Row => ({ h: 0, ops: [], regions: [], k: r.k, s: r.s }))] };
  };
  /** 한 장의 블록들: 위 선 + 제목, 문단·불릿·차트 자리·출처 표기 */
  const blocksOf = (c: number): Block[] => {
    const ch = doc.chapters[c];
    const out: Block[] = [];
    const figs = figures.filter((f) => f.chapter === ch.num);
    /** 그림 블록(쪼개지 않는다): 자리만 잡는 줄 하나 */
    const fig = (at: PaperFigure['at']) => { for (const f of figs) if (f.at === at) { if (f.withPrev && out.length) out[out.length - 1].keepWithNext = true; out.push({ kind: 'figure', mt: em(0.4), mb: em(0.4), keepWithNext: f.withNext, nextWhole: f.withNext, rows: [{ h: f.height(cw, pf, lang), ops: [], regions: [], fig: f }] }); } };
    // 질문 문장인 제목(종이 구획): 1.9~1.6em 중 한 줄에 드는 가장 큰 크기, 한 줄에 안 들면 1.6em 두 줄. en은 제목 서체(이탤릭), ko는 본문 서체 600
    const qSpec = (): TextSpec => {
      const font: Font = lang === 'en' ? 'display' : 'body';
      const w: Weight = lang === 'en' ? 400 : 600;
      const size = [1.9, 1.8, 1.7, 1.6].find((s) => probe(ch.title, { size: s, lh: 1.2, font, w, maxW: cw }).lines <= 1) ?? 1.6;
      return { size, lh: 1.2, font, w, maxW: cw };
    };
    const head = box((k, rows) => { rule(k, 0); return put(para('h2', x0, ch.title, ch.q ? qSpec() : { size: 1.15, lh: 1.3, w: 700, maxW: cw }), rows, 1 + em(0.8)); });
    out.push({ kind: 'heading', mt: 0, mb: em(0.45 * 1.15), keepWithNext: true, rows: [{ ...head, k: 'h2', s: ch.title }] });
    fig('top');
    ch.blocks.forEach((b, bi) => {
      if (b.t === 'p') out.push({ kind: 'text', mt: 0, mb: em(0.4), split: true, rows: para('p', x0, rich(b.inl), { size: 1, lh: 1.5, maxW: cw }) });
      else if (b.t === 'lead') out.push({ kind: 'text', mt: em(0.1), mb: em(0.3), split: true, rows: para('p', x0, rich(b.inl, 600), { size: b.size ?? 1.25, lh: 1.35, w: 600, maxW: cw }) });
      else if (b.t === 'limit') {
        // 한계 줄: 모노 라벨 + 0.9em 옅은 글(라벨 폭만큼 들여 쓴다). 쪼개지 않는다
        const label = lang === 'ko' ? '한계' : 'LIMIT';
        const ls: TextSpec = { size: 0.62, lh: 1.3, font: 'mono', w: 700, ink: 'ink2' };
        const lw = probe(label, ls).w + em(0.7);
        const rows = para('p', x0 + lw, rich(b.inl), { size: 0.9, lh: 1.4, ink: 'ink2', maxW: cw - lw });
        if (rows.length) {
          const [asc, desc] = fontBox('body', 400);
          const k = kit();
          k.rect(x0, 0, cw, 1, undefined, { ink: 'line' });
          k.text(x0, em(0.35) + (em(0.9 * 1.4) - (asc + desc) * em(0.9)) / 2 + asc * em(0.9), label, { size: em(ls.size), font: 'mono', w: 700, ink: 'ink2' });
          rows.forEach((r, i) => { rows[i] = { ...r, ops: shift(r.ops, em(0.35)), regions: r.regions.map((g) => ({ ...g, y: g.y + em(0.35) })) }; });
          rows[0] = { ...rows[0], h: rows[0].h + em(0.35), ops: [...k.ops, ...rows[0].ops] };
          rows.slice(1).forEach((r, i) => { rows[i + 1] = { ...r, ops: shift(r.ops, -em(0.35)), regions: r.regions.map((g) => ({ ...g, y: g.y - em(0.35) })) }; });
        }
        out.push({ kind: 'text', mt: em(0.3), mb: em(0.3), rows });
      }
      else if (b.t === 'todo') out.push({ kind: 'todo', mt: 0, mb: em(0.4), rows: [box((k) => { bar(k, x0, 0, cw * 0.4, em(1.5)); return em(1.5); })] });
      else if (b.t === 'ul') {
        b.items.forEach((item, i) => {
          const rows = para('li', x0 + 40, rich(item), { size: 1, lh: 1.45, maxW: cw - 40 }); // 목록 들여쓰기는 브라우저 기본 40px
          if (rows.length) { // 글머리 점: 크롬의 바깥 disc 규칙(글꼴 위 높이 A px 기준: 지름 = (⌊2A/3⌋ + 1) / 2, 글 시작에서 왼쪽으로 ⌊2A/3⌋ + 7, 글꼴 상자 위에서 3(A − ⌊2A/3⌋) / 2)
            const [asc, desc] = fontBox('body', 400);
            const A = Math.round(asc * pf);
            const off = Math.floor((A * 2) / 3);
            const d = Math.floor((off + 1) / 2);
            const k = kit();
            k.circle(x0 + 40 - off - 7 + d / 2, (em(1.45) - (asc + desc) * pf) / 2 + Math.floor((3 * (A - off)) / 2) + d / 2, d / 2, undefined, { ink: 'ink' });
            rows[0] = { ...rows[0], ops: [...k.ops, ...rows[0].ops] };
          }
          out.push({ kind: 'item', mt: i ? 0 : em(1), mb: i === b.items.length - 1 ? em(1) : 0, rows });
          fig(`${bi}.${i}`);
        });
      } else if (b.t === 'chart') {
        const h = cw / doc.chartAr;
        if (figs.some((f) => f.at === 'chart')) fig('chart'); // 차트 자리(점선 상자)를 실제 그림이 대신한다
        else out.push({ kind: 'figure', mt: em(0.4), mb: em(0.6), rows: [box((k) => { k.rect(x0, 0, cw, h, { ink: 'line', w: 1, dash: [4, 3] }, { ink: 'ink', a: 0.03 }); return h; })] });
      } else {
        // 출처 표기(0.72em): 라벨(모노 굵게, 다음 문단과 같은 쪽에) + 문단들
        const s = 0.72;
        const label = box((_k, rows) => put(para('attr', x0, b.label, { size: s, lh: 1.45, font: 'mono', w: 700, ink: 'ink2', maxW: cw }), rows, em(0.2 * s) + 1)); // 위 안쪽 여백(+ 읽기 화면에서 잰 1px)
        out.push({ kind: 'attr', mt: em(1.2 * s), mb: em(0.3 * s), keepWithNext: true, rows: [{ ...label, k: 'attr', s: b.label }] });
        b.ps.forEach((p, i) => {
          const mb = i === b.ps.length - 1 ? 0 : em(0.3 * s);
          if (p.startsWith('TODO')) out.push({ kind: 'todo', mt: 0, mb, rows: [box((k) => { bar(k, x0, 0, cw * 0.4, em(1.5 * s)); return em(1.5 * s); })] });
          else out.push({ kind: 'attr', mt: 0, mb, split: true, rows: para('attr', x0, p, { size: s, lh: 1.5, ink: 'ink2', maxW: cw }) });
        });
      }
      fig(bi);
    });
    fig('end');
    return out;
  };

  // ---- 쪽에 담기 ----
  const top = em(2.2);
  const limit = H - em(1.8);
  const rh: TextSpec = { size: 0.72, lh: 1.3, font: 'mono', ink: 'ink2' };
  const contTop = top + em(0.72 * 1.3) + em(0.72 * 0.9); // 러닝 헤더 아래(첫 쪽을 뺀 모든 쪽)
  interface Draft { chapter: number; first: boolean; start: number; end: number; ops: Op[]; regions: Region[]; figs: FigBox[]; lines: PaperPage['lines'] }
  const drafts: Draft[] = [];
  let cur!: Draft;
  let y = 0;
  const open = (chapter: number, first: boolean) => { y = drafts.length ? contTop : top; cur = { chapter, first, start: y, end: y, ops: [], regions: [], figs: [], lines: [] }; drafts.push(cur); };
  const place = (r: Row) => {
    cur.ops.push(...shift(r.ops, y));
    cur.regions.push(...r.regions.map((g) => ({ ...g, y: g.y + y })));
    if (r.s !== undefined && r.k) cur.lines.push({ k: r.k, s: r.s });
    if (r.fig) cur.figs.push({ fig: r.fig, x: x0, y, w: cw, h: r.h });
    y += r.h;
    cur.end = y;
  };
  const height = (b: Block) => b.rows.reduce((a, r) => a + r.h, 0);
  doc.chapters.forEach((_, c) => {
    open(c, true);
    const blocks = c === 0 ? [hero(), ...blocksOf(c)] : blocksOf(c);
    let mb = 0;
    let fresh = true; // 쪽 맨 위(위 여백을 버린다)
    /** 블록 i를 놓는 데 필요한 높이: 쪼갤 수 있으면 첫 줄, 아니면(또는 whole이면) 전체. 다음과 붙는 블록은 다음 블록이 필요한 높이까지(사슬로 이어진다) */
    const needOf = (i: number, whole = false): number => {
      const b = blocks[i];
      const next = blocks[i + 1];
      if (b.keepWithNext && next) return height(b) + Math.max(b.mb, next.mt) + needOf(i + 1, !!b.nextWhole);
      return b.split && !whole ? b.rows[0]?.h ?? 0 : height(b);
    };
    blocks.forEach((b, i) => {
      let gap = fresh ? 0 : Math.max(mb, b.mt);
      const need = needOf(i);
      if (!fresh && y + gap + need > limit + 0.5) { open(c, false); gap = 0; fresh = true; }
      y += gap;
      for (const r of b.rows) {
        if (b.split && !fresh && y + r.h > limit + 0.5) { open(c, false); fresh = true; }
        place(r);
        if (r.h > 0) fresh = false;
      }
      mb = b.mb;
    });
  });

  // ---- 쪽 번호가 정해진 뒤: 러닝 헤더 ----
  const n = drafts.length;
  const chapterStart = doc.chapters.map((_, c) => drafts.findIndex((d) => d.chapter === c));
  const pages = drafts.map((d, p): PaperPage => {
    const k = kit();
    const lines = [...d.lines];
    if (p > 0) { // 러닝 헤더: 쪽 번호 + 프로젝트 제목(넘치면 말줄임), 오른쪽 20%는 비운다
      const count = ui.count(p, n);
      const tx = x0 + probe(count, rh).w + em(0.72 * 1.2);
      const avail = x0 + cw * 0.8 - tx;
      let title = doc.title;
      if (probe(title, rh).w > avail) { while (title.length > 1 && probe(`${title}…`, rh).w > avail) title = title.slice(0, -1); title += '…'; }
      const rows: Row[] = [];
      put(para('run', x0, count, rh), rows, top);
      put(para('run', tx, title, rh), rows, top);
      k.ops.push(...rows.flatMap((r) => r.ops));
      lines.unshift(...rows.map((r) => ({ k: 'run', s: r.s ?? '' })));
    }
    return {
      ops: [...k.ops, ...d.ops], regions: d.regions, figs: d.figs, chapter: d.chapter, first: d.first, lines,
      cover: p === 0 ? { x: W * 0.72, y: H * 0.04, w: W * 0.22, h: W * 0.22 * 1.5 } : null,
      fill: (d.end - d.start) / (limit - d.start), over: Math.max(0, d.end - limit),
    };
  });
  return { pages, chapterStart, chapterOf: drafts.map((d) => d.chapter) };
}

/**
 * 쪽을 지금 상태로: 글의 명령·영역(고정)에 그림의 명령·영역(상태에 따라 달라진다)을 더한다. 질감 그리기와 겹친 컨트롤이 같은 결과를 쓴다.
 * lines = 그림 안 글(숫자 점검용), alts = 그림마다 대체 텍스트
 */
export function pageOps(page: PaperPage, pf: number, lang: Lang, state: FigState, hint: FigHint) {
  const ops = [...page.ops];
  const regions = [...page.regions];
  const lines: PaperPage['lines'] = [];
  const alts: (Rect & { id: string; text: string })[] = [];
  for (const b of page.figs) {
    const k = new Kit(lang, 0, 1);
    regions.push(...b.fig.draw({ k, x: b.x, y: b.y, w: b.w, em: pf, lang, state, hint }));
    ops.push(...k.ops);
    for (const o of k.ops) if (o.t === 'text') lines.push({ k: `fig:${b.fig.id}`, s: o.segs.map((g) => g.s).join('') });
    alts.push({ id: b.fig.id, x: b.x, y: b.y, w: b.w, h: b.h, text: b.fig.alt(state, lang) });
  }
  return { ops, regions, lines, alts };
}
