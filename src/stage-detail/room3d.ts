// 방(three): 뒤 벽 + 걸레받이 + 나무 마루, 뒤 벽 왼쪽 창문(흰 프레임 + 하늘 그라데이션 유리), 오른쪽 책장(프레임 병합 1메시 + 뒷판 + 책 InstancedMesh 1개),
// 앞쪽 의자(뒤에서 보임), 창밖 풍경(포털 셰이더, 헤이즈), 벽 그림 3점(컷아웃 + 흐린 그림자 판). 책장 프레임은 오프화이트 도장, 안쪽 뒷판만 라이트 오크. 벽·걸레받이·창문은 그림자를 받기만 한다(castShadow false: 창문 쪽 키라이트가 벽에 막히지 않게)
import {
  BoxGeometry, ClampToEdgeWrapping, Color, CylinderGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion,
  ShaderMaterial, SRGBColorSpace, Texture, Vector2, Vector3, type BufferGeometry, type Material, type PerspectiveCamera, type Scene,
} from 'three';
import { blurRect } from '../stage/covers';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DESK } from './desk.config';
import { canvas2, loadImage, seeded } from './kit3d';
import { wallZ } from './rig';

const C = DESK.desk3d;
const R = C.room;

/** 상자 여러 개(가운데, 크기)를 한 지오메트리로 */
const boxes = (list: [number, number, number, number, number, number][]): BufferGeometry =>
  mergeGeometries(list.map(([x, y, z, w, h, d]) => new BoxGeometry(w, h, d).translate(x, y, z)), false)!;

/** 나무 마루(반복): 판 줄 rows개, 판마다 색 차이 + 결, 엇갈린 이음. 가로 끝이 이어지게 그린다 */
function floorCanvas(): HTMLCanvasElement {
  const F = R.floor;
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

/** 창문 유리: 위에서 아래로 하늘 그라데이션(글자·로고 없음) */
function skyCanvas(): HTMLCanvasElement {
  const [c, x] = canvas2(64, 256);
  const g = x.createLinearGradient(0, 0, 0, 256);
  R.window.sky.forEach((col, i) => g.addColorStop(i / (R.window.sky.length - 1), col));
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 256);
  return c;
}

export function buildRoom(scene: Scene, tex: (c: HTMLCanvasElement, o?: { repeat?: number }) => Texture, wood: Material, opts: { mobile: boolean; onChange: () => void }) {
  const images: Texture[] = []; // 이미지 텍스처(dispose용)
  /** 이미지 → 텍스처(뒤에서 불러온다. 실패하면 null, 출력 없음) */
  const imageTexture = async (src: string) => {
    try {
      const t = new Texture(await loadImage(src));
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      images.push(t);
      return t;
    } catch {
      return null;
    }
  };
  // 벽·걸레받이·마루
  const plaster = tex(plasterCanvas(R.wall.color), { repeat: 6 });
  const wall = new Mesh(new PlaneGeometry(R.wall.w, R.wall.h), new MeshStandardMaterial({ map: plaster, roughness: 0.95, emissive: '#ffffff', emissiveMap: plaster, emissiveIntensity: R.wall.glow }));
  wall.position.set(0, R.wall.h / 2, wallZ);
  wall.receiveShadow = true;
  const board = new Mesh(new BoxGeometry(R.wall.w, R.baseboard.h, R.baseboard.thick), new MeshStandardMaterial({ color: R.baseboard.color, roughness: 0.7 }));
  board.position.set(0, R.baseboard.h / 2, wallZ + R.baseboard.thick / 2);
  board.receiveShadow = true;
  const floor = new Mesh(new PlaneGeometry(R.floor.size, R.floor.size), new MeshStandardMaterial({ map: tex(floorCanvas(), { repeat: R.floor.size / R.floor.texM }), roughness: 0.75 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(wall, board, floor);

  // 창문: 프레임(바깥 4변 + 가운데 십자) + 창턱을 한 메시로, 유리는 빛 계산 없는 하늘 판
  const W = R.window;
  const cy = W.bottom + W.h / 2;
  const fz = wallZ + W.depth / 2;
  const f = W.frame;
  const frame = new Mesh(
    boxes([
      [W.cx, W.bottom + W.h - f / 2, fz, W.w, f, W.depth],
      [W.cx, W.bottom + f / 2, fz, W.w, f, W.depth],
      [W.cx - W.w / 2 + f / 2, cy, fz, f, W.h, W.depth],
      [W.cx + W.w / 2 - f / 2, cy, fz, f, W.h, W.depth],
      [W.cx, cy, fz, f * 0.5, W.h - 2 * f, W.depth * 0.8],
      [W.cx, cy + W.h * 0.12, fz, W.w - 2 * f, f * 0.5, W.depth * 0.8],
      [W.cx, W.bottom - 0.012, wallZ + W.depth * 0.9, W.w + 0.08, 0.024, W.depth * 1.8], // 창턱
    ]),
    new MeshStandardMaterial({ color: W.color, roughness: 0.5 }),
  );
  frame.receiveShadow = true;
  const glass = new Mesh(new PlaneGeometry(W.w - 2 * f, W.h - 2 * f), new MeshBasicMaterial({ map: tex(skyCanvas()), fog: false }));
  glass.position.set(W.cx, cy, wallZ + 0.004);
  scene.add(frame, glass);

  // 창밖 풍경("포털"): 유리 앞 판의 셰이더가 카메라 → 유리 위 점 시선을 유리 뒤 distanceM의 가상 평면(폭 widthM, 이미지 비율)과 만나게 해 uv를 얻는다.
  // 그래서 카메라가 옆으로 가면 풍경이 창틀에 대해 밀리고, 가까이 가면 더 넓게 보인다. 카메라 위치는 three 기본 uniform(cameraPosition)이라 갱신 코드가 없다.
  // 로드 전·실패 시에는 그라데이션 유리, 로드되면 uOpacity 크로스페이드. 이미지 밖(uv가 0..1을 넘음)은 가장자리 줄을 넘은 만큼 넓게 흐려
  // 늘어난 줄무늬 대신 하늘·땅 색이 번져 이어진다(보통 동선의 포즈에서는 이미지 밖이 보이지 않게 widthM·distanceM을 정했다)
  const V = W.view;
  const glassW = W.w - 2 * f;
  const glassH = W.h - 2 * f;
  const viewZ = wallZ + 0.0045;
  const viewMat = new ShaderMaterial({
    uniforms: {
      uMap: { value: null },
      uOpacity: { value: 0 },
      uCenter: { value: new Vector3(W.cx, cy, viewZ) },
      uDist: { value: V.distanceM },
      uSize: { value: new Vector2(V.widthM, V.widthM) },
      uSoft: { value: V.edgeSoft },
    },
    vertexShader: `varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `uniform sampler2D uMap;
uniform float uOpacity, uDist, uSoft;
uniform vec3 uCenter;
uniform vec2 uSize;
varying vec3 vWorld;
void main() {
  vec3 d = vWorld - cameraPosition;
  float t = (uCenter.z - uDist - cameraPosition.z) / d.z; // 유리 뒤 가상 평면(z = 유리 − D)까지
  vec2 uv = (cameraPosition.xy + d.xy * t - uCenter.xy) / uSize + 0.5;
  float ox = max(-uv.x, uv.x - 1.0);
  float oy = max(-uv.y, uv.y - 1.0);
  vec2 cu = clamp(uv, 0.0, 1.0);
  // 이미지 밖: 가장자리 줄을 그대로 늘리면 줄무늬가 되므로, 넘은 쪽과 수직 방향으로 넘은 만큼 넓게 9탭 평균(하늘·땅 색이 번져 이어진다)
  vec2 ax = ox > oy ? vec2(0.0, 1.0) : vec2(1.0, 0.0);
  float r = 0.3 * smoothstep(0.0, uSoft, max(ox, oy));
  vec3 c = vec3(0.0);
  for (int i = -4; i <= 4; i++) c += texture2D(uMap, clamp(cu + ax * (float(i) * r / 4.0), 0.0, 1.0)).rgb;
  c /= 9.0;
  gl_FragColor = vec4(c, uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    transparent: true,
  });
  const view = new Mesh(new PlaneGeometry(glassW, glassH), viewMat);
  view.position.set(W.cx, cy, viewZ);
  view.visible = false;
  const haze = new Mesh(new PlaneGeometry(glassW, glassH), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: V.haze, fog: false, depthWrite: false }));
  haze.position.set(W.cx, cy, wallZ + 0.005);
  haze.visible = V.haze > 0;
  scene.add(view, haze);
  let viewFade: { t0: number } | null = null;
  let viewAspect = 1;
  void imageTexture(opts.mobile ? V.srcMobile : V.src).then((t) => {
    if (!t) return;
    const img = t.image as HTMLImageElement;
    viewAspect = img.naturalWidth / img.naturalHeight;
    t.wrapS = t.wrapT = ClampToEdgeWrapping;
    const u = viewMat.uniforms;
    u.uMap.value = t;
    u.uSize.value.set(V.widthM, V.widthM / viewAspect);
    view.visible = true;
    viewFade = { t0: performance.now() };
    opts.onChange();
  });

  // 벽 그림: 두께 있는 상자(뒤면이 벽, 옆면 = 액자 틀 색, 사진 실루엣보다 inset 안쪽) + 앞면 바로 앞 사진 컷아웃 + 벽의 흐린 그림자 판.
  // 상자는 그림자를 만들지도 받지도 않는다(벽 그림자 규칙과 같이 그림자는 판으로)
  const A = R.art;
  const shadowTex = tex(blurRect(0.2));
  const arts: { mesh: Mesh; box: Mesh; basic: MeshBasicMaterial; std: MeshStandardMaterial; flatZ: number; z: number }[] = [];
  for (const it of A.items) {
    void imageTexture(it.src).then((t) => {
      if (!t) return;
      const img = t.image as HTMLImageElement;
      const h = (it.widthM * img.naturalHeight) / img.naturalWidth;
      const box = new Mesh(new BoxGeometry(it.widthM - 2 * A.inset, h - 2 * A.inset, it.depthM), new MeshStandardMaterial({ color: it.sideColor, roughness: 0.6 }));
      box.position.set(it.x, it.y, wallZ + it.depthM / 2);
      const k = A.basicColor;
      const basic = new MeshBasicMaterial({ map: t, color: new Color(k, k, k), alphaTest: 0.5 });
      const std = new MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.75 });
      const mesh = new Mesh(new PlaneGeometry(it.widthM, h), A.material === 'basic' ? basic : std);
      const z = wallZ + it.depthM + A.front;
      mesh.position.set(it.x, it.y, z);
      const S = A.shadow;
      const g = 1 / (1 - 2 * 0.2); // blurRect(0.2)의 불투명한 가운데가 액자 크기와 같게
      const grow = S.grow + it.depthM * S.depthGrow;
      const shift = 1 + (it.depthM * S.depthShift) / Math.hypot(S.dx, S.dy);
      const sh = new Mesh(new PlaneGeometry((it.widthM + grow) * g, (h + grow) * g), new MeshBasicMaterial({ map: shadowTex, color: 0x000000, transparent: true, opacity: S.opacity, depthWrite: false }));
      sh.position.set(it.x + S.dx * shift, it.y + S.dy * shift, wallZ + 0.001);
      scene.add(sh, box, mesh);
      arts.push({ mesh, box, basic, std, flatZ: wallZ + 0.015, z });
      opts.onChange();
    });
  }

  /** ?debug 확인용: 지금 카메라에서 유리(화면 안 부분) 위 40×50 격자점 중 이미지 밖(uv가 0..1 밖)인 비율. 셰이더와 같은 식. 유리가 화면에 없으면 null */
  const viewOutside = (camera: PerspectiveCamera) => {
    const u = viewMat.uniforms;
    const cam = camera.position;
    let all = 0;
    let out = 0;
    const r = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }; // 보이는 유리가 덮는 uv 범위
    const p = new Vector3();
    for (let j = 0; j < 50; j++) for (let i = 0; i < 40; i++) {
      p.set(W.cx - glassW / 2 + ((i + 0.5) * glassW) / 40, cy - glassH / 2 + ((j + 0.5) * glassH) / 50, viewZ);
      const n = p.clone().project(camera);
      if (Math.abs(n.x) > 1 || Math.abs(n.y) > 1 || n.z > 1) continue;
      all++;
      const t = (viewZ - u.uDist.value - cam.z) / (p.z - cam.z);
      const ux = (cam.x + (p.x - cam.x) * t - W.cx) / u.uSize.value.x + 0.5;
      const uy = (cam.y + (p.y - cam.y) * t - cy) / u.uSize.value.y + 0.5;
      if (ux < 0 || ux > 1 || uy < 0 || uy > 1) out++;
      r.x0 = Math.min(r.x0, ux); r.x1 = Math.max(r.x1, ux); r.y0 = Math.min(r.y0, uy); r.y1 = Math.max(r.y1, uy);
    }
    const f = (v: number) => +v.toFixed(3);
    return all ? { outside: f(out / all), visiblePts: all, uv: [f(r.x0), f(r.x1), f(r.y0), f(r.y1)] } : null;
  };
  /** 창밖 크로스페이드 진행(진행 중이면 true = 렌더 계속) */
  const tick = (now: number) => {
    if (!viewFade) return false;
    const u = Math.min(1, (now - viewFade.t0) / V.fadeMs);
    viewMat.uniforms.uOpacity.value = u;
    if (u >= 1) { viewFade = null; glass.visible = false; return false; } // 다 보이면 그라데이션 판은 끈다
    return true;
  };

  // 책장: 옆판·칸막이·선반·뒤판을 병합(1메시), 책은 InstancedMesh 1개(인스턴스별 색)
  const B = R.bookshelf;
  const t = B.board;
  const bz = wallZ + 0.005 + B.d / 2;
  const x1 = B.x0 + B.w;
  const parts: [number, number, number, number, number, number][] = [];
  for (let i = 0; i <= B.cols; i++) parts.push([B.x0 + t / 2 + (i * (B.w - t)) / B.cols, B.h / 2, bz, t, B.h, B.d]);
  for (let j = 0; j <= B.rows; j++) parts.push([(B.x0 + x1) / 2, t / 2 + (j * (B.h - t)) / B.rows, bz, B.w, t, B.d]);
  const shelf = new Mesh(boxes(parts), new MeshStandardMaterial({ color: B.paint, roughness: 0.7 })); // 프레임: 오프화이트 도장
  shelf.castShadow = shelf.receiveShadow = true;
  const backPanel = new Mesh(new BoxGeometry(B.w - 2 * t, B.h - 2 * t, 0.006), wood); // 안쪽 뒷판: 라이트 오크
  backPanel.position.set((B.x0 + x1) / 2, B.h / 2, wallZ + 0.008);
  backPanel.receiveShadow = true;
  scene.add(shelf, backPanel);

  const rand = seeded(B.seed);
  const cellW = (B.w - t) / B.cols - t;
  const cellH = (B.h - t) / B.rows - t;
  const cells = Array.from({ length: B.cols * B.rows }, (_, i) => i).sort(() => rand() - 0.5).slice(0, B.filled);
  const books: { p: Vector3; s: Vector3; color: string }[] = [];
  for (const k of cells) {
    const cx0 = B.x0 + t + (k % B.cols) * (cellW + t);
    const cy0 = t + Math.floor(k / B.cols) * (cellH + t);
    const fill = cellW * (0.45 + rand() * 0.45);
    for (let x = 0.01; x < fill; ) {
      const w = 0.018 + rand() * 0.027;
      const h = Math.min(cellH - 0.02, 0.2 + rand() * 0.12);
      const d = 0.16 + rand() * 0.06;
      books.push({ p: new Vector3(cx0 + x + w / 2, cy0 + h / 2, bz + B.d / 2 - 0.02 - d / 2), s: new Vector3(w, h, d), color: B.colors[Math.floor(rand() * B.colors.length)] });
      x += w + 0.002;
    }
  }
  if (books.length) {
    const im = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ roughness: 0.85 }), books.length);
    const m = new Matrix4();
    const q = new Quaternion();
    const col = new Color();
    books.forEach((b, i) => {
      im.setMatrixAt(i, m.compose(b.p, q, b.s));
      im.setColorAt(i, col.set(b.color));
    });
    im.castShadow = im.receiveShadow = true;
    scene.add(im);
  }

  // 의자(뒤에서 보임): 좌판 + 등받이(카메라 쪽) + 등받이 기둥 2 + 다리 4. 다리·기둥 지오메트리 하나를 같이 쓴다
  const H = R.chair;
  const fabric = new MeshStandardMaterial({ color: H.fabric, roughness: 0.9 });
  const metal = new MeshStandardMaterial({ color: H.legColor, roughness: 0.5 });
  const seat = new Mesh(new RoundedBoxGeometry(H.seat, H.seatT, H.seat, 2, 0.012), fabric);
  seat.position.set(H.x, H.seatY, H.seatZ);
  const backY = H.seatY + H.seatT / 2 + 0.06 + H.backH / 2;
  const backZ = H.seatZ + H.seat / 2 - H.backT / 2;
  const back = new Mesh(new RoundedBoxGeometry(H.seat, H.backH, H.backT, 2, 0.012), fabric);
  back.position.set(H.x, backY, backZ);
  const legH = H.seatY - H.seatT / 2;
  const legGeo = new CylinderGeometry(H.legR, H.legR, 1, 8);
  const rods: Mesh[] = [];
  const inset = 0.03;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new Mesh(legGeo, metal);
      leg.scale.y = legH;
      leg.position.set(H.x + sx * (H.seat / 2 - inset), legH / 2, H.seatZ + sz * (H.seat / 2 - inset));
      rods.push(leg);
    }
    const post = new Mesh(legGeo, metal);
    const ph = backY - H.backH / 2 - (H.seatY + H.seatT / 2);
    post.scale.y = ph + 0.02;
    post.position.set(H.x + sx * (H.seat / 2 - inset), H.seatY + H.seatT / 2 + ph / 2, backZ);
    rods.push(post);
  }
  for (const o of [seat, back, ...rods]) { o.castShadow = o.receiveShadow = true; scene.add(o); }

  return {
    tick,
    viewOutside,
    /** ?debug 비교용: 가상 평면 거리·폭(m) */
    setView(o: { distanceM?: number; widthM?: number }) {
      const u = viewMat.uniforms;
      if (o.distanceM !== undefined) u.uDist.value = o.distanceM;
      if (o.widthM !== undefined) u.uSize.value.set(o.widthM, o.widthM / viewAspect);
    },
    /** ?debug 비교용 */
    setArtMaterial(kind: 'basic' | 'standard') { for (const a of arts) a.mesh.material = kind === 'basic' ? a.basic : a.std; },
    /** M1g처럼 평면 판(상자 숨김, 사진은 벽 + 1.5 cm) — 전·후 비교 캡처용 */
    setArtFlat(flat: boolean) { for (const a of arts) { a.box.visible = !flat; a.mesh.position.z = flat ? a.flatZ : a.z; } },
    setHaze(v: number) { (haze.material as MeshBasicMaterial).opacity = v; haze.visible = v > 0; },
    dispose() { for (const t of images) t.dispose(); for (const a of arts) { a.basic.dispose(); a.std.dispose(); } },
  };
}
