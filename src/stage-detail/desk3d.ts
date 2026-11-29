// 3D 책상 장면 조립(three): 방(room3d) + 벽에 붙은 책상(둥근 모서리 상판, 다리 4, 서랍 상자 + 앞판 2 + 손잡이) + 시트 두 장(canvas 질감, 약한 말림)
// + 책상 위 물건(연필, 메모장) + 파일꽂이(rack3d) + 소품 판(props, src null이면 건너뜀) + 창문 쪽 키라이트·환경광·벽의 빛 면(선택)·비네트.
// 숫자는 desk.config.ts desk3d. 동적 import되는 3D 청크 안에서만 쓰인다(상세 진입 청크에 three가 들어가지 않게)
import {
  AdditiveBlending, Box3, BoxGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, Scene, SphereGeometry, Vector3, type Material, type PerspectiveCamera, type Texture,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { blurRect, texture } from '../stage/covers';
import { DESK } from './desk.config';
import { canvas2, coverCrop, loadImage, seeded, softShape, type Target } from './kit3d';
import { buildProps } from './props3d';
import { buildRack, type OtherProject } from './rack3d';
import { sheetLayout, wallZ } from './rig';
import { buildRoom } from './room3d';

const C = DESK.desk3d;
export type SheetId = 'paper' | 'blueprint';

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

/** 시트 결 바탕은 시트 종류마다 한 번만 만든다(고정 seed라 매번 같은 그림: 점 9,000 + 선 700이 질감 다시 그리기 시간의 대부분이었다) */
const sheetBase: Partial<Record<SheetId, HTMLCanvasElement>> = {};
/** 시트 질감용 새 canvas: 결 바탕을 복사해 온다(그 위에 프로젝트 그림을 그리고, GPU에 올린 뒤 비운다). long: 긴 변 px(바탕보다 크면 늘려 복사) */
function sheetCanvas(id: SheetId, long = 1024): HTMLCanvasElement {
  const base = (sheetBase[id] ??= makeSheetBase(id));
  const k = long / Math.max(base.width, base.height);
  const [c, x] = canvas2(Math.round(base.width * k), Math.round(base.height * k));
  x.drawImage(base, 0, 0, c.width, c.height);
  return c;
}
/** 시트 결 바탕: 균일한 바탕 + 약한 섬유(점, 짧은 선) + 가장자리 하이라이트 */
function makeSheetBase(id: SheetId): HTMLCanvasElement {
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

/** 메모장: 바탕 + 가로 줄(글자 없음) */
function memoCanvas(): HTMLCanvasElement {
  const M = C.deskItems.memo;
  const [c, x] = canvas2(256, (256 * M.d) / M.w);
  x.fillStyle = M.color;
  x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = M.line;
  x.lineWidth = 1.5;
  for (let y = 34; y < c.height - 8; y += 18) { x.beginPath(); x.moveTo(10, y); x.lineTo(c.width - 10, y); x.stroke(); }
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

/** 질감 다시 그리기 시간 누적(?debug 측정용): base = 결 바탕 준비, draw = 그 위 그림 */
export const ART_MS = { base: 0, draw: 0 };

export async function buildDesk(opts: { mobile: boolean; others: OtherProject[]; onChange?: () => void }) {
  const T = C.table;
  const topY = T.height;
  const scene = new Scene();
  const fog = new Color(C.room.fog.color);
  scene.background = fog; // 혹시 틈이 보여도 검정이 아니라 따뜻한 벽 계열
  scene.fog = new Fog(fog, C.room.fog.near, C.room.fog.far);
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

  // 나무: 상판 사진(가운데 cover 크롭), 다리·서랍·책장은 같은 사진의 다른 부분. 사진이 없으면 결 노이즈
  const photo = T.top.src ? await loadImage(T.top.src) : null;
  const woodC = (aspect: number, at: { cx: number; cy: number; scale: number }, rotate = false) => (photo ? coverCrop(photo, aspect, 1024, at, rotate) : woodCanvas(T.top.color, T.top.grain));
  const wood = (c: HTMLCanvasElement, color = '#ffffff') => new MeshStandardMaterial({ map: tex(c), color, roughness: 0.6, metalness: 0 });
  const topMat = wood(photo ? coverCrop(photo, T.w / T.d) : woodCanvas(T.top.color, T.top.grain));
  const legMat = wood(woodC((T.height - T.thick) / T.leg, { cx: 0.2, cy: 0.5, scale: 0.6 }, true));
  const D = T.drawers;
  const drawerMat = wood(woodC(D.frontW / D.frontH, { cx: 0.7, cy: 0.4, scale: 0.35 }), D.tint);
  const shelfBackMat = wood(woodC(1, { cx: 0.5, cy: 0.6, scale: 0.6 }), C.room.bookshelf.backTint); // 책장 안쪽 뒷판: 라이트 오크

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
  // 서랍: 상판 아래 앞쪽 상자(apron) + 앞판 2 + 둥근 손잡이
  const inner = T.w - 2 * (T.legInset + T.leg / 2);
  const apronFront = T.d / 2 - T.legInset + T.leg / 2;
  const apronY = topY - T.thick - D.apronH / 2;
  const apron = new Mesh(new BoxGeometry(inner, D.apronH, D.apronDepth), drawerMat);
  apron.position.set(0, apronY, apronFront - D.apronDepth / 2);
  apron.castShadow = apron.receiveShadow = true;
  scene.add(apron);
  const frontGeo = new RoundedBoxGeometry(D.frontW, D.frontH, D.frontT, 2, 0.003);
  const knobGeo = new SphereGeometry(D.knobR, 16, 12);
  const knobMat = new MeshStandardMaterial({ color: '#cbb89c', roughness: 0.4 });
  for (const x of D.xs) {
    const f = new Mesh(frontGeo, drawerMat);
    f.position.set(x, apronY, apronFront + D.frontT / 2);
    const k = new Mesh(knobGeo, knobMat);
    k.position.set(x, apronY, apronFront + D.frontT + D.knobR * 0.6);
    for (const o of [f, k]) { o.castShadow = o.receiveShadow = true; scene.add(o); }
  }

  const room = buildRoom(scene, tex, shelfBackMat, { mobile: opts.mobile, onChange: () => opts.onChange?.() });

  // 시트: 매우 얇은 분할 상자(약한 말림). 윗면(+y)에 canvas 질감(이미지 위쪽 = 먼 쪽 −z)
  const lay = sheetLayout();
  const ss = C.light.sheetShadow;
  const edgeMat = new MeshStandardMaterial({ color: '#ece6da', roughness: 0.9 });
  const targets: Target[] = [];
  const sheetTex = {} as Record<SheetId, Texture[]>;
  const texLong: Record<SheetId, number> = { paper: opts.mobile ? C.sheets.paperTex.mobile : C.sheets.paperTex.desktop, blueprint: 1024 }; // 질감 크기는 처음부터 고정(그림만 바꿔 올린다)
  // 결과 종이는 묶음(슬롯 0 = 맨 위, 슬롯은 자리가 고정): 쪽 순서는 윗면 재질(= 질감) 고리를 돌려 끼워 바꾼다(지오메트리 하나를 함께 쓴다)
  const ST = C.sheets.stack;
  const stackFaces: MeshStandardMaterial[] = [];
  const stack: { mesh: Mesh; x: number; y: number; z: number; rot: number }[] = [];
  const stackPos = { lift: 0, dz: 0, sy: 0, sz: 0, up: 0 }; // 호버 뜸, 전환 때 뒤로 빠짐, 넘김(슬롯 0: 위로 sy·뒤로 sz, 아래 장들: 한 슬롯 위 자리로 up 0..1)
  const placeStack = () => stack.forEach((s, i) => {
    const t = i ? stack[i - 1] : s; // 아래 장은 넘기는 동안 윗 슬롯 자리로 옮겨 간다(끝나면 슬롯 1의 장이 슬롯 0 자리에 정확히 놓여 HTML 종이와 겹친다)
    const k = i ? stackPos.up : 0;
    s.mesh.position.set(s.x + (t.x - s.x) * k, s.y + (t.y - s.y) * k + stackPos.lift + (i ? 0 : stackPos.sy), s.z + (t.z - s.z) * k - stackPos.dz + (i ? 0 : stackPos.sz));
    s.mesh.rotation.y = s.rot + (t.rot - s.rot) * k;
  });
  for (const id of ['paper', 'blueprint'] as const) {
    const cfg = C.sheets[id];
    const l = lay[id];
    const offs = id === 'paper' ? ST.off : [[0, 0, 0]];
    const geo = curledSheet(cfg.w, cfg.d);
    const baseY = topY + C.sheets.thick / 2 + 0.0004;
    sheetTex[id] = [];
    const meshes = offs.map(([dx, dz, deg], i) => {
      const map = tex(sheetCanvas(id, texLong[id]));
      sheetTex[id].push(map);
      const face = new MeshStandardMaterial({ map, roughness: id === 'paper' ? 0.9 : 0.8 });
      const m = new Mesh(geo, [edgeMat, edgeMat, face, edgeMat, edgeMat, edgeMat]);
      m.position.set(l.cx + dx, baseY + (offs.length - 1 - i) * ST.step, dz);
      m.rotation.y = (deg * Math.PI) / 180;
      scene.add(m);
      if (id === 'paper') { stackFaces.push(face); stack.push({ mesh: m, x: m.position.x, y: m.position.y, z: m.position.z, rot: m.rotation.y }); }
      return m;
    });
    const mesh = meshes[0];
    const shadow = contact(cfg.w, cfg.d, ss.opacity);
    shadow.position.set(l.cx + ss.offset[0], topY + 0.0002, ss.offset[1]);
    scene.add(shadow);
    const sx = shadow.scale.x;
    const sz = shadow.scale.y;
    const sm = shadow.material as MeshBasicMaterial;
    const y0 = mesh.position.y;
    targets.push({
      id,
      mesh,
      liftMs: C.lift.ms,
      lift(v) {
        if (id === 'paper') { stackPos.lift = v * C.lift.height; placeStack(); } else mesh.position.y = y0 + v * C.lift.height;
        const grow = 1 + v * C.lift.shadowGrow;
        shadow.scale.set(sx * grow, sz * grow, 1);
        sm.opacity = ss.opacity * (1 + v * C.lift.shadowGain);
      },
      anchor: () => new Vector3(mesh.position.x, mesh.position.y, mesh.position.z - cfg.d / 2),
      shift(dz) { if (id === 'paper') { stackPos.dz = dz; placeStack(); } else mesh.position.z = -dz; shadow.position.z = ss.offset[1] - dz; },
      hide(h) { for (const m of meshes) m.visible = !h; shadow.visible = !h; },
    });
  }

  // 책상 위 물건: 연필(육각 원기둥 + 심), 메모장(줄무늬)
  const P = C.deskItems.pencil;
  const pencil = new Group();
  const body = new Mesh(new CylinderGeometry(P.r, P.r, P.len * 0.88, 6), new MeshStandardMaterial({ color: P.color, roughness: 0.6 }));
  const tip = new Mesh(new ConeGeometry(P.r, P.len * 0.12, 6), new MeshStandardMaterial({ color: P.tip, roughness: 0.5 }));
  tip.position.y = P.len * 0.5;
  body.position.y = -P.len * 0.06;
  for (const o of [body, tip]) { o.castShadow = true; pencil.add(o); }
  pencil.rotation.set(0, (P.rotDeg * Math.PI) / 180, Math.PI / 2, 'YXZ');
  pencil.position.set(P.x, topY + P.r, P.z);
  scene.add(pencil);
  const M = C.deskItems.memo;
  const memo = new Group();
  const pad = new Mesh(new BoxGeometry(M.w, 0.003, M.d), [edgeMat, edgeMat, new MeshStandardMaterial({ map: tex(memoCanvas()), roughness: 0.9 }), edgeMat, edgeMat, edgeMat]);
  pad.position.y = 0.0015;
  pad.receiveShadow = true;
  const ms = contact(M.w, M.d, 0.25);
  ms.position.set(ss.offset[0], 0.0002, ss.offset[1]);
  memo.add(pad, ms);
  memo.position.set(M.x, topY, M.z);
  memo.rotation.y = (M.rotDeg * Math.PI) / 180;
  scene.add(memo);

  // 파일꽂이(다른 프로젝트 폴더)
  let rack = buildRack(scene, opts.others);
  targets.push(...rack.targets);

  // 조명: 창문 쪽(왼쪽 위 뒤) 키라이트(그림자: 책상·책장·의자·폴더 → 바닥·벽) + 따뜻한 환경광
  scene.add(new HemisphereLight(C.light.hemi.sky, C.light.hemi.ground, C.light.hemi.intensity));
  const key = new DirectionalLight(C.light.key.color, C.light.key.intensity);
  const [dx, dy, dz] = C.light.key.dir;
  const dl = Math.hypot(dx, dy, dz);
  key.position.set((dx / dl) * 6, topY + (dy / dl) * 6, (dz / dl) * 6);
  key.target.position.set(0.2, topY / 2, wallZ / 2 + 0.2);
  key.castShadow = true;
  const S = C.light.shadow;
  key.shadow.mapSize.set(opts.mobile ? S.mapMobile : S.map, opts.mobile ? S.mapMobile : S.map);
  key.shadow.radius = S.radius;
  key.shadow.bias = S.bias;
  Object.assign(key.shadow.camera, { left: -S.extent, right: S.extent, top: S.extent, bottom: -S.extent, near: 1, far: 14 });
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key, key.target);
  const wp = C.light.windowPatch;
  if (wp.on) {
    const n = 512;
    const padPx = 0.18 * n;
    const c = softShape(n, n, 0.08 * n, (x, o) => {
      x.beginPath();
      x.moveTo(o + padPx, padPx);
      x.lineTo(o + n - padPx, padPx);
      x.lineTo(o + n - padPx + wp.skew * padPx, n - padPx);
      x.lineTo(o + padPx + wp.skew * padPx * 1.6, n - padPx);
      x.closePath();
      x.fill();
    });
    const patch = new Mesh(new PlaneGeometry(wp.w, wp.h), new MeshBasicMaterial({ map: tex(c), color: wp.color, transparent: true, opacity: wp.opacity, blending: AdditiveBlending, depthWrite: false, fog: false }));
    patch.position.set(wp.x, wp.y, wallZ + 0.001);
    scene.add(patch);
  }

  // 비네트: 카메라 앞을 덮는 판(가운데 투명 → 가장자리 따뜻한 어둠, alpha 최대 vignette.max)
  const vg = C.room.vignette;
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

  // 소품(절차적 3D): 머그, 연필꽂이, 조명, 책 더미, 액자, 화분. hover·클릭 대상이 아니다
  const props = buildProps(scene, tex);

  return {
    scene,
    targets,
    get rack() { return rack; },
    room,
    /** 프로젝트 전환: 폴더 줄을 버리고 새 목록으로 다시 만든다(예전 x를 넘겨 slide 연출). targets 배열은 그 자리에서 바꾼다 */
    rebuildRack(next: OtherProject[]) {
      const prevX = rack.positions;
      for (const t of rack.targets) targets.splice(targets.indexOf(t), 1);
      rack.dispose();
      rack = buildRack(scene, next, prevX);
      targets.push(...rack.targets);
      return rack;
    },
    /** ?debug 확인용: 소품·폴더 밑면 y와 놓인 면의 차이(m). 폴더는 상판 기준 */
    grounding() {
      const out: Record<string, number> = {};
      for (const p of props) out[p.name] = new Box3().setFromObject(p.group).min.y - p.base;
      for (const t of rack.targets) {
        const b = new Box3(); // 보이는 부분만(피킹 상자 제외)
        for (const c of t.mesh.parent!.children) if (c !== t.mesh) b.expandByObject(c);
        out[t.id] = b.min.y - topY;
      }
      return out;
    },
    /**
     * 시트 질감 다시 그리기(프로젝트 그림: 청사진 칸·표제란, 종이 플레이스홀더): 결 바탕(고정 seed라 매번 같다) 위에 draw(ctx, 폭, 높이).
     * 텍스처 객체는 그대로 두고 그림만 바꿔 올린다(크기가 같아 GPU 텍스처도 재사용, 전환을 거듭해도 늘지 않는다). 올린 뒤 canvas는 비운다
     */
    setSheetArt(id: SheetId, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void, page = 0) {
      const t0 = performance.now();
      const c = sheetCanvas(id, texLong[id]);
      const t1 = performance.now();
      draw(c.getContext('2d')!, c.width, c.height);
      ART_MS.base += t1 - t0;
      ART_MS.draw += performance.now() - t1;
      const t = sheetTex[id][page];
      t.image = c;
      t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 0; };
      t.needsUpdate = true;
    },
    /**
     * 결과 종이 묶음. faces = 윗면 재질(질감) 수(쪽 수와 무관: 쪽이 몇이든 이 질감들을 돌려 쓴다, 질감 번호 = setSheetArt의 page).
     * rotate(base): 슬롯 i(0 = 맨 위)가 질감 (base + i) % faces를 쓴다(앞으로 넘기면 base + 1, 뒤로 넘기면 − 1. 재질만 돌려 끼운다).
     * slide(sy, sz, up): 맨 위 장은 위로 sy·뒤(−z)로 sz m, 아래 장들은 한 슬롯 위 자리로 up(0..1)만큼(넘김 연출, 0·0·0 = 제자리)
     */
    paper: {
      faces: stack.length,
      rotate(base: number) { const n = stack.length; stack.forEach((s, i) => { (s.mesh.material as Material[])[2] = stackFaces[(((base + i) % n) + n) % n]; }); },
      slide(sy: number, sz: number, up: number) { stackPos.sy = sy; stackPos.sz = -sz; stackPos.up = up; placeStack(); },
    },
    /** ?debug 확인용: 시트 질감과 같은 방식(결 바탕 + draw)으로 그린 canvas를 돌려준다(GPU에 올리지 않는다) */
    sheetPreview(id: SheetId, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) { const c = sheetCanvas(id, texLong[id]); draw(c.getContext('2d')!, c.width, c.height); return c; },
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
      room.dispose();
      key.shadow.map?.dispose();
    },
  };
}
