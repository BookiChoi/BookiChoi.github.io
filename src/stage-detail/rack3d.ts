// 프로젝트 폴더 줄(three): 책상 뒤 벽을 따라 "현재 프로젝트를 뺀 다른 프로젝트" 폴더를 등(spine)이 카메라(+z) 쪽으로 오게 한 줄로 세운다.
// 왼쪽 끝에 L자 북엔드, 오른쪽으로 쌓다가 다음 폴더가 rack.x1을 넘으면 멈춘다. 그보다 많은 프로젝트는 3D에 그리지 않는다
// (숨긴 nav의 <a> 링크에는 항상 전부 있으므로 키보드·스크린리더로는 모두 갈 수 있다).
// 등 질감: coverHue 천 색 + 홈과 같은 인화 사진 카드(cardCanvas, 프로젝트 마크) 작게 + 가는 가로줄 두 개. 제목 글자는 없다(hover 라벨).
// 돌려주는 Target은 폴더 메시뿐이다(북엔드는 hover·클릭 대상이 아니다)
import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial, Vector3, type Scene, type Texture } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cardCanvas, rng } from '../stage/coverArt';
import { DESK } from './desk.config';
import { canvas2, type Target } from './kit3d';

const C = DESK.desk3d;
const K = C.rack;
export interface OtherProject { slug: string; title: string; hue: number; href: string }

/** 등 질감: 천 색 + 가장자리 명암 + 약한 결 + 카드(마크) + 가는 줄 두 개 */
function spineCanvas(p: OtherProject, th: number, h: number): HTMLCanvasElement {
  const W = 64;
  const H = Math.round((W * h) / th);
  const [c, x] = canvas2(W, H);
  const base = new Color().setHSL(p.hue / 360, K.spine.sat, K.spine.light);
  x.fillStyle = `#${base.getHexString()}`;
  x.fillRect(0, 0, W, H);
  const r = rng(`spine:${p.slug}`);
  for (let i = 0; i < 1400; i++) {
    x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.04 * r()})`;
    x.fillRect(r() * W, r() * H, 1, 1 + r() * 3); // 세로 결(천)
  }
  const edge = x.createLinearGradient(0, 0, W, 0);
  edge.addColorStop(0, 'rgba(0,0,0,0.22)');
  edge.addColorStop(0.15, 'rgba(0,0,0,0)');
  edge.addColorStop(0.85, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(0,0,0,0.22)');
  x.fillStyle = edge;
  x.fillRect(0, 0, W, H);
  // 카드(홈 폴더와 같은 마크): 등 폭의 76%, 위쪽에
  const card = cardCanvas({ slug: p.slug, title: p.title, summary: '', hue: p.hue, order: 0, href: p.href }, 0.12);
  const cw = W * 0.76;
  const ch = (cw * card.height) / card.width;
  x.drawImage(card, (W - cw) / 2, H * 0.1, cw, ch);
  x.fillStyle = 'rgba(255,255,255,0.35)';
  x.fillRect(W * 0.18, H * 0.1 + ch + H * 0.05, W * 0.64, Math.max(1, H * 0.004));
  x.fillRect(W * 0.18, H * 0.1 + ch + H * 0.07, W * 0.64, Math.max(1, H * 0.004));
  return c;
}

export function buildRack(scene: Scene, tex: (c: HTMLCanvasElement) => Texture, others: OtherProject[]) {
  const top = C.table.height;
  const backZ = -C.table.d / 2 + K.backGap;
  const zc = backZ + K.depth / 2;
  const targets: Target[] = [];

  // 북엔드: L자(세운 판 + 바닥 판, 바닥 판은 줄 바깥 왼쪽으로) 무광 웜그레이
  const B = K.bookend;
  const bookend = new Mesh(
    mergeGeometries([
      new BoxGeometry(B.t, B.h, K.depth * 0.8).translate(K.x0 - B.t / 2, B.h / 2, zc),
      new BoxGeometry(B.foot, B.t, K.depth * 0.8).translate(K.x0 - B.foot / 2, B.t / 2, zc),
    ], false)!,
    new MeshStandardMaterial({ color: B.color, roughness: 0.85 }),
  );
  bookend.position.y = top;
  bookend.castShadow = bookend.receiveShadow = true;
  scene.add(bookend);

  // 폴더: 단위 상자 하나를 크기만 바꿔 같이 쓴다(아래 끝이 원점). 재질은 폴더마다 등(질감) 1 + 나머지 면 1
  const unit = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  let x = K.x0 + K.gap;
  for (const [i, p] of others.entries()) {
    const r = rng(`folder:${p.slug}`);
    const th = K.thick[0] + r() * (K.thick[1] - K.thick[0]);
    const h = K.height[0] + r() * (K.height[1] - K.height[0]);
    const lean = i % K.tiltEvery === K.tiltEvery - 1 ? ((K.tiltDeg[0] + r() * (K.tiltDeg[1] - K.tiltDeg[0])) * Math.PI) / 180 : 0;
    const extra = h * Math.sin(lean); // 오른쪽으로 기운 만큼 다음 폴더를 민다
    if (x + th + extra > K.x1) break; // 줄 끝: 남은 프로젝트는 3D에 없다(nav 링크에는 있다)
    const side = new Color().setHSL(p.hue / 360, K.spine.sat, K.spine.light * K.spine.side);
    const sideMat = new MeshStandardMaterial({ color: side, roughness: 0.85 });
    const spineMat = new MeshStandardMaterial({ map: tex(spineCanvas(p, th, h)), roughness: 0.85 });
    const mesh = new Mesh(unit, [sideMat, sideMat, sideMat, sideMat, spineMat, sideMat]); // +x, −x, +y, −y, +z(등), −z
    mesh.scale.set(th, h, K.depth);
    mesh.castShadow = mesh.receiveShadow = true;
    // 기울 때는 오른쪽 아래 모서리가 축(그 모서리가 상판에 닿은 채 위가 오른쪽으로)
    const pivot = new Group();
    pivot.position.set(x + th, 0, 0);
    pivot.rotation.z = -lean;
    mesh.position.x = -th / 2;
    pivot.add(mesh);
    const g = new Group();
    g.add(pivot);
    g.position.set(0, top, zc);
    scene.add(g);
    targets.push({
      id: `folder:${p.slug}`,
      mesh,
      liftMs: C.lift.ms,
      label: p.title,
      href: p.href,
      lift(v: number) { g.position.y = top + v * K.liftM; g.position.z = zc + v * K.pullM; },
      anchor: () => mesh.localToWorld(new Vector3(0, 1, 0.5)),
    });
    x += th + extra + K.gap;
  }
  return { targets, drawn: targets.length, bookend };
}
