// 청사진 오버레이(SVG, aria-hidden): 격자, 표제란(frontmatter 값만), 존 2~9 빈 박스. 이동 경로는 다음 단계.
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
  const U = input.wideTitle ? B.mobile.unit : B.unit;
  const H = Math.round(U * input.aspect);
  const I = input.wideTitle ? B.mobile.inset : B.inset;
  const svg = el('svg', { viewBox: `0 0 ${U} ${H}`, class: 'bp-svg', 'aria-hidden': 'true' });

  // 격자: 안쪽 테두리 안에만
  let minor = '';
  let major = '';
  for (let x = I; x <= U - I + 0.1; x += B.grid.minor) ((x - I) % B.grid.major === 0 ? (major += `M${x} ${I}V${H - I}`) : (minor += `M${x} ${I}V${H - I}`));
  for (let y = I; y <= H - I + 0.1; y += B.grid.minor) ((y - I) % B.grid.major === 0 ? (major += `M${I} ${y}H${U - I}`) : (minor += `M${I} ${y}H${U - I}`));
  svg.append(el('path', { d: minor, class: 'bp-grid-minor' }), el('path', { d: major, class: 'bp-grid-major' }));
  svg.append(el('rect', { x: I, y: I, width: U - 2 * I, height: H - 2 * I, class: 'bp-frame' }));

  // 표제란: 오른쪽 아래(모바일은 아래쪽 전체 폭). frontmatter 값만, 지어낸 문구 없음
  const rowH = B.titleBlock.rowH;
  const tw = input.wideTitle ? U - 2 * I : B.titleBlock.w;
  const th = rowH * input.rows.length;
  const tx = U - I - tw;
  const ty = H - I - th;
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

  // 존 2~9: 표제란 위 영역을 cols × rows로 나눈 빈 박스. 없는 챕터는 칸을 비운다(위치는 고정)
  const { cols, rows } = input.zones;
  const gap = input.wideTitle ? B.mobile.gap : B.zones.gap;
  const ax = I + gap;
  const ay = I + gap;
  const aw = U - 2 * I - 2 * gap;
  const ah = ty - gap - ay;
  const zw = (aw - (cols - 1) * gap) / cols;
  const zh = (ah - (rows - 1) * gap) / rows;
  for (let k = 0; k < cols * rows && k < 8; k++) {
    const num = String(k + 2).padStart(2, '0');
    if (!input.nums.has(num)) continue;
    const x = ax + (k % cols) * (zw + gap);
    const y = ay + Math.floor(k / cols) * (zh + gap);
    const z = el('g', { class: 'bp-zone', 'data-zone': num });
    z.append(el('rect', { x, y, width: zw, height: zh, class: 'bp-zone-box' }));
    z.append(el('text', { x: x + 10, y: y + 22, class: 'bp-label', 'font-size': 14 }, `Z-${num}`));
    svg.append(z);
  }
  return svg;
}
