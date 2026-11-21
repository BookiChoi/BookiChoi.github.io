// 3D 책상 장면: 인트로 카메라 → 선택 화면(호버 뜸, 라벨, 마우스 기웃거림, 파일꽂이 폴더 클릭 → 다른 프로젝트). 시트 클릭·오버레이는 마일스톤 2.
// 렌더는 필요할 때만(인트로, 뜸 트윈, 기웃거림이 가라앉기 전). 실패(WebGL 없음, 문맥 손실, 예외)하면 세로 읽기로 되돌린다
import { NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Raycaster, Vector2, Vector3, WebGLRenderer } from 'three';
import { DESK } from './desk.config';
import { buildDesk } from './desk3d';
import type { Target } from './kit3d';
import type { OtherProject } from './rack3d';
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

  // 다른 프로젝트(파일꽂이 폴더): [slug].astro가 slug와 제목만 JSON으로 넘긴다
  const lang = html.lang || location.pathname.split('/')[1];
  let others: OtherProject[] = [];
  try {
    const raw = JSON.parse(document.getElementById('desk-projects')?.textContent ?? '[]') as { slug: string; title: string; hue: number }[];
    others = raw.map((p) => ({ slug: p.slug, title: p.title, hue: Number(p.hue) || 0, href: `/${lang}/projects/${p.slug}/` }));
  } catch {
    others = []; // 데이터가 깨졌으면 폴더 없이
  }
  // ?debug&others=N: 홀더 레이아웃 확인용 가짜 목록(이 조건에서만 불러오는 별도 모듈)
  const fakeN = debug ? new URLSearchParams(location.search).get('others') : null;
  if (fakeN !== null) others = (await import('./debugOthers')).fakeOthers(others, Number(fakeN), lang);
  try {
    desk = await buildDesk({ mobile, others });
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
  const meshes = targets.map((t) => t.mesh);
  const byMesh = new Map(targets.map((t) => [t.mesh, t]));
  const byId = new Map(targets.map((t) => [t.id, t]));

  let state: State = reduced ? 'select' : 'wait';
  let introT0 = 0;
  let seekT: number | null = null; // ?debug 확인용: 인트로를 이 진행값에 멈춘다
  let introBack: number | undefined; // ?debug 비교용 인트로 거리 덮어쓰기
  let start: Pose = introPose();
  let sel: Pose = selectPose(1);
  const peek = { cur: [0, 0], goal: [0, 0] };
  const lift = new Map(targets.map((t) => [t.id, { v: 0, from: 0, to: 0, t0: 0 }]));
  let hovered: Target | null = null;
  let selElev: number | undefined; // ?debug 비교 캡처용 고도 덮어쓰기
  const stats = { renders: 0, frames: 0, sum: 0, max: 0, last: 0 };

  const layout = () => {
    if (band) root.style.setProperty('--band-h', `${band.offsetHeight}px`);
    const w = view.clientWidth;
    const h = view.clientHeight;
    renderer!.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    desk!.fitVignette(camera);
    start = introPose(introBack);
    sel = selectPose(camera.aspect, selElev);
  };

  const pose = (now: number): Pose => {
    if (seekT !== null) return introAt(start, sel, seekT);
    if (state === 'wait') return start;
    if (state === 'intro') return introAt(start, sel, (now - introT0) / C.camera.intro.durationMs);
    return { ...sel, azim: sel.azim + peek.cur[0], elev: sel.elev + peek.cur[1] };
  };

  const setHover = (t: Target | null, now: number) => {
    if (t === hovered) return;
    hovered = t;
    for (const [id, L] of lift) {
      const to = id === t?.id && !reduced ? 1 : 0;
      if (L.to !== to) Object.assign(L, { from: L.v, to, t0: now });
    }
    canvas.style.cursor = t ? 'pointer' : '';
    label.textContent = t ? (t.label ?? label.dataset[t.id] ?? '') : '';
    label.classList.toggle('is-on', !!t);
  };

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
    if (state === 'intro' && seekT === null && now - introT0 >= C.camera.intro.durationMs) state = 'select';

    let busy = state === 'intro' && seekT === null;
    for (const t of targets) {
      const L = lift.get(t.id)!;
      const u = Math.min(1, (now - L.t0) / t.liftMs);
      L.v = L.from + (L.to - L.from) * EASE[C.lift.ease](u);
      if (u < 1) busy = true;
      t.lift(L.v);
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
  on(view, 'pointerdown', skipIntro);
  on(view, 'pointermove', (e: PointerEvent) => {
    if (state !== 'select' || e.pointerType !== 'mouse' || !finePointer || reduced) return;
    setHover(pick(e.clientX, e.clientY), performance.now());
    peek.goal = peekTarget(ndc.x, ndc.y);
    wake();
  });
  on(view, 'click', (e: MouseEvent) => {
    if (state !== 'select') return;
    const t = pick(e.clientX, e.clientY);
    if (t?.href) location.href = t.href; // 폴더 → 다른 프로젝트(마우스·터치 공통). 시트 클릭은 마일스톤 2
  });
  // 키보드: 숨긴 nav(다른 프로젝트 링크)에 포커스가 오면 그 폴더를 띄우고 라벨
  const nav = document.querySelector<HTMLElement>('.desk-others');
  if (nav) {
    on(nav, 'focusin', (e: FocusEvent) => {
      const slug = (e.target as HTMLElement).dataset?.slug;
      setHover((slug && byId.get(`folder:${slug}`)) || null, performance.now());
      wake();
    });
    on(nav, 'focusout', () => { setHover(null, performance.now()); wake(); });
  }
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
        get hovered() { return hovered?.id ?? null; },
        get lift() { return Object.fromEntries([...lift].map(([k, L]) => [k, +L.v.toFixed(3)])); },
        get targets() { return targets.map((t) => t.id); },
        setSelectElev(deg: number) { selElev = deg; layout(); frame(performance.now()); },
        projectWorld(x: number, y: number, z: number) { const p = new Vector3(x, y, z).project(camera); return [((p.x + 1) / 2) * view.clientWidth, ((1 - p.y) / 2) * view.clientHeight]; },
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
        skip: skipIntro,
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
