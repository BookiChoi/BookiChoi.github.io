import { createDebug, DEBUG } from '../stage/debug';
import { createScroll } from '../stage/scroll';
import { isMobile } from '../stage/tiers';
import '../styles/stage-video.css';
import timeline from './timeline.json';
import { createGuided, GUIDED_SPEED } from './guided';
import { checkTimeline, layout, timeAt, type Anchor, type Point } from './timeline';

const META_MS = 8000; // 메타데이터가 이 안에 오지 않으면 점 구름 홈으로 돌아간다(그동안 S0가 보이므로 느린 연결에도 넉넉히)
const T_SMOOTH = 10; // 영상 시간이 목표 시간을 따라가는 세기(1/s). 클수록 빨리 붙는다
const FRAME = 1 / 24; // 목표와 이보다 덜 차이 나면 seek하지 않는다
const PPS = 500; // 영상 1초당 스크롤 px(정지점 사이 거리 = Δt × PPS)
const PAUSE_AFTER_MS = 120; // 재생 시작 뒤 이만큼 지나서 pause(): WebKit에서 직후 pause()는 엔진에 먹지 않을 수 있다(헤드리스 WebKit 실험)
const IDS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6'];
/** 세로 화면이면 모바일 영상(세로 1080×1920)과 앵커, 아니면 데스크톱 영상. 로드 때 한 번만 고르고 회전·리사이즈로 다시 고르지 않는다(같으면 가로) */
const PORTRAIT = innerHeight > innerWidth;

/**
 * 기본 홈: 영상 가이드 여정(?classic이면 Stage.astro가 이 모듈 대신 점 구름 홈을 연다). 섹션 사이에 투명 런웨이를 넣어
 * 스크롤 거리를 영상 시간에 비례시키고(PPS), 스크롤 px → 영상 시간 점 목록(timeline.ts layout)으로 <video>.currentTime을 움직인다.
 * 이동은 guided.ts(정지점 단위), S5 폴더는 books3d.ts. 자동재생 없음.
 * 메타데이터가 온 뒤에만 화면을 가져간다(html.video-mode). reduced-motion, saveData, 영상 오류, 메타데이터 시간 초과면
 * 만든 것을 걷고 fallback(점 구름 홈)을 부른다. 영상 모드에 들어간 뒤의 오류도 같은 경로로 돌아간다.
 */
export function initVideo(fallback: () => void): void {
  const root = document.documentElement;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const mobile = isMobile(); // 3D 책 Opts.mobile(index.ts의 mobile || touch)과 같은 기준
  const cfg = PORTRAIT ? timeline.mobile : timeline.desktop;
  const anchors: Anchor[] = cfg.anchors; // 앵커마다 점 하나 = 가이드 정지점 하나
  const sections = IDS.map((id) => document.getElementById(id));
  // 기기 종류와 상관없이 영상이 기본: 동작 줄이기·데이터 절약일 때만 요청 없이 바로 점 구름 홈
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || saveData) return fallback();
  if (!sections.every((s): s is HTMLElement => !!s) || !layout(anchors, sections.map(() => 1), 1, PPS)) return fallback();
  if (DEBUG) checkTimeline(timeline.desktop.anchors);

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
  // 목표 도착 전 정지 이미지(S0·S5 진입만). 받는 즉시 레이어만 먼저 보인다(poster-early, 메타데이터를 기다리지 않음)
  const layerAt = performance.now();
  let posterAt = 0;
  let metaAt = 0;
  const posterKey = ['#projects', '#s5'].includes(location.hash) ? 's5' : scrollY <= 2 ? 's0' : null;
  let poster: HTMLImageElement | null = null;
  if (posterKey) {
    poster = document.createElement('img');
    poster.className = 'video-poster';
    poster.alt = '';
    poster.decoding = 'async';
    poster.setAttribute('fetchpriority', 'high'); // 뒤따르는 영상 요청에 밀리지 않게
    poster.onload = () => {
      posterAt = performance.now();
      layer.hidden = false;
      layer.classList.add('poster-early');
    };
    poster.onerror = () => {
      poster?.remove();
      poster = null;
      if (scroll && t0 < 0.5) reveal('s0');
    };
    poster.src = `/video/posters/poster-${PORTRAIT ? 'mobile' : 'desktop'}-${posterKey}.jpg`;
    layer.append(poster);
  }
  layer.append(video);
  document.querySelector('.stage-bg')?.after(layer);

  let scroll: ReturnType<typeof createScroll> | null = null;
  let debug: ((text: string) => void) | null = null;
  let guided: ReturnType<typeof createGuided> | null = null;
  let books3d: Awaited<ReturnType<typeof import('./books3d').initBooks3d>> = null; // S5 3D 폴더
  let booksStarted = false;
  let runways: HTMLElement[] = []; // s0~s5 뒤에 넣는 투명 런웨이(영상이 비친다)
  let points: Point[] = [{ x: 0, t: 0 }]; // 문서 scrollY → 영상 시간
  let raf = 0;
  let last = 0;
  let done = false;
  let goal = 0; // 스크롤에서 구한 목표 시간
  let prevGoal = 0;
  let cur = 0; // 목표를 부드럽게 따라가는 시간(이 값으로 seek)
  // 방어 계수(디버그용)
  let holds = 0;
  let kicks = 0;
  let primeTimeouts = 0;
  // iOS Safari: 새 문서는 동작 전 프레임이 안 오고 걸린 seek가 끝나지 않을 수 있다. 음소거 play() → pause() 뒤 목표로 다시 seek(거부돼도).
  // priming 동안은 hold가 이 재생을 멈추지 않는다. play()가 1.5초 넘게 대기면(저전력 모드 등) 계수만 먼저 내려 hold를 켠다(호출마다 한 번만)
  let priming = 0;
  const prime = () => {
    priming++;
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      priming--;
    };
    const t = window.setTimeout(() => {
      if (!released) primeTimeouts++;
      release();
    }, 1500);
    video
      .play()
      .then(() => new Promise((r) => setTimeout(r, PAUSE_AFTER_MS)))
      .then(() => video.pause())
      .catch(() => {})
      .finally(() => {
        clearTimeout(t);
        release();
        video.currentTime = cur;
      });
  };
  // 자기 재생 차단: prime 밖에서 재생 중이면(늦게 풀린 play, 시스템 재생) 멈추고 목표로 다시 맞춘다.
  // 재생 시작 직후의 pause()는 WebKit에서 엔진에 먹지 않을 수 있어(paused만 true, 재생은 계속) 시작 뒤 PAUSE_AFTER_MS를 기다린다
  const hold = () => {
    if (priming || video.paused || performance.now() - evAt.play < PAUSE_AFTER_MS) return;
    video.pause();
    video.currentTime = cur;
    holds++;
  };
  // 유령 재생: paused인데 표시 프레임이 진행(WebKit). 같은 위치 seek로는 안 풀려서 조금 떨어진 곳으로 seek → 루프가 목표로 되돌린다
  let ghosts = 0;
  let ghostAt = 0;
  const watchFrames = (_now: number, m: VideoFrameCallbackMetadata) => {
    if (done) return;
    const t = performance.now();
    if (video.paused && !video.seeking && !priming && Math.abs(m.mediaTime - video.currentTime) > 0.25 && t - ghostAt > 1000) {
      ghostAt = t;
      ghosts++;
      video.currentTime = cur + (cur > 0.5 ? -0.25 : 0.25);
    }
    video.requestVideoFrameCallback(watchFrames);
  };
  let stuckSince = 0; // seek 와치독: seeking이 이 시각부터 계속
  let lastKick = 0;
  // 미디어 이벤트 계수와 마지막 시각(디버그)
  const ev: Record<string, number> = { play: 0, pause: 0, ended: 0, seeking: 0, seeked: 0 };
  const evAt: Record<string, number> = { play: 0, pause: 0, ended: 0 };
  let seekAt = 0;
  let seeks = 0;
  let seekSum = 0;
  let seekMax = 0;
  let nextReport = 0;
  // 공개(A): 영상은 목표 위치에 도착할 때까지 투명(stage-video.css), 한 번 공개하면 다시 숨기지 않는다
  let t0 = 0; // 진입 때 목표 시간(cur는 아직 0)
  let enterAt = 0;
  let landed = false; // seeked가 한 번이라도 왔는지
  let revealed = false;
  let revealTimer = 0;
  let revealNote = '';
  const reveal = (why: 'seeked' | 'timeout' | 's0') => {
    if (revealed) return;
    revealed = true;
    clearTimeout(revealTimer);
    layer.classList.add('video-shown');
    revealNote = why === 's0' ? 's0' : `${why} ${Math.round(performance.now() - enterAt)}ms`;
  };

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
    const r = layout(anchors, sections.map((s) => s.offsetHeight), unit, PPS);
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
    if (booksStarted) return;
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
    clearTimeout(revealTimer);
    ac.abort();
    video.removeAttribute('src');
    video.load(); // 진행 중인 다운로드를 끊는다
    layer.remove();
    keepView(() => runways.forEach((w) => w.remove()));
    runways = [];
    books3d?.dispose();
    books3d = null;
    root.classList.remove('video-mode', 'books-on', 'books-fail');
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
    // 한 프레임에 1초 넘게 뛰면(해시·Home/End 같은 즉시 이동) 따라가지 않고 바로 맞춘다: 영상이 빨리 감기듯 지나가지 않게
    cur = Math.abs(goal - prevGoal) > 1 ? goal : cur + (goal - cur) * (1 - Math.exp(-dt * T_SMOOTH));
    prevGoal = goal;
    // S6(불투명)가 화면을 다 덮으면 영상이 안 보이므로 seek하지 않는다(index.ts의 S6 일시정지와 같은 조건)
    const covered = scroll.sec >= scroll.last && scrollY >= scroll.lastTop - 1;
    if (!covered && !video.seeking && Math.abs(video.currentTime - cur) >= FRAME) {
      seekAt = performance.now();
      video.currentTime = cur;
      stuckSince = now; // 새 seek마다 다시 센다: 이동 중 이어지는 seek들의 합이 아니라 seek 하나가 400ms를 넘을 때만 와치독이 든다
    }
    hold();
    // seek 와치독: seek 하나가 400ms 넘게 끝나지 않으면 같은 목표로 다시 건다(걸린 seek 풀기, 400ms 간격). 위 seek 조건은 그대로
    if (!video.seeking) stuckSince = 0;
    else if (!stuckSince) stuckSince = now;
    else if (now - stuckSince > 400 && now - lastKick >= 400) {
      lastKick = now;
      kicks++;
      video.currentTime = cur;
    }
    if (!revealed && landed && video.paused && !video.seeking && Math.abs(video.currentTime - cur) < FRAME) reveal('seeked');
    if (debug && now >= nextReport) {
      nextReport = now + 250;
      const avg = seeks ? seekSum / seeks : 0;
      debug(
        `video t ${video.currentTime.toFixed(2)} → ${goal.toFixed(2)}  seek avg ${avg.toFixed(0)}ms max ${seekMax.toFixed(0)}ms (n ${seeks})  ` +
          `y ${Math.round(scrollY)}  sec ${scroll.sec.toFixed(3)}  pps ${PPS}  len ${root.scrollHeight - innerHeight}px  ` +
          `${mobile ? 'mobile' : 'desktop'}` +
          (guided ? `  guided ${guided.state()}` : '') +
          `  rs ${video.readyState} sk ${+video.seeking} pa ${+video.paused} buf ${video.buffered.length}  reveal ${revealNote || 'wait'}` +
          `  t layer ${Math.round(layerAt)} poster ${Math.round(posterAt)} meta ${Math.round(metaAt)}` +
          `  ev play ${ev.play} pause ${ev.pause} ended ${ev.ended} seeking ${ev.seeking} seeked ${ev.seeked}` +
          ` last play@${Math.round(evAt.play)} pause@${Math.round(evAt.pause)} ended@${Math.round(evAt.ended)}` +
          `  guard hold ${holds} kick ${kicks} primeTimeout ${primeTimeouts} ghost ${ghosts}`,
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
    metaAt = performance.now();
    clearTimeout(timer);
    layer.hidden = false;
    root.classList.add('video-mode');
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
    guided = createGuided(signal, { speed: GUIDED_SPEED });
    relayout(); // 정지점을 넘기고 정지점 사이에 있으면 맞춘다
    enterAt = performance.now();
    t0 = timeAt(points, scrollY);
    const posterT = posterKey === 's5' ? anchors.find((a) => a.sec === 5)?.t : anchors[0].t;
    if (poster && (posterT === undefined || Math.abs(t0 - posterT) > 0.5)) {
      poster.remove(); // 앵커에서 먼 위치면 다른 장면이라 쓰지 않는다
      poster = null;
    }
    if (!poster && t0 < 0.5) reveal('s0'); // 맨 위 첫 화면은 비우지 않는다
    else revealTimer = window.setTimeout(() => reveal('timeout'), 3000); // 영영 숨겨진 채 남지 않게
    addEventListener('resize', relayout, { signal });
    const ro = new ResizeObserver(relayout); // 폰트 로드·S6 높이 변화. 같은 높이를 다시 쓰면 크기가 안 바뀌어 반복되지 않는다
    ro.observe(document.body);
    signal.addEventListener('abort', () => ro.disconnect());
    document.addEventListener('visibilitychange', () => (document.hidden ? (guided?.flush(), stop()) : start()), { signal });
    start();
    if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(watchFrames);
    prime(); // 거부되면(정책) 아래 첫 pointerdown이 대비
    startBooks();
  };

  video.addEventListener('loadedmetadata', enter, { signal });
  video.addEventListener('error', restore, { signal }); // 들어가기 전이든 뒤든 지금 홈으로 돌아간다
  for (const name of Object.keys(ev))
    video.addEventListener(
      name,
      () => {
        ev[name]++;
        if (name in evAt) evAt[name] = performance.now();
        if (name === 'play') setTimeout(hold, PAUSE_AFTER_MS + 10); // rAF가 멈춰 있어도(숨김) 멈추게
      },
      { signal },
    );
  video.addEventListener(
    'seeked',
    () => {
      landed = true;
      if (!seekAt) return;
      const d = performance.now() - seekAt;
      seekAt = 0;
      seeks++;
      seekSum += d;
      seekMax = Math.max(seekMax, d);
    },
    { signal },
  );
  // iOS Safari: 첫 터치에서 한 번 재생했다 멈추고 목표로 다시 맞춘다(진입 때 프라이밍이 거부됐을 때의 대비)
  addEventListener('pointerdown', prime, { once: true, signal });
  video.src = cfg.src;
}
