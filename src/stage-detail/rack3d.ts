// 프로젝트 폴더 줄(three): 책상 뒤 벽을 따라 "현재 프로젝트를 뺀 다른 프로젝트" 파일철을 등(왼쪽 가장자리, 탭 쪽)이 카메라(+z)를 향하게 세운다.
// 홈 S5 파일철과 같은 물건으로 보이게: 모양·서류 6장 배치·색은 src/stage/coverArt.ts(LAYOUT, arrange, sheetH, cardCanvas)를 import해서 쓰고,
// export되지 않은 판·카드 색은 config(rack.color)에 복제했다. 홈의 3D 빌더(books.ts: 압출, 결 맵, PMREM)는 가져오지 않는다(3D 청크·생성 시간이 크게 늘어서) → 상자 근사.
// 모든 파일철이 같은 크림색이고 프로젝트는 등 쪽 끝에 세운 카드의 마크로만 구분한다(제목 글자 없음, hover 라벨).
// 줄은 rack.x0부터 pitch 간격, 다음 파일철이 rack.x1을 넘으면 멈춘다. 그보다 많은 프로젝트는 3D에 그리지 않는다
// (숨긴 nav의 <a> 링크에는 항상 전부 있으므로 키보드·스크린리더로는 모두 갈 수 있다).
// 돌려주는 Target의 mesh는 보이지 않는 피킹 상자다(북엔드는 hover·클릭 대상이 아니다).
// 프로젝트 전환(M3) 때는 줄 전체를 dispose하고 새로 만든다. 지오메트리·재질·카드 텍스처는 이 rack이 직접 모아 두었다가 dispose에서 푼다.
// prevX(slug → 예전 x)를 주면 이미 있던 폴더는 예전 자리에서, 새로 들어온 폴더는 위에서 시작하고 slide(e)로 제자리에 온다
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Vector3, type BufferGeometry, type Material, type Scene, type Texture } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { arrange, cardCanvas, LAYOUT, rng, sheetH } from '../stage/coverArt';
import { texture } from '../stage/covers';
import { DESK } from './desk.config';
import { canvas2, type Target } from './kit3d';

const C = DESK.desk3d;
const K = C.rack;
export interface OtherProject { slug: string; title: string; hue: number; href: string }

/** 카드: 테두리 + 어두운 안쪽에 홈 카드의 마크 부분을 잘라 꽉 차게. hue는 ACCENT에 없는 slug의 마크 색 폴백(accentOf)에 쓰인다 */
function cardFace(p: OtherProject): HTMLCanvasElement {
  const scale = 0.5;
  const u = 1024 * scale;
  const src = cardCanvas({ slug: p.slug, title: p.title, summary: '', hue: p.hue, order: 0, href: p.href }, scale);
  // cardCanvas 안의 마크 상자(같은 계산): 안쪽 폭의 90% × 0.6
  const L = LAYOUT.card;
  const l = L.side * u;
  const t = L.topB * u;
  const iw = src.width - 2 * l;
  const ih = src.height - t - L.bottomB * u;
  const mw = iw * 0.9;
  const mh = mw * 0.6;
  const mx = l + (iw - mw) / 2;
  const my = t + (ih - mh) / 2;
  const W = 180;
  const H = Math.round((W * K.card.h) / K.card.w);
  const [c, x] = canvas2(W, H);
  const b = 7;
  x.fillStyle = K.color.cardBorder;
  x.fillRect(0, 0, W, H);
  x.fillStyle = K.color.cardInner;
  x.fillRect(b, b, W - 2 * b, H - 2 * b - 10); // 아래 테두리가 조금 넓은 인화 사진 모양
  const dw = W - 2 * b;
  const dh = (dw * mh) / mw;
  x.drawImage(src, mx, my, mw, mh, b, b + (H - 2 * b - 10 - dh) / 2, dw, dh);
  return c;
}

export function buildRack(scene: Scene, others: OtherProject[], prevX?: Map<string, number>) {
  const textures: Texture[] = [];
  const tex = (c: HTMLCanvasElement) => { const t = texture(c); textures.push(t); return t; };
  const slides: { pivot: Group; x: number; dx: number; dy: number }[] = [];
  const positions = new Map<string, number>();
  const top = C.table.height;
  const U = K.unitM;
  const depth = U; // 파일철 폭(LAYOUT x 1) → 월드 z
  const backZ = -C.table.d / 2 + K.backGap;
  const zc = backZ + depth / 2;
  const targets: Target[] = [];

  // 북엔드: L자(세운 판 + 바닥 판, 바닥 판은 줄 바깥 왼쪽으로) 무광 웜그레이
  const B = K.bookend;
  const bookend = new Mesh(
    mergeGeometries([
      new BoxGeometry(B.t, B.h, B.depth).translate(K.x0 - B.t / 2, B.h / 2, zc),
      new BoxGeometry(B.foot, B.t, B.depth).translate(K.x0 - B.foot / 2, B.t / 2, zc),
    ], false)!,
    new MeshStandardMaterial({ color: B.color, roughness: 0.85 }),
  );
  bookend.position.y = top;
  bookend.castShadow = bookend.receiveShadow = true;
  scene.add(bookend);

  // 공유: 단위 상자(크기는 scale), 판 재질 2, 서류 재질 6, 카드 판, 피킹 재질
  const unit = new BoxGeometry(1, 1, 1);
  const frontMat = new MeshStandardMaterial({ color: K.color.front, roughness: 0.8 });
  const backMat = new MeshStandardMaterial({ color: K.color.back, roughness: 0.8 });
  const sheetMats = LAYOUT.sheets.map((s) => new MeshStandardMaterial({ color: s.color, roughness: 0.85 }));
  const cardGeo = new PlaneGeometry(K.card.w, K.card.h);
  const pickMat = new MeshBasicMaterial({ visible: false });
  const H = (LAYOUT.box.y1 - LAYOUT.box.y0) * U;
  // LAYOUT 좌표(u: 폭, v: 높이) → 파일철 로컬: z = −u × U(u = −0.5인 왼쪽 가장자리가 카메라 쪽), y = (v − box.y0) × U
  const Z = (uu: number) => -uu * U;
  const Y = (v: number) => (v - LAYOUT.box.y0) * U;
  const box = (parent: Group, mat: MeshStandardMaterial, x: number, sx: number, u0: number, u1: number, v0: number, v1: number) => {
    const m = new Mesh(unit, mat);
    m.scale.set(sx, Y(v1) - Y(v0), (u1 - u0) * U);
    m.position.set(x, (Y(v0) + Y(v1)) / 2, (Z(u0) + Z(u1)) / 2);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  let x = K.x0 + K.gapStart;
  for (const [i, p] of others.entries()) {
    const r = rng(`folder:${p.slug}`);
    const th = K.thick[0] + r() * (K.thick[1] - K.thick[0]);
    const lean = i % K.tiltEvery === K.tiltEvery - 1 ? ((K.tiltDeg[0] + r() * (K.tiltDeg[1] - K.tiltDeg[0])) * Math.PI) / 180 : 0;
    const extra = H * Math.sin(lean); // 오른쪽으로 기운 만큼 다음 파일철을 민다
    const slot = Math.max(K.pitch, Math.max(th, K.card.w) + 0.004);
    if (x + slot + extra > K.x1) break; // 줄 끝: 남은 프로젝트는 3D에 없다(nav 링크에는 있다)

    const f = new Group(); // 파일철(로컬 x = 두께, 가운데 0, 밑면 y = 0)
    const pt = 0.0015; // 판 두께
    const back = LAYOUT.back;
    const tab = { u0: back[4][0], u1: back[3][0], v0: back[2][1], v1: back[4][1] }; // 왼쪽 위 탭(−0.5 ~ −0.165, 0.47 ~ 0.65)
    box(f, backMat, -th / 2 + pt / 2, pt, -0.475, 0.5, LAYOUT.box.y0, back[1][1]); // 뒤판 본판
    box(f, backMat, -th / 2 + pt / 2, pt, tab.u0, tab.u1, tab.v0, tab.v1); // 탭
    box(f, backMat, -th / 2 + pt / 2, pt, -0.5, -0.475, LAYOUT.box.y0, back[5][1]); // 탭 아래 왼쪽 단차
    const front = LAYOUT.front;
    box(f, frontMat, th / 2 - pt / 2, pt, front[3][0], 0.5, front[3][1], front[1][1]); // 앞판 위쪽
    box(f, frontMat, th / 2 - pt / 2, pt, front[4][0], 0.5, LAYOUT.box.y0, front[3][1]); // 앞판 아래 계단(왼쪽으로 돌출)
    box(f, backMat, 0, th, -0.475, 0.5, LAYOUT.box.y0, LAYOUT.box.y0 + 0.012 / U); // 아래 접힌 면(밑면)
    // 서류 6장: 홈과 같은 arrange(slug) 배치·각도, 판 사이 두께 위치를 조금씩
    arrange(p.slug).forEach((pl, j) => {
      const s = LAYOUT.sheets[j];
      const m = new Mesh(unit, sheetMats[j]);
      m.scale.set(0.0008, sheetH(s) * U, s.w * U);
      m.rotation.x = pl.angle;
      m.position.set(-th / 2 + pt + ((j + 0.5) * (th - 2 * pt)) / LAYOUT.sheets.length, Y(pl.cy), Z(pl.cx));
      m.castShadow = m.receiveShadow = true;
      f.add(m);
    });
    // 카드: 등 쪽 끝(z = +U/2)에 카메라를 향해 세운다. 위 끝은 앞판 위 끝보다 topBelow 아래(서류 윗면 계단을 가리지 않게)
    const card = new Mesh(cardGeo, new MeshStandardMaterial({ map: tex(cardFace(p)), roughness: 0.6 }));
    card.position.set(0, Y(front[1][1]) - K.card.topBelow - K.card.h / 2, U / 2 + 0.002);
    card.rotation.z = (K.card.tiltDeg * Math.PI) / 180;
    card.castShadow = card.receiveShadow = true;
    f.add(card);
    // 피킹 상자: 파일철 + 솟은 서류 + 카드를 덮는 보이지 않는 상자(hover·클릭 대상)
    const pick = new Mesh(unit, pickMat);
    pick.scale.set(Math.max(th, K.card.w), H + 0.04, U + 0.004);
    pick.position.set(0, (H + 0.04) / 2, 0.002);
    f.add(pick);

    // 기울 때는 오른쪽 아래 모서리가 축(그 모서리가 상판에 닿은 채 위가 오른쪽으로)
    const pivot = new Group();
    const px = x + slot / 2 + th / 2;
    pivot.position.set(px, 0, 0);
    positions.set(p.slug, px);
    const was = prevX?.get(p.slug);
    slides.push({ pivot, x: px, dx: was === undefined ? 0 : was - px, dy: was === undefined ? K.swapDrop : 0 }); // 줄로 돌아온 폴더는 위에서 내려온다
    pivot.rotation.z = -lean;
    f.position.x = -th / 2;
    pivot.add(f);
    const g = new Group();
    g.add(pivot);
    g.position.set(0, top, zc);
    scene.add(g);
    targets.push({
      id: `folder:${p.slug}`,
      mesh: pick,
      liftMs: C.lift.ms,
      label: p.title,
      href: p.href,
      lift(v: number) { g.position.y = top + v * K.liftM; g.position.z = zc + v * K.pullM; },
      anchor: () => f.localToWorld(new Vector3(0, H + 0.04, 0)),
    });
    x += slot + extra;
  }
  /** 전환 연출: e 0 = 예전 자리(또는 위), 1 = 제자리 */
  const slide = (e: number) => { for (const s of slides) { s.pivot.position.x = s.x + (1 - e) * s.dx; s.pivot.position.y = (1 - e) * s.dy; } };
  if (prevX) slide(0);
  return {
    targets,
    drawn: targets.length,
    bookend,
    positions,
    slide,
    /** 줄 전체를 장면에서 떼고 GPU 자원을 푼다(카드 텍스처, 지오메트리, 재질) */
    dispose() {
      const geos = new Set<BufferGeometry>();
      const mats = new Set<Material>();
      const roots = [bookend, ...targets.map((t) => t.mesh.parent!.parent!.parent!)];
      for (const r of roots) {
        r.traverse((o) => { if (o instanceof Mesh) { geos.add(o.geometry); for (const m of ([] as Material[]).concat(o.material)) mats.add(m); } });
        r.removeFromParent();
      }
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
