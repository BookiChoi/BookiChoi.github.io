// 3D 책상 장면 만들기(three): 상판(두께) + 다리 4 + 바닥 + 안개, 시트 두 장(독립 메시) + 시트 접촉 그림자 판, 키라이트 + 환경광.
// 숫자는 desk.config.ts desk3d. 동적 import되는 3D 청크 안에서만 쓰인다(상세 진입 청크에 three가 들어가지 않게)
import {
  BoxGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Scene, type Material, type Texture,
} from 'three';
import { blurRect, texture } from '../stage/covers';
import { DESK, type Rect } from './desk.config';
import { sheetLayout } from './rig';

const C = DESK.desk3d;
export type SheetId = 'paper' | 'blueprint';
export interface SheetObj { id: SheetId; mesh: Mesh; shadow: Mesh; baseY: number; shadowBase: { sx: number; sz: number } }

/** 사진의 비율 사각형을 canvas로 잘라 낸다 */
function crop(img: HTMLImageElement, r: Rect): HTMLCanvasElement {
  const w = Math.round((r.x1 - r.x0) * img.naturalWidth);
  const h = Math.round((r.y1 - r.y0) * img.naturalHeight);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d')!.drawImage(img, r.x0 * img.naturalWidth, r.y0 * img.naturalHeight, w, h, 0, 0, w, h);
  return c;
}

/** 상판 임시 질감: 단색 + 가로 결(가는 선 + 얼룩). 고정 seed라 매번 같다 */
function woodCanvas(color: string, grain: number): HTMLCanvasElement {
  const w = 1024;
  const h = 448; // 1.6 : 0.7
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d')!;
  x.fillStyle = color;
  x.fillRect(0, 0, w, h);
  let s = 7;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 520; i++) {
    const y = rand() * h;
    x.strokeStyle = rand() < 0.5 ? `rgba(60,40,20,${grain * rand()})` : `rgba(255,240,220,${grain * 0.6 * rand()})`;
    x.lineWidth = 0.5 + rand() * 2;
    x.beginPath();
    x.moveTo(0, y);
    for (let px = 0; px <= w; px += 64) x.lineTo(px, y + Math.sin(px * 0.004 + i) * 3 * rand());
    x.stroke();
  }
  return c;
}

const loadImage = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const im = new Image();
  im.decoding = 'async';
  im.onload = () => res(im);
  im.onerror = () => rej(new Error(`desk3d: 이미지 로드 실패 ${src}`));
  im.src = src;
});

export async function buildDesk(opts: { bg: string; mobile: boolean }) {
  const T = C.table;
  const scene = new Scene();
  const bg = new Color(opts.bg);
  scene.background = bg;
  scene.fog = new Fog(bg, C.floor.fogNear, C.floor.fogFar);
  const textures: Texture[] = [];
  const tex = (c: HTMLCanvasElement) => { const t = texture(c); textures.push(t); return t; };

  // 질감: 같은 사진을 한 번만 받는다(시트 두 장 + 상판 사진이 같으면)
  const srcs = [...new Set([C.sheets.paper.src, C.sheets.blueprint.src, ...(T.top.src ? [T.top.src] : [])])];
  const imgs = new Map(await Promise.all(srcs.map(async (s) => [s, await loadImage(s)] as const)));

  // 상판(두께 있음): 윗면만 질감, 옆면은 같은 색
  const topMat = new MeshStandardMaterial({ map: T.top.src ? tex(drawFull(imgs.get(T.top.src)!)) : tex(woodCanvas(T.top.color, T.top.grain)), roughness: 0.62, metalness: 0 });
  const sideMat = new MeshStandardMaterial({ color: T.top.color, roughness: 0.7 });
  const top = new Mesh(new BoxGeometry(T.w, T.thick, T.d), [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
  top.position.y = T.height - T.thick / 2;
  top.castShadow = top.receiveShadow = true;
  scene.add(top);
  const legMat = new MeshStandardMaterial({ color: T.legColor, roughness: 0.55 });
  const legGeo = new BoxGeometry(T.leg, T.height - T.thick, T.leg);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = new Mesh(legGeo, legMat);
    leg.position.set(sx * (T.w / 2 - T.legInset), (T.height - T.thick) / 2, sz * (T.d / 2 - T.legInset));
    leg.castShadow = true;
    scene.add(leg);
  }
  const floor = new Mesh(new PlaneGeometry(30, 30), new MeshStandardMaterial({ color: C.floor.color, roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // 시트: 매우 얇은 상자. 윗면(+y)에 사진 크롭(이미지 위쪽 = 먼 쪽 −z)
  const lay = sheetLayout();
  const ss = C.light.sheetShadow;
  const shadowTex = tex(blurRect(ss.margin));
  const edgeMat = new MeshStandardMaterial({ color: '#e9e4da', roughness: 0.9 });
  const sheets = {} as Record<SheetId, SheetObj>;
  for (const id of ['paper', 'blueprint'] as const) {
    const cfg = C.sheets[id];
    const l = lay[id];
    const face = new MeshStandardMaterial({ map: tex(crop(imgs.get(cfg.src)!, DESK.rects[cfg.crop])), roughness: 0.88 });
    const mesh = new Mesh(new BoxGeometry(cfg.w, C.sheets.thick, cfg.d), [edgeMat, edgeMat, face, edgeMat, edgeMat, edgeMat]);
    const baseY = T.height + C.sheets.thick / 2 + 0.0004;
    mesh.position.set(l.cx, baseY, 0);
    mesh.userData.sheet = id;
    scene.add(mesh);
    // 접촉 그림자 판: 흐린 사각형의 불투명한 가운데가 시트 크기와 같게
    const k = 1 / (1 - 2 * ss.margin);
    const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: shadowTex, color: 0x000000, transparent: true, opacity: ss.opacity, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(l.cx + ss.offset[0], T.height + 0.0002, ss.offset[1]);
    shadow.scale.set(cfg.w * k, cfg.d * k, 1);
    shadow.renderOrder = 1;
    scene.add(shadow);
    sheets[id] = { id, mesh, shadow, baseY, shadowBase: { sx: cfg.w * k, sz: cfg.d * k } };
  }

  // 조명: 왼쪽 위 뒤 창문 키라이트(그림자: 책상·다리 → 바닥) + 약한 환경광
  scene.add(new HemisphereLight(C.light.hemi.sky, C.light.hemi.ground, C.light.hemi.intensity));
  const key = new DirectionalLight(C.light.key.color, C.light.key.intensity);
  const [dx, dy, dz] = C.light.key.dir;
  const dl = Math.hypot(dx, dy, dz);
  key.position.set((dx / dl) * 5, T.height + (dy / dl) * 5, (dz / dl) * 5);
  key.target.position.set(0, T.height / 2, 0);
  key.castShadow = true;
  const sh = C.light.shadow;
  key.shadow.mapSize.set(opts.mobile ? sh.mapMobile : sh.map, opts.mobile ? sh.mapMobile : sh.map);
  key.shadow.radius = sh.radius;
  key.shadow.bias = sh.bias;
  Object.assign(key.shadow.camera, { left: -sh.extent, right: sh.extent, top: sh.extent, bottom: -sh.extent, near: 1, far: 10 });
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key, key.target);

  return {
    scene,
    sheets,
    dispose() {
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.geometry.dispose();
        for (const m of ([] as Material[]).concat(o.material)) m.dispose();
      });
      for (const t of textures) t.dispose();
      key.shadow.map?.dispose();
    },
  };
}

/** 상판 사진(교체용): 이미지 전체를 그대로 canvas로 */
function drawFull(img: HTMLImageElement): HTMLCanvasElement {
  return crop(img, { x0: 0, y0: 0, x1: 1, y1: 1 });
}
