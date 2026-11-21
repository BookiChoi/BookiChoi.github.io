// 프로젝트 파일꽂이(three): 상판 뒤 왼쪽 낮은 계단식 트레이에 "현재 프로젝트를 뺀 다른 프로젝트" 폴더를 앞뒤로 세워 꽂는다.
// 폴더 그림은 홈과 같은 drawCover(src/stage/coverArt.ts, 2D, import만). hover 대상(Target)으로 돌려주고 클릭 이동은 scene3d가 한다
import { BoxGeometry, Group, Mesh, MeshDepthMaterial, MeshStandardMaterial, PlaneGeometry, RGBADepthPacking, Vector3, type Scene, type Texture } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { drawCover, LAYOUT } from '../stage/coverArt';
import { DESK } from './desk.config';
import { canvas2, type Target } from './kit3d';

const C = DESK.desk3d;
export interface OtherProject { slug: string; title: string; href: string }

/** drawCover 틀(1 × 1.5)에서 폴더 부분만(아래 바닥 그림자 여백 제외, 위로 솟은 서류는 포함) 잘라 낸다 */
const CROP = { top: LAYOUT.box.y1 + 0.07, bottom: LAYOUT.box.y0 - 0.01 };
function folderCanvas(p: OtherProject): HTMLCanvasElement {
  const scale = 0.5;
  const u = 1024 * scale;
  const cover = drawCover({ slug: p.slug, title: p.title, summary: '', hue: 0, order: 0, href: p.href }, scale); // hue는 모르는 slug일 때만 쓰는 색 폴백
  const F = LAYOUT.frame;
  const y0 = (F.h / 2 - CROP.top) * u;
  const h = (CROP.top - CROP.bottom) * u;
  const [c, x] = canvas2(cover.width, h);
  x.drawImage(cover, 0, -y0);
  return c;
}

export function buildRack(scene: Scene, tex: (c: HTMLCanvasElement) => Texture, others: OtherProject[]): Target[] {
  const K = C.rack;
  const top = C.table.height;
  const n = others.length;
  if (!n) return [];
  const slot = K.d / n;
  const t = 0.008;
  // 트레이: 바닥 + 앞·뒤·옆 벽 + 칸마다 계단(뒤로 갈수록 step 높게)
  const parts: BoxGeometry[] = [
    new BoxGeometry(K.w, t, K.d).translate(0, t / 2, 0),
    new BoxGeometry(K.w, K.h * 0.6, t).translate(0, (K.h * 0.6) / 2, K.d / 2 - t / 2),
    new BoxGeometry(K.w, K.h, t).translate(0, K.h / 2, -K.d / 2 + t / 2),
    new BoxGeometry(t, K.h, K.d).translate(-K.w / 2 + t / 2, K.h / 2, 0),
    new BoxGeometry(t, K.h, K.d).translate(K.w / 2 - t / 2, K.h / 2, 0),
  ];
  for (let i = 1; i < n; i++) parts.push(new BoxGeometry(K.w - 2 * t, i * K.step, slot).translate(0, (i * K.step) / 2, K.d / 2 - (i + 0.5) * slot));
  const tray = new Mesh(mergeGeometries(parts, false)!, new MeshStandardMaterial({ color: K.color, roughness: 0.6 }));
  tray.position.set(K.cx, top, K.cz);
  tray.castShadow = tray.receiveShadow = true;
  scene.add(tray);

  const tilt = (K.tiltDeg * Math.PI) / 180;
  return others.map((p, i) => {
    const c = folderCanvas(p);
    // 투명한 곳은 hover 대상이 아니게(뒤 폴더로 넘긴다): 알파를 작은 격자로 남겨 둔다(텍스처 업로드 뒤 canvas는 비워진다)
    const MW = 48;
    const MH = Math.round((MW * c.height) / c.width);
    const [, mx] = canvas2(MW, MH);
    mx.drawImage(c, 0, 0, MW, MH);
    const alpha = mx.getImageData(0, 0, MW, MH).data;
    const map = tex(c);
    const h = (K.folderW * c.height) / c.width;
    const geo = new PlaneGeometry(K.folderW, h).translate(0, h / 2, 0); // 아래 끝이 회전 축
    const mesh = new Mesh(geo, new MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.8 }));
    mesh.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map, alphaTest: 0.5 }); // 알파 모양대로 그림자
    mesh.castShadow = mesh.receiveShadow = true;
    const g = new Group();
    const baseY = top + t + i * K.step;
    g.position.set(K.cx, baseY, K.cz + K.d / 2 - (i + 0.5) * slot);
    g.rotation.x = -tilt; // 위쪽이 뒤(벽 쪽)로 기운다
    g.add(mesh);
    scene.add(g);
    return {
      id: `folder:${p.slug}`,
      mesh,
      liftMs: C.lift.ms,
      label: p.title,
      href: p.href,
      lift(v: number) { g.position.y = baseY + v * K.liftM; },
      anchor: () => g.localToWorld(new Vector3(0, h, 0)),
      hitOk(uv) { const ix = Math.min(MW - 1, Math.floor(uv.x * MW)); const iy = Math.min(MH - 1, Math.floor((1 - uv.y) * MH)); return alpha[(iy * MW + ix) * 4 + 3] > 127; },
    };
  });
}
