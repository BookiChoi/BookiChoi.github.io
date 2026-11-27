import { WebGLRenderer } from 'three';
import { createBooks, type Books } from '../stage/books';
import { dprCap, isMobile } from '../stage/tiers';

const PROJ = 5; // 프로젝트 섹션 sec. 그 뒤(S6 쪽)는 stage/index.ts처럼 4배로 되접어 폴더가 빨리 가라앉는다

/**
 * ?video&s5=folders: 영상 모드 S5의 3D 폴더 캐러셀. 점 구름 렌더러가 없는 영상 모드 전용 투명 렌더러 1개로 books scene만 그린다.
 * 캔버스는 영상 레이어 바로 뒤(영상 위, 비네트·글자 아래), 포인터는 books가 window·#s5에서 받는다.
 * 성공하면 html.books-on(목록 숨김 유지·버튼 표시), 실패·context lost면 books-fail(HTML 목록이 다시 보인다)
 */
export async function initBooks3d(signal: AbortSignal) {
  const root = document.documentElement;
  const mobile = isMobile() || matchMedia('(pointer: coarse)').matches; // stage/index.ts의 mobile || touch와 같은 기준
  const wrap = document.createElement('div');
  wrap.className = 'video-books';
  wrap.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  wrap.append(canvas);
  (document.querySelector('.video-layer') ?? document.querySelector('.stage-bg'))?.after(wrap);

  const fail = () => {
    root.classList.remove('books-on');
    root.classList.add('books-fail');
  };
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: !mobile, powerPreference: 'high-performance' });
  } catch {
    wrap.remove();
    fail();
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  let books: Books | null = null;
  let dead = false;
  let drew = false;
  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, dprCap(mobile)));
    renderer.setSize(innerWidth, innerHeight, false);
    books?.resize(innerWidth / innerHeight);
  };
  const dispose = () => {
    dead = true;
    books?.dispose();
    books = null;
    renderer.dispose();
    wrap.remove();
  };
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      fail();
      dispose();
    },
    { signal },
  );
  resize();

  try {
    books = await createBooks({ mobile, accent: getComputedStyle(root).getPropertyValue('--accent').trim(), signal });
  } catch {
    books = null; // createBooks가 books-fail을 붙였다
  }
  if (!books || signal.aborted || dead) {
    books?.dispose();
    books = null;
    if (!dead) dispose();
    return null;
  }
  books.resize(innerWidth / innerHeight);
  root.classList.add('books-on');

  return {
    /** index.ts frame()에서 매 프레임. 그릴 것이 있을 때만 그리고, 멈추는 프레임에 한 번 지운다 */
    frame(dt: number, sec: number) {
      if (!books || dead) return;
      const draw = books.update(dt, sec <= PROJ ? sec : PROJ - (sec - PROJ) * 4);
      if (draw) renderer.render(books.scene, books.camera);
      else if (drew) renderer.clear();
      drew = draw;
    },
    resize,
    dispose,
  };
}
