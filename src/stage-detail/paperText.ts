// 결과 종이 글 배치 엔진(three 없음): 페이지의 .desk-paper DOM을 읽어(readPaper) 장마다 그리기 명령 목록으로 배치한다(layoutPage).
// 같은 명령을 blueprint.ts drawArt가 canvas에 그려 책상 위 묶음·넘어가는 종이의 질감이 된다(읽는 화면은 HTML 그대로).
// 단위는 "읽기 화면의 CSS px"(종이 폭 geo.w, A4 높이 geo.h, 글자 크기 geo.pf = --pf): 간격·크기는 detail.css의 종이 규칙(.desk-js .desk-paper …)을
// 그대로 옮긴 값이라 읽기 화면 HTML과 줄바꿈·자리가 같아야 한다. CSS를 바꾸면 여기 값도 같이 바꾼다.
// 장: 1장 = 표제부(h1, 메타 2쌍, 표지 자리) + 01장, 2~4장 = 러닝 헤더 + 07·08·10장(10장은 본문 + 출처 표기). 각 장의 첫 A4 높이만 남긴다
import { fam, fontCss, Kit, type Font, type Op, type Rich, type SegStyle, type Weight } from './blueprintKit';
import { DESK } from './desk.config';

const PAGES = DESK.desk3d.sheets.pages;
const TODO = 'TODO: 내 확인 필요';

/** 읽기 화면 기하(CSS px): 종이 폭, A4 높이, 글자 크기(--pf) */
export interface PaperGeo { w: number; h: number; pf: number }
type Inline = [string, 'n' | 'b' | 'a'];
type Block =
  | { t: 'p'; inl: Inline[] }
  | { t: 'todo' }
  | { t: 'ul'; items: Inline[][] }
  | { t: 'chart' }
  | { t: 'attr'; label: string; ps: string[] };
export interface PaperDoc { title: string; meta: [string, string][]; chapters: { title: string; blocks: Block[] }[]; chartAr: number }
/** 한 장의 그림: 명령 목록, 표지 그림 자리(1장만), 줄 목록(읽기 화면 HTML과의 줄바꿈 대조용: 어느 요소의 몇 번째 줄인지와 그 줄의 글) */
export interface PaperPage { ops: Op[]; cover: { x: number; y: number; w: number; h: number } | null; lines: { k: string; s: string }[] }
export interface PaperUi { count: string; hint: string; link: string }

const warn = (what: string, el: Element) => { if (import.meta.env.DEV) console.warn(`paperText: ${what}`, el.tagName, el.className); };
const flat = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ');
/** 읽기 화면에서만 JS가 넣는 요소(러닝 헤더, 장 끝 안내 버튼): 종이 글이 아니다 */
const isUi = (el: Element) => el.hasAttribute('data-pp-ui');

/** 인라인 내용: 글·strong·a만. 그 밖의 태그는 개발 모드에서 경고하고 글자만 살린다. 공백은 HTML처럼 하나로 접고 양끝은 자른다 */
function inline(el: Element): Inline[] {
  const out: Inline[] = [];
  const walk = (n: Node, kind: Inline[1]) => {
    if (n.nodeType === Node.TEXT_NODE) { out.push([flat(n.textContent), kind]); return; }
    if (!(n instanceof Element) || isUi(n)) return;
    const tag = n.tagName;
    const k = tag === 'STRONG' || tag === 'B' ? 'b' : tag === 'A' ? 'a' : kind;
    if (k === kind && tag !== 'SPAN') warn('모르는 인라인 태그', n);
    for (const c of n.childNodes) walk(c, k);
  };
  for (const c of el.childNodes) walk(c, 'n');
  // 조각 경계의 겹친 공백을 접는다("a </strong> b" → "a b")
  const res: Inline[] = [];
  for (const [s, k] of out) {
    const prev = res[res.length - 1];
    const t = prev ? (prev[0].endsWith(' ') ? s.replace(/^ /, '') : s) : s.replace(/^ /, '');
    if (t) res.push([t, k]);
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
    const blocks: Block[] = [];
    for (const el of ch?.children ?? []) {
      if (isUi(el) || el.tagName === 'H2') continue;
      if (el.tagName === 'P') blocks.push(flat(el.textContent).trim() === TODO ? { t: 'todo' } : { t: 'p', inl: inline(el) });
      else if (el.tagName === 'UL') blocks.push({ t: 'ul', items: [...el.children].filter((li) => li.tagName === 'LI').map(inline) });
      else if (el.classList.contains('chart-slot')) blocks.push({ t: 'chart' });
      else if (el.classList.contains('attribution')) blocks.push({ t: 'attr', label: flat(el.querySelector('.label')?.textContent).trim(), ps: [...el.querySelectorAll('p')].map((p) => flat(p.textContent).trim()) });
      else { warn('모르는 블록 태그', el); const inl = inline(el); if (inl.length) blocks.push({ t: 'p', inl }); }
    }
    return { title: heading(ch?.querySelector('h2') ?? null), blocks };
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

/** page(0부터)의 그림. ui: 러닝 헤더의 장 번호 글, 장 끝 안내 글, 링크 색 */
export function layoutPage(doc: PaperDoc, page: number, geo: PaperGeo, lang: 'en' | 'ko', ui: PaperUi): PaperPage {
  const { w: W, h: H, pf } = geo;
  const em = (v: number) => v * pf;
  const k = new Kit(lang, 0, 1); // 최소 글자 검사 끔, 글 폭은 실제 크기로 잰다(브라우저 줄바꿈과 같게)
  const lines: PaperPage['lines'] = [];
  const x0 = em(2.2);
  const cw = W - 2 * x0;
  const rich = (inl: Inline[]): Rich => inl.map(([s, kind]): [string, Weight, SegStyle?] => (kind === 'b' ? [s, 700] : kind === 'a' ? [s, 400, { c: ui.link, u: true }] : [s, 400]));
  /** 글 한 덩이를 위 끝 top에서(줄 상자 기준). 돌려주는 값: 아래 끝 y */
  const text = (key: string, x: number, top: number, r: Rich, o: TextSpec) => {
    const size = em(o.size);
    const lh = size * o.lh;
    const [asc, desc] = fontBox(o.font ?? 'body', o.w ?? 400);
    const n0 = k.ops.length;
    const res = k.text(x, top + (lh - (asc + desc) * size) / 2 + asc * size, r, { size, lh, font: o.font, w: o.w, ink: o.ink, maxW: o.maxW, soft: true });
    for (const op of k.ops.slice(n0)) if (op.t === 'text') lines.push({ k: key, s: op.segs.map((g) => g.s).join('') });
    return top + res.lines * lh;
  };
  const probe = (r: Rich, o: TextSpec) => new Kit(lang, 0, 1).text(0, 0, r, { size: em(o.size), font: o.font, w: o.w, maxW: o.maxW, soft: true });
  const rule = (y: number, x = x0, w = cw) => k.rect(x, y, w, 1, undefined, { ink: 'line' });
  /** 확인 안 된 글 자리: 글자 대신 회색 막대 */
  const bar = (x: number, top: number, w: number, lh: number) => k.rect(x, top + lh * 0.3, w, lh * 0.4, undefined, { ink: 'ink', a: 0.16 });

  let y = em(2.2);
  let cover: PaperPage['cover'] = null;
  if (page === 0) {
    // 표제부: 글은 왼쪽 70%(오른쪽 30%는 표지 자리), 높이는 최소 종이의 24%
    const top = y;
    const hw = cw * 0.7;
    const h1: TextSpec = { size: 2, lh: 1.1, w: 700, maxW: hw };
    // text-wrap: balance 근사: 줄 수가 늘지 않는 가장 좁은 폭
    const n = probe(doc.title, h1).lines;
    let lo = hw / (n + 1);
    let hi = hw;
    for (let i = 0; i < 14 && n > 1; i++) { const mid = (lo + hi) / 2; if (probe(doc.title, { ...h1, maxW: mid }).lines <= n) hi = mid; else lo = mid; }
    y = text('h1', x0, y, doc.title, { ...h1, maxW: hi }) + em(1);
    if (doc.meta.length) {
      rule(y, x0, hw);
      y += 1 + em(0.5);
      const dt: TextSpec = { size: 0.8, lh: 1.45, font: 'mono', ink: 'ink2' };
      const dtW = Math.max(...doc.meta.map(([label]) => probe(label, dt).w));
      const ddX = x0 + dtW + em(1) + 40; // 열 간격 1em + dd의 브라우저 기본 들여쓰기 40px
      const ddW = x0 + hw - ddX;
      doc.meta.forEach(([label, value], i) => {
        if (i) y += em(0.2);
        text('dt', x0, y, label, dt);
        const end = value.startsWith('TODO') ? (bar(ddX, y, ddW * 0.5, em(1.45)), y + em(1.45)) : text('dd', ddX, y, value, { size: 1, lh: 1.45, maxW: ddW });
        y = Math.max(end, y + em(0.8 * 1.45));
      });
      y += em(0.5);
      rule(y, x0, hw);
      y += 1;
    }
    y = Math.max(y, top + H * 0.24) + em(1.2);
    cover = { x: W * 0.72, y: H * 0.04, w: W * 0.22, h: W * 0.22 * 1.5 };
  } else {
    // 러닝 헤더: 장 번호 + 프로젝트 제목(넘치면 말줄임), 오른쪽 20%는 비운다
    const rh: TextSpec = { size: 0.72, lh: 1.3, font: 'mono', ink: 'ink2' };
    const cnt = probe(ui.count, rh).w;
    const tx = x0 + cnt + em(0.72 * 1.2);
    const avail = x0 + cw * 0.8 - tx;
    let title = doc.title;
    if (probe(title, rh).w > avail) { while (title.length > 1 && probe(`${title}…`, rh).w > avail) title = title.slice(0, -1); title += '…'; }
    text('run', x0, y, ui.count, rh);
    y = text('run', tx, y, title, rh) + em(0.72 * 0.9);
  }

  // 챕터: 위 선 + 제목 + 블록들(위아래 여백은 CSS처럼 겹친다: 큰 쪽 하나)
  const ch = doc.chapters[page];
  rule(y);
  y += 1 + em(0.8);
  y = text('h2', x0, y, ch.title, { size: 1.15, lh: 1.3, w: 700, maxW: cw });
  let mb = em(0.45 * 1.15);
  const gap = (mt: number) => { y += Math.max(mb, mt); };
  for (const b of ch.blocks) {
    if (b.t === 'p') { gap(0); y = text('p', x0, y, rich(b.inl), { size: 1, lh: 1.5, maxW: cw }); mb = em(0.4); }
    else if (b.t === 'todo') { gap(0); bar(x0, y, cw * 0.4, em(1.5)); y += em(1.5); mb = em(0.4); }
    else if (b.t === 'ul') {
      gap(em(1));
      for (const item of b.items) {
        { // 글머리 점: 크롬의 바깥 disc 규칙(글꼴 위 높이 A px 기준: 지름 = (⌊2A/3⌋ + 1) / 2, 글 시작에서 왼쪽으로 ⌊2A/3⌋ + 7, 글꼴 상자 위에서 3(A − ⌊2A/3⌋) / 2)
          const [asc, desc] = fontBox('body', 400);
          const A = Math.round(asc * pf);
          const off = Math.floor((A * 2) / 3);
          const d = Math.floor((off + 1) / 2);
          const fontTop = y + (em(1.45) - (asc + desc) * pf) / 2;
          k.circle(x0 + 40 - off - 7 + d / 2, fontTop + Math.floor((3 * (A - off)) / 2) + d / 2, d / 2, undefined, { ink: 'ink' });
        }
        y = text('li', x0 + 40, y, rich(item), { size: 1, lh: 1.45, maxW: cw - 40 }); // 목록 들여쓰기는 브라우저 기본 40px
      }
      mb = em(1);
    } else if (b.t === 'chart') {
      gap(em(0.4));
      const h = cw / doc.chartAr;
      k.rect(x0, y, cw, h, { ink: 'line', w: 1, dash: [4, 3] }, { ink: 'ink', a: 0.03 });
      y += h;
      mb = em(0.6);
    } else {
      // 출처 표기(0.72em): 라벨(모노 굵게) + 문단들
      const s = 0.72;
      gap(em(1.2 * s));
      y += em(0.2 * s) + 1; // 위 안쪽 여백(+ 읽기 화면에서 잰 1px)
      y = text('attr', x0, y, b.label, { size: s, lh: 1.45, font: 'mono', w: 700, ink: 'ink2', maxW: cw }) + em(0.3 * s);
      for (const p of b.ps) {
        if (p.startsWith('TODO')) { bar(x0, y, cw * 0.4, em(1.5 * s)); y += em(1.5 * s); }
        else y = text('attr', x0, y, p, { size: s, lh: 1.5, ink: 'ink2', maxW: cw });
        y += em(0.3 * s);
      }
      mb = 0;
    }
  }
  // 장 끝 안내(버튼 높이 44px, 종이 아래 여백 1.8em 위에 붙거나 내용 끝 아래): 글은 버튼 세로 가운데
  const ht: TextSpec = { size: 0.8, lh: 1.3, font: 'mono', ink: 'ink2' };
  const hintTop = Math.max(y + mb + em(1.4 * 0.8), H - em(1.8) - 44);
  text('hint', x0, hintTop + (44 - em(0.8 * 1.3)) / 2, ui.hint, ht);

  // 종이(A4) 아래로 넘는 것은 버린다(질감은 첫 A4만)
  const ops = k.ops.filter((op) => (op.t === 'text' ? op.y < H - em(0.3) : op.d.every((seg) => seg.every(([, py]) => py <= H))));
  return { ops, cover, lines };
}
