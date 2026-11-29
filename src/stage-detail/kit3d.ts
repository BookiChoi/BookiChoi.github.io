// 3D 책상 장면의 공용 도구(three 청크 안에서만): canvas, 고정 seed 난수, 이미지 로드, cover 크롭, 흐린 도형, hover 대상 모양
import type { Mesh, Vector2, Vector3 } from 'three';

export const canvas2 = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d')!];
};

/** 고정 seed 난수(매번 같은 질감·배치) */
export const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

export const loadImage = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const im = new Image();
  im.decoding = 'async';
  im.onload = () => res(im);
  im.onerror = () => rej(new Error(`desk3d: 이미지 로드 실패 ${src}`));
  im.src = src;
});

/** 이미지(또는 canvas)에서 비율 aspect(폭/높이)의 사각형을 cover로 잘라 낸다. 긴 변은 maxPx 이하. rotate면 90° 돌린다(다리: 결을 세로로) */
export function coverCrop(img: HTMLImageElement | HTMLCanvasElement, aspect: number, maxPx = 2048, at: { cx: number; cy: number; scale: number } = { cx: 0.5, cy: 0.5, scale: 1 }, rotate = false) {
  const iw = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const ih = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  let sw = iw * at.scale;
  let sh = sw / aspect;
  if (sh > ih * at.scale) { sh = ih * at.scale; sw = sh * aspect; }
  const sx = Math.min(iw - sw, Math.max(0, at.cx * iw - sw / 2));
  const sy = Math.min(ih - sh, Math.max(0, at.cy * ih - sh / 2));
  const k = Math.min(1, maxPx / Math.max(sw, sh));
  const [c, x] = rotate ? canvas2(sh * k, sw * k) : canvas2(sw * k, sh * k);
  if (rotate) { x.translate(c.width, 0); x.rotate(Math.PI / 2); }
  x.drawImage(img, sx, sy, sw, sh, 0, 0, sw * k, sh * k);
  return c;
}

/** 흐린 도형(그림자만 남기는 방식, ctx.filter 없이) */
export function softShape(w: number, h: number, blur: number, draw: (x: CanvasRenderingContext2D, off: number) => void, color = '#fff'): HTMLCanvasElement {
  const [c, x] = canvas2(w, h);
  const off = w * 4;
  x.shadowColor = color;
  x.shadowBlur = blur;
  x.shadowOffsetX = off;
  x.fillStyle = color;
  draw(x, -off);
  return c;
}

/** hover·클릭 대상(시트, 폴더). lift(v): 뜸 0..1 적용(전환 연출에서는 1을 조금 넘기도 한다). anchor(): 라벨을 붙일 월드 위치. hitOk(uv): 투명한 곳이면 false(뒤 대상으로) */
export interface Target {
  id: string;
  mesh: Mesh;
  liftMs: number;
  lift(v: number): void;
  anchor(): Vector3;
  label?: string;
  href?: string;
  hitOk?(uv: Vector2): boolean;
  /** 프로젝트 전환 연출: 뒤(−z)로 dz만큼 빠진다(시트) */
  shift?(dz: number): void;
  /** 읽는 동안 숨김(시트: 메시 + 접촉 그림자). HTML 종이가 대신 보인다 */
  hide?(hidden: boolean): void;
}
