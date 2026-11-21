// 상세 페이지 책상 장면(종이 → 청사진)의 숫자를 모두 여기 둔다. 사진이 바뀌면 image와 rects만 고치면 된다.
// 쓰는 곳: [slug].astro(첫 렌더용 CSS 변수), camera.ts, scene.ts, blueprint.ts. WebGL 없음(CSS transform, SVG).

/**
 * 소품 하나. x, z: 상판 가운데 기준 위치(m, floor는 바닥 위 같은 좌표), widthM: 판 폭(높이는 이미지 비율).
 * flat: 상판 위에 눕는다(rotationDeg = y축 회전). upright: 상판 위에 서고 선택 화면 카메라 쪽을 한 번만 향한다(+ rotationDeg).
 * floor: 바닥에 선다(방향 규칙은 upright와 같음). shadow: 그림자(upright·floor는 그림자 지도 + 밑동 접촉 그림자, flat은 접촉 그림자)
 */
export interface PropDef { src: string; kind: 'flat' | 'upright' | 'floor'; x: number; z: number; widthM: number; rotationDeg: number; shadow: boolean }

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

  // ---- 3D 책상(기본 모드, ?flat이면 위의 사진 패닝). 단위 m, y 위, 보는 사람은 +z 쪽. 책상 상판 가운데가 (0, table.height, 0) ----
  desk3d: {
    table: {
      w: 1.2, d: 0.7, thick: 0.03, height: 0.75, radius: 0.004, // 상판(윗면 모서리 반경 = 두께 방향 모따기)
      leg: 0.035, legRadius: 0.003, legInset: 0.05, // 다리 단면·모따기, 상판 모서리에서 들인 거리. 재질은 상판과 같은 나무
      shelf: { on: true, y: 0.16, thick: 0.018 }, // 다리 사이 하단 나무 판(on으로 켜고 끔)
      // 상판 질감: src를 '/detail/desk-top-….webp'(21:9, 시트 없는 빈 책상 사진)로 바꾸면 그 사진을 쓴다. null이면 color + 결 노이즈
      top: { src: '/detail/desk-top-3168.webp' as string | null, color: '#c4ae92', grain: 0.07 }, // 사진은 상판 비율(w:d)로 가운데 cover 크롭. 다리·선반은 같은 사진의 일부를 잘라 쓴다
    },
    // 시트: 사진 측정(rects)에서 종이 폭 = A4 210mm로 환산하면 둘 사이 틈 0.053 × 3168px ≈ 168px ≈ 45mm.
    // 질감은 canvas로 만든다(균일한 바탕 + 약한 결 + 가장자리 하이라이트). curlM: 모서리가 들리는 최대 높이(정점 변위)
    sheets: {
      thick: 0.0006,
      gap: 0.045,
      curlM: 0.002,
      paper: { w: 0.21, d: 0.297, color: '#efe9dc', grain: 0.05 }, // A4 세로
      blueprint: { w: 0.42, d: 0.297, color: '#0a1c36', grain: 0.06 }, // A3 가로
    },
    // 방: 책상 뒤 벽(따뜻한 오프화이트) + 걸레받이 + 나무 마루. 안개·배경도 따뜻한 벽 계열이라 검은 허공이 생기지 않는다
    room: {
      wall: { back: 1.2, w: 8, h: 2.8, color: '#efe8dc' }, // back: 상판 뒤 모서리에서 벽까지
      baseboard: { h: 0.08, thick: 0.015, color: '#ddd3c4' },
      floor: { size: 12, color: '#a88a6a', plankW: 0.14, plankL: 1.2, texM: 2.4 }, // texM: 바닥 질감 한 장이 덮는 크기(m, 반복)
      fog: { color: '#e9e0d2', near: 4, far: 11 },
      vignette: { max: 0.25, color: '#3a2c20' }, // 화면 가장자리 부드러운 어둠(카메라에 붙인 판)
    },
    light: {
      key: { dir: [-1.4, 1.9, 0.45] as const, color: '#fff2e0', intensity: 2.6 }, // 왼쪽 위, 약간 앞 창문(약 5000K 느낌). 뒤에서 오면 벽에 빛이 닿지 않는다
      hemi: { sky: '#fff4e6', ground: '#9a7d60', intensity: 1.6 },
      shadow: { map: 2048, mapMobile: 1024, radius: 10, bias: -0.0004, extent: 2.2 }, // PCF + radius(three 0.187에서 PCFSoft는 없어졌다). extent: 벽까지
      sheetShadow: { margin: 0.18, opacity: 0.3, offset: [0.005, -0.003] as const }, // 시트 접촉 그림자 판(흐린 사각형). offset은 빛 반대쪽(+x, −z)
      // 벽에 창문 빛이 닿은 흐린 사다리꼴(가산 블렌딩 판). x, y: 벽 위 가운데(m), w·h: 크기, skew: 아래가 오른쪽으로 밀리는 정도
      windowPatch: { on: true, x: -1.1, y: 1.55, w: 1.1, h: 1.3, skew: 0.35, opacity: 0.15, color: '#fff3dc' },
    },
    render: { dprMax: 2, dprMaxMobile: 1.5, exposure: 1.45 }, // Neutral 톤매핑 노출(밝은 낮의 방)
    camera: {
      fov: 35,
      // 인트로: 사람 눈높이(바닥 1.6m)에서 책상 앞 2.2m → 고도 atan(0.85 / 2.2) ≈ 21°. 약 4초 동안 가까워지고 고도가 select로 올라간다
      intro: { eyeY: 1.6, back: 2.2, azimDeg: -14, durationMs: 4000, ease: 'inOutCubic' as const },
      // 선택 화면: 고도 45~70° 사이(기본 60). 시트 묶음 + 둘레 fitMarginM(소품 자리)이 화면 폭(세로 화면은 높이도)의 fitFrac 안에 들어오는 거리
      select: { elevDeg: 60, azimDeg: 0, fitFrac: 0.8, fitMarginM: 0.15 }, // fitFrac 0.8이면 시트 묶음만으로는 화면 폭의 약 55%
    },
    lift: { height: 0.012, ms: 200, ease: 'outCubic' as const, shadowGrow: 0.18, shadowGain: 0.35 }, // 호버 뜸(150~250ms), 뜰수록 그림자가 커지고 진해진다
    // 기웃거림(선택 화면, 마우스만): 포인터 위치 × 진폭만큼 카메라 각도를 옮기고 지수 감쇠로 따라간다. 놓으면 0으로
    peek: { azimDeg: 2.5, elevDeg: 1.6, follow: 5, settle: 0.002 }, // follow: 초당 감쇠 계수, settle: 이 각도(도) 안이면 멈춘 것으로 본다
    // 소품 자리(다음 단계 에셋). 알파 있는 PNG/WebP 한 장 = 판 하나. 비어 있으면 아무것도 그리지 않는다
    props: [] as PropDef[],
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
