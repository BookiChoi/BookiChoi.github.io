// 3D 책상 장면(마일스톤 1): 인트로 카메라 → 선택 화면(호버 뜸, 라벨, 마우스 기웃거림). 클릭 선택·오버레이는 마일스톤 2.
// 렌더는 필요할 때만(인트로, 뜸 트윈, 기웃거림이 가라앉기 전). 실패(WebGL 없음, 문맥 손실, 예외)하면 세로 읽기로 되돌린다
import { NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Raycaster, Vector2, Vector3, WebGLRenderer } from 'three';
import { DESK, type PropDef } from './desk.config';
import { buildDesk, type SheetId } from './desk3d';
import { camPos, EASE, introAt, introPose, peekTarget, selectPose, type Pose } from './rig';
import { reducedMotion } from './kit';

const C = DESK.desk3d;
const MODE_CLASSES = ['desk-js', 'desk-3d', 'desk-reduced', 'desk-ready'];
type State = 'wait' | 'intro' | 'select';

export async function createDesk3d(root: HTMLElement) {
  const html = document.documentElement;
  const view = root.querySelector<HTMLElement>('.desk-view');
  const canvas = root.querySelector<HTMLCanvasElement>('.desk-canvas');
  const label = root.querySelector<HTMLElement>('.desk-label');
  if (!view || !canvas || !label) return null;
  const band = root.querySelector<HTMLElement>('.desk-paper .attribution');
  const bandHome = band ? { parent: band.parentElement!, next: band.nextSibling } : null;
  const mobile = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 600;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduced = reducedMotion();
  const debug = new URLSearchParams(location.search).has('debug');

  let renderer: WebGLRenderer | null = null;
  let desk: Awaited<ReturnType<typeof buildDesk>> | null = null;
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
    if (band && bandHome) bandHome.parent.insertBefore(band, bandHome.next);
    root.style.removeProperty('--band-h');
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

  try {
    desk = await buildDesk({ mobile });
  } catch (e) {
    fail(e);
    return null;
  }
  // 3초 안전망(인라인 스크립트)이 이미 세로 읽기로 돌렸으면 장면을 버린다
  if (dead || !html.classList.contains('desk-js')) {
    destroy();
    return null;
  }
  const { scene, sheets } = desk;
  const camera = new PerspectiveCamera(C.camera.fov, 1, 0.05, 50);
  const ray = new Raycaster();
  const meshes = [sheets.paper.mesh, sheets.blueprint.mesh];

  let state: State = reduced ? 'select' : 'wait';
  let introT0 = 0;
  let seekT: number | null = null; // ?debug 확인용: 인트로를 이 진행값에 멈춘다
  let start: Pose = introPose();
  let sel: Pose = selectPose(1);
  const peek = { cur: [0, 0], goal: [0, 0] };
  const lift: Record<SheetId, { v: number; from: number; to: number; t0: number }> = { paper: { v: 0, from: 0, to: 0, t0: 0 }, blueprint: { v: 0, from: 0, to: 0, t0: 0 } };
  let hovered: SheetId | null = null;
  const stats = { renders: 0, frames: 0, sum: 0, max: 0, last: 0 };

  const layout = () => {
    if (band) root.style.setProperty('--band-h', `${band.offsetHeight}px`);
    const w = view.clientWidth;
    const h = view.clientHeight;
    renderer!.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    desk!.fitVignette(camera);
    start = introPose();
    sel = selectPose(camera.aspect);
  };

  const pose = (now: number): Pose => {
    if (seekT !== null) return introAt(start, sel, seekT);
    if (state === 'wait') return start;
    if (state === 'intro') return introAt(start, sel, (now - introT0) / C.camera.intro.durationMs);
    return { ...sel, azim: sel.azim + peek.cur[0], elev: sel.elev + peek.cur[1] };
  };

  const setHover = (id: SheetId | null, now: number) => {
    if (id === hovered) return;
    hovered = id;
    for (const k of ['paper', 'blueprint'] as const) {
      const L = lift[k];
      const to = k === id && !reduced ? 1 : 0;
      if (L.to !== to) Object.assign(L, { from: L.v, to, t0: now });
    }
    canvas.style.cursor = id ? 'pointer' : '';
    label.textContent = id ? (label.dataset[id] ?? '') : '';
    label.classList.toggle('is-on', !!id);
  };

  /** 시트 윗변 가운데의 화면 위치에 라벨 */
  const placeLabel = () => {
    if (!hovered) return;
    const s = sheets[hovered];
    const p = new Vector3(s.mesh.position.x, s.mesh.position.y, -C.sheets[hovered].d / 2).project(camera);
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
    if (state === 'intro' && seekT === null && now - introT0 >= C.camera.intro.durationMs) state = 'select';

    let busy = state === 'intro' && seekT === null;
    for (const k of ['paper', 'blueprint'] as const) {
      const L = lift[k];
      const u = Math.min(1, (now - L.t0) / C.lift.ms);
      L.v = L.from + (L.to - L.from) * EASE[C.lift.ease](u);
      if (u < 1) busy = true;
      const s = sheets[k];
      s.mesh.position.y = s.baseY + L.v * C.lift.height;
      const grow = 1 + L.v * C.lift.shadowGrow;
      s.shadow.scale.set(s.shadowBase.sx * grow, s.shadowBase.sz * grow, 1);
      (s.shadow.material as { opacity: number }).opacity = C.light.sheetShadow.opacity * (1 + L.v * C.lift.shadowGain);
    }
    const k = 1 - Math.exp(-C.peek.follow * dt);
    for (const i of [0, 1]) peek.cur[i] += (peek.goal[i] - peek.cur[i]) * k;
    const settle = (C.peek.settle * Math.PI) / 180;
    if (Math.abs(peek.goal[0] - peek.cur[0]) > settle || Math.abs(peek.goal[1] - peek.cur[1]) > settle) busy = true;
    else peek.cur = [...peek.goal];

    const p = pose(now);
    camera.position.set(...camPos(p));
    camera.lookAt(...p.target);
    renderer!.render(scene, camera);
    stats.renders++;
    placeLabel();
    if (busy) wake();
    else prev = 0; // 쉬는 동안의 시간은 프레임 시간에 넣지 않는다
  };
  const wake = () => {
    if (running || dead || document.hidden) return;
    running = true;
    raf = requestAnimationFrame(frame);
  };

  const skipIntro = () => {
    if (state !== 'intro' && state !== 'wait') return;
    state = 'select';
    seekT = null;
    wake();
  };

  // 입력: 인트로 중 키·클릭이면 바로 선택 화면. 선택 화면에서는 호버 뜸 + 기웃거림(마우스만)
  const ndc = new Vector2();
  on(window, 'keydown', skipIntro);
  on(view, 'pointerdown', skipIntro);
  on(view, 'pointermove', (e: PointerEvent) => {
    if (state !== 'select' || e.pointerType !== 'mouse' || !finePointer || reduced) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(meshes, false)[0];
    setHover((hit?.object.userData.sheet as SheetId | undefined) ?? null, performance.now());
    peek.goal = peekTarget(ndc.x, ndc.y);
    wake();
  });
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

  // 준비: 출처 띠를 장면 밖으로 옮기고(1단계와 같은 sticky 띠), 첫 프레임을 그린 뒤 desk-ready
  if (band) root.after(band);
  layout();
  frame(performance.now());
  html.classList.add('desk-ready');

  if (debug) {
    Object.assign(window, {
      __desk3d: {
        get state() { return state; },
        get hovered() { return hovered; },
        get lift() { return { paper: lift.paper.v, blueprint: lift.blueprint.v }; },
        get peek() { return [...peek.cur]; },
        get stats() { return { ...stats, avg: stats.frames ? stats.sum / stats.frames : 0 }; },
        resetStats() { Object.assign(stats, { frames: 0, sum: 0, max: 0 }); },
        seekIntro(t: number) { seekT = t; frame(performance.now()); },
        skip: skipIntro,
        async addProps(defs: PropDef[]) { await desk!.addProps(defs); wake(); }, // 확인 스크립트가 임시 소품(data URL)을 넣는다. 레포에는 시험 항목이 없다
        project(id: SheetId) { const p = sheets[id].mesh.position.clone().project(camera); return [((p.x + 1) / 2) * view.clientWidth, ((1 - p.y) / 2) * view.clientHeight]; },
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
