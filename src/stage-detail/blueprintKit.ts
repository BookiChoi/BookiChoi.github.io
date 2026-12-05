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
/** c: CSS 색으로 직접 칠한다(없으면 ink 이름의 색). 종이 그림의 강조색용(paperArt.ts가 읽는다, 청사진 그리기는 쓰지 않는다) */
export interface Stroke { ink: Ink; w: number; dash?: number[]; a?: number; cap?: 'butt' | 'round'; c?: string }
export interface Fill { ink: Ink; a?: number; c?: string }
/** display = 제목 서체(Instrument Serif 이탤릭 400, 굵기는 무시한다): 종이의 영어 질문 문장에만 */
export type Font = 'mono' | 'body' | 'display';
export type Weight = 400 | 600 | 700;
/** 조각별 꾸밈(없으면 줄의 잉크 그대로): c = CSS 색, u = 밑줄(종이 글의 링크), z = 크기 배율(인라인 강조 1.3), hl = 형광펜 밑줄(Kit.hl의 색으로 글 뒤에 깐다) */
export interface SegStyle { c?: string; u?: boolean; z?: number; hl?: boolean; /** 영역 참조(링크 주소): 배치 뒤 이 조각의 사각형을 쪽의 영역으로 모은다 */ r?: string }
export interface Seg extends SegStyle { s: string; w: Weight; x: number }
export type Op =
  /** 선·도형: d = 부분 경로들(각각 점 목록). close면 닫는다. draw면 탭을 열 때 선이 그려지는 애니메이션(SVG만, reduced-motion이면 없음). draw가 숫자면 그 단계만큼 늦게 시작한다(1, 2, 3 …: 순서대로 그리기) */
  | { t: 'path'; d: Pt[][]; st?: Stroke; fill?: Fill; close?: boolean; draw?: boolean | number; sheet?: boolean }
  /** 글 한 줄: x = 왼쪽 끝(정렬은 Kit이 미리 계산), y = 기준선 */
  | { t: 'text'; x: number; y: number; size: number; font: Font; ink: Ink; a?: number; segs: Seg[]; /** 탭을 열 때 숫자가 0에서 올라간다(SVG만). 숫자면 그 단계만큼 늦게 */ count?: boolean | number };
/** 글 상자(검사용): 줄마다 */
export interface Box { x: number; y: number; w: number; h: number; s: string }
/** 카드·상자 테두리(검사용: 안쪽 글은 테두리에서 PAD_MIN 이상 떨어져야 한다) */
export interface Frame { x: number; y: number; w: number; h: number; name: string }
/** 카드·상자 안쪽 여백 최소값(SVG 단위) */
export const PAD_MIN = 8;

export const fam = () => {
  const cs = getComputedStyle(document.documentElement);
  return { mono: cs.getPropertyValue('--font-mono').trim() || 'monospace', body: cs.getPropertyValue('--font-body').trim() || 'sans-serif', display: cs.getPropertyValue('--font-display').trim() || 'serif' };
};
export const fontCss = (font: Font, w: Weight, size: number, f = fam()) => (font === 'display' ? `italic 400 ${size}px ${f.display}` : `${w} ${size}px ${font === 'body' ? f.body : f.mono}`);
let mctx: CanvasRenderingContext2D | null = null;
/** 글 폭(SVG 단위). 작은 크기의 반올림을 피하려고 10배로 재서 나눈다 */
/** k: 재는 배율(기본 10배로 재서 나눈다. 종이 글은 1 = 실제 크기: 브라우저 줄바꿈과 같은 폭이 나오게) */
export function measure(s: string, font: Font, w: Weight, size: number, k = 10) {
  mctx ??= document.createElement('canvas').getContext('2d');
  mctx!.font = fontCss(font, w, size * k);
  return mctx!.measureText(s).width / k;
}

/** 글 조각: 문자열이거나 [문자열, 굵기] 목록(굵게 섞기) */
export type Rich = string | [string, Weight, SegStyle?][];
/** 인라인 강조의 크기 배율(본문 글자 대비) */
export const EMPH = 1.3;
/** 인라인 강조 조각의 굵기·꾸밈: 숫자가 들어 있으면 700, 말이면 600. 1.3배 + 형광펜 밑줄 */
export const emphSeg = (s: string): [string, Weight, SegStyle] => [s, /\d/.test(s) ? 700 : 600, { z: EMPH, hl: true }];
/** 문자열 안의 `^^…^^`를 강조 조각으로 나눈다(표기가 없으면 그대로 한 조각) */
export const emph = (s: string, base: Weight, st?: SegStyle): [string, Weight, SegStyle?][] => (s.includes('^^') ? s.split('^^').map((t, i): [string, Weight, SegStyle?] => (i % 2 ? emphSeg(t) : [t, base, st])).filter(([t]) => t) : [[s, base, st]]);
export interface TextOpt { size: number; font?: Font; w?: Weight; ink?: Ink; a?: number; anchor?: 'start' | 'middle' | 'end'; maxW?: number; lh?: number; /** 줄바꿈: 하이픈·슬래시·en dash 뒤에서도 끊는다(브라우저 줄바꿈과 맞추기, 종이 글) */ soft?: boolean; /** 숫자 올라감(청사진 읽기 화면): true = 바로, 숫자 = 그 단계만큼 늦게. 큰 순수 숫자에만, 왼쪽 맞춤 글에 쓴다 */ count?: boolean | number }

export class Kit {
  ops: Op[] = [];
  boxes: Box[] = [];
  frames: Frame[] = [];
  warn: string[] = [];
  /** minText: 이보다 작은 글은 warn에 남긴다(청사진 기준 MIN_TEXT, 종이 글은 0으로 끈다). measureK: 글 폭을 재는 배율(measure) */
  constructor(public lang: 'en' | 'ko', private minText = MIN_TEXT, private measureK = 10) {}
  /** 형광펜 밑줄(SegStyle.hl)의 모양: 청사진은 잉크색 굵은 선이 한 번 그어지고(draw), 종이는 paperText가 프로젝트 강조색 채움으로 바꾼다. null이면 그리지 않는다 */
  hl: { ink: Ink; c?: string; a: number; draw?: boolean } | null = { ink: 'ink', a: 0.3, draw: true };
  /** 언어별 문자열 고르기 */
  L<T>(v: { en: T; ko: T }): T { return v[this.lang]; }

  /** sheet: 시트 전체 바탕(책상 질감에서는 3D 결을 살리려고 건너뛴다) */
  path(d: Pt[][], st?: Stroke, fill?: Fill, o: { close?: boolean; draw?: boolean | number; sheet?: boolean } = {}) { this.ops.push({ t: 'path', d, st, fill, ...o }); }
  line(pts: Pt[], st: Stroke, draw: boolean | number = false) { this.path([pts], st, undefined, { draw }); }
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
  arrow(a: Pt, b: Pt, st: Stroke, head = 9, draw: boolean | number = false) {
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
    if (o.size < this.minText - 1e-6) this.warn.push(`text < MIN_TEXT (${o.size}): ${typeof rich === 'string' ? rich : rich.map((r) => r[0]).join('')}`);
    const parts: [string, Weight, SegStyle?][] = typeof rich === 'string' ? emph(rich, base) : rich.flatMap(([s, w, st]) => emph(s, w, st));
    const m = (s: string, w: Weight, z = 1) => measure(s, font, w, o.size * z, this.measureK);
    const lines = o.maxW ? (o.soft ? wrapSoft : wrap)(parts, o.maxW, m) : [joinSegs(parts, m)];
    const lh = o.lh ?? o.size * 1.3;
    let maxw = 0;
    lines.forEach((segs, i) => {
      const lw = segs.length ? segs[segs.length - 1].x + m(segs[segs.length - 1].s, segs[segs.length - 1].w, segs[segs.length - 1].z) : 0;
      maxw = Math.max(maxw, lw);
      const lx = o.anchor === 'middle' ? x - lw / 2 : o.anchor === 'end' ? x - lw : x;
      const ly = y + i * lh;
      // 형광펜: 강조 조각 아래 절반 높이(글보다 먼저 그려 글 뒤에 깔린다)
      if (this.hl) for (const g of segs) if (g.hl) {
        const gw = m(g.s, g.w, g.z);
        const gs = o.size * (g.z ?? 1);
        if (this.hl.draw) this.line([[lx + g.x, ly - gs * 0.1], [lx + g.x + gw, ly - gs * 0.1]], { ink: this.hl.ink, w: gs * 0.5, a: this.hl.a, c: this.hl.c }, true);
        else this.rect(lx + g.x, ly - gs * 0.36, gw, gs * 0.5, undefined, { ink: this.hl.ink, c: this.hl.c, a: this.hl.a });
      }
      this.ops.push({ t: 'text', x: lx, y: ly, size: o.size, font, ink: o.ink ?? 'ink', a: o.a, segs, ...(o.count ? { count: o.count } : {}) });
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

type M = (s: string, w: Weight, z?: number) => number;
function joinSegs(parts: [string, Weight, SegStyle?][], m: M): Seg[] {
  let x = 0;
  return parts.map(([s, w, st]) => { const g = { s, w, x, ...st }; x += m(s, w, st?.z); return g; });
}
/** 공백에서만 끊고, 한 단어가 폭보다 길면 글자 단위로. 같은 굵기·꾸밈 조각은 합친다 */
function wrap(parts: [string, Weight, SegStyle?][], maxW: number, m: M): Seg[][] {
  const lines: Seg[][] = [];
  let line: Seg[] = [];
  let x = 0;
  let space: Weight | null = null;
  const put = (s: string, w: Weight, st?: SegStyle) => {
    const last = line[line.length - 1];
    if (last && last.w === w && last.c === st?.c && last.u === st?.u && last.z === st?.z && last.hl === st?.hl) last.s += s; else line.push({ s, w, x, ...st });
    x += m(s, w, st?.z);
  };
  const flush = () => { lines.push(line); line = []; x = 0; space = null; };
  for (const [s, w, st] of parts) {
    for (const tok of s.split(/( |\n)/)) {
      if (!tok) continue;
      if (tok === '\n') { flush(); continue; }
      if (tok === ' ') { if (x > 0) space = w; continue; }
      const sw = space !== null ? m(' ', space) : 0;
      const tw = m(tok, w, st?.z);
      if (x > 0 && x + sw + tw > maxW) flush();
      if (space !== null && x > 0) put(' ', space);
      space = null;
      if (tw <= maxW) { put(tok, w, st); continue; }
      for (const ch of tok) { if (x > 0 && x + m(ch, w, st?.z) > maxW) flush(); put(ch, w, st); }
    }
  }
  if (line.length) lines.push(line);
  for (const l of lines) { let ax = 0; for (const g of l) { g.x = ax; ax += m(g.s, g.w, g.z); } }
  return lines;
}

/**
 * 낱말 안에서도 끊을 수 있는 자리(브라우저 줄바꿈 근사, 읽기 화면 HTML과 대조해 맞춘 규칙): 하이픈·슬래시·en dash 뒤에 글자가 올 때("non-|commercial", "https://|www"),
 * 한글·한자 뒤의 여는 괄호 앞("24개|(0.48%)"), 닫는 괄호·퍼센트 뒤의 한글 앞("3.46)|입니다", "3.08%|에서"), 한글과 화살표·물결표 사이("상반기→|하반기", "상반기|~2026년")
 */
const SOFT = /(?<=[-/–])(?=\p{L})|(?<=[\p{sc=Hangul}\p{sc=Han}])(?=[([→~])|(?<=[)\]→~%])(?=[\p{sc=Hangul}\p{sc=Han}])/u;
/**
 * 종이 글 줄바꿈(TextOpt.soft): 브라우저처럼 낱말 단위(공백 사이의 글은 굵기·링크 조각이 바뀌어도 한 낱말: "<a>H2 2023</a>," 의 쉼표가 줄 머리로 떨어지지 않는다),
 * 낱말 안은 SOFT 자리에서만 더 끊고, 그래도 폭보다 긴 덩이는 글자 단위로
 */
/** 브라우저는 글 폭을 1/64 px 단위로 잘라 더해서 canvas 측정보다 줄이 0.1 px 안쪽으로 좁게 나온다(꽉 찬 줄에서만 차이): 그만큼은 넘쳐도 같은 줄로 본다 */
const SOFT_EPS = 0.04;
function wrapSoft(parts: [string, Weight, SegStyle?][], maxW: number, m: M): Seg[][] {
  type Frag = { s: string; w: Weight; st?: SegStyle };
  // 1) 낱말 = 공백 사이의 조각들. sp = 낱말 앞 공백(그 공백이 든 조각의 굵기·꾸밈), br = 낱말 앞 강제 줄 끝
  const words: { frags: Frag[]; sp: Frag | null; br: boolean }[] = [];
  let cur: Frag[] | null = null;
  let sp: Frag | null = null;
  let br = false;
  for (const [s, w, st] of parts) {
    for (const tok of s.split(/( |\n)/)) {
      if (!tok) continue;
      if (tok === '\n') { cur = null; sp = null; br = true; continue; }
      if (tok === ' ') { cur = null; sp = { s: ' ', w, st }; continue; }
      if (!cur) { cur = []; words.push({ frags: cur, sp, br }); sp = null; br = false; }
      cur.push({ s: tok, w, st });
    }
  }
  const lines: Seg[][] = [];
  let line: Seg[] = [];
  let x = 0;
  const put = (f: Frag) => {
    const last = line[line.length - 1];
    if (last && last.w === f.w && last.c === f.st?.c && last.u === f.st?.u && last.r === f.st?.r && last.z === f.st?.z && last.hl === f.st?.hl) last.s += f.s; else line.push({ s: f.s, w: f.w, x, ...f.st });
    x += m(f.s, f.w, f.st?.z);
  };
  const flush = () => { lines.push(line); line = []; x = 0; };
  for (const word of words) {
    if (word.br) flush();
    // 2) 낱말을 SOFT 자리에서 덩이로: 낱말 전체 글에서 자리를 찾아 조각을 나눈다
    const whole = word.frags.map((f) => f.s).join('');
    const cuts = new Set<number>();
    let at = 0;
    for (const piece of whole.split(SOFT)) { at += piece.length; cuts.add(at); }
    const units: Frag[][] = [[]];
    let pos = 0;
    for (const f of word.frags) {
      let from = 0;
      for (let i = 1; i <= f.s.length; i++) {
        if (i < f.s.length && !cuts.has(pos + i)) continue;
        units[units.length - 1].push({ s: f.s.slice(from, i), w: f.w, st: f.st });
        from = i;
        if (cuts.has(pos + i) && pos + i < whole.length) units.push([]);
      }
      pos += f.s.length;
    }
    // 3) 배치
    units.forEach((unit, ui) => {
      const sw = ui === 0 && word.sp && x > 0 ? m(' ', word.sp.w) : 0;
      const uw = runsWidth(unit, m);
      if (x > 0 && x + sw + uw > maxW + SOFT_EPS) flush();
      else if (sw) put(word.sp!);
      if (uw <= maxW) { unit.forEach(put); return; }
      for (const f of unit) for (const ch of f.s) { if (x > 0 && x + m(ch, f.w, f.st?.z) > maxW) flush(); put({ s: ch, w: f.w, st: f.st }); }
    });
  }
  if (line.length) lines.push(line);
  // 조각 x: 같은 굵기로 이어진 조각들(글과 링크)은 브라우저가 한 덩이로 shaping하므로(경계의 커닝 포함) 앞 글 전체의 폭으로 자리를 잡는다
  for (const l of lines) {
    let ax = 0;
    for (let i = 0; i < l.length; ) {
      let j = i;
      let run = '';
      while (j < l.length && l[j].w === l[i].w && l[j].z === l[i].z) { l[j].x = ax + (run ? m(run, l[i].w, l[i].z) : 0); run += l[j].s; j++; }
      ax += m(run, l[i].w, l[i].z);
      i = j;
    }
  }
  return lines;
}
/** 조각들의 폭: 같은 굵기로 이어진 조각은 이어 붙여 한 번에 잰다(경계의 커닝 포함) */
function runsWidth(frags: { s: string; w: Weight; st?: SegStyle }[], m: M) {
  let total = 0;
  for (let i = 0; i < frags.length; ) {
    let j = i;
    let run = '';
    while (j < frags.length && frags[j].w === frags[i].w && frags[j].st?.z === frags[i].st?.z) run += frags[j++].s;
    total += m(run, frags[i].w, frags[i].st?.z);
    i = j;
  }
  return total;
}

// ---- 숫자 올라감(읽기 화면 SVG). CSS(detail.css .bp-count)가 시작 시점·길이·지연과 reduced-motion을 맡고, 여기서는 그 animationstart에 맞춰 글만 바꾼다.
// 끝나거나 취소되거나 DOM에서 빠지면 목표 문자열을 그대로 되돌린다. 규칙이 없는 환경(reduced-motion)에서는 이벤트가 오지 않아 처음부터 목표값이다 ----
const NUM = /[−-]?\d[\d,]*(?:\.\d+)?/g;
/** 숫자 토큰 하나를 진행률 u(0~1)만큼: 소수 자릿수·쉼표·부호 모양은 목표와 같게 */
const countTok = (tok: string, u: number) => {
  const neg = /^[−-]/.test(tok);
  const body = neg ? tok.slice(1) : tok;
  const dec = (body.split('.')[1] ?? '').length;
  const [int, frac] = (Number(body.replace(/,/g, '')) * u).toFixed(dec).split('.');
  return (neg ? tok[0] : '') + (body.includes(',') ? Number(int).toLocaleString('en-US') : int) + (frac ? `.${frac}` : '');
};
export function countUp(svg: SVGSVGElement) {
  const goals = new WeakMap<Element, string[]>();
  const runs = new WeakMap<Element, number>();
  const finish = (el: Element) => { runs.set(el, (runs.get(el) ?? 0) + 1); const g = goals.get(el); if (g) el.querySelectorAll('tspan').forEach((s, i) => { s.textContent = g[i]; }); };
  svg.addEventListener('animationstart', (e) => {
    const el = e.target as Element;
    if (e.animationName !== 'bp-count') return;
    const spans = [...el.querySelectorAll('tspan')];
    if (!goals.has(el)) goals.set(el, spans.map((s) => s.textContent ?? ''));
    const goal = goals.get(el)!;
    const run = (runs.get(el) ?? 0) + 1;
    runs.set(el, run);
    const ms = (parseFloat(getComputedStyle(el).animationDuration) || 0.9) * 1000;
    const t0 = performance.now();
    const tick = (now: number) => {
      if (runs.get(el) !== run) return;
      const u = Math.max(0, Math.min(1, (now - t0) / ms)); // rAF 시각이 t0보다 이를 수 있다(음수 방지)
      if (u >= 1 || !el.isConnected) return finish(el);
      const eased = 1 - (1 - u) ** 3;
      spans.forEach((s, i) => { s.textContent = goal[i].replace(NUM, (tok) => countTok(tok, eased)); });
      requestAnimationFrame(tick);
    };
    tick(t0); // 같은 프레임에 0으로: 목표값이 한 번도 비치지 않게(지연 동안은 CSS가 투명하게 둔다)
  });
  for (const type of ['animationend', 'animationcancel'] as const) svg.addEventListener(type, (e) => { if (e.animationName === 'bp-count') finish(e.target as Element); });
}
