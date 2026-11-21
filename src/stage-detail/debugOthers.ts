// ?debug&others=N 전용(scene3d가 이 조건에서만 dynamic import): 파일꽂이 레이아웃 확인용 가짜 프로젝트 목록.
// N이 실제보다 작으면 실제 목록을 자르고, 크면 demo-k(제목 "Demo k", hue k × 37)를 붙인다. 프로덕션 화면에서는 불리지 않는다
import type { OtherProject } from './rack3d';

export function fakeOthers(real: OtherProject[], n: number, lang: string): OtherProject[] {
  const k = Math.max(0, Math.floor(n) || 0);
  const out = real.slice(0, k);
  for (let i = out.length + 1; out.length < k; i++) out.push({ slug: `demo-${i}`, title: `Demo ${i}`, hue: (i * 37) % 360, href: `/${lang}/projects/demo-${i}/` });
  return out;
}
