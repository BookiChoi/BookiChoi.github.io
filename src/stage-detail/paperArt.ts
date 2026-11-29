// 책상 위 결과 종이 묶음의 질감: 장마다 한 장, 읽기 화면과 같은 글을 그린다(paperText.ts가 배치한 그리기 명령 목록을 blueprint.ts drawArt로).
// 1장에는 표지 그림(읽기 화면의 .hero-cover canvas를 같은 자리에 복사). 글은 읽기 화면처럼 종이 결 위에 multiply로 얹는다
import { drawArt } from './blueprint';
import type { Ink } from './blueprintKit';
import type { PaperPage } from './paperText';

/** canvas(종이 결 바탕, 세로) 위에 page를 그린다. w = canvas 폭 px, geoW = 배치 단위의 종이 폭(읽기 화면 CSS px). cover: 페이지의 표지 canvas */
export function drawPaperPage(x: CanvasRenderingContext2D, w: number, page: PaperPage, geoW: number, colors: Record<Ink, string>, cover: HTMLCanvasElement | null) {
  const k = w / geoW;
  const c = page.cover;
  if (c && cover && cover.width) x.drawImage(cover, c.x * k, c.y * k, c.w * k, c.h * k);
  x.save();
  x.globalCompositeOperation = 'multiply';
  drawArt(x, page, k, colors);
  x.restore();
}
