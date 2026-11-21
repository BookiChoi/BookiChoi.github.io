// 책상·책장 위 소품(절차적 3D, three): 머그, 연필꽂이(연필 InstancedMesh), 스탠드 조명(꺼짐), 책 더미, 액자, 화분(잎 InstancedMesh).
// 위치·높이는 desk.config.ts props(name으로 고른다). 전부 MeshStandardMaterial(방 조명을 받음), 그림자 만들고 받음.
// 각 소품은 원점 = 밑면 가운데로 만들고, 다 만든 뒤 경계 상자의 최저점을 놓이는 면(상판 또는 baseY)에 맞춘다(접지).
// hover·클릭 대상이 아니다(scene3d의 raycast 목록에 넣지 않는다)
import {
  Box3, BoxGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, BackSide, FrontSide, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh,
  MeshStandardMaterial, Object3D, PlaneGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3, type Scene, type Side, type Texture,
} from 'three';
import { DESK, type PropDef } from './desk.config';
import { canvas2, seeded } from './kit3d';

const C = DESK.desk3d;
const mat = (color: string, roughness = 0.7, side: Side = FrontSide) => new MeshStandardMaterial({ color, roughness, metalness: 0, side });

/** 얇은 벽 그릇(바닥 막힘): 바깥 반지름 r0(아래)→r1(위), 높이 h, 벽 두께 t */
function vessel(r0: number, r1: number, h: number, t: number, seg = 32): LatheGeometry {
  const pts = [new Vector2(0, 0), new Vector2(r0, 0), new Vector2(r1, h), new Vector2(r1 - t, h), new Vector2(r0 - t, t), new Vector2(0, t)];
  return new LatheGeometry(pts, seg);
}

/** 그림(흐린 언덕 그라데이션, 글자 없음) */
function hillCanvas(): HTMLCanvasElement {
  const [c, x] = canvas2(128, 160);
  const g = x.createLinearGradient(0, 0, 0, 160);
  g.addColorStop(0, '#e9e4da');
  g.addColorStop(1, '#cfc2ac');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 160);
  for (const [y, col] of [[70, 'rgba(160,140,115,0.35)'], [95, 'rgba(140,120,95,0.4)'], [120, 'rgba(120,100,80,0.45)']] as const) {
    x.fillStyle = col;
    x.beginPath();
    x.moveTo(0, 160);
    for (let px = 0; px <= 128; px += 8) x.lineTo(px, y + Math.sin(px * 0.05 + y) * 10);
    x.lineTo(128, 160);
    x.fill();
  }
  return c;
}

const up = new Vector3(0, 1, 0);
/** 바닥 점 b에서 방향 dir로 길이 len인 막대의 가운데·회전(원기둥은 y축) */
const along = (b: Vector3, dir: Vector3, len: number, at = 0.5) => ({ p: b.clone().addScaledVector(dir, len * at), q: new Quaternion().setFromUnitVectors(up, dir) });

export function buildProps(scene: Scene, tex: (c: HTMLCanvasElement) => Texture) {
  const S = C.room.bookshelf;
  const m = {
    cream: mat('#efe6d6', 0.5),
    cup: mat('#cfc5b3', 0.6),
    lamp: mat('#a39b90', 0.75),
    lampIn: mat('#f1ece2', 0.6, BackSide),
    pot: mat('#f4f1ec', 0.45),
    soil: mat('#5a4636', 0.95),
    wood: mat('#b08a63', 0.6),
    white: mat('#f6f3ee', 0.8),
    pages: mat('#efe8da', 0.9),
    tip: mat('#e3c9a1', 0.7),
    covers: S.colors.map((c) => mat(c, 0.85)),
  };
  const rand = seeded(17);
  const built: { name: string; group: Group; base: number }[] = [];

  const makers: Record<string, (H: number) => Object3D[]> = {
    mug(H) {
      const r = H * 0.45;
      const body = new Mesh(vessel(r, r, H, 0.0035), m.cream);
      const handle = new Mesh(new TorusGeometry(H * 0.27, H * 0.065, 10, 24, Math.PI), m.cream);
      handle.rotation.z = -Math.PI / 2;
      handle.position.set(r - 0.002, H * 0.52, 0);
      return [body, handle];
    },
    'pencil-cup'(H) {
      const r = H * 0.35;
      const cup = new Mesh(vessel(r, r, H, 0.003), m.cup);
      // 연필 9자루: 컵 바닥 근처에서 3~10° 기울어 위로. 몸통(육각 원기둥)과 깎은 끝(원뿔)을 각각 InstancedMesh 하나로
      const n = 9;
      const palette = ['#e2b04a', '#3d6fa3', '#c95a4f', '#5f8f5b', '#34343a'];
      const body = new InstancedMesh(new CylinderGeometry(0.0035, 0.0035, 1, 6), mat('#ffffff', 0.6), n);
      const tips = new InstancedMesh(new ConeGeometry(0.0035, 1, 6), m.tip, n);
      const mx = new Matrix4();
      const col = new Color();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rand() * 0.6;
        const rr = r * 0.55 * Math.sqrt(rand());
        const tilt = ((3 + rand() * 7) * Math.PI) / 180;
        const dir = new Vector3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)).normalize();
        const len = 0.17 + rand() * 0.03;
        const b = new Vector3(Math.cos(a) * rr, 0.004, Math.sin(a) * rr);
        const bl = len * 0.9;
        const s = along(b, dir, bl);
        body.setMatrixAt(i, mx.compose(s.p, s.q, new Vector3(1, bl, 1)));
        body.setColorAt(i, col.set(palette[i % palette.length]));
        const tp = along(b.clone().addScaledVector(dir, bl), dir, len - bl);
        tips.setMatrixAt(i, mx.compose(tp.p, tp.q, new Vector3(1, len - bl, 1)));
      }
      return [cup, body, tips];
    },
    lamp(H) {
      const k = H / 0.38;
      const base = new Mesh(new CylinderGeometry(0.065 * k, 0.07 * k, 0.016 * k, 32), m.lamp);
      base.position.y = 0.008 * k;
      // 관 2마디: 베이스 → 관절(뒤로 조금) → 갓 쪽(앞으로)
      const j0 = new Vector3(0, 0.016 * k, -0.02 * k);
      const j1 = new Vector3(0, 0.25 * k, -0.07 * k);
      const j2 = new Vector3(0, 0.335 * k, 0.07 * k);
      const tube = new CylinderGeometry(0.0055 * k, 0.0055 * k, 1, 12);
      const seg = (a: Vector3, b: Vector3) => {
        const d = b.clone().sub(a);
        const s = along(a, d.clone().normalize(), d.length());
        const o = new Mesh(tube, m.lamp);
        o.position.copy(s.p);
        o.quaternion.copy(s.q);
        o.scale.y = d.length();
        return o;
      };
      const joint = new Mesh(new SphereGeometry(0.011 * k, 16, 12), m.lamp);
      joint.position.copy(j1);
      // 열린 원뿔 갓: 넓은 입구가 앞아래(책상 쪽)를 향하게 45°, 바깥은 웜그레이, 안쪽은 밝게(BackSide). 좁은 위 끝은 마개로 막는다
      const shadeGeo = new CylinderGeometry(0.022 * k, 0.065 * k, 0.1 * k, 32, 1, true);
      const cap = new Mesh(new CylinderGeometry(0.022 * k, 0.022 * k, 0.004 * k, 32), m.lamp);
      cap.position.y = 0.05 * k;
      const shade = new Group();
      shade.add(new Mesh(shadeGeo, m.lamp), new Mesh(shadeGeo, m.lampIn), cap);
      shade.position.copy(j2).add(new Vector3(0, -0.02 * k, 0.035 * k));
      shade.rotation.x = -Math.PI / 4;
      return [base, seg(j0, j1), seg(j1, j2), joint, shade];
    },
    books(H) {
      // 책 4권을 조금씩 어긋나게 쌓는다(표지 색 + 안쪽 책장 면, 글자 없음)
      const out: Object3D[] = [];
      let y = 0;
      for (let i = 0; i < 4; i++) {
        const h = (H / 4) * (0.85 + rand() * 0.3);
        const w = 0.15 + rand() * 0.06;
        const d = 0.11 + rand() * 0.04;
        const b = new Group();
        const cover = new Mesh(new BoxGeometry(w, h, d), m.covers[Math.floor(rand() * m.covers.length)]);
        const pages = new Mesh(new BoxGeometry(w - 0.004, h - 0.004, d + 0.0005), m.pages);
        pages.position.x = 0.0025;
        pages.scale.x = 0.99;
        b.add(cover, pages);
        b.position.set((rand() - 0.5) * 0.02, y + h / 2, (rand() - 0.5) * 0.02);
        b.rotation.y = (rand() - 0.5) * 0.2;
        out.push(b);
        y += h;
      }
      return out;
    },
    frame(H) {
      // 나무틀(상자 4) + 흰 매트 + 그림 면 + 뒤 받침대. 뒤로 12° 기울임(앞 아래 모서리 축)
      const W = H * 0.72;
      const f = 0.012;
      const d = 0.012;
      const box = (w: number, h: number, x: number, y: number) => { const o = new Mesh(new BoxGeometry(w, h, d), m.wood); o.position.set(x, y, 0); return o; };
      const g = new Group();
      g.add(box(W, f, 0, f / 2), box(W, f, 0, H - f / 2), box(f, H, -W / 2 + f / 2, H / 2), box(f, H, W / 2 - f / 2, H / 2));
      const matte = new Mesh(new PlaneGeometry(W - 2 * f, H - 2 * f), m.white);
      matte.position.set(0, H / 2, d / 2 - 0.002);
      const pic = new Mesh(new PlaneGeometry(W - 2 * f - 0.03, H - 2 * f - 0.04), new MeshStandardMaterial({ map: tex(hillCanvas()), roughness: 0.8 }));
      pic.position.set(0, H / 2 + 0.004, d / 2 - 0.0015);
      const back = new Mesh(new PlaneGeometry(W - 2 * f, H - 2 * f), m.wood);
      back.position.set(0, H / 2, -d / 2 + 0.002);
      back.rotation.y = Math.PI;
      g.add(matte, pic, back);
      g.position.z = d / 2;
      g.rotation.x = (-12 * Math.PI) / 180;
      const lean = new Group();
      lean.add(g);
      // 받침대: 틀 뒤 높이 0.55H 지점에서 상판까지
      const top = new Vector3(0, H * 0.55, -d / 2).applyEuler(g.rotation);
      const foot = new Vector3(0, 0, top.z - H * 0.35);
      const leg = foot.clone().sub(top);
      const s = along(top, leg.clone().normalize(), leg.length());
      const stand = new Mesh(new BoxGeometry(0.03, 1, 0.004), m.wood);
      stand.position.copy(s.p);
      stand.quaternion.copy(s.q);
      stand.scale.y = leg.length();
      lean.add(stand);
      return [lean];
    },
    plant(H) {
      const ph = H * 0.55;
      const pot = new Mesh(vessel(0.042, 0.055, ph, 0.004), m.pot);
      const soil = new Mesh(new CylinderGeometry(0.049, 0.049, 0.004, 24), m.soil);
      soil.position.y = ph - 0.012;
      // 잎 9장: 납작한 긴 원뿔을 흙 가운데에서 바깥으로 벌린다(세이지 3톤)
      const n = 9;
      const leaves = new InstancedMesh(new ConeGeometry(0.012, 1, 8).translate(0, 0.5, 0), mat('#ffffff', 0.7, DoubleSide), n);
      const tones = ['#8fa58a', '#a7b8a0', '#7a9177'];
      const mx = new Matrix4();
      const col = new Color();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rand() * 0.4;
        const tilt = ((20 + rand() * 25) * Math.PI) / 180;
        const dir = new Vector3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)).normalize();
        const len = (H - ph) * (1 + rand() * 0.6) + 0.02;
        const q = new Quaternion().setFromUnitVectors(up, dir);
        q.multiply(new Quaternion().setFromAxisAngle(up, rand() * Math.PI));
        leaves.setMatrixAt(i, mx.compose(new Vector3(0, ph - 0.012, 0), q, new Vector3(1, len, 0.35)));
        leaves.setColorAt(i, col.set(tones[i % 3]));
      }
      return [pot, soil, leaves];
    },
  };

  for (const p of C.props as readonly PropDef[]) {
    const make = makers[p.name];
    if (!make) continue;
    const g = new Group();
    for (const o of make(p.heightM ?? 0.1)) g.add(o);
    g.traverse((o) => { if (o instanceof Mesh) o.castShadow = o.receiveShadow = true; });
    const base = p.baseY ?? C.table.height;
    g.position.set(p.x, base, p.z);
    g.rotation.y = (p.rotationDeg * Math.PI) / 180;
    // 접지: 경계 상자 최저점을 놓이는 면에 맞춘다(기울인 액자 받침대 등 원점보다 아래로 내려간 부분까지)
    g.updateMatrixWorld(true);
    g.position.y += base - new Box3().setFromObject(g).min.y;
    scene.add(g);
    built.push({ name: p.name, group: g, base });
  }
  return built;
}
