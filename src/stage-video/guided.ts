import type { Layout } from './timeline';

export const GUIDED_SPEED = 1.7; // 영상 배속. 정지점 사이 이동 시간 = 영상 Δt / 배속
export const GUIDED_COOLDOWN_MS = 300; // 도착 뒤 입력을 무시하는 시간(트랙패드 관성 흡수)
export const GUIDED_JUMP_MS = 1500; // 점 클릭으로 두 칸 이상 건너뛸 때(영상이 빨리 감기는 것은 의도)
const SWIPE_PX = 40; // 터치 제스처당 한 칸
const LEAVE_END_MS = 300; // 마지막 정지점(S6)에서 떠날 때 ABOUT 페이드 아웃(stage-video.css 0.3초)을 기다린다
const IDLE_MS = 150; // 스크롤이 이만큼 멈추면 정지점 사이에 걸린 위치를 가장 가까운 정지점으로 맞춘다
const WHEEL_MIN = 4; // 이보다 작은 휠 delta는 이동으로 보지 않는다
const TAIL_GAP_MS = 100; // S6 글 맨 위에서: 직전 휠과 이 간격 이내면 같은 제스처(관성 꼬리)라 S5로 떠나지 않는다
const TOP_REST_MS = 400; // S6 글을 올려 맨 위에 닿은 뒤: 휠이 이만큼 쉬어야 다음 위쪽 휠이 S5로 간다
const ACC_PX = 24; // S6 글 맨 위에서 시작한 휠 제스처가 위로 이만큼(px) 쌓이면 S5로
const PULL_PX = 60; // S6 글 맨 위에서 손가락을 이만큼 더 아래로 끌면 S5로
const KEY_STEP = 40; // S6 글: ↑↓ 한 번에 움직이는 px(PageUp/Down·Space는 화면의 0.9)
const IDS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6'];

type Move = { from: number; x0: number; to: number; t0: number; dur: number; ease: boolean; toEnd: boolean };

/**
 * 영상 홈의 섹션 단위 가이드 이동. 정지점 = layout 점(앵커마다 하나: S0~S5 top + 끝, 끝은 S6 top으로 바꿔 쓴다).
 * 입력 한 번에 이웃 정지점까지 scrollY를 영상 Δt 동안 선형으로 옮기고, 영상은 index.ts의 seek 루프가 scrollY로 따라간다.
 * S6는 화면 높이(stage-video.css)라 마지막 정지점이 문서 끝이고, S6 글(.s6-story)은 가상 스크롤(translateY)로 움직인다:
 * 네이티브 스크롤 범위가 없어 관성이 정지점 경계와 다투지 않는다. 리스너는 signal로 등록해 restore()의 abort로 정리된다.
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
    if (i === last()) setOff(0);
    text(cur, false);
  };

  // --- S6 글 가상 스크롤: off = 글을 위로 민 px(0 ~ maxOff). 문서 스크롤은 S6 정지점에서 끝난다 ---
  const s6 = document.getElementById('s6');
  const story = s6?.querySelector<HTMLElement>('.s6-story') ?? null;
  let off = 0;
  let maxOff = 0;
  let lastWheel = -Infinity;
  let startedAtTop = false; // 이번 휠 제스처가 글 맨 위(off 0)에서 잠금 밖으로 시작했다
  let acc = 0; // 그 제스처의 위쪽 delta 누적(px, 음수)
  let fired = false; // 그 제스처에서 이미 S5로 떠났다
  let rose = false; // 그 제스처가 글을 위로 올렸다(off > 0에서 위쪽 휠)
  const setOff = (v: number) => {
    if (!story) return;
    const n = Math.max(0, Math.min(maxOff, Math.round(v)));
    if (n === off && story.style.transform) return;
    off = n;
    story.style.transform = `translateY(${-off}px)`;
    log('off', off);
  };
  const measure = () => {
    if (!story || !s6) return;
    maxOff = Math.max(0, story.offsetHeight - s6.clientHeight); // offsetHeight는 transform과 무관
    setOff(off);
  };
  const atS6 = () => !!story && !move && cur === last() && Math.abs(scrollY - end()) <= 1;
  /** S6 글 안의 포커스가 화면(헤더 아래 ~ 아래 여백) 밖이면 그만큼 off를 옮긴다 */
  const reveal = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.bottom > innerHeight - 24) setOff(off + r.bottom - (innerHeight - 24));
    else if (r.top < 64) setOff(off - (64 - r.top));
  };
  if (story && s6) {
    const ro = new ResizeObserver(measure); // 폰트 로드·resize·주소창(dvh)으로 글이나 S6 높이가 바뀌면
    ro.observe(story);
    ro.observe(s6);
    story.addEventListener('focusin', (e) => { if (atS6() && e.target instanceof Element) reveal(e.target); }, { signal });
    signal.addEventListener('abort', () => { ro.disconnect(); story.style.transform = ''; }); // 폴백(점 구름 홈)에서는 글이 원래 자리
  }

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
    if (cur === last()) { // S6 도착(재진입 포함): 글은 맨 위부터. Tab으로 들어왔으면 포커스가 보이게
      setOff(0);
      if (story && document.activeElement && story.contains(document.activeElement)) reveal(document.activeElement);
    }
    text(cur, false);
  };
  const start = (from: number, to: number, jump: boolean) => {
    pin = 0;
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
      if (atS6()) { // S6: 글을 직접 움직인다. 첫 휠을 막으면 같은 제스처의 관성 꼬리도 취소 가능한 채로 온다
        const now = performance.now();
        // 제스처 = 간격 TAIL_GAP_MS 이하로 이어진 휠(작은 delta도 포함: 트랙패드는 첫 이벤트가 −1처럼 작다).
        // 글 맨 위에서 시작한(잠금 밖) 제스처만 위쪽 delta를 누적해 ACC_PX를 넘으면 S5로(제스처당 한 번).
        // off > 0에서 시작해 맨 위에 닿은 제스처(관성 꼬리 포함)는 끝날 때까지 떠나지 않는다
        // 글을 올려 맨 위에 닿은 제스처(rose)는 휠이 TOP_REST_MS 쉬어야 끝난다: 마우스 휠은 계속 굴려도 칸 사이가 100ms를 넘는다
        if (now - lastWheel > (rose ? TOP_REST_MS : TAIL_GAP_MS)) {
          startedAtTop = off === 0 && !busy();
          rose = false;
          acc = 0;
          fired = false;
        }
        lastWheel = now;
        if (e.cancelable) e.preventDefault();
        if (busy()) return; // 도착 직후 잠금(이전 제스처의 꼬리)
        const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? s6!.clientHeight : 1);
        if (d > 0) { // 아래로(읽기). 트랙패드는 내리다 바로 올리면 휠이 끊기지 않고 이어지므로, 내린 제스처는 "맨 위에서 시작"이 아니게 한다
          acc = 0;
          startedAtTop = false;
          setOff(off + d);
          if (off > 0) rose = true; // 맨 위로 돌아와도 TOP_REST_MS 쉬어야 떠난다
          return;
        }
        if (off > 0) return (rose = true), setOff(off + d); // 글 맨 위까지(0에서 멈추고 누적하지 않는다)
        if (d < 0 && startedAtTop && !fired && (acc += d) <= -ACC_PX) {
          fired = true;
          go(-1);
        }
        return;
      }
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
  let gesture: 'pending' | 'native' | 'guided' | 's6' = 'pending';
  let used = false;
  let off0 = 0; // S6 제스처 시작 때 off
  // S5 정지점에 서 있다(폴더 캐러셀의 가로 입력을 통과시킨다)
  const atS5 = () => !move && cur === xs.indexOf(tops[5]);
  addEventListener(
    'touchstart',
    (e) => {
      ty = e.touches.length === 1 ? e.touches[0].clientY : null;
      tx = e.touches[0]?.clientX ?? 0;
      gesture = atS6() ? 's6' : 'pending';
      off0 = off;
      used = false;
    },
    { passive: true, signal },
  );
  addEventListener(
    'touchmove',
    (e) => {
      if (ty === null || locked() || gesture === 'native') return;
      const dy = ty - e.touches[0].clientY; // > 0: 손가락이 위로 = 아래로 이동
      if (gesture === 's6') { // S6: 글을 손가락과 1:1로(관성 없음). 글 맨 위에서 PULL_PX 넘게 더 끌어내리면 S5로
        if (e.cancelable) e.preventDefault();
        const want = off0 + dy;
        setOff(want);
        if (!used && want < -PULL_PX) {
          used = true;
          go(-1);
        }
        return;
      }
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
      if (atS6()) { // S6: 키도 글을 움직인다. 글 맨 위에서 위쪽 키는 아래 기존 처리(↑·PageUp·Shift+Space = S5로, Home = S0로)
        const page = 0.9 * s6!.clientHeight;
        const k = e.key;
        const step = k === 'ArrowDown' ? KEY_STEP : k === 'ArrowUp' ? -KEY_STEP : k === 'PageDown' ? page : k === 'PageUp' ? -page
          : k === ' ' && !el?.closest('button, a, summary') ? (e.shiftKey ? -page : page) : k === 'End' ? Infinity : k === 'Home' ? -Infinity : 0;
        if (step > 0 || (step < 0 && off > 0)) {
          e.preventDefault();
          if (!busy()) setOff(off + step);
          return;
        }
      }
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
      if (prev >= end() - 1 && scrollY < end() - 1 && scrollY > xs[last() - 1]) return snap(last(), 'boundary');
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

  signal.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    clearTimeout(idle);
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
      measure(); // S6 글 가상 스크롤 범위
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
