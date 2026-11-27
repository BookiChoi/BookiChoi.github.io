/** timeline.json의 앵커: 섹션 진행도 sec(0..6 연속) → 영상 시간 t(초). sec 오름차순 */
export type Anchor = { sec: number; t: number };

/** 앵커 사이는 구간별 선형, 범위 밖은 끝값. t가 같은 앵커 둘을 두면 그 구간에서 영상이 멈춘다 */
export function timeAt(a: readonly Anchor[], sec: number): number {
  if (sec <= a[0].sec) return a[0].t;
  for (let i = 1; i < a.length; i++) {
    if (sec <= a[i].sec) {
      const p = a[i - 1];
      return p.t + ((a[i].t - p.t) * (sec - p.sec)) / Math.max(1e-6, a[i].sec - p.sec);
    }
  }
  return a[a.length - 1].t;
}

/** ?debug에서 한 번: timeAt 자체 점검(실패하면 콘솔에 assert) */
export function checkTimeAt(): void {
  const a = [{ sec: 0, t: 0 }, { sec: 1, t: 10 }, { sec: 2, t: 10 }, { sec: 3, t: 16 }];
  const cases: [number, number][] = [[-1, 0], [0.5, 5], [1.5, 10], [2.5, 13], [9, 16]];
  for (const [sec, t] of cases) console.assert(Math.abs(timeAt(a, sec) - t) < 1e-9, `timeAt(${sec}) = ${timeAt(a, sec)}, expected ${t}`);
}
