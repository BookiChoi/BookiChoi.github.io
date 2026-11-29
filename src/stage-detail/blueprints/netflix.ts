// Netflix 청사진: 4열 × 2줄, 읽는 순서 윗줄 02 → 03 → 04 → 05, 아랫줄 06 → 09 → 09(이어서) → 표제란.
// 칸 폭은 같다(모바일 390px 폭에서 칸 하나가 화면 폭에 맞을 때 본문이 읽히는 크기). 09는 길어서 두 칸으로 나눈다.
// 글은 페이지 챕터(src/content/projects/netflix/{en,ko}.md)를 그대로 읽는다. 글을 고치면 ?debug의 __desk3d.bpCheck()로 넘침을 확인한다
import type { BpLayout } from './index';

const X = [50, 280.5, 511, 741.5]; // 열 왼쪽(폭 208.5, 간격 22)
const Y = [50, 364.5]; // 줄 위(높이 292.5, 간격 22)
const W = 208.5;
const H = 292.5;
const at = (col: number, row: number) => ({ x: X[col], y: Y[row], w: W, h: H });

// 글자는 언어마다 하나(모든 칸 같은 크기, 가장 빡빡한 칸 기준: en 06, ko 05). 짧은 칸은 아래가 비어도 된다
const layout = (font: number, split09: number): BpLayout => ({
  cells: [
    { num: '02', ...at(0, 0), font },
    { num: '03', ...at(1, 0), font },
    { num: '04', ...at(2, 0), font },
    { num: '05', ...at(3, 0), font },
    { num: '06', ...at(0, 1), font },
    { num: '09', ...at(1, 1), font },
    { num: '09', ...at(2, 1), font },
  ],
  title: { ...at(3, 1) },
  split: { '09': split09 },
});

export const netflix: { en: BpLayout; ko: BpLayout } = {
  en: layout(7, 4),
  ko: layout(7.5, 4),
};
