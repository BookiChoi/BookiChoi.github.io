// 상세 페이지 책상 장면(종이 → 청사진)의 숫자를 모두 여기 둔다. 사진이 바뀌면 image와 rects만 고치면 된다.
// 쓰는 곳: [slug].astro(첫 렌더용 CSS 변수), camera.ts, scene.ts, blueprint.ts. WebGL 없음(CSS transform, SVG).

/** 사진 폭·높이 대비 비율(0..1) */
export interface Rect { x0: number; y0: number; x1: number; y1: number }

export const DESK = {
  image: { src: '/detail/desk-3168.webp', w: 3168, h: 1344 },

  // 측정: 원본 PNG에서 밝기·색 임계로 대략 경계를 찾고, 그 ±8px 안 밝기 기울기 최대 지점을 행 41줄·열 31~41줄마다 구해 중앙값.
  // 청사진 오른쪽·아래와 종이 아래는 바로 밖에 그림자 꼬리가 있어 단면에서 시트 끝 픽셀(급변 지점)로 확정했다. 기울기(회전)는 1px 이내로 0
  rects: {
    paper: { x0: 0.11, y0: 0.0889, x1: 0.3578, y1: 0.9059 } as Rect, // px 348.5, 119.5, 1133.5, 1217.5
    blueprint: { x0: 0.4108, y0: 0.0891, x1: 0.8963, y1: 0.9059 } as Rect, // px 1301.5, 119.7, 2839.5, 1217.5
  },

  /** 종이·청사진이 화면에 맞을 때 차지하는 비율(가로, 세로). 카메라 확대는 이 맞춤 배율을 넘지 않는다 */
  fit: { w: 0.9, h: 0.86 },

  // 도착 다이브(full 모드). 시작 = 책상 전체가 보이는 크기 × startScale, rotateX startTiltDeg(0이면 순수 탑뷰 줌인)
  intro: { startScale: 0.82, startTiltDeg: 24, perspectivePx: 1400, durationMs: 1300, easing: 'cubic-bezier(0.22, 0.7, 0.18, 1)', textFadeMs: 450, imageWaitMs: 1500, vtWaitMs: 2500 },
  introMobile: { startScale: 0.86, durationMs: 1000, easing: 'cubic-bezier(0.22, 0.7, 0.18, 1)' }, // 기울기 없이 줌인 + 페이드

  // 스크롤 패닝(full). 트랙 진행 0..1에서 [0, paperEnd] 종이 머무름, [paperEnd, blueEnd] 패닝, 그 뒤 청사진 머무름
  pan: { trackVh: 320, paperEnd: 0.18, blueEnd: 0.78, zoomOut: 0.16, textOut: [0, 0.14], blueIn: [0.86, 1] as [number, number] },

  // reduced-motion: 패닝·줌·기울기 없이 이 진행값을 넘으면 opacity 크로스페이드
  reduced: { switchAt: 0.45, fadeMs: 350 },

  /** 사진 가장자리를 사이트 배경색으로 녹이는 폭(판 크기 대비), 화면 가장자리 radial 비네트 세기 */
  vignette: { edge: 0.05, screen: 0.55 },

  // 모바일(세로 화면): 종이 크롭 판 → 아래로 청사진 크롭 판. 같은 사진을 <img> 위치로 자른다
  mobile: {
    paperMargin: 0.012, // 종이 크롭에 책상을 조금 남기는 여백(사진 폭 대비)
    blueEdge: 0.015, // 청사진 판 가장자리 녹임(판 크기 대비). 판이 화면을 채워 vignette.edge(5%)면 표제란 아래 행이 흐려진다
    gapVh: 0.35, // 두 판 사이 어두운 간격(화면 높이 대비). 판 가장자리는 vignette.edge로 녹는다
    zones: { cols: 2, rows: 4 },
  },

  /** 종이 위 글: 종이 맞춤 배율에서 화면 글자 크기(px). 여백·간격은 em이라 같이 커진다(detail.css) */
  paper: { fontPx: 14, fontPxMobile: 10.5 }, // 모바일은 종이가 폭에 맞아 세로 약 490px뿐이라 작게(확대 상한 때문에 종이를 키울 수 없다)

  blueprint: {
    unit: 1000, // SVG 좌표 폭
    grid: { minor: 20, major: 100 },
    inset: 28, // 테두리 안쪽 여백
    titleBlock: { w: 380, rowH: 26 }, // 오른쪽 아래 표제란(행 수는 메타 수 + 제목)
    zones: { cols: 4, rows: 2, gap: 22 },
    /** 세로 화면: 좌표 폭을 화면 px에 가깝게 잡아 글자·선이 너무 작아지지 않게 */
    mobile: { unit: 420, inset: 14, gap: 12 },
  },
} as const;

/** 첫 렌더(JS 모듈 전)에 CSS가 인트로 시작 상태를 그리도록 넘기는 변수. 원본 숫자는 위 DESK 하나 */
export function deskCssVars(): string {
  const { image, rects, intro, vignette } = DESK;
  const p = rects.paper;
  const b = rects.blueprint;
  const pct = (v: number) => `${(v * 100).toFixed(3)}%`;
  return [
    `--desk-ar: ${image.w} / ${image.h}`,
    `--desk-ratio: ${(image.w / image.h).toFixed(5)}`,
    `--intro-s: ${intro.startScale}`,
    `--intro-tilt: ${intro.startTiltDeg}deg`,
    `--desk-persp: ${intro.perspectivePx}px`,
    `--edge: ${pct(vignette.edge)}`,
    `--vig: ${vignette.screen}`,
    `--paper-l: ${pct(p.x0)}`,
    `--paper-t: ${pct(p.y0)}`,
    `--paper-w: ${pct(p.x1 - p.x0)}`,
    `--paper-h: ${pct(p.y1 - p.y0)}`,
    `--bp-l: ${pct(b.x0)}`,
    `--bp-t: ${pct(b.y0)}`,
    `--bp-w: ${pct(b.x1 - b.x0)}`,
    `--bp-h: ${pct(b.y1 - b.y0)}`,
    `--track: ${DESK.pan.trackVh}svh`,
    `--text-fade: ${intro.textFadeMs}ms`,
    `--fade-ms: ${DESK.reduced.fadeMs}ms`,
  ].join('; ');
}
