// 책상 위 결과 종이 묶음의 질감: 쪽마다 한 장, paperText.ts가 배치한 그리기 명령 목록을 canvas에 그린다(읽는 글과 같은 글).
// 그리기는 청사진 drawArt와 같은 방식이고, 도형의 직접 색(Stroke.c·Fill.c)과 글 조각의 색·밑줄을 더 읽는다(종이 그림의 강조색·링크).
// 첫 쪽에는 표지 그림(페이지의 .project-cover canvas를 같은 자리에 복사). 글은 종이 결 위에 multiply로 얹는다
import { fam, fontCss, type Ink } from './blueprintKit';
import type { PaperPage } from './paperText';

/** canvas(종이 결 바탕, 세로) 위에 page를 그린다. w = canvas 폭 px, geoW = 배치 단위의 종이 폭(읽기 화면 CSS px). cover: 페이지의 표지 canvas */
export function drawPaperPage(x: CanvasRenderingContext2D, w: number, page: PaperPage, geoW: number, colors: Record<Ink, string>, cover: HTMLCanvasElement | null) {
  const k = w / geoW;
  const c = page.cover;
  if (c && cover && cover.width) x.drawImage(cover, c.x * k, c.y * k, c.w * k, c.h * k);
  const f = fam();
  x.save();
  x.globalCompositeOperation = 'multiply';
  x.scale(k, k);
  x.textBaseline = 'alphabetic';
  x.lineJoin = 'round';
  for (const o of page.ops) {
    if (o.t === 'path') {
      x.beginPath();
      for (const seg of o.d) { seg.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); if (o.close) x.closePath(); }
      if (o.fill) { x.globalAlpha = o.fill.a ?? 1; x.fillStyle = o.fill.c ?? colors[o.fill.ink]; x.fill(); }
      if (o.st) {
        x.globalAlpha = o.st.a ?? 1;
        x.strokeStyle = o.st.c ?? colors[o.st.ink];
        x.lineWidth = o.st.w;
        x.lineCap = o.st.cap ?? 'butt';
        x.setLineDash(o.st.dash ?? []);
        x.stroke();
      }
      x.globalAlpha = 1;
    } else {
      x.globalAlpha = o.a ?? 1;
      for (const g of o.segs) {
        x.font = fontCss(o.font, g.w, o.size * (g.z ?? 1), f);
        x.fillStyle = g.c ?? colors[o.ink];
        x.fillText(g.s, o.x + g.x, o.y);
        if (g.u) x.fillRect(o.x + g.x, o.y + o.size * 0.1, x.measureText(g.s).width, Math.max(1 / k, o.size * 0.06));
      }
      x.globalAlpha = 1;
    }
  }
  x.setLineDash([]);
  x.restore();
}
