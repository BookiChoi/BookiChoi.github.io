// 3D 책상 장면: 인트로 카메라 → 선택 화면(호버 뜸, 라벨, 마우스 기웃거림) → 시트 클릭 = 탑뷰 읽기, 폴더·이전/다음 = 같은 방에서 프로젝트 전환(swap.ts).
// 렌더는 필요할 때만(인트로, 뜸 트윈, 기웃거림이 가라앉기 전). 실패(WebGL 없음, 문맥 손실, 예외)하면 세로 읽기로 되돌린다
import { NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Raycaster, Vector2, Vector3, WebGLRenderer } from 'three';
import { DESK } from './desk.config';
import { buildDesk } from './desk3d';
import type { Target } from './kit3d';
import type { OtherProject } from './rack3d';
import { createSwapper, type OtherRaw } from './swap';
import { blueprintGrid, buildBlueprint, type BlueprintInput, type ZoneRect } from './blueprint';
import { blueprintToWorld, camPos, clampTarget, EASE, fitRectPose, introAt, introPose, lerpPose, peekTarget, project, selectPose, sheetCorners, sheetLayout, topPose, type Pose, type V3 } from './rig';
import { dwellY, hash, makePlan, rng, segAt, segments, travelPose, type Plan, type Seg } from './tour';
import { reducedMotion } from './kit';

const C = DESK.desk3d;
const MODE_CLASSES = ['desk-js', 'desk-3d', 'desk-reduced', 'desk-ready'];

// [slug].astro 인라인 스크립트가 넘기는 View Transition 완료 promise(지원 안 하면 null)
declare global {
  interface Window { __deskVT?: Promise<unknown> | null }
}
type State = 'wait' | 'intro' | 'select' | 'toRead' | 'read' | 'toSelect' | 'swap';
type SheetId = 'paper' | 'blueprint';

export async function createDesk3d(root: HTMLElement) {
  const html = document.documentElement;
  const view = root.querySelector<HTMLElement>('.desk-view');
  const canvas = root.querySelector<HTMLCanvasElement>('.desk-canvas');
  const label = root.querySelector<HTMLElement>('.desk-label');
  if (!view || !canvas || !label) return null;
  const band = root.querySelector<HTMLElement>('.desk-paper .attribution');
  /** 출처 띠(장면에서는 .desk 바로 뒤 sticky). 프로젝트 전환 때 swap.ts가 내용을 바꾸거나 새로 만들므로 매번 찾는다 */
  const bandEl = () => document.querySelector<HTMLElement>('main > .attribution');
  const mobile = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 600;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduced = reducedMotion();
  const debug = new URLSearchParams(location.search).has('debug');

  let renderer: WebGLRenderer | null = null;
  let desk: Awaited<ReturnType<typeof buildDesk>> | null = null;
  let onAsync = () => {}; // 창밖·벽 그림 이미지가 뒤에서 로드되면 한 프레임(아래에서 wake로 바꾼다)
  let dead = false;
  const off: (() => void)[] = [];
  const on = (t: EventTarget, type: string, fn: (e: never) => void, o?: AddEventListenerOptions) => {
    t.addEventListener(type, fn as EventListener, o);
    off.push(() => t.removeEventListener(type, fn as EventListener, o));
  };

  const destroy = () => {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    for (const f of off) f();
    desk?.dispose();
    renderer?.dispose();
  };
  /** 세로 읽기(JS 꺼짐과 같은 레이아웃)로: 클래스를 떼고, 옮긴 출처 표기를 챕터 10 제자리로 */
  const fail = (why: unknown) => {
    if (debug) console.warn('desk3d: 세로 읽기로', why);
    destroy();
    html.classList.remove(...MODE_CLASSES);
    const b = bandEl(); // 그때의 종이(전환됐을 수도 있다) 챕터 10으로 되돌린다
    const ch10 = root.querySelector('.desk-paper .chapter[data-num="10"]');
    if (b && ch10) { b.hidden = false; ch10.append(b); }
    root.style.removeProperty('--band-h');
    root.classList.remove('bar-off', 'glow-on');
  };

  try {
    renderer = new WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    fail(e);
    return null;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = C.render.exposure;
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? C.render.dprMaxMobile : C.render.dprMax));
  on(canvas, 'webglcontextlost', (e: Event) => { e.preventDefault(); fail('context lost'); });

  // 다른 프로젝트(파일꽂이 폴더): [slug].astro가 slug·제목·hue만 JSON으로 넘긴다(전환 때는 swap.ts가 새 목록을 준다)
  const lang = html.lang || location.pathname.split('/')[1];
  const toOthers = (raw: OtherRaw[]): OtherProject[] => raw.map((p) => ({ slug: p.slug, title: p.title, hue: Number(p.hue) || 0, href: `/${lang}/projects/${p.slug}/` }));
  let others: OtherProject[] = [];
  try {
    others = toOthers(JSON.parse(document.getElementById('desk-projects')?.textContent ?? '[]') as OtherRaw[]);
  } catch {
    others = []; // 데이터가 깨졌으면 폴더 없이
  }
  // ?debug&others=N: 홀더 레이아웃 확인용 가짜 목록(이 조건에서만 불러오는 별도 모듈)
  const fakeN = debug ? new URLSearchParams(location.search).get('others') : null;
  if (fakeN !== null) others = (await import('./debugOthers')).fakeOthers(others, Number(fakeN), lang);
  try {
    desk = await buildDesk({ mobile, others, onChange: () => onAsync() });
  } catch (e) {
    fail(e);
    return null;
  }
  // 3초 안전망(인라인 스크립트)이 이미 세로 읽기로 돌렸으면 장면을 버린다
  if (dead || !html.classList.contains('desk-js')) {
    destroy();
    return null;
  }
  const { scene, targets } = desk;
  const camera = new PerspectiveCamera(C.camera.fov, 1, 0.05, 50);
  const ray = new Raycaster();
  // 대상 목록(시트 + 폴더). 프로젝트 전환으로 폴더 줄이 바뀌면 refreshTargets로 다시 만든다(같은 id의 뜸 상태는 이어 간다)
  let meshes = targets.map((t) => t.mesh);
  let byMesh = new Map(targets.map((t) => [t.mesh, t]));
  let byId = new Map(targets.map((t) => [t.id, t]));

  let state: State = reduced ? 'select' : 'wait';
  let introT0 = 0;
  let introBoost: { ts: number; e0: number; k: number } | null = null; // 인트로 빠른 마무리(skipIntro)
  let seekT: number | null = null; // ?debug 확인용: 인트로를 이 진행값에 멈춘다
  let introBack: number | undefined; // ?debug 비교용 인트로 거리 덮어쓰기
  let start: Pose = introPose();
  let sel: Pose = selectPose(1);
  const peek = { cur: [0, 0], goal: [0, 0] };
  let lift = new Map(targets.map((t) => [t.id, { v: 0, from: 0, to: 0, t0: 0 }]));
  const refreshTargets = () => {
    meshes = targets.map((t) => t.mesh);
    byMesh = new Map(targets.map((t) => [t.mesh, t]));
    byId = new Map(targets.map((t) => [t.id, t]));
    lift = new Map(targets.map((t) => [t.id, lift.get(t.id) ?? { v: 0, from: 0, to: 0, t0: 0 }]));
  };
  // 프로젝트 전환 연출: 시트가 뜨며 뒤로 빠짐(out) → 데이터 교체 → 내려앉고 폴더가 미끄러짐(in)
  const SW = C.swap;
  let swapAnim: { t0: number; ms: number; dir: 'out' | 'in'; done: () => void } | null = null;
  let swapSlow = 1; // ?debug 캡처용: 연출을 이 배수만큼 느리게
  let hovered: Target | null = null;
  let selElev: number | undefined; // ?debug 비교 캡처용 고도 덮어쓰기
  const stats = { renders: 0, frames: 0, sum: 0, max: 0, last: 0 };
  // 읽기: 종이·설계도를 고르면 탑뷰로 이동 → 오버레이(dialog). tween 중 들어온 입력은 무시한다(큐 없음: 연타에도 상태가 꼬이지 않게)
  const R = C.read;
  const dialog = root.querySelector<HTMLDialogElement>('.desk-read');
  const readBody = root.querySelector<HTMLElement>('.desk-read-body');
  const closeBtn = root.querySelector<HTMLButtonElement>('.desk-read-close');
  let paperHome: { el: HTMLElement; parent: HTMLElement; next: ChildNode | null } | null = null; // 읽기 동안 옮겨 둔 종이의 원래 자리(종이는 전환으로 바뀌므로 열 때마다 찾는다)
  const picks = new Map([...root.querySelectorAll<HTMLButtonElement>('.desk-pick')].map((b) => [b.dataset.sheet as SheetId, b]));
  let readId: SheetId | null = null;
  let topP: Pose | null = null;
  let tween: { from: Pose; to: Pose; t0: number; ms: number; done: () => void } | null = null;
  let appeared = false;
  let closingByUs = false;
  let lastPose: Pose | null = null;
  let bpSvg: SVGSVGElement | null = null;
  // 청사진 카메라 여행: 배치(bpPlan)는 페이지 진입·프로젝트 전환 때 새로 뽑고, 같은 프로젝트 안에서는(닫았다 다시 열어도) 유지한다.
  // ?debug&seed=<정수>면 seed와 slug로 재현, ?debug&chapters=2,3,5,8이면 청사진 입력의 챕터 번호만 덮어쓴다(검증용)
  const TT = C.tour;
  const qs = new URLSearchParams(location.search);
  const seedParam = debug ? qs.get('seed') : null;
  const chaptersParam = debug ? qs.get('chapters') : null;
  let bpPlan: Plan | null = null;
  let bpGrid: ReturnType<typeof blueprintGrid> | null = null;
  let bpInput: BlueprintInput | null = null; // 행 높이(rowH)만 바꿔 다시 그릴 때 쓴다
  /**
   * poses: 정류장 포즈(구역들 챕터 순 + 마지막 표제란). ppm: 같은 줌의 화면 px / 월드 m.
   * glide: 스크롤 경로와 따로 카메라만 움직이는 tween(구역 버튼의 직선 이동, 이동 중 스크롤이면 이어 받기). y = 버튼이 맞춘 scrollTop(이어 받기는 없음)
   */
  interface Glide { from: Pose; to: () => Pose; t0: number; ms: number; y?: number }
  /**
   * kind: 어느 시트의 여행인지(청사진 = 구역 정류장들 + 표제란, 종이 = 카메라 고정 + 종이만 일반 스크롤). btnStop: 버튼 i → 정류장 번호(청사진만, i 그대로).
   * at: 종이의 고정 포즈(있으면 segs 대신). text: 청사진에 그린 칸 본문 층(blocks: 정류장 i = 블록 i, refW: 층을 배치한 시트 폭 px).
   * over: 칸이 한 화면보다 긴 만큼(px) — 머무름 동안 카메라가 칸을 따라 내려가는 길이. ro: 종이 내용 높이 감시
   */
  interface Tour { kind: SheetId; segs: Seg[]; total: number; poses: Pose[]; ppm: number; track: HTMLElement; spacer: HTMLElement; sheet: HTMLElement; nav: HTMLElement; btns: HTMLButtonElement[]; btnStop: number[]; at?: (y: number) => Pose; cur: number; active: number; glide: Glide | null; text: HTMLElement | null; blocks: HTMLElement[]; refW: number; over: number[]; ro: ResizeObserver | null }
  let tour: Tour | null = null;
  const PT = C.paperTour;
  const sectionsParam = debug ? qs.get('sections') : null; // ?debug&sections=01,08: 종이에 보이는 섹션을 이 목록으로만(검증용)
  const zoneNums = () => {
    const nums = chaptersParam ? chaptersParam.split(',').map((n) => n.trim().padStart(2, '0')) : [...root.querySelectorAll<HTMLElement>('.chapter[data-num]:not([data-todo])')].map((el) => el.dataset.num ?? '');
    return nums.filter((n) => /^\d\d$/.test(n) && n >= '02' && n <= '09' && n !== '07' && n !== '08'); // 07·08은 결과 종이에 있다. 본문이 TODO뿐인 챕터는 칸·정류장 없음
  };
  const newPlan = () => {
    const slug = location.pathname.split('/')[3] ?? '';
    const seed = seedParam !== null && /^-?\d+$/.test(seedParam) ? hash(`${seedParam}:${slug}`) : crypto.getRandomValues(new Uint32Array(1))[0];
    return makePlan(zoneNums(), rng(seed));
  };
  let tourHold: number | null = null; // ?debug 캡처용: 여행 위치(px)를 스크롤 대신 이 값으로
  let holdU: number | null = null; // ?debug 캡처용: 이동 진행을 이 값에 멈춘다
  let fixedPose: Pose | null = null; // ?debug 캡처용: 카메라를 이 포즈에 고정한다

  const layout = () => {
    const b = bandEl();
    root.style.setProperty('--band-h', `${b && !b.hidden ? b.offsetHeight : 0}px`);
    const w = view.clientWidth;
    const h = view.clientHeight;
    renderer!.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    desk!.fitVignette(camera);
    start = introPose(introBack);
    sel = selectPose(camera.aspect, selElev);
    if (readId && (state === 'toRead' || state === 'read')) {
      fitTop();
      const f = tour?.total ? tour.track.scrollTop / tour.total : 0; // 여행: 진행 비율을 유지한 채 정류장·트랙을 다시 계산(placeOverlay)
      placeOverlay();
      if (tour) tour.track.scrollTop = tour.cur = f * tour.total;
      if (tween) tween.to = tour ? tour.poses[0] : topP!;
    }
  };

  // ---- 청사진 카메라 여행 ----
  /** 구역 사각형(SVG 좌표, 둘레 m) 4모서리의 월드 좌표와 그 가운데(상판 높이) */
  const zoneWorld = (r: ZoneRect, m: number): [V3[], V3] => {
    const { U, H0 } = bpGrid!; // 월드 배율은 A4 높이 H0 기준: 행이 길어진 부분(y > H0)은 3D 시트 아래(+z)로 이어진다
    const pts = [[r.x - m, r.y - m], [r.x + r.w + m, r.y - m], [r.x + r.w + m, r.y + r.h + m], [r.x - m, r.y + r.h + m]].map(([x, y]) => blueprintToWorld(x, y, U, H0));
    const c = blueprintToWorld(r.x + r.w / 2, r.y + r.h / 2, U, H0);
    return [pts, [c[0], C.table.height, c[2]]];
  };
  /** 가상 청사진 시트(행이 길어진 높이 H까지) 4모서리. 3D 시트는 A4 그대로, 읽는 동안 SVG가 이 전체를 불투명하게 칠한다 */
  const bpCorners = (): V3[] => { const { U, H, H0 } = bpGrid!; return [[0, 0], [U, 0], [U, H], [0, H]].map(([x, y]) => blueprintToWorld(x, y, U, H0)); };
  /** clampTarget과 같은 규칙(x는 그대로 쓰고), z만 가상 시트 깊이 안으로 */
  const clampBp = (c: V3, dist: number, aspect: number, h: number): V3 => {
    const x = clampTarget(c, dist, aspect, h, TT.edgePx)[0];
    const hh = dist * Math.tan((C.camera.fov * Math.PI) / 360);
    const m = (2 * hh * TT.edgePx) / h;
    const z0 = bpCorners()[0][2] + hh + m;
    const z1 = bpCorners()[2][2] - hh - m;
    return [x, c[1], z0 > z1 ? (z0 + z1) / 2 : Math.min(z1, Math.max(z0, c[2]))];
  };
  /**
   * 화면 크기에 따른 값(dialog가 열린 뒤): 칸 본문 층 배치 → 행 높이 → 청사진 다시 그리기 → 정류장 포즈와 트랙 구간·길이.
   * 줌 일정: 모든 정류장이 같은 거리(기본 크기 칸 하나 + marginU 맞춤). 목표점은 가상 시트 안쪽으로 클램프(책상이 안 보이게).
   * 칸이 기본 높이보다 길면 정류장 = 칸 위쪽(기본 칸 가운데), 머무름 동안 스크롤 1 px = 화면 1 px로 칸 아래쪽까지 내려간다(over).
   * 세로 화면은 그 줌에 표제란이 안 들어가 마지막 정류장만 표제란 폭에 맞춰 멀어지고, 표제란 아래 끝을 구역 버튼 줄 위에 둔다
   */
  const blueprintGeom = (t: Tour) => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    const aspect = w / h;
    const tan = Math.tan((C.camera.fov * Math.PI) / 360);
    const base = blueprintGrid({ ...bpInput!, rowH: undefined });
    const c0 = base.cell(0);
    bpGrid = base;
    const [pts0, w0] = zoneWorld(c0, TT.marginU);
    const D = fitRectPose(pts0, w0, aspect, TT.fitX, TT.fitY).dist;
    const ppm = (t.ppm = h / (2 * D * tan)); // 같은 줌의 화면 px / 월드 m: 이동 길이 ∝ 화면에서 움직이는 거리
    // 칸 본문: 이 줌의 px로 한 번 배치(1 SVG 단위 = k px). 칸 폭으로 높이를 재서 행 높이를 정한다(상한 없음)
    const k = (ppm * C.sheets.blueprint.w) / base.U;
    const BT = C.bpText;
    const pad = BT.padU;
    t.refW = base.U * k;
    if (t.text) {
      t.text.style.width = `${t.refW}px`;
      t.text.style.fontSize = `${Math.max(BT.minFontPx, (base.zw * k) / BT.ems)}px`;
      t.blocks.forEach((el) => { el.style.width = `${(base.zw - 2 * pad) * k}px`; });
    }
    const rowH = Array.from({ length: bpInput!.zones.rows }, () => 0);
    const need = t.blocks.map((el) => el.offsetHeight / k + 2 * pad); // 칸마다 본문 높이(SVG 단위)
    t.blocks.forEach((_, i) => {
      const r = Math.floor(bpPlan!.cells.get(bpPlan!.order[i])! / bpInput!.zones.cols);
      rowH[r] = Math.max(rowH[r], need[i]);
    });
    const input = { ...bpInput!, rowH };
    bpGrid = blueprintGrid(input);
    if (bpGrid.H !== Number(bpSvg?.viewBox.baseVal.height)) { const svg = buildBlueprint(input); bpSvg?.replaceWith(svg); bpSvg = svg; }
    t.blocks.forEach((el, i) => {
      const c = bpGrid!.cell(bpPlan!.cells.get(bpPlan!.order[i])!);
      Object.assign(el.style, { left: `${(c.x + pad) * k}px`, top: `${(c.y + pad) * k}px` });
    });
    if (t.text) t.text.style.height = `${bpGrid.H * k}px`;
    const at = (c: V3, dist: number): Pose => ({ target: clampBp(c, dist, aspect, h), elev: (R.elevDeg * Math.PI) / 180, azim: 0, dist });
    const zh = base.zh;
    const ends: Pose[] = [];
    t.poses = bpPlan!.order.map((n) => {
      const c = bpGrid!.cell(bpPlan!.cells.get(n)!);
      ends.push(at(zoneWorld({ ...c, y: c.y + Math.max(zh, need[bpPlan!.order.indexOf(n)]) - zh, h: zh }, 0)[1], D)); // 행이 이웃 칸 때문에 길어도 자기 본문 끝까지만 내려간다
      return at(zoneWorld({ ...c, h: zh }, 0)[1], D);
    });
    const title = bpGrid!.title;
    const [tpts, tc] = zoneWorld(title, TT.titleMarginU);
    let tp = at(tc, D);
    if (aspect < 1) {
      const navTop = t.nav.getBoundingClientRect().top - view.getBoundingClientRect().top;
      const d = fitRectPose(tpts, tc, aspect, TT.fitX, 0.99).dist;
      const wpp = (2 * d * tan) / h; // 월드 m / 화면 px
      const bottomZ = blueprintToWorld(0, title.y + title.h + TT.titleMarginU, bpGrid!.U, bpGrid!.H0)[2];
      const z = bottomZ - (Math.min(h, navTop) - h / 2) * wpp; // 화면 아래쪽 = +z
      tp = { ...at(tc, d), target: [clampTarget(tc, d, aspect, h, TT.edgePx)[0], tc[1], z] };
    }
    t.poses.push(tp);
    t.over = t.poses.map((p, i) => (ends[i] ? Math.max(0, (ends[i].target[2] - p.target[2]) * ppm) : 0));
    Object.assign(t, segments(t.poses.map((p) => [p.target[0] * ppm, p.target[2] * ppm]), h, t.over));
    t.spacer.style.height = `${t.total}px`; // 트랙 = 본문 무대(sticky, 뷰 높이) + spacer → 스크롤 범위 = total
  };
  /**
   * 읽기 종이(dialog가 열린 뒤, 데스크톱·모바일·reduced 공통): 카메라는 한 포즈에 고정하고 HTML 종이만 일반 페이지처럼 스크롤한다(3D 종이는 A4 그대로, 렌더 없음).
   * 포즈: 가로 화면(동작 허용)은 탑뷰 × paperTour.zoom에서 종이 위 끝이 화면 위에 오게, 세로 화면·reduced는 탑뷰(폭 맞춤).
   * 종이 폭·맨 위 = 그 포즈에서 3D 종이를 투영한 사각형, 높이 = max(A4 투영 높이, 내용 높이)(상한 없음). 트랙 스크롤 범위 = 종이 아래 끝 + bottomPx − 뷰 높이
   */
  const paperGeom = (t: Tour) => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    const aspect = w / h;
    const tan = Math.tan((C.camera.fov * Math.PI) / 360);
    const zoom = !reduced && aspect >= 1 ? PT.zoom : 1;
    const D = topP!.dist / zoom;
    t.ppm = h / (2 * D * tan);
    const P = C.sheets.paper;
    const cx = sheetLayout().paper.cx;
    const p0: Pose = zoom === 1 ? topP! : { target: clampTarget([cx, C.table.height, -P.d / 2 + h / 2 / t.ppm], D, aspect, h, TT.edgePx, 'paper'), elev: (PT.elevDeg * Math.PI) / 180, azim: 0, dist: D };
    const px = sheetCorners('paper').map((q) => project(p0, aspect, q)!);
    const xs = px.map((q) => ((q[0] + 1) / 2) * w);
    const ys = px.map((q) => ((1 - q[1]) / 2) * h);
    const top = Math.min(...ys);
    const sheetH = Math.max(...ys) - top;
    Object.assign(t.sheet.style, { left: `${Math.min(...xs)}px`, top: `${top}px`, width: `${Math.max(...xs) - Math.min(...xs)}px` });
    t.sheet.style.setProperty('--sheet-h', `${sheetH}px`); // 최소 높이 = A4 투영(짧은 글도 종이 모양)
    t.sheet.style.setProperty('--pf', `${Math.max(PT.minFontPx, sheetH * R.fontPerPx)}px`);
    const end = top + t.sheet.offsetHeight + PT.bottomPx;
    t.at = () => p0;
    t.poses = [p0];
    t.segs = [];
    t.total = Math.max(0, end - h);
    t.spacer.style.height = `${end}px`; // 종이는 트랙 안 절대 위치라 spacer가 스크롤 범위를 만든다
  };
  const tourGeom = (t: Tour) => (t.kind === 'blueprint' ? blueprintGeom(t) : paperGeom(t));
  const tourPose = (t: Tour, y: number): Pose => {
    if (t.at) return t.at(y); // 종이: 스크롤 → 포즈 직접 매핑
    const { seg, t: u } = segAt(t.segs, y);
    const off = (i: number) => (t.over[i] ? Math.min(t.over[i], Math.max(0, y - seg.a)) : 0); // 긴 칸: 머무름 앞부분 over px 동안 칸을 따라 내려간다
    const down = (p: Pose, px: number): Pose => (px ? { ...p, target: [p.target[0], p.target[1], p.target[2] + px / t.ppm] } : p);
    if (seg.kind === 'dwell') return down(t.poses[seg.from], off(seg.from));
    return travelPose(down(t.poses[seg.from], t.over[seg.from] ?? 0), t.poses[seg.to], u); // 앞 칸의 아래쪽에서 출발
  };
  /** 지금 화면의 여행 포즈(진행 중인 glide 포함) */
  const glidePose = (t: Tour, now: number): Pose => {
    const g = t.glide;
    if (!g) return tourPose(t, t.cur);
    return lerpPose(g.from, g.to(), EASE.inOutCubic(Math.min(1, (now - g.t0) / (g.ms * glideSlow))));
  };
  let glideSlow = 1; // ?debug 캡처용: 버튼 이동을 이 배수만큼 느리게
  /**
   * 구역 버튼: 스크롤 경로(챕터 순 트랙)를 따라가면 중간 구역을 전부 지나치므로, scrollTop은 목표 머무름 위치로 한 번에 맞추고
   * 카메라는 지금 화면에서 목표 정류장으로 직선 이동한다(glide). cur도 같은 값이라 스크롤 추종은 움직이지 않고 aria-current는 바로 바뀐다
   */
  const goStop = (t: Tour, i: number) => {
    const now = performance.now();
    const { seg } = segAt(t.segs, t.cur);
    if (!t.glide && seg.kind === 'dwell' && seg.from === i) { t.track.scrollTop = dwellY(t.segs, i); return; } // 이미 그 정류장: 본문 맨 위로
    const from = glidePose(t, now);
    t.track.scrollTop = dwellY(t.segs, i);
    const y = t.track.scrollTop; // 브라우저가 맞춘 실제 값(반올림)
    t.cur = y;
    const to = t.poses[i];
    const px = Math.hypot(to.target[0] - from.target[0], to.target[2] - from.target[2]) * t.ppm;
    const G = TT.glide;
    t.glide = { from, to: () => t.poses[i], t0: now, ms: reduced ? 1 : Math.min(G.maxMs, Math.max(G.minMs, px * G.msPerPx)), y }; // reduced: 바로 그 칸
    markTour(t);
    wake();
  };
  /** 버튼 이동 중 사용자가 스크롤(휠·터치·키)하면 지금 화면에서 스크롤 추종 포즈로 짧게 섞어 이어 받는다(튀지 않게) */
  const onTrackScroll = (t: Tour) => {
    const g = t.glide;
    if (g?.y !== undefined && Math.abs(t.track.scrollTop - g.y) > 1.5) {
      const now = performance.now();
      t.glide = { from: glidePose(t, now), to: () => tourPose(t, t.cur), t0: now, ms: TT.glide.handoffMs };
    }
    wake();
  };
  /**
   * 오버레이 판: 청사진은 시트 4모서리를 이 포즈로 투영한 사각형(뷰 좌표)에 실제 크기로 배치해 SVG가 그 해상도로 다시 그려진다.
   * 종이는 paperGeom이 트랙 안 위치·크기를 한 번 정하고(카메라 고정) 브라우저 스크롤이 옮긴다 — 여기서는 하지 않는다
   */
  const placeSheet = (t: Tour, p: Pose) => {
    if (t.kind === 'paper') return;
    const w = view.clientWidth;
    const h = view.clientHeight;
    // 시트 → 화면은 카메라 목표점 높이(y_t)에서 잰 배율 하나로 맞춘다. 고도 89°라 원근 배율이 깊이에 따라 조금 달라서,
    // 길어진 시트 전체의 투영 사각형으로 맞추면 멀리 있는 칸(긴 글 3~5배)에서 글과 격자가 화면 밖으로 밀린다. 보이는 곳은 정확하다
    const { U, H, H0 } = bpGrid!;
    const yt = ((p.target[2] - blueprintToWorld(0, 0, U, H0)[2]) / C.sheets.blueprint.d) * H0;
    const scr = (x: number, y: number) => { const n = project(p, w / h, blueprintToWorld(x, y, U, H0))!; return [((n[0] + 1) / 2) * w, ((1 - n[1]) / 2) * h]; };
    const [ax, ay] = scr(0, yt);
    const sc = (scr(U, yt)[0] - ax) / U; // px / SVG 단위
    const l = ax;
    const tp = ay - yt * sc;
    Object.assign(t.sheet.style, { left: `${l}px`, top: `${tp}px`, width: `${U * sc}px`, height: `${H * sc}px` });
    if (t.text) t.text.style.transform = `translate(${l}px, ${tp}px) scale(${(U * sc) / t.refW})`; // 본문은 시트에 그린 글: 재배치 없이 시트와 함께 움직이고 커진다
  };
  /** 지금 정류장(머무름이면 그 정류장, 이동 중이면 가까운 쪽) → 그 정류장의 첫 버튼에 aria-current. 표제란 정류장에는 버튼이 없어 표시도 없다 */
  const markTour = (t: Tour) => {
    if (!t.btns.length) return; // 종이: 버튼 없음
    const { seg, t: u } = segAt(t.segs, t.cur);
    const a = seg.kind === 'dwell' ? seg.from : u < 0.5 ? seg.from : seg.to;
    if (a !== t.active) {
      const first = t.btnStop.indexOf(a);
      t.btns.forEach((b, i) => (i === first ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
      t.active = a;
    }
  };
  /**
   * 트랙(스크롤 칸) + 판 + 버튼. 휠·스와이프는 브라우저 기본 스크롤 그대로(가로채지 않는다).
   * 청사진: 판은 트랙 형제(pointer-events 없음), 칸 본문 층은 트랙 안 sticky 무대(링크·선택이 살아 있고 글 위 휠·터치도 트랙으로 이어진다).
   * 종이: 판을 트랙 안에 절대 위치로 둬서 브라우저 스크롤이 그대로 옮긴다(텍스트 선택·링크·포커스, 종이 위 휠·터치 모두 트랙).
   * 버튼은 챕터 번호 + 기존 h2 제목 그대로(새 글 없음). 정류장·트랙은 dialog가 열린 뒤 placeOverlay → tourGeom
   */
  const makeTour = (kind: SheetId, content: Element, nums: string[]): Tour => {
    const sheet = document.createElement('div');
    sheet.className = kind === 'blueprint' ? 'bp-sheet' : 'pp-sheet';
    sheet.append(content);
    const track = document.createElement('div');
    track.className = 'bp-track';
    track.tabIndex = 0; // 방향키·PageDown 기본 스크롤
    track.setAttribute('aria-label', kind === 'blueprint' ? (label.dataset.blueprint ?? '') : (root.querySelector('h1')?.textContent?.trim() ?? ''));
    const spacer = document.createElement('div');
    spacer.className = 'bp-spacer';
    let text: HTMLElement | null = null;
    let blocks: HTMLElement[] = [];
    let ro: ResizeObserver | null = null;
    if (kind === 'paper') {
      track.append(sheet);
      ro = new ResizeObserver(() => { if (tour?.sheet === sheet && state !== 'toSelect') paperGeom(tour); }); // 폰트·전환으로 내용 높이가 바뀌면 스크롤 범위를 다시
      ro.observe(sheet);
    } else {
      // 칸 본문: 페이지의 챕터(h2 + 본문, 차트 칸·출처 제외)를 복제. id는 지워 중복을 피한다(원본 h2가 목차 앵커)
      const stage = document.createElement('div');
      stage.className = 'bp-stage';
      text = document.createElement('div');
      text.className = 'bp-text-layer';
      stage.append(text);
      blocks = nums.map((num) => {
        const el = document.createElement('div');
        el.className = 'bp-cell';
        const src = root.querySelector(`.chapter[data-num="${num}"]`);
        for (const n of [...(src?.childNodes ?? [])]) {
          if (n instanceof Element && n.matches('.chart-slot, .attribution')) continue;
          const c = n.cloneNode(true);
          if (c instanceof Element) { c.removeAttribute('id'); c.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id')); }
          el.append(c);
        }
        text!.append(el);
        return el;
      });
      track.append(stage);
    }
    track.append(spacer);
    const nav = document.createElement('nav');
    nav.className = 'bp-nav';
    nav.setAttribute('aria-label', dialog?.dataset.tourLabel ?? '');
    const ol = document.createElement('ol');
    const btns = nums.map((num, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bp-go';
      // 기존 챕터 제목을 노드째 복제(<span class="num">02</span> 제목). 번호는 CSS로 화면에서만 숨겨 접근성 이름은 "02 제목" 그대로. 없으면 구역 부호
      const h2 = content.querySelector(`.chapter[data-num="${num}"] h2`) ?? root.querySelector(`.chapter[data-num="${num}"] h2`);
      if (h2) b.append(...[...h2.childNodes].map((n) => n.cloneNode(true)));
      else b.textContent = `Z-${num}`;
      b.addEventListener('click', () => { if (tour && state === 'read') goStop(tour, tour.btnStop[i]); }); // click이라 Enter·모바일 탭도 같은 경로
      const li = document.createElement('li');
      li.append(b);
      ol.append(li);
      return b;
    });
    nav.append(ol);
    track.addEventListener('scroll', () => { if (tour) onTrackScroll(tour); }, { passive: true });
    // 종이 안 요소(링크, 앞으로 들어올 차트 컨트롤)에 포커스가 오면 그 요소가 보이게 스크롤을 맞춘다.
    // 위·아래 focusMarginPx 여유를 두려고 한 프레임 뒤 우리 값으로 맞춘다
    if (kind === 'paper') sheet.addEventListener('focusin', (e) => { const el = e.target as Element; requestAnimationFrame(() => { if (tour && state === 'read') revealInPaper(tour, el); }); });
    return { kind, segs: [], total: 0, poses: [], ppm: 1, track, spacer, sheet, nav, btns, btnStop: nums.map((_, i) => i), cur: 0, active: -2, glide: null, text, blocks, refW: 1, over: [], ro };
  };
  /** 종이 안 요소가 화면 [위 focusMarginPx, 아래 − focusMarginPx] 밖이면 그만큼 부드럽게 스크롤(스크롤 1 px = 종이 1 px) */
  const revealInPaper = (t: Tour, el: Element) => {
    const r = el.getBoundingClientRect();
    const v = view.getBoundingClientRect();
    const m = PT.focusMarginPx;
    const dy = r.top < v.top + m ? r.top - (v.top + m) : r.bottom > v.bottom - m ? Math.min(r.bottom - (v.bottom - m), r.top - (v.top + m)) : 0;
    if (dy) t.track.scrollTo({ top: Math.min(t.total, Math.max(0, t.track.scrollTop + dy)), behavior: 'smooth' });
  };

  /** 탑뷰 포즈: 시트 4모서리가 화면 여백(marginX, marginY px) 안에 들어오게. 세로 화면의 종이는 폭 맞춤(여행 없이 확대만 하는 단순 읽기) */
  const fitTop = () => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    const mx = readId === 'paper' && w < h ? PT.mobileMarginX : R.marginX;
    topP = topPose(readId!, w / h, 1 - (2 * mx) / w, 1 - (2 * R.marginY) / h);
  };
  /** 오버레이 = 탑뷰 포즈에서 시트(레스트, 리프트 0) 4모서리 투영의 사각형(뷰 좌표 → 화면 좌표) */
  const overlayRect = () => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    const vr = view.getBoundingClientRect();
    const px = sheetCorners(readId!).map((q) => { const n = project(topP!, w / h, q)!; return [vr.left + ((n[0] + 1) / 2) * w, vr.top + ((1 - n[1]) / 2) * h]; });
    const xs = px.map((q) => q[0]);
    const ys = px.map((q) => q[1]);
    return { left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), corners: px };
  };
  const placeOverlay = () => {
    if (!dialog || !readId || !topP) return;
    if (tour) { // 여행: dialog는 뷰 전체(스크롤 칸), 정류장·트랙을 다시 계산, 판은 프레임마다 placeSheet
      const vr = view.getBoundingClientRect();
      Object.assign(dialog.style, { left: `${vr.left}px`, top: `${vr.top}px`, width: `${vr.width}px`, height: `${vr.height}px` });
      tourGeom(tour);
      placeSheet(tour, state === 'toRead' ? tour.poses[0] : glidePose(tour, performance.now()));
      return;
    }
    const r = overlayRect();
    Object.assign(dialog.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    dialog.style.setProperty('--pf', `${r.height * R.fontPerPx}px`);
  };
  const fade = (to: number, ms: number) => dialog!.animate([{ opacity: dialog!.style.opacity || getComputedStyle(dialog!).opacity }, { opacity: to }], { duration: ms, easing: 'ease', fill: 'forwards' });

  /** 오버레이 내용: 종이는 1단계 .desk-paper를 그대로 옮겨 오고(복제 없음), 설계도는 SVG를 만든다(한 번) */
  const fillOverlay = (id: SheetId) => {
    if (!readBody) return;
    const paperEl = root.querySelector<HTMLElement>('.desk-paper');
    if (id === 'paper' && paperEl) {
      paperHome = { el: paperEl, parent: paperEl.parentElement!, next: paperEl.nextSibling };
      dialog!.setAttribute('aria-label', root.querySelector('h1')?.textContent?.trim() ?? '');
      if (sectionsParam) { // ?debug&sections=: 종이에 보이는 섹션을 이 목록으로만(닫을 때 되돌린다)
        const keep = sectionsParam.split(',').map((n) => n.trim().padStart(2, '0'));
        for (const ch of paperEl.querySelectorAll<HTMLElement>('.chapter[data-num]')) if (!keep.includes(ch.dataset.num ?? '')) ch.style.display = 'none';
      }
      tour = makeTour('paper', paperEl, []); // 종이는 항상 트랙(내용만큼 길어진 종이를 일반 스크롤, 섹션 버튼 없음)
      readBody.append(tour.track);
      dialog!.classList.add('is-tour');
    } else {
      if (!bpSvg) {
        const title = root.querySelector('h1')?.textContent?.trim() ?? '';
        const metaRows = [...root.querySelectorAll('.meta dt')].map((dt): [string, string] => [dt.textContent?.trim() ?? '', dt.nextElementSibling?.textContent?.trim() ?? '']);
        bpPlan ??= newPlan();
        bpInput = { aspect: C.sheets.blueprint.d / C.sheets.blueprint.w, rows: [['', title], ...metaRows] as [string, string][], nums: new Set(bpPlan.order), zones: DESK.blueprint.zones, wideTitle: false, cells: bpPlan.cells, debugCells: debug };
        bpGrid = blueprintGrid(bpInput);
        bpSvg = buildBlueprint(bpInput);
      }
      dialog!.setAttribute('aria-label', label.dataset.blueprint ?? '');
      // 구역이 있으면 카메라 여행(칸 본문이 여기에만 있어 reduced도 여행: 스크롤을 지연 없이 따르고 버튼은 바로 이동), 없으면 단순 읽기(탑뷰 한 장)
      if (!bpPlan!.order.length) { readBody.append(bpSvg); return; }
      tour = makeTour('blueprint', bpSvg, bpPlan!.order);
      readBody.append(tour.sheet, tour.track, tour.nav);
      dialog!.classList.add('is-tour');
    }
  };
  /** 여행 구조를 걷어 낸다(종이는 판에서 꺼내 단순 읽기 자리로) */
  const untour = () => {
    if (!tour) return;
    tour.ro?.disconnect();
    if (tour.kind === 'paper' && paperHome) readBody!.append(paperHome.el);
    tour.sheet.remove(); tour.track.remove(); tour.nav.remove();
    tour = null;
    dialog?.classList.remove('is-tour');
  };
  const emptyOverlay = () => {
    untour();
    if (paperHome && paperHome.el.parentElement === readBody) {
      if (sectionsParam) for (const ch of paperHome.el.querySelectorAll<HTMLElement>('.chapter[data-num]')) ch.style.removeProperty('display');
      paperHome.parent.insertBefore(paperHome.el, paperHome.next);
    }
    paperHome = null;
    bpSvg?.remove();
  };

  const openRead = (id: SheetId) => {
    if (state !== 'select' || !dialog || dialog.open) return; // 이동 중·읽는 중 입력은 무시
    const now = performance.now();
    readId = id;
    setHover(null, now); // 리프트를 0으로 되돌리며 이동
    peek.goal = [0, 0];
    fitTop();
    fillOverlay(id);
    dialog.getAnimations().forEach((an) => an.cancel()); // 지난 페이드(fill forwards)를 지운다
    dialog.style.opacity = '0';
    dialog.showModal(); // 배경 inert + 포커스 가두기(닫기 버튼이 첫 포커스)
    placeOverlay(); // 여행: 첫 포커스는 트랙(방향키·PageDown이 바로 스크롤)
    root.classList.add('is-reading', 'bar-off'); // 오른쪽 위 이전/다음 막대는 읽는 동안 숨긴다(선택 화면으로 다 돌아오면 다시)
    sheetLabels.get(id)?.classList.add('is-dim'); // 한 번 연 시트의 상시 라벨은 흐리게(이 화면을 보는 동안만)
    appeared = false;
    if (reduced) {
      state = 'read';
      tween = null;
      peek.cur = [0, 0];
      appeared = true;
      fade(1, R.reducedFadeMs);
      frame(now);
      return;
    }
    state = 'toRead';
    tween = { from: lastPose ?? sel, to: tour ? tour.poses[0] : topP!, t0: now, ms: R.moveMs, done: () => { state = 'read'; } }; // 여행이면 개요 없이 첫 구역으로
    peek.cur = [0, 0]; // 돌아올 때 select 포즈에서 기웃거림이 튀지 않게(이동은 lastPose에서 시작)
    wake();
  };

  const focusBack = (id: SheetId | null) => { if (id) picks.get(id)?.focus({ preventScroll: true }); };
  const closeRead = () => {
    if (state !== 'read' || !dialog) return; // 이동 중·닫는 중(이중 Esc)에는 무시
    state = 'toSelect';
    const id = readId;
    fade(0, reduced ? R.reducedFadeMs : R.fadeOutMs).finished.then(() => {
      if (state !== 'toSelect') return; // close 이벤트 쪽에서 이미 맞췄다
      closingByUs = true; // close 이벤트는 비동기로 온다: 그 이벤트에서 푼다
      dialog.close();
      emptyOverlay();
      root.classList.remove('is-reading');
      const now = performance.now();
      if (reduced) {
        state = 'select';
        readId = null;
        root.classList.remove('bar-off');
        frame(now);
        focusBack(id);
        return;
      }
      tween = { from: lastPose ?? topP!, to: sel, t0: now, ms: R.moveMs, done: () => { state = 'select'; readId = null; root.classList.remove('bar-off'); focusBack(id); } }; // 여행 중이면 지금 구역에서 돌아간다. 막대는 다 돌아온 뒤에
      wake();
    }, () => {});
  };
  /** dialog가 우리 닫기 말고 다른 경로로 닫혔을 때(열림/닫힘 불일치) 상태 기계를 맞춘다 */
  const reconcileClosed = () => {
    if (closingByUs) { closingByUs = false; return; }
    if (state !== 'toRead' && state !== 'read' && state !== 'toSelect') return;
    const id = readId;
    dialog?.getAnimations().forEach((a) => a.cancel());
    emptyOverlay();
    root.classList.remove('is-reading', 'bar-off');
    tween = null;
    state = 'select';
    readId = null;
    frame(performance.now());
    focusBack(id);
  };


  const pose = (now: number): Pose => {
    if (fixedPose) return fixedPose;
    if (seekT !== null) return introAt(start, sel, seekT);
    if (state === 'wait') return start;
    if (state === 'intro') return introAt(start, sel, introElapsed(now) / C.camera.intro.durationMs);
    if (tween) return lerpPose(tween.from, tween.to, EASE.inOutCubic(Math.min(1, (now - tween.t0) / tween.ms)));
    if (state === 'read' || state === 'toSelect') return tour ? glidePose(tour, now) : topP!;
    return { ...sel, azim: sel.azim + peek.cur[0], elev: sel.elev + peek.cur[1] };
  };

  const setHover = (t: Target | null, now: number) => {
    if (t === hovered) return;
    hovered = t;
    for (const [id, L] of lift) {
      const to = id === t?.id && !reduced ? 1 : 0;
      if (L.to !== to) Object.assign(L, { from: L.v, to, t0: now });
    }
    if (t?.href) swapper.prefetch(t.href); // 폴더에 올라가면 그 프로젝트 페이지를 미리 받는다
    canvas.style.cursor = t ? 'pointer' : '';
    const sheet = t?.id === 'paper' || t?.id === 'blueprint'; // 종이·청사진은 상시 라벨이 강조로 대신(공용 라벨은 폴더만)
    label.textContent = t && !sheet ? (t.label ?? label.dataset[t.id] ?? '') : '';
    label.classList.toggle('is-on', !!t && !sheet);
    for (const g of glows) g.el.classList.toggle('is-hot', t?.id === g.id); // 유도 빛: 올린(포커스한) 시트만 밝게
    for (const [id, el] of sheetLabels) el.classList.toggle('is-hot', t?.id === id);
  };

  // ---- 유도 빛: 선택 화면에서 종이·청사진 가장자리가 은은하게 맥동(처음 보는 방문자에게 누를 곳). 3D가 아니라 투영 위치에 얹은 HTML(SVG 선 + blur),
  // 애니메이션은 opacity만(합성 레이어)이라 WebGL 쉴 때 렌더 0을 지킨다. 위치는 렌더가 일어나는 프레임에서만 다시 놓는다(기웃거림·뜸·resize). 폴더 줄은 대상 아님
  const GL = C.glow;
  const glows = (['paper', 'blueprint'] as const).map((id) => {
    const el = document.createElement('div');
    el.className = 'desk-glow';
    el.dataset.sheet = id;
    el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--glow-period', `${GL.periodMs}ms`);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    svg.append(poly);
    el.append(svg);
    el.addEventListener('animationend', () => el.classList.remove('is-pulse', 'is-soft'));
    canvas.after(el);
    return { id, el, svg, poly, key: '' };
  });
  // 종이·청사진 상시 라벨: 공용 .desk-label을 복제(같은 모양·aria-hidden·기존 문구). 선택 화면에서만 보이고 위치는 빛과 같은 프레임에 갱신
  const sheetLabels = new Map(glows.map((g) => {
    const el = label.cloneNode(false) as HTMLElement;
    el.classList.add('is-sheet');
    el.dataset.sheet = g.id;
    el.textContent = label.dataset[g.id] ?? '';
    label.after(el);
    return [g.id, el] as const;
  }));
  const sheetLabelKey = new Map<string, string>();
  let glowOn = false;
  let glowSeen = false;
  let glowTimer = 0;
  let glowIdleMs: number = GL.idleMs;
  off.push(() => { clearTimeout(glowTimer); for (const g of glows) g.el.remove(); for (const el of sheetLabels.values()) el.remove(); });
  /** 시트 메시(뜸·전환 위치 포함) 4모서리를 이 포즈로 투영해 빛 판(경계 상자 + padPx)과 다각형을 맞춘다. 같은 자리면 건드리지 않는다 */
  const placeGlows = (p: Pose) => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    for (const g of glows) {
      const m = byId.get(g.id)?.mesh;
      if (!m) continue;
      const s = C.sheets[g.id];
      const y = m.position.y + C.sheets.thick / 2;
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const n = project(p, w / h, [m.position.x + (a * s.w) / 2, y, m.position.z + (b * s.d) / 2]) ?? [0, 0]; return [((n[0] + 1) / 2) * w, ((1 - n[1]) / 2) * h]; });
      const key = pts.map((q) => q.map(Math.round).join(',')).join(' ');
      if (key === g.key) continue;
      g.key = key;
      const x0 = Math.min(...pts.map((q) => q[0])) - GL.padPx;
      const y0 = Math.min(...pts.map((q) => q[1])) - GL.padPx;
      const W = Math.max(...pts.map((q) => q[0])) + GL.padPx - x0;
      const H = Math.max(...pts.map((q) => q[1])) + GL.padPx - y0;
      Object.assign(g.el.style, { transform: `translate(${x0}px, ${y0}px)`, width: `${W}px`, height: `${H}px` });
      g.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      g.poly.setAttribute('points', pts.map(([x, yy]) => `${(x - x0).toFixed(1)},${(yy - y0).toFixed(1)}`).join(' '));
    }
  };
  /** 입력이 glowIdleMs 동안 없으면 약한 맥동(선택 화면일 때만), 끝나면 다시 대기 */
  const armIdle = (delay: number) => {
    clearTimeout(glowTimer);
    glowTimer = window.setTimeout(() => { if (glowOn) pulse('idle'); else armIdle(glowIdleMs); }, delay);
  };
  /** 맥동: first = 처음 나타날 때 pulses번, back = 읽기·전환에서 돌아왔을 때 1번, idle = 약하게 idlePulses번. 끝나면 쉬는 밝기 0 */
  const pulse = (kind: 'first' | 'back' | 'idle') => {
    const n = kind === 'first' ? GL.pulses : kind === 'back' ? 1 : GL.idlePulses;
    for (const g of glows) {
      g.el.classList.remove('is-pulse', 'is-soft');
      void g.el.offsetWidth; // 애니메이션을 처음부터
      g.el.style.setProperty('--glow-n', String(n));
      g.el.classList.add(kind === 'idle' ? 'is-soft' : 'is-pulse');
    }
    armIdle(n * GL.periodMs + glowIdleMs);
  };
  /** 선택 화면에서만 보인다(읽기·전환·인트로 중에는 숨김). 들어올 때 맥동, 그 프레임의 포즈로 자리 */
  const syncGlow = (p: Pose) => {
    const on = state === 'select' && !dialog?.open;
    if (on !== glowOn) {
      glowOn = on;
      root.classList.toggle('glow-on', on);
      if (on) { pulse(glowSeen ? 'back' : 'first'); glowSeen = true; }
      else { clearTimeout(glowTimer); for (const g of glows) g.el.classList.remove('is-pulse', 'is-soft', 'is-hot'); }
    }
    if (on) {
      placeGlows(p);
      for (const [id, el] of sheetLabels) { // 시트 위쪽 가장자리 가운데(공용 라벨과 같은 자리 규칙)
        const a = byId.get(id)?.anchor().project(camera);
        if (!a) continue;
        const key = `translate(${Math.round(((a.x + 1) / 2) * view.clientWidth)}px, ${Math.round(((1 - a.y) / 2) * view.clientHeight)}px) translate(-50%, calc(-100% - 10px))`;
        if (sheetLabelKey.get(id) !== key) { sheetLabelKey.set(id, key); el.style.transform = key; }
      }
    }
  };
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) on(window, type, () => { if (glowOn) armIdle(glowIdleMs); }, { passive: true });

  /** 대상의 라벨 자리(시트 윗변 가운데, 폴더 위 끝)의 화면 위치에 라벨 */
  const placeLabel = () => {
    if (!hovered) return;
    const p = hovered.anchor().project(camera);
    label.style.transform = `translate(${((p.x + 1) / 2) * view.clientWidth}px, ${((1 - p.y) / 2) * view.clientHeight}px) translate(-50%, calc(-100% - 10px))`;
  };

  let raf = 0;
  let running = false;
  let prev = 0;
  const frame = (now: number) => {
    running = false;
    if (dead) return;
    const dt = prev ? Math.min(0.1, (now - prev) / 1000) : 1 / 60;
    if (prev) {
      const ms = now - prev;
      stats.frames++;
      stats.sum += ms;
      stats.max = Math.max(stats.max, ms);
    }
    prev = now;
    if (state === 'intro' && seekT === null && introElapsed(now) >= C.camera.intro.durationMs) { state = 'select'; introBoost = null; }

    let busy = state === 'intro' && seekT === null;
    if (tween && holdU !== null) tween.t0 = now - holdU * tween.ms;
    if (tween) {
      const u = (now - tween.t0) / tween.ms;
      if (state === 'toRead' && !appeared && u >= R.appearAt) { appeared = true; fade(1, R.fadeInMs); }
      busy = true;
    }
    let sw = 0; // 전환 연출 진행: 시트 뜸·뒤로 빠짐(0..1)
    if (swapAnim) {
      const u = Math.min(1, (now - swapAnim.t0) / (swapAnim.ms * swapSlow));
      const e = EASE.inOutCubic(u);
      sw = swapAnim.dir === 'out' ? e : 1 - e;
      if (swapAnim.dir === 'in') desk!.rack.slide(e);
      busy = true;
      if (u >= 1) { const done = swapAnim.done; swapAnim = null; done(); }
    } else if (state === 'swap') sw = 1; // 데이터를 기다리는 동안은 빠진 채
    for (const t of targets) {
      const L = lift.get(t.id)!;
      const u = Math.min(1, (now - L.t0) / t.liftMs);
      L.v = L.from + (L.to - L.from) * EASE[C.lift.ease](u);
      if (u < 1) busy = true;
      if (t.shift) { t.lift(Math.max(L.v, sw * SW.riseLift)); t.shift(sw * SW.backM); } else t.lift(L.v);
    }
    const k = 1 - Math.exp(-C.peek.follow * dt);
    for (const i of [0, 1]) peek.cur[i] += (peek.goal[i] - peek.cur[i]) * k;
    const settle = (C.peek.settle * Math.PI) / 180;
    if (Math.abs(peek.goal[0] - peek.cur[0]) > settle || Math.abs(peek.goal[1] - peek.cur[1]) > settle) busy = true;
    else peek.cur = [...peek.goal];
    if (tour && state === 'read') { // 청사진: 스크롤 값을 짧게 따라간다(휠 계단을 부드럽게). 종이: 일반 스크롤처럼 그대로(브라우저 스크롤이 이미 부드럽다)
      const goal = tourHold ?? tour.track.scrollTop;
      tour.cur = tour.at || reduced ? goal : tour.cur + (goal - tour.cur) * (1 - Math.exp(-TT.follow * dt));
      if (Math.abs(goal - tour.cur) > TT.settlePx) busy = true;
      else tour.cur = goal;
      if (tour.glide) busy = true; // 버튼 이동·이어 받기 중(끝 프레임은 아래에서 u = 1로 그린 뒤 푼다)
    }

    const p = pose(now);
    lastPose = p;
    if (tour && (state === 'read' || state === 'toSelect')) {
      placeSheet(tour, p);
      markTour(tour);
      if (tour.glide && now - tour.glide.t0 >= tour.glide.ms * glideSlow) tour.glide = null; // 끝: to() = tourPose(cur)라 잔여 움직임 없음
    }
    if (desk!.room.tick(now)) busy = true; // 창밖 크로스페이드 중
    if (tween && now - tween.t0 >= tween.ms) { const done = tween.done; tween = null; done(); }
    camera.position.set(...camPos(p));
    camera.lookAt(...p.target);
    renderer!.render(scene, camera);
    stats.renders++;
    placeLabel();
    syncGlow(p);
    if (busy) wake();
    else prev = 0; // 쉬는 동안의 시간은 프레임 시간에 넣지 않는다
  };
  const wake = () => {
    if (running || dead || document.hidden) return;
    running = true;
    raf = requestAnimationFrame(frame);
  };
  onAsync = wake;

  /**
   * 인트로 중 입력(누름·키·휠): 선택 화면으로 순간이동하지 않고, 같은 인트로 경로를 시계만 빠르게 돌려 남은 구간을 약 finishMs에 마친다.
   * 배속은 rampMs 동안 1배에서 k배로 서서히 올려 속도가 끊기지 않는다(끝은 원래 ease대로 멈춘다).
   * 마무리 동안은 아직 'intro'라 그 누름의 click(폴더 전환·읽기)은 실행되지 않고, 연타도 무시한다
   */
  const skipIntro = () => {
    if ((state !== 'intro' && state !== 'wait') || introBoost || seekT !== null) return;
    const now = performance.now();
    if (state === 'wait') { state = 'intro'; introT0 = now; } // 시작 전이면 지금 시작(시작 순서가 인트로를 다시 걸지 않게)
    const I = C.camera.intro;
    const e0 = now - introT0;
    const k = Math.max(1, (I.durationMs - e0 - I.rampMs / 2) / (I.finishMs - I.rampMs / 2)); // ∫배속 = 남은 시간이 되게
    introBoost = { ts: now, e0, k };
    wake();
  };
  /** 인트로 시계(ms): 마무리 배속이 걸렸으면 1배 → k배(rampMs 동안 선형)로 적분한 값 */
  const introElapsed = (now: number) => {
    if (!introBoost) return now - introT0;
    const { ts, e0, k } = introBoost;
    const r = C.camera.intro.rampMs;
    const t = now - ts;
    return e0 + (t <= r ? t + ((k - 1) * t * t) / (2 * r) : r + ((k - 1) * r) / 2 + k * (t - r));
  };
  /** ?debug: 즉시 선택 화면(검증 스크립트용) */
  const skipNow = () => {
    if (state !== 'intro' && state !== 'wait') return;
    introBoost = null;
    state = 'select';
    seekT = null;
    wake();
  };

  // 입력: 인트로 중 키·클릭이면 바로 선택 화면. 선택 화면에서는 호버 뜸 + 기웃거림(마우스만), 폴더 클릭 → 그 프로젝트
  const ndc = new Vector2();
  /** 화면 좌표의 대상: 카메라에 가까운 교차부터, 투명한 곳(hitOk false)은 건너뛴다 */
  const pick = (cx: number, cy: number): Target | null => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects(meshes, false)) {
      const t = byMesh.get(h.object as never);
      if (t && (!t.hitOk || (h.uv && t.hitOk(h.uv)))) return t;
    }
    return null;
  };
  on(window, 'keydown', skipIntro);
  // 마지막 입력이 키보드인지(dialog data-kb): Chrome은 dialog가 처음 준 트랙 포커스를 마우스로 열어도 :focus-visible로 봐서, 트랙 테두리는 키보드일 때만 그린다
  on(window, 'keydown', () => dialog?.toggleAttribute('data-kb', true), { capture: true });
  on(window, 'pointerdown', () => dialog?.toggleAttribute('data-kb', false), { capture: true });
  on(view, 'pointerdown', skipIntro);
  on(view, 'wheel', skipIntro, { passive: true });
  on(view, 'pointermove', (e: PointerEvent) => {
    if (state !== 'select' || e.pointerType !== 'mouse' || !finePointer || reduced) return;
    setHover(pick(e.clientX, e.clientY), performance.now());
    peek.goal = peekTarget(ndc.x, ndc.y);
    wake();
  });
  on(view, 'click', (e: MouseEvent) => {
    if (state !== 'select') return;
    const t = pick(e.clientX, e.clientY);
    if (t?.href) { if (!swapper.go(t.href)) location.href = t.href; } // 폴더 → 같은 방에서 그 프로젝트로(못 하면 일반 이동)
    else if (t && (t.id === 'paper' || t.id === 'blueprint')) openRead(t.id); // 시트 → 탑뷰 읽기
  });
  // 키보드: 숨긴 시트 버튼. 포커스 = hover 리프트, Enter/Space(click) = 클릭과 같은 열기
  for (const [id, b] of picks) {
    // 마우스로 전환한 뒤의 보이지 않는 포커스로는 띄우지 않는다
    on(b, 'focus', () => { if (state === 'select' && b.matches(':focus-visible')) { setHover(byId.get(id) ?? null, performance.now()); wake(); } });
    on(b, 'blur', () => { if (state === 'select') { setHover(null, performance.now()); wake(); } });
    on(b, 'click', () => openRead(id));
  }
  // 닫기: "책상으로" 버튼, Esc(문서 keydown에서 가로채 기본 닫기를 막고 우리 애니메이션), dialog cancel도 막는다. 다른 경로로 닫혀도 close에서 맞춘다
  if (dialog) {
    if (closeBtn) on(closeBtn, 'click', closeRead);
    on(document, 'keydown', (e: KeyboardEvent) => { if (dialog.open && e.key === 'Escape') { e.preventDefault(); closeRead(); } }, { capture: true });
    on(dialog, 'cancel', (e: Event) => { e.preventDefault(); closeRead(); });
    on(dialog, 'close', reconcileClosed);
  }
  // 키보드: 숨긴 nav(다른 프로젝트 링크)에 포커스가 오면 그 폴더를 띄우고 라벨. nav는 전환으로 바뀌므로 .desk에 위임한다
  on(root, 'focusin', (e: FocusEvent) => {
    const a = (e.target as Element | null)?.closest?.<HTMLElement>('.desk-others a');
    if (!a || state !== 'select') return;
    setHover(byId.get(`folder:${a.dataset.slug}`) ?? null, performance.now());
    wake();
  });
  on(root, 'focusout', (e: FocusEvent) => { if ((e.target as Element | null)?.closest?.('.desk-others') && state === 'select') { setHover(null, performance.now()); wake(); } });
  on(view, 'pointerleave', () => {
    setHover(null, performance.now());
    peek.goal = [0, 0];
    wake();
  });
  let rt = 0;
  on(window, 'resize', () => {
    clearTimeout(rt);
    rt = window.setTimeout(() => { layout(); wake(); }, 150);
  });
  on(document, 'visibilitychange', () => { if (!document.hidden) { prev = 0; wake(); } });
  on(window, 'pagehide', destroy);

  // 프로젝트 전환(swap.ts): 화면 쪽 구현. 읽기·인트로·전환 중에는 받지 않는다(일반 이동)
  const swapWait = (dir: 'out' | 'in', ms: number) => new Promise<void>((done) => { swapAnim = { t0: performance.now(), ms, dir, done }; wake(); });
  const swapper = createSwapper(root, {
    ready: () => state === 'select' && !dialog?.open && !fixedPose,
    async run(apply) {
      state = 'swap';
      peek.goal = [0, 0];
      try {
        if (!reduced) await swapWait('out', SW.outMs);
        const next = await apply(); // 데이터가 늦으면 여기서 기다린다(타임아웃·폴백은 swap.ts)
        bpSvg = bpInput = null; // 청사진은 새 제목·메타·새 배치로 다음에 다시 만든다
        bpPlan = null;
        for (const el of sheetLabels.values()) el.classList.remove('is-dim'); // 새 프로젝트: 상시 라벨 흐림 초기화
        setHover(null, performance.now());
        desk!.rebuildRack(toOthers(next));
        refreshTargets();
        layout(); // 출처 띠 높이가 바뀌었을 수 있다
        if (reduced) desk!.rack.slide(1);
        else await swapWait('in', SW.inMs);
      } finally {
        swapAnim = null;
        state = 'select';
        wake();
      }
    },
    focusPaper: (visible) => picks.get('paper')?.focus({ preventScroll: true, focusVisible: visible } as FocusOptions),
  });
  off.push(() => swapper.destroy());

  // 준비: 출처 띠를 장면 밖으로 옮기고(1단계와 같은 sticky 띠), 첫 프레임을 그린 뒤 desk-ready
  if (band) root.after(band);
  layout();
  frame(performance.now());
  html.classList.add('desk-ready');

  if (debug) {
    Object.assign(window, {
      __desk3d: {
        get state() { return state; },
        /** renderer.info.memory(지오메트리·텍스처 수): 전환을 거듭해도 늘지 않는지 */
        info() { return { ...renderer!.info.memory, programs: renderer!.info.programs?.length ?? 0 }; },
        setSwapSlow(k: number) { swapSlow = k; },
        get readId() { return readId; },
        openRead,
        closeRead,
        holdTween(u: number | null) { holdU = u; frame(performance.now()); },
        /** 오버레이 사각형과 실제 3D 시트 4모서리 투영(three 카메라)의 차이(px, 최대) */
        /** 청사진 여행(?debug): 배치, 트랙 구간, 위치 고정(px, null = 스크롤), 구역 i 머무름 위치 */
        /** 유도 빛: 보이는지, 각 빛의 클래스·지금 opacity·자리. setIdle(ms): 입력 없음 대기 시간(검증용으로 줄인다) */
        glow: () => ({ on: glowOn, labels: [...sheetLabels].map(([id, el]) => ({ id, text: el.textContent, cls: el.className, ariaHidden: el.getAttribute('aria-hidden'), opacity: +getComputedStyle(el).opacity, rect: [el.getBoundingClientRect().left, el.getBoundingClientRect().top, el.getBoundingClientRect().width, el.getBoundingClientRect().height].map(Math.round) })), items: glows.map((g) => ({ id: g.id, cls: g.el.className, opacity: +getComputedStyle(g.el).opacity, rect: [g.el.getBoundingClientRect().x, g.el.getBoundingClientRect().y, g.el.offsetWidth, g.el.offsetHeight].map(Math.round) })) }),
        setGlowIdle(ms: number) { glowIdleMs = ms; if (glowOn) armIdle(ms); },
        tour: {
          plan: () => bpPlan && { order: bpPlan.order, cells: Object.fromEntries(bpPlan.cells), adjacent: bpPlan.adjacent, meanDist: +bpPlan.meanDist.toFixed(2), ok: bpPlan.ok, tries: bpPlan.tries },
          /** 구역 버튼과 같은 경로(i = 챕터 순 구역 번호) */
          go(i: number) { if (tour?.btns[i] && state === 'read') goStop(tour, tour.btnStop[i]); }, // 버튼 i와 같은 경로(청사진)
          kind: () => tour?.kind ?? null,
          btnStop: () => tour?.btnStop ?? null,
          setGlideSlow(k: number) { glideSlow = k; },
          /** 지금 화면 포즈(목표점 x·z m, 거리 m): 프레임별 기록용 */
          pose: () => lastPose && { x: lastPose.target[0], z: lastPose.target[2], dist: lastPose.dist },
          info: () => tour && { glide: !!tour.glide, glideMs: tour.glide?.ms ?? null, ppm: tour.ppm, poses: tour.poses.map((p) => [p.target[0], p.target[2], p.dist]), scrollTop: tour.track.scrollTop, total: tour.total, viewH: view.clientHeight, cur: tour.cur, active: tour.active, segs: tour.segs.map((s) => [s.kind, s.from, s.to, Math.round(s.a), Math.round(s.b)]) },
          hold(y: number | null) { tourHold = y; wake(); },
          dwellY: (i: number) => (tour ? dwellY(tour.segs, i) : null),
        },
        overlayError() {
          if (!dialog?.open || !readId) return null;
          const r = (tour?.sheet ?? dialog).getBoundingClientRect();
          const vr = view.getBoundingClientRect();
          const px = (tour?.kind === 'blueprint' ? bpCorners() : sheetCorners(readId)).map((q) => { const v = new Vector3(...q).project(camera); return [vr.left + ((v.x + 1) / 2) * view.clientWidth, vr.top + ((1 - v.y) / 2) * view.clientHeight]; });
          const xs = px.map((q) => q[0]);
          const ys = px.map((q) => q[1]);
          return +Math.max(Math.abs(r.left - Math.min(...xs)), Math.abs(r.right - Math.max(...xs)), Math.abs(r.top - Math.min(...ys)), Math.abs(r.bottom - Math.max(...ys))).toFixed(2);
        },
        get hovered() { return hovered?.id ?? null; },
        get lift() { return Object.fromEntries([...lift].map(([k, L]) => [k, +L.v.toFixed(3)])); },
        get targets() { return targets.map((t) => t.id); },
        setSelectElev(deg: number) { selElev = deg; layout(); frame(performance.now()); },
        projectWorld(x: number, y: number, z: number) { const p = new Vector3(x, y, z).project(camera); return [((p.x + 1) / 2) * view.clientWidth, ((1 - p.y) / 2) * view.clientHeight]; },
        setPose(p: { azimDeg: number; elevDeg: number; dist: number; target: [number, number, number] } | null) {
          fixedPose = p && { target: p.target, azim: (p.azimDeg * Math.PI) / 180, elev: (p.elevDeg * Math.PI) / 180, dist: p.dist };
          frame(performance.now());
        },
        setArtFlat(flat: boolean) { desk!.room.setArtFlat(flat); frame(performance.now()); },
        setArtMaterial(k: 'basic' | 'standard') { desk!.room.setArtMaterial(k); frame(performance.now()); },
        setView(o: { distanceM?: number; widthM?: number }) { desk!.room.setView(o); frame(performance.now()); },
        viewOutside() { return desk!.room.viewOutside(camera); },
        setHaze(v: number) { desk!.room.setHaze(v); frame(performance.now()); },
        setIntroBack(m: number) { introBack = m; layout(); frame(performance.now()); },
        get rack() { return { drawn: desk!.rack.drawn, others: others.length }; },
        grounding() { return desk!.grounding(); },
        /** 폴더마다 표지(알파 있는 곳) 중 카메라에서 가리지 않고 보이는 비율: 마스크 격자 점마다 카메라 → 점 raycast의 첫 폴더가 자기인지 */
        coverVisibility() {
          const out: Record<string, number> = {};
          const folders = targets.filter((t) => t.href);
          for (const t of folders) {
            const g = t.mesh.geometry;
            g.computeBoundingBox();
            const bb = g.boundingBox!;
            let seen = 0;
            let all = 0;
            for (let iy = 1; iy < 12; iy++) for (let ix = 1; ix < 8; ix++) {
              const u = ix / 8;
              const v = iy / 12;
              if (t.hitOk && !t.hitOk(new Vector2(u, v))) continue;
              const pt = t.mesh.localToWorld(new Vector3(bb.min.x + u * (bb.max.x - bb.min.x), bb.min.y + v * (bb.max.y - bb.min.y), 0));
              all++;
              const dir = pt.clone().sub(camera.position).normalize();
              ray.set(camera.position, dir);
              const first = ray.intersectObjects(folders.map((f) => f.mesh), false).find((h) => { const f = byMesh.get(h.object as never); return f && (!f.hitOk || (h.uv && f.hitOk(h.uv))); });
              if (first && first.object === t.mesh) seen++;
            }
            out[t.id] = all ? +(seen / all).toFixed(2) : 0;
          }
          return out;
        },
        get peek() { return [...peek.cur]; },
        get stats() { return { ...stats, avg: stats.frames ? stats.sum / stats.frames : 0 }; },
        resetStats() { Object.assign(stats, { frames: 0, sum: 0, max: 0 }); },
        seekIntro(t: number) { seekT = t; frame(performance.now()); },
        skip: skipNow,
        finishIntro: skipIntro, // 입력과 같은 경로(빠른 마무리)
        /** 대상의 화면 좌표: 시트는 경계 상자 가운데, 폴더는 등 면 위쪽 */
        project(id: string) {
          const t = byId.get(id)!;
          const g = t.mesh.geometry;
          g.computeBoundingBox();
          const c = g.boundingBox!.getCenter(new Vector3());
          if (t.href) { c.y = g.boundingBox!.max.y * 0.75; c.z = g.boundingBox!.max.z; } // 폴더: 등 면 위쪽(옆 폴더에 가리지 않는 곳)
          const p = t.mesh.localToWorld(c).project(camera);
          return [((p.x + 1) / 2) * view.clientWidth, ((1 - p.y) / 2) * view.clientHeight];
        },
      },
    });
  }

  if (state === 'wait') {
    // 홈에서 넘어온 View Transition이 끝난 뒤 인트로(상한 vtWaitMs)
    await Promise.race([window.__deskVT ?? null, new Promise((r) => setTimeout(r, DESK.intro.vtWaitMs))]);
    // 첫 렌더 직후 1~2프레임은 GPU 준비(셰이더·그림자 지도·텍스처 업로드)로 길다(헤드리스 120~200ms). 카메라가 멈춘 동안 넘긴다
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    if (dead) return null;
    if (state === 'wait') {
      state = 'intro';
      introT0 = performance.now();
      wake();
    }
  }
  return { destroy };
}
