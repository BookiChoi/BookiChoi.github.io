// airbnb-nyc 청사진 탭들이 같이 쓰는 작은 장치(칩, 표식 줄, 전 → 후 짝, 차오르는 막대). 글 크기는 청사진 최소(MIN_TEXT)
import { measure, MIN_TEXT, type Kit, type Rich } from '../../blueprintKit';

const S = MIN_TEXT;
/** 칩: 테두리 안 한 줄 글(점선 = 주석, 실선 = 강조). 돌려주는 값: 칩 폭 */
export function chip(k: Kit, x: number, y: number, s: string, o: { strong?: boolean } = {}) {
  const w = k.text(x + 9, y, s, { size: S, ink: o.strong ? 'ink' : 'ink2', w: o.strong ? 700 : 400 }).w + 18;
  k.rect(x, y - 18, w, 26, { ink: o.strong ? 'ink' : 'line', w: o.strong ? 1.6 : 1.2, dash: o.strong ? undefined : [5, 3] });
  return w;
}
/** 칩 여러 개: 오른쪽 끝(right)을 넘으면 다음 줄로. 돌려주는 값: 마지막 줄의 기준선 y */
export function chips(k: Kit, x: number, y: number, items: string[], right: number) {
  let cx = x;
  let cy = y;
  for (const s of items) {
    const w = measure(s, 'body', 400, S) + 18;
    if (cx > x && cx + w > right) { cx = x; cy += 32; }
    chip(k, cx, cy, s);
    cx += w + 8;
  }
  return cy;
}
/** 표식 줄: 작은 네모 + 굵은 머리말 + 글(줄바꿈). 돌려주는 값: 다음 줄의 기준선 y */
export function item(k: Kit, x: number, y: number, lead: string, text: string, maxW: number, o: { open?: boolean } = {}) {
  k.rect(x, y - 11, 9, 9, o.open ? { ink: 'ink2', w: 1.3 } : undefined, o.open ? undefined : { ink: 'ink2' });
  const rich: Rich = lead ? [[`${lead} `, 700], [text, 400]] : text;
  return k.text(x + 18, y, rich, { size: S, ink: 'ink2', maxW: maxW - 18, lh: 20 }).y;
}
/** 전 → 후 짝: 왼쪽 점선 상자(전), 화살표, 오른쪽 실선 상자(후). 돌려주는 값: 상자 아래 y */
export function pair(k: Kit, x: number, y: number, wl: number, wr: number, before: string, after: string, step?: number) {
  const gap = 64;
  const a = k.text(x + 12, y + 24, before, { size: S, ink: 'ink2', maxW: wl - 24, lh: 20 });
  const b = k.text(x + wl + gap + 12, y + 24, after, { size: S, w: 700, maxW: wr - 24, lh: 20 });
  const h = Math.max(a.lines, b.lines) * 20 + 18;
  k.rect(x, y, wl, h, { ink: 'line', w: 1.2, dash: [5, 3] });
  k.rect(x + wl + gap, y, wr, h, { ink: 'ink', w: 1.6 }, { ink: 'ink', a: 0.06 });
  k.arrow([x + wl + 8, y + h / 2], [x + wl + gap - 8, y + h / 2], { ink: 'ink', w: 1.8 }, 9, step ?? true); // step: 그 단계만큼 늦게(순서대로)
  return y + h;
}
/** 차오르는 막대: 굵은 선을 draw로 그려 왼쪽에서 자란다(읽기 화면 SVG. reduced-motion·책상 질감에서는 완성된 막대). step: 그 단계만큼 늦게(순서대로) */
export function grow(k: Kit, x: number, y: number, w: number, h: number, a = 1, step?: number) {
  k.line([[x, y + h / 2], [x + w, y + h / 2]], { ink: 'ink', w: h, a }, step ?? true);
}
