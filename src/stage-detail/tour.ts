// 청사진 카메라 여행(three 없음, 순수 계산): 구역 배치 뽑기, 스크롤 트랙 구간, 구간 안 포즈 보간, 미니맵 SVG.
// 방문 순서 = 챕터 번호 순. 배치(어느 칸에 놓이나)만 랜덤이다. 숫자는 desk.config.ts desk3d.tour
import { DESK } from './desk.config';
import { lerpPose, type Pose } from './rig';

const T = DESK.desk3d.tour;
const COLS = DESK.blueprint.zones.cols;
const CELLS = Math.min(8, COLS * DESK.blueprint.zones.rows);

/** 고정 seed 난수(mulberry32): 같은 seed면 같은 배치 */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 문자열 해시(FNV-1a): ?seed와 slug를 섞어 프로젝트마다 다른 배치를 재현한다 */
export const hash = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; };

export const cellDist = (a: number, b: number) => Math.abs((a % COLS) - (b % COLS)) + Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS));

export interface Plan { order: string[]; cells: Map<string, number>; adjacent: number; meanDist: number; ok: boolean; tries: number }

/** 챕터 번호(오름차순) → 칸 배정. 8칸에서 N칸을 뽑아 섞고, 조건(연속 이웃 쌍 수, 평균 거리)을 못 맞추면 다시 뽑는다. 끝까지 못 맞추면 가장 나은 배치 */
export function makePlan(nums: string[], rand: () => number): Plan {
  const order = [...nums].sort();
  const n = Math.min(order.length, CELLS);
  const maxAdj = Math.floor((n - 1) / 3);
  let best: Plan | null = null;
  let bestScore = Infinity;
  for (let tries = 1; tries <= T.retry; tries++) {
    const idx = Array.from({ length: CELLS }, (_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const pick = idx.slice(0, n);
    let adjacent = 0;
    let sum = 0;
    for (let i = 1; i < n; i++) { const d = cellDist(pick[i - 1], pick[i]); sum += d; if (d === 1) adjacent++; }
    const meanDist = n > 1 ? sum / (n - 1) : 0;
    const ok = adjacent <= maxAdj && (n < 2 || meanDist >= T.minMeanDist);
    const score = Math.max(0, adjacent - maxAdj) * 10 + Math.max(0, T.minMeanDist - meanDist);
    if (score < bestScore) { bestScore = score; best = { order: order.slice(0, n), cells: new Map(pick.map((c, i) => [order[i], c])), adjacent, meanDist, ok, tries }; }
    if (ok) break;
  }
  return best!;
}

/** 트랙 구간: 전체 보기 머무름 → (이동 → 구역 머무름) × N. key −1 = 전체 보기, 0.. = order 안 구역 */
export interface Seg { kind: 'dwell' | 'move'; from: number; to: number; a: number; b: number }
export function segments(plan: Plan, viewH: number) {
  const segs: Seg[] = [];
  let y = 0;
  const push = (kind: Seg['kind'], from: number, to: number, vh: number) => { segs.push({ kind, from, to, a: y, b: y + vh * viewH }); y += vh * viewH; };
  push('dwell', -1, -1, T.overviewVh);
  plan.order.forEach((num, i) => {
    const d = i === 0 ? 0 : cellDist(plan.cells.get(plan.order[i - 1])!, plan.cells.get(num)!);
    push('move', i - 1, i, T.travelVh + T.perCellVh * d);
    push('dwell', i, i, T.dwellVh);
  });
  return { segs, total: y };
}
/** 스크롤 위치(px) → 구간과 그 안 진행(0..1) */
export function segAt(segs: Seg[], y: number): { seg: Seg; t: number } {
  const seg = segs.find((s) => y < s.b) ?? segs[segs.length - 1];
  return { seg, t: Math.min(1, Math.max(0, (y - seg.a) / (seg.b - seg.a || 1))) };
}
/** 구역 i 머무름 가운데의 스크롤 위치(구역 버튼) */
export const dwellY = (segs: Seg[], i: number) => { const s = segs.find((q) => q.kind === 'dwell' && q.from === i)!; return (s.a + s.b) / 2; };

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/**
 * 이동 포즈: 목표점은 ease로 a → b. 거리는 로그 공간 직선에 줌아웃 혹을 더한다:
 * 두 구역을 합친 사각형 맞춤 거리(mid)가 직선 가운데보다 멀면 그 차이 × zoomOut만큼 가운데에서 가장 멀어진다(먼 이동일수록 크게)
 */
export function travelPose(a: Pose, b: Pose, mid: Pose | null, t: number): Pose {
  const e = ease(t);
  const p = lerpPose(a, b, e);
  if (!mid) return p;
  const bump = Math.max(0, Math.log(mid.dist) - (Math.log(a.dist) + Math.log(b.dist)) / 2) * T.zoomOut;
  return { ...p, dist: p.dist * Math.exp(bump * 4 * e * (1 - e)) };
}

/** 미니맵(aria-hidden): 칸 격자, 챕터 순서 경로(꺾은선), 칸마다 챕터 번호, 지금 위치 점. set(fx, fy)는 칸 좌표(0..COLS, 0..rows) */
export function buildMinimap(plan: Plan) {
  const NS = 'http://www.w3.org/2000/svg';
  const rows = Math.ceil(CELLS / COLS);
  const S = 24;
  const mk = (tag: string, attrs: Record<string, string | number>, text?: string) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); if (text) e.textContent = text; return e; };
  const svg = mk('svg', { viewBox: `-2 -2 ${COLS * S + 4} ${rows * S + 4}`, class: 'bp-mini', 'aria-hidden': 'true' }) as SVGSVGElement;
  for (let k = 0; k < CELLS; k++) svg.append(mk('rect', { x: (k % COLS) * S + 1, y: Math.floor(k / COLS) * S + 1, width: S - 2, height: S - 2, class: 'bp-mini-cell' }));
  const center = (k: number) => [(k % COLS) * S + S / 2, Math.floor(k / COLS) * S + S / 2];
  const pts = plan.order.map((n) => center(plan.cells.get(n)!));
  svg.append(mk('polyline', { points: pts.map((p) => p.join(',')).join(' '), class: 'bp-mini-path' }));
  plan.order.forEach((n, i) => svg.append(mk('text', { x: pts[i][0], y: pts[i][1] + 3.5, class: 'bp-mini-num', 'text-anchor': 'middle' }, n)));
  const dot = mk('circle', { r: 4, class: 'bp-mini-dot', cx: -10, cy: -10 });
  svg.append(dot);
  return {
    svg,
    /** 구역 i(−1 = 전체 보기: 점 숨김)와 j 사이 t 위치에 점 */
    set(i: number, j: number, t: number) {
      if (i < 0 && j < 0) { dot.setAttribute('cx', '-10'); return; }
      const A = pts[Math.max(0, i)];
      const B = pts[Math.max(0, j)];
      const k = i < 0 ? 1 : t;
      dot.setAttribute('cx', String(A[0] + (B[0] - A[0]) * k));
      dot.setAttribute('cy', String(A[1] + (B[1] - A[1]) * k));
    },
  };
}

if (import.meta.env.DEV) {
  const all = ['02', '03', '04', '05', '06', '07', '08', '09'];
  for (const nums of [all, all.slice(0, 6), ['02', '03', '05', '08'], ['02', '03'], ['04']]) {
    for (let s = 1; s <= 20; s++) {
      const p = makePlan(nums, rng(s));
      console.assert(new Set(p.cells.values()).size === nums.length && [...p.cells.values()].every((c) => c >= 0 && c < CELLS), 'tour: 칸 중복·범위', nums, s);
      console.assert(p.order.join() === [...nums].sort().join(), 'tour: 방문 순서 ≠ 챕터 순서', nums);
      const { segs, total } = segments(p, 1000);
      console.assert(segAt(segs, 0).seg.from === -1 && segAt(segs, total + 5).t === 1, 'tour: 트랙 경계', nums);
    }
  }
  console.assert(makePlan(all, rng(7)).order.length === 8 && cellDist(0, 7) === 4, 'tour: 거리');
}
