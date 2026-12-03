import type { Layout } from './timeline';

export const GUIDED_SPEED = 1.7; // 영상 배속. 정지점 사이 이동 시간 = 영상 Δt / 배속
export const GUIDED_COOLDOWN_MS = 300; // 도착 뒤 입력을 무시하는 시간(트랙패드 관성 흡수)
export const GUIDED_JUMP_MS = 1500; // 점 클릭으로 두 칸 이상 건너뛸 때(영상이 빨리 감기는 것은 의도)
const SWIPE_PX = 40; // 터치 제스처당 한 칸
const LEAVE_END_MS = 300; // 마지막 정지점(S6)에서 떠날 때 ABOUT 페이드 아웃(stage-video.css 0.3초)을 기다린다
const IDLE_MS = 150; // 스크롤이 이만큼 멈추면 정지점 사이에 걸린 위치를 가장 가까운 정지점으로 맞춘다
const WHEEL_MIN = 4; // 이보다 작은 휠 delta는 이동으로 보지 않는다
const TAIL_GAP_MS = 100; // S6 경계에 닿은 휠 꼬리: 이 간격 이내의 wheel은 같은 제스처
const THAW_MS = 120; // 마지막 wheel 뒤 이만큼 지나면 얼린 문서 스크롤을 푼다
const IDS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6'];

type Move = { from: number; x0: number; to: number; t0: number; dur: number; ease: boolean; toEnd: boolean };

/**
 * 영상 홈의 섹션 단위 가이드 이동. 정지점 = layout 점(앵커마다 하나: S0~S5 top + 끝, 끝은 S6 top으로 바꿔 쓴다).
 * 입력 한 번에 이웃 정지점까지 scrollY를 영상 Δt 동안 선형으로 옮기고, 영상은 index.ts의 seek 루프가 scrollY로 따라간다.
 * 끝 정지점 아래(S6)는 네이티브 스크롤. 리스너는 signal로 등록해 restore()의 abort로 정리된다.
 */
export function createGuided(signal: AbortSignal, opts: { speed: number }) {
  const root = document.documentElement;
  const text = createText(signal);
  let xs: number[] = [0]; // 정지점 scrollY
  let ts: number[] = [0]; // 정지점 영상 시각
  let xe = 0; // 끝 앵커 scrollY. 여기부터 S6 top(마지막 정지점)까지는 영상이 멈춰 있어 숨은 S6와 함께 순간 이동한다
  let tops: number[] = []; // 섹션 top(점 클릭용, S6 포함)
  let cur = 0; // 마지막으로 선 정지점 번호
  let move: Move | null = null;
  let until = 0; // 이 시각까지 입력 무시(쿨다운)
  let raf = 0;
  let idle = 0;
  let lastY = scrollY;
  let first = true;
  // #projects·#s5로 들어오면(상세 페이지의 "Back to projects", 직접 링크) S5에 세운다. 브라우저 해시 스크롤은 런웨이·글자 고정 뒤에
  // 늦게 와서(대상 #projects가 fixed) 위치를 틀어 놓으므로, 이 시간 안에는 맞춤이 S5로 돌아간다. 사용자가 이동을 시작하면 끝
  let pin = /^#(projects|s5)$/.test(location.hash) ? performance.now() + 2000 : 0;

  const last = () => xs.length - 1;
  const end = () => xs[last()];
  const locked = () => root.classList.contains('skills-lock');
  const busy = () => !!move || performance.now() < until;
  // 끝 정지점에서 아래로, 또는 S6 안: 가로채지 않는다
  const native = (dir: number) => scrollY > end() + 1 || (scrollY >= end() - 1 && dir > 0);
  const pinned = () => (performance.now() < pin ? xs.indexOf(tops[5]) : -1);
  const nearest = (y: number) => xs.reduce((b, x, i) => (Math.abs(x - y) < Math.abs(xs[b] - y) ? i : b), 0);
  // --- 임시 진단(?s6log): S6 경계 스크롤 기록. 읽기만 하고 동작은 바꾸지 않는다. 진단이 끝나면 이 커밋을 통째로 되돌린다 ---
  // 한 줄 = [시각 ms, 종류, rel(scrollY − S6 top), …]. S6 근처(S5 정지점 아래) 이벤트 뒤 2초 동안 rAF마다 'f' 줄(곡선 복원용)
  const LOG = new URLSearchParams(location.search).has('s6log');
  const logs: unknown[][] = [];
  const logEl = LOG ? document.createElement('div') : null;
  let trackUntil = 0;
  let tracking = false;
  let paint = 0;
  const log = (kind: string, ...v: unknown[]) => {
    if (!LOG) return;
    const now = performance.now();
    logs.push([Math.round(now), kind, Math.round(scrollY - end()), ...v]);
    if (kind !== 'f' && xs.length > 1 && scrollY > xs[last() - 1]) {
      trackUntil = now + 2000;
      if (!tracking) { tracking = true; requestAnimationFrame(trackFrame); }
    }
    if (!paint) paint = requestAnimationFrame(() => { paint = 0; if (logEl) logEl.textContent = logs.slice(-40).map((r) => r.join(' ')).join('\n'); });
  };
  const trackFrame = (now: number) => {
    if (now > trackUntil || signal.aborted) return void (tracking = false);
    log('f');
    requestAnimationFrame(trackFrame);
  };
  const logLock = () => {
    if (!LOG) return;
    log('lock-start', GUIDED_COOLDOWN_MS);
    setTimeout(() => log('lock-end'), GUIDED_COOLDOWN_MS);
  };
  // --- 임시 진단 끝 ---

  const put = (y: number) => {
    lastY = y; // 이 scrollTo가 낳을 scroll 이벤트를 "위로 올라옴"으로 오인하지 않게
    scrollTo({ top: y, behavior: 'instant' });
  };
  const snap = (i: number, why = '?') => {
    log('snap', why, i);
    cur = i;
    put(xs[i]);
    until = performance.now() + GUIDED_COOLDOWN_MS;
    logLock();
    text(cur, false);
  };

  const step = (now: number) => {
    if (!move) return;
    if (now < move.t0) return void (raf = requestAnimationFrame(step)); // 끝에서 떠날 때 ABOUT 페이드 아웃을 기다린다
    const k = Math.min(1, (now - move.t0) / move.dur);
    const e = move.ease ? k * k * (3 - 2 * k) : k;
    const x0 = move.from >= 0 ? xs[move.from] : move.x0; // relayout되면 최신 px
    const x1 = move.toEnd ? xe : xs[move.to]; // S6로 갈 때는 영상이 움직이는 끝 앵커까지만, 도착하면 S6 top으로
    put(x0 + (x1 - x0) * e);
    if (k < 1) raf = requestAnimationFrame(step);
    else arrive();
  };
  const arrive = () => {
    if (!move) return;
    cancelAnimationFrame(raf);
    put(xs[move.to]);
    cur = move.to;
    log('move-end', cur);
    move = null;
    until = performance.now() + GUIDED_COOLDOWN_MS;
    logLock();
    text(cur, false);
  };
  // S6 top 위 방향 휠 관성 꼬리: 첫 wheel만 cancelable이고 꼬리(약 1초)는 preventDefault가 안 먹어, 꼬리마다 네이티브 스크롤이 S6 top을
  // 넘고 경계 snap이 되돌리는 왕복이 반복됐다(덜덜거림). 꼬리가 경계를 처음 넘으면 snap 한 번 뒤 문서 스크롤을 잠깐 얼리고(overflow hidden),
  // 마지막 wheel 뒤 THAW_MS에 푼다. 같은 꼬리(간격 TAIL_GAP_MS 이하)의 wheel은 새 이동을 시작하지 않는다. 터치 경로는 그대로
  let lastWheel = -Infinity;
  let tail = false; // 경계에 닿은 휠 제스처가 이어지는 중
  let frozen: { overflow: string; pr: string } | null = null;
  let thawTimer = 0;
  const freeze = () => {
    if (frozen) return;
    frozen = { overflow: root.style.overflow, pr: root.style.paddingRight };
    const w0 = root.clientWidth;
    root.style.overflow = 'hidden';
    const dw = w0 - root.clientWidth; // 스크롤바가 사라진 만큼(scrollbar-gutter: stable·오버레이 스크롤바면 0)
    if (dw > 0) root.style.paddingRight = `${parseFloat(getComputedStyle(root).paddingRight) + dw}px`;
    log('freeze', dw);
  };
  const thaw = () => {
    clearTimeout(thawTimer);
    if (!frozen) return;
    root.style.overflow = frozen.overflow;
    root.style.paddingRight = frozen.pr;
    frozen = null;
    log('thaw');
  };
  const armThaw = () => {
    clearTimeout(thawTimer);
    thawTimer = window.setTimeout(thaw, THAW_MS);
  };

  const start = (from: number, to: number, jump: boolean) => {
    pin = 0;
    tail = false;
    thaw();
    const dur = jump ? GUIDED_JUMP_MS : (Math.abs(ts[to] - ts[from]) * 1000) / opts.speed;
    // 마지막 정지점(S6)을 떠날 때는 ABOUT이 먼저 사라지게(CSS 0.3초) 영상 이동을 그만큼 늦춘다
    const leave = from === last() && !jump; // 숨긴 뒤 끝 앵커에서 출발해 첫 프레임부터 영상이 움직인다
    move = { from: leave ? -1 : from, x0: leave ? xe : scrollY, to, t0: performance.now() + (leave ? LEAVE_END_MS : 0), dur: Math.max(1, dur), ease: jump, toEnd: to === last() && !jump };
    log('move-start', from, to, leave, Math.round(dur));
    clearTimeout(idle);
    raf = requestAnimationFrame(step);
    text(cur, true);
  };
  // 정지점에 서 있으면 그 번호, 아니면 -1
  const at = () => {
    const i = nearest(scrollY);
    return Math.abs(scrollY - xs[i]) <= 1 ? i : -1;
  };

  /** 한 칸 이동. 처리했으면 true(호출한 쪽이 preventDefault) */
  const go = (dir: number): boolean => {
    tail = false;
    thaw();
    if (busy()) return log('go', dir, 'busy'), true;
    if (native(dir)) return log('go', dir, 'native'), false;
    const i = nearest(scrollY);
    const to = Math.min(last(), Math.max(0, i + dir));
    log('go', dir, at() < 0 ? 'between' : to !== i ? `move ${i}->${to}` : 'edge');
    if (at() < 0) snap(i, 'go-between'); // 정지점 사이에 있었으면 먼저 맞춘다
    else if (to !== i) start(i, to, false);
    return true;
  };

  addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || locked() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.shiftKey && atS5()) return; // S5 폴더 캐러셀의 shift+휠(books.ts)
      const dir = Math.sign(e.deltaY);
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      if (tail && gap <= TAIL_GAP_MS) { // 경계에 닿은 꼬리: 새 이동 없이 흡수하고 얼림을 연장
        if (e.cancelable) e.preventDefault();
        if (frozen) armThaw();
        return;
      }
      if (tail) { tail = false; thaw(); } // 꼬리가 끝난 뒤의 새 제스처: 기존 처리
      if (busy()) return e.preventDefault();
      if (native(dir)) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) * (e.deltaMode === 1 ? 16 : 1) >= WHEEL_MIN) go(dir);
    },
    { passive: false, signal },
  );

  // 터치: 첫 touchmove에서 가로챌지 정한다(iOS는 스크롤이 시작된 뒤 touchmove를 취소할 수 없다)
  let ty: number | null = null;
  let tx = 0;
  let gesture: 'pending' | 'native' | 'guided' = 'pending';
  let used = false;
  // S5 정지점에 서 있다(폴더 캐러셀의 가로 입력을 통과시킨다)
  const atS5 = () => !move && cur === xs.indexOf(tops[5]);
  addEventListener(
    'touchstart',
    (e) => {
      ty = e.touches.length === 1 ? e.touches[0].clientY : null;
      tx = e.touches[0]?.clientX ?? 0;
      gesture = 'pending';
      used = false;
    },
    { passive: true, signal },
  );
  addEventListener(
    'touchmove',
    (e) => {
      if (ty === null || locked() || gesture === 'native') return;
      const dy = ty - e.touches[0].clientY; // > 0: 손가락이 위로 = 아래로 이동
      if (gesture === 'pending') {
        if (atS5() && Math.abs(tx - e.touches[0].clientX) > Math.abs(dy)) return void (gesture = 'native'); // 캐러셀 드래그
        if (!dy) return;
        if (!busy() && native(Math.sign(dy))) return void (gesture = 'native');
        gesture = 'guided';
      }
      e.preventDefault();
      if (!used && Math.abs(dy) >= SWIPE_PX) {
        used = true;
        go(Math.sign(dy));
      }
    },
    { passive: false, signal },
  );

  addEventListener(
    'keydown',
    (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || locked()) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      let dir = 0;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') dir = 1;
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') dir = -1;
      else if (e.key === ' ') {
        if (el?.closest('button, a, summary')) return; // 포커스된 버튼·링크의 Space는 그대로
        dir = e.shiftKey ? -1 : 1;
      } else if (e.key === 'Home' || (e.key === 'End' && !native(1))) {
        e.preventDefault();
        if (!busy()) snap(e.key === 'Home' ? 0 : last(), 'key-home-end');
        return;
      } else return;
      if (go(dir)) e.preventDefault();
    },
    { signal },
  );

  // 섹션 점: SectionNav의 scrollIntoView보다 먼저(캡처) 가로챈다
  addEventListener(
    'click',
    (e) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('.section-nav a') : null;
      if (!a || locked()) return;
      e.preventDefault();
      e.stopPropagation();
      if (busy()) return;
      const k = IDS.indexOf(a.hash.slice(1));
      if (k < 0) return;
      const from = at();
      const to = xs.indexOf(tops[k]);
      if (to < 0 || to === from) return;
      start(from, to, from < 0 || Math.abs(to - from) > 1);
    },
    { capture: true, signal },
  );

  // 정지점 사이에 멈춘 위치(새로고침 복원, 해시, Cmd+F, Tab, 스크롤바)와 S6에서 위로 올라온 경우를 맞춘다
  const settle = () => {
    if (performance.now() - lastWheel >= THAW_MS) thaw(); // 꼬리가 끝났으면 푼다(꼬리 중에는 armThaw 타이머가 맡는다)
    if (move || locked()) return;
    const p = pinned();
    if (p >= 0) return void (Math.abs(scrollY - xs[p]) > 1 && snap(p, 'pinned'));
    // 스크롤바·찾기·#s6처럼 정지점을 거치지 않고 S6 안으로 들어왔으면 마지막 정지점으로 보고 S6를 보인다
    if (scrollY >= end() - 1) return void (cur !== last() && text((cur = last()), false));
    const i = at();
    if (i < 0) snap(nearest(scrollY), 'settle');
    else if (i !== cur) text((cur = i), false); // 다른 경로(스크롤바 등)로 정지점에 정확히 선 경우
  };

  // S5 목록 링크(시각적으로 숨은 원본)나 숨은 S6에 Tab 포커스가 가면 그 정지점으로 간다. 고정·숨김 글자는 브라우저가 보여 주지 않는다
  for (const k of [5, 6])
    document.getElementById(IDS[k])?.addEventListener(
      'focusin',
      () => {
        const to = xs.indexOf(tops[k]);
        if (to < 0 || to === cur || busy() || locked()) return;
        const from = at();
        start(from, to, from < 0 || Math.abs(to - from) > 1);
      },
      { signal },
    );
  addEventListener(
    'scroll',
    () => {
      const prev = lastY;
      lastY = scrollY;
      if (move || locked()) return;
      clearTimeout(idle);
      // S6에서 위로 올라와 끝 정지점을 지났으면 끝으로. 스크롤바·찾기로 S5 위까지 크게 뛰었으면 아래 settle이 가장 가까운 정지점으로
      if (prev >= end() - 1 && scrollY < end() - 1 && scrollY > xs[last() - 1]) {
        if (frozen) return; // 얼린 동안은 다시 넘지 않는다(안전장치: 반복 snap 없음)
        snap(last(), 'boundary');
        // 휠 꼬리가 넘겼으면(직전 wheel이 TAIL_GAP_MS 이내) 꼬리가 끝날 때까지 문서 스크롤을 얼린다
        if (performance.now() - lastWheel <= TAIL_GAP_MS) { tail = true; freeze(); armThaw(); }
        return;
      }
      idle = window.setTimeout(settle, IDLE_MS);
    },
    { passive: true, signal },
  );

  // 임시 진단(?s6log): 위 리스너들 다음에 등록해 처리 결과(defaultPrevented)를 본다. 모두 passive, 읽기만
  if (logEl) {
    logEl.setAttribute('aria-hidden', 'true');
    Object.assign(logEl.style, { position: 'fixed', left: '0', top: '0', zIndex: '2147483647', pointerEvents: 'none', font: '10px/1.25 ui-monospace, monospace', color: '#fff', background: 'rgb(0 0 0 / 0.6)', whiteSpace: 'pre', padding: '4px 6px', maxWidth: '100vw', overflow: 'hidden' });
    document.body.append(logEl);
    (window as unknown as { __s6log: unknown[][] }).__s6log = logs;
    const o = { passive: true, signal };
    addEventListener('wheel', (e) => log('wheel', Math.round(e.deltaY), e.deltaMode, e.cancelable, e.defaultPrevented), o);
    addEventListener('scroll', () => log('scroll'), o);
    for (const k of ['touchstart', 'touchmove', 'touchend'] as const) addEventListener(k, (e) => log(k, e.cancelable, e.defaultPrevented), o);
    signal.addEventListener('abort', () => logEl.remove());
  }

  // 얼린 문서 스크롤은 페이지를 떠나거나 숨길 때도 반드시 푼다
  addEventListener('pagehide', thaw, { signal });
  document.addEventListener('visibilitychange', () => document.hidden && thaw(), { signal });

  signal.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    clearTimeout(idle);
    thaw();
    move = null;
  });

  return {
    /** relayout마다 최신 layout으로 정지점을 다시 계산한다. 서 있던 정지점은 번호로 유지 */
    update(r: Layout) {
      const onCur = !first && Math.abs(scrollY - xs[cur]) <= 1;
      xs = r.points.map((p) => p.x);
      xe = xs[xs.length - 1];
      xs[xs.length - 1] = r.tops[r.tops.length - 1]; // 마지막 정지점 = S6 top(시각은 끝 앵커 그대로). 영상은 끝 앵커 뒤 마지막 프레임에 머문다
      ts = r.points.map((p) => p.t);
      tops = r.tops;
      lastY = scrollY;
      if (move || locked()) return void (first = false);
      if (scrollY >= end() - 1) {
        first = false;
        if (cur !== last()) text((cur = last()), false); // 새로고침 복원 등으로 S6 안에서 시작
        return;
      }
      const p = pinned();
      if (p >= 0) snap(p, 'update-pinned');
      else if (onCur) put(xs[cur]);
      else if (first || at() < 0) snap(nearest(scrollY), 'update-between');
      else text((cur = at()), false);
      first = false;
    },
    /** 탭이 숨겨질 때: 이동 중이면 목표 정지점으로 바로 보낸다 */
    flush: arrive,
    state: () => `gs ${opts.speed}  ${move ? `moving ${move.from}→${move.to}` : busy() ? 'cooldown' : 'idle'} @${cur}`,
  };
}

// --- 글자 전환(stage-video.css의 "guided 글자" 블록과 짝) ---
// S1~S4 .wrap과 S5 #projects를 화면에 고정(CSS)하고, 현재 정지점 글자에만 .guided-on을 붙인다(이동 중에는 없음).
// html[data-guided-at]: 현재 정지점, html.guided-moving: 이동 중. IntersectionObserver의 data-active는 쓰지 않는다
function createText(signal: AbortSignal) {
  const root = document.documentElement;
  const els = [...['s1', 's2', 's3', 's4'].map((id) => document.querySelector<HTMLElement>(`#${id} > .wrap`)), document.getElementById('projects')];
  // 처음 숨김은 트랜지션 없이: 직전 계산값(opacity 1)에서 0.3초 페이드되면 고정된 S1~S5 글이 S0 위에 번쩍인다
  root.classList.add('guided-instant');
  els.forEach((el) => el?.classList.add('guided-txt'));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('guided-instant')));
  let shown: HTMLElement | null = null;
  signal.addEventListener('abort', () => {
    els.forEach((el) => el?.classList.remove('guided-txt', 'guided-on'));
    root.classList.remove('guided-moving', 'guided-instant');
    delete root.dataset.guidedAt;
  });
  /** 정지점 at(0 = S0, 1~5 = S1~S5 글자, 그 밖은 글자 없음)과 이동 여부로 보일 글자를 정한다 */
  return (at: number, moving: boolean) => {
    root.dataset.guidedAt = String(at);
    root.classList.toggle('guided-moving', moving);
    const next = moving ? null : (els[at - 1] ?? null);
    if (next === shown) return;
    shown?.classList.remove('guided-on');
    next?.classList.add('guided-on');
    shown = next;
  };
}
