// 상세 페이지 책상 장면 진입점. [slug].astro의 스크립트가 html.desk-js일 때만 동적으로 불러온다
import { createDesk } from './scene';

export function initDesk(root: HTMLElement) {
  if (!document.documentElement.classList.contains('desk-js')) return; // 안전망(3초)이 이미 세로 읽기로 되돌렸다
  if (!createDesk(root)) throw new Error('desk: 장면 요소가 없다');
}
