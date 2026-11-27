import { createDebug, DEBUG } from '../stage/debug';
import { createScroll } from '../stage/scroll';
import { isMobile } from '../stage/tiers';
import '../styles/stage-video.css';
import timeline from './timeline.json';
import { createGuided, GUIDED_SPEED } from './guided';
import { checkTimeline, layout, timeAt, type Anchor, type Point } from './timeline';

const META_MS = 3000; // 메타데이터가 이 안에 오지 않으면 지금 홈으로 돌아간다(books.ts SLOW_MS와 같은 값)
const T_SMOOTH = 10; // 영상 시간이 목표 시간을 따라가는 세기(1/s). 클수록 빨리 붙는다
const FRAME = 1 / 24; // 목표와 이보다 덜 차이 나면 seek하지 않는다
const PPS = 500; // 영상 1초당 스크롤 px 기본값(?pps=50..1000으로 바꿔 본다)
const IDS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6'];

/**
 * ?video 영상 스크럽 변형(비교용). 섹션 사이에 투명 런웨이를 넣어 스크롤 거리를 영상 시간에 비례시키고(pps),
 * 스크롤 px → 영상 시간 점 목록(timeline.ts layout)으로 <video>.currentTime을 움직인다. 자동재생 없음.
 * 메타데이터가 온 뒤에만 화면을 가져간다(html.video-mode). reduced-motion, saveData, 영상 오류, 메타데이터 시간 초과면
 * 만든 것을 걷고 fallback(지금 홈의 점 구름 스테이지)을 부른다. 영상 모드에 들어간 뒤의 오류도 같은 경로로 돌아간다.
 */
export function initVideo(fallback: () => void): void {
  const root = document.documentElement;
  const q = new URLSearchParams(location.search);
  // 비교용 파라미터. 없거나 잘못된 값은 임시 기본값(s0 ink, s5 cards, snap off, pps 500). s0, s5는 아직 data 속성만 붙인다
  const s0 = q.get('s0') === 'paper' ? 'paper' : 'ink';
  const s5 = q.get('s5') === 'folders' ? 'folders' : 'cards';
  const nav = q.get('nav') === 'guided' ? 'guided' : 'free'; // 섹션 단위 가이드 이동(guided.ts) 비교 스위치
  const snap = q.get('snap') === 'on' && nav !== 'guided' ? 'on' : 'off'; // 가이드는 스냅과 함께 쓰지 않는다
  const gsArg = Number(q.get('gs'));
  const gs = gsArg >= 0.5 && gsArg <= 4 ? gsArg : GUIDED_SPEED; // 가이드 배속. 없음(0), NaN, 범위 밖은 기본값
  const ppsArg = Number(q.get('pps'));
  const pps = ppsArg >= 50 && ppsArg <= 1000 ? ppsArg : PPS; // 없음(0), NaN, 범위 밖은 기본값
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const mobile = isMobile(); // 3D 책 Opts.mobile(index.ts의 mobile || touch)과 같은 기준
  const cfg = mobile ? timeline.mobile : timeline.desktop;
  // 가이드 모드는 정지점에서 멈추므로 hold가 필요 없다(앵커마다 점 하나 = 정지점 하나)
  const anchors: Anchor[] = nav === 'guided' ? cfg.anchors.map(({ hold: _, ...a }: Anchor) => a) : cfg.anchors;
  const sections = IDS.map((id) => document.getElementById(id));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || saveData) return fallback();
  if (!sections.every((s): s is HTMLElement => !!s) || !layout(anchors, sections.map(() => 1), 1, pps)) return fallback();
  if (DEBUG) checkTimeline();

  const ac = new AbortController();
  const { signal } = ac;
  const layer = document.createElement('div');
  layer.className = 'video-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.hidden = true; // 영상 모드에 들어가기 전에는 화면에 아무것도 더하지 않는다
  const video = document.createElement('video');
  video.defaultMuted = video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  layer.append(video);
  document.querySelector('.stage-bg')?.after(layer);

  let scroll: ReturnType<typeof createScroll> | null = null;
  let debug: ((text: string) => void) | null = null;
  let guided: ReturnType<typeof createGuided> | null = null;
  let books3d: Awaited<ReturnType<typeof import('./books3d').initBooks3d>> = null; // ?video&s5=folders
  let booksStarted = false;
  let runways: HTMLElement[] = []; // s0~s5 뒤에 넣는 투명 런웨이(영상이 비친다)
  let points: Point[] = [{ x: 0, t: 0 }]; // 문서 scrollY → 영상 시간
  let raf = 0;
  let last = 0;
  let done = false;
  let goal = 0; // 스크롤에서 구한 목표 시간
  let cur = 0; // 목표를 부드럽게 따라가는 시간(이 값으로 seek)
  let seekAt = 0;
  let seeks = 0;
  let seekSum = 0;
  let seekMax = 0;
  let nextReport = 0;

  // 런웨이를 넣거나 뺄 때: 화면 top에 걸린 섹션을 같은 화면 위치에 둔다(새로고침·#projects처럼 이미 스크롤된 상태)
  const keepView = (change: () => void) => {
    const el = scrollY > 0 ? sections.find((s) => s.getBoundingClientRect().bottom > 0) : undefined;
    const before = el?.getBoundingClientRect().top ?? 0;
    change();
    const d = el ? el.getBoundingClientRect().top - before : 0;
    if (d) scrollBy({ top: d, behavior: 'instant' }); // 0이면 부르지 않는다(진행 중인 부드러운 스크롤을 끊지 않게)
  };
  // 섹션 높이·화면 높이로 런웨이 높이와 스크롤 → 시간 점을 다시 구하고 createScroll의 섹션 top도 다시 잰다
  const relayout = () => {
    const unit = sections[0].offsetHeight; // #s0(.screen)는 정확히 100svh
    const r = layout(anchors, sections.map((s) => s.offsetHeight), unit, pps);
    if (!r) return;
    runways.forEach((w, i) => (w.style.height = `${r.runways[i]}px`));
    const base = sections[0].getBoundingClientRect().top + scrollY;
    points = r.points.map((p) => ({ x: p.x + base, t: p.t }));
    scroll?.measure();
    guided?.update(r);
    books3d?.resize();
  };
  // S5 3D 폴더(three 청크 지연 로드). 로드 실패면 books-fail로 HTML 목록이 다시 보인다
  const startBooks = () => {
    if (booksStarted || s5 !== 'folders') return;
    booksStarted = true;
    import('./books3d')
      .then((m) => m.initBooks3d(signal))
      .then((b) => (done ? b?.dispose() : (books3d = b)))
      .catch(() => !done && root.classList.add('books-fail'));
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const restore = () => {
    if (done) return;
    done = true;
    stop();
    clearTimeout(timer);
    ac.abort();
    video.removeAttribute('src');
    video.load(); // 진행 중인 다운로드를 끊는다
    layer.remove();
    keepView(() => runways.forEach((w) => w.remove()));
    runways = [];
    books3d?.dispose();
    books3d = null;
    root.classList.remove('video-mode', 'snap-off', 'nav-guided', 'books-on', 'books-fail');
    delete root.dataset.s0;
    delete root.dataset.s5;
    if (debug) document.getElementById('stage-debug')?.remove(); // 스테이지가 자기 패널을 새로 만든다
    fallback();
  };
  const timer = window.setTimeout(restore, META_MS);

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!scroll) return;
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    scroll.update(dt);
    books3d?.frame(dt, scroll.sec);
    const end = Number.isFinite(video.duration) ? Math.max(0, video.duration - 0.05) : Infinity;
    goal = Math.min(timeAt(points, scrollY), end);
    cur += (goal - cur) * (1 - Math.exp(-dt * T_SMOOTH));
    // S6(불투명)가 화면을 다 덮으면 영상이 안 보이므로 seek하지 않는다(index.ts의 S6 일시정지와 같은 조건)
    const covered = scroll.sec >= scroll.last && scrollY >= scroll.lastTop - 1;
    if (!covered && !video.seeking && Math.abs(video.currentTime - cur) >= FRAME) {
      seekAt = performance.now();
      video.currentTime = cur;
    }
    if (debug && now >= nextReport) {
      nextReport = now + 250;
      const avg = seeks ? seekSum / seeks : 0;
      debug(
        `video t ${video.currentTime.toFixed(2)} → ${goal.toFixed(2)}  seek avg ${avg.toFixed(0)}ms max ${seekMax.toFixed(0)}ms (n ${seeks})  ` +
          `y ${Math.round(scrollY)}  sec ${scroll.sec.toFixed(3)}  pps ${pps}  len ${root.scrollHeight - innerHeight}px  ` +
          `${mobile ? 'mobile' : 'desktop'}  s0 ${s0}  s5 ${s5}  snap ${snap}` +
          (guided ? `  nav guided ${guided.state()}` : ''),
      );
    }
  };
  const start = () => {
    if (raf || done || document.hidden) return;
    last = 0; // 숨겨져 있던 시간을 dt에 넣지 않는다
    raf = requestAnimationFrame(frame);
  };

  const enter = () => {
    if (done || scroll) return;
    clearTimeout(timer);
    layer.hidden = false;
    root.classList.add('video-mode');
    root.classList.toggle('snap-off', snap === 'off');
    root.dataset.s0 = s0;
    root.dataset.s5 = s5;
    keepView(() => {
      runways = sections.slice(0, -1).map((s) => {
        const w = document.createElement('div');
        w.className = 'video-runway';
        w.setAttribute('aria-hidden', 'true');
        s.after(w);
        return w;
      });
      relayout();
    });
    scroll = createScroll(); // 런웨이가 들어간 높이로 섹션 top을 잰다
    debug = createDebug();
    if (nav === 'guided') {
      root.classList.add('nav-guided');
      guided = createGuided(signal, { speed: gs });
      relayout(); // 정지점을 넘기고 정지점 사이에 있으면 맞춘다
    }
    addEventListener('resize', relayout, { signal });
    const ro = new ResizeObserver(relayout); // 폰트 로드·S6 높이 변화. 같은 높이를 다시 쓰면 크기가 안 바뀌어 반복되지 않는다
    ro.observe(document.body);
    signal.addEventListener('abort', () => ro.disconnect());
    document.addEventListener('visibilitychange', () => (document.hidden ? (guided?.flush(), stop()) : start()), { signal });
    start();
    startBooks();
  };

  video.addEventListener('loadedmetadata', enter, { signal });
  video.addEventListener('error', restore, { signal }); // 들어가기 전이든 뒤든 지금 홈으로 돌아간다
  video.addEventListener(
    'seeked',
    () => {
      if (!seekAt) return;
      const d = performance.now() - seekAt;
      seekAt = 0;
      seeks++;
      seekSum += d;
      seekMax = Math.max(seekMax, d);
    },
    { signal },
  );
  // iOS Safari: 첫 터치에서 한 번 재생했다 멈춰야 currentTime 변경이 화면에 반영된다
  addEventListener('pointerdown', () => video.play().then(() => video.pause()).catch(() => {}), { once: true, signal });
  video.src = cfg.src;
}
