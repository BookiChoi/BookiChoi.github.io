// Airbnb NYC 결과 종이의 그림. 숫자는 src/data/airbnb-nyc/*.csv(분석 결과의 집계값만: 호스트·매물 ID, 제목 열 없음)와 본문(en.md·ko.md)에서만 온다.
//   q4_host_cumulative_share.csv = 매출 순으로 줄 세운 호스트의 순위(position)와 누적 비중뿐(호스트를 가리키는 값 없음)
// 표기는 본문을 따른다(소수 첫째 자리: 13.25 → 13.3, 51.27 → 51.3). 그림 안 라벨(새 문구)은 이 파일의 T에 영·한으로 둔다(본문 문장을 줄인 것만)
import segCsv from '../../data/airbnb-nyc/q1_segment_revenue.csv?raw';
import growthCsv from '../../data/airbnb-nyc/q2_growth_rates.csv?raw';
import unlCsv from '../../data/airbnb-nyc/q3_unlicensed_by_borough.csv?raw';
import hostCsv from '../../data/airbnb-nyc/q4_host_cumulative_share.csv?raw';
import type { Kit } from '../blueprintKit';
import type { Region } from '../paperText';
import type { Lang, PaperFigure } from './index';

const MARK = '#FF385C'; // 강조색(도형만, 글자에는 쓰지 않는다). 종이색 #efe9dc 위 대비 2.91:1
const rows = (csv: string) => {
  const [head, ...body] = csv.trim().split(/\r?\n/).map((l) => l.split(','));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};

// ---- 데이터 ----
/** 매출 비중 순 구분(자치구 × 숙소 유형). 앞의 4개가 본문의 "상위 4개 구분" */
const seg = rows(segCsv);
const TOP = seg.slice(0, 4).map((r) => ({ name: `${r.borough} ${r.room_type}`, share: +r.revenue_share_pct, cum: +r.cumulative_share_pct }));
const growth = rows(growthCsv);
const POST = (b: string) => +growth.find((r) => r.period.startsWith('Post') && r.borough === b)!.annual_growth_pct;
/** 자치구별 미등록 매물 수와 비중(%) */
const UNL = rows(unlCsv).map((r) => ({ borough: r.borough, n: +r.listing_count, pct: +r.share_of_all_unlicensed_pct }));
const UNL_TOTAL = UNL.reduce((a, r) => a + r.n, 0);
/** 누적 비중(%): CUM[n] = 매출 순 상위 n명 */
const hostRows = rows(hostCsv);
const CUM = [0, ...hostRows.map((r) => +r.cumulative_pct)];
const p1 = (v: number) => v.toFixed(1);
const num = (n: number) => n.toLocaleString('en-US');
/** 본문에만 있는 숫자(CSV 없음). 본문을 고치면 여기도 같이: 01장 "18개 구분", "$389M", "5,540", "104명", "$7.0M" */
const BODY = { segments: 18, revenue: '$389M', eligible: 5540, hosts: 104, risk: '$7.0M' };

if (import.meta.env.DEV) {
  console.assert(seg.length === BODY.segments && p1(TOP[3].cum) === '84.2' && TOP.map((s) => p1(s.share)).join() === '39.0,19.3,13.3,12.7', 'airbnb figures: 상위 4개 구분 비중이 본문과 다름', TOP);
  console.assert(p1(POST('Manhattan')) === '17.1' && p1(POST('Brooklyn')) === '5.2', 'airbnb figures: 코로나 후 성장률이 본문과 다름');
  console.assert(UNL[0].borough === 'Manhattan' && p1(UNL[0].pct) === '85.8' && UNL.map((r) => r.n).join() === '315,25,19,8' && UNL_TOTAL === 367, 'airbnb figures: 미등록 매물이 본문과 다름', UNL);
  console.assert(hostRows.length === BODY.hosts && p1(CUM[15]) === '51.3' && p1(CUM[35]) === '80.2' && CUM.findIndex((v) => v >= 100) === 77, 'airbnb figures: 호스트 누적 비중이 본문과 다름', CUM[15], CUM[35]);
}

// ---- 문구(새 라벨, 영·한). 질문 이름은 본문 01장 불릿의 이름 그대로 ----
type Q = 'revenue' | 'growth' | 'risk' | 'hosts';
const QS: Q[] = ['revenue', 'growth', 'risk', 'hosts'];
const T = {
  q: {
    revenue: { en: 'Where is the revenue', ko: '매출은 어디에 있나' },
    growth: { en: 'Is the growth real', ko: '성장은 진짜인가' },
    risk: { en: 'Who carries regulatory risk', ko: '규제 위험은 누구에게 있나' },
    hosts: { en: 'Whom to contact first', ko: '누구부터 접촉하나' },
  },
  unit: {
    revenue: { en: 'top 4 segments', ko: '상위 4개 구분' },
    growth: { en: 'Manhattan', ko: 'Manhattan' },
    risk: { en: 'in Manhattan', ko: 'Manhattan' },
    hosts: { en: '15 hosts', ko: '15명' },
  },
  /** 타일을 누르면 나오는 한 줄 답: 본문 01장 불릿을 줄인 문장 */
  answer: {
    revenue: {
      en: `The top 4 of ${BODY.segments} segments hold ${p1(TOP[3].cum)}% of the estimated ${BODY.revenue} in revenue.`,
      ko: `${BODY.segments}개 구분 가운데 상위 4개가 전체 추정 매출 ${BODY.revenue}의 ${p1(TOP[3].cum)}%입니다.`,
    },
    growth: {
      en: `After COVID (2021–2025), Manhattan grew a significant ${p1(POST('Manhattan'))}% a year, while Brooklyn's ${p1(POST('Brooklyn'))}% a year was not significant.`,
      ko: `코로나 후(2021–2025)에는 Manhattan이 연 ${p1(POST('Manhattan'))}%로 유의하게 늘었고, Brooklyn은 연 ${p1(POST('Brooklyn'))}%로 유의하지 않았습니다.`,
    },
    risk: {
      en: `Of the ${num(BODY.eligible)} eligible listings, ${UNL_TOTAL} are unlicensed, and ${p1(UNL[0].pct)}% of those (${UNL[0].n}) are in Manhattan.`,
      ko: `등록 대상 ${num(BODY.eligible)}개 중 미등록은 ${UNL_TOTAL}개이고, 그중 ${p1(UNL[0].pct)}%(${UNL[0].n}개)가 Manhattan에 있습니다.`,
    },
    hosts: {
      en: `Of the ${BODY.hosts} at-risk hosts, 15 account for more than half (${p1(CUM[15])}%) of the ${BODY.risk} in at-risk revenue.`,
      ko: `위험 호스트 ${BODY.hosts}명 중 15명이 위험 매출 ${BODY.risk}의 절반 넘게(${p1(CUM[15])}%)를 차지합니다.`,
    },
  },
};
const BIG: Record<Q, string> = { revenue: `${p1(TOP[3].cum)}%`, growth: `${p1(POST('Manhattan'))}%`, risk: `${p1(UNL[0].pct)}%`, hosts: `${p1(CUM[15])}%` };

// ---- 그리기 도우미(netflix.ts와 같은 모양) ----
const cap = (k: Kit, x: number, y: number, s: string, em: number, o: { anchor?: 'start' | 'middle' | 'end'; maxW?: number; w?: 400 | 700; ink?: 'ink' | 'ink2' } = {}) =>
  k.text(x, y, s, { size: 0.62 * em, lh: 0.62 * em * 1.3, font: 'mono', ink: o.ink ?? 'ink2', w: o.w, anchor: o.anchor, maxW: o.maxW, soft: true });
/** 좁은 종이(모바일): 옆에 두던 것을 아래로 내리고 줄을 나눈다 */
const narrow = (w: number, em: number) => w < 26 * em;
const asQ = (v: unknown): Q => (QS.includes(v as Q) ? (v as Q) : 'revenue');

/** 01장 권고 문단 뒤: 질문 넷의 타일(하나 선택), 타일마다 큰 숫자 하나. 누르면 그 질문의 한 줄 답. 바로 다음 문단("매출은 … 추정치입니다")과 같은 쪽에 놓인다(withNext) */
const TILE_H = 5.9;
const ANS = { size: 0.78, lh: 0.78 * 1.35 };
const ansLines = (w: number, em: number) => (narrow(w, em) ? 3 : 2);
const answers: PaperFigure = {
  id: 'answers',
  chapter: '01',
  at: 2,
  withNext: true,
  init: { q: 'revenue' },
  height: (w, em) => ((narrow(w, em) ? 2 : 1) * (TILE_H + 0.3) + 0.9 + ansLines(w, em) * ANS.lh) * em,
  draw({ k, x, y, w, em, lang, state }) {
    const cols = narrow(w, em) ? 2 : 4;
    const gap = 0.3 * em;
    const tw = (w - gap * (cols - 1)) / cols;
    const h = TILE_H * em;
    const sel = asQ(state.q);
    const regions: Region[] = QS.map((q, i) => {
      const tx = x + (i % cols) * (tw + gap);
      const ty = y + Math.floor(i / cols) * (h + gap);
      const on = q === sel;
      k.rect(tx, ty, tw, h, { ink: on ? 'ink' : 'line', w: on ? 1.5 : 1 }, on ? { ink: 'ink', c: MARK, a: 0.22 } : { ink: 'ink', a: 0.03 });
      cap(k, tx + 0.4 * em, ty + 1.0 * em, T.q[q][lang], em, { maxW: tw - 0.8 * em, ink: 'ink', w: on ? 700 : 400 });
      k.text(tx + 0.4 * em, ty + 3.75 * em, BIG[q], { size: 1.35 * em, font: 'mono', w: 700 });
      cap(k, tx + 0.4 * em, ty + 4.65 * em, T.unit[q][lang], em, { maxW: tw - 0.8 * em });
      if (q === 'growth') cap(k, tx + 0.4 * em, ty + 5.45 * em, `Brooklyn ${p1(POST('Brooklyn'))}%`, em, { maxW: tw - 0.8 * em });
      return { kind: 'press', key: 'q', value: q, on, label: T.q[q][lang], x: tx, y: ty, w: tw, h };
    });
    const ay = y + Math.ceil(QS.length / cols) * (h + gap) + 0.9 * em;
    k.text(x, ay, T.answer[sel][lang], { size: ANS.size * em, lh: ANS.lh * em, font: 'body', maxW: w, soft: true });
    return regions;
  },
  alt: (state, lang) => { const q = asQ(state.q); return `${T.q[q][lang]}: ${T.answer[q][lang]}`; },
};

export const airbnb: PaperFigure[] = [answers];
