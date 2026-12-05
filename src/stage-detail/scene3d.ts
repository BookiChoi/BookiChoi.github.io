// 3D 책상 장면: 인트로 카메라 → 선택 화면(호버 뜸, 라벨, 마우스 기웃거림) → 시트 클릭 = 탑뷰 읽기, 폴더·이전/다음 = 같은 방에서 프로젝트 전환(swap.ts).
// 렌더는 필요할 때만(인트로, 뜸 트윈, 기웃거림이 가라앉기 전). 실패(WebGL 없음, 문맥 손실, 예외)하면 세로 읽기로 되돌린다
import { NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Raycaster, Vector2, Vector3, WebGLRenderer } from 'three';
import { DESK } from './desk.config';
import { ART_MS, buildDesk } from './desk3d';
import type { Target } from './kit3d';
import type { OtherProject } from './rack3d';
import { createSwapper, type OtherRaw } from './swap';
import { artSvg, artText, BP_H, BP_U, buildArt, drawArt, loadArtFonts, tabsOf, type BlueprintArt } from './blueprint';
import { MIN_TEXT } from './blueprintKit';
import { camPos, clampTarget, EASE, fitRectPose, introAt, introPose, lerpPose, peekTarget, project, selectPose, sheetCorners, sheetLayout, topPose, type Pose } from './rig';
import { reducedMotion } from './kit';
import { coverReady } from '../stage/coverArt';
import { drawPaperPage } from './paperArt';
import { figuresFor, withCopy, type FigState } from './paperFigures';
import { pageOps, paginate, readPaper, resetPaperMetrics, type PaperBook, type PaperDoc, type Region } from './paperText';

const C = DESK.desk3d;
const MODE_CLASSES = ['desk-js', 'desk-3d', 'desk-reduced', 'desk-ready'];

// [slug].astro 인라인 스크립트가 넘기는 View Transition 완료 promise(지원 안 하면 null)
declare global {
  interface Window { __deskVT?: Promise<unknown> | null }
}
type State = 'wait' | 'intro' | 'select' | 'toRead' | 'read' | 'toSelect' | 'swap';
type SheetId = 'paper' | 'blueprint';
/** 프로젝트(slug)별 마지막으로 보던 청사진 탭: 모듈 메모리라 새로고침하면 01부터(저장소는 쓰지 않는다) */
const lastTab = new Map<string, number>();
/** 프로젝트(slug)별 마지막으로 보던 결과 종이 장(0부터): lastTab과 같은 방식 */
/** 프로젝트별 종이 그림의 상태(만진 값). 메모리에만 둔다(저장소 없음) */
const figStates = new Map<string, FigState>();
let pageHintSeen = false; // 결과 종이의 쪽 넘김 안내: 한 번 넘기면 이 페이지를 떠날 때까지 다시 보이지 않는다(저장하지 않는다)
const lastPage = new Map<string, { c: number; k: number; n: number }>(); // 장 c, 그 장 안의 k번째 쪽, 그때의 전체 쪽 수 n(쪽 수는 화면 크기에 따라 달라진다)

export async function createDesk3d(root: HTMLElement) {
  const html = document.documentElement;
  const view = root.querySelector<HTMLElement>('.desk-view');
  const canvas = root.querySelector<HTMLCanvasElement>('.desk-canvas');
  const label = root.querySelector<HTMLElement>('.desk-label');
  if (!view || !canvas || !label) return null;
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
  /** 세로 읽기(JS 꺼짐과 같은 레이아웃)로: 클래스를 뗀다(출처 표기는 처음부터 챕터 10 제자리) */
  const fail = (why: unknown) => {
    if (debug) console.warn('desk3d: 세로 읽기로', why);
    destroy();
    html.classList.remove(...MODE_CLASSES);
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
    await coverReady(); // 파일꽂이 카드(rack3d)가 로고 이미지를 쓴다: 책상을 만들기 전에 준비(최대 1.5초, 실패하면 추상 마크)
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
  const stats = { renders: 0, frames: 0, sum: 0, max: 0, last: 0, artMs: 0, artBase: 0, artDraw: 0, figDraw: 0, figFrame: 0, figN: 0 }; // figDraw·figFrame: 그림 상태 변경으로 쪽을 다시 그린 시간(canvas / canvas + 렌더·업로드)의 합, figN = 횟수 // artMs: 마지막 refreshArt에서 종이 질감을 그린 시간(?debug 측정용)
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
  // 청사진: 프로젝트별 탭 그림(blueprints/<slug>/, 탭 없는 프로젝트는 표제란만). 책상 질감과 읽기 SVG는 이 프로젝트에서 마지막으로 보던 탭(lastTab, 처음엔 01). 프로젝트 전환 때 다시 만든다
  const TT = C.tour;
  const qs = new URLSearchParams(location.search);
  let bpArt: BlueprintArt | null = null; // 읽기에서 보이는 탭의 그림
  let bpTab = 0;
  let texTab = -1; // 책상 질감에 그려져 있는 탭
  // 결과 종이 묶음: 지금 쪽(0부터), 읽기 화면의 쪽 이동 요소, 진행 중인 쪽 넘김(frame이 읽는다)
  const PG = C.page;
  const PAGES = C.sheets.pages; // 종이에 싣는 장 번호(쪽은 paginate가 나눈다)
  let ppPage = 0;
  let ppHint: HTMLElement | null = null; // 쪽 넘김 안내 알약(첫 넘김 전까지)
  let pp: { nav: HTMLElement; count: HTMLElement; live: HTMLElement; over: HTMLElement; links: HTMLElement; ctrls: HTMLElement; paper: HTMLElement } | null = null;
  let figDirty = false; // 그림 상태가 바뀌었다: 다음 frame()이 지금 쪽을 한 번 다시 그린다(입력이 몰려도 프레임당 한 번)
  const wheelNav = { last: -1e9, acc: 0, lockUntil: 0, min: Infinity, done: false }; // 휠 넘김 판정(bindPageInput). min: 이 제스처에서 가장 작았던 |deltaY|, done: 이 제스처가 이미 한 쪽 넘겼다
  const wheelLog: Record<string, unknown>[] | null = debug ? [] : null; // ?debug 진단: 최근 wheel 60개(__desk3d.wheelLog())
  let pageAnim: { to: number; dir: 1 | -1; t0: number; lift: number; back: number } | null = null;
  // 종이 질감 고리: 쪽이 몇이든 질감(face) 몇 장을 돌려 쓴다. faceBase = 맨 위 슬롯의 질감 번호(넘길 때마다 ± 1), facePage[f] = 질감 f에 지금 그려져 있는 쪽(−1 = 없음)
  let faceBase = 0;
  let facePage: number[] = [];
  let pageHold: number | null = null; // ?debug 캡처용: 넘김 진행(0..1)을 이 값에 멈춘다
  const artInput = () => {
    const title = root.querySelector('.desk-paper h1')?.textContent?.trim() ?? '';
    const rows = [...root.querySelectorAll('.desk-paper .meta dt')].map((dt): [string, string] => [dt.textContent?.trim() ?? '', dt.nextElementSibling?.textContent?.trim() ?? '']);
    const slug = root.querySelector<HTMLElement>('.desk-paper canvas.project-cover')?.dataset.slug ?? location.pathname.split('/')[3] ?? '';
    return { slug, rows: [['', title], ...rows] as [string, string][] };
  };
  const makeArt = (tab = 0) => { const a = artInput(); return buildArt(a.slug, lang, a.rows, tab); };
  const curTabs = () => tabsOf(artInput().slug, lang);
  const savedTab = () => lastTab.get(artInput().slug) ?? 0;
  /** 이 프로젝트에서 마지막으로 보던 쪽: 쪽 수가 그때와 같으면 그 쪽, 달라졌으면 같은 장의 첫 쪽 */
  const savedPage = () => {
    const b = paperPages().book;
    const m = lastPage.get(artInput().slug);
    return m ? Math.min(b.pages.length - 1, (b.chapterStart[m.c] ?? 0) + (m.n === b.pages.length ? m.k : 0)) : 0;
  };
  /** 책상 질감(청사진)을 이 탭 그림으로: 기존 텍스처의 canvas만 다시 그려 올린다(desk3d setSheetArt) */
  const paintBp = (tab: number) => {
    const art = makeArt(tab);
    texTab = art.tab;
    const cs = getComputedStyle(root.querySelector('.detail') ?? root);
    const v = (name: string) => cs.getPropertyValue(name).trim();
    desk!.setSheetArt('blueprint', (x, w) => drawArt(x, art, w / BP_U, { ink: v('--bp-ink'), ink2: v('--bp-ink-2'), line: v('--bp-line'), grid: v('--bp-grid'), gridMajor: v('--bp-grid-major'), bg: v('--bp-bg') }));
    if (debug && art.warn.length) console.warn('blueprint:', art.warn);
  };
  /** 질감 face에 쪽 page를 그린다(이미 그 쪽이면 건너뜀). 아래 깔린 장은 가장자리 여백만 보이므로 맨 위가 되거나 드러나기 전에만 그리면 된다 */
  const drawFace = (face: number, page: number) => {
    const F = desk!.paper.faces;
    const f = ((face % F) + F) % F;
    if (facePage[f] === page) return;
    facePage[f] = page;
    const art = paperPages();
    const cs = getComputedStyle(root.querySelector('.detail') ?? root);
    const v = (name: string) => cs.getPropertyValue(name).trim();
    const colors = { ink: v('--paper-ink'), ink2: v('--paper-ink-2'), line: v('--paper-rule'), grid: '', gridMajor: '', bg: v('--paper-bg') };
    const live = { ...art.book.pages[page], ops: livePage(page).ops };
    desk!.setSheetArt('paper', (x, w) => drawPaperPage(x, w, live, art.w, colors, root.querySelector<HTMLCanvasElement>('.desk-paper canvas.project-cover')), f);
  };
  /** 쪽 하나만 다시 그리기(그 쪽이 지금 어느 질감에 올라 있으면): 쪽 내용이 바뀌었을 때 */
  const drawPage = (page: number) => { const f = facePage.indexOf(page); if (f >= 0) { facePage[f] = -1; drawFace(f, page); wake(); } };
  /** 묶음을 이 쪽이 맨 위인 상태로(넘김 연출 없이): 맨 위 질감에 그 쪽을 그린다 */
  const showFace = (page: number) => { drawFace(faceBase, page); desk!.paper.rotate(faceBase); };
  /**
   * 결과 종이의 쪽 묶음(paperText paginate 결과). 읽기 자세의 기하(종이 폭 px, 글자 px)로 배치한다.
   * 배치는 프로젝트·언어·기하가 바뀔 때만 다시 한다(캐시), 그리기는 drawFace가 명령만 실행
   */
  let paperArt: { key: string; w: number; h: number; pf: number; book: PaperBook; doc: PaperDoc } | null = null;
  const paperPages = () => {
    const m = paperMetrics();
    const key = `${artInput().slug}|${lang}|${m.width.toFixed(1)}|${m.pf.toFixed(2)}|${m.sheetH.toFixed(1)}`;
    if (paperArt?.key !== key) {
      const L = lang === 'ko' ? 'ko' : 'en';
      const doc = withCopy(readPaper(root.querySelector('.desk-paper')!), artInput().slug, L); // 종이 전용 짧은 글이 등록된 프로젝트는 그 장의 글을 바꿔 끼운다
      const link = getComputedStyle(root).getPropertyValue('--accent').trim();
      paperArt = { key, w: m.width, h: m.sheetH, pf: m.pf, doc, book: paginate(doc, { w: m.width, h: m.sheetH, pf: m.pf }, L, { count: (pg, n) => `${pg + 1} / ${n}`, link }, figuresFor(artInput().slug)) };
      if (import.meta.env.DEV && doc.chapters.some((c) => c.src) && paperArt.book.pages.length > doc.chapters.length) console.warn('paper sections: 한 쪽을 넘친 구획이 있다', paperArt.book.chapterOf.join(','), key); // 구획 = 한 쪽이 목표
    }
    return paperArt;
  };
  /** 이 프로젝트의 그림 상태(처음이면 그림들의 init을 모아 만든다) */
  const figState = () => {
    const slug = artInput().slug;
    let st = figStates.get(slug);
    if (!st) { st = Object.assign({}, ...figuresFor(slug).map((f) => f.init ?? {})) as FigState; figStates.set(slug, st); }
    return st;
  };
  /** 쪽 i를 지금 상태로(글 + 그림의 명령·영역, paperText pageOps) */
  const livePage = (i: number) => { const a = paperPages(); return pageOps(a.book.pages[i], a.pf, lang === 'ko' ? 'ko' : 'en', figState(), { drag: dialog?.dataset.hintDrag ?? '', toggle: dialog?.dataset.hintToggle ?? '' }); };
  /** 글꼴(모든 탭 글자)을 받은 뒤 마지막 탭 그림을 책상 질감(청사진)에 그리고, 종이 플레이스홀더도 그린다. 읽기 SVG는 다음에 열 때 */
  const refreshArt = async () => {
    const paper = root.querySelector('.desk-paper');
    const n = curTabs()?.length ?? 1;
    const text = Array.from({ length: n }, (_, i) => artText(makeArt(i))).join(' ') + (paper?.textContent ?? '') + (dialog?.dataset.hintDrag ?? '') + (dialog?.dataset.hintToggle ?? '') + '0123456789 /…+−·,.%→'; // 측정 전 글꼴이어도 글자 목록은 같다
    await loadArtFonts(text);
    await coverReady(); // 종이 1쪽은 표지 canvas를 복사한다: 표지(ProjectCover)가 이것(폰트·로고 이미지)을 기다린 뒤 그리므로 같은 것을 기다려 순서를 맞춘다
    if (dead || paper !== root.querySelector('.desk-paper')) return; // 그사이 다른 프로젝트로 바뀌었다(그쪽 refresh가 그린다)
    bpArt = null;
    bpSvg = null;
    paintBp(savedTab());
    const t0 = performance.now();
    ART_MS.base = ART_MS.draw = 0;
    resetPaperMetrics(); // 글꼴이 로드됐으니 다시 잰다
    paperArt = null;
    facePage = Array.from({ length: desk!.paper.faces }, () => -1);
    showFace(savedPage()); // 맨 위에 보이는 쪽만 지금(묶음 맨 위 = 이 프로젝트에서 마지막으로 보던 쪽), 나머지는 필요할 때(drawFace)
    stats.artMs = performance.now() - t0; // 전환 직후에 그리는 것은 맨 위 한 장
    stats.artBase = ART_MS.base;
    stats.artDraw = ART_MS.draw;
    wake();
  };
  /** glide: 카메라만 움직이는 tween(탭 전환·0 키로 시트 전체까지). 끝나면 보기 상태가 그 포즈가 된다 */
  interface Glide { from: Pose; to: () => Pose; t0: number; ms: number }
  /** 청사진 보기 상태: 카메라 목표점(x, z, 상판 위)과 거리. 입력은 goal만 바꾸고 프레임이 view를 따라가게 한다 */
  interface View { x: number; z: number; dist: number }
  /**
   * kind: 어느 시트의 읽기인지(청사진 = 탭 + 끌어서 이동·줌, 종이 = 쪽 넘김 + 끌어서 이동·줌).
   * track: 입력 칸(종이 = 쪽 넘김 입력 면, 청사진 = 조작 면, 탭 패널). poses: [시트 전체 포즈](열 때·탭 바꿀 때·0 키의 목적지). btns: 탭 바 버튼.
   * band: 버튼이 가리지 않는 화면 띠(px). zoom: 거리 범위(near = 글자 상한, far = 시트 전체). base: SVG 판을 마지막으로 실제 크기로 맞춘 사각형(움직이는 동안은 transform만).
   * vel: 터치 드래그를 놓은 뒤 관성(px/ms)
   */
  interface Tour {
    kind: SheetId; poses: Pose[]; ppm: number; track: HTMLElement; sheet: HTMLElement; nav: HTMLElement; btns: HTMLButtonElement[];
    glide: Glide | null;
    view: View; goal: View; band: { x0: number; y0: number; bw: number; bh: number }; zoom: { near: number; far: number };
    base: { l: number; t: number; w: number; h: number } | null; vel: [number, number] | null; hint: HTMLElement | null;
  }
  let tour: Tour | null = null;
  const PT = C.paperTour;
  const sectionsParam = debug ? qs.get('sections') : null; // ?debug&sections=01,08: 종이에 보이는 섹션을 이 목록으로만(검증용)
  let holdU: number | null = null; // ?debug 캡처용: 이동 진행을 이 값에 멈춘다
  let fixedPose: Pose | null = null; // ?debug 캡처용: 카메라를 이 포즈에 고정한다

  const layout = () => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    renderer!.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    desk!.fitVignette(camera);
    start = introPose(introBack);
    sel = selectPose(camera.aspect, selElev);
    const old = paperArt;
    if (old && old.key !== paperPages().key) { // 창 크기로 읽기 기하(종이 폭 px, 글자 px)가 바뀌면 쪽을 다시 나눈다: 맨 위 쪽만 지금, 나머지는 필요할 때
      endPageAnim();
      facePage = facePage.map(() => -1);
      if (tour?.kind === 'paper' && pp) { // 읽는 중: 보던 장의 첫 쪽으로
        const to = paperArt!.book.chapterStart[old.book.chapterOf[ppPage] ?? 0] ?? 0;
        showFace(to);
        showPage(tour, to);
        settlePage(to);
      } else showFace(savedPage());
    }
    if (readId && (state === 'toRead' || state === 'read')) {
      fitTop();
      placeOverlay(); // 정류장·띠·줌 범위를 다시 계산(청사진은 보기 상태를 새 범위로 클램프)
      if (tween) tween.to = tour ? tour.poses[0] : topP!;
    }
  };

  // ---- 청사진 카메라 여행 ----
  const TAN = Math.tan((C.camera.fov * Math.PI) / 360);
  const BS = sheetLayout().blueprint;
  /** 거리 dist에서 화면 1 px = 월드 몇 m(탑뷰 근사: 고도 89°라 기울기는 무시) */
  const wppAt = (dist: number) => (2 * dist * TAN) / view.clientHeight;
  /**
   * 보기 상태를 범위 안으로: 거리는 [near, far], 목표점은 버튼이 가리지 않는 띠(band)가 시트 밖을 보지 않게(띠가 시트보다 크면 그 축은 가운데).
   * 띠 밖(버튼 뒤)은 시트 가장자리 너머 책상이 보일 수 있다
   */
  const clampView = (t: Tour, v: View): View => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    const dist = Math.min(t.zoom.far, Math.max(t.zoom.near, v.dist));
    const wpp = wppAt(dist);
    const m = TT.edgePx * wpp;
    const { x0, y0, bw, bh } = t.band;
    const ox = (x0 + bw / 2 - w / 2) * wpp; // 띠 가운데가 화면 가운데에서 떨어진 월드 거리
    const oz = (y0 + bh / 2 - h / 2) * wpp;
    const lim = (c: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, c)));
    const S = sheetLayout()[t.kind]; // 청사진·종이 공통(시트 종류만 다르다)
    const sz = S.d;
    const bx = lim(v.x + ox, S.cx - S.w / 2 + (bw / 2) * wpp + m, S.cx + S.w / 2 - (bw / 2) * wpp - m);
    const bz = lim(v.z + oz, -sz / 2 + (bh / 2) * wpp + m, sz / 2 - (bh / 2) * wpp - m);
    return { x: bx - ox, z: bz - oz, dist };
  };
  const viewPose = (v: View, kind: SheetId = 'blueprint'): Pose => ({ target: [v.x, C.table.height, v.z], elev: ((kind === 'paper' ? PT.elevDeg : R.elevDeg) * Math.PI) / 180, azim: 0, dist: v.dist });
  const toView = (p: Pose): View => ({ x: p.target[0], z: p.target[2], dist: p.dist });
  /**
   * 화면 크기에 따른 값(dialog가 열린 뒤): 탭 바가 가리지 않는 띠(가로 화면 = 왼쪽 탭 바 오른쪽, 세로 화면 = 위 portraitTopPx와 아래 탭 바 사이),
   * 줌 범위(far = 시트 전체가 띠에 들어오는 거리, near = 가장 작은 글자 MIN_TEXT가 화면 maxFontPx가 되는 거리), 시트 전체 포즈(poses[0]).
   * 보기 상태는 새 범위로 다시 클램프한다
   */
  const blueprintGeom = (t: Tour) => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    const aspect = w / h;
    const vr = view.getBoundingClientRect();
    const nr = t.nav.getBoundingClientRect();
    const portrait = aspect < 1;
    const x0 = portrait ? 0 : Math.max(0, nr.right - vr.left + TT.navGapPx);
    const y0 = portrait ? TT.portraitTopPx : 0;
    const y1 = portrait ? Math.min(h, nr.top - vr.top) : h;
    t.band = { x0, y0, bw: w - x0, bh: y1 - y0 };
    const far = fitRectPose(sheetCorners('blueprint'), [BS.cx, C.table.height, 0], aspect, (TT.fitX * t.band.bw) / w, (TT.fitY * t.band.bh) / h).dist;
    // near: 글자(단위) × 화면 px/단위 = maxFontPx. 화면 px/단위 = h / (2·dist·tan) × 시트 폭 / U
    const near = Math.min(far, (MIN_TEXT * h * BS.w) / (2 * TAN * BP_U * (portrait ? TT.maxFontPxTouch : TT.maxFontPx)));
    t.zoom = { far, near };
    t.poses = [viewPose(wholeView(t))];
    t.ppm = h / (2 * far * TAN);
    if (Number.isNaN(t.view.dist)) t.view = t.goal = wholeView(t); // 처음 열 때: 시트 전체
    t.view = clampView(t, t.view);
    t.goal = clampView(t, t.goal);
  };
  /** 시트 전체 보기(띠 가운데에 시트 가운데) */
  const wholeView = (t: Tour): View => {
    const wpp = wppAt(t.zoom.far);
    return clampView(t, { x: sheetLayout()[t.kind].cx - (t.band.x0 + t.band.bw / 2 - view.clientWidth / 2) * wpp, z: -(t.band.y0 + t.band.bh / 2 - view.clientHeight / 2) * wpp, dist: t.zoom.far });
  };
  /**
   * 읽기 종이(dialog가 열린 뒤, 데스크톱·모바일·reduced 공통): 카메라는 한 포즈에 고정하고 HTML 종이만 일반 페이지처럼 스크롤한다(3D 종이는 A4 그대로, 렌더 없음).
   * 포즈: 가로 화면(동작 허용)은 탑뷰 × paperTour.zoom에서 종이 위 끝이 화면 위에 오게, 세로 화면·reduced는 탑뷰(폭 맞춤).
   * 종이 폭·맨 위 = 그 포즈에서 3D 종이를 투영한 사각형, 높이 = max(A4 투영 높이, 내용 높이)(상한 없음). 트랙 스크롤 범위 = 종이 아래 끝 + bottomPx − 뷰 높이
   */
  /** 종이 읽기의 화면 여백을 NDC 비율로([가로, 세로]): 종이가 "책상으로" 버튼 칸에 걸리는 좁은 화면은 위아래를 더 비운다 */
  const paperFit = (w: number, h: number): [number, number] => {
    const P = C.sheets.paper;
    const mx = w < h ? PT.mobileMarginX : PT.marginX;
    const wide = Math.min(w - 2 * mx, ((h - 2 * PT.marginY) * P.w) / P.d); // 좁은 여백(marginY)에서의 종이 폭
    const my = w / 2 + wide / 2 > w - PT.closeW ? PT.marginYClose : PT.marginY;
    return [1 - (2 * mx) / w, 1 - (2 * my) / h];
  };
  /** 읽기 종이의 기하(dialog 없이도 계산된다: 뷰 크기와 포즈만 쓴다): A4 한 장이 통째로 들어오는 탑뷰에서 종이의 화면 사각형과 글자 크기. 쪽 나누기(paperPages)·링크 자리가 이 값을 쓴다 */
  const paperMetrics = () => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    const p0: Pose = { ...topPose('paper', w / h, ...paperFit(w, h)), elev: (PT.elevDeg * Math.PI) / 180 }; // 거의 수직: 종이가 화면에서 직사각형이라 링크 자리를 선형으로 놓을 수 있다
    const px = sheetCorners('paper').map((q) => project(p0, w / h, q)!);
    const xs = px.map((q) => ((q[0] + 1) / 2) * w);
    const ys = px.map((q) => ((1 - q[1]) / 2) * h);
    const top = Math.min(...ys);
    const sheetH = Math.max(...ys) - top;
    return { ppm: h / (2 * p0.dist * Math.tan((C.camera.fov * Math.PI) / 360)), p0, left: Math.min(...xs), top, width: Math.max(...xs) - Math.min(...xs), sheetH, pf: Math.max(PT.minFontPx, sheetH * PT.fontPerPx) };
  };
  /** 종이 줌 상한(전체 보기 대비 배율): 화면 1 px에 질감이 0.5 px보다 성기면 뚜렷이 흐려진다 → 2 × 질감 폭 ÷ (종이 화면 폭 × 렌더 DPR), 최대 maxZoom */
  const paperZoomMax = (paperPx: number) => {
    const P = C.sheets.paper;
    const texW = (C.sheets.paperTex[mobile ? 'mobile' : 'desktop'] * P.w) / P.d;
    return Math.max(1, Math.min(PT.maxZoom, (2 * texW) / (paperPx * renderer!.getPixelRatio())));
  };
  /** 종이의 보기 범위: far = A4 통째(읽기 자세), near = 줌 상한. 띠는 화면 전체(종이가 화면보다 작은 축은 가운데에 묶인다 → 전체 보기에서는 끌어도 움직이지 않는다) */
  const paperGeom = (t: Tour) => {
    const { ppm, p0, left, width } = paperMetrics();
    t.ppm = ppm;
    dialog!.classList.toggle('pp-bottom', left < PG.navMinPx); // 종이 왼쪽 여백이 좁으면(세로 화면 포함) 쪽 이동 알약을 아래 한 줄로
    dialog!.style.setProperty('--pp-left', `${Math.round(left)}px`); // 쪽 넘김 안내가 종이 왼쪽 여백 안에서 줄바꿈하게(detail.css .pp-hint)
    t.poses = [p0];
    t.band = { x0: 0, y0: 0, bw: view.clientWidth, bh: view.clientHeight };
    t.zoom = { far: p0.dist, near: p0.dist / paperZoomMax(width) };
    if (Number.isNaN(t.view.dist)) t.view = t.goal = toView(p0); // 처음 열 때: 전체 보기
    t.view = clampView(t, t.view);
    t.goal = clampView(t, t.goal);
    placeRegions(!pageAnim);
  };
  /** 확대 상태인지(목표 기준): 전체 보기가 아니면 휠·스와이프·Space는 쪽을 넘기지 않고 이동한다 */
  const zoomed = (t: Tour) => t.goal.dist < t.zoom.far * 0.999;
  /** 쪽 위 링크·컨트롤(겹친 층)을 지금 포즈에 맞춘다(탑뷰 근사): 요소는 전체 보기 자리에 놓여 있고(placeRegions) 층에 이동 + 배율만 준다. 입력 면의 커서 표시(확대 상태 = grab)도 */
  const followPaper = (t: Tour, p: Pose) => {
    if (!pp) return;
    const up = sheetCorners('paper')[0][1] - C.table.height; // 종이 윗면은 목표점(상판)보다 묶음 두께만큼 카메라에 가깝다: 배율을 종이 면 기준으로(안 그러면 최대 확대에서 1%쯤 어긋난다)
    const s = (t.zoom.far - up) / (p.dist - up);
    const wpp = wppAt(p.dist - up);
    const whole = s > 0.9995 && Math.abs(p.target[0] - t.poses[0].target[0]) < wpp * 0.05 && Math.abs(p.target[2]) < wpp * 0.05;
    pp.over.style.transform = whole ? '' : `translate(${(view.clientWidth / 2) * (1 - s) + (t.poses[0].target[0] - p.target[0]) / wpp}px, ${(view.clientHeight / 2) * (1 - s) - p.target[2] / wpp}px) scale(${s})`;
    t.track.classList.toggle('is-zoom', zoomed(t));
  };
  /** 화면 점(뷰 px) → 종이 배치 단위(읽기 화면 CSS px, 쪽의 영역과 같은 좌표. 탑뷰 근사): 영역 히트 테스트용 */
  const toPaperUnits = (t: Tour, sx: number, sy: number): [number, number] => {
    const p = tourPose(t, performance.now());
    const m = paperMetrics();
    const up = sheetCorners('paper')[0][1] - C.table.height;
    const s = (t.zoom.far - up) / (p.dist - up);
    const wpp = wppAt(p.dist - up);
    const x0 = (sx - (view.clientWidth / 2) * (1 - s) - (t.poses[0].target[0] - p.target[0]) / wpp) / s; // followPaper의 역변환
    const y0 = (sy - (view.clientHeight / 2) * (1 - s) + p.target[2] / wpp) / s;
    return [x0 - m.left, y0 - m.top];
  };
  const tourGeom = (t: Tour) => (t.kind === 'blueprint' ? blueprintGeom(t) : paperGeom(t));
  /** 지금 화면의 읽기 포즈: 진행 중인 glide 또는 보기 상태 */
  const tourPose = (t: Tour, now: number): Pose => {
    const g = t.glide;
    if (!g) return viewPose(t.view, t.kind);
    return lerpPose(g.from, g.to(), EASE.inOutCubic(Math.min(1, Math.max(0, (now - g.t0) / (g.ms * glideSlow))))); // rAF 시각이 t0보다 앞설 수 있어 0 아래로 자른다(reduced 1 ms에서 외삽되지 않게)
  };
  let glideSlow = 1; // ?debug 캡처용: 버튼 이동을 이 배수만큼 느리게
  /** glide를 멈추고 지금 보이는 포즈를 보기 상태로(사용자가 끌거나 확대하기 시작하면) */
  const stopGlide = (t: Tour) => {
    if (!t.glide) return;
    t.view = t.goal = toView(tourPose(t, performance.now()));
    t.glide = null;
  };
  /** 지금 보기에서 목표 보기로 카메라만 이동(탭 전환·0 키). reduced는 바로 */
  const glideTo = (t: Tour, to: View) => {
    const now = performance.now();
    const from = tourPose(t, now);
    const target = clampView(t, to);
    const px = Math.hypot(target.x - from.target[0], target.z - from.target[2]) / wppAt(Math.min(target.dist, from.dist)) + Math.abs(Math.log(target.dist / from.dist)) * 400;
    const G = TT.glide;
    t.glide = { from, to: () => viewPose(target, t.kind), t0: now, ms: reduced ? 1 : Math.min(G.maxMs, Math.max(G.minMs, px * G.msPerPx)) };
    t.view = t.goal = target;
    t.vel = null;
    wake();
  };
  /**
   * 탭 바꾸기: 상태 하나(bpTab)에서 HTML 탭 바(aria-selected, roving tabindex, 탭 패널 이름)와 시트에 그린 탭(그림을 그 탭으로 다시)을 함께 바꾼다.
   * 보기는 시트 전체로 되돌린다(reduced는 바로). focus면 그 탭 버튼에 포커스(키보드로 바꿀 때)
   */
  const setTab = (t: Tour, i: number, focus = false) => {
    const n = t.btns.length;
    if (!n) return;
    i = (i + n) % n;
    bpTab = i;
    lastTab.set(artInput().slug, i);
    t.btns.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    t.track.setAttribute('aria-labelledby', t.btns[i].id);
    if (focus) t.btns[i].focus();
    if (bpArt?.tab !== i) {
      bpArt = makeArt(i);
      const svg = artSvg(bpArt);
      t.sheet.replaceChildren(svg);
      bpSvg = svg;
    }
    glideTo(t, wholeView(t));
  };
  /**
   * 청사진 판(SVG): 시트 4모서리를 이 포즈로 투영한 사각형(뷰 좌표). 쉬는 프레임(settle)에만 실제 크기로 다시 맞추고(SVG를 그 해상도로 다시 그림),
   * 움직이는 동안은 마지막 크기에 transform(이동 + 배율)만 바꿔 매 프레임 다시 그리지 않는다. 종이는 판이 없다(3D 종이를 그대로 본다)
   */
  const placeSheet = (t: Tour, p: Pose, settle = true) => {
    if (t.kind === 'paper') return;
    const w = view.clientWidth;
    const h = view.clientHeight;
    const px = sheetCorners(t.kind).map((q) => { const n = project(p, w / h, q)!; return [((n[0] + 1) / 2) * w, ((1 - n[1]) / 2) * h]; });
    const xs = px.map((q) => q[0]);
    const ys = px.map((q) => q[1]);
    const r = { l: Math.min(...xs), t: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
    if (settle || !t.base) {
      t.base = r;
      Object.assign(t.sheet.style, { left: `${r.l}px`, top: `${r.t}px`, width: `${r.w}px`, height: `${r.h}px`, transform: '' });
      return;
    }
    const b = t.base;
    t.sheet.style.transform = `translate(${r.l - b.l}px, ${r.t - b.t}px) scale(${r.w / b.w}, ${r.h / b.h})`;
  };
  /** 화면 점(뷰 px) → 시트 SVG 단위(탑뷰 근사) */
  const toSheetUnits = (t: Tour, sx: number, sy: number): [number, number] => {
    const p = tourPose(t, performance.now());
    const wpp = wppAt(p.dist);
    const wx = p.target[0] + (sx - view.clientWidth / 2) * wpp;
    const wz = p.target[2] + (sy - view.clientHeight / 2) * wpp;
    return [((wx - (BS.cx - BS.w / 2)) / BS.w) * BP_U, ((wz + C.sheets.blueprint.d / 2) / C.sheets.blueprint.d) * BP_H];
  };
  /** 화면 점이 읽는 시트(청사진 판 / 결과 종이) 위인지. 커서 표시(grab)와 "바깥을 누르면 닫기"가 같은 기준을 쓴다 */
  const onSheet = (t: Tour, sx: number, sy: number) => {
    if (t.kind === 'blueprint') { const [u, v] = toSheetUnits(t, sx, sy); return u >= 0 && u <= BP_U && v >= 0 && v <= BP_H; }
    const [x, y] = toPaperUnits(t, sx, sy);
    const m = paperMetrics();
    return x >= 0 && x <= m.width && y >= 0 && y <= m.sheetH;
  };
  /** 줌: 거리를 k배(< 1 = 확대), 화면 점(sx, sy) 아래 시트 점은 그대로. smooth면 목표만 바꾸고 프레임이 따라간다 */
  const zoomAt = (t: Tour, k: number, sx: number, sy: number, smooth: boolean) => {
    stopGlide(t);
    const g = t.goal;
    const dist = Math.min(t.zoom.far, Math.max(t.zoom.near, g.dist * k));
    const dx = sx - view.clientWidth / 2;
    const dy = sy - view.clientHeight / 2;
    const w0 = wppAt(g.dist);
    const w1 = wppAt(dist);
    t.goal = clampView(t, { x: g.x + dx * (w0 - w1), z: g.z + dy * (w0 - w1), dist });
    if (!smooth || reduced) t.view = { ...t.goal };
    wake();
  };
  /** 이동: 화면 px만큼(손가락·포인터 방향으로 시트가 따라오게) */
  const panBy = (t: Tour, dx: number, dy: number) => {
    stopGlide(t);
    const wpp = wppAt(t.goal.dist);
    t.goal = clampView(t, { x: t.goal.x - dx * wpp, z: t.goal.z - dy * wpp, dist: t.goal.dist });
    t.view = { ...t.goal, dist: t.view.dist };
    wake();
  };
  /** 프레임: 보기 상태가 목표를 따라간다(휠 줌만 부드럽게), 터치 관성. 움직이는 중이면 true */
  const stepView = (t: Tour, dt: number): boolean => {
    if (t.vel) {
      const [vx, vy] = t.vel;
      const ms = dt * 1000;
      panBy(t, vx * ms, vy * ms);
      const f = Math.exp(-ms / TT.inertiaMs);
      t.vel = Math.hypot(vx, vy) * f < 0.02 ? null : [vx * f, vy * f];
    }
    const k = 1 - Math.exp(-TT.zoomFollow * dt);
    const v = t.view;
    const g = t.goal;
    const near = Math.abs(Math.log(g.dist / v.dist)) < 1e-3 && Math.hypot(g.x - v.x, g.z - v.z) < wppAt(v.dist) * 0.3;
    t.view = near ? { ...g } : { x: v.x + (g.x - v.x) * k, z: v.z + (g.z - v.z) * k, dist: Math.exp(Math.log(v.dist) + (Math.log(g.dist) - Math.log(v.dist)) * k) };
    return !near || !!t.vel || !!t.glide;
  };
  /** 첫 조작이면 안내 알약을 지운다(세션에 한 번만 보인다) */
  const hintSeen = (t: Tour) => {
    if (!t.hint || t.hint.classList.contains('is-off')) return;
    t.hint.classList.add('is-off');
    try { sessionStorage.setItem('bp-hint-seen', '1'); } catch { /* 저장 실패해도 동작 */ }
  };
  /** 마우스 휠로 볼 wheel(줌): 줄·페이지 단위이거나, 120의 배수 계단에 가로 성분 없음. 그 밖(작은 소수 delta, 가로 성분) = 트랙패드 두 손가락 = 이동 */
  const isMouseWheel = (e: WheelEvent) => {
    const legacy = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
    return e.deltaMode !== 0 || (e.deltaX === 0 && legacy !== undefined && legacy !== 0 && Math.abs(legacy) % 120 === 0 && Math.abs(e.deltaY) >= 50);
  };
  /**
   * 조작 면(청사진·종이 공통): 드래그(마우스·한 손가락, 터치는 놓으면 관성)·두 손가락 핀치(포인터 2개)·wheel(마우스 휠·ctrl·핀치 = 줌, 트랙패드 = 이동)·
   * Safari gesture(핀치 줌)·클릭/탭(시트에 그린 탭)·키(방향키 이동, + − 줌, 0 전체). 탭 이동 키는 탭 바(role=tablist).
   * 종이는 다른 점만: wheel은 ctrl·핀치만 줌이고 나머지는 확대 상태면 이동, 전체 보기면 쪽 넘김(pageWheel). 링크·컨트롤(.pp-ctl) 위에서 누르면 끌지 않는다(클릭·끌기가 그쪽으로 가게). 키는 dialog 쪽(쪽 넘김과 함께)
   */
  const bindPan = (pan: HTMLElement) => {
    const pts = new Map<number, { x: number; y: number }>();
    let pinch: { span: number; dist: number } | null = null;
    let last: { x: number; y: number; t: number; vx: number; vy: number } | null = null;
    let moved = 0;
    let outside = false; // 이번 누름이 시트 밖(책상)에서 한 손가락으로 시작했다: 끌지 않고 밖에서 떼면 닫는다
    const local = (e: { clientX: number; clientY: number }) => { const r = view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const mid = () => { const a = [...pts.values()]; return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, span: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) }; };
    /** 시트에 그린 탭을 누르면 그 탭으로(HTML 탭 바와 같은 setTab) */
    const hitTab = (sx: number, sy: number) => {
      if (!tour || !bpArt || tour.kind !== 'blueprint') return;
      const [u, v] = toSheetUnits(tour, sx, sy);
      const i = bpArt.tabs.findIndex(({ rect: r }) => u >= r.x && u <= r.x + r.w && v >= r.y && v <= r.y + r.h);
      if (i >= 0 && i !== bpTab) setTab(tour, i);
    };
    pan.addEventListener('pointerdown', (e) => {
      if (!tour || state !== 'read' || (e.pointerType === 'mouse' && e.button !== 0) || (e.target as Element).closest?.('a, .pp-ctl')) return;
      hintSeen(tour);
      pan.setPointerCapture(e.pointerId);
      const p = local(e);
      outside = pts.size === 0 && !onSheet(tour, p.x, p.y);
      pts.set(e.pointerId, p);
      tour.vel = null;
      stopGlide(tour);
      moved = 0;
      last = { ...p, t: e.timeStamp, vx: 0, vy: 0 };
      if (pts.size === 2) { outside = false; const m = mid(); pinch = { span: m.span, dist: tour.goal.dist }; last = { x: m.x, y: m.y, t: e.timeStamp, vx: 0, vy: 0 }; }
      pan.classList.add('is-grab');
    });
    /** 커서 표시만: 시트 위 = grab, 시트에 그린 탭 위 = pointer, 시트 밖 = 기본(detail.css). 마우스 pointermove에서 클래스만 바꾼다(렌더 없음) */
    const hover = (sx: number, sy: number) => {
      if (!tour || tour.kind !== 'blueprint') return;
      const [u, v] = toSheetUnits(tour, sx, sy);
      const inR = (r: { x: number; y: number; w: number; h: number }) => u >= r.x && u <= r.x + r.w && v >= r.y && v <= r.y + r.h;
      pan.classList.toggle('on-sheet', onSheet(tour, sx, sy));
      pan.classList.toggle('on-tab', !!bpArt?.tabs.some((t) => inR(t.rect)));
    };
    pan.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') { const p = local(e); hover(p.x, p.y); }
      if (!tour || !pts.has(e.pointerId)) return;
      pts.set(e.pointerId, local(e));
      const m = pts.size >= 2 ? mid() : { ...pts.values().next().value!, span: 0 };
      if (!last) return;
      const dx = m.x - last.x;
      const dy = m.y - last.y;
      moved += Math.hypot(dx, dy);
      panBy(tour, dx, dy);
      if (pinch && pts.size >= 2 && m.span > 0) {
        tour.goal = clampView(tour, { ...tour.goal, dist: pinch.dist }); // 핀치 시작 거리 기준(누적 오차 없이)
        zoomAt(tour, pinch.span / m.span, m.x, m.y, false);
      }
      const dtm = Math.max(1, e.timeStamp - last.t);
      last = { x: m.x, y: m.y, t: e.timeStamp, vx: 0.8 * (dx / dtm) + 0.2 * last.vx, vy: 0.8 * (dy / dtm) + 0.2 * last.vy };
    });
    const end = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pts.size === 1) { const p = pts.values().next().value!; last = { ...p, t: e.timeStamp, vx: 0, vy: 0 }; pinch = null; return; } // 핀치 → 한 손가락 드래그로 이어서
      pan.classList.remove('is-grab');
      if (!tour) return;
      if (e.type === 'pointerup' && e.pointerType !== 'mouse' && last && !reduced && moved > 8 && e.timeStamp - last.t < 80) tour.vel = [last.vx, last.vy]; // 놓기 직전에 움직이고 있었으면 관성
      if (e.type === 'pointerup' && moved < 6) { const p = local(e); hitTab(p.x, p.y); } // 클릭·탭(끌지 않음): 그린 탭
      // 시트 바깥(책상)을 끌지 않고 눌렀다 떼면 "책상으로"와 같은 닫기. 열린 직후 300ms는 무시(여는 클릭·연타가 곧바로 닫지 않게). 핀치·드래그·시트 위에서 시작한 누름은 outside가 아니다
      if (e.type === 'pointerup' && moved < 6 && outside && state === 'read' && performance.now() - readAt > 300) {
        const p = local(e);
        if (!onSheet(tour, p.x, p.y)) { outsideCloseAt = performance.now(); closeRead(); }
      }
      outside = false;
      pinch = null;
      last = null;
      wake();
    };
    pan.addEventListener('pointerup', end);
    pan.addEventListener('pointercancel', end);
    pan.addEventListener('wheel', (e) => {
      if (!tour || state !== 'read') return;
      e.preventDefault();
      hintSeen(tour);
      const p = local(e);
      const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * view.clientHeight : e.deltaY;
      if (e.ctrlKey) zoomAt(tour, Math.exp(dy * 0.01), p.x, p.y, false); // 트랙패드 핀치(Chrome·Firefox), ctrl + 휠
      else if (tour.kind === 'paper') { if (zoomed(tour)) panBy(tour, -e.deltaX, -dy); else pageWheel(e, dy); }
      else if (isMouseWheel(e)) zoomAt(tour, Math.exp(dy * 0.0015), p.x, p.y, true);
      else panBy(tour, -e.deltaX, -dy);
    }, { passive: false });
    // Safari 트랙패드 핀치(gesture 이벤트, 비표준)
    let g0 = 0;
    pan.addEventListener('gesturestart', (e) => { e.preventDefault(); if (tour) { hintSeen(tour); g0 = tour.goal.dist; } });
    pan.addEventListener('gesturechange', (e) => {
      e.preventDefault();
      const ge = e as Event & { scale: number; clientX: number; clientY: number };
      if (!tour || !g0) return;
      const p = local(ge);
      tour.goal = clampView(tour, { ...tour.goal, dist: g0 });
      zoomAt(tour, 1 / ge.scale, p.x, p.y, false);
    });
    pan.addEventListener('keydown', (e) => {
      if (!tour || tour.kind !== 'blueprint' || state !== 'read' || e.altKey || e.metaKey || e.ctrlKey) return;
      const w = view.clientWidth;
      const h = view.clientHeight;
      const step = 0.15;
      const cx = tour.band.x0 + tour.band.bw / 2;
      const cy = tour.band.y0 + tour.band.bh / 2;
      const k = e.key;
      let used = true;
      if (k.startsWith('Arrow')) panBy(tour, k === 'ArrowLeft' ? w * step : k === 'ArrowRight' ? -w * step : 0, k === 'ArrowUp' ? h * step : k === 'ArrowDown' ? -h * step : 0);
      else if (k === '0') glideTo(tour, wholeView(tour));
      else if (k === '+' || k === '=') zoomAt(tour, 1 / 1.25, cx, cy, true);
      else if (k === '-' || k === '_') zoomAt(tour, 1.25, cx, cy, true);
      else used = false;
      if (used) { e.preventDefault(); hintSeen(tour); }
    });
  };
  /**
   * 입력 칸 + 판 + 버튼. 종이: 판(옮겨 온 HTML 종이)은 스크린리더용으로만 두고(시각적으로 숨김, detail.css) 입력 면(트랙)이 휠·스와이프를 쪽 넘김으로 받는다.
   * 청사진: 판(그림 SVG, pointer-events 없음) + 조작 면(탭 패널, 끌어서 이동·줌, bindPan) + 안내 알약(세션 처음 한 번) + 탭 바(role=tablist, 이름은 프로젝트 탭 이름).
   * 범위는 dialog가 열린 뒤 placeOverlay → tourGeom
   */
  const makeTour = (kind: SheetId, content: Element, tabs: string[] = []): Tour => {
    const sheet = document.createElement('div');
    sheet.className = kind === 'blueprint' ? 'bp-sheet' : 'pp-sheet';
    sheet.append(content);
    const track = document.createElement('div');
    track.tabIndex = 0; // 키 입력을 받는 면(종이: 쪽 넘김, 청사진: 조작 키)
    let hint: HTMLElement | null = null;
    if (kind === 'paper') {
      track.className = 'pp-track';
      track.setAttribute('aria-label', root.querySelector('h1')?.textContent?.trim() ?? '');
      track.append(sheet);
      bindPan(track);
      bindSwipe(track);
    } else {
      track.className = 'bp-pan';
      track.id = 'bp-pan';
      track.setAttribute('role', 'tabpanel');
      track.setAttribute('aria-labelledby', `bp-tab-${bpTab}`); // 지금 탭(setTab이 바꾼다)
      const touch = matchMedia('(pointer: coarse)').matches;
      const desc = document.createElement('span');
      desc.id = 'bp-pan-desc';
      desc.className = 'bp-pan-desc';
      desc.textContent = `${(touch ? dialog?.dataset.panHintTouch : dialog?.dataset.panHint) ?? ''}. ${dialog?.dataset.panKeys ?? ''}`;
      track.setAttribute('aria-describedby', desc.id);
      track.append(desc);
      let seen = false;
      try { seen = sessionStorage.getItem('bp-hint-seen') === '1'; } catch { /* 없으면 보인다 */ }
      if (!seen) {
        hint = document.createElement('p');
        hint.className = 'bp-hint';
        hint.setAttribute('aria-hidden', 'true'); // 같은 글은 조작 면 설명(aria-describedby)에 있다
        hint.textContent = (touch ? dialog?.dataset.panHintTouch : dialog?.dataset.panHint) ?? '';
      }
      bindPan(track);
    }
    // 탭 바: 화살표·Home·End로 탭 이동(자동 선택), 클릭·탭. 지금 탭만 tabindex 0(roving)
    const nav = document.createElement('div');
    nav.className = 'bp-nav';
    const list = document.createElement('div');
    list.className = tabs.length > 6 ? 'bp-tabs bp-tabs-wrap' : 'bp-tabs'; // 탭 7개 이상: 세로 화면에서 두 줄로 접는다(detail.css)
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', dialog?.dataset.tabsLabel ?? '');
    const btns = tabs.map((name, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bp-tab';
      b.id = `bp-tab-${i}`;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', 'bp-pan');
      b.setAttribute('aria-selected', String(i === bpTab));
      b.tabIndex = i === bpTab ? 0 : -1;
      const num = document.createElement('span');
      num.className = 'num';
      num.textContent = String(i + 1).padStart(2, '0');
      b.append(num, ` ${name}`);
      b.addEventListener('click', () => { if (tour && state === 'read') { hintSeen(tour); setTab(tour, i); } }); // click이라 Enter·Space·모바일 탭도 같은 경로
      list.append(b);
      return b;
    });
    list.addEventListener('keydown', (e) => {
      if (!tour || state !== 'read') return;
      const k = e.key;
      const to = k === 'ArrowRight' || k === 'ArrowDown' ? bpTab + 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? bpTab - 1 : k === 'Home' ? 0 : k === 'End' ? btns.length - 1 : null;
      if (to === null) return;
      e.preventDefault();
      hintSeen(tour);
      setTab(tour, to, true);
    });
    nav.append(list);
    const v0: View = { x: 0, z: 0, dist: NaN }; // NaN = 아직 범위를 모름(blueprintGeom이 시트 전체로)
    return { kind, poses: [], ppm: 1, track, sheet, nav, btns, glide: null, view: v0, goal: { ...v0 }, band: { x0: 0, y0: 0, bw: 1, bh: 1 }, zoom: { near: 0, far: 10 }, base: null, vel: null, hint };
  };
  /** 읽기 화면을 이 쪽으로 표시: 알약 글, 알림 글("3 / 7, 07 찾은 것"), 입력 면 이름, 스크린리더가 읽는 장(detail.css [data-page] = 장 순번) */
  const showPage = (t: Tour, p: number) => {
    if (!pp) return;
    ppPage = p;
    const { book, doc } = paperPages();
    const c = book.chapterOf[p] ?? 0;
    const sec = doc.chapters[c]?.src ? doc.chapters[c] : null; // 종이 구획이면 스크린리더는 그 구획의 본문 장(src)을 읽고, 알림은 구획 제목
    pp.paper.dataset.page = String((sec ? Math.max(0, (PAGES as readonly string[]).indexOf(sec.src!)) : c) + 1);
    const title = pp.paper.querySelector('h1')?.textContent?.trim() ?? '';
    const chapter = sec ? sec.title : pp.paper.querySelector(`.chapter[data-num="${PAGES[c]}"] h2`)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    const count = `${p + 1} / ${book.pages.length}`;
    pp.count.textContent = count;
    pp.live.textContent = `${count}, ${chapter}`;
    t.track.setAttribute('aria-label', `${title}, ${chapter}`);
  };
  /** 그림 상태 바꾸기(겹친 컨트롤이 부른다): 지금 쪽을 다음 프레임에 한 번 다시 그리고, 컨트롤의 값 표시를 맞춘다. say = 바뀐 그림의 요약을 알림으로 */
  const setFig = (key: string, value: FigState[string], say = true) => {
    const st = figState();
    if (st[key] !== value) { st[key] = value; figDirty = true; wake(); }
    syncCtrls(say);
  };
  /** 겹친 컨트롤과 그림 대체 텍스트를 지금 상태에 맞춘다(요소는 그대로 두고 속성만: 포커스와 끌기가 끊기지 않게) */
  const syncCtrls = (say: boolean) => {
    if (!pp) return;
    const live = livePage(ppPage);
    const said: string[] = [];
    pp.ctrls.querySelectorAll<HTMLElement>('.pp-fig').forEach((el, i) => { const t = live.alts[i]?.text ?? ''; if (el.getAttribute('aria-label') !== t) { el.setAttribute('aria-label', t); said.push(t); } });
    const regs = live.regions.filter((r): r is Exclude<Region, { kind: 'link' }> => r.kind !== 'link');
    pp.ctrls.querySelectorAll<HTMLElement>('.pp-ctl').forEach((el, i) => {
      const r = regs[i];
      if (!r) return;
      if (r.kind === 'drag') { el.setAttribute('aria-valuenow', String(r.value)); el.setAttribute('aria-valuetext', r.valueText); } else el.setAttribute('aria-pressed', String(r.on));
    });
    if (say && said.length) pp.live.textContent = said.join(' ');
  };
  /** 만질 수 있는 영역 하나의 실제 컨트롤: press·toggle = button(aria-pressed), drag = role=slider(포인터 끌기 + 방향키). 누르는 칸은 보이는 사각형보다 넓게(최소 hitPx), 테두리(::after)는 보이는 사각형에 */
  const makeCtl = (r: Exclude<Region, { kind: 'link' }>, left: number, top: number) => {
    const el: HTMLElement = r.kind === 'drag' ? document.createElement('div') : Object.assign(document.createElement('button'), { type: 'button' });
    el.className = 'pp-ctl';
    const px = Math.max(0, (PG.hitPx - r.w) / 2);
    const py = Math.max(0, (PG.hitPx - r.h) / 2);
    Object.assign(el.style, { left: `${left + r.x - px}px`, top: `${top + r.y - py}px`, width: `${r.w + 2 * px}px`, height: `${r.h + 2 * py}px` });
    el.style.setProperty('--px', `${px}px`);
    el.style.setProperty('--py', `${py}px`);
    el.setAttribute('aria-label', r.label);
    if (r.kind !== 'drag') {
      el.setAttribute('aria-pressed', String(r.on));
      el.addEventListener('click', () => setFig(r.key, r.kind === 'press' ? r.value : el.getAttribute('aria-pressed') !== 'true'));
      return el;
    }
    el.tabIndex = 0;
    el.setAttribute('role', 'slider');
    el.setAttribute('aria-orientation', r.axis === 'x' ? 'horizontal' : 'vertical');
    el.setAttribute('aria-valuemin', String(r.min));
    el.setAttribute('aria-valuemax', String(r.max));
    el.setAttribute('aria-valuenow', String(r.value));
    el.setAttribute('aria-valuetext', r.valueText);
    const fit = (v: number) => +Math.min(r.max, Math.max(r.min, Math.round(v / r.step) * r.step)).toFixed(6);
    /** 포인터 → 값: 요소의 화면 사각형에서(확대·이동 중에도 맞다). 달라붙는 값은 화면 snapPx 안에서 */
    const at = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      const sc = b.width / el.offsetWidth;
      const len = (r.axis === 'x' ? r.w : r.h) * sc;
      const t = r.axis === 'x' ? (e.clientX - b.left - px * sc) / len : 1 - (e.clientY - b.top - py * sc) / len; // 세로는 위가 큰 값
      const v = r.min + Math.min(1, Math.max(0, t)) * (r.max - r.min);
      const snap = r.snaps?.find((q) => (Math.abs(q - v) / (r.max - r.min)) * len < PG.snapPx);
      return snap ?? fit(v);
    };
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; el.setPointerCapture(e.pointerId); setFig(r.key, at(e), false); });
    el.addEventListener('pointermove', (e) => { if (el.hasPointerCapture(e.pointerId)) setFig(r.key, at(e), false); });
    el.addEventListener('pointerup', (e) => { // 놓았을 때 한 번 알린다(끄는 동안은 조용히): 이 영역이 속한 그림의 요약
      if (!el.hasPointerCapture(e.pointerId) || !pp) return;
      el.releasePointerCapture(e.pointerId);
      pp.live.textContent = livePage(ppPage).alts.find((f) => r.x >= f.x - 1 && r.y >= f.y - 1 && r.x + r.w <= f.x + f.w + 1 && r.y + r.h <= f.y + f.h + 1)?.text ?? '';
    });
    el.addEventListener('keydown', (e) => {
      const v = Number(figState()[r.key] ?? r.value);
      const k = e.key;
      const to = k === 'ArrowRight' || k === 'ArrowUp' ? v + r.step : k === 'ArrowLeft' || k === 'ArrowDown' ? v - r.step : k === 'PageUp' ? v + r.step * 10 : k === 'PageDown' ? v - r.step * 10 : k === 'Home' ? r.min : k === 'End' ? r.max : null;
      if (to === null || e.altKey || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation(); // 쪽 넘김 키(dialog)로 가지 않게
      setFig(r.key, fit(to));
    });
    return el;
  };
  /**
   * 지금 쪽의 영역마다 실제 요소를 종이의 화면 자리에 놓는다(DOM 순서 = 읽는 순서). 배치 단위가 읽기 화면 CSS px라 종이 사각형의 왼쪽 위만 더하면 된다.
   * 링크 = 투명 <a>(줄을 넘는 링크는 조각이 둘: 첫 조각이 전체 글을 이름으로 갖고 나머지는 클릭만 받는다). 그림의 영역 = 컨트롤(makeCtl) + 그림마다 대체 텍스트(role=img).
   * show = false면 비운다(넘기는 동안)
   */
  const placeRegions = (show = true) => {
    if (!pp) return;
    const m = paperMetrics();
    const els: HTMLAnchorElement[] = [];
    const ctl: HTMLElement[] = [];
    let head: HTMLAnchorElement | null = null; // 지금 링크의 첫 조각
    const live = show && paperPages().book.pages[ppPage] ? livePage(ppPage) : null;
    for (const f of live?.alts ?? []) {
      const el = document.createElement('span');
      el.className = 'pp-fig';
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', f.text);
      Object.assign(el.style, { left: `${m.left + f.x}px`, top: `${m.top + f.y}px`, width: `${f.w}px`, height: `${f.h}px` });
      ctl.push(el);
    }
    for (const r of live?.regions ?? []) {
      if (r.kind !== 'link') { ctl.push(makeCtl(r, m.left, m.top)); continue; }
      const a = document.createElement('a');
      a.href = r.href;
      if (a.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      a.draggable = false;
      Object.assign(a.style, { left: `${m.left + r.x}px`, top: `${m.top + r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
      if (head && head.href === a.href) { // 앞 줄에서 이어지는 같은 링크
        const was = head.getAttribute('aria-label') ?? '';
        head.setAttribute('aria-label', `${was}${/[/\-–]$/.test(was) ? '' : ' '}${r.label}`); // 주소·붙임표에서 끊긴 줄은 빈칸 없이 잇는다
        a.tabIndex = -1;
        a.setAttribute('aria-hidden', 'true');
      } else { head = a; a.setAttribute('aria-label', r.label); }
      els.push(a);
    }
    pp.links.replaceChildren(...els);
    pp.links.hidden = !els.length;
    pp.ctrls.replaceChildren(...ctl);
    pp.ctrls.hidden = !ctl.length;
  };
  /** 쪽 넘김 끝(또는 즉시 교체): 묶음 순서를 맞추고 맨 위 종이를 제자리로, 이 프로젝트의 마지막 쪽으로 기억하고 링크를 놓는다 */
  const settlePage = (p: number) => {
    desk!.paper.rotate(faceBase);
    desk!.paper.slide(0, 0, 0);
    const b = paperPages().book;
    const c = b.chapterOf[p] ?? 0;
    lastPage.set(artInput().slug, { c, k: p - (b.chapterStart[c] ?? 0), n: b.pages.length });
    placeRegions();
    wake();
  };
  /** 진행 중인 쪽 넘김을 바로 끝낸다(창 크기 변경, dialog가 다른 경로로 닫힘) */
  const endPageAnim = () => {
    const a = pageAnim;
    if (!a) return;
    pageAnim = null;
    if (a.dir > 0) faceBase += 1; // 앞으로 넘겼다: 슬롯 1의 질감이 맨 위가 된다
    settlePage(a.to);
  };
  /**
   * 쪽 바꾸기(읽는 중에만, 넘기는 중 입력은 무시). 쪽은 양쪽으로 순환한다(마지막 쪽의 다음 = 첫 쪽). 순환 기준 한 쪽 앞(d = 1)·뒤(d = n − 1)는 연출(frame의 pageAnim):
   * 3D 묶음에서 맨 위 종이가 들려 화면 위로 나감(뒤로 가면 반대로 들어와 덮음). reduced-motion이거나 두 쪽 이상 건너뛰면 즉시 교체
   */
  const goPage = (dest: number) => {
    const t = tour;
    if (!t || t.kind !== 'paper' || state !== 'read' || pageAnim || !pp) return;
    const n = paperPages().book.pages.length;
    const to = ((dest % n) + n) % n;
    if (to === ppPage) return;
    pageHintSeen = true; // 휠·스와이프·알약·키 모두 여기를 지난다
    ppHint?.classList.add('is-off');
    if (zoomed(t)) glideTo(t, toView(t.poses[0])); // 쪽이 바뀌면 전체 보기로(reduced는 바로)
    const d = (to - ppPage + n) % n;
    if (reduced || (d !== 1 && d !== n - 1)) {
      showFace(to); // 즉시 교체: 맨 위 질감에 바로
      showPage(t, to);
      settlePage(to);
      return;
    }
    // 맨 위 종이가 가는 곳: 카메라 쪽으로 lift만큼 들리고(세로 화면은 파일꽂이 위로), 그 높이의 시야에서 아래 끝이 화면 위를 벗어날 때까지 뒤로
    const p0 = t.poses[0];
    const cam = camPos(p0);
    const H = cam[1] - sheetCorners('paper')[0][1];
    const lift = Math.min(PG.liftMax, PG.liftFrac * H);
    const back = (H - lift) * Math.tan((C.camera.fov * Math.PI) / 360) - cam[2] + C.sheets.paper.d / 2 + 0.01;
    const dir = d === 1 ? 1 : -1;
    pageAnim = { to, dir, t0: performance.now(), lift, back };
    // 드러날 쪽을 넘기기 직전에 그린다: 앞으로 = 슬롯 1의 질감(맨 위가 치워지면 드러난다), 뒤로 = 고리를 한 칸 되돌려 맨 위 슬롯이 될 질감(화면 밖에서 들어와 덮는다)
    if (dir > 0) drawFace(faceBase + 1, to);
    else { faceBase -= 1; drawFace(faceBase, to); desk!.paper.rotate(faceBase); desk!.paper.slide(lift, back, 1); }
    placeRegions(false); // 넘기는 동안은 링크를 비운다(끝나면 settlePage가 새 쪽의 링크를 놓는다)
    showPage(t, to);
    wake();
  };
  /**
   * 쪽 넘김 휠(전체 보기에서만 온다, bindPan의 wheel이 부른다). 제스처 하나 = 한 쪽: 같은 방향 deltaY를 모아 wheelThreshold를 넘으면 넘긴 뒤 연출 + lockMs 동안 잠근다.
   * 새 제스처 = (1) 마지막 wheel 뒤 gestureGapMs 넘게 조용했다가 온 첫 이벤트, 또는 (2) 트랙패드 관성 꼬리 안에서 다시 민 것: |deltaY|가 이 제스처의 최소값보다
   * 뚜렷이 커진 이벤트(surgeRatio·surgeMinPx. 관성은 줄어들기만 한다). 한 쪽 넘긴 제스처의 남은 꼬리(관성)는 새 제스처가 올 때까지 넘기지 않는다.
   * deltaY가 0이거나 가로가 더 큰 이벤트는 건너뛴다(누적은 그대로)
   */
  const pageWheel = (e: WheelEvent, dy: number) => {
    const W = wheelNav;
    const now = e.timeStamp;
    const gap = now - W.last;
    W.last = now;
    const lock = pageAnim ? 'anim' : now < W.lockUntil ? 'lock' : '';
    const ady = Math.abs(dy);
    const vertical = ady > 0 && Math.abs(e.deltaX) <= ady;
    const fresh = gap > PG.gestureGapMs;
    const surge = !fresh && vertical && ady >= PG.surgeMinPx && ady >= W.min * PG.surgeRatio;
    if (fresh || surge) { W.acc = 0; W.min = Infinity; if (!lock) W.done = false; }
    if (vertical) W.min = Math.min(W.min, Math.max(1, ady));
    let did: string;
    if (lock) { W.acc = 0; did = 'locked'; } // 넘기는 중·직후의 휠은 버린다
    else if (W.done) did = 'tail'; // 이미 한 쪽 넘긴 제스처의 남은 관성
    else if (!vertical) did = 'ignore-axis';
    else {
      if (W.acc * dy < 0) W.acc = 0; // 방향이 바뀌면 처음부터
      W.acc += dy;
      if (Math.abs(W.acc) < PG.wheelThreshold) did = 'accumulate';
      else {
        did = 'flip';
        W.acc = 0;
        W.done = true; // 한 제스처에 한 쪽
        W.lockUntil = now + (reduced ? 0 : PG.slideMs) + PG.lockMs;
        goPage(ppPage + (dy > 0 ? 1 : -1));
      }
    }
    if (wheelLog) {
      wheelLog.push({ t: Math.round(now), gap: Math.round(gap), dy: +dy.toFixed(2), dx: +e.deltaX.toFixed(2), mode: e.deltaMode, fresh, surge, min: W.min === Infinity ? null : +W.min.toFixed(2), acc: +W.acc.toFixed(1), lock, did, page: ppPage + 1 });
      if (wheelLog.length > 60) wheelLog.shift();
    }
  };
  /** 터치 쪽 넘김: 전체 보기에서 한 손가락 세로 스와이프(swipePx 이상, 세로가 우세) = 한 쪽(위로 밀면 다음). 두 손가락(핀치)이 끼었거나 확대 상태면 넘기지 않는다 */
  const bindSwipe = (track: HTMLElement) => {
    let sw: { id: number; x: number; y: number } | null = null;
    track.addEventListener('pointerdown', (e) => { sw = e.pointerType !== 'mouse' && e.isPrimary && tour && !zoomed(tour) && !(e.target as Element).closest?.('.pp-ctl') ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null; }); // 컨트롤 위에서 시작한 끌기는 쪽을 넘기지 않는다
    track.addEventListener('pointerup', (e) => {
      if (sw?.id !== e.pointerId) return;
      const dx = e.clientX - sw.x;
      const dy = e.clientY - sw.y;
      sw = null;
      if (tour && !zoomed(tour) && Math.abs(dy) >= PG.swipePx && Math.abs(dy) > Math.abs(dx)) goPage(ppPage + (dy < 0 ? 1 : -1));
    });
    track.addEventListener('pointercancel', () => { sw = null; });
  };

  /** 탑뷰 포즈: 시트 4모서리가 화면 여백(marginX, marginY px) 안에 들어오게. 종이는 종이 전용 여백(paperFit) */
  const fitTop = () => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    const [fx, fy] = readId === 'paper' ? paperFit(w, h) : [1 - (2 * R.marginX) / w, 1 - (2 * R.marginY) / h];
    topP = topPose(readId!, w / h, fx, fy);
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
      placeSheet(tour, state === 'toRead' ? tour.poses[0] : tourPose(tour, performance.now()));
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
      tour = makeTour('paper', paperEl, []);
      for (const a of paperEl.querySelectorAll('a')) a.tabIndex = -1; // 숨긴 HTML 종이의 링크는 Tab에서 뺀다(쪽 위 링크가 대신한다, untour에서 되돌림)
      // 쪽 이동 알약([←] 2 / 7 [→])과 쪽 위 링크 묶음. 글은 dialog data-*(i18n)
      const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string) => Object.assign(document.createElement(tag), { className: cls });
      const nav = mk('div', 'pp-nav');
      nav.setAttribute('role', 'group');
      nav.setAttribute('aria-label', dialog!.dataset.pagesLabel ?? '');
      const btn = (cls: string, glyph: string, name: string, d: number) => {
        const b = mk('button', cls);
        b.type = 'button';
        b.textContent = glyph;
        b.setAttribute('aria-label', name);
        b.addEventListener('click', () => goPage(ppPage + d)); // 순환이라 끝 버튼도 항상 동작
        return b;
      };
      const prev = btn('pp-prev', '←', dialog!.dataset.pagePrev ?? '', -1);
      const next = btn('pp-next', '→', dialog!.dataset.pageNext ?? '', 1);
      const count = mk('span', 'pp-count');
      count.setAttribute('aria-hidden', 'true'); // 같은 글은 알림(pp-live)이 읽는다
      const live = mk('span', 'pp-live');
      live.setAttribute('aria-live', 'polite');
      const links = mk('div', 'pp-links');
      links.setAttribute('role', 'group');
      links.setAttribute('aria-label', dialog!.dataset.linksLabel ?? '');
      const ctrls = mk('div', 'pp-ctrls');
      ctrls.setAttribute('role', 'group');
      ctrls.setAttribute('aria-label', dialog!.dataset.controlsLabel ?? '');
      const over = mk('div', 'pp-over'); // 확대·이동을 따라가는 층(followPaper가 transform)
      over.append(ctrls, links);
      nav.append(prev, count, next, live);
      tour.track.append(over); // 입력 면 안: 링크·컨트롤 위에서 시작한 휠도 쪽 넘김·이동이 받는다
      pp = { nav, count, live, over, links, ctrls, paper: paperEl };
      showPage(tour, savedPage());
      readBody.append(tour.track, nav);
      if (!pageHintSeen && paperPages().book.pages.length > 1) {
        // 쪽 넘김 안내: 스크롤(터치는 스와이프, bindSwipe)로 넘어간다는 것을 첫 넘김 전까지 알린다. 같은 동작은 쪽 알약 버튼에도 있어 aria-hidden
        ppHint = mk('p', 'bp-hint pp-hint');
        ppHint.setAttribute('aria-hidden', 'true');
        ppHint.textContent = (matchMedia('(pointer: coarse)').matches ? dialog!.dataset.pageHintTouch : dialog!.dataset.pageHint) ?? '';
        readBody.append(ppHint);
      }
      dialog!.classList.add('is-tour');
    } else {
      // 열 때는 이 프로젝트에서 마지막으로 보던 탭(책상 질감과 같은 그림). 글꼴을 기다리기 전에 열면 지금 글꼴로(질감은 refreshArt가 나중에 맞춘다)
      if (!bpArt || bpArt.tab !== savedTab()) { bpArt = makeArt(savedTab()); bpSvg = null; }
      bpTab = bpArt.tab;
      bpSvg ??= artSvg(bpArt);
      dialog!.setAttribute('aria-label', label.dataset.blueprint ?? '');
      // 탭 그림이 있으면 탭 + 끌어서 이동·줌, 없으면(표제란만) 단순 읽기(탑뷰 한 장)
      const tabs = curTabs();
      if (!tabs) { readBody.append(bpSvg); return; }
      tour = makeTour('blueprint', bpSvg, tabs);
      readBody.append(tour.sheet, tour.track, tour.nav, ...(tour.hint ? [tour.hint] : []));
      dialog!.classList.add('is-tour');
    }
  };
  /** 여행 구조를 걷어 낸다(종이는 판에서 꺼내 단순 읽기 자리로) */
  const untour = () => {
    if (!tour) return;
    if (tour.kind === 'paper' && paperHome) readBody!.append(paperHome.el);
    if (pp) { // 쪽 이동 요소를 걷고 종이를 읽기 전으로
      pp.nav.remove();
      ppHint?.remove();
      ppHint = null;
      delete pp.paper.dataset.page;
      for (const a of pp.paper.querySelectorAll('a')) a.removeAttribute('tabindex');
      pp = null;
      dialog?.classList.remove('pp-bottom');
    }
    tour.sheet.remove(); tour.track.remove(); tour.nav.remove(); tour.hint?.remove();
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

  let readAt = 0; // 읽기 상태가 된 시각
  let outsideCloseAt = 0; // 바깥 누름으로 닫은 시각: 그 누름의 click이 책상 클릭(시트 열기·폴더 이동)으로 이어지지 않게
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
      readAt = now;
      tween = null;
      peek.cur = [0, 0];
      appeared = true;
      fade(1, R.reducedFadeMs);
      frame(now);
      return;
    }
    state = 'toRead';
    tween = { from: lastPose ?? sel, to: tour ? tour.poses[0] : topP!, t0: now, ms: R.moveMs, done: () => { state = 'read'; readAt = performance.now(); } }; // 청사진: 시트 전체(첫 탭), 종이: 고정 포즈
    peek.cur = [0, 0]; // 돌아올 때 select 포즈에서 기웃거림이 튀지 않게(이동은 lastPose에서 시작)
    wake();
  };

  const focusBack = (id: SheetId | null) => { if (id) picks.get(id)?.focus({ preventScroll: true }); };
  const closeRead = () => {
    if (state !== 'read' || !dialog || pageAnim) return; // 이동 중·닫는 중(이중 Esc)·장 넘기는 중에는 무시
    state = 'toSelect';
    const id = readId;
    if (tour?.kind === 'blueprint' && texTab !== bpTab) {
      paintBp(bpTab); // 책상 질감을 보던 탭으로(닫을 때 한 번, 페이드 아래에서 바뀐다)
      frame(performance.now()); // 새 질감을 지금 읽기 포즈로 한 번 렌더한다: 없으면 페이드 동안 예전 탭으로 그린 마지막 프레임이 비친다
    }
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
    endPageAnim();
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
    if (state === 'read' || state === 'toSelect') return tour ? tourPose(tour, now) : topP!;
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
  // 파일꽂이 안내 라벨(상시, 하나): "파일을 누르면 그 프로젝트로 간다"는 것만 알린다(프로젝트는 카드의 마크로 구분). 시트 라벨과 같은 모양·같은 조건(.glow-on)
  const rackLabel = label.cloneNode(false) as HTMLElement;
  rackLabel.classList.add('is-sheet', 'is-rack');
  rackLabel.textContent = label.dataset.switch ?? '';
  label.after(rackLabel);
  let rackLabelKey = '';
  let rackHintTimer = 0; // 안내 라벨은 선택 화면이 될 때마다 RACK_HINT_MS만 보인다(계속 떠 있으면 프로젝트 제목과 겹친다). 클래스만 바꾸고 렌더는 요청하지 않는다
  const RACK_HINT_MS = 2000;
  let glowOn = false;
  let glowSeen = false;
  let glowTimer = 0;
  let glowIdleMs: number = GL.idleMs;
  off.push(() => { clearTimeout(glowTimer); clearTimeout(rackHintTimer); for (const g of glows) g.el.remove(); for (const el of sheetLabels.values()) el.remove(); rackLabel.remove(); });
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
      // 파일꽂이 안내: 들어왔을 때·프로젝트 전환 뒤·읽기에서 돌아왔을 때 잠깐(다시 켜지면 타이머를 새로)
      clearTimeout(rackHintTimer);
      rackLabel.classList.toggle('is-brief', on);
      if (on) rackHintTimer = window.setTimeout(() => rackLabel.classList.remove('is-brief'), RACK_HINT_MS);
    }
    if (on) {
      placeGlows(p);
      for (const [id, el] of sheetLabels) { // 시트 위쪽 가장자리 가운데(공용 라벨과 같은 자리 규칙)
        const a = byId.get(id)?.anchor().project(camera);
        if (!a) continue;
        const key = `translate(${Math.round(((a.x + 1) / 2) * view.clientWidth)}px, ${Math.round(((1 - a.y) / 2) * view.clientHeight)}px) translate(-50%, calc(-100% - 10px))`;
        if (sheetLabelKey.get(id) !== key) { sheetLabelKey.set(id, key); el.style.transform = key; }
      }
      // 파일꽂이 라벨: 파일들 위 끝의 가운데 위. 화면 밖으로 나가지 않게(좁은 화면은 파일 줄이 왼쪽 끝에 걸린다) 좌우와 헤더·막대 아래로 자른다
      const files = targets.filter((t) => t.href);
      const show = files.length > 0 && !!rackLabel.textContent;
      if (rackLabel.hidden === show) rackLabel.hidden = !show;
      if (show) {
        const w = view.clientWidth;
        let sx = 0;
        let top = Infinity;
        for (const f of files) {
          const a = f.anchor().project(camera);
          sx += ((a.x + 1) / 2) * w;
          top = Math.min(top, ((1 - a.y) / 2) * view.clientHeight);
        }
        const half = rackLabel.offsetWidth / 2;
        const x = Math.round(Math.min(Math.max(sx / files.length, half + 8), w - half - 8));
        const y = Math.round(Math.max(top, 96 + rackLabel.offsetHeight + 10));
        const key = `translate(${x}px, ${y}px) translate(-50%, calc(-100% - 10px))`;
        if (rackLabelKey !== key) { rackLabelKey = key; rackLabel.style.transform = key; }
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
    if (state === 'toRead' && readId === 'paper') { // 종이를 여는 동안(카메라 이동 중) 앞뒤 쪽의 질감을 미리, 한 프레임에 한 장씩
      const n = paperPages().book.pages.length;
      const F = desk!.paper.faces;
      const want: [number, number][] = [[faceBase + 1, (ppPage + 1) % n], [faceBase - 1, (ppPage - 1 + n) % n]];
      const miss = n > 1 && want.find(([f, pg]) => facePage[((f % F) + F) % F] !== pg);
      if (miss) drawFace(miss[0], miss[1]);
    }
    let figT0 = 0;
    if (figDirty) { // 그림 상태가 바뀌었다: 지금 쪽이 올라 있는 질감만 다시 그린다(이 프레임의 렌더가 올린다)
      figDirty = false;
      const f = facePage.indexOf(ppPage);
      if (f >= 0) { figT0 = performance.now(); facePage[f] = -1; drawFace(f, ppPage); stats.figDraw += performance.now() - figT0; }
    }
    if (pageAnim && tour) { // 쪽 넘김: 맨 위 종이가 들려 화면 위로 나간다(뒤로는 반대로)
      const a = pageAnim;
      busy = true;
      if (pageHold !== null) a.t0 = now - pageHold * PG.slideMs;
      const u = Math.min(1, Math.max(0, (now - a.t0) / PG.slideMs));
      const e = a.dir > 0 ? u : 1 - u;
      // 먼저 들리고(앞 35%) 그다음 뒤로 빠진다: 세로 화면에서 종이 뒤 파일꽂이 위로 지나가게
      desk!.paper.slide(a.lift * EASE.outCubic(Math.min(1, e / 0.35)), a.back * EASE.inOutCubic(Math.max(0, (e - 0.15) / 0.85)), EASE.inOutCubic(e));
      if (u >= 1 && pageHold === null) endPageAnim();
    }
    if (tour && state === 'read' && stepView(tour, dt)) busy = true; // 보기 상태가 목표를 따라감·관성·glide 중

    const p = pose(now);
    lastPose = p;
    if (tour && (state === 'read' || state === 'toSelect')) {
      if (tour.glide && now - tour.glide.t0 >= tour.glide.ms * glideSlow) tour.glide = null; // 끝: 보기 상태 = 목표 포즈라 잔여 움직임 없음
      placeSheet(tour, p, !busy); // 쉬는 프레임에만 SVG를 실제 크기로(움직이는 동안은 transform)
      if (tour.kind === 'paper') followPaper(tour, p);
    }
    if (desk!.room.tick(now)) busy = true; // 창밖 크로스페이드 중
    if (tween && now - tween.t0 >= tween.ms) { const done = tween.done; tween = null; done(); }
    camera.position.set(...camPos(p));
    camera.lookAt(...p.target);
    renderer!.render(scene, camera);
    stats.renders++;
    if (figT0) { stats.figFrame += performance.now() - figT0; stats.figN++; }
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
  // 마지막 입력이 키보드인지(dialog data-kb): Chrome은 dialog가 처음 준 트랙·조작 면 포커스를 마우스로 열어도 :focus-visible로 봐서, 테두리는 키보드일 때만 그린다
  on(window, 'keydown', (e: KeyboardEvent) => { if (!['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) dialog?.toggleAttribute('data-kb', true); }, { capture: true }); // 보조 키만 누른 것(ctrl + 휠 줌 직전 등)은 키보드 사용으로 치지 않는다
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
    if (state !== 'select' || performance.now() - outsideCloseAt < 400) return;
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
    // 결과 종이 키. 전체 보기: Space·PageDown·→·↓ = 다음 쪽, Shift+Space·PageUp·←·↑ = 이전 쪽(키 반복과 넘기는 중은 무시, 버튼 위 Space는 버튼이 받는다).
    // 확대 상태: 방향키 = 이동(화면의 15%), Space·PageDown·PageUp은 넘기지 않는다. + − = 1.25배 줌(화면 가운데 기준), 0 = 전체 보기
    on(dialog, 'keydown', (e: KeyboardEvent) => {
      const t = tour;
      if (t?.kind !== 'paper' || state !== 'read' || e.altKey || e.metaKey || e.ctrlKey) return;
      const k = e.key;
      if ((e.target as Element | null)?.closest?.(`input, textarea, select, [contenteditable]${k === ' ' ? ', button' : ''}`)) return;
      const w = view.clientWidth;
      const h = view.clientHeight;
      const next = k === 'PageDown' || ((k === 'ArrowRight' || k === 'ArrowDown' || k === ' ') && !e.shiftKey);
      const back = k === 'PageUp' || ((k === 'ArrowLeft' || k === 'ArrowUp') && !e.shiftKey) || (k === ' ' && e.shiftKey);
      if (k === '+' || k === '=') zoomAt(t, 1 / 1.25, w / 2, h / 2, true);
      else if (k === '-' || k === '_') zoomAt(t, 1.25, w / 2, h / 2, true);
      else if (k === '0') glideTo(t, toView(t.poses[0]));
      else if (!next && !back) return;
      else if (zoomed(t)) { if (k.startsWith('Arrow')) panBy(t, k === 'ArrowLeft' ? w * 0.15 : k === 'ArrowRight' ? -w * 0.15 : 0, k === 'ArrowUp' ? h * 0.15 : k === 'ArrowDown' ? -h * 0.15 : 0); }
      else if (!e.repeat) goPage(ppPage + (next ? 1 : -1));
      e.preventDefault();
    });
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
        bpSvg = bpArt = null; // 청사진은 새 프로젝트 그림으로(질감은 글꼴을 받은 뒤 refreshArt)
        void refreshArt();
        for (const el of sheetLabels.values()) el.classList.remove('is-dim'); // 새 프로젝트: 상시 라벨 흐림 초기화
        setHover(null, performance.now());
        desk!.rebuildRack(toOthers(next));
        refreshTargets();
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

  // 준비: 첫 프레임을 그린 뒤 desk-ready. 청사진 그림(책상 질감)은 글꼴을 받은 뒤 그린다
  void refreshArt();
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
        /** 읽기(?debug): 청사진 탭·보기 상태, 종이 고정 포즈 */
        /** 유도 빛: 보이는지, 각 빛의 클래스·지금 opacity·자리. setIdle(ms): 입력 없음 대기 시간(검증용으로 줄인다) */
        glow: () => ({ on: glowOn, labels: [...sheetLabels].map(([id, el]) => ({ id, text: el.textContent, cls: el.className, ariaHidden: el.getAttribute('aria-hidden'), opacity: +getComputedStyle(el).opacity, rect: [el.getBoundingClientRect().left, el.getBoundingClientRect().top, el.getBoundingClientRect().width, el.getBoundingClientRect().height].map(Math.round) })), items: glows.map((g) => ({ id: g.id, cls: g.el.className, opacity: +getComputedStyle(g.el).opacity, rect: [g.el.getBoundingClientRect().x, g.el.getBoundingClientRect().y, g.el.offsetWidth, g.el.offsetHeight].map(Math.round) })) }),
        setGlowIdle(ms: number) { glowIdleMs = ms; if (glowOn) armIdle(ms); },
        tour: {
          /** 지금 탭(청사진)과 탭 이름 */
          tab: () => ({ i: bpTab, tabs: curTabs(), drawn: bpArt?.tab ?? null, tex: texTab, saved: savedTab() }),
          setTab(i: number) { if (tour?.kind === 'blueprint' && state === 'read') setTab(tour, i); }, // 탭 바와 같은 경로
          kind: () => tour?.kind ?? null,
          /** 결과 종이 쪽(0부터): 지금 쪽·장, 전체 쪽 수, 기억한 쪽, 넘기는 중인지, 질감 고리. setPage = 알약·키와 같은 경로. holdPage(u): 넘김 진행을 멈춘다(캡처용) */
          page: () => { const b = paperPages().book; return { i: ppPage, n: b.pages.length, chapter: b.chapterOf[ppPage], saved: savedPage(), anim: !!pageAnim, faces: facePage.join(','), base: faceBase, live: pp?.live.textContent ?? null }; },
          /** 쪽 나누기 결과: 쪽별 장·줄·채움·넘침·영역·명령 수와 쪽 ↔ 장 대응표. 배치 단위 = 읽기 화면 CSS px. rect = 종이의 화면 사각형, pf = 글자 px */
          book: () => { const a = paperPages(); const b = a.book; const m = paperMetrics(); const lv = b.pages.map((_, i) => livePage(i)); return { key: a.key, w: a.w, h: a.h, pf: m.pf, rect: { left: m.left, top: m.top, width: m.width, height: m.sheetH }, chapterStart: b.chapterStart, chapterOf: b.chapterOf, pages: b.pages.map((p, i) => ({ chapter: p.chapter, first: p.first, lines: p.lines, figLines: lv[i].lines, figs: p.figs.map((f) => ({ id: f.fig.id, x: f.x, y: f.y, w: f.w, h: f.h })), fill: +p.fill.toFixed(3), over: +p.over.toFixed(1), regions: lv[i].regions, textOps: p.ops.filter((o) => o.t === 'text').length, maxY: Math.round(Math.max(0, ...p.ops.map((o) => (o.t === 'text' ? o.y : Math.max(...o.d.flat().map((q) => q[1])))))) })) }; },
          /** 쪽 i를 질감과 같은 방식으로 그린 PNG(data URL) */
          pagePng: (i: number) => { const a = paperPages(); const cs = getComputedStyle(root.querySelector('.detail') ?? root); const v = (name: string) => cs.getPropertyValue(name).trim(); return desk!.sheetPreview('paper', (x, w) => drawPaperPage(x, w, { ...a.book.pages[i], ops: livePage(i).ops }, a.w, { ink: v('--paper-ink'), ink2: v('--paper-ink-2'), line: v('--paper-rule'), grid: '', gridMajor: '', bg: v('--paper-bg') }, root.querySelector<HTMLCanvasElement>('.desk-paper canvas.project-cover'))).toDataURL('image/png'); },
          /** 종이 4모서리의 화면 좌표(지금 읽기 포즈로 투영): 링크 자리 오차 확인용 */
          corners: () => { const p = lastPose ?? paperMetrics().p0; const w = view.clientWidth; const h = view.clientHeight; return sheetCorners('paper').map((q) => { const n = project(p, w / h, q)!; return [((n[0] + 1) / 2) * w, ((1 - n[1]) / 2) * h]; }); },
          /** 그림 상태와 바꾸기(컨트롤과 같은 경로), 다시 그리기 시간 합(ms)·횟수 */
          fig: () => ({ state: { ...figState() }, draw: stats.figDraw, frame: stats.figFrame, n: stats.figN }),
          setFig: (key: string, v: string | number | boolean) => setFig(key, v),
          /** 화면 점 → 종이 배치 단위, 확대 상태인지 */
          toPaper: (sx: number, sy: number) => tour?.kind === 'paper' ? toPaperUnits(tour, sx, sy) : null,
          zoomed: () => !!tour && zoomed(tour),
          setPage(i: number) { goPage(i); },
          holdPage(u: number | null) { pageHold = u; wake(); },
          setGlideSlow(k: number) { glideSlow = k; },
          /** 지금 화면 포즈(목표점 x·z m, 거리 m): 프레임별 기록용 */
          pose: () => lastPose && { x: lastPose.target[0], z: lastPose.target[2], dist: lastPose.dist },
          info: () => tour && { glide: !!tour.glide, glideMs: tour.glide?.ms ?? null, ppm: tour.ppm, poses: tour.poses.map((p) => [p.target[0], p.target[2], p.dist]), view: tour.view, goal: tour.goal, zoom: tour.zoom, band: tour.band, vel: tour.vel, hint: tour.hint ? !tour.hint.classList.contains('is-off') : null, viewH: view.clientHeight },
          /** 보기 상태를 바로 이 값으로(범위 안으로 클램프) */
          setView(v: { x: number; z: number; dist: number }) { if (tour) { tour.glide = null; tour.view = tour.goal = clampView(tour, v); wake(); } },
        },
        overlayError() {
          if (!dialog?.open || !readId) return null;
          const r = (tour?.sheet ?? dialog).getBoundingClientRect();
          const vr = view.getBoundingClientRect();
          const px = sheetCorners(readId).map((q) => { const v = new Vector3(...q).project(camera); return [vr.left + ((v.x + 1) / 2) * view.clientWidth, vr.top + ((1 - v.y) / 2) * view.clientHeight]; });
          const xs = px.map((q) => q[0]);
          const ys = px.map((q) => q[1]);
          return +Math.max(Math.abs(r.left - Math.min(...xs)), Math.abs(r.right - Math.max(...xs)), Math.abs(r.top - Math.min(...ys)), Math.abs(r.bottom - Math.max(...ys))).toFixed(2);
        },
        /** 청사진 탭 i 그림 검사: 경고(작은 글자 등), 글 줄 상자(겹침·잘림), 글 전체(숫자 대조) */
        bpArt: (i = 0) => { const a = makeArt(i); return { warn: a.warn, boxes: a.boxes, frames: a.frames, title: a.title, tabRects: a.tabs.map((t) => t.rect), tabs: a.tabs.map((t) => t.label), text: a.ops.flatMap((o) => (o.t === 'text' ? [o.segs.map((g) => g.s).join('')] : [])) }; },
        /** 끝 스크롤 넘김 진단: 최근 wheel 이벤트 60개(시각, 간격, deltaY·X, 위치와 끝 판정, 새 제스처·surge, 누적, 잠금, 결정). true를 주면 비운다 */
        wheelLog(clear = false) { if (clear && wheelLog) wheelLog.length = 0; return wheelLog ? [...wheelLog] : []; },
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
