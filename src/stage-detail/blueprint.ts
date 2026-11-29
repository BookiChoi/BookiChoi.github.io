// 청사진 그림: 격자 + 프로젝트별 칸(챕터 본문) + 표제란을 그리기 명령(Op) 목록으로 만들고, 같은 목록을
// SVG(읽기 오버레이, 선명)와 canvas 2D(책상 위 3D 질감)로 그린다. 칸 위치·크기·글자는 프로젝트 파일(blueprints/*.ts)이 손으로 정하고,
// 글은 페이지 DOM의 챕터(마크다운에서 빌드)를 읽어 그 칸 폭 안에서 줄바꿈만 한다(자동으로 줄이지 않는다: 넘치면 overflow로 알린다).
// 좌표는 폭 U = DESK.blueprint.unit, 높이 = U × 시트 비율. 색·선 굵기는 detail.css의 .bp-* 규칙(상세 전용 변수)과 같은 값
import { DESK } from './desk.config';
import { BLUEPRINTS, type BpCell, type BpLayout } from './blueprints';

const NS = 'http://www.w3.org/2000/svg';
const B = DESK.blueprint;
export const BP_U = B.unit;
export const BP_H = Math.round((B.unit * DESK.desk3d.sheets.blueprint.d) / DESK.desk3d.sheets.blueprint.w);

export interface ZoneRect { x: number; y: number; w: number; h: number }
/** 정류장: 칸(챕터 순, 나눈 챕터는 칸마다) + 마지막 표제란. num은 표제란이면 null */
export interface Stop { num: string | null; rect: ZoneRect; zoom: number }

type Cls = 'grid-minor' | 'grid-major' | 'frame' | 'box' | 'rule';
type TextCls = 'label' | 'text' | 'body';
interface Run { s: string; b: boolean }
type Op =
  | { t: 'path'; d: [number, number][][]; cls: Cls }
  | { t: 'rect'; x: number; y: number; w: number; h: number; cls: Cls | 'bg' }
  | { t: 'text'; x: number; y: number; size: number; cls: TextCls; runs: (Run & { x: number })[] };

/** overflow.over: 칸 아래 끝을 넘친 높이(SVG 단위). 0 이하여야 하고, 음수는 남은 여유 */
export interface BlueprintArt { ops: Op[]; stops: Stop[]; overflow: { num: string; part: number; over: number }[] }

/** 선 굵기(SVG 단위). detail.css .bp-* 의 stroke-width와 같다 */
const STROKE: Record<Cls, number> = { 'grid-minor': 1, 'grid-major': 1.2, frame: 2, box: 2, rule: 1 };

// ---- 글: DOM 챕터 → 블록 ----
/** depth 0 = 문단 또는 목록 항목, 1 = 중첩 항목. top: 나누기 단위(문단 하나, 또는 항목 하나 + 그 중첩) */
interface Block { li: boolean; depth: number; runs: Run[] }
function runsOf(el: Element, bold = false, out: Run[] = []): Run[] {
  for (const n of el.childNodes) {
    if (n.nodeType === Node.TEXT_NODE) out.push({ s: n.textContent ?? '', b: bold });
    else if (n instanceof Element && !n.matches('ul, ol')) runsOf(n, bold || n.matches('strong, b'), out);
  }
  return out;
}
const tidy = (runs: Run[]) => {
  const r = runs.map((x) => ({ ...x, s: x.s.replace(/\s+/g, ' ') })).filter((x) => x.s);
  if (r.length) { r[0].s = r[0].s.trimStart(); r[r.length - 1].s = r[r.length - 1].s.trimEnd(); }
  return r.filter((x) => x.s);
};
/** 챕터 section → [제목, 나누기 단위별 블록]. 차트 칸·출처는 제외 */
function chapterBlocks(sec: Element): { title: string; tops: Block[][] } {
  const h2 = sec.querySelector('h2');
  const title = [...(h2?.childNodes ?? [])].filter((n) => !(n instanceof Element && n.matches('.num'))).map((n) => n.textContent).join('').trim();
  const tops: Block[][] = [];
  for (const el of sec.children) {
    if (el.matches('h2, figure, .attribution')) continue;
    if (el.matches('ul, ol')) {
      for (const li of el.children) {
        const top: Block[] = [{ li: true, depth: 0, runs: tidy(runsOf(li)) }];
        for (const sub of li.querySelectorAll(':scope > ul > li, :scope > ol > li')) top.push({ li: true, depth: 1, runs: tidy(runsOf(sub)) });
        tops.push(top);
      }
    } else tops.push([{ li: false, depth: 0, runs: tidy(runsOf(el)) }]);
  }
  return { title, tops };
}

// ---- 측정·줄바꿈(canvas measureText: SVG와 canvas가 같은 줄을 쓴다) ----
const fam = () => {
  const cs = getComputedStyle(document.documentElement);
  return { mono: cs.getPropertyValue('--font-mono').trim() || 'monospace', body: cs.getPropertyValue('--font-body').trim() || 'sans-serif' };
};
const fontOf = (cls: TextCls, b: boolean, size: number, f = fam()) => `${b ? 600 : 400} ${size}px ${cls === 'body' ? f.body : f.mono}`;
let mctx: CanvasRenderingContext2D | null = null;
function measurer(cls: TextCls, size: number) {
  mctx ??= document.createElement('canvas').getContext('2d');
  const f = fam();
  const K = 10; // 작은 크기의 반올림을 피하려고 10배로 재서 나눈다
  return (s: string, b: boolean) => { mctx!.font = fontOf(cls, b, size * K, f); return mctx!.measureText(s).width / K; };
}
/** runs를 폭 maxW 안에서 줄바꿈. 공백에서만 끊고, 한 단어가 폭보다 길면 글자 단위로 */
function wrap(runs: Run[], maxW: number, m: (s: string, b: boolean) => number): (Run & { x: number })[][] {
  const lines: (Run & { x: number })[][] = [];
  let line: (Run & { x: number })[] = [];
  let x = 0;
  let space: Run | null = null;
  const put = (s: string, b: boolean) => {
    const last = line[line.length - 1];
    if (last && last.b === b) last.s += s; else line.push({ s, b, x });
    x += m(s, b);
  };
  const flush = () => { lines.push(line); line = []; x = 0; space = null; };
  for (const r of runs) {
    for (const tok of r.s.split(/( )/)) {
      if (!tok) continue;
      if (tok === ' ') { if (x > 0) space = r; continue; }
      const sw = space ? m(' ', space.b) : 0;
      const w = m(tok, r.b);
      if (x > 0 && x + sw + w > maxW) flush();
      if (space && x > 0) put(' ', space.b);
      space = null;
      if (w <= maxW) { put(tok, r.b); continue; }
      for (const ch of tok) { if (x > 0 && x + m(ch, r.b) > maxW) flush(); put(ch, r.b); }
    }
  }
  if (line.length) lines.push(line);
  // x 다시: 같은 굵기끼리 합쳤으므로 앞 조각 폭으로
  for (const l of lines) { let ax = 0; for (const seg of l) { seg.x = ax; ax += m(seg.s, seg.b); } }
  return lines;
}

// ---- 그리기 명령 ----
function grid(ops: Op[]) {
  const { inset: I, grid: G } = B;
  const minor: [number, number][][] = [];
  const major: [number, number][][] = [];
  for (let x = I; x <= BP_U - I + 0.1; x += G.minor) ((x - I) % G.major === 0 ? major : minor).push([[x, I], [x, BP_H - I]]);
  for (let y = I; y <= BP_H - I + 0.1; y += G.minor) ((y - I) % G.major === 0 ? major : minor).push([[I, y], [BP_U - I, y]]);
  ops.push({ t: 'rect', x: 0, y: 0, w: BP_U, h: BP_H, cls: 'bg' }, { t: 'path', d: minor, cls: 'grid-minor' }, { t: 'path', d: major, cls: 'grid-major' }, { t: 'rect', x: I, y: I, w: BP_U - 2 * I, h: BP_H - 2 * I, cls: 'frame' });
}

/** 표제란: 행 [라벨, 값](첫 행 = 제목, 라벨 없음). 라벨 열 30%, 행 구분선, 값은 칸 안에서 줄바꿈(행 높이를 넘치면 overflow) */
function titleBlock(ops: Op[], r: ZoneRect, rows: [string, string][], scale: number): number {
  const rowH = r.h / rows.length;
  const labelW = r.w * 0.3;
  let over = -r.h;
  ops.push({ t: 'rect', ...r, cls: 'box' });
  rows.forEach(([label, value], i) => {
    const y = r.y + i * rowH;
    if (i > 0) ops.push({ t: 'path', d: [[[r.x, y], [r.x + r.w, y]]], cls: 'rule' });
    const size = (i === 0 ? 15 : 12) * scale;
    const ls = 10 * scale;
    if (label) ops.push({ t: 'text', x: r.x + 10 * scale, y: y + rowH / 2 + ls * 0.35, size: ls, cls: 'label', runs: [{ s: label, b: false, x: 0 }] });
    const vx = label || i > 0 ? r.x + labelW : r.x + 10 * scale;
    const lines = wrap([{ s: value, b: i === 0 }], r.x + r.w - 8 * scale - vx, measurer('text', size)); // 제목 행은 굵게(예전 bp-strong)
    const lh = size * 1.2;
    const y0 = y + rowH / 2 - ((lines.length - 1) * lh) / 2 + size * 0.35;
    lines.forEach((l, k) => ops.push({ t: 'text', x: vx, y: y0 + k * lh, size, cls: 'text', runs: l }));
    over = Math.max(over, lines.length * lh - rowH);
  });
  ops.push({ t: 'path', d: [[[r.x + labelW - 8 * scale, r.y + rowH], [r.x + labelW - 8 * scale, r.y + r.h]]], cls: 'rule' });
  return over;
}

/** 본문 칸: 테두리(표제란과 같은 box) + 머리줄(모노: 번호 + 제목, 아래 rule) + 본문(본문 서체). 넘친 높이(단위)를 돌려준다 */
function cellOps(ops: Op[], c: BpCell, title: string, tops: Block[][]): number {
  const pad = c.pad ?? 9;
  const f = c.font;
  const hs = f * 1.08; // 머리줄 글자
  ops.push({ t: 'rect', x: c.x, y: c.y, w: c.w, h: c.h, cls: 'box' });
  const mm = measurer('text', hs);
  const numW = mm(`${c.num}  `, false);
  const head = wrap([{ s: title, b: true }], c.w - 2 * pad - numW, mm);
  const hlh = hs * 1.3;
  let y = c.y + pad + hs;
  ops.push({ t: 'text', x: c.x + pad, y, size: hs, cls: 'label', runs: [{ s: c.num, b: false, x: 0 }] });
  head.forEach((l, k) => ops.push({ t: 'text', x: c.x + pad + numW, y: y + k * hlh, size: hs, cls: 'text', runs: l }));
  y += (head.length - 1) * hlh + pad * 0.8;
  ops.push({ t: 'path', d: [[[c.x, y], [c.x + c.w, y]]], cls: 'rule' });
  y += pad * 0.6;
  const m = measurer('body', f);
  const lh = f * 1.45;
  const indent = f * 1.1;
  let first = true;
  for (const top of tops) {
    for (const bl of top) {
      if (!first) y += bl.depth ? f * 0.2 : f * 0.45;
      first = false;
      const x0 = c.x + pad + (bl.li ? (bl.depth + 1) * indent : 0);
      const lines = wrap(bl.runs, c.x + c.w - pad - x0, m);
      if (bl.li) ops.push({ t: 'text', x: x0 - indent * 0.75, y: y + f * 1.03, size: f, cls: 'body', runs: [{ s: bl.depth ? '◦' : '•', b: false, x: 0 }] });
      for (const l of lines) { ops.push({ t: 'text', x: x0, y: y + f * 1.03, size: f, cls: 'body', runs: l }); y += lh; }
    }
  }
  return y + pad - (c.y + c.h); // 양수 = 넘침, 음수 = 남은 여유
}

/**
 * 이 페이지(root 안 .desk-paper 챕터)의 청사진: 프로젝트 파일(slug, lang)이 있고 칸 챕터에 본문이 있으면 칸 + 표제란(마지막 칸),
 * 없으면 표제란만(오른쪽 아래 기본 자리). 글꼴이 로드된 뒤에 부른다(줄바꿈이 폭을 재므로)
 */
export function buildArt(root: ParentNode, slug: string, lang: string, rows: [string, string][]): BlueprintArt {
  const ops: Op[] = [];
  grid(ops);
  const layout: BpLayout | undefined = BLUEPRINTS[slug]?.[lang === 'ko' ? 'ko' : 'en'];
  const ch = (num: string) => root.querySelector(`.desk-paper .chapter[data-num="${num}"]:not([data-todo])`);
  const usable = layout && layout.cells.every((c) => ch(c.num));
  const stops: Stop[] = [];
  const overflow: BlueprintArt['overflow'] = [];
  if (layout && usable) {
    const parts = new Map<string, number>();
    for (const c of layout.cells) {
      const { title, tops } = chapterBlocks(ch(c.num)!);
      const part = parts.get(c.num) ?? 0;
      parts.set(c.num, part + 1);
      const split = layout.split?.[c.num];
      const mine = split === undefined ? tops : part === 0 ? tops.slice(0, split) : tops.slice(split);
      const over = cellOps(ops, c, title, mine);
      overflow.push({ num: c.num, part, over: Math.round(over * 10) / 10 });
      stops.push({ num: c.num, rect: c, zoom: c.zoom ?? 1 });
    }
    const t = layout.title;
    const over = titleBlock(ops, t, rows, t.scale ?? 1);
    overflow.push({ num: 'title', part: 0, over: Math.round(over * 10) / 10 });
    stops.push({ num: null, rect: t, zoom: t.zoom ?? 1 });
  } else {
    const w = B.titleBlock.w;
    const h = B.titleBlock.rowH * rows.length;
    titleBlock(ops, { x: BP_U - B.inset - w, y: BP_H - B.inset - h, w, h }, rows, 1);
  }
  return { ops, stops, overflow };
}

/** 그리기 전에 쓸 글꼴(모노·본문, 굵기 400·600)을 이 글자들로 로드한다(Pretendard는 유니코드 범위로 나뉘어 있어 글자를 넘긴다) */
export async function loadArtFonts(text: string) {
  const f = fam();
  const sample = text.slice(0, 4000) || 'A';
  await Promise.all(['body', 'text', 'label'].flatMap((cls) => [false, true].map((b) => document.fonts.load(fontOf(cls as TextCls, b, 12, f), sample).catch(() => []))));
}

// ---- 출력 ----
const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
};
const pathD = (d: [number, number][][]) => d.map((seg) => seg.map(([x, y], i) => `${i ? 'L' : 'M'}${+x.toFixed(2)} ${+y.toFixed(2)}`).join('')).join('');

/** 읽기 오버레이 SVG(aria-hidden: 같은 글은 페이지 챕터에 있다) */
export function artSvg(art: BlueprintArt): SVGSVGElement {
  const svg = el('svg', { viewBox: `0 0 ${BP_U} ${BP_H}`, class: 'bp-svg', 'aria-hidden': 'true' });
  for (const o of art.ops) {
    if (o.t === 'rect') svg.append(el('rect', { x: o.x, y: o.y, width: o.w, height: o.h, class: `bp-${o.cls}` }));
    else if (o.t === 'path') svg.append(el('path', { d: pathD(o.d), class: `bp-${o.cls}` }));
    else {
      const t = el('text', { x: +o.x.toFixed(2), y: +o.y.toFixed(2), 'font-size': o.size, class: `bp-${o.cls}` });
      for (const r of o.runs) {
        const s = el('tspan', { x: +(o.x + r.x).toFixed(2) });
        if (r.b) s.setAttribute('font-weight', '600');
        s.textContent = r.s;
        t.append(s);
      }
      svg.append(t);
    }
  }
  return svg;
}

/** 책상 위 3D 질감: canvas 2D에 같은 명령을 그린다(scale = canvas px / SVG 단위). 바탕(bg)은 3D 질감의 결을 살리려고 건너뛴다 */
export function drawArt(x: CanvasRenderingContext2D, art: BlueprintArt, scale: number, colors: Record<'ink' | 'ink2' | 'line' | 'grid' | 'gridMajor', string>) {
  const stroke: Record<Cls, string> = { 'grid-minor': colors.grid, 'grid-major': colors.gridMajor, frame: colors.line, box: colors.line, rule: colors.line };
  const f = fam();
  x.save();
  x.scale(scale, scale);
  x.textBaseline = 'alphabetic';
  for (const o of art.ops) {
    if (o.t === 'rect') {
      if (o.cls === 'bg') continue;
      x.strokeStyle = stroke[o.cls];
      x.lineWidth = STROKE[o.cls];
      x.strokeRect(o.x, o.y, o.w, o.h);
    } else if (o.t === 'path') {
      x.strokeStyle = stroke[o.cls];
      x.lineWidth = STROKE[o.cls];
      x.beginPath();
      for (const seg of o.d) seg.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
      x.stroke();
    } else {
      x.fillStyle = o.cls === 'label' ? colors.ink2 : colors.ink;
      for (const r of o.runs) { x.font = fontOf(o.cls, r.b, o.size, f); x.fillText(r.s, o.x + r.x, o.y); }
    }
  }
  x.restore();
}
