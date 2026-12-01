// NYC 혼잡통행료 결과 종이의 그림. 숫자는 src/data/nyc-congestion-pricing/*.csv(분석 결과의 집계값, 그대로 복사)와 본문(en.md·ko.md)에서만 온다.
//   q4_monthly_share.csv · q4_share_results.csv: 혼잡 구역 비중(월별, 기간별 변화·기준선·여유)   q1_cumulative_share.csv · q1_concentration.csv: 픽업 누적 비중
//   q3_monthly_decision_primary.csv · q3_pooled_regression.csv: 주말 밤(달마다 여유, 합친 효과)   q2_airport_top5_vs_overall.csv: 공항 목적지
// 그림 안 라벨(새 문구)은 이 파일의 T에, 종이 전용 짧은 글은 nycCopy에 영·한으로 둔다. 쓰지 않는 값: 신뢰구간·p값 열, 옐로캡 2026년 비중의 수준 값(본문 숫자 확인 중)
import concCsv from '../../data/nyc-congestion-pricing/q1_concentration.csv?raw';
import cumCsv from '../../data/nyc-congestion-pricing/q1_cumulative_share.csv?raw';
import airCsv from '../../data/nyc-congestion-pricing/q2_airport_top5_vs_overall.csv?raw';
import monthsCsv from '../../data/nyc-congestion-pricing/q3_monthly_decision_primary.csv?raw';
import pooledCsv from '../../data/nyc-congestion-pricing/q3_pooled_regression.csv?raw';
import monthlyCsv from '../../data/nyc-congestion-pricing/q4_monthly_share.csv?raw';
import resultsCsv from '../../data/nyc-congestion-pricing/q4_share_results.csv?raw';
import type { Kit, Pt } from '../blueprintKit';
import type { Region } from '../paperText';
import type { Lang, PaperCopy, PaperFigure } from './index';

const MARK = '#F7B731'; // 강조색(도형만): 표지 택시 마크, 청사진 강조색과 같은 값. 크림색 종이 위 대비가 낮아 글자에는 쓰지 않는다

// ---- 데이터 ----
const rows = (csv: string) => {
  const [head, ...lines] = csv.trim().split(/\r?\n/);
  const keys = head.split(',');
  return lines.map((l) => Object.fromEntries(l.split(',').map((v, i) => [keys[i], v])) as Record<string, string>);
};
type Sv = 'yellow' | 'fhvhv';
const SV: Sv[] = ['yellow', 'fhvhv'];
const YEARS = [2023, 2024, 2026];
const by = <T>(f: (s: Sv) => T) => ({ yellow: f('yellow'), fhvhv: f('fhvhv') });

const monthly = rows(monthlyCsv);
/** 서비스 → 연도 → 1~9월의 혼잡 구역 비중(%) */
const MONTHLY = by((s) => Object.fromEntries(YEARS.map((y) => [y, monthly.filter((r) => r.service === s && +r.year === y).sort((a, b) => +a.month - +b.month).map((r) => +r.share * 100)])) as Record<number, number[]>);
const results = rows(resultsCsv);
/** 2024→2026 변화, 2023→2024 기준선, 기준선을 뺀 여유(pp) */
const RES = by((s) => {
  const g = (t: string, p: string) => +results.find((r) => r.service === s && r.row_type === t && r.period === p)!.share * 100;
  return { main: g('delta', 'main'), drift: g('delta', 'drift'), margin: g('margin', 'abs(main)-abs(drift)') };
});
const cumRows = rows(cumCsv);
/** 순위별 픽업 누적 비중(%), 순위 1부터 */
const CUM = by((s) => cumRows.filter((r) => r.service === s).sort((a, b) => +a.rank - +b.rank).map((r) => +r.cum_share * 100));
/** 누적 비중이 th% 이상이 되는 가장 적은 구역 수 */
const zonesAt = (s: Sv, th: number) => CUM[s].findIndex((v) => v >= th) + 1;
const monthRows = rows(monthsCsv);
/** 달마다(2025-10 … 2026-09) 규칙을 넘은 여유(pp)와 통과 여부 */
const MONTHS = by((s) => monthRows.filter((r) => r.service === s).map((r) => ({ m: r.month, margin: +r.margin_pp, pass: r.gap_gt_spread === 'True' })));
const WEAK = '2025-12';
/** 합친 주말 효과(pp, 기본 정의) */
const POOLED = by((s) => +rows(pooledCsv).find((r) => r.service === s && r.variant === 'primary')!.coef_pp);
const air = rows(airCsv);
const AIR = (s: Sv, a: string) => { const r = air.find((x) => x.service === s && x.airport.startsWith(a))!; return { delta: +r.delta_pp, valid: +r.valid_destination_trips, same: +r.same_airport_destination, name: r.decision_point_estimate.startsWith('name') }; };
const NEWARK = AIR('yellow', 'Newark');
const NEWARK_PCT = ((NEWARK.same / NEWARK.valid) * 100).toFixed(1);
const num = (n: number) => n.toLocaleString('en-US');
const pp = (v: number, sign = false) => `${v < 0 ? '−' : sign ? '+' : ''}${Math.abs(v).toFixed(2)}`;
/** 본문 표기: en "2 pp", ko "2pp" */
const ppU = (v: string, lang: Lang) => (lang === 'ko' ? `${v}pp` : `${v} pp`);

if (import.meta.env.DEV) {
  const conc = rows(concCsv);
  const n = (s: Sv, k: string) => +conc.find((r) => r.service === s && r.daypart === 'all')![k];
  console.assert(monthly.length === 54 && cumRows.length === 526 && monthRows.length === 24 && air.length === 6, 'nyc figures: 행 수');
  console.assert(zonesAt('yellow', 80) === 36 && zonesAt('fhvhv', 80) === 128 && zonesAt('yellow', 50) === 17 && zonesAt('fhvhv', 50) === 60 && SV.every((s) => zonesAt(s, 80) === n(s, 'n80') && zonesAt(s, 50) === n(s, 'n50')), 'nyc figures: 누적 곡선의 구역 수가 본문(17·36, 60·128)과 다름');
  console.assert(pp(RES.yellow.main) === '−1.99' && pp(RES.fhvhv.main) === '−4.26' && pp(RES.yellow.drift) === '−0.18' && pp(RES.fhvhv.drift) === '−1.69' && pp(RES.yellow.margin, true) === '+1.81' && pp(RES.fhvhv.margin, true) === '+2.57', 'nyc figures: 혼잡 구역 변화·기준선·여유가 본문과 다름', RES);
  const weakest = (s: Sv) => [...MONTHS[s]].sort((a, b) => a.margin - b.margin)[0];
  console.assert(SV.every((s) => MONTHS[s].length === 12 && MONTHS[s].every((m) => m.pass) && weakest(s).m === WEAK) && pp(weakest('yellow').margin) === '4.27' && pp(weakest('fhvhv').margin) === '6.57', 'nyc figures: 달마다 여유가 본문(12개월 통과, 2025년 12월 4.27·6.57)과 다름');
  console.assert(pp(POOLED.yellow) === '13.12' && pp(POOLED.fhvhv) === '10.16', 'nyc figures: 합친 주말 효과가 본문과 다름', POOLED);
  console.assert(pp(AIR('fhvhv', 'JFK').delta, true) === '+4.54' && pp(AIR('fhvhv', 'LaGuardia').delta, true) === '+8.55' && pp(AIR('yellow', 'JFK').delta) === '−3.42' && pp(AIR('yellow', 'LaGuardia').delta) === '−1.06' && NEWARK_PCT === '97.7' && NEWARK.valid === 6109, 'nyc figures: 공항 값이 본문과 다름');
}

// ---- 문구(새 라벨, 영·한). ko는 ko.md의 말을 따른다 ----
const NAME: Record<Sv, Record<Lang, string>> = { yellow: { en: 'Yellow taxis', ko: '옐로캡' }, fhvhv: { en: 'HVFHV', ko: 'HVFHV' } };
const N80 = by((s) => zonesAt(s, 80));
const PASS = Math.min(...SV.map((s) => MONTHS[s].filter((m) => m.pass).length));
/** 본문에만 있는 값(CSV 없음). 본문 07장을 고치면 여기도 같이: S3의 의도한 해석에서 통과한 달 수(옐로캡, HVFHV) */
const BODY = { s3: [12, 11] };
const T = {
  ansTitle: { en: 'SHARE OF TRIPS STARTING OR ENDING IN THE ZONE · 2024 → 2026', ko: '혼잡 구역에서 출발하거나 도착한 운행의 비중 · 2024 → 2026년' },
  caveat: { en: 'A before-and-after comparison: the effect of the fee cannot be separated out.', ko: '전후 비교라서 요금의 효과를 따로 떼어낼 수는 없습니다.' }, // 본문 01장
  tileBig: { en: [`${N80.yellow} zones`, 'HVFHV', `${PASS} of 12`], ko: [`${N80.yellow}개 구역`, 'HVFHV', `${PASS} / 12개월`] },
  tileSub: { en: ['hold 80% of yellow-taxi pickups', 'names airport destinations', 'months with a higher weekend night share'], ko: ['옐로캡 픽업의 80%', '공항 안내에 목적지 구역을 적음', '주말 밤 비중이 더 높음'] },
  cumTitle: { en: 'CUMULATIVE SHARE OF PICKUPS BY ZONE RANK, % · OCTOBER 2025 – SEPTEMBER 2026', ko: '구역 순위별 픽업 누적 비중, % · 2025년 10월~2026년 9월' },
  cumAxis: { en: 'zones, ranked by pickups', ko: '픽업이 많은 순서로 본 구역' },
  cumLabel: { en: 'Share of pickups, %', ko: '픽업 비중, %' },
  airTitle: { en: 'TOP-5 DESTINATIONS’ SHARE MINUS TOP-5 PICKUP ZONES’ SHARE, pp', ko: '상위 5개 목적지 비중 − 전체 상위 5개 픽업 구역 비중, pp' },
  airYes: { en: 'name destination zones', ko: '목적지 구역을 적음' },
  airNo: { en: 'do not name', ko: '적지 않음' },
  newark: {
    en: `yellow taxis pass the rule, but ${NEWARK_PCT}% of ${num(NEWARK.valid)} valid trips end at Newark airport itself: nothing read into it`,
    ko: `옐로캡은 규칙상 적는 쪽이지만 유효 ${num(NEWARK.valid)}건 중 ${NEWARK_PCT}%가 Newark 공항 안에서 끝나 의미를 두지 않음`,
  },
  monthsHero: { en: `${PASS} of 12 months`, ko: `12개월 중 ${PASS}개월` },
  pooled: {
    en: `pooled weekend effect ${ppU(pp(POOLED.yellow, true), 'en')} yellow taxis / ${ppU(pp(POOLED.fhvhv, true), 'en')} HVFHV`,
    ko: `합친 주말 효과 옐로캡 ${ppU(pp(POOLED.yellow, true), 'ko')} / HVFHV ${ppU(pp(POOLED.fhvhv, true), 'ko')}`,
  },
  monthsLegend: { en: 'margin, pp · Oct 2025 – Sep 2026 · weakest: Dec 2025', ko: '여유, pp · 2025년 10월~2026년 9월 · 가장 약한 달: 2025년 12월' },
  s3: { en: `S3, intended reading: yellow taxis ${BODY.s3[0]} of 12, HVFHV ${BODY.s3[1]} of 12`, ko: `S3, 의도한 해석: 옐로캡 ${BODY.s3[0]}개월, HVFHV ${BODY.s3[1]}개월 통과` },
  choose: { en: 'choose', ko: '고르기' },
  zonePeriod: { en: '2024 → 2026, January–September', ko: '2024 → 2026년, 1~9월' },
  zoneBase: { en: 'baseline 2023 → 2024, no fee', ko: '기준선 2023 → 2024년, 요금 없음' },
  zoneMargin: { en: 'margin', ko: '여유' },
  axisNote: { en: 'axis does not start at zero', ko: '축이 0에서 시작하지 않습니다' },
  mon: { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'], ko: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월'] },
  role: { en: ['no fee', 'before', 'Jan–Sep not used', 'after'], ko: ['요금 없음', '전', '1~9월 쓰지 않음', '후'] },
  fee: { en: '5 January 2025: the fee begins', ko: '2025년 1월 5일: 요금 시작' },
  tlAlt: { en: 'Compared: January–September of 2023, 2024 and 2026', ko: '비교한 기간: 2023·2024·2026년의 1~9월' },
};
const zoneSmall = (s: Sv, lang: Lang) => `${T.zoneBase[lang]} ${ppU(pp(RES[s].drift), lang)} · ${T.zoneMargin[lang]} ${ppU(pp(RES[s].margin, true), lang)}`;
const cumHead = (th: number, lang: Lang) => (lang === 'ko' ? `${th}%를 채우는 구역 수` : `ZONES FOR ${th}%`);
const cumCaption = (th: number, lang: Lang) => (lang === 'ko'
  ? `${th}% 기준: 옐로캡 ${zonesAt('yellow', th)}개 구역, HVFHV ${zonesAt('fhvhv', th)}개 구역`
  : `At ${th}%: ${zonesAt('yellow', th)} zones for yellow taxis, ${zonesAt('fhvhv', th)} for HVFHV`);

/**
 * 종이 전용 짧은 글(01·07·08장): 본문(en.md·ko.md) 문장을 줄인 것만, 새 숫자 없이. 그림에 나오는 숫자는 글에서 뺐다.
 * 본문을 고치면 여기도 같이. 그림의 at은 이 블록 순서를 센다(07장 불릿 0~3 뒤에 그림, 08장 첫 문단 뒤에 그림)
 */
export const nycCopy: Record<Lang, PaperCopy> = {
  en: {
    '01': [
      'I asked four questions about taxi and for-hire trips in New York. The last one is about congestion pricing, which began on 5 January 2025.',
      [
        '**Where are the pickups?** In a few places.',
        '**Where do airport trips end?** From JFK and LaGuardia, only HVFHV guidance names destination zones.',
        '**Are weekend nights different?** Yes.',
        '**Did trips move away from the congestion zone?** The share of trips starting or ending in the zone fell.',
      ],
    ],
    '07': [[
      '**Pickups are concentrated.** The guidance lists are 17 zones for yellow taxis (50%) and 43 for HVFHV (40%). The targets differ, so 17 and 43 cannot be compared directly.',
      '**HVFHV is the one that names airport destinations.** That is the rule’s verdict. The result does not say how useful the guidance is.',
      '**Weekend nights are higher.** Under the main definition (by pickup date), both services pass the rule. These are shares, so they also rise when daytime trips fall.',
      '**The zone’s share fell.** Subtracting the 2023-to-2024 baseline still leaves a margin, so by the rule set in advance both are a “real shift”.',
      '**What the rules say:** split night guidance for both services, and review guidance for the zone and its neighbours. Recommendation R3 adds that a decision such as entering the zone should wait for a follow-up analysis, not rest on this result alone.',
    ]],
    '08': [
      'This compares the same months of 2024 and 2026, so the effect of the fee cannot be separated out.',
      [
        '**Before and after:** the baseline is one pair of years, and for HVFHV it is not flat (−1.69 pp).',
        '**No 2025:** I did not use January–September 2025, so I cannot say when the change started.',
        '**Yellow taxis fell early:** the drop is concentrated in January–May 2026. In June–September 2026 a request_source column appears in the yellow files and the share rebounds. A change in the data could be the cause, and I could not rule it out.',
        '**Shares, not counts:** a night share rises when daytime trips fall.',
        '**The zone list is coarse:** taxi zones do not match the legal boundary exactly.',
        '**One thing checked by hand:** I recomputed only the yellow-taxi pickup numbers myself.',
        '**Not done:** 2025 data, trip counts, a comparison group, placebo year pairs, a check of request_source.',
      ],
    ],
  },
  ko: {
    '01': [
      '뉴욕의 택시와 호출 차량 운행으로 질문 네 개를 던졌습니다. 마지막 질문은 2025년 1월 5일에 시작된 혼잡통행료에 대한 것입니다.',
      [
        '**픽업은 어디에 몰려 있나?** 몇 곳에 몰려 있습니다.',
        '**공항에서 출발한 운행은 어디서 끝나나?** JFK·LaGuardia 출발 운행은 HVFHV만 기사 안내에 목적지 구역을 적습니다. 옐로캡은 적지 않습니다.',
        '**주말 밤은 다른가?** 다릅니다.',
        '**운행이 혼잡 구역에서 멀어졌나?** 구역에서 출발하거나 도착한 운행의 비중이 줄었습니다.',
      ],
    ],
    '07': [[
      '**픽업은 몇 곳에 몰려 있습니다.** 기사 안내용 목록은 옐로캡 17개(50%), HVFHV 43개(40%)입니다. 목표 비율이 달라서 17과 43을 그대로 견줄 수는 없습니다.',
      '**공항 안내에 목적지 구역을 적는 쪽은 HVFHV입니다.** 미리 정한 규칙의 결과입니다. 안내가 얼마나 쓸모 있는지까지 말해주는 결과는 아닙니다.',
      '**주말 밤 비중은 평일보다 높습니다.** 기본 정의(픽업한 날짜 기준)에서 두 서비스 모두 규칙을 통과했습니다. 비중이라서 낮 운행이 줄어도 오릅니다.',
      '**혼잡 구역 비중은 줄었습니다.** 2023년에서 2024년 사이의 기준선을 빼도 여유가 남아서, 미리 정한 규칙으로는 둘 다 “실제 이동”입니다.',
      '규칙대로 가면 야간 안내는 두 서비스 모두 평일과 주말로 나누고, 혼잡 구역과 주변 구역의 안내는 다시 검토합니다. 다만 구역 진입 같은 결정을 이 결과 하나로 내리지 말고 후속 분석을 먼저 하자는 것이 권고 R3입니다.',
    ]],
    '08': [
      '같은 달을 2024년과 2026년으로 비교했을 뿐이라, 요금의 효과를 따로 떼어낼 수 없습니다.',
      [
        '**전후 비교입니다.** 기준선은 연도 한 쌍뿐이고, HVFHV 기준선(−1.69pp)은 평평하지도 않습니다.',
        '**2025년이 없습니다.** 2025년 1~9월은 쓰지 않아서 변화가 언제 시작됐는지 알 수 없습니다.',
        '**옐로캡의 하락은 2026년 1~5월에 몰려 있습니다.** 2026년 6~9월에 옐로캡 파일에 request_source 컬럼이 생기고 비중이 되돌아옵니다. 데이터가 바뀐 탓일 가능성을 배제하지 못했습니다.',
        '**건수가 아니라 비중입니다.** 낮 운행이 줄면 밤 비중은 저절로 올라갑니다.',
        '**구역 정의가 거칩니다.** 택시 구역은 법적 경계와 정확히 맞지 않습니다.',
        '**직접 확인한 것은 하나입니다.** 제가 다시 계산해 본 것은 옐로캡 픽업 집중도뿐입니다.',
        '**하지 않은 것:** 2025년 데이터, 운행 건수, 비교 집단, 가짜 연도 쌍으로 해 보는 확인, request_source 확인.',
      ],
    ],
  },
};

// ---- 그리기 도우미(netflix.ts와 같은 모양) ----
const cap = (k: Kit, x: number, y: number, s: string, em: number, o: { anchor?: 'start' | 'middle' | 'end'; maxW?: number; w?: 400 | 700; ink?: 'ink' | 'ink2' } = {}) =>
  k.text(x, y, s, { size: 0.62 * em, lh: 0.62 * em * 1.3, font: 'mono', ink: o.ink ?? 'ink2', w: o.w, anchor: o.anchor, maxW: o.maxW, soft: true });
/** 조작 안내 꼬리표(점선 알약) */
const tag = (k: Kit, x: number, y: number, s: string, em: number) => {
  const size = 0.55 * em;
  const w = k.text(x + 0.5 * em, y, s.toUpperCase(), { size, font: 'mono', ink: 'ink2' }).w;
  k.rect(x, y - size * 1.15, w + em, size * 1.7, { ink: 'line', w: 1, dash: [3, 2], c: MARK });
  return w + em;
};
const mono = (k: Kit, x: number, y: number, s: string, size: number, o: { w?: 400 | 700; ink?: 'ink' | 'ink2'; anchor?: 'start' | 'middle' | 'end' } = {}) => k.text(x, y, s, { size, font: 'mono', w: o.w ?? 700, ink: o.ink, anchor: o.anchor });
/** 좁은 종이(모바일): 옆에 두던 것을 아래로 내리고 줄을 나눈다 */
const narrow = (w: number, em: number) => w < 26 * em;

/** 01장 끝: 주인공 = 혼잡 구역 비중의 변화(HVFHV / 옐로캡) 크게 + 전후 비교 주의 한 줄. 나머지 세 질문의 답은 작은 타일. 숫자는 본문 01장에 있는 것만 */
const ANS = (w: number, em: number) => { const n = narrow(w, em); return { tiles: (n ? 8.2 : 6.7) * em, th: (n ? 4.8 : 3.5) * em }; };
const answers: PaperFigure = {
  id: 'answers',
  chapter: '01',
  at: 'end',
  withPrev: true,
  height: (w, em) => { const a = ANS(w, em); return a.tiles + a.th; },
  draw({ k, x, y, w, em, lang }) {
    const a = ANS(w, em);
    cap(k, x, y + 0.9 * em, T.ansTitle[lang], em, { maxW: w });
    const sz = Math.min(2.5 * em, w / (16 * 0.62));
    const by0 = y + 1.5 * em + sz * 0.8;
    const w1 = mono(k, x, by0, pp(RES.fhvhv.main), sz).w;
    const w2 = mono(k, x + w1, by0, ' / ', sz, { w: 400, ink: 'ink2' }).w;
    const w3 = mono(k, x + w1 + w2, by0, pp(RES.yellow.main), sz).w;
    mono(k, x + w1 + w2 + w3, by0, ' pp', sz * 0.5);
    k.rect(x, by0 + 0.22 * em, w1, 0.26 * em, undefined, { ink: 'ink', c: MARK, a: 0.8 });
    cap(k, x, by0 + 1.35 * em, NAME.fhvhv[lang], em, { ink: 'ink', w: 700 });
    cap(k, x + w1 + w2, by0 + 1.35 * em, NAME.yellow[lang], em, { ink: 'ink', w: 700 });
    cap(k, x, by0 + 2.5 * em, T.caveat[lang], em, { maxW: w });
    const gap = 0.4 * em;
    const tw = (w - 2 * gap) / 3;
    T.tileBig[lang].forEach((b, i) => {
      const tx = x + i * (tw + gap);
      k.rect(tx, y + a.tiles, tw, a.th, { ink: 'line', w: 1 }, { ink: 'ink', a: 0.03 });
      mono(k, tx + 0.5 * em, y + a.tiles + 1.25 * em, b, 0.92 * em);
      cap(k, tx + 0.5 * em, y + a.tiles + 2.25 * em, T.tileSub[lang][i], em, { maxW: tw - em });
    });
    return [];
  },
  alt: (_s, lang) => `${T.ansTitle[lang]}: ${NAME.fhvhv[lang]} ${ppU(pp(RES.fhvhv.main), lang)}, ${NAME.yellow[lang]} ${ppU(pp(RES.yellow.main), lang)}. ${T.caveat[lang]} ${T.tileBig[lang].map((b, i) => `${b} ${T.tileSub[lang][i]}`).join('. ')}.`,
};

/** 07장 픽업 불릿 뒤: 순위별 픽업 누적 비중(옐로캡 굵게, HVFHV 점선) + 세로로 끄는 기준선. 주인공 = 그 비중을 채우는 구역 수 둘(그래프 옆에 크게) */
const CUMD = { min: 10, max: 95, step: 5, snaps: [50, 80] };
const CUM_TOP = (w: number, em: number) => (narrow(w, em) ? 5.0 : 4.1) * em;
const cum: PaperFigure = {
  id: 'cum',
  chapter: '07',
  at: '0.0',
  init: { th: 80 },
  height: (w, em) => CUM_TOP(w, em) + 9.2 * em,
  draw({ k, x, y, w, em, lang, state, hint }) {
    const th = Number(state.th ?? 80);
    const t = cap(k, x, y + 0.9 * em, T.cumTitle[lang], em, { maxW: w }).y;
    tag(k, x, t + 0.5 * em, hint.drag, em);
    const left = x + 2.2 * em;
    const top = y + CUM_TOP(w, em);
    const base = top + 6.6 * em;
    const right = x + w - 9.2 * em;
    const N = CUM.yellow.length;
    const X = (r: number) => left + ((r - 1) / (N - 1)) * (right - left);
    const Y = (v: number) => base - (v / 100) * (base - top);
    for (const v of [0, 50, 100]) { k.rect(left, Y(v), right - left, 1, undefined, { ink: 'ink', a: v ? 0.08 : 0.3 }); cap(k, left - 0.4 * em, Y(v) + 0.22 * em, String(v), em, { anchor: 'end' }); }
    for (const r of narrow(w, em) ? [1, 100, 200] : [1, 50, 100, 150, 200, 250]) cap(k, X(r), base + 1.05 * em, String(r), em, { anchor: 'middle' });
    cap(k, right, base + 2.1 * em, T.cumAxis[lang], em, { anchor: 'end' });
    k.line(CUM.fhvhv.map((v, i): Pt => [X(i + 1), Y(v)]), { ink: 'ink', w: 1.5, dash: [4, 3] });
    k.line(CUM.yellow.map((v, i): Pt => [X(i + 1), Y(v)]), { ink: 'ink', w: 2.5 });
    // 기준선(세로로 끈다)과 두 곡선이 만나는 자리
    const ly = Y(th);
    k.rect(left, ly - 1.25, right - left, 2.5, undefined, { ink: 'ink', c: MARK });
    k.rect(right - 0.2 * em, ly - 0.7 * em, 0.9 * em, 1.4 * em, undefined, { ink: 'ink', c: MARK });
    mono(k, right + 0.9 * em, ly + 0.28 * em, `${th}%`, 0.78 * em);
    for (const s of SV) {
      const dx = X(zonesAt(s, th));
      k.line([[dx, ly], [dx, base]], { ink: 'ink', w: 1, dash: [2, 2] });
      k.circle(dx, ly, 0.24 * em, undefined, { ink: 'ink' });
    }
    // 주인공: 구역 수 둘(선 견본 + 이름)
    const cx = right + 3.6 * em;
    cap(k, cx, top + 0.3 * em, cumHead(th, lang), em, { maxW: x + w - cx });
    SV.forEach((s, i) => {
      const ny = top + (3.5 + i * 3.4) * em;
      mono(k, cx, ny, String(zonesAt(s, th)), 2.0 * em);
      k.line([[cx, ny + 0.75 * em], [cx + 1.2 * em, ny + 0.75 * em]], i ? { ink: 'ink', w: 1.5, dash: [4, 3] } : { ink: 'ink', w: 2.5 });
      cap(k, cx + 1.5 * em, ny + 0.97 * em, NAME[s][lang], em, { ink: 'ink', w: i ? 400 : 700 });
    });
    return [{ kind: 'drag', key: 'th', axis: 'y', min: CUMD.min, max: CUMD.max, step: CUMD.step, snaps: CUMD.snaps, value: th, valueText: cumCaption(th, lang), label: T.cumLabel[lang], x: left, y: Y(CUMD.max), w: right + 0.7 * em - left, h: Y(CUMD.min) - Y(CUMD.max) }];
  },
  alt: (state, lang) => cumCaption(Number(state.th ?? 80), lang),
};

/** 07장 공항 불릿 뒤: 공항 × 서비스(상위 5개 목적지 비중 − 전체 상위 5개 픽업 구역 비중). 주인공 = 목적지를 적는 HVFHV 두 칸, 옐로캡은 흐리게. 옐로캡 Newark는 작은 한 줄, HVFHV Newark(유효 운행이 적어 판정 없음)는 없다 */
const AIRPORTS = ['JFK', 'LaGuardia'];
const AIR_NAME = by((s) => AIRPORTS.every((a) => AIR(s, a).name));
const AIR_ROWS = (w: number, em: number) => (narrow(w, em) ? 5.4 : 3.3) * em;
const airports: PaperFigure = {
  id: 'airports',
  chapter: '07',
  at: '0.1',
  height: (w, em) => AIR_ROWS(w, em) + (narrow(w, em) ? 8.6 : 6.9) * em,
  draw({ k, x, y, w, em, lang }) {
    const t = cap(k, x, y + 0.9 * em, T.airTitle[lang], em, { maxW: w }).y;
    const lw = 5.4 * em;
    const gap = 0.4 * em;
    const cw = (w - lw - gap) / 2;
    const h = 2.0 * em;
    SV.forEach((s, i) => cap(k, x + lw + i * (cw + gap), t + 0.7 * em, `${NAME[s][lang]} · ${AIR_NAME[s] ? T.airYes[lang] : T.airNo[lang]}`.toUpperCase(), em, { ink: AIR_NAME[s] ? 'ink' : 'ink2', w: AIR_NAME[s] ? 700 : 400, maxW: cw }));
    let cy = y + AIR_ROWS(w, em);
    for (const ap of AIRPORTS) {
      k.text(x, cy + 1.35 * em, ap, { size: 0.85 * em, font: 'body', w: 700 });
      SV.forEach((s, i) => {
        const r = AIR(s, ap);
        const cx = x + lw + i * (cw + gap);
        k.rect(cx, cy, cw, h, { ink: r.name ? 'ink' : 'line', w: r.name ? 1.5 : 1 }, r.name ? { ink: 'ink', c: MARK, a: 0.4 } : undefined);
        mono(k, cx + 0.6 * em, cy + 1.4 * em, ppU(pp(r.delta, true), lang), (r.name ? 1.15 : 0.95) * em, { w: r.name ? 700 : 400, ink: r.name ? 'ink' : 'ink2' });
      });
      cy += h + 0.3 * em;
    }
    const tw = cap(k, x + 0.4 * em, cy + 1.2 * em, 'NEWARK', em).w + 0.8 * em;
    k.rect(x, cy + 0.45 * em, tw, 1.1 * em, { ink: 'line', w: 1, dash: [3, 2] });
    cap(k, x + tw + 0.5 * em, cy + 1.2 * em, T.newark[lang], em, { maxW: w - tw - 0.5 * em });
    return [];
  },
  alt: (_s, lang) => `${T.airTitle[lang]}. ${AIRPORTS.flatMap((ap) => SV.map((s) => { const r = AIR(s, ap); return `${ap}, ${NAME[s][lang]}: ${ppU(pp(r.delta, true), lang)}, ${r.name ? T.airYes[lang] : T.airNo[lang]}`; })).join('. ')}. Newark: ${T.newark[lang]}.`,
};

/** 07장 주말 밤 불릿 뒤: 주인공 = 규칙을 통과한 달 수. 그 아래 작은 한 줄(합친 주말 효과), 낮은 12개월 띠 두 줄(칸 = 그 달의 여유, 2025년 12월 강조). 넓은 종이는 12칸 한 줄, 좁은 종이는 6칸 두 줄 */
const MONTHS_H = (w: number, em: number) => (narrow(w, em) ? 19.0 : 10.1) * em;
/** 달 표시: en 머리글자, ko 달 숫자 */
const monthName = (m: string, lang: Lang) => (lang === 'ko' ? String(+m.slice(5)) : 'JFMAMJJASOND'[+m.slice(5) - 1]);
const months: PaperFigure = {
  id: 'months',
  chapter: '07',
  at: '0.2',
  height: MONTHS_H,
  draw({ k, x, y, w, em, lang }) {
    const n = narrow(w, em);
    mono(k, x, y + 2.0 * em, T.monthsHero[lang], 1.8 * em);
    let cy = cap(k, x, y + 3.1 * em, T.pooled[lang], em, { maxW: w, ink: 'ink' }).y + 0.2 * em;
    const cols = n ? 6 : 12;
    const lw = n ? 0 : 5.2 * em;
    const cw = (w - lw) / cols;
    const h = 1.3 * em;
    const max = Math.max(...SV.flatMap((s) => MONTHS[s].map((m) => m.margin)));
    const lab = 0.85 * em; // 달 표시 줄: 넓은 종이는 띠 위에 한 번, 좁은 종이는 여섯 칸 줄마다
    if (!n) { MONTHS.yellow.forEach((m, i) => cap(k, x + lw + i * cw + cw / 2, cy + 0.6 * em, monthName(m.m, lang), em, { anchor: 'middle' })); cy += lab; }
    for (const s of SV) {
      if (n) { cap(k, x, cy + 0.7 * em, NAME[s][lang], em, { ink: 'ink', w: 700 }); cy += 1.1 * em; } else cap(k, x, cy + 0.88 * em, NAME[s][lang], em, { ink: 'ink', w: 700 });
      MONTHS[s].forEach((m, i) => {
        const weak = m.m === WEAK;
        const cx = x + lw + (i % cols) * cw;
        const ry = cy + Math.floor(i / cols) * (h + 0.2 * em + (n ? lab : 0)) + (n ? lab : 0);
        if (n) cap(k, cx + cw / 2, ry - 0.25 * em, monthName(m.m, lang), em, { anchor: 'middle' });
        k.rect(cx + 1, ry, cw - 2, h, weak ? { ink: 'ink', w: 1.5 } : undefined, weak ? { ink: 'ink', c: MARK, a: 0.55 } : { ink: 'ink', a: 0.05 + 0.2 * (m.margin / max) });
        mono(k, cx + cw / 2, ry + 0.88 * em, m.margin.toFixed(2), 0.62 * em, { w: weak ? 700 : 400, anchor: 'middle' });
      });
      cy += (12 / cols) * (h + 0.2 * em + (n ? lab : 0));
    }
    cy = cap(k, x, cy + 0.9 * em, T.monthsLegend[lang], em, { maxW: w }).y;
    cap(k, x, cy + 0.15 * em, T.s3[lang], em, { maxW: w });
    return [];
  },
  alt: (_s, lang) => `${T.monthsHero[lang]}. ${T.pooled[lang]}. ${T.monthsLegend[lang]} (${SV.map((s) => `${NAME[s][lang]} ${ppU(pp(MONTHS[s].find((m) => m.m === WEAK)!.margin), lang)}`).join(', ')}). ${T.s3[lang]}.`,
};

/** 07장 구역 불릿 뒤: 주인공 = 고른 서비스의 2024→2026 변화(크게). 기준선·여유는 작은 한 줄, 월별 선(1~9월, 세 해). 전후 비교 주의 문장은 01장 그림과 08장 첫 문단에 있어 여기에는 두지 않는다 */
const zoneAlt = (s: Sv, lang: Lang) => `${NAME[s][lang]}: ${T.zonePeriod[lang]} ${ppU(pp(RES[s].main), lang)}. ${zoneSmall(s, lang)}.`;
const ZONE_TOP = (w: number, em: number) => (narrow(w, em) ? 9.0 : 5.4) * em;
const zone: PaperFigure = {
  id: 'zone',
  chapter: '07',
  at: '0.3',
  init: { service: 'yellow' },
  height: (w, em) => ZONE_TOP(w, em) + (narrow(w, em) ? 8.0 : 6.9) * em,
  draw({ k, x, y, w, em, lang, state }) {
    const n = narrow(w, em);
    const s: Sv = state.service === 'fhvhv' ? 'fhvhv' : 'yellow';
    const bw = 5.8 * em;
    const bh = 1.4 * em;
    const regions: Region[] = SV.map((v, i) => {
      const on = v === s;
      k.rect(x + i * bw, y + 0.2 * em, bw, bh, { ink: 'ink', w: 1 }, on ? { ink: 'ink', c: MARK, a: 0.4 } : undefined);
      mono(k, x + i * bw + bw / 2, y + 1.15 * em, NAME[v][lang], 0.65 * em, { w: on ? 700 : 400, anchor: 'middle' });
      return { kind: 'press', key: 'service', value: v, on, label: NAME[v][lang], x: x + i * bw, y: y + 0.2 * em, w: bw, h: bh };
    });
    tag(k, x + 2 * bw + 0.7 * em, y + 1.15 * em, T.choose[lang], em);
    // 주인공 숫자와 그 옆(좁으면 아래) 작은 줄
    const hw = mono(k, x, y + 4.1 * em, ppU(pp(RES[s].main), lang), 2.3 * em).w;
    k.rect(x, y + 4.35 * em, hw, 0.26 * em, undefined, { ink: 'ink', c: MARK, a: 0.8 });
    const sx = n ? x : x + 13.4 * em;
    const sy = n ? y + 5.8 * em : y + 3.0 * em;
    cap(k, sx, sy, T.zonePeriod[lang], em, { ink: 'ink', w: 700 });
    cap(k, sx, sy + 0.9 * em, zoneSmall(s, lang), em, { maxW: x + w - sx });
    // 월별 선
    const left = x + 2.2 * em;
    const top = y + ZONE_TOP(w, em);
    const base = top + 4.2 * em;
    const all = YEARS.flatMap((yr) => MONTHLY[s][yr]);
    const lo = Math.floor(Math.min(...all) / 2) * 2;
    const hi = Math.ceil(Math.max(...all) / 2) * 2;
    const X = (i: number) => left + 0.6 * em + (i / 8) * (x + w - left - 1.4 * em);
    const Y = (v: number) => base - ((v - lo) / (hi - lo)) * (base - top);
    for (let v = lo; v <= hi; v += 2) { k.rect(left, Y(v), x + w - left, 1, undefined, { ink: 'ink', a: v === lo ? 0.3 : 0.08 }); if ((v - lo) % 4 === 0) cap(k, left - 0.4 * em, Y(v) + 0.22 * em, String(v), em, { anchor: 'end' }); }
    T.mon[lang].forEach((m, i) => cap(k, X(i), base + 1.05 * em, m, em, { anchor: 'middle' }));
    const pts = (yr: number) => MONTHLY[s][yr].map((v, i): Pt => [X(i), Y(v)]);
    k.line(pts(2023), { ink: 'ink', w: 1, a: 0.4 });
    k.line(pts(2024), { ink: 'ink', w: 1.5, dash: [4, 3] });
    k.line(pts(2026), { ink: 'ink', w: 8, c: MARK, a: 0.55, cap: 'round' }); // 굵은 바탕 띠(곱하기 합성이라 검은 선 아래에 둔다)
    k.line(pts(2026), { ink: 'ink', w: 2.5 });
    // 범례(오른쪽)와 축 안내(왼쪽, 좁으면 아래 줄)
    const gy = base + 2.2 * em;
    YEARS.forEach((yr, i) => { const lx = x + w - (3 - i) * 4.2 * em; k.line([[lx, gy - 0.25 * em], [lx + 1.4 * em, gy - 0.25 * em]], i === 0 ? { ink: 'ink', w: 1, a: 0.4 } : i === 1 ? { ink: 'ink', w: 1.5, dash: [4, 3] } : { ink: 'ink', w: 2.5 }); cap(k, lx + 1.7 * em, gy, String(yr), em, { ink: 'ink' }); });
    cap(k, x, n ? gy + 1.0 * em : gy, T.axisNote[lang], em);
    return regions;
  },
  alt: (state, lang) => zoneAlt(state.service === 'fhvhv' ? 'fhvhv' : 'yellow', lang),
};

/** 08장 첫 문단 뒤: 주인공 = 쓰지 않은 2025년 1~9월(빗금, 가장 크게). 비교한 세 해의 1~9월은 낮은 띠, 요금 시작일은 선과 그 옆 한 줄. 날짜와 연도는 본문 03·08·10장 */
const TL_YEARS = [2023, 2024, 2025, 2026];
/** 2025 빗금 칸의 높이(em). 다른 해의 띠는 모두 같은 낮은 높이다(높이는 값을 뜻하지 않는다) */
const TL_H = 4.8;
const timeline: PaperFigure = {
  id: 'timeline',
  chapter: '08',
  at: 0,
  height: (_w, em) => (TL_H + 4.3) * em,
  draw({ k, x, y, w, em, lang }) {
    const bottom = y + (TL_H + 1.7) * em;
    const yw = w / 4;
    const bw = (9 / 12) * yw - 2;
    TL_YEARS.forEach((yr, i) => {
      const yx = x + i * yw;
      k.rect(yx + 1, bottom, yw - 2, 1, undefined, { ink: 'line' });
      if (yr === 2025) {
        const h = TL_H * em;
        k.rect(yx + 1, bottom - h, bw, h, { ink: 'ink', w: 1.8, dash: [5, 3] });
        k.hatch(yx + 1, bottom - h, bw, h, 0.5 * em, { ink: 'ink', w: 1, a: 0.22 });
        mono(k, yx + 0.5 * em, bottom - h + 1.9 * em, String(yr), Math.min(1.7 * em, (bw - em) / 2.4)); // 좁은 종이: 칸 폭에 맞춘다
        cap(k, yx + 0.5 * em, bottom - h + 3.0 * em, T.role[lang][i], em, { ink: 'ink', w: 700, maxW: bw - 0.8 * em });
      } else {
        k.rect(yx + 1, bottom - 0.8 * em, bw, 0.8 * em, undefined, yr === 2026 ? { ink: 'ink', c: MARK, a: 0.45 } : { ink: 'ink', a: yr === 2024 ? 0.3 : 0.15 });
        mono(k, yx + 2, bottom + 1.2 * em, String(yr), 0.8 * em);
        cap(k, yx + 2, bottom + 2.1 * em, T.role[lang][i], em);
      }
    });
    const fx = x + 2 * yw + (4 / 365) * yw + 1; // 2025년 1월 5일
    k.line([[fx, y + 0.3 * em], [fx, bottom]], { ink: 'ink', w: 2, c: MARK });
    const est = [...T.fee[lang]].reduce((a, c) => a + (c.charCodeAt(0) > 0x2e80 ? 0.6 : 0.375), 0) * em;
    const fits = fx + 0.5 * em + est <= x + w;
    cap(k, fx + (fits ? 0.5 : -0.5) * em, y + 1.0 * em, T.fee[lang], em, { ink: 'ink', w: 700, anchor: fits ? 'start' : 'end' });
    return [];
  },
  alt: (_s, lang) => `${T.tlAlt[lang]}. ${TL_YEARS.map((yr, i) => `${yr}: ${T.role[lang][i]}`).join(', ')}. ${T.fee[lang]}.`,
};

export const nyc: PaperFigure[] = [answers, cum, airports, months, zone, timeline];
