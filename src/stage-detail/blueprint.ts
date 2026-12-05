// 청사진 그림: 격자 + 테두리 + (프로젝트별 탭 그림) + 표제란을 그리기 명령(blueprintKit Op) 목록으로 만들고, 같은 목록을
// SVG(읽기 오버레이, 선명)와 canvas 2D(책상 위 3D 질감)로 그린다(소스는 명령 목록 하나, 페이지 웹폰트를 그대로 쓴다).
// 탭 그림이 있는 프로젝트(blueprints/<slug>/)는 위쪽에 탭 띠를 그리고 고른 탭의 그림을, 없는 프로젝트는 예전 그대로 표제란만(오른쪽 아래).
// 색·선 굵기는 detail.css의 청사진 변수(--bp-*). 예외 하나: 프로젝트가 강조색(BpProject.accent)을 주면 고른 탭 선과 이름표 테두리만 그 색으로 그린다(도형의 직접 색 c)
import { BLUEPRINTS } from './blueprints';
import { BP_H, BP_U, countUp, fam, fontCss, Kit, MIN_TEXT, type Box, type Frame, type Ink, type Op, type Pt } from './blueprintKit';
import { DESK } from './desk.config';

export { BP_H, BP_U };
const B = DESK.blueprint;
const NS = 'http://www.w3.org/2000/svg';

export interface ZoneRect { x: number; y: number; w: number; h: number }
export interface BlueprintArt {
  ops: Op[];
  /** 글 줄 상자(겹침·잘림 검사용) */
  boxes: Box[];
  /** MIN_TEXT보다 작은 글 등 그리기 경고(0이어야 함, 탭 없는 기본 청사진은 검사 안 함) */
  warn: string[];
  /** 시트에 그린 탭 띠(탭 있는 프로젝트만): 탭마다 이름·사각형(SVG 단위). tab = 지금 탭 */
  tabs: { label: string; rect: ZoneRect }[];
  tab: number;
  /** 표제란(기본 청사진) 또는 이름표(탭 청사진) 사각형(검사용: 탭 그림이 이 안에 들어오면 안 된다) */
  title: ZoneRect;
  /** 카드·상자 테두리(검사용: 안쪽 글 여백) */
  frames: Frame[];
}

/** 탭 띠: 시트 위 테두리에 붙은 탭들(시트 안쪽 폭을 탭 수로 나눈다, 최대 178). 지금 탭은 위·옆 선이 굵고 아래가 열려 있다(도면 탭) */
const TAB = { x: B.inset, y: B.inset, w: 178, h: 46, size: MIN_TEXT };
export const TAB_BOTTOM = TAB.y + TAB.h;

function grid(k: Kit) {
  const { inset: I, grid: G } = B;
  const minor: Pt[][] = [];
  const major: Pt[][] = [];
  for (let x = I; x <= BP_U - I + 0.1; x += G.minor) ((x - I) % G.major === 0 ? major : minor).push([[x, I], [x, BP_H - I]]);
  for (let y = I; y <= BP_H - I + 0.1; y += G.minor) ((y - I) % G.major === 0 ? major : minor).push([[I, y], [BP_U - I, y]]);
  k.path([[[0, 0], [BP_U, 0], [BP_U, BP_H], [0, BP_H]]], undefined, { ink: 'bg' }, { close: true, sheet: true });
  k.path(minor, { ink: 'grid', w: 1 });
  k.path(major, { ink: 'gridMajor', w: 1.2 });
  k.rect(I, I, BP_U - 2 * I, BP_H - 2 * I, { ink: 'line', w: 2 });
}

interface TitleSizes { label: number; value: number; title: number; pad: number; rowH?: number }
/**
 * 표제란: 행 [라벨, 값](첫 행 = 제목, 라벨 없음), 오른쪽 아래 모서리(right, bottom)에 붙인다. 라벨 열 30%, 행 구분선, 값은 줄바꿈.
 * rowH가 있으면 행 높이 고정(기본 청사진: 예전 크기 라벨 10, 값 12, 제목 15, 행 26), 없으면 글 줄 수에 맞춘다
 */
function titleBlock(k: Kit, right: number, bottom: number, w: number, rows: [string, string][], z: TitleSizes): ZoneRect {
  const labelW = w * 0.3;
  const x = right - w;
  const probe = new Kit(k.lang);
  const cell = (i: number) => {
    const size = i === 0 ? z.title : z.value;
    const vx = rows[i][0] || i > 0 ? labelW : 10;
    const maxW = w - vx - 8;
    const lines = probe.text(0, 0, rows[i][1], { size, font: 'mono', w: i === 0 ? 600 : 400, maxW }).lines;
    return { size, vx, maxW, lines, lh: size * 1.25 };
  };
  const cells = rows.map((_, i) => cell(i));
  const hs = cells.map((c) => z.rowH ?? c.lines * c.lh + 2 * z.pad);
  const total = hs.reduce((a, b) => a + b, 0);
  let y = bottom - total;
  k.rect(x, y, w, total, { ink: 'line', w: 2 });
  rows.forEach(([label, value], i) => {
    const h = hs[i];
    const c = cells[i];
    if (i > 0) k.line([[x, y], [x + w, y]], { ink: 'line', w: 1 });
    if (label) k.text(x + 10, y + h / 2 + z.label * 0.35, label, { size: z.label, font: 'mono', ink: 'ink2' });
    const y0 = y + h / 2 - ((c.lines - 1) * c.lh) / 2 + c.size * 0.35;
    k.text(x + c.vx, y0, value, { size: c.size, font: 'mono', w: i === 0 ? 600 : 400, maxW: c.maxW, lh: c.lh });
    y += h;
  });
  k.line([[x + labelW - 8, bottom - total + hs[0]], [x + labelW - 8, bottom]], { ink: 'line', w: 1 });
  return { x, y: bottom - total, w, h: total };
}

/** 탭 띠 그리기(지금 탭 = i). 돌려주는 값: 탭 사각형들 */
function tabStrip(k: Kit, labels: string[], i: number, accent?: string): ZoneRect[] {
  const tw = Math.min(TAB.w, (BP_U - 2 * B.inset) / labels.length);
  const rects = labels.map((_, n): ZoneRect => ({ x: TAB.x + n * tw, y: TAB.y, w: tw, h: TAB.h }));
  const yb = TAB_BOTTOM;
  const cur = rects[i];
  k.line([[B.inset, yb], [cur.x, yb]], { ink: 'line', w: 2 }); // 띠 아래 선: 지금 탭 자리는 열어 둔다
  k.line([[cur.x + cur.w, yb], [BP_U - B.inset, yb]], { ink: 'line', w: 2 });
  rects.forEach((r, n) => {
    const on = n === i;
    if (on) {
      k.rect(r.x, r.y, r.w, r.h, undefined, { ink: 'ink', a: 0.08 });
      k.line([[r.x, yb], [r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, yb]], accent ? { ink: 'ink', w: 2.5, c: accent } : { ink: 'ink', w: 2.5 });
    } else if (n !== i - 1) {
      k.line([[r.x + r.w, r.y + 10], [r.x + r.w, yb - 10]], { ink: 'line', w: 1 });
    }
    const num = tw >= 150 ? `${String(n + 1).padStart(2, '0')} ` : ''; // 탭이 7개 이상이면(폭 150 미만) 번호를 빼야 이름이 들어간다. 번호는 읽기 화면 탭 바에 있다
    const t = k.text(r.x + 12, r.y + r.h / 2 + 6, [[num, 400], [labels[n], on ? 700 : 600]], { size: TAB.size, font: 'mono', ink: on ? 'ink' : 'ink2' });
    if (t.w > r.w - 20) k.warn.push(`탭 이름이 탭보다 넓다: ${labels[n]}`);
  });
  return rects;
}

/** 프로젝트 탭 이름(탭 그림이 있으면). HTML 탭 바가 같은 이름을 쓴다 */
export const tabsOf = (slug: string, lang: string): string[] | null => BLUEPRINTS[slug]?.tabs.map((t) => t.label[lang === 'ko' ? 'ko' : 'en']) ?? null;

/** 이름표: 오른쪽 아래 모서리의 작은 상자에 한 단어(탭 청사진). 크기 상한은 시트 폭 10%, 높이 4% */
function nameTag(k: Kit, name: string, accent?: string): ZoneRect {
  const pad = 8;
  const h = 26;
  const w = k.text(0, -1000, name, { size: MIN_TEXT, font: 'mono', w: 700 }).w + 2 * pad; // 폭만 재고 지운다
  k.ops.pop();
  k.boxes.pop();
  const r = { x: BP_U - B.inset - w, y: BP_H - B.inset - h, w, h };
  k.rect(r.x, r.y, r.w, r.h, accent ? { ink: 'line', w: 2, c: accent } : { ink: 'line', w: 2 }, { ink: 'bg' });
  k.text(r.x + pad, r.y + h / 2 + MIN_TEXT * 0.35, name, { size: MIN_TEXT, font: 'mono', w: 700 });
  if (r.w > BP_U * 0.1 || r.h > BP_H * 0.04) k.warn.push(`이름표가 상한보다 크다: ${Math.round(r.w)}×${r.h}`);
  return r;
}

/**
 * 이 프로젝트·언어·탭의 청사진. rows: 페이지 표제란 행([라벨, 값], 첫 행 = 제목, 기본 청사진만 쓴다). 탭 청사진은 오른쪽 아래에 이름표 하나.
 * 글꼴이 로드된 뒤에 부른다(줄바꿈과 정렬이 글 폭을 잰다)
 */
export function buildArt(slug: string, lang: string, rows: [string, string][], tab = 0): BlueprintArt {
  const L = lang === 'ko' ? 'ko' : 'en';
  const k = new Kit(L);
  grid(k);
  const p = BLUEPRINTS[slug];
  if (!p) {
    const title = titleBlock(k, BP_U - B.inset, BP_H - B.inset, B.titleBlock.w, rows, { label: 10, value: 12, title: 15, pad: 0, rowH: B.titleBlock.rowH });
    return { ops: k.ops, boxes: k.boxes, warn: [], tabs: [], tab: 0, title, frames: [] };
  }
  const i = Math.max(0, Math.min(p.tabs.length - 1, tab));
  const rects = tabStrip(k, p.tabs.map((t) => t.label[L]), i, p.accent);
  p.tabs[i].draw(k);
  const nBody = k.boxes.length;
  const title = nameTag(k, p.name, p.accent);
  // 탭 그림 글이 이름표를 침범하면 경고(겹침 검사와 같은 경로로 보고된다)
  for (const b of k.boxes.slice(0, nBody)) if (b.x < title.x + title.w && b.x + b.w > title.x && b.y < title.y + title.h && b.y + b.h > title.y) k.warn.push(`이름표 침범: ${b.s}`);
  return { ops: k.ops, boxes: k.boxes, warn: k.warn, tabs: rects.map((rect, n) => ({ label: p.tabs[n].label[L], rect })), tab: i, title, frames: k.frames };
}

/** 그리기 전에 쓸 글꼴(모노·본문, 굵기 400·600·700)을 이 글자들로 로드한다(Pretendard는 유니코드 범위로 나뉘어 있어 글자를 넘긴다) */
export async function loadArtFonts(text: string) {
  const f = fam();
  const sample = text.slice(0, 8000) || 'A';
  await Promise.all([...(['mono', 'body'] as const).flatMap((font) => ([400, 600, 700] as const).map((w) => document.fonts.load(fontCss(font, w, 12, f), sample).catch(() => []))), document.fonts.load(fontCss('display', 400, 12, f), sample).catch(() => [])]); // display = 종이의 영어 질문 문장
}
/** 그림 안 모든 글(글꼴 로드용) */
export const artText = (art: BlueprintArt) => art.ops.flatMap((o) => (o.t === 'text' ? o.segs.map((g) => g.s) : [])).join(' ');

// ---- 출력 ----
const CSS_VAR: Record<Ink, string> = { ink: '--bp-ink', ink2: '--bp-ink-2', line: '--bp-line', grid: '--bp-grid', gridMajor: '--bp-grid-major', bg: '--bp-bg' };
const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
};
const r2 = (v: number) => +v.toFixed(2);
const pathD = (d: Pt[][], close?: boolean) => d.map((seg) => seg.map(([x, y], i) => `${i ? 'L' : 'M'}${r2(x)} ${r2(y)}`).join('') + (close ? 'Z' : '')).join('');

/** 읽기 오버레이 SVG(aria-hidden: 같은 사실은 페이지 챕터에 있다). draw 선은 탭을 열 때 그려지는 애니메이션(detail.css .bp-draw), count 글은 숫자가 올라간다(.bp-count) */
export function artSvg(art: BlueprintArt): SVGSVGElement {
  const svg = el('svg', { viewBox: `0 0 ${BP_U} ${BP_H}`, class: 'bp-svg', 'aria-hidden': 'true' });
  let counted = false;
  for (const o of art.ops) {
    if (o.t === 'path') {
      const style = [o.fill ? `fill:${o.fill.c ?? `var(${CSS_VAR[o.fill.ink]})`}` : 'fill:none', o.st ? `stroke:${o.st.c ?? `var(${CSS_VAR[o.st.ink]})`}` : 'stroke:none'].join(';');
      const a: Record<string, string | number> = { d: pathD(o.d, o.close), style };
      if (o.fill?.a !== undefined) a['fill-opacity'] = o.fill.a;
      if (o.st) {
        a['stroke-width'] = o.st.w;
        if (o.st.a !== undefined) a['stroke-opacity'] = o.st.a;
        if (o.st.dash) a['stroke-dasharray'] = o.st.dash.join(' ');
        a['stroke-linecap'] = o.st.cap ?? 'butt';
        a['stroke-linejoin'] = 'round';
      }
      if (o.draw) { a.pathLength = 1; a.class = 'bp-draw'; if (typeof o.draw === 'number') a.style = `${style};--bp-step:${o.draw}`; } // 숫자 = 그 단계만큼 늦게(detail.css)
      svg.append(el('path', a));
    } else {
      const t = el('text', { x: r2(o.x), y: r2(o.y), 'font-size': o.size, style: `fill:var(${CSS_VAR[o.ink]});font-family:var(${o.font === 'body' ? '--font-body' : o.font === 'display' ? '--font-display' : '--font-mono'})${o.font === 'display' ? ';font-style:italic' : ''}` });
      if (o.a !== undefined) t.setAttribute('fill-opacity', String(o.a));
      if (o.count) { counted = true; t.setAttribute('class', 'bp-count'); if (typeof o.count === 'number') t.setAttribute('style', `${t.getAttribute('style')};--bp-step:${o.count}`); } // 숫자 올라감(blueprintKit countUp)
      for (const g of o.segs) {
        const s = el('tspan', { x: r2(o.x + g.x), 'font-weight': o.font === 'display' ? 400 : g.w, ...(g.z ? { 'font-size': r2(o.size * g.z) } : {}) });
        s.textContent = g.s;
        t.append(s);
      }
      svg.append(t);
    }
  }
  if (counted) countUp(svg);
  return svg;
}

/** 책상 위 3D 질감: canvas 2D에 같은 명령을 그린다(scale = canvas px / SVG 단위). 시트 전체 바탕은 3D 질감의 결을 살리려고 건너뛴다 */
export function drawArt(x: CanvasRenderingContext2D, art: Pick<BlueprintArt, 'ops'>, scale: number, colors: Record<Ink, string>) {
  const f = fam();
  x.save();
  x.scale(scale, scale);
  x.textBaseline = 'alphabetic';
  x.lineJoin = 'round';
  for (const o of art.ops) {
    if (o.t === 'path') {
      if (o.sheet) continue;
      x.beginPath();
      for (const seg of o.d) { seg.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); if (o.close) x.closePath(); }
      if (o.fill) { x.globalAlpha = o.fill.a ?? 1; x.fillStyle = o.fill.c ?? colors[o.fill.ink]; x.fill(); }
      if (o.st) {
        x.globalAlpha = o.st.a ?? 1;
        x.strokeStyle = o.st.c ?? colors[o.st.ink];
        x.lineWidth = o.st.w;
        x.lineCap = o.st.cap ?? 'butt';
        x.setLineDash(o.st.dash ?? []);
        x.stroke();
      }
      x.globalAlpha = 1;
    } else {
      x.globalAlpha = o.a ?? 1;
      x.fillStyle = colors[o.ink];
      for (const g of o.segs) {
        x.font = fontCss(o.font, g.w, o.size * (g.z ?? 1), f);
        if (g.c) x.fillStyle = g.c; // 조각별 색·밑줄(종이 글의 링크). 없으면 줄의 잉크 그대로
        x.fillText(g.s, o.x + g.x, o.y);
        if (g.u) x.fillRect(o.x + g.x, o.y + o.size * 0.1, x.measureText(g.s).width, Math.max(1 / scale, o.size * 0.06));
        if (g.c) x.fillStyle = colors[o.ink];
      }
      x.globalAlpha = 1;
    }
  }
  x.setLineDash([]);
  x.restore();
}
