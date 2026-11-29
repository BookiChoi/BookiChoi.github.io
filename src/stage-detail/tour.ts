// 청사진 카메라 여행(three 없음, 순수 계산): 스크롤 트랙 구간, 구간 안 평이동 보간.
// 정류장 = 프로젝트 그림의 칸(읽는 순서, blueprints/*.ts) + 마지막 표제란. 숫자는 desk.config.ts desk3d.tour
import { DESK } from './desk.config';
import { lerpPose, type Pose } from './rig';

const T = DESK.desk3d.tour;

/**
 * 트랙 구간: 정류장 0 머무름 → (이동 → 정류장 i 머무름) ….
 * stops는 정류장 화면 좌표(px, 같은 줌 기준)라 이동 길이가 화면에서 움직이는 거리에 비례한다(이동 속도 일정)
 */
export interface Seg { kind: 'dwell' | 'move'; from: number; to: number; a: number; b: number }
export function segments(stops: [number, number][], viewH: number) {
  const segs: Seg[] = [];
  let y = 0;
  const push = (kind: Seg['kind'], from: number, to: number, len: number) => { segs.push({ kind, from, to, a: y, b: y + len }); y += len; };
  stops.forEach((p, i) => {
    if (i > 0) push('move', i - 1, i, Math.max(T.minMovePx, Math.hypot(p[0] - stops[i - 1][0], p[1] - stops[i - 1][1]) * T.scrollPerPx));
    push('dwell', i, i, T.dwellVh * viewH);
  });
  return { segs, total: y };
}

/** 스크롤 위치(px) → 구간과 그 안 진행(0..1) */
export function segAt(segs: Seg[], y: number): { seg: Seg; t: number } {
  const seg = segs.find((s) => y < s.b) ?? segs[segs.length - 1];
  return { seg, t: Math.min(1, Math.max(0, (y - seg.a) / (seg.b - seg.a || 1))) };
}
/** 정류장 i 머무름 가운데의 스크롤 위치(구역 버튼). 정류장 0은 트랙 맨 위 */
export const dwellY = (segs: Seg[], i: number) => { const s = segs.find((q) => q.kind === 'dwell' && q.from === i)!; return i === 0 ? 0 : (s.a + s.b) / 2; };

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** 이동 포즈: 목표점 직선 + ease. 거리가 다르면(칸마다 zoom) 로그 보간 */
export const travelPose = (a: Pose, b: Pose, t: number): Pose => lerpPose(a, b, ease(t));

if (import.meta.env.DEV) {
  const { segs, total } = segments([[0, 0], [300, 0], [300, 400], [900, 400]], 1000);
  console.assert(segAt(segs, 0).seg.kind === 'dwell' && segAt(segs, 0).seg.from === 0 && segAt(segs, total + 5).seg.from === 3, 'tour: 트랙 0 = 첫 정류장, 끝 = 마지막(표제란)');
  const len = (i: number) => segs.find((q) => q.kind === 'move' && q.to === i)!;
  console.assert(Math.abs((len(3).b - len(3).a) / (len(2).b - len(2).a) - 600 / 400) < 1e-9, 'tour: 이동 길이 ∝ 화면 거리');
}
