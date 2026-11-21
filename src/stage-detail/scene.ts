// 책상 장면 로직: 도착 다이브(시간) → 종이(스크롤) → 패닝 → 청사진. 휠·스와이프는 가로채지 않고 스크롤 위치만 읽는다.
// 배치 3가지(DOM과 로직 공유):
//   desk    full + 가로 화면: 사진 한 판(전체)에 종이 글과 청사진 SVG를 얹고 세계 transform으로 패닝
//   column  full + 세로 화면: 종이 크롭 판 → 어두운 간격 → 청사진 크롭 판을 세로로 쌓고 아래로 이동
//   reduced reduced-motion: 두 판을 같은 자리에 겹쳐 두고 진행이 switchAt을 넘으면 opacity만 크로스페이드(인트로·패닝·줌·기울기 없음)
import { buildBlueprint } from './blueprint';
import { createPanBackdrop } from './backdrop';
import { camTransform, fitCam, panCam, span, type Cam, type Size } from './camera';
import { DESK, type Rect } from './desk.config';
import { reducedMotion } from './kit';

type Kind = 'desk' | 'column' | 'reduced';
const FULL: Rect = { x0: 0, y0: 0, x1: 1, y1: 1 };
const pct = (v: number) => `${(v * 100).toFixed(4)}%`;
const W = DESK.image.w;
const H = DESK.image.h;
/** r을 crop 안의 비율 좌표로 */
const rel = (r: Rect, c: Rect): Rect => {
  const cw = c.x1 - c.x0;
  const ch = c.y1 - c.y0;
  return { x0: (r.x0 - c.x0) / cw, y0: (r.y0 - c.y0) / ch, x1: (r.x1 - c.x0) / cw, y1: (r.y1 - c.y0) / ch };
};
const placeRect = (el: HTMLElement, r: Rect) => Object.assign(el.style, { left: pct(r.x0), top: pct(r.y0), width: pct(r.x1 - r.x0), height: pct(r.y1 - r.y0) });

declare global {
  interface Window { __deskVT?: Promise<unknown> | null }
}

export function createDesk(root: HTMLElement) {
  const html = document.documentElement;
  const view = root.querySelector<HTMLElement>('.desk-view');
  const world = root.querySelector<HTMLElement>('.desk-world');
  const plateA = root.querySelector<HTMLElement>('.desk-plate');
  const img = root.querySelector<HTMLImageElement>('.desk-img');
  const paper = root.querySelector<HTMLElement>('.desk-paper');
  const bp = root.querySelector<HTMLElement>('.desk-bp');
  if (!view || !world || !plateA || !img || !paper || !bp) return null;

  const band = paper.querySelector<HTMLElement>('.attribution');
  const backdrop = createPanBackdrop(img);
  const plateB = document.createElement('div');
  plateB.className = 'desk-plate desk-plate-b';
  plateB.setAttribute('aria-hidden', 'true');

  // 표제란: frontmatter 값만(제목 + 메타 dl의 라벨·값). 존: 실제로 있는 챕터 번호
  const title = root.querySelector('h1')?.textContent?.trim() ?? '';
  const metaRows = [...root.querySelectorAll('.meta dt')].map((dt): [string, string] => [dt.textContent?.trim() ?? '', dt.nextElementSibling?.textContent?.trim() ?? '']);
  const rows: [string, string][] = [['', title], ...metaRows];
  const nums = new Set([...root.querySelectorAll<HTMLElement>('.chapter[data-num]')].map((s) => s.dataset.num ?? ''));

  let kind: Kind = 'desk';
  let worldSize: Size = { w: 1, h: 1 };
  let cams: { start: Cam; paper: Cam; blue: Cam } = { start: { x: 0.5, y: 0.5, s: 1, tilt: 0 }, paper: { x: 0.5, y: 0.5, s: 1, tilt: 0 }, blue: { x: 0.5, y: 0.5, s: 1, tilt: 0 } };
  let intro: Animation | null = null;
  let introDone = false;
  let p = 0;

  /** 판 하나: 크기(px), 사진 크롭 위치, 판 안 오버레이 위치 */
  const setPlate = (el: HTMLElement, im: HTMLElement, crop: Rect, w: number, h: number, overlays: [HTMLElement, Rect][]) => {
    const cw = crop.x1 - crop.x0;
    const ch = crop.y1 - crop.y0;
    Object.assign(el.style, { width: `${w}px`, height: `${h}px` });
    Object.assign(im.style, { width: pct(1 / cw), height: pct(1 / ch), left: pct(-crop.x0 / cw), top: pct(-crop.y0 / ch) });
    for (const [o, r] of overlays) placeRect(o, rel(r, crop));
  };

  const setBlueprint = (aspect: number, portrait: boolean) => {
    bp.replaceChildren(buildBlueprint({ aspect, rows, nums, zones: portrait ? DESK.mobile.zones : DESK.blueprint.zones, wideTitle: portrait }));
  };

  // 세로 화면 크롭: 종이 + 책상 여백(가로·세로 같은 px), 청사진은 높이 전체 × 화면 비율 폭(가운데)
  const portraitCrops = (v: Size): [Rect, Rect] => {
    const m = DESK.mobile.paperMargin;
    const P = DESK.rects.paper;
    const a: Rect = { x0: Math.max(0, P.x0 - m), x1: Math.min(1, P.x1 + m), y0: Math.max(0, P.y0 - (m * W) / H), y1: Math.min(1, P.y1 + (m * W) / H) };
    const B = DESK.rects.blueprint;
    const bh = B.y1 - B.y0;
    const bw = Math.min(B.x1 - B.x0, (bh * H * (v.w / v.h)) / W);
    const cx = (B.x0 + B.x1) / 2;
    return [a, { x0: cx - bw / 2, x1: cx + bw / 2, y0: B.y0, y1: B.y1 }];
  };
  const cropSize = (c: Rect) => ({ w: (c.x1 - c.x0) * W, h: (c.y1 - c.y0) * H });

  const layout = () => {
    if (band) root.style.setProperty('--band-h', `${band.offsetHeight}px`); // 뷰가 띠 위만 쓰게(띠가 종이·표제란을 가리지 않게)
    const v: Size = { w: view.clientWidth, h: view.clientHeight };
    const portrait = v.w / v.h <= 1;
    kind = reducedMotion() ? 'reduced' : portrait ? 'column' : 'desk';
    root.dataset.kind = kind;
    const two = kind !== 'desk';
    if (two && !plateB.isConnected) world.append(plateB);
    if (!two) plateB.remove();
    const [imA, imB] = backdrop.attach(two ? [plateA, plateB] : [plateA]);
    (two ? plateB : plateA).append(bp);
    const fontPx = portrait ? DESK.paper.fontPxMobile : DESK.paper.fontPx;
    world.style.transform = '';
    for (const el of [plateA, plateB]) Object.assign(el.style, { left: '', top: '', transform: '' });

    if (kind === 'desk') {
      const w = Math.min(v.w, (v.h * W) / H);
      worldSize = { w, h: (w * H) / W };
      Object.assign(world.style, { width: `${w}px`, height: `${worldSize.h}px` });
      setPlate(plateA, imA, FULL, w, worldSize.h, [[paper, DESK.rects.paper], [bp, DESK.rects.blueprint]]);
      const pc = fitCam(worldSize, v, DESK.rects.paper);
      cams = { start: { x: 0.5, y: 0.5, s: DESK.intro.startScale, tilt: DESK.intro.startTiltDeg }, paper: pc, blue: fitCam(worldSize, v, DESK.rects.blueprint, pc.s) };
      const b = cropSize(DESK.rects.blueprint);
      setBlueprint(b.h / b.w, false);
      world.style.setProperty('--pf', `${fontPx / pc.s}px`);
      return;
    }

    const [ca, cb] = portrait ? portraitCrops(v) : [FULL, FULL];
    const sa = cropSize(ca);
    const sb = cropSize(cb);
    // 판 크기: 세로 화면은 화면 폭(청사진 판은 화면 크기), 가로 화면(reduced)은 책상 전체 맞춤
    const wA = portrait ? v.w : Math.min(v.w, (v.h * W) / H);
    const hA = (wA * sa.h) / sa.w;
    const wB = portrait ? v.w : wA;
    const hB = portrait ? v.h : (wB * sb.h) / sb.w;
    const bpRect = portrait ? cb : DESK.rects.blueprint;
    setPlate(plateA, imA, ca, wA, hA, [[paper, DESK.rects.paper]]);
    setPlate(plateB, imB, cb, wB, hB, [[bp, bpRect]]);
    plateA.style.setProperty('--edge', portrait ? pct((DESK.mobile.paperMargin / (ca.x1 - ca.x0)) * 0.9) : '');
    plateB.style.setProperty('--edge', portrait ? pct(DESK.mobile.blueEdge) : ''); // 화면을 채우는 청사진 판은 표제란이 가장자리에 닿아 얇게
    const bs = cropSize(bpRect);
    setBlueprint(bs.h / bs.w, portrait);

    const fitB = portrait ? { w: 1, h: 1 } : DESK.fit;
    if (kind === 'column') {
      const gap = DESK.mobile.gapVh * v.h;
      worldSize = { w: v.w, h: hA + gap + hB };
      Object.assign(world.style, { width: `${v.w}px`, height: `${worldSize.h}px` });
      Object.assign(plateA.style, { left: '0px', top: '0px', transform: '' });
      Object.assign(plateB.style, { left: '0px', top: `${hA + gap}px`, transform: '' });
      const pr = rel(DESK.rects.paper, ca);
      const yA = (y: number) => (y * hA) / worldSize.h;
      const pc = fitCam(worldSize, v, { x0: pr.x0, x1: pr.x1, y0: yA(pr.y0), y1: yA(pr.y1) });
      const bc = fitCam(worldSize, v, { x0: 0, x1: 1, y0: (hA + gap) / worldSize.h, y1: 1 }, pc.s, fitB);
      cams = { start: { ...pc, s: pc.s * DESK.introMobile.startScale }, paper: pc, blue: bc };
      world.style.setProperty('--pf', `${fontPx / pc.s}px`);
      return;
    }

    // reduced: 판마다 고정 카메라, 세계는 화면 크기 상자(움직이지 않음)
    worldSize = { w: v.w, h: v.h };
    Object.assign(world.style, { width: `${v.w}px`, height: `${v.h}px`, transform: 'translate(-50%, -50%)' });
    const ac = fitCam({ w: wA, h: hA }, v, rel(DESK.rects.paper, ca));
    const bc = fitCam({ w: wB, h: hB }, v, rel(bpRect, cb), ac.s, fitB);
    Object.assign(plateA.style, { left: '50%', top: '50%', transform: camTransform(ac, { w: wA, h: hA }) });
    Object.assign(plateB.style, { left: '50%', top: '50%', transform: camTransform(bc, { w: wB, h: hB }) });
    world.style.setProperty('--pf', `${fontPx / ac.s}px`);
  };

  const progress = () => {
    const r = root.getBoundingClientRect();
    const len = r.height - view.clientHeight;
    return len > 0 ? Math.min(1, Math.max(0, -r.top / len)) : 0;
  };
  const camAt = (q: number): Cam => (q <= DESK.pan.paperEnd ? cams.paper : panCam(cams.paper, cams.blue, span(q, DESK.pan.paperEnd, DESK.pan.blueEnd), DESK.pan.zoomOut));

  const apply = () => {
    p = progress();
    if (kind === 'reduced') {
      root.classList.toggle('is-blue', p >= DESK.reduced.switchAt);
      return;
    }
    const u = span(p, DESK.pan.paperEnd, DESK.pan.blueEnd);
    backdrop.update(u);
    if (!introDone) return; // 인트로가 transform과 글 표시를 맡는 중
    world.style.transform = camTransform(camAt(p), worldSize);
    root.style.setProperty('--text-a', String(1 - span(u, DESK.pan.textOut[0], DESK.pan.textOut[1])));
    root.style.setProperty('--bp-a', String(span(u, DESK.pan.blueIn[0], DESK.pan.blueIn[1])));
  };

  let queued = false;
  const onScroll = () => {
    if (intro && intro.playState === 'running') intro.finish(); // 인트로 중 스크롤: 바로 끝내고 스크롤에 넘긴다
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      apply();
    });
  };
  let rt = 0;
  const onResize = () => {
    clearTimeout(rt);
    rt = window.setTimeout(() => {
      if (intro && intro.playState === 'running') intro.finish();
      layout();
      apply();
    }, 150);
  };

  const endIntro = () => {
    intro?.cancel();
    intro = null;
    introDone = true;
    root.classList.add('is-text-in'); // 글 페이드인(CSS transition, textFadeMs)
    apply();
    window.setTimeout(() => root.classList.remove('is-text-in'), DESK.intro.textFadeMs + 50);
  };

  const start = async () => {
    // 출처 표기는 모든 장면에서 보여야 해서 카메라 층(transform·opacity) 밖, .desk 바로 뒤 하단 띠로 옮긴다(복제 없음, JS 꺼짐이면 챕터 10에 그대로)
    if (band) root.after(band);
    layout();
    if (kind === 'reduced') {
      introDone = true;
      root.style.setProperty('--text-a', '1');
      root.style.setProperty('--bp-a', '1');
      apply();
      html.classList.add('desk-ready');
      return;
    }
    // 인트로 시작 상태(desk는 CSS 첫 렌더와 같은 값). 글은 숨긴 채
    root.style.setProperty('--text-a', '0');
    root.style.setProperty('--bp-a', '0');
    world.style.transform = camTransform(cams.start, worldSize);
    if (kind === 'column') world.style.opacity = '0';
    html.classList.add('desk-ready');
    // 홈에서 넘어온 View Transition이 끝난 뒤, 사진이 준비된 뒤에 다이브(전환 중에 표지가 커지면 끝 순간 위치가 튄다)
    // 전환 대기는 상한을 둔다(pagereveal이 오지 않는 경우에도 글이 숨은 채 남지 않게)
    const vt = Promise.race([window.__deskVT ?? null, new Promise((r) => setTimeout(r, DESK.intro.vtWaitMs))]);
    await Promise.all([vt, backdrop.ready(DESK.intro.imageWaitMs)]);
    const target = camAt(progress());
    const m = kind === 'column' ? DESK.introMobile : DESK.intro;
    world.style.opacity = '';
    intro = world.animate(
      [
        { transform: camTransform(cams.start, worldSize), opacity: kind === 'column' ? 0 : 1 },
        { transform: camTransform(target, worldSize), opacity: 1 },
      ],
      { duration: m.durationMs, easing: m.easing, fill: 'forwards' },
    );
    intro.finished.then(endIntro, endIntro);
  };

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onResize);
  void start();
  return {
    destroy() {
      intro?.cancel();
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onResize);
      backdrop.destroy();
      plateB.remove();
    },
  };
}
