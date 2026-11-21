// 상세 페이지 책상 장면 진입점. [slug].astro의 스크립트가 html.desk-js일 때만 동적으로 불러온다.
// html.desk-3d면 3D 책상(three는 이 동적 import 뒤 청크에만 들어간다), 아니면(?flat) 1단계 사진 패닝
import { createDesk } from './scene';

export async function initDesk(root: HTMLElement) {
  const h = document.documentElement;
  if (!h.classList.contains('desk-js')) return; // 안전망(3초)이 이미 세로 읽기로 되돌렸다
  if (h.classList.contains('desk-3d')) {
    await (await import('./scene3d')).createDesk3d(root); // 실패는 안에서 세로 읽기로 되돌린다
    return;
  }
  if (!createDesk(root)) throw new Error('desk: 장면 요소가 없다');
}
