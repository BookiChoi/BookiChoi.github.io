// Netflix 결과 종이의 그림. 숫자는 src/data/netflix/*.csv(청사진과 같은 집계값, blueprints/netflix/data.ts가 읽는다)와 본문(en.md·ko.md)에서만 온다.
// 그림 안 라벨(새 문구)은 이 파일의 T에 영·한으로 둔다. 본문보다 넓게 읽히는 말을 쓰지 않는다(첫 번째 검정의 값에는 그 이름을 붙인다)
import checkCsv from '../../data/netflix/check_matrix.csv?raw';
import { GROUPS, SCIFI, pp } from '../blueprints/netflix/data';
import type { Region } from '../paperText';
import type { Lang, PaperFigure } from './index';

const MARK = '#E27F78'; // 강조색(도형만): netflix 표지 카드의 마크 색과 같다(coverArt)
const T = {
  /** 타일을 누르면 보이는 값의 이름: 본문 07장 "In the first check its weakest step moved 0.49 pp" / "첫 번째 검정에서 가장 약한 전환이 0.49pp" */
  weakest: { en: 'Weakest step, first check', ko: '가장 약한 전환, 첫 번째 검정' },
  unit: { en: 'pp', ko: 'pp' },
};
/** 그룹 → 첫 번째 검정(c1)의 margin(pp) = 가장 약한 전환이 움직인 크기(음수 = 반대 방향). check_matrix.csv의 c1 행(그룹마다 하나) */
const C1: Record<string, number> = Object.fromEntries(checkCsv.trim().split(/\r?\n/).slice(1).map((l) => l.split(',')).filter((r) => r[2] === 'c1').map((r) => [r[0], Number(r[3])]));
if (import.meta.env.DEV) console.assert(GROUPS.every((g) => g in C1) && pp(C1[SCIFI]) === '0.49', 'netflix figures: c1 값이 본문과 다름', C1);

const line = (g: string, lang: Lang) => `${g}: ${T.weakest[lang]} ${pp(C1[g])} ${T.unit[lang]}`;

/** 그룹 타일 7개(하나 선택): 선택한 그룹의 첫 번째 검정 값을 아래 한 줄로. 1단계 시연용 배치(01장 전체 디자인은 3단계) */
const tiles: PaperFigure = {
  id: 'tiles',
  chapter: '01',
  at: 'end',
  init: { group: SCIFI },
  height: (_w, em) => 2 * 3.4 * em + 2.2 * em,
  draw({ k, x, y, w, em, lang, state }) {
    const cols = 4; // 두 줄(4 + 3)
    const gap = 0.3 * em;
    const tw = (w - gap * (cols - 1)) / cols;
    const th = 3.1 * em;
    const sel = String(state.group ?? SCIFI);
    const regions: Region[] = [];
    GROUPS.forEach((g, i) => {
      const tx = x + (i % cols) * (tw + gap);
      const ty = y + Math.floor(i / cols) * (th + gap);
      const on = g === sel;
      k.rect(tx, ty, tw, th, { ink: 'line', w: on ? 1.5 : 1, c: on ? MARK : undefined }, on ? { ink: 'ink', c: MARK, a: 0.22 } : { ink: 'ink', a: 0.03 });
      k.text(tx + 0.4 * em, ty + 1.05 * em, g, { size: 0.62 * em, lh: 0.62 * em * 1.25, w: on ? 700 : 400, maxW: tw - 0.6 * em, soft: true });
      regions.push({ kind: 'press', key: 'group', value: g, on, label: g, x: tx, y: ty, w: tw, h: th });
    });
    const rows = Math.ceil(GROUPS.length / cols);
    k.text(x, y + rows * (th + gap) + 1.2 * em, [[`${sel}  `, 700], [`${T.weakest[lang]}  `, 400], [`${pp(C1[sel])} ${T.unit[lang]}`, 700]], { size: 0.8 * em, font: 'mono', ink: 'ink2', maxW: w });
    return regions;
  },
  alt: (state, lang) => line(String(state.group ?? SCIFI), lang),
};

export const netflix: PaperFigure[] = [tiles];
