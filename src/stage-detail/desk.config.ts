// 상세 페이지 책상 장면(종이 → 청사진)의 숫자를 모두 여기 둔다. 사진이 바뀌면 image와 rects만 고치면 된다.
// 쓰는 곳: [slug].astro(첫 렌더용 CSS 변수), camera.ts, scene.ts, blueprint.ts. WebGL 없음(CSS transform, SVG).

/**
 * 소품 하나. x, z: 상판 가운데 기준 위치(m, floor는 바닥 위 같은 좌표), heightM(실제 높이) 또는 widthM(판 폭) 하나로 크기를 정하고 나머지는 이미지 비율.
 * flat: 상판 위에 눕는다(rotationDeg = y축 회전). upright: 상판 위에 서고 선택 화면 카메라 쪽을 한 번만 향한다(+ rotationDeg).
 * floor: 바닥에 선다(방향 규칙은 upright와 같음). shadow: 그림자(upright·floor는 그림자 지도 + 밑동 접촉 그림자, flat은 접촉 그림자).
 * src: null이면 요청 없이 건너뛴다(에셋이 오면 '/detail/props/….webp'만 채운다). baseY: 상판·바닥이 아닌 높이에 놓을 때(책장 위 등)
 */
export interface PropDef { name: string; src: string | null; kind: 'flat' | 'upright' | 'floor'; x: number; z: number; widthM?: number; heightM?: number; rotationDeg: number; shadow: boolean; baseY?: number }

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
    titleBlock: { w: 380, rowH: 26 }, // 본문 칸이 없는 프로젝트의 표제란(오른쪽 아래, 행 수 = 메타 수 + 제목). 칸이 있으면 자리는 blueprints/*.ts
  },

  // ---- 3D 책상(기본 모드, ?flat이면 위의 사진 패닝). 단위 m, y 위, 보는 사람은 +z 쪽. 책상 상판 가운데가 (0, table.height, 0) ----
  desk3d: {
    // 책상: 벽에 붙임(room.wall.gap). 상판 아래 앞쪽에 서랍 상자(apron) + 서랍 앞판 2 + 손잡이
    table: {
      w: 1.2, d: 0.7, thick: 0.03, height: 0.75, radius: 0.004, // 상판(윗면 모서리 반경 = 두께 방향 모따기)
      leg: 0.035, legRadius: 0.003, legInset: 0.05, // 다리 단면·모따기, 상판 모서리에서 들인 거리. 재질은 상판과 같은 나무
      // 상판 질감: src를 '/detail/desk-top-….webp'(21:9, 시트 없는 빈 책상 사진)로 바꾸면 그 사진을 쓴다. null이면 color + 결 노이즈
      top: { src: '/detail/desk-top-3168.webp' as string | null, color: '#c4ae92', grain: 0.07 }, // 사진은 상판 비율(w:d)로 가운데 cover 크롭. 다리·서랍은 같은 사진의 일부를 잘라 쓴다
      drawers: { apronH: 0.12, apronDepth: 0.55, frontW: 0.42, frontH: 0.105, frontT: 0.02, xs: [-0.24, 0.24], knobR: 0.012, tint: '#d9c9b6' }, // tint: 상판보다 약간 어둡게(사진 질감 × 색)
    },
    // 시트: 사진 측정(rects)에서 종이 폭 = A4 210mm로 환산하면 둘 사이 틈 0.053 × 3168px ≈ 168px ≈ 45mm.
    // 질감은 canvas로 만든다(균일한 바탕 + 약한 결 + 가장자리 하이라이트). curlM: 모서리가 들리는 최대 높이(정점 변위)
    sheets: {
      thick: 0.0006,
      gap: 0.045,
      curlM: 0.002,
      // 결과 종이 묶음: 슬롯마다 [dx m, dz m, 회전°](슬롯 0 = 맨 위, 어긋남 없음: 읽기 HTML 종이가 이 장에 겹친다). step: 장 사이 높이
      stack: { step: 0.0008, off: [[0, 0, 0], [0.006, 0.004, 2.4], [-0.005, 0.007, -1.8], [0.007, -0.003, 1.3]] as [number, number, number][] },
      // 묶음의 장 = 본문 챕터 번호(1장 01, 2장 07, 3장 08, 4장 10). 슬롯 수와 같아야 한다
      pages: ['01', '07', '08', '10'],
      // 종이 질감 긴 변 px(장마다 한 장, 진짜 글을 그린다): 데스크톱은 넘김 중 읽기 포즈에서 흐리지 않게 크게, 모바일은 메모리 때문에 작게
      paperTex: { desktop: 2048, mobile: 1024 },
      paper: { w: 0.21, d: 0.297, color: '#efe9dc', grain: 0.05 }, // A4 세로
      blueprint: { w: 0.42, d: 0.297, color: '#0a1c36', grain: 0.06 }, // A3 가로
    },
    // 책상 위 절차적 물건(시트 히트테스트를 가리지 않는 자리). x, z: 상판 가운데 기준, rotDeg: y축 회전
    deskItems: {
      pencil: { x: -0.43, z: 0.12, len: 0.17, r: 0.0035, rotDeg: 25, color: '#d8b483', tip: '#3a3530' },
      memo: { x: 0.47, z: 0.1, w: 0.1, d: 0.14, rotDeg: -8, color: '#f4efe2', line: '#b9c4d2' },
    },
    // 방: 뒤 벽(창문) + 걸레받이 + 나무 마루 + 오른쪽 책장 + 앞쪽 의자. 안개·배경도 따뜻한 벽 계열이라 검은 허공이 생기지 않는다
    room: {
      // glow: 벽 자체 밝기(emissive 세기). 키라이트가 창문 쪽(뒤)에서 와서 앞을 향한 벽면은 환경광만 받아 회베이지로 가라앉기 때문
      wall: { gap: 0.02, w: 8, h: 2.8, color: '#f3eee6', glow: 0.35 }, // gap: 상판 뒤 모서리와 벽 사이(벽에 붙인 책상)
      baseboard: { h: 0.08, thick: 0.015, color: '#f8f6f2' },
      floor: { size: 12, color: '#a88a6a', plankW: 0.14, plankL: 1.2, texM: 2.4 }, // texM: 바닥 질감 한 장이 덮는 크기(m, 반복)
      fog: { color: '#e9e0d2', near: 5, far: 13 },
      vignette: { max: 0.25, color: '#3a2c20' }, // 화면 가장자리 부드러운 어둠(카메라에 붙인 판)
      // 창문: 뒤 벽 왼쪽(책상 왼쪽 위 ~ 왼쪽 바깥). 유리는 하늘 그라데이션(빛 계산 없음, 글자 없음)
      window: {
        cx: -0.7, bottom: 0.95, w: 0.9, h: 1.1, frame: 0.05, depth: 0.04, color: '#f7f5f0', sky: ['#bcd7ef', '#e3eef6', '#f6f1e6'] as const,
        // 창밖 풍경("포털"): 유리 뒤 distanceM(m)에 폭 widthM(m, 높이는 이미지 비율)의 가상 평면을 두고 카메라에서 유리 너머로 본다.
        // 로드 전·실패 시에는 sky 그라데이션, 로드되면 fadeMs 동안 크로스페이드. 모바일은 srcMobile(폭 640).
        // edgeSoft: 이미지 밖(uv 단위)으로 이만큼 넘으면 가장자리 줄을 가장 넓게(±0.3 uv) 흐린다(번진 하늘·땅 색). haze: 유리 앞 흰 판 불투명도(낮 햇빛 번짐)
        view: { src: '/detail/view.webp', srcMobile: '/detail/view-640.webp', fadeMs: 400, distanceM: 4, widthM: 6, edgeSoft: 0.12, haze: 0.1 }, // D 4·폭 6: 인트로 시작~선택 화면·peek 모두 이미지 안(M1i 측정)
      },
      // 벽 그림: 두께 있는 상자(뒤면이 벽에 닿음, 옆면 = 액자 틀 색) + 앞면 바로 앞(front) 사진 컷아웃 + 벽의 흐린 그림자 판.
      // 원점 = 그림 가운데, x, y 벽 위 위치(m), widthM 폭(높이는 이미지 비율), depthM 두께. inset: 상자를 사진 실루엣보다 안쪽으로(옆면이 삐져나오지 않게).
      // sideColor: art-*.webp 테두리 띠(바깥 2px 안쪽부터 6px, 알파 255, 밝기 중앙값 ±15%) 평균 — 레포 밖 ~/tools/shots/m1h-sample.mjs로 잼.
      // material: 사진 'basic'(사진에 구운 빛 그대로, color × basicColor) | 'standard'(방 조명을 받음)
      // shadow: 벽 앞 그림자 판. 크기 grow + depthM × depthGrow, 치우침 dx·dy × (1 + depthM × depthShift / |d|) — 두꺼울수록 그림자가 더 떨어져 보이게
      art: {
        front: 0.0003, inset: 0.001, material: 'basic' as 'basic' | 'standard', basicColor: 0.95,
        shadow: { opacity: 0.22, dx: 0.01, dy: -0.014, grow: 0.04, depthGrow: 0.6, depthShift: 0.4 },
        items: [
          // 인트로 시작 화면 오른쪽 위(벽 높이 약 1.68 m 위)는 고정 이전/다음 내비 아래라 그보다 낮게. 아래 끝은 조명(1.13)·책장 위 소품(약 1.38) 위
          { src: '/detail/art-landscape.webp', x: 0.12, y: 1.52, widthM: 0.55, depthM: 0.025, sideColor: '#cca985' }, // 오크. x −0.155 ~ 0.395(창문 오른쪽 끝 −0.25보다 오른쪽)
          { src: '/detail/art-portrait.webp', x: 0.62, y: 1.5, widthM: 0.28, depthM: 0.025, sideColor: '#e9e3d7' }, // 크림. 풍경 옆, 조명 위
          { src: '/detail/art-square.webp', x: 1.08, y: 1.53, widthM: 0.2, depthM: 0.025, sideColor: '#1a1a1c' }, // 검정. 책장 위 액자(1.03)·화분(1.27) 사이 위
        ],
      },
      // 장식 책장: 책상 오른쪽, 벽에 붙임. 2열 × 3단 큐브, 칸 일부만 책(seed 고정, 글자 없음)
      // paint: 프레임(오프화이트 도장), backTint: 안쪽 뒷판(라이트 오크 = 상판 사진 × 밝은 색)
      bookshelf: { x0: 0.64, w: 0.8, h: 1.2, d: 0.3, cols: 2, rows: 3, board: 0.018, filled: 4, seed: 9, paint: '#ece7dd', backTint: '#f3ebdf', colors: ['#7d8c7a', '#a5856a', '#6f7c8f', '#b9a78b', '#8e6f6f', '#5f6b63'] as const },
      // 의자(뒤에서 보임): 좌판 가운데 z = seatZ. 좌판 앞끝(seatZ − seat/2)이 상판 앞 모서리(d/2)보다 안쪽 = 책상 밑으로 조금 밀어 넣음
      chair: { x: 0, seatZ: 0.52, seatY: 0.46, seat: 0.44, seatT: 0.05, backH: 0.42, backT: 0.04, legR: 0.012, fabric: '#c9bba3', legColor: '#6a5a48' }, // 귀리색 천(역광이어도 등받이가 죽지 않게 밝은 톤)
    },
    // 프로젝트 폴더 줄: 책상 뒤 벽을 따라 "현재 프로젝트를 뺀 다른 프로젝트" 파일철을 등(왼쪽 가장자리, 탭 쪽)이 카메라(+z)를 향하게 세운다.
    // 모양·서류 배치는 홈 S5와 같다(src/stage/coverArt.ts의 LAYOUT·arrange·sheetH를 import). 모든 파일철이 같은 크림색이고 프로젝트는 카드 마크로만 구분한다.
    // 줄: 왼쪽 끝 x0에 L자 북엔드, 간격 pitch로 오른쪽으로. 다음 파일철이 x1을 넘으면 멈춘다(cap ≈ (x1 − x0) / pitch).
    // 그보다 많은 프로젝트는 3D에 그리지 않는다(숨긴 nav의 <a> 링크에는 항상 전부 있다)
    rack: {
      x0: -0.55, x1: -0.05, backGap: 0.02, pitch: 0.04, gapStart: 0.004, // gapStart: 북엔드와 첫 파일철 사이
      unitM: 0.17, // LAYOUT 1 단위 = 파일철 폭(m). 높이 = 1.3 × unitM ≈ 0.221
      thick: [0.025, 0.03] as const, // 파일철 두께(서류 포함), slug seed로 이 범위 안에서
      tiltEvery: 3, tiltDeg: [1, 3] as const, // 대략 tiltEvery권마다 하나를 1~3° 기울인다(아래 모서리 축)
      bookend: { t: 0.004, h: 0.12, foot: 0.04, depth: 0.14, color: '#9c958c' }, // L자 북엔드(무광 웜그레이), 바닥 판은 줄 바깥 왼쪽으로(상판 왼쪽 모서리 −0.6 안)
      // 색: coverArt.ts의 C(export 안 됨)에서 복제 — 앞판 front, 뒤판·탭 back, 카드 테두리 cardBorder, 카드 안쪽 cardInner
      color: { front: '#e7dfd2', back: '#d9cfbf', cardBorder: '#f6f3ec', cardInner: '#1a1f27' },
      // 카드: 등 쪽 끝(카메라 쪽)에 카메라를 향해 세운 인화 카드. 마크를 카드에 꽉 차게(cardCanvas의 마크 부분을 잘라 키운다). 폭 < pitch라 이웃 카드와 겹치지 않는다
      card: { w: 0.036, h: 0.046, tiltDeg: 3, topBelow: 0.006 }, // topBelow: 카드 위 끝이 파일철 앞판 위 끝보다 이만큼 아래(서류 윗면 계단을 가리지 않게)
      liftM: 0.03, pullM: 0.02, // hover: 위로 liftM, 카메라 쪽(+z)으로 pullM
      swapDrop: 0.04, // 프로젝트 전환 때 줄로 돌아온 폴더가 내려오기 시작하는 높이
    },
    // 프로젝트 전환(M3): 시트가 riseLift(뜸 비율) 만큼 뜨며 backM 뒤로 빠지는 시간 outMs → 데이터 교체 → 내려앉기·폴더 미끄러짐 inMs. 데이터가 timeoutMs 안에 안 오면 일반 이동
    swap: { outMs: 200, inMs: 250, riseLift: 1.25, backM: 0.04, timeoutMs: 1500 },
    light: {
      // 키라이트: 창문 쪽(왼쪽 위 뒤). 상판 사진에 구운 빛과 같은 쪽. z를 −0.45로 얕게 두어 앞면(서랍, 의자 등받이, 폴더 표지, 책장 안)이 어둡지 않게
      key: { dir: [-1.2, 2.0, -0.45] as const, color: '#fff2e0', intensity: 2.6 },
      hemi: { sky: '#fff4e6', ground: '#9a7d60', intensity: 1.6 },
      shadow: { map: 2048, mapMobile: 1024, radius: 10, bias: -0.0004, extent: 2.2 }, // PCF + radius(three 0.187에서 PCFSoft는 없어졌다). extent: 책장·의자까지
      sheetShadow: { margin: 0.18, opacity: 0.3, offset: [0.005, 0.003] as const }, // 시트 접촉 그림자 판(흐린 사각형). offset은 빛 반대쪽(+x, +z)
      // 벽에 창문 빛이 닿은 흐린 사다리꼴(가산 블렌딩 판). 창문이 뒤 벽에 생겨 끈다(창문은 자기 벽을 비추지 않는다)
      windowPatch: { on: false, x: -1.1, y: 1.55, w: 1.1, h: 1.3, skew: 0.35, opacity: 0.15, color: '#fff3dc' },
    },
    render: { dprMax: 2, dprMaxMobile: 1.5, exposure: 1.45 }, // Neutral 톤매핑 노출(밝은 낮의 방)
    camera: {
      fov: 35,
      // 인트로: 사람 눈높이(바닥 1.6m)에서 책상 앞 3.2m → 고도 atan(0.85 / 3.2) ≈ 15°. 벽·창문·책장·책상·의자가 한 화면에. 약 4초 동안 select로
      intro: { eyeY: 1.6, back: 2.7, targetY: 1.0, azimDeg: -10, durationMs: 2000, ease: 'inOutCubic' as const, finishMs: 350, rampMs: 120 }, // 인트로 중 입력: 같은 경로를 rampMs 동안 서서히 빨라지는 시계로 돌려 남은 구간을 약 finishMs에 마무리(순간이동 없이) // targetY: 시작 시선 높이(창문 위 끝 2.05m가 잘리지 않게)
      // 선택 화면: 고도 45~70°. 시트 묶음 + 둘레 fitMarginM과 벽 위 showWallY 높이 두 점이 화면 폭(세로 화면은 높이도)의 fitFrac 안에 들어오는 거리
      select: { elevDeg: 50, azimDeg: 0, fitFrac: 0.95, fitMarginM: 0.12, showWallY: 1.1 },
    },
    // 읽기(종이·설계도를 고르면): 탑뷰 고도, 카메라 이동 시간, 오버레이 등장(이동 진행 appearAt부터 fadeInMs), 닫기(fadeOutMs 뒤 카메라 복귀),
    // reduced-motion 페이드, 화면 여백(px: 좌우 marginX, 위아래 marginY — 위에는 "책상으로" 버튼과 헤더가 들어간다), 종이 글자 크기 비율(오버레이 높이 740px에서 14px, 1단계와 같은 비)
    // 쪽 넘김(scene3d pageAnim): 맨 위 종이가 들리며(카메라 높이 × liftFrac, 최대 liftMax m) 화면 위로 나간다 slideMs(뒤로는 반대로 들어와 덮는다)
    page: { slideMs: 500, liftFrac: 0.12, liftMax: 0.26, navMinPx: 60, // navMinPx: 종이 왼쪽 여백이 이보다 좁으면 쪽 이동 알약을 아래 한 줄로
      // 휠: 제스처 하나 = 한 쪽. 마지막 wheel 뒤 gestureGapMs 넘게 조용하면 새 제스처. 같은 방향 deltaY를 모아 wheelThreshold를 넘으면 넘기고 slideMs + lockMs 동안 잠근다.
      // wheelThreshold 60: 마우스 휠 한 칸(약 100px)이 혼자서도 넘기게(칸마다 새 제스처라 누적이 이어지지 않는다)
      gestureGapMs: 160, wheelThreshold: 60, lockMs: 600,
      // 트랙패드 관성 꼬리(손을 뗀 뒤 1~3초, 16ms 안팎 간격으로 줄어드는 wheel) 안의 새 스와이프: |deltaY|가 이 제스처의 최소값 × surgeRatio 이상이고 surgeMinPx 이상이면
      // 간격이 gestureGapMs 미만이어도 새 제스처로 본다(관성은 줄어들기만 하므로 다시 커지면 손가락이 새로 민 것). swipePx: 터치 세로 스와이프로 넘기는 최소 거리
      surgeRatio: 2, surgeMinPx: 8, swipePx: 40,
      // 그림의 만질 수 있는 영역(겹친 컨트롤): 누르는 칸의 최소 크기 hitPx(보이는 사각형이 작아도), 끌기 값이 달라붙는 거리 snapPx(화면 px)
      hitPx: 44, snapPx: 8 },
    read: { elevDeg: 89, moveMs: 700, appearAt: 0.85, fadeInMs: 250, fadeOutMs: 150, reducedFadeMs: 350, marginX: 48, marginY: 76, fontPerPx: 14 / 740 },
    // 청사진 읽기(scene3d bindPan): 끌어서 이동(마우스·한 손가락, 터치는 놓으면 관성 inertiaMs)·줌(휠·핀치, zoomFollow = 휠 줌 추종 초당 감쇠).
    // 줌 범위: far = 시트 전체가 버튼이 가리지 않는 띠에 들어오는 거리, near = 가장 작은 글자(blueprintKit MIN_TEXT)가 화면 maxFontPx(터치 maxFontPxTouch)가 되는 거리.
    // 띠: 가로 화면은 왼쪽 탭 바 오른쪽(+ navGapPx), 세로 화면은 위 portraitTopPx(닫기 버튼)와 아래 탭 바 사이. 열 때·탭을 바꿀 때는 시트 전체(far).
    // 클램프: 띠가 시트 밖(책상)을 보지 않게, 기울기(1°) 여유 edgePx. glide: 시트 전체로 돌아가는 시간 = clamp(minMs, maxMs, 화면 이동 px × msPerPx)
    // 결과 종이 읽기(scene3d paperMetrics): 3D 종이만 본다. 카메라는 A4 한 장이 통째로 들어오는 탑뷰에 고정, 화면 여백(px)은 좌우 marginX(세로 화면 mobileMarginX), 위아래 marginY.
    // 종이 오른쪽 끝이 오른쪽 위 "책상으로" 버튼 칸(화면 오른쪽에서 closeW px)에 걸리는 좁은 화면은 위아래 marginYClose(버튼 아래 끝 92px + 8, 아래 한 줄 알약 60px보다 크다).
    // 글자 = 종이 투영 높이 × fontPerPx(1440×900에서 약 18px), 최소 minFontPx. elevDeg: 기울기(키스톤)가 거의 없게.
    // 끌어서 이동·줌은 청사진과 같은 코드(tour의 zoomFollow·inertiaMs·glide·edgePx). maxZoom: 줌 상한(전체 보기 대비, 질감 해상도가 모자라면 더 낮다: scene3d paperZoomMax)
    paperTour: { elevDeg: 89.9, maxZoom: 2.5, marginX: 48, marginY: 24, marginYClose: 100, closeW: 158, mobileMarginX: 12, fontPerPx: 18 / 852, minFontPx: 13 },
    // 유도 빛(scene3d, detail.css .desk-glow): 선택 화면에서 종이·청사진 가장자리 맥동. 처음 pulses번(주기 periodMs) → 멈춤(쉬는 밝기 0),
    // 읽기·전환에서 돌아오면 1번, 입력이 idleMs 동안 없으면 약하게 idlePulses번. 판은 투영 사각형 + padPx. 밝기(최고·hover·reduced 정적)는 detail.css
    glow: { pulses: 3, periodMs: 2400, idleMs: 15000, idlePulses: 2, padPx: 24 },
    tour: { fitX: 0.96, fitY: 0.86, portraitTopPx: 56, navGapPx: 8, edgePx: 2, maxFontPx: 28, maxFontPxTouch: 22, zoomFollow: 14, inertiaMs: 325, glide: { msPerPx: 0.55, minMs: 450, maxMs: 900 } },
    lift: { height: 0.012, ms: 200, ease: 'outCubic' as const, shadowGrow: 0.18, shadowGain: 0.35 }, // 호버 뜸(150~250ms), 뜰수록 그림자가 커지고 진해진다
    // 기웃거림(선택 화면, 마우스만): 포인터 위치 × 진폭만큼 카메라 각도를 옮기고 지수 감쇠로 따라간다. 놓으면 0으로
    peek: { azimDeg: 2.5, elevDeg: 1.6, follow: 5, settle: 0.002 }, // follow: 초당 감쇠 계수, settle: 이 각도(도) 안이면 멈춘 것으로 본다
    // 소품(절차적 3D, props3d.ts가 name으로 골라 만든다). 위치·높이만 여기서 정한다. src·kind는 예전 사진 판 슬롯과 같은 모양을 남겨 둔 것(지금은 쓰지 않음).
    // 액자는 폴더 줄(x −0.55 ~ −0.05)과 겹쳐 책장 위로 옮겼다
    props: [
      { name: 'lamp', src: null, kind: 'upright', x: 0.48, z: -0.27, heightM: 0.38, rotationDeg: -25, shadow: true },
      { name: 'books', src: null, kind: 'upright', x: 0.82, z: -0.2, heightM: 0.11, rotationDeg: 6, shadow: true, baseY: 1.2 },
      { name: 'frame', src: null, kind: 'upright', x: 1.03, z: -0.24, heightM: 0.18, rotationDeg: -8, shadow: true, baseY: 1.2 },
      { name: 'plant', src: null, kind: 'upright', x: 1.27, z: -0.2, heightM: 0.18, rotationDeg: 0, shadow: true, baseY: 1.2 },
      { name: 'pencil-cup', src: null, kind: 'upright', x: 0.42, z: 0.27, heightM: 0.1, rotationDeg: 0, shadow: true },
      { name: 'mug', src: null, kind: 'upright', x: 0.535, z: 0.25, heightM: 0.09, rotationDeg: 200, shadow: true },
    ] as PropDef[],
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
    `--paper-bg: ${DESK.desk3d.sheets.paper.color}`,
    `--bp-bg: ${DESK.desk3d.sheets.blueprint.color}`,
  ].join('; ');
}
