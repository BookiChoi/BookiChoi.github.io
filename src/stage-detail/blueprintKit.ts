// 청사진 그리기 어휘(three 없음): 그리기 명령(Op) 목록을 쌓는 Kit. 같은 목록을 blueprint.ts가 SVG(읽기)와 canvas 2D(책상 질감)로 그린다.
// 좌표는 SVG 단위(폭 BP_U, 높이 BP_H). 색은 상세 전용 청사진 잉크(detail.css --bp-*), 글꼴은 사이트 모노(JetBrains)·본문(Pretendard).
// 글 크기는 MIN_TEXT(시트 폭의 1.62%) 아래로 쓰지 않는다(어기면 warn에 남는다)
import { DESK } from './desk.config';

const B = DESK.blueprint;
export const BP_U = B.unit;
export const BP_H = Math.round((B.unit * DESK.desk3d.sheets.blueprint.d) / DESK.desk3d.sheets.blueprint.w);
/** 가장 작은 글자(SVG 단위): 시안의 11/680 = 폭의 1.62% */
export const MIN_TEXT = 16.2;

/** 잉크 = detail.css 변수(ink --bp-ink, ink2 --bp-ink-2, line --bp-line, grid --bp-grid, gridMajor --bp-grid-major, bg --bp-bg) */
export type Ink = 'ink' | 'ink2' | 'line' | 'grid' | 'gridMajor' | 'bg';
export type Pt = [number, number];
export interface Stroke { ink: Ink; w: number; dash?: number[]; a?: number; cap?: 'butt' | 'round' }
export interface Fill { ink: Ink; a?: number }
export type Font = 'mono' | 'body';
export type Weight = 400 | 600 | 700;
export interface Seg { s: string; w: Weight; x: number }
export type Op =
  /** 선·도형: d = 부분 경로들(각각 점 목록). close면 닫는다. draw면 탭을 열 때 선이 그려지는 애니메이션(SVG만, reduced-motion이면 없음) */
  | { t: 'path'; d: Pt[][]; st?: Stroke; fill?: Fill; close?: boolean; draw?: boolean; sheet?: boolean }
  /** 글 한 줄: x = 왼쪽 끝(정렬은 Kit이 미리 계산), y = 기준선 */
  | { t: 'text'; x: number; y: number; size: number; font: Font; ink: Ink; a?: number; segs: Seg[] };
/** 글 상자(검사용): 줄마다 */
export interface Box { x: number; y: number; w: number; h: number; s: string }
/** 카드·상자 테두리(검사용: 안쪽 글은 테두리에서 PAD_MIN 이상 떨어져야 한다) */
export interface Frame { x: number; y: number; w: number; h: number; name: string }
/** 카드·상자 안쪽 여백 최소값(SVG 단위) */
export const PAD_MIN = 8;

export const fam = () => {
  const cs = getComputedStyle(document.documentElement);
  return { mono: cs.getPropertyValue('--font-mono').trim() || 'monospace', body: cs.getPropertyValue('--font-body').trim() || 'sans-serif' };
};
export const fontCss = (font: Font, w: Weight, size: number, f = fam()) => `${w} ${size}px ${font === 'body' ? f.body : f.mono}`;
let mctx: CanvasRenderingContext2D | null = null;
/** 글 폭(SVG 단위). 작은 크기의 반올림을 피하려고 10배로 재서 나눈다 */
export function measure(s: string, font: Font, w: Weight, size: number) {
  mctx ??= document.createElement('canvas').getContext('2d');
  mctx!.font = fontCss(font, w, size * 10);
  return mctx!.measureText(s).width / 10;
}

/** 글 조각: 문자열이거나 [문자열, 굵기] 목록(굵게 섞기) */
export type Rich = string | [string, Weight][];
export interface TextOpt { size: number; font?: Font; w?: Weight; ink?: Ink; a?: number; anchor?: 'start' | 'middle' | 'end'; maxW?: number; lh?: number }

export class Kit {
  ops: Op[] = [];
  boxes: Box[] = [];
  frames: Frame[] = [];
  warn: string[] = [];
  constructor(public lang: 'en' | 'ko') {}
  /** 언어별 문자열 고르기 */
  L<T>(v: { en: T; ko: T }): T { return v[this.lang]; }

  /** sheet: 시트 전체 바탕(책상 질감에서는 3D 결을 살리려고 건너뛴다) */
  path(d: Pt[][], st?: Stroke, fill?: Fill, o: { close?: boolean; draw?: boolean; sheet?: boolean } = {}) { this.ops.push({ t: 'path', d, st, fill, ...o }); }
  line(pts: Pt[], st: Stroke, draw = false) { this.path([pts], st, undefined, { draw }); }
  rect(x: number, y: number, w: number, h: number, st?: Stroke, fill?: Fill) { this.path([[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]], st, fill, { close: true }); }
  circle(cx: number, cy: number, r: number, st?: Stroke, fill?: Fill) {
    const n = Math.max(16, Math.round(r * 2));
    this.path([Array.from({ length: n }, (_, i): Pt => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)])], st, fill, { close: true });
  }
  /** 사각형 안 45° 빗금(사각형으로 잘라 낸 선분) */
  hatch(x: number, y: number, w: number, h: number, gap: number, st: Stroke) {
    const segs: Pt[][] = [];
    for (let c = gap; c < w + h; c += gap) {
      const a: Pt = [x + Math.max(0, c - h), y + Math.min(h, c)];
      const b: Pt = [x + Math.min(w, c), y + Math.max(0, c - w)];
      segs.push([a, b]);
    }
    this.path(segs, st);
  }
  /** 글 뒤 바탕 판(시트 색): 선 위에 얹는 라벨이 읽히게 */
  plate(x: number, y: number, w: number, h: number) { this.rect(x, y, w, h, undefined, { ink: 'bg', a: 0.92 }); }
  /** 화살표(선 + 끝 머리) */
  arrow(a: Pt, b: Pt, st: Stroke, head = 9, draw = false) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const h1: Pt = [b[0] - head * Math.cos(ang - 0.45), b[1] - head * Math.sin(ang - 0.45)];
    const h2: Pt = [b[0] - head * Math.cos(ang + 0.45), b[1] - head * Math.sin(ang + 0.45)];
    this.path([[a, b], [h1, b, h2]], st, undefined, { draw });
  }
  /** 치수선: a→b 사이 선 + 양끝 짧은 수직 눈금(사선 틱) + 가운데 라벨(선 옆) */
  dim(a: Pt, b: Pt, st: Stroke, tick = 7) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const t = (p: Pt): Pt[] => [[p[0] + nx * tick, p[1] + ny * tick], [p[0] - nx * tick, p[1] - ny * tick]];
    const sl = (p: Pt): Pt[] => [[p[0] - 5, p[1] + 5], [p[0] + 5, p[1] - 5]]; // 건축 도면식 사선 틱
    this.path([[a, b], t(a), t(b), sl(a), sl(b)], st);
  }
  /** 대괄호: x 위치에 세로 [ 또는 ] (side 1 = 오른쪽으로 열림) */
  bracket(x: number, y0: number, y1: number, side: 1 | -1, st: Stroke, arm = 12) {
    this.path([[[x + side * arm, y0], [x, y0], [x, y1], [x + side * arm, y1]]], st);
  }
  /** 카드(안쪽 여백 검사 대상): 테두리 선 또는 네 귀퉁이 꺾쇠(corner). 이름은 검사 보고용 */
  card(x: number, y: number, w: number, h: number, st: Stroke, name: string, o: { corner?: boolean; fill?: Fill } = {}) {
    if (o.corner) this.corners(x, y, w, h, st); else this.rect(x, y, w, h, st, o.fill);
    this.frames.push({ x, y, w, h, name });
  }
  /** 도면 칸 모서리 표시(네 귀퉁이 꺾쇠) */
  corners(x: number, y: number, w: number, h: number, st: Stroke, k = 14) {
    this.path([
      [[x, y + k], [x, y], [x + k, y]], [[x + w - k, y], [x + w, y], [x + w, y + k]],
      [[x + w, y + h - k], [x + w, y + h], [x + w - k, y + h]], [[x + k, y + h], [x, y + h], [x, y + h - k]],
    ], st);
  }

  /** 글. maxW가 있으면 공백에서 줄바꿈(한 단어가 넘치면 글자 단위). 돌려주는 값: 마지막 줄 다음 기준선 y, 가장 긴 줄 폭, 줄 수 */
  text(x: number, y: number, rich: Rich, o: TextOpt): { y: number; w: number; lines: number } {
    const font = o.font ?? 'body';
    const base = o.w ?? 400;
    if (o.size < MIN_TEXT - 1e-6) this.warn.push(`text < MIN_TEXT (${o.size}): ${typeof rich === 'string' ? rich : rich.map((r) => r[0]).join('')}`);
    const parts: [string, Weight][] = typeof rich === 'string' ? [[rich, base]] : rich;
    const m = (s: string, w: Weight) => measure(s, font, w, o.size);
    const lines = o.maxW ? wrap(parts, o.maxW, m) : [joinSegs(parts, m)];
    const lh = o.lh ?? o.size * 1.3;
    let maxw = 0;
    lines.forEach((segs, i) => {
      const lw = segs.length ? segs[segs.length - 1].x + m(segs[segs.length - 1].s, segs[segs.length - 1].w) : 0;
      maxw = Math.max(maxw, lw);
      const lx = o.anchor === 'middle' ? x - lw / 2 : o.anchor === 'end' ? x - lw : x;
      const ly = y + i * lh;
      this.ops.push({ t: 'text', x: lx, y: ly, size: o.size, font, ink: o.ink ?? 'ink', a: o.a, segs });
      this.boxes.push({ x: lx, y: ly - o.size * 0.78, w: lw, h: o.size * 1.0, s: segs.map((g) => g.s).join('') });
    });
    return { y: y + lines.length * lh, w: maxw, lines: lines.length };
  }
  /** 모노 라벨(도면 주기): 대문자 그대로 */
  label(x: number, y: number, s: string, o: Partial<TextOpt> = {}) { return this.text(x, y, s, { size: MIN_TEXT, font: 'mono', w: 600, ink: 'ink2', ...o }); }
  /** 글머리 목록: 항목마다 표시(bullet 또는 빈 네모)와 들여 쓴 글 */
  list(x: number, y: number, items: Rich[], o: TextOpt & { mark?: 'dot' | 'box' | 'dash'; gap?: number }) {
    const ind = o.size * 1.15;
    let cy = y;
    for (const it of items) {
      if (o.mark === 'box') this.rect(x, cy - o.size * 0.72, o.size * 0.7, o.size * 0.7, { ink: 'ink2', w: 1.3 });
      else if (o.mark === 'dash') this.line([[x, cy - o.size * 0.32], [x + o.size * 0.55, cy - o.size * 0.32]], { ink: 'ink2', w: 1.3 });
      else this.circle(x + o.size * 0.25, cy - o.size * 0.33, o.size * 0.13, undefined, { ink: 'ink2' });
      const r = this.text(x + ind, cy, it, { ...o, maxW: o.maxW ? o.maxW - ind : undefined });
      cy = r.y + (o.gap ?? o.size * 0.35);
    }
    return cy;
  }
}

function joinSegs(parts: [string, Weight][], m: (s: string, w: Weight) => number): Seg[] {
  let x = 0;
  return parts.map(([s, w]) => { const g = { s, w, x }; x += m(s, w); return g; });
}
/** 공백에서만 끊고, 한 단어가 폭보다 길면 글자 단위로. 같은 굵기 조각은 합친다 */
function wrap(parts: [string, Weight][], maxW: number, m: (s: string, w: Weight) => number): Seg[][] {
  const lines: Seg[][] = [];
  let line: Seg[] = [];
  let x = 0;
  let space: Weight | null = null;
  const put = (s: string, w: Weight) => {
    const last = line[line.length - 1];
    if (last && last.w === w) last.s += s; else line.push({ s, w, x });
    x += m(s, w);
  };
  const flush = () => { lines.push(line); line = []; x = 0; space = null; };
  for (const [s, w] of parts) {
    for (const tok of s.split(/( |\n)/)) {
      if (!tok) continue;
      if (tok === '\n') { flush(); continue; }
      if (tok === ' ') { if (x > 0) space = w; continue; }
      const sw = space !== null ? m(' ', space) : 0;
      const tw = m(tok, w);
      if (x > 0 && x + sw + tw > maxW) flush();
      if (space !== null && x > 0) put(' ', space);
      space = null;
      if (tw <= maxW) { put(tok, w); continue; }
      for (const ch of tok) { if (x > 0 && x + m(ch, w) > maxW) flush(); put(ch, w); }
    }
  }
  if (line.length) lines.push(line);
  for (const l of lines) { let ax = 0; for (const g of l) { g.x = ax; ax += m(g.s, g.w); } }
  return lines;
}
