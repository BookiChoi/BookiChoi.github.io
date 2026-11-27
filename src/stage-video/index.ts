import { createDebug, DEBUG } from '../stage/debug';
import { createScroll } from '../stage/scroll';
import { isMobile } from '../stage/tiers';
import '../styles/stage-video.css';
import timeline from './timeline.json';
import { checkTimeAt, timeAt, type Anchor } from './timeline';

const META_MS = 3000; // 메타데이터가 이 안에 오지 않으면 지금 홈으로 돌아간다(books.ts SLOW_MS와 같은 값)
const T_SMOOTH = 10; // 영상 시간이 목표 시간을 따라가는 세기(1/s). 클수록 빨리 붙는다
const FRAME = 1 / 24; // 목표와 이보다 덜 차이 나면 seek하지 않는다

/**
 * ?video 영상 스크럽 변형(비교용). 스크롤 → sec(createScroll) → 앵커 표(timeline.json) → <video>.currentTime. 자동재생 없음.
 * 메타데이터가 온 뒤에만 화면을 가져간다(html.video-mode). reduced-motion, saveData, 영상 오류, 메타데이터 시간 초과면
 * 만든 것을 걷고 fallback(지금 홈의 점 구름 스테이지)을 부른다. 영상 모드에 들어간 뒤의 오류도 같은 경로로 돌아간다.
 */
export function initVideo(fallback: () => void): void {
  const root = document.documentElement;
  const q = new URLSearchParams(location.search);
  // 비교용 파라미터. 없거나 잘못된 값은 임시 기본값(s0 ink, s5 cards, snap on). s0, s5는 아직 data 속성만 붙인다
  const s0 = q.get('s0') === 'paper' ? 'paper' : 'ink';
  const s5 = q.get('s5') === 'folders' ? 'folders' : 'cards';
  const snap = q.get('snap') === 'off' ? 'off' : 'on';
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const mobile = isMobile(); // 3D 책 Opts.mobile(index.ts의 mobile || touch)과 같은 기준
  const cfg = mobile ? timeline.mobile : timeline.desktop;
  const anchors: Anchor[] = cfg.anchors;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || saveData || !anchors.length) return fallback();
  if (DEBUG) checkTimeAt();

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
    root.classList.remove('video-mode', 'snap-off');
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
    const end = Number.isFinite(video.duration) ? Math.max(0, video.duration - 0.05) : Infinity;
    goal = Math.min(timeAt(anchors, scroll.sec), end);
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
          `sec ${scroll.sec.toFixed(3)}  ${mobile ? 'mobile' : 'desktop'}  s0 ${s0}  s5 ${s5}  snap ${snap}`,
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
    scroll = createScroll();
    debug = createDebug();
    const s = scroll;
    addEventListener('resize', () => s.measure(), { signal });
    const ro = new ResizeObserver(() => s.measure()); // 폰트 로드 등으로 높이가 바뀔 때
    ro.observe(document.body);
    signal.addEventListener('abort', () => ro.disconnect());
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()), { signal });
    start();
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
