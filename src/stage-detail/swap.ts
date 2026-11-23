// 프로젝트 전환(M3) 데이터 층: 다른 프로젝트 상세 페이지 HTML을 받아(DOMParser) 필요한 부분만 뽑고, 지금 문서의 해당 부분을 바꾼다.
// 3D는 모른다: 화면 쪽(scene3d)은 SwapView 인터페이스로만 이어진다(연출 중간에 apply()를 부르고, 돌려받은 목록으로 폴더 줄을 다시 만든다).
// 받은 HTML의 <script>는 실행되지 않는다(노드를 옮겨 붙일 뿐). 같은 오리진·같은 언어의 우리 정적 페이지만 받는다.
// 실패(네트워크, 검증, 예외)와 timeoutMs 초과는 모두 일반 이동으로 폴백한다
import { drawCover } from '../stage/coverArt';
import { DESK } from './desk.config';

export interface OtherRaw { slug: string; title: string; hue: number }
export interface ProjectDoc {
  url: string;
  slug: string;
  title: string;
  docTitle: string;
  desc: string | null;
  canonical: string;
  alternates: Record<string, string>;
  hue: string;
  paper: HTMLElement;
  attribution: HTMLElement | null;
  others: OtherRaw[];
  othersNav: HTMLElement | null;
  foot: HTMLElement;
}
export interface SwapView {
  /** 지금 전환을 받을 수 있나(3D, 선택 화면, 읽기·전환·인트로 중 아님) */
  ready(): boolean;
  /** 연출을 돌리고 중간에 apply()를 부른다. apply는 새 다른 프로젝트 목록을 돌려준다 */
  run(apply: () => Promise<OtherRaw[]>): Promise<void>;
  /** 끝나면 새 종이 버튼으로 포커스. visible: 키보드로 시작한 전환일 때만 포커스 표시 */
  focusPaper(visible: boolean): void;
}

const PATH = /^\/(en|ko)\/projects\/([^/]+)\/$/;

/** 대상 페이지를 받아 필요한 부분을 뽑는다. 하나라도 없거나 언어가 다르면 throw */
export async function fetchDoc(url: string, signal: AbortSignal): Promise<ProjectDoc> {
  const res = await fetch(url, { signal, credentials: 'same-origin' });
  if (!res.ok) throw new Error(`swap: ${res.status}`);
  const d = new DOMParser().parseFromString(await res.text(), 'text/html');
  const m = PATH.exec(new URL(url).pathname);
  const paper = d.querySelector<HTMLElement>('.desk-paper');
  const h1 = paper?.querySelector('h1');
  const json = d.getElementById('desk-projects');
  const foot = d.querySelector<HTMLElement>('.detail-foot');
  const canonical = d.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.getAttribute('href');
  if (!m || !paper || !h1 || !json || !foot || !canonical || d.documentElement.lang !== document.documentElement.lang) throw new Error('swap: 검증 실패');
  const others = JSON.parse(json.textContent ?? '') as OtherRaw[];
  if (!Array.isArray(others)) throw new Error('swap: 목록');
  const attribution = paper.querySelector<HTMLElement>('.chapter[data-num="10"] .attribution');
  attribution?.remove(); // 출처는 띠로 따로 쓴다(종이 위에는 없음, 1단계 띠와 같은 규칙)
  const alternates: Record<string, string> = {};
  for (const l of d.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]')) alternates[l.hreflang] = l.getAttribute('href') ?? '';
  return {
    url,
    slug: m[2],
    title: h1.textContent?.trim() ?? '',
    docTitle: d.title,
    desc: d.querySelector('meta[name="description"]')?.getAttribute('content') ?? null,
    canonical,
    alternates,
    hue: /--hue:\s*([-\d.]+)/.exec(d.querySelector('.detail')?.getAttribute('style') ?? '')?.[1] ?? '0',
    paper,
    attribution,
    others,
    othersNav: d.querySelector<HTMLElement>('.desk-others'),
    foot,
  };
}

const setMeta = (sel: string, attr: string, key: string, value: string | null) => {
  let el = document.head.querySelector<HTMLMetaElement>(sel);
  if (value === null) { el?.remove(); return; }
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.append(el); }
  el.content = value;
};

/** 지금 문서를 doc 내용으로 바꾼다(종이, 표지, 출처 띠, 폴더 목록·링크, 이전/다음, 색, 메타). 3D는 건드리지 않는다 */
export function applyDoc(doc: ProjectDoc, root: HTMLElement) {
  const cur = root.querySelector('.desk-paper');
  if (!cur) throw new Error('swap: 종이 없음');
  const paper = document.adoptNode(doc.paper);
  cur.replaceWith(paper);
  // 표지: ProjectCover 스크립트는 처음 한 번만 돌므로 여기서 다시 그린다(그 컴포넌트와 같은 방식)
  const cv = paper.querySelector<HTMLCanvasElement>('canvas.project-cover');
  const cx = cv?.getContext('2d');
  if (cv && cx) {
    const ds = cv.dataset;
    try {
      cx.drawImage(drawCover({ slug: ds.slug ?? '', title: ds.title ?? '', summary: '', hue: Number(ds.hue), order: Number(ds.order), href: '' }), 0, 0);
      Object.assign(cv.style, { background: 'transparent', boxShadow: 'none' });
    } catch {
      // 그리기에 실패하면 색 블록 그대로
    }
  }
  // 출처 띠(main > .attribution, sticky). 없는 프로젝트면 숨긴다
  let band = document.querySelector<HTMLElement>('main > .attribution');
  if (doc.attribution) {
    if (!band) { band = document.adoptNode(doc.attribution); root.after(band); }
    else band.replaceChildren(...[...doc.attribution.childNodes].map((n) => document.adoptNode(n)));
    band.hidden = false;
  } else if (band) band.hidden = true;
  // 폴더 목록 JSON, 숨긴 폴더 링크, 이전/다음
  const json = document.getElementById('desk-projects');
  if (json) json.textContent = JSON.stringify(doc.others).replaceAll('<', '\\u003c');
  const nav = root.querySelector('.desk-others');
  if (doc.othersNav) { const n = document.adoptNode(doc.othersNav); if (nav) nav.replaceWith(n); else (json ?? root.lastChild)?.before(n); } else nav?.remove();
  document.querySelector('.detail-foot')?.replaceWith(document.adoptNode(doc.foot));
  document.querySelector<HTMLElement>('.detail')?.style.setProperty('--hue', doc.hue);
  // 메타
  document.title = doc.docTitle;
  setMeta('meta[name="description"]', 'name', 'description', doc.desc);
  setMeta('meta[property="og:description"]', 'property', 'og:description', doc.desc);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', doc.desc);
  setMeta('meta[property="og:title"]', 'property', 'og:title', doc.docTitle);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', doc.docTitle);
  setMeta('meta[property="og:url"]', 'property', 'og:url', doc.canonical);
  document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.setAttribute('href', doc.canonical);
  for (const [lang, href] of Object.entries(doc.alternates)) document.head.querySelector(`link[rel="alternate"][hreflang="${lang}"]`)?.setAttribute('href', href);
}

/**
 * 전환 담당: 링크 가로채기(이벤트 위임 하나), 미리 받기(hover·포커스, url별 Map 캐시), 타임아웃·폴백, history, aria-live.
 * go(href)가 true를 돌려주면 이쪽이 맡았다(호출한 쪽은 기본 이동을 막는다)
 */
export function createSwapper(root: HTMLElement, view: SwapView) {
  const S = DESK.desk3d.swap;
  const lang = document.documentElement.lang;
  const cache = new Map<string, { p: Promise<ProjectDoc>; ctrl: AbortController }>();
  const live = document.querySelector<HTMLElement>('.desk-live');
  let current = location.pathname;
  const debug = new URLSearchParams(location.search).has('debug');
  let busy = false;
  const off: (() => void)[] = [];
  const on = (t: EventTarget, type: string, fn: (e: never) => void, o?: AddEventListenerOptions) => { t.addEventListener(type, fn as EventListener, o); off.push(() => t.removeEventListener(type, fn as EventListener, o)); };

  /** 같은 오리진, 같은 언어의 다른 프로젝트 상세 주소만 */
  const target = (href: string) => {
    let u: URL;
    try { u = new URL(href, location.href); } catch { return null; }
    const m = PATH.exec(u.pathname);
    if (u.origin !== location.origin || !m || m[1] !== lang || u.pathname === current) return null;
    return u.origin + u.pathname;
  };
  const get = (url: string) => {
    let c = cache.get(url);
    if (!c) {
      const ctrl = new AbortController();
      const p = fetchDoc(url, ctrl.signal);
      p.catch(() => cache.delete(url)); // 실패한 요청은 다음에 다시
      c = { p, ctrl };
      cache.set(url, c);
    }
    return c.p;
  };
  const prefetch = (href: string) => { const url = target(href); if (url && !busy) void get(url).catch(() => {}); };

  const go = (href: string, push = true, keyboard = false): boolean => {
    const url = target(href);
    if (!url || busy || !view.ready()) return false;
    busy = true;
    const fallback = (why: unknown) => {
      if (debug) console.warn('swap: 일반 이동으로', url, why);
      if (push) location.assign(url);
      else location.reload();
    };
    const timer = window.setTimeout(() => fallback('timeout'), S.timeoutMs); // 데이터가 timeoutMs 안에 안 오면 일반 이동(연출 시간과는 따로 잰다)
    const data = get(url); // 실패해도 캐시에서 지워질 뿐 이 promise로 끝까지 간다(다시 받지 않음)
    data.then(() => clearTimeout(timer), () => {});
    let doc: ProjectDoc | null = null;
    view
      .run(async () => {
        doc = await data;
        applyDoc(doc, root);
        current = new URL(url).pathname;
        if (push) history.pushState({ deskSlug: doc.slug }, '', url);
        return doc.others;
      })
      .then(() => {
        if (live && doc) live.textContent = doc.title;
        view.focusPaper(keyboard);
        for (const [k, c] of cache) if (k !== url) c.ctrl.abort(); // 남은 미리 받기는 취소
        cache.clear();
      })
      .catch((e) => { clearTimeout(timer); fallback(e); })
      .finally(() => { busy = false; });
    return true;
  };

  const LINKS = '.desk-others a, .detail-foot .foot-prev, .detail-foot .foot-next';
  history.replaceState({ ...(history.state ?? {}), deskSlug: PATH.exec(location.pathname)?.[2] }, '');
  on(document, 'click', (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a');
    if (!a || !a.matches(LINKS)) return;
    if (go(a.href, true, e.detail === 0)) e.preventDefault(); // detail 0 = 키보드(Enter)로 누름
  });
  const pre = (e: Event) => { const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a'); if (a?.matches(LINKS)) prefetch(a.href); };
  on(document, 'pointerover', pre);
  on(document, 'focusin', pre);
  on(window, 'popstate', (e: PopStateEvent) => {
    if (location.pathname === current) return;
    if (!(e.state as { deskSlug?: string } | null)?.deskSlug || !go(location.href, false)) location.reload();
  });
  return { go, prefetch, destroy() { for (const f of off) f(); for (const c of cache.values()) c.ctrl.abort(); } };
}
