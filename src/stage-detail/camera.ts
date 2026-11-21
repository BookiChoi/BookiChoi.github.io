// 책상 장면 카메라(순수 계산). 세계(world) = 사진 판들을 담은 요소. 카메라는 세계의 한 점(x, y: 세계 폭·높이 대비)을
// 화면 가운데에 두고, 세계 기본 크기 대비 s배, rotateX tilt도로 본다. 이동량은 사각형 중심에서만 계산한다(하드코딩 없음)
import { DESK, type Rect } from './desk.config';

export interface Cam { x: number; y: number; s: number; tilt: number }
export interface Size { w: number; h: number }

/** 사각형 r(세계 대비 비율)이 화면의 fit 비율 안에 들어오는 카메라. cap보다 크게 확대하지 않는다 */
export function fitCam(world: Size, view: Size, r: Rect, cap = Infinity, fit: { w: number; h: number } = DESK.fit): Cam {
  const s = Math.min(cap, (view.w * fit.w) / ((r.x1 - r.x0) * world.w), (view.h * fit.h) / ((r.y1 - r.y0) * world.h));
  return { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2, s, tilt: 0 };
}

const smooth = (u: number) => u * u * (3 - 2 * u);

/** a → b 패닝(u 0..1). 위치는 부드럽게, 배율은 양 끝 사이 보간에 중간 줌아웃(sin)을 곱한다 */
export function panCam(a: Cam, b: Cam, u: number, zoomOut: number): Cam {
  const k = smooth(Math.min(1, Math.max(0, u)));
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    s: (a.s + (b.s - a.s) * k) * (1 - zoomOut * Math.sin(Math.PI * u)),
    tilt: a.tilt + (b.tilt - a.tilt) * k,
  };
}

/** 세계 요소(left/top 50%, transform-origin 가운데)에 거는 transform */
export function camTransform(c: Cam, world: Size): string {
  const tx = (0.5 - c.x) * world.w * c.s;
  const ty = (0.5 - c.y) * world.h * c.s;
  return `translate(-50%, -50%) translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${c.s.toFixed(5)}) rotateX(${c.tilt.toFixed(2)}deg)`;
}

/** 진행 p(0..1)가 [a, b] 구간에서 어디인지(0..1) */
export const span = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

// 개발 모드 자체 점검: 맞춤 상태에서 종이가 화면 안, 청사진 배율 ≤ 종이 배율, 패닝 중간 배율 < 양 끝
if (import.meta.env.DEV) {
  const { w, h } = DESK.image;
  for (const view of [{ w: 1440, h: 900 }, { w: 1280, h: 720 }, { w: 2560, h: 1080 }]) {
    const world = { w: Math.min(view.w, (view.h * w) / h), h: Math.min(view.w, (view.h * w) / h) / (w / h) };
    const p = fitCam(world, view, DESK.rects.paper);
    const b = fitCam(world, view, DESK.rects.blueprint, p.s);
    const r = DESK.rects.paper;
    console.assert((r.x1 - r.x0) * world.w * p.s <= view.w + 0.5 && (r.y1 - r.y0) * world.h * p.s <= view.h + 0.5, 'desk: 종이가 화면 밖', view);
    console.assert(b.s <= p.s + 1e-9, 'desk: 청사진 배율이 종이보다 크다', view);
    console.assert(panCam(p, b, 0.5, DESK.pan.zoomOut).s < Math.min(p.s, b.s), 'desk: 패닝 중간 줌아웃 없음', view);
  }
}
