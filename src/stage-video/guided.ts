import type { Layout } from './timeline';

export const GUIDED_SPEED = 1.5; // 영상 배속 기본값(?gs=0.5..4). 정지점 사이 이동 시간 = 영상 Δt / 배속
export const GUIDED_COOLDOWN_MS = 300; // 도착 뒤 입력을 무시하는 시간(트랙패드 관성 흡수)
export const GUIDED_JUMP_MS = 1500; // 점 클릭으로 두 칸 이상 건너뛸 때(영상이 빨리 감기는 것은 의도)
const SWIPE_PX = 40; // 터치 제스처당 한 칸
const IDLE_MS = 150; // 스크롤이 이만큼 멈추면 정지점 사이에 걸린 위치를 가장 가까운 정지점으로 맞춘다
const WHEEL_MIN = 4; // 이보다 작은 휠 delta는 이동으로 보지 않는다
const IDS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6'];

export type GuidedText = 'fade' | 'blur' | 'grain';
type Move = { from: number; x0: number; to: number; t0: number; dur: number; ease: boolean };

/**
 * ?video&nav=guided: 섹션 단위 가이드 이동. 정지점 = layout 점(hold 없는 앵커라 앵커마다 하나: S0~S5 top + 끝).
 * 입력 한 번에 이웃 정지점까지 scrollY를 영상 Δt 동안 선형으로 옮기고, 영상은 index.ts의 seek 루프가 scrollY로 따라간다.
 * 끝 정지점 아래(S6)는 네이티브 스크롤. 리스너는 signal로 등록해 restore()의 abort로 정리된다.
 */
export function createGuided(signal: AbortSignal, opts: { speed: number; txt: GuidedText }) {
  const root = document.documentElement;
  const text = createText(signal, opts.txt);
  let xs: number[] = [0]; // 정지점 scrollY
  let ts: number[] = [0]; // 정지점 영상 시각
  let tops: number[] = []; // 섹션 top(점 클릭용, S6 포함)
  let cur = 0; // 마지막으로 선 정지점 번호
  let move: Move | null = null;
  let until = 0; // 이 시각까지 입력 무시(쿨다운)
  let raf = 0;
  let idle = 0;
  let lastY = scrollY;
  let first = true;

  const last = () => xs.length - 1;
  const end = () => xs[last()];
  const S6 = -1; // move.to: 정지점이 아니라 S6 top
  const target = (to: number) => (to === S6 ? tops[tops.length - 1] : xs[to]);
  const locked = () => root.classList.contains('skills-lock');
  const busy = () => !!move || performance.now() < until;
  // 끝 정지점에서 아래로, 또는 S6 안: 가로채지 않는다
  const native = (dir: number) => scrollY > end() + 1 || (scrollY >= end() - 1 && dir > 0);
  const nearest = (y: number) => xs.reduce((b, x, i) => (Math.abs(x - y) < Math.abs(xs[b] - y) ? i : b), 0);
  const put = (y: number) => {
    lastY = y; // 이 scrollTo가 낳을 scroll 이벤트를 "위로 올라옴"으로 오인하지 않게
    scrollTo({ top: y, behavior: 'instant' });
  };
  const snap = (i: number) => {
    cur = i;
    put(xs[i]);
    until = performance.now() + GUIDED_COOLDOWN_MS;
    text(cur, false);
  };

  const step = (now: number) => {
    if (!move) return;
    const k = Math.min(1, (now - move.t0) / move.dur);
    const e = move.ease ? k * k * (3 - 2 * k) : k;
    const x0 = move.from >= 0 ? xs[move.from] : move.x0; // relayout되면 최신 px
    const x1 = target(move.to);
    put(x0 + (x1 - x0) * e);
    if (k < 1) raf = requestAnimationFrame(step);
    else arrive();
  };
  const arrive = () => {
    if (!move) return;
    cancelAnimationFrame(raf);
    put(target(move.to));
    cur = move.to === S6 ? last() : move.to;
    move = null;
    until = performance.now() + GUIDED_COOLDOWN_MS;
    text(cur, false);
  };
  const start = (from: number, to: number, jump: boolean) => {
    const dur = jump ? GUIDED_JUMP_MS : (Math.abs(ts[to] - ts[from]) * 1000) / opts.speed;
    move = { from, x0: scrollY, to, t0: performance.now(), dur: Math.max(1, dur), ease: jump };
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
    if (busy()) return true;
    if (native(dir)) return false;
    const i = nearest(scrollY);
    const to = Math.min(last(), Math.max(0, i + dir));
    if (at() < 0) snap(i); // 정지점 사이에 있었으면 먼저 맞춘다
    else if (to !== i) start(i, to, false);
    return true;
  };

  addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || locked() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const dir = Math.sign(e.deltaY);
      if (busy()) return e.preventDefault();
      if (native(dir)) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) * (e.deltaMode === 1 ? 16 : 1) >= WHEEL_MIN) go(dir);
    },
    { passive: false, signal },
  );

  // 터치: 첫 touchmove에서 가로챌지 정한다(iOS는 스크롤이 시작된 뒤 touchmove를 취소할 수 없다)
  let ty: number | null = null;
  let gesture: 'pending' | 'native' | 'guided' = 'pending';
  let used = false;
  addEventListener(
    'touchstart',
    (e) => {
      ty = e.touches.length === 1 ? e.touches[0].clientY : null;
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
        if (!busy()) snap(e.key === 'Home' ? 0 : last());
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
      if (k === IDS.length - 1) return void (Math.abs(scrollY - tops[k]) > 1 && start(from, S6, true));
      const to = xs.indexOf(tops[k]);
      if (to < 0 || to === from) return;
      start(from, to, from < 0 || Math.abs(to - from) > 1);
    },
    { capture: true, signal },
  );

  // 정지점 사이에 멈춘 위치(새로고침 복원, 해시, Cmd+F, Tab, 스크롤바)와 S6에서 위로 올라온 경우를 맞춘다
  const settle = () => {
    if (move || locked() || scrollY >= end() - 1) return;
    const i = at();
    if (i < 0) snap(nearest(scrollY));
    else if (i !== cur) text((cur = i), false); // 다른 경로(스크롤바 등)로 정지점에 정확히 선 경우
  };

  // S5 목록 링크(시각적으로 숨은 원본)에 Tab 포커스가 가면 S5로 간다. 고정된 글자는 브라우저가 스크롤해 주지 않는다
  document.getElementById('s5')?.addEventListener(
    'focusin',
    () => {
      const to = xs.indexOf(tops[5]);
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
      if (prev >= end() - 1 && scrollY < end() - 1 && scrollY > xs[last() - 1]) return snap(last());
      idle = window.setTimeout(settle, IDLE_MS);
    },
    { passive: true, signal },
  );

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
      ts = r.points.map((p) => p.t);
      tops = r.tops;
      lastY = scrollY;
      if (move || locked() || scrollY >= end() - 1) return void (first = false);
      if (onCur) put(xs[cur]);
      else if (first || at() < 0) snap(nearest(scrollY));
      else text((cur = at()), false);
      first = false;
    },
    /** 탭이 숨겨질 때: 이동 중이면 목표 정지점으로 바로 보낸다 */
    flush: arrive,
    state: () => `${opts.txt} gs ${opts.speed}  ${move ? `moving ${move.from}→${move.to === S6 ? 's6' : move.to}` : busy() ? 'cooldown' : 'idle'} @${cur}`,
  };
}

// --- 글자 전환(가이드 모드 비교용, 지울 때 이 블록과 stage-video.css의 "guided 글자" 블록을 함께 지운다) ---
// S1~S4 .wrap과 S5 #projects를 화면에 고정(CSS)하고, 현재 정지점 글자에만 .guided-on을 붙인다(이동 중에는 없음).
// html[data-guided-at]: 현재 정지점, html.guided-moving: 이동 중, html[data-txt]: 변형. IntersectionObserver의 data-active는 쓰지 않는다
const NS = 'http://www.w3.org/2000/svg';
const GRAIN_SLOPE = 16; // 노이즈 → 알파 기울기(클수록 입자 경계가 또렷)
function createText(signal: AbortSignal, txt: GuidedText) {
  const root = document.documentElement;
  const els = [...['s1', 's2', 's3', 's4'].map((id) => document.querySelector<HTMLElement>(`#${id} > .wrap`)), document.getElementById('projects')];
  els.forEach((el) => el?.classList.add('guided-txt'));
  root.dataset.txt = txt;
  let svg: SVGSVGElement | null = null;
  let func: SVGFEFuncAElement | null = null;
  let tween = 0;
  if (txt === 'grain' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // 고정 seed 노이즈를 알파 마스크로: alpha = SLOPE × noise + intercept. intercept를 움직이면 입자가 노이즈 순서로 흩어지고 맺힌다
    svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML =
      `<filter id="guided-grain" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>` +
      `<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="a"/>` +
      `<feComponentTransfer in="a" result="m"><feFuncA type="linear" slope="${GRAIN_SLOPE}" intercept="1"/></feComponentTransfer>` +
      `<feComposite in="SourceGraphic" in2="m" operator="in"/></filter>`;
    document.body.append(svg);
    func = svg.querySelector('feFuncA');
  }
  const grain = (show: boolean) => {
    if (!func) return;
    cancelAnimationFrame(tween);
    const [a, b, ms] = show ? [-GRAIN_SLOPE, 1, 500] : [1, -GRAIN_SLOPE, 300]; // CSS 페이드 시간과 같다
    const t0 = performance.now();
    root.classList.add('grain-run'); // 트윈 동안만 필터를 건다(평소 비용 0)
    const f = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      func?.setAttribute('intercept', (a + (b - a) * k).toFixed(3));
      if (k < 1) tween = requestAnimationFrame(f);
      else root.classList.remove('grain-run');
    };
    tween = requestAnimationFrame(f);
  };
  let shown: HTMLElement | null = null;
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(tween);
    svg?.remove();
    els.forEach((el) => el?.classList.remove('guided-txt', 'guided-on'));
    root.classList.remove('guided-moving', 'grain-run');
    delete root.dataset.guidedAt;
    delete root.dataset.txt;
  });
  /** 정지점 at(0 = S0, 1~5 = S1~S5 글자, 그 밖은 글자 없음)과 이동 여부로 보일 글자를 정한다 */
  return (at: number, moving: boolean) => {
    root.dataset.guidedAt = String(at);
    root.classList.toggle('guided-moving', moving);
    const next = moving ? null : (els[at - 1] ?? null);
    if (next === shown) return;
    shown?.classList.remove('guided-on');
    next?.classList.add('guided-on');
    grain(!!next);
    shown = next;
  };
}
