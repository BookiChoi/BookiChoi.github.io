// 3D 책상 카메라 계산(three 없음, 순수 수학). 포즈 = 목표점 + 고도·방위 각도 + 거리(구면 좌표). 숫자는 desk.config.ts desk3d
import { DESK } from './desk.config';

export type V3 = [number, number, number];
export interface Pose { target: V3; elev: number; azim: number; dist: number } // 각도는 라디안
export interface Sheet { cx: number; w: number; d: number }

const C = DESK.desk3d;
const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const EASE = {
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  outCubic: (t: number) => 1 - (1 - t) ** 3,
};

/** 시트 두 장의 가로 배치: 묶음 가운데가 x = 0 */
export function sheetLayout(): { paper: Sheet; blueprint: Sheet } {
  const { paper: p, blueprint: b, gap } = C.sheets;
  const total = p.w + gap + b.w;
  return { paper: { cx: -total / 2 + p.w / 2, w: p.w, d: p.d }, blueprint: { cx: total / 2 - b.w / 2, w: b.w, d: b.d } };
}

export function camPos(p: Pose): V3 {
  const ce = Math.cos(p.elev);
  return [p.target[0] + p.dist * ce * Math.sin(p.azim), p.target[1] + p.dist * Math.sin(p.elev), p.target[2] + p.dist * ce * Math.cos(p.azim)];
}

/** 화면 비율 aspect, 세로 fov(도)에서 점의 NDC(-1..1). 카메라 뒤면 null */
export function project(p: Pose, aspect: number, pt: V3, fovDeg: number = C.camera.fov): [number, number] | null {
  const e = camPos(p);
  const f = norm(sub(p.target, e));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const d = sub(pt, e);
  const z = dot(d, f);
  if (z <= 1e-4) return null;
  const t = Math.tan(rad(fovDeg) / 2);
  return [dot(d, r) / (z * t * aspect), dot(d, u) / (z * t)];
}

/** 시트 묶음 8모서리가 NDC ±fitFrac 안에 들어오는 가장 가까운 거리(이분 탐색) */
export function fitDist(elev: number, azim: number, aspect: number, frac: number = C.camera.select.fitFrac): number {
  const pts = groupCorners();
  const target: V3 = [0, C.table.height, 0];
  const ok = (dist: number) => pts.every((q) => { const n = project({ target, elev, azim, dist }, aspect, q); return !!n && Math.abs(n[0]) <= frac && Math.abs(n[1]) <= frac; });
  let lo = 0.2;
  let hi = 20;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
  return hi;
}

/** 맞춤 대상: 시트 묶음 + 둘레 fitMarginM(소품 자리)의 상판 높이 사각형(뜬 높이 포함) + 벽 위 showWallY 높이 두 점(창문 아래, 책장, 파일꽂이가 화면 위쪽에) */
export const wallZ = -(C.table.d / 2 + C.room.wall.gap);
const groupCorners = (): V3[] => {
  const { paper, blueprint } = sheetLayout();
  const m = C.camera.select.fitMarginM;
  const y = C.table.height + C.lift.height;
  const x0 = paper.cx - paper.w / 2 - m;
  const x1 = blueprint.cx + blueprint.w / 2 + m;
  const z = Math.max(paper.d, blueprint.d) / 2 + m;
  const wy = C.camera.select.showWallY;
  return [[x0, y, -z], [x1, y, -z], [x0, y, z], [x1, y, z], [x0, wy, wallZ], [x1, wy, wallZ]];
};

export function selectPose(aspect: number, elevDeg: number = C.camera.select.elevDeg): Pose {
  const { azimDeg } = C.camera.select;
  const elev = rad(elevDeg);
  const azim = rad(azimDeg);
  return { target: [0, C.table.height, 0], elev, azim, dist: fitDist(elev, azim, aspect) };
}

/** 인트로 시작: 눈높이 eyeY, 책상 가운데에서 back만큼 앞, 시선은 높이 targetY(창문까지 보이게). back은 ?debug 비교용으로 덮어쓸 수 있다 */
export function introPose(back: number = C.camera.intro.back): Pose {
  const { eyeY, targetY, azimDeg } = C.camera.intro;
  const h = eyeY - targetY;
  return { target: [0, targetY, 0], elev: Math.atan2(h, back), azim: rad(azimDeg), dist: Math.hypot(h, back) };
}

/** 인트로 보간. 거리는 로그 공간(가까워지는 속도가 일정하게 보이게) */
export function introAt(a: Pose, b: Pose, t: number): Pose {
  const e = EASE[C.camera.intro.ease](Math.min(1, Math.max(0, t)));
  return {
    target: [lerp(a.target[0], b.target[0], e), lerp(a.target[1], b.target[1], e), lerp(a.target[2], b.target[2], e)],
    elev: lerp(a.elev, b.elev, e),
    azim: lerp(a.azim, b.azim, e),
    dist: Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), e)),
  };
}

/** 두 포즈 사이 보간(ease 적용된 e). 거리는 로그 공간 */
export function lerpPose(a: Pose, b: Pose, e: number): Pose {
  return {
    target: [lerp(a.target[0], b.target[0], e), lerp(a.target[1], b.target[1], e), lerp(a.target[2], b.target[2], e)],
    elev: lerp(a.elev, b.elev, e),
    azim: lerp(a.azim, b.azim, e),
    dist: Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), e)),
  };
}

/** 읽기 탑뷰: 시트(id) 위 고도 C.read.elevDeg, 시트 4모서리가 NDC ±fx(가로) / ±fy(세로) 안에 들어오는 가장 가까운 거리 */
export function topPose(id: 'paper' | 'blueprint', aspect: number, fx: number, fy: number): Pose {
  const s = sheetLayout()[id];
  return fitRectPose(sheetCorners(id), [s.cx, C.table.height, 0], aspect, fx, fy);
}

/** 위(고도 C.read.elevDeg)에서 target을 보며 점 pts가 NDC ±fx / ±fy 안에 들어오는 가장 가까운 거리(이분 탐색) */
export function fitRectPose(pts: V3[], target: V3, aspect: number, fx: number, fy: number): Pose {
  const elev = rad(C.read.elevDeg);
  const ok = (dist: number) => pts.every((q) => { const n = project({ target, elev, azim: 0, dist }, aspect, q); return !!n && Math.abs(n[0]) <= fx && Math.abs(n[1]) <= fy; });
  let lo = 0.02;
  let hi = 10;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
  return { target, elev, azim: 0, dist: hi };
}

/**
 * 위에서 보는 포즈(거리 dist)의 목표점을 청사진 시트 안쪽으로 당겨 화면에 시트 밖(책상)이 보이지 않게 한다.
 * 보이는 반폭·반높이 = dist × tan(fov/2) × (aspect, 1)(1° 기울기는 무시하고 edgePx만큼 더 안쪽). 보이는 크기가 시트보다 크면 그 축은 가운데
 */
export function clampTarget(target: V3, dist: number, aspect: number, viewH: number, edgePx: number, id: 'paper' | 'blueprint' = 'blueprint'): V3 {
  const s = sheetLayout()[id];
  const hh = dist * Math.tan(rad(C.camera.fov) / 2);
  const m = (2 * hh * edgePx) / viewH;
  const clamp = (v: number, c: number, half: number, size: number) => (2 * (half + m) >= size ? c : Math.min(c + size / 2 - half - m, Math.max(c - size / 2 + half + m, v)));
  return [clamp(target[0], s.cx, hh * aspect, s.w), target[1], clamp(target[2], 0, hh, s.d)];
}

/** 청사진 SVG 좌표(폭 U, 높이 H, 위 = 먼 쪽 −z) → 청사진 시트 윗면 월드 좌표 */
export function blueprintToWorld(x: number, y: number, U: number, H: number): V3 {
  const s = sheetLayout().blueprint;
  return [s.cx - s.w / 2 + (x / U) * s.w, C.table.height + C.sheets.thick + 0.0004, -s.d / 2 + (y / H) * s.d];
}

/** 시트 윗면 네 모서리(레스트 위치, 리프트 0): 왼쪽 위(먼 쪽) → 오른쪽 위 → 오른쪽 아래 → 왼쪽 아래 */
export function sheetCorners(id: 'paper' | 'blueprint'): V3[] {
  const s = sheetLayout()[id];
  const y = C.table.height + C.sheets.thick + 0.0004 + (id === 'paper' ? (C.sheets.stack.off.length - 1) * C.sheets.stack.step : 0); // 종이는 묶음 맨 위 장
  return [[s.cx - s.w / 2, y, -s.d / 2], [s.cx + s.w / 2, y, -s.d / 2], [s.cx + s.w / 2, y, s.d / 2], [s.cx - s.w / 2, y, s.d / 2]];
}

/** 기웃거림 목표(라디안): 포인터 NDC(-1..1) × 진폭. 위로 올리면 고도가 낮아져 앞쪽을 들여다본다 */
export const peekTarget = (nx: number, ny: number): [number, number] => [nx * rad(C.peek.azimDeg), -ny * rad(C.peek.elevDeg)];

function sub(a: V3, b: V3): V3 { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function dot(a: V3, b: V3) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a: V3, b: V3): V3 { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function norm(a: V3): V3 { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

if (import.meta.env.DEV) {
  for (const aspect of [1440 / 900, 390 / 767]) {
    const s = selectPose(aspect);
    console.assert(groupCorners().every((q) => { const n = project(s, aspect, q); return !!n && Math.abs(n[0]) <= 1 && Math.abs(n[1]) <= 1; }), 'rig: 선택 포즈에서 시트가 화면 밖', aspect);
  }
  console.assert(introPose().elev < rad(C.camera.select.elevDeg), 'rig: 인트로 시작 고도가 선택 고도보다 높다');
  const [pa, pe] = peekTarget(1, 1);
  console.assert(Math.abs(pa) <= rad(5) && Math.abs(pe) <= rad(5), 'rig: 기웃거림 진폭이 5°를 넘는다');
}
