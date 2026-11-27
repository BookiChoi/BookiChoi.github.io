/**
 * timeline.json의 앵커. sec가 있으면 그 섹션 top이 화면 top에 닿을 때 이 프레임(t초)이 보인다. 없으면 섹션과 무관한 키프레임.
 * hold: 이 위치부터 같은 프레임에 멈춰 있는 스크롤 거리(화면 높이 배수). 첫 앵커는 sec 0이어야 한다
 */
export type Anchor = { sec?: number; t: number; hold?: number };
/** 스크롤 px(x) → 영상 시간(t) */
export type Point = { x: number; t: number };
export type Layout = { tops: number[]; runways: number[]; points: Point[] };

/** 점 사이는 구간별 선형, 범위 밖은 끝값. t가 같은 두 점 사이는 멈춘다 */
export function timeAt(p: readonly Point[], x: number): number {
  if (x <= p[0].x) return p[0].t;
  for (let i = 1; i < p.length; i++) {
    if (x <= p[i].x) return p[i - 1].t + ((p[i].t - p[i - 1].t) * (x - p[i - 1].x)) / Math.max(1e-6, p[i].x - p[i - 1].x);
  }
  return p[p.length - 1].t;
}

/**
 * 섹션 배치(S0 top = 0 기준 px). 앵커 위치 = 직전 정지 끝 + pps × Δt(단, 직전 섹션 아래 끝보다 위로는 못 간다).
 * 앵커가 없는 뒤쪽 섹션(S6)은 마지막 정지가 끝난 뒤 화면 아래에서 올라오기 시작하도록 top = 정지 끝 + 1화면.
 * heights: 섹션 높이(런웨이 제외), unit: 화면 높이(100svh). 앵커가 잘못되면 null
 */
export function layout(anchors: readonly Anchor[], heights: readonly number[], unit: number, pps: number): Layout | null {
  if (anchors[0]?.sec !== 0) return null;
  const n = heights.length;
  const tops: number[] = new Array(n).fill(NaN);
  const points: Point[] = [];
  let holdEnd = 0; // 직전 정지 끝
  let floor = 0; // 직전에 놓은 섹션의 아래 끝
  let placed = -1;
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i];
    const x = i === 0 ? 0 : Math.max(holdEnd + pps * (a.t - anchors[i - 1].t), floor);
    if (a.sec !== undefined) {
      if (a.sec !== placed + 1 || a.sec >= n) return null; // 섹션은 0부터 차례로
      tops[a.sec] = x;
      floor = x + heights[a.sec];
      placed = a.sec;
    }
    holdEnd = x + (a.hold ?? 0) * unit;
    points.push({ x, t: a.t });
    if (holdEnd > x) points.push({ x: holdEnd, t: a.t });
  }
  let next = Math.max(holdEnd + unit, floor);
  for (let s = placed + 1; s < n; s++) {
    tops[s] = next;
    next += heights[s];
  }
  const runways = tops.slice(1).map((top, i) => Math.max(0, top - (tops[i] + heights[i])));
  return { tops, runways, points };
}

/** ?debug에서 한 번: 계획표 수치(pps 250, 화면 720)와 timeAt 자체 점검. 실패하면 콘솔 assert */
export function checkTimeline(): void {
  const anchors: Anchor[] = [
    { sec: 0, t: 0, hold: 1 }, { sec: 1, t: 12.08 }, { sec: 2, t: 18.1 }, { sec: 3, t: 24.2 },
    { sec: 4, t: 30.2 }, { sec: 5, t: 36.3, hold: 1 }, { t: 48.3, hold: 1 },
  ];
  const r = layout(anchors, [720, 720, 720, 720, 720, 720, 2000], 720, 250);
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  const tops = [0, 3740, 5245, 6770, 8270, 9795, 14955];
  console.assert(!!r && r.tops.every((v, i) => near(v, tops[i])), 'layout tops', r?.tops);
  console.assert(!!r && near(r.runways[0], 3020) && near(r.runways[5], 4440), 'layout runways', r?.runways);
  if (r) {
    const cases: [number, number][] = [[-5, 0], [720, 0], [3740, 12.08], [10000, 36.3], [10515, 36.3], [13515, 48.3], [14235, 48.3], [99999, 48.3]];
    for (const [x, t] of cases) console.assert(near(timeAt(r.points, x), t), `timeAt(${x}) = ${timeAt(r.points, x)}, expected ${t}`);
    console.assert(timeAt(r.points, 721) > 0, 'time moves right after S0');
  }
  console.assert(layout([{ sec: 1, t: 0 }], [1, 1], 1, 1) === null, 'first anchor must be sec 0');
}
