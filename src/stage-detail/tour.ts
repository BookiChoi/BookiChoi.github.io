// 청사진 카메라 여행(three 없음, 순수 계산): 구역 배치 뽑기, 스크롤 트랙 구간, 구간 안 평이동 보간.
// 방문 순서 = 챕터 번호 순, 마지막 정류장 = 표제란. 배치(어느 칸에 놓이나)만 랜덤이다. 숫자는 desk.config.ts desk3d.tour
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

/**
 * 트랙 구간: 정류장 0 머무름 → (이동 → 정류장 i 머무름) …. 정류장 = 구역들(챕터 순) + 마지막 표제란.
 * stops는 정류장 화면 좌표(px, 같은 줌 기준)라 이동 길이가 화면에서 움직이는 거리에 비례한다(이동 속도 일정)
 */
export interface Seg { kind: 'dwell' | 'move'; from: number; to: number; a: number; b: number }
/** 트랙 길이 상수(기본은 청사진 여행 값, 종이 여행은 desk3d.paperTour) */
export interface TrackOpt { dwellVh: number; scrollPerPx: number; minMovePx: number }
export function segments(stops: [number, number][], viewH: number, opt: TrackOpt = T) {
  const segs: Seg[] = [];
  let y = 0;
  const push = (kind: Seg['kind'], from: number, to: number, len: number) => { segs.push({ kind, from, to, a: y, b: y + len }); y += len; };
  stops.forEach((p, i) => {
    if (i > 0) push('move', i - 1, i, Math.max(opt.minMovePx, Math.hypot(p[0] - stops[i - 1][0], p[1] - stops[i - 1][1]) * opt.scrollPerPx));
    push('dwell', i, i, opt.dwellVh * viewH);
  });
  return { segs, total: y };
}

/** 오름차순 위치(px)에서 앞 정류장과 minGap보다 가까운 것은 앞 정류장에 합친다. 돌려주는 값: 정류장 위치들, 입력 i → 정류장 번호 */
export function mergeStops(ys: number[], minGap: number) {
  const stops: number[] = [];
  const of = ys.map((y) => {
    if (stops.length && y - stops[stops.length - 1] < minGap) return stops.length - 1;
    stops.push(y);
    return stops.length - 1;
  });
  return { stops, of };
}
/** 스크롤 위치(px) → 구간과 그 안 진행(0..1) */
export function segAt(segs: Seg[], y: number): { seg: Seg; t: number } {
  const seg = segs.find((s) => y < s.b) ?? segs[segs.length - 1];
  return { seg, t: Math.min(1, Math.max(0, (y - seg.a) / (seg.b - seg.a || 1))) };
}
/** 정류장 i 머무름 가운데의 스크롤 위치(구역 버튼). 정류장 0은 트랙 맨 위 */
export const dwellY = (segs: Seg[], i: number) => { const s = segs.find((q) => q.kind === 'dwell' && q.from === i)!; return i === 0 ? 0 : (s.a + s.b) / 2; };

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** 이동 포즈: 목표점 직선 + ease. 거리가 같으면 줌 일정(세로 화면 표제란으로 가는 마지막 이동만 거리가 달라 로그 보간) */
export const travelPose = (a: Pose, b: Pose, t: number): Pose => lerpPose(a, b, ease(t));

if (import.meta.env.DEV) {
  const all = ['02', '03', '04', '05', '06', '07', '08', '09'];
  for (const nums of [all, all.slice(0, 6), ['02', '03', '05', '08'], ['02', '03'], ['04']]) {
    for (let s = 1; s <= 20; s++) {
      const p = makePlan(nums, rng(s));
      console.assert(new Set(p.cells.values()).size === nums.length && [...p.cells.values()].every((c) => c >= 0 && c < CELLS), 'tour: 칸 중복·범위', nums, s);
      console.assert(p.order.join() === [...nums].sort().join(), 'tour: 방문 순서 ≠ 챕터 순서', nums);
    }
  }
  const { segs, total } = segments([[0, 0], [300, 0], [300, 400], [900, 400]], 1000);
  console.assert(segAt(segs, 0).seg.kind === 'dwell' && segAt(segs, 0).seg.from === 0 && segAt(segs, total + 5).seg.from === 3, 'tour: 트랙 0 = 첫 정류장, 끝 = 마지막(표제란)');
  const len = (i: number) => segs.find((q) => q.kind === 'move' && q.to === i)!;
  console.assert(Math.abs((len(3).b - len(3).a) / (len(2).b - len(2).a) - 600 / 400) < 1e-9, 'tour: 이동 길이 ∝ 화면 거리');
  console.assert(makePlan(all, rng(7)).order.length === 8 && cellDist(0, 7) === 4, 'tour: 거리');
  console.assert(segments([[0, 0], [0, 500]], 800).total === segments([[0, 0], [0, 500]], 800, T).total, 'tour: 기본 길이 상수 = 청사진 값');
  const m = mergeStops([0, 0, 482, 558], 217);
  console.assert(m.stops.join() === '0,482' && m.of.join() === '0,0,1,1', 'tour: 가까운 정류장 합치기');
}
