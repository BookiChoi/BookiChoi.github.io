// 청사진 오버레이(SVG, aria-hidden): 불투명 바탕, 격자, 표제란(frontmatter 값만). 구역 2~9는 보이는 틀 없이 칸 좌표만 가진 빈 그룹(본문 글은 scene3d의 HTML 층).
// 좌표는 폭 DESK.blueprint.unit 기준. 색·선 굵기는 detail.css의 .bp-* 규칙(상세 전용 변수)에서 정한다
import { DESK } from './desk.config';

const NS = 'http://www.w3.org/2000/svg';

export interface BlueprintInput {
  /** 높이/폭 */
  aspect: number;
  /** 표제란 행: [라벨, 값]. 첫 행은 제목 */
  rows: [string, string][];
  /** 실제로 있는 챕터 번호('02'..'09'만 존으로 그린다) */
  nums: Set<string>;
  zones: { cols: number; rows: number };
  /** 표제란을 아래쪽 전체 폭으로(모바일) */
  wideTitle: boolean;
  /** 챕터 번호 → 칸 번호(0..cols×rows−1, 왼쪽 위부터 가로). 없으면 번호 순 고정 칸(02 → 0) */
  cells?: Map<string, number>;
  /** 개발용(?debug): 8칸 테두리와 칸·챕터 번호를 옅게 그린다. 공개 화면에서는 끈다 */
  debugCells?: boolean;
  /** 행별 칸 높이(SVG 단위). 기본 높이보다 크면 그 행이 길어지고 시트(H)가 아래로 늘어난다(본문 길이 가변, 상한 없음) */
  rowH?: number[];
}

export interface ZoneRect { x: number; y: number; w: number; h: number }

/** 청사진 SVG 좌표(폭 U, 높이 H)와 칸 사각형. buildBlueprint와 카메라 여행이 같은 값을 쓴다 */
export function blueprintGrid(input: Pick<BlueprintInput, 'aspect' | 'rows' | 'zones' | 'wideTitle' | 'rowH'>) {
  const B = DESK.blueprint;
  const U = input.wideTitle ? B.mobile.unit : B.unit;
  const H0 = Math.round(U * input.aspect); // A4 비율 기준 높이(월드 변환 배율). H는 행이 길어진 만큼 더 크다
  const I = input.wideTitle ? B.mobile.inset : B.inset;
  const th = B.titleBlock.rowH * input.rows.length;
  const { cols, rows } = input.zones;
  const gap = input.wideTitle ? B.mobile.gap : B.zones.gap;
  const ax = I + gap;
  const ay = I + gap;
  const zw = (U - 2 * I - 2 * gap - (cols - 1) * gap) / cols;
  const zh = (H0 - I - th - gap - ay - (rows - 1) * gap) / rows; // 기본 칸 높이(A4에 꽉 차게)
  const rh = Array.from({ length: rows }, (_, r) => Math.max(zh, input.rowH?.[r] ?? 0));
  const rowY = rh.map((_, r) => ay + rh.slice(0, r).reduce((a, b) => a + b + gap, 0));
  const ty = rowY[rows - 1] + rh[rows - 1] + gap;
  const H = ty + th + I;
  const cell = (k: number): ZoneRect => ({ x: ax + (k % cols) * (zw + gap), y: rowY[Math.floor(k / cols)], w: zw, h: rh[Math.floor(k / cols)] });
  const tw = input.wideTitle ? U - 2 * I : B.titleBlock.w;
  /** 표제란 사각형(오른쪽 아래, 모바일은 아래쪽 전체 폭) */
  const title: ZoneRect = { x: U - I - tw, y: ty, w: tw, h: th };
  return { U, H, H0, I, ty, th, zw, zh, cell, title, count: Math.min(8, cols * rows) };
}

const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, text?: string) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (text !== undefined) e.textContent = text;
  return e;
};

/** 고정폭 글자 기준으로 칸을 넘으면 말줄임(글자 폭 ≈ 0.6em) */
const clip = (s: string, width: number, size: number) => {
  const n = Math.floor(width / (size * 0.6));
  return s.length > n ? `${s.slice(0, Math.max(1, n - 1))}…` : s;
};

export function buildBlueprint(input: BlueprintInput): SVGSVGElement {
  const B = DESK.blueprint;
  const grid = blueprintGrid(input);
  const { U, H, I } = grid;
  const svg = el('svg', { viewBox: `0 0 ${U} ${H}`, class: 'bp-svg', 'aria-hidden': 'true' });
  svg.append(el('rect', { x: 0, y: 0, width: U, height: H, class: 'bp-bg' })); // 불투명 바탕: 읽는 동안 이 판이 시트(3D A4보다 길어질 수 있다)

  // 격자: 안쪽 테두리 안에만
  let minor = '';
  let major = '';
  for (let x = I; x <= U - I + 0.1; x += B.grid.minor) ((x - I) % B.grid.major === 0 ? (major += `M${x} ${I}V${H - I}`) : (minor += `M${x} ${I}V${H - I}`));
  for (let y = I; y <= H - I + 0.1; y += B.grid.minor) ((y - I) % B.grid.major === 0 ? (major += `M${I} ${y}H${U - I}`) : (minor += `M${I} ${y}H${U - I}`));
  svg.append(el('path', { d: minor, class: 'bp-grid-minor' }), el('path', { d: major, class: 'bp-grid-major' }));
  svg.append(el('rect', { x: I, y: I, width: U - 2 * I, height: H - 2 * I, class: 'bp-frame' }));

  // 표제란: 오른쪽 아래(모바일은 아래쪽 전체 폭). frontmatter 값만, 지어낸 문구 없음
  const rowH = B.titleBlock.rowH;
  const { x: tx, y: ty, w: tw, h: th } = grid.title;
  const labelW = tw * 0.3;
  const g = el('g', { class: 'bp-title' });
  g.append(el('rect', { x: tx, y: ty, width: tw, height: th, class: 'bp-box' }));
  input.rows.forEach(([label, value], i) => {
    const y = ty + i * rowH;
    if (i > 0) g.append(el('path', { d: `M${tx} ${y}H${tx + tw}`, class: 'bp-rule' }));
    const size = i === 0 ? 15 : 12;
    g.append(el('text', { x: tx + 10, y: y + rowH * 0.66, class: 'bp-label', 'font-size': 10 }, clip(label, labelW - 14, 10)));
    g.append(el('text', { x: tx + labelW, y: y + rowH * 0.68, class: i === 0 ? 'bp-text bp-strong' : 'bp-text', 'font-size': size }, clip(value, tw - labelW - 10, size)));
  });
  g.append(el('path', { d: `M${tx + labelW - 8} ${ty}V${ty + th}`, class: 'bp-rule' }));
  svg.append(g);

  // 개발용 칸 표시(?debug): 8칸 옅은 점선 + 칸 번호
  if (input.debugCells) {
    for (let k = 0; k < grid.count; k++) {
      const { x, y, w, h } = grid.cell(k);
      svg.append(el('rect', { x, y, width: w, height: h, class: 'bp-debug' }), el('text', { x: x + 8, y: y + h - 8, class: 'bp-debug-text', 'font-size': 11 }, `c${k}`));
    }
  }

  // 구역 2~9: 표제란 위 영역을 cols × rows로 나눈 칸 중 하나(cells = 랜덤 배치, 없으면 번호 순 고정). 보이는 틀·글자 없이 칸 좌표만 가진 빈 그룹.
  // DOM 순서는 칸 위치와 무관하게 챕터 번호 순
  for (let n = 2; n <= 9; n++) {
    const num = String(n).padStart(2, '0');
    if (!input.nums.has(num)) continue;
    const k = input.cells ? input.cells.get(num) : n - 2;
    if (k === undefined || k >= grid.count) continue;
    const { x, y } = grid.cell(k);
    const z = el('g', { class: 'bp-zone', 'data-zone': num, 'data-cell': k, transform: `translate(${x} ${y})` });
    if (input.debugCells) z.append(el('text', { x: 8, y: 20, class: 'bp-debug-text', 'font-size': 16 }, num));
    svg.append(z);
  }
  return svg;
}
