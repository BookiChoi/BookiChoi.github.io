// 3D 책상 장면 만들기(three): 낮의 방(벽 + 걸레받이 + 나무 마루 + 따뜻한 안개·비네트), 나무 책상(둥근 모서리 상판, 다리 4, 선반),
// 시트 두 장(canvas 질감, 약한 말림) + 접촉 그림자 판, 창문 키라이트 + 환경광 + 벽의 창문 빛 면, 소품 판(props).
// 숫자는 desk.config.ts desk3d. 동적 import되는 3D 청크 안에서만 쓰인다(상세 진입 청크에 three가 들어가지 않게)
import {
  AdditiveBlending, BoxGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshDepthMaterial,
  MeshStandardMaterial, PlaneGeometry, RGBADepthPacking, Scene, type Material, type PerspectiveCamera, type Texture,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { blurRect, texture } from '../stage/covers';
import { DESK, type PropDef } from './desk.config';
import { camPos, selectPose, sheetLayout } from './rig';

const C = DESK.desk3d;
export type SheetId = 'paper' | 'blueprint';
export interface SheetObj { id: SheetId; mesh: Mesh; shadow: Mesh; baseY: number; shadowBase: { sx: number; sz: number } }

const canvas2 = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  return [c, c.getContext('2d')!];
};
/** 고정 seed 난수(매번 같은 질감) */
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

const loadImage = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const im = new Image();
  im.decoding = 'async';
  im.onload = () => res(im);
  im.onerror = () => rej(new Error(`desk3d: 이미지 로드 실패 ${src}`));
  im.src = src;
});

/** 사진에서 비율 aspect(폭/높이)의 사각형을 가운데 기준 cover로 잘라 낸다. 긴 변은 maxPx 이하. rotate면 90° 돌린다(다리: 결을 세로로) */
function coverCrop(img: HTMLImageElement, aspect: number, maxPx = 2048, at: { cx: number; cy: number; scale: number } = { cx: 0.5, cy: 0.5, scale: 1 }, rotate = false) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  let sw = iw * at.scale;
  let sh = sw / aspect;
  if (sh > ih * at.scale) { sh = ih * at.scale; sw = sh * aspect; }
  const sx = Math.min(iw - sw, Math.max(0, at.cx * iw - sw / 2));
  const sy = Math.min(ih - sh, Math.max(0, at.cy * ih - sh / 2));
  const k = Math.min(1, maxPx / Math.max(sw, sh));
  const [c, x] = rotate ? canvas2(sh * k, sw * k) : canvas2(sw * k, sh * k);
  if (rotate) { x.translate(c.width, 0); x.rotate(Math.PI / 2); }
  x.drawImage(img, sx, sy, sw, sh, 0, 0, sw * k, sh * k);
  return c;
}

/** 상판 사진이 없을 때: 단색 + 가로 결 */
function woodCanvas(color: string, grain: number): HTMLCanvasElement {
  const [c, x] = canvas2(1024, 1024 * (C.table.d / C.table.w));
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  const rand = seeded(7);
  for (let i = 0; i < 520; i++) {
    const y = rand() * c.height;
    x.strokeStyle = rand() < 0.5 ? `rgba(60,40,20,${grain * rand()})` : `rgba(255,240,220,${grain * 0.6 * rand()})`;
    x.lineWidth = 0.5 + rand() * 2;
    x.beginPath();
    x.moveTo(0, y);
    for (let px = 0; px <= c.width; px += 64) x.lineTo(px, y + Math.sin(px * 0.004 + i) * 3 * rand());
    x.stroke();
  }
  return c;
}

/** 시트 질감: 균일한 바탕 + 약한 섬유(점, 짧은 선) + 가장자리 하이라이트. 사진의 창문 빛 그라디언트는 쓰지 않는다 */
function sheetCanvas(id: SheetId): HTMLCanvasElement {
  const s = C.sheets[id];
  const long = 1024;
  const [c, x] = s.w >= s.d ? canvas2(long, (long * s.d) / s.w) : canvas2((long * s.w) / s.d, long);
  x.fillStyle = s.color;
  x.fillRect(0, 0, c.width, c.height);
  const rand = seeded(id === 'paper' ? 11 : 23);
  const light = id === 'paper' ? '255,255,250' : '150,180,225';
  const dark = id === 'paper' ? '90,75,55' : '0,5,15';
  for (let i = 0; i < 9000; i++) {
    x.fillStyle = `rgba(${rand() < 0.5 ? light : dark},${s.grain * rand()})`;
    x.fillRect(rand() * c.width, rand() * c.height, 1 + rand(), 1 + rand());
  }
  x.lineWidth = 0.6;
  for (let i = 0; i < 700; i++) {
    const px = rand() * c.width;
    const py = rand() * c.height;
    const a = rand() * Math.PI;
    const l = 3 + rand() * 9;
    x.strokeStyle = `rgba(${rand() < 0.5 ? light : dark},${s.grain * 0.8 * rand()})`;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.stroke();
  }
  x.strokeStyle = id === 'paper' ? 'rgba(255,255,255,0.55)' : 'rgba(170,200,240,0.35)';
  x.lineWidth = 3;
  x.strokeRect(1.5, 1.5, c.width - 3, c.height - 3);
  return c;
}

/** 나무 마루(반복): 판 줄 rows개, 판마다 색 차이 + 결, 엇갈린 이음. 가로·세로 끝이 이어지게 그린다 */
function floorCanvas(): HTMLCanvasElement {
  const F = C.room.floor;
  const n = 1024;
  const [c, x] = canvas2(n, n);
  const rows = Math.max(1, Math.round(F.texM / F.plankW));
  const rh = n / rows;
  const pl = (F.plankL / F.texM) * n;
  const rand = seeded(5);
  const base = new Color(F.color);
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    const off = rand() * pl;
    for (let px = -off; px < n; px += pl) {
      const t = new Color().copy(base).offsetHSL((rand() - 0.5) * 0.015, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.06);
      x.fillStyle = `#${t.getHexString()}`;
      x.fillRect(px, y, pl, rh);
      if (px < 0) x.fillRect(px + n, y, pl, rh); // 왼쪽으로 넘친 판은 오른쪽 끝에 이어 그린다
      x.fillStyle = 'rgba(40,25,15,0.35)';
      x.fillRect(px, y, 2, rh); // 이음
      if (px < 0) x.fillRect(px + n, y, 2, rh);
    }
    for (let i = 0; i < 26; i++) {
      x.strokeStyle = `rgba(${rand() < 0.5 ? '60,40,25' : '255,240,220'},${0.05 + rand() * 0.07})`;
      x.lineWidth = 0.5 + rand() * 1.2;
      const gy = y + 2 + rand() * (rh - 4);
      x.beginPath();
      x.moveTo(0, gy);
      for (let px = 0; px <= n; px += 32) x.lineTo(px, gy + Math.sin((px / n) * Math.PI * 2 * (1 + (i % 3))) * 1.5);
      x.stroke();
    }
    x.fillStyle = 'rgba(40,25,15,0.4)';
    x.fillRect(0, y, n, 1.5); // 판 사이 줄눈
  }
  return c;
}

/** 아주 약한 회벽 결(반복) */
function plasterCanvas(color: string): HTMLCanvasElement {
  const [c, x] = canvas2(512, 512);
  x.fillStyle = color;
  x.fillRect(0, 0, 512, 512);
  const rand = seeded(3);
  for (let i = 0; i < 6000; i++) {
    x.fillStyle = `rgba(${rand() < 0.5 ? '255,255,255' : '120,100,80'},${0.03 * rand()})`;
    x.fillRect(rand() * 512, rand() * 512, 1 + rand() * 2, 1 + rand() * 2);
  }
  return c;
}

/** 흐린 도형(그림자만 남기는 방식, ctx.filter 없이) */
function softShape(w: number, h: number, blur: number, draw: (x: CanvasRenderingContext2D, off: number) => void, color = '#fff'): HTMLCanvasElement {
  const [c, x] = canvas2(w, h);
  const off = w * 4;
  x.shadowColor = color;
  x.shadowBlur = blur;
  x.shadowOffsetX = off;
  x.fillStyle = color;
  draw(x, -off);
  return c;
}

/** 시트 상자를 말림: 모든 정점 y += curl × ((u² + v²) / 2)² (u, v = −1..1). 위아래 면이 같이 움직여 두께는 그대로 */
function curledSheet(w: number, d: number): BoxGeometry {
  const g = new BoxGeometry(w, C.sheets.thick, d, 16, 1, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (w / 2);
    const v = p.getZ(i) / (d / 2);
    p.setY(i, p.getY(i) + C.sheets.curlM * ((u * u + v * v) / 2) ** 2);
  }
  g.computeVertexNormals();
  return g;
}

export async function buildDesk(opts: { mobile: boolean }) {
  const T = C.table;
  const R = C.room;
  const topY = T.height;
  const wallZ = -(T.d / 2 + R.wall.back);
  const scene = new Scene();
  const fog = new Color(R.fog.color);
  scene.background = fog; // 혹시 틈이 보여도 검정이 아니라 따뜻한 벽 계열
  scene.fog = new Fog(fog, R.fog.near, R.fog.far);
  const textures: Texture[] = [];
  const tex = (c: HTMLCanvasElement, o?: { repeat?: number }) => { const t = texture(c, o); textures.push(t); return t; };
  const shadowTex = tex(blurRect(C.light.sheetShadow.margin));
  const contact = (w: number, d: number, opacity: number) => {
    const k = 1 / (1 - 2 * C.light.sheetShadow.margin);
    const m = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: shadowTex, color: 0x000000, transparent: true, opacity, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.scale.set(w * k, d * k, 1);
    m.renderOrder = 1;
    return m;
  };

  // 나무: 상판 사진(가운데 cover 크롭), 다리·선반은 같은 사진의 다른 부분. 사진이 없으면 결 노이즈
  const photo = T.top.src ? await loadImage(T.top.src) : null;
  const sh = T.shelf;
  const shelfW = T.w - 2 * T.legInset;
  const shelfD = T.d - 2 * T.legInset;
  const wood = (c: HTMLCanvasElement) => new MeshStandardMaterial({ map: tex(c), roughness: 0.6, metalness: 0 });
  const topMat = wood(photo ? coverCrop(photo, T.w / T.d) : woodCanvas(T.top.color, T.top.grain));
  const legMat = wood(photo ? coverCrop(photo, (T.height - T.thick) / T.leg, 1024, { cx: 0.2, cy: 0.5, scale: 0.6 }, true) : woodCanvas(T.top.color, T.top.grain));
  const shelfMat = wood(photo ? coverCrop(photo, shelfW / shelfD, 1024, { cx: 0.7, cy: 0.5, scale: 0.5 }) : woodCanvas(T.top.color, T.top.grain));

  const top = new Mesh(new RoundedBoxGeometry(T.w, T.thick, T.d, 2, T.radius), topMat);
  top.position.y = topY - T.thick / 2;
  top.castShadow = top.receiveShadow = true;
  scene.add(top);
  const legGeo = new RoundedBoxGeometry(T.leg, T.height - T.thick, T.leg, 2, T.legRadius);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = new Mesh(legGeo, legMat);
    leg.position.set(sx * (T.w / 2 - T.legInset), (T.height - T.thick) / 2, sz * (T.d / 2 - T.legInset));
    leg.castShadow = leg.receiveShadow = true;
    scene.add(leg);
  }
  if (sh.on) {
    const shelf = new Mesh(new RoundedBoxGeometry(shelfW, sh.thick, shelfD, 2, T.legRadius), shelfMat);
    shelf.position.y = sh.y;
    shelf.castShadow = shelf.receiveShadow = true;
    scene.add(shelf);
  }

  // 방: 벽(창문 빛 면) + 걸레받이 + 마루
  const wall = new Mesh(new PlaneGeometry(R.wall.w, R.wall.h), new MeshStandardMaterial({ map: tex(plasterCanvas(R.wall.color), { repeat: 6 }), roughness: 0.95 }));
  wall.position.set(0, R.wall.h / 2, wallZ);
  wall.receiveShadow = true;
  scene.add(wall);
  const board = new Mesh(new BoxGeometry(R.wall.w, R.baseboard.h, R.baseboard.thick), new MeshStandardMaterial({ color: R.baseboard.color, roughness: 0.7 }));
  board.position.set(0, R.baseboard.h / 2, wallZ + R.baseboard.thick / 2);
  board.receiveShadow = true;
  scene.add(board);
  const floor = new Mesh(new PlaneGeometry(R.floor.size, R.floor.size), new MeshStandardMaterial({ map: tex(floorCanvas(), { repeat: R.floor.size / R.floor.texM }), roughness: 0.75 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const wp = C.light.windowPatch;
  if (wp.on) {
    // 사다리꼴(아래가 오른쪽으로 밀린 평행사변형에 가까운 창문 빛)을 흐리게
    const n = 512;
    const pad = 0.18 * n;
    const c = softShape(n, n, 0.08 * n, (x, o) => {
      x.beginPath();
      x.moveTo(o + pad, pad);
      x.lineTo(o + n - pad, pad);
      x.lineTo(o + n - pad + wp.skew * pad, n - pad);
      x.lineTo(o + pad + wp.skew * pad * 1.6, n - pad);
      x.closePath();
      x.fill();
    });
    const patch = new Mesh(new PlaneGeometry(wp.w, wp.h), new MeshBasicMaterial({ map: tex(c), color: wp.color, transparent: true, opacity: wp.opacity, blending: AdditiveBlending, depthWrite: false, fog: false }));
    patch.position.set(wp.x, wp.y, wallZ + 0.001);
    scene.add(patch);
  }

  // 시트: 매우 얇은 분할 상자(약한 말림). 윗면(+y)에 canvas 질감(이미지 위쪽 = 먼 쪽 −z)
  const lay = sheetLayout();
  const ss = C.light.sheetShadow;
  const edgeMat = new MeshStandardMaterial({ color: '#ece6da', roughness: 0.9 });
  const sheets = {} as Record<SheetId, SheetObj>;
  for (const id of ['paper', 'blueprint'] as const) {
    const cfg = C.sheets[id];
    const l = lay[id];
    const face = new MeshStandardMaterial({ map: tex(sheetCanvas(id)), roughness: id === 'paper' ? 0.9 : 0.8 });
    const mesh = new Mesh(curledSheet(cfg.w, cfg.d), [edgeMat, edgeMat, face, edgeMat, edgeMat, edgeMat]);
    const baseY = topY + C.sheets.thick / 2 + 0.0004;
    mesh.position.set(l.cx, baseY, 0);
    mesh.userData.sheet = id;
    scene.add(mesh);
    const shadow = contact(cfg.w, cfg.d, ss.opacity);
    shadow.position.set(l.cx + ss.offset[0], topY + 0.0002, ss.offset[1]);
    scene.add(shadow);
    sheets[id] = { id, mesh, shadow, baseY, shadowBase: { sx: shadow.scale.x, sz: shadow.scale.y } };
  }

  // 조명: 왼쪽 위 약간 앞 창문 키라이트(그림자: 책상·다리·선반·소품 → 바닥·벽) + 따뜻한 환경광
  scene.add(new HemisphereLight(C.light.hemi.sky, C.light.hemi.ground, C.light.hemi.intensity));
  const key = new DirectionalLight(C.light.key.color, C.light.key.intensity);
  const [dx, dy, dz] = C.light.key.dir;
  const dl = Math.hypot(dx, dy, dz);
  key.position.set((dx / dl) * 6, topY + (dy / dl) * 6, (dz / dl) * 6);
  key.target.position.set(0, topY / 2, wallZ / 2);
  key.castShadow = true;
  const S = C.light.shadow;
  key.shadow.mapSize.set(opts.mobile ? S.mapMobile : S.map, opts.mobile ? S.mapMobile : S.map);
  key.shadow.radius = S.radius;
  key.shadow.bias = S.bias;
  Object.assign(key.shadow.camera, { left: -S.extent, right: S.extent, top: S.extent, bottom: -S.extent, near: 1, far: 14 });
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key, key.target);

  // 비네트: 카메라 앞을 덮는 판(가운데 투명 → 가장자리 따뜻한 어둠, alpha 최대 vignette.max)
  const vg = R.vignette;
  const vc = new Color(vg.color);
  const [vcv, vx] = canvas2(256, 256);
  const grad = vx.createRadialGradient(128, 128, 60, 128, 128, 182);
  grad.addColorStop(0, `rgba(${vc.r * 255},${vc.g * 255},${vc.b * 255},0)`);
  grad.addColorStop(1, `rgba(${vc.r * 255},${vc.g * 255},${vc.b * 255},${vg.max})`);
  vx.fillStyle = grad;
  vx.fillRect(0, 0, 256, 256);
  const vignette = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: tex(vcv), transparent: true, depthTest: false, depthWrite: false, fog: false }));
  vignette.renderOrder = 999;
  vignette.frustumCulled = false;
  const VD = 0.06; // 카메라 near(0.05) 바로 뒤

  // 소품: 선택 화면 카메라 위치(가로 화면 기준)를 향하는 방위로 한 번만 돈다
  const selCam = camPos(selectPose(16 / 10));
  const propObjs: Group[] = [];
  const addProps = async (defs: readonly PropDef[]) => {
    for (const p of defs) {
      const im = await loadImage(p.src);
      const map = tex(coverCrop(im, im.naturalWidth / im.naturalHeight, 1024));
      const h = (p.widthM * im.naturalHeight) / im.naturalWidth;
      const g = new Group();
      const mesh = new Mesh(new PlaneGeometry(p.widthM, h), new MeshStandardMaterial({ map, transparent: true, alphaTest: 0.5, roughness: 0.8 }));
      const rot = (p.rotationDeg * Math.PI) / 180;
      if (p.kind === 'flat') {
        mesh.rotation.x = -Math.PI / 2;
        g.position.set(p.x, topY + 0.0005, p.z);
        g.rotation.y = rot;
        if (p.shadow) { const s = contact(p.widthM, h, 0.25); s.position.y = -0.0003; g.add(s); }
      } else {
        const baseY = p.kind === 'floor' ? 0 : topY;
        mesh.position.y = h / 2;
        g.position.set(p.x, baseY, p.z);
        g.rotation.y = Math.atan2(selCam[0] - p.x, selCam[2] - p.z) + rot;
        if (p.shadow) {
          mesh.castShadow = true;
          mesh.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map, alphaTest: 0.5 }); // 알파 모양대로 그림자
          const s = contact(p.widthM * 0.9, p.widthM * 0.3, 0.3);
          s.position.y = 0.0003;
          g.add(s);
        }
      }
      g.add(mesh);
      scene.add(g);
      propObjs.push(g);
    }
  };
  await addProps(C.props);

  return {
    scene,
    sheets,
    addProps,
    /** 비네트 판을 카메라에 붙이고 화면 크기에 맞춘다(resize마다) */
    fitVignette(camera: PerspectiveCamera) {
      if (vignette.parent !== camera) { camera.add(vignette); scene.add(camera); }
      const h = 2 * Math.tan((camera.fov * Math.PI) / 360) * VD;
      vignette.position.set(0, 0, -VD);
      vignette.scale.set(h * camera.aspect * 1.02, h * 1.02, 1);
    },
    dispose() {
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.geometry.dispose();
        for (const m of ([] as Material[]).concat(o.material)) m.dispose();
        (o.customDepthMaterial as Material | undefined)?.dispose();
      });
      for (const t of textures) t.dispose();
      key.shadow.map?.dispose();
    },
  };
}
