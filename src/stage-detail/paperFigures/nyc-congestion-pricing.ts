// NYC 혼잡통행료 결과 종이의 그림. 숫자는 src/data/nyc-congestion-pricing/*.csv(분석 결과의 집계값, 그대로 복사)와 본문(en.md·ko.md)에서만 온다.
//   q4_monthly_share.csv · q4_share_results.csv: 혼잡 구역 비중(월별, 기간별 변화·기준선·여유)   q1_cumulative_share.csv · q1_concentration.csv: 픽업 누적 비중
//   q3_monthly_decision_primary.csv · q3_pooled_regression.csv: 주말 밤(달마다 여유, 합친 효과)   q2_airport_top5_vs_overall.csv: 공항 목적지
// 그림 안 라벨(새 문구)은 이 파일의 T에 영·한으로 둔다. 쓰지 않는 값: 신뢰구간·p값 열, 옐로캡 2026년 비중의 수준 값(본문 숫자 확인 중)
import concCsv from '../../data/nyc-congestion-pricing/q1_concentration.csv?raw';
import cumCsv from '../../data/nyc-congestion-pricing/q1_cumulative_share.csv?raw';
import airCsv from '../../data/nyc-congestion-pricing/q2_airport_top5_vs_overall.csv?raw';
import monthsCsv from '../../data/nyc-congestion-pricing/q3_monthly_decision_primary.csv?raw';
import pooledCsv from '../../data/nyc-congestion-pricing/q3_pooled_regression.csv?raw';
import monthlyCsv from '../../data/nyc-congestion-pricing/q4_monthly_share.csv?raw';
import resultsCsv from '../../data/nyc-congestion-pricing/q4_share_results.csv?raw';
import type { Kit, Pt } from '../blueprintKit';
import type { Region } from '../paperText';
import type { Lang, PaperFigure } from './index';

const MARK = '#309185'; // 강조색(도형만): 표지 택시 색(#6fcfc3)과 같은 색상을 종이 위 대비 3:1이 되게 어둡게 한 값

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
const T = {
  q: { en: ['WHERE ARE THE PICKUPS?', 'WHERE DO AIRPORT TRIPS END?', 'ARE WEEKEND NIGHTS DIFFERENT?', 'DID TRIPS MOVE AWAY FROM THE ZONE?'], ko: ['픽업은 어디에 몰려 있나?', '공항에서 출발한 운행은 어디서 끝나나?', '주말 밤은 다른가?', '운행이 혼잡 구역에서 멀어졌나?'] },
  qBig: { en: [`${N80.yellow} zones`, 'HVFHV', ppU(pp(POOLED.yellow, true), 'en'), ppU(pp(RES.fhvhv.main), 'en')], ko: [`${N80.yellow}개 구역`, 'HVFHV', ppU(pp(POOLED.yellow, true), 'ko'), ppU(pp(RES.fhvhv.main), 'ko')] },
  qSub: { en: ['hold 80% of yellow-taxi pickups', 'gets destination zones named', 'yellow taxis, all 12 months', 'HVFHV, 2024 → 2026'], ko: ['옐로캡 픽업의 80%를 차지', '기사 안내에 목적지 구역을 적음', '옐로캡, 12개월 모두', 'HVFHV, 2024 → 2026년'] },
  qMore: {
    en: [
      `${N80.yellow} zones hold 80% of yellow-taxi pickups; HVFHV need ${N80.fhvhv}.`,
      'By the rule set in advance, HVFHV trips from JFK and LaGuardia get destination zones named in driver guidance. Yellow taxis from the same airports do not.',
      `The night share of trips is higher on weekends in all 12 months: ${ppU(pp(POOLED.yellow, true), 'en')} for yellow taxis, ${ppU(pp(POOLED.fhvhv, true), 'en')} for HVFHV.`,
      `The zone’s share fell: ${ppU(pp(RES.yellow.main), 'en')} for yellow taxis, ${ppU(pp(RES.fhvhv.main), 'en')} for HVFHV. It is a before-and-after comparison, so the effect of the fee cannot be separated out.`,
    ],
    ko: [
      `옐로캡은 ${N80.yellow}개 구역이 픽업의 80%를 차지하고, HVFHV는 ${N80.fhvhv}개 구역이 필요합니다.`,
      '미리 정한 규칙에 따르면 HVFHV의 JFK·LaGuardia 출발 운행은 기사 안내에 목적지 구역을 적습니다. 같은 공항의 옐로캡은 적지 않습니다.',
      `야간 운행 비중은 12개월 모두 주말이 더 높습니다. 옐로캡 ${ppU(pp(POOLED.yellow, true), 'ko')}, HVFHV ${ppU(pp(POOLED.fhvhv, true), 'ko')}입니다.`,
      `혼잡 구역 비중이 줄었습니다. 옐로캡 ${ppU(pp(RES.yellow.main), 'ko')}, HVFHV ${ppU(pp(RES.fhvhv.main), 'ko')}입니다. 전후 비교라서 요금의 효과를 따로 떼어낼 수는 없습니다.`,
    ],
  },
  zoneTitle: { en: 'SHARE OF TRIPS STARTING OR ENDING IN THE ZONE, % · JANUARY–SEPTEMBER', ko: '혼잡 구역에서 출발하거나 도착한 운행의 비중, % · 1~9월' },
  choose: { en: 'choose', ko: '고르기' },
  service: { en: 'Service', ko: '서비스' },
  axisNote: { en: 'axis does not start at zero', ko: '축이 0에서 시작하지 않습니다' },
  mon: { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'], ko: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월'] },
  zoneCells: { en: ['2024 → 2026, January–September', '2023 → 2024, with no fee', 'left after subtracting that baseline'], ko: ['2024 → 2026년, 1~9월', '2023 → 2024년, 요금 없음', '이 기준선을 뺀 여유'] },
  limit: { en: 'This compares the same months of 2024 and 2026, so the effect of the fee cannot be separated out.', ko: '같은 달을 2024년과 2026년으로 비교했을 뿐이라, 요금의 효과를 따로 떼어낼 수 없습니다.' }, // 본문 08장 첫 문장 그대로
  cumTitle: { en: 'CUMULATIVE SHARE OF PICKUPS BY ZONE RANK, % · OCTOBER 2025 – SEPTEMBER 2026', ko: '구역 순위별 픽업 누적 비중, % · 2025년 10월~2026년 9월' },
  cumAxis: { en: 'zones, ranked by pickups', ko: '픽업이 많은 순서로 본 구역' },
  cumLabel: { en: 'Share of pickups, %', ko: '픽업 비중, %' },
  monthsTitle: { en: 'MARGIN OVER THE RULE, pp · EACH MONTH, MAIN DEFINITION', ko: '규칙을 넘은 여유, pp · 달마다, 기본 정의' },
  monthsSub: { en: 'weekend gap minus the largest Monday–Thursday gap · October 2025 – September 2026', ko: '주말과 평일의 차이에서 월~목 사이 가장 큰 차이를 뺀 값 · 2025년 10월~2026년 9월' },
  weakest: { en: 'weakest month: December 2025', ko: '가장 약한 달: 2025년 12월' },
  pooled: { en: 'pooled weekend effect', ko: '합친 주말 효과' },
  shares: { en: 'These are shares, so they also rise when daytime trips fall.', ko: '비중이라서 낮 운행이 줄어도 오릅니다.' }, // 본문 07장
  airTitle: { en: 'TOP-5 DESTINATIONS’ SHARE MINUS TOP-5 PICKUP ZONES’ SHARE, pp', ko: '상위 5개 목적지 비중 − 전체 상위 5개 픽업 구역 비중, pp' },
  airYes: { en: 'name destination zones', ko: '목적지 구역을 적음' },
  airNo: { en: 'do not name', ko: '적지 않음' },
  newark: {
    en: `Passes the rule, but ${NEWARK_PCT}% of its ${num(NEWARK.valid)} valid trips end at Newark airport itself. Nothing read into it.`,
    ko: `규칙상 적는 쪽이지만, 유효 ${num(NEWARK.valid)}건 중 ${NEWARK_PCT}%가 Newark 공항 안에서 끝납니다. 의미를 두지 않습니다.`,
  },
  airFoot: { en: 'The result does not say how useful the guidance is.', ko: '안내가 얼마나 쓸모 있는지까지 말해주는 결과는 아닙니다.' }, // 본문 07장
  tlTitle: { en: 'WHAT WAS COMPARED · JANUARY–SEPTEMBER OF THREE YEARS', ko: '비교한 기간 · 세 해의 1~9월' },
  role: { en: ['no fee', 'before', 'not used', 'after'], ko: ['요금 없음', '전', '쓰지 않음', '후'] },
  fee: { en: '5 January 2025: the fee begins', ko: '2025년 1월 5일: 요금 시작' },
  tlDrift: { en: '2023 → 2024: how much the share moves without a fee', ko: '2023 → 2024년: 요금 없이 비중이 움직이는 정도' },
  tlMain: { en: '2024 → 2026: the before-and-after comparison', ko: '2024 → 2026년: 전후 비교' },
  tlNote: { en: 'I did not use January–September 2025, so I cannot say when the change started.', ko: '2025년 1~9월은 쓰지 않아서 변화가 언제 시작됐는지 알 수 없습니다.' }, // 본문 08장
};
const monthsPass = (s: Sv, lang: Lang) => { const n = MONTHS[s].filter((m) => m.pass).length; return lang === 'ko' ? `12개월 중 ${n}개월 통과` : `${n} OF 12 MONTHS PASS`; };
const cumCaption = (th: number, lang: Lang) => (lang === 'ko'
  ? `${th}% 기준: 옐로캡 ${zonesAt('yellow', th)}개 구역, HVFHV ${zonesAt('fhvhv', th)}개 구역`
  : `At ${th}%: ${zonesAt('yellow', th)} zones for yellow taxis, ${zonesAt('fhvhv', th)} for HVFHV`);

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
const body = (k: Kit, x: number, y: number, s: string, em: number, maxW: number, size = 0.7, o: { ink?: 'ink' | 'ink2'; w?: 400 | 700 } = {}) => k.text(x, y, s, { size: size * em, lh: size * em * 1.35, font: 'body', ink: o.ink ?? 'ink2', w: o.w, maxW, soft: true });
/** 좁은 종이(모바일): 칸을 키우거나 줄을 나눈다 */
const narrow = (w: number, em: number) => w < 26 * em;

/** 01장: 질문 네 칸(하나 선택)과 그 답의 한 줄 설명. 처음에는 넷째 칸(전후 비교 주의 문장이 보이게). 숫자는 본문 01장에 있는 것만 */
const ANS = (w: number, em: number) => { const n = narrow(w, em); return { h: (n ? 7.4 : 6.6) * em, gap: 0.4 * em, box: (n ? 5.8 : 4.3) * em, sub: (n ? 1.7 : 0.9) * em }; }; // 좁은 종이: 아래 설명이 두 줄까지
const answers: PaperFigure = {
  id: 'answers',
  chapter: '01',
  at: 'end',
  withPrev: true,
  init: { q: '3' },
  height: (w, em) => { const a = ANS(w, em); return 2 * (a.h + a.gap) + 0.3 * em + a.box; },
  draw({ k, x, y, w, em, lang, state }) {
    const a = ANS(w, em);
    const sel = Number(state.q ?? 3);
    const cw = (w - a.gap) / 2;
    const regions: Region[] = [];
    T.q[lang].forEach((q, i) => {
      const cx = x + (i % 2) * (cw + a.gap);
      const cy = y + Math.floor(i / 2) * (a.h + a.gap);
      const on = i === sel;
      k.rect(cx, cy, cw, a.h, { ink: 'line', w: on ? 1.5 : 1, c: on ? MARK : undefined }, on ? { ink: 'ink', c: MARK, a: 0.2 } : { ink: 'ink', a: 0.03 });
      cap(k, cx + 0.6 * em, cy + 1.1 * em, `${i + 1}  ${q}`, em, { maxW: cw - 1.2 * em, w: on ? 700 : 400, ink: on ? 'ink' : 'ink2' });
      k.text(cx + 0.6 * em, cy + a.h - a.sub - 1.1 * em, T.qBig[lang][i], { size: (lang === 'ko' && i === 0 ? 1.45 : 1.7) * em, font: 'mono', w: 700 });
      cap(k, cx + 0.6 * em, cy + a.h - a.sub, T.qSub[lang][i], em, { maxW: cw - 1.2 * em });
      regions.push({ kind: 'press', key: 'q', value: String(i), on, label: q, x: cx, y: cy, w: cw, h: a.h });
    });
    const by0 = y + 2 * (a.h + a.gap) + 0.3 * em;
    k.rect(x, by0, w, a.box, { ink: 'line', w: 1 });
    body(k, x + 0.7 * em, by0 + 1.3 * em, T.qMore[lang][sel], em, w - 1.4 * em, 0.78, { ink: 'ink' });
    return regions;
  },
  alt: (state, lang) => T.qMore[lang][Number(state.q ?? 3)],
};

/** 07장 끝(차트 자리): 혼잡 구역 비중의 월별 선(1~9월, 세 해) + 서비스 고르기 + 변화·기준선·여유 + 한계 문장(큰 숫자만 보이면 요금 효과로 읽히므로 같은 그림 안에) */
const zoneAlt = (s: Sv, lang: Lang) => {
  const r = RES[s];
  const v = [pp(r.main), pp(r.drift), pp(r.margin, true)].map((n) => ppU(n, lang));
  return `${NAME[s][lang]}: ${T.zoneCells[lang].map((c, i) => `${c} ${v[i]}`).join(', ')}. ${T.limit[lang]}`;
};
const ZONE_BOX = (w: number, em: number) => (narrow(w, em) ? 4.8 : 3.6) * em;
const ZONE_TOP = (w: number, em: number) => (narrow(w, em) ? 22.9 : 21.7) * em; // 좁은 종이: 숫자 칸 라벨이 네 줄까지
const zone: PaperFigure = {
  id: 'zone',
  chapter: '07',
  at: 'chart',
  withPrev: true, // 마지막 불릿("규칙대로 가면 …")과 같은 쪽에
  init: { service: 'yellow' },
  height: (w, em) => ZONE_TOP(w, em) + ZONE_BOX(w, em),
  draw({ k, x, y, w, em, lang, state }) {
    const s: Sv = state.service === 'fhvhv' ? 'fhvhv' : 'yellow';
    const t = cap(k, x, y + 0.9 * em, T.zoneTitle[lang], em, { maxW: w }).y;
    const ty = t + 0.3 * em;
    const bw = 6.6 * em;
    const bh = 1.5 * em;
    const regions: Region[] = SV.map((v, i) => {
      const on = v === s;
      k.rect(x + i * bw, ty, bw, bh, { ink: 'ink', w: 1 }, on ? { ink: 'ink', c: MARK, a: 0.4 } : undefined);
      k.text(x + i * bw + bw / 2, ty + 1.0 * em, NAME[v][lang], { size: 0.68 * em, font: 'mono', w: on ? 700 : 400, anchor: 'middle' });
      return { kind: 'press', key: 'service', value: v, on, label: NAME[v][lang], x: x + i * bw, y: ty, w: bw, h: bh };
    });
    tag(k, x + 2 * bw + 0.7 * em, ty + 1.0 * em, T.choose[lang], em);
    const styles = [{ ink: 'ink', w: 1, a: 0.4 }, { ink: 'ink', w: 1.5, dash: [4, 3] }, { ink: 'ink', w: 2.5 }] as const;
    YEARS.forEach((yr, i) => { const lx = x + w - (3 - i) * 4.6 * em; k.line([[lx, y + 5.25 * em], [lx + 1.6 * em, y + 5.25 * em]], { ...styles[i], dash: i === 1 ? [4, 3] : undefined }); cap(k, lx + 1.9 * em, y + 5.5 * em, String(yr), em, { ink: 'ink' }); });
    const left = x + 2.2 * em;
    const top = y + 6.6 * em;
    const base = y + 14.6 * em;
    const all = YEARS.flatMap((yr) => MONTHLY[s][yr]);
    const lo = Math.floor(Math.min(...all) / 2) * 2;
    const hi = Math.ceil(Math.max(...all) / 2) * 2;
    const X = (i: number) => left + 0.6 * em + (i / 8) * (x + w - left - 1.4 * em);
    const Y = (v: number) => base - ((v - lo) / (hi - lo)) * (base - top);
    for (let v = lo; v <= hi; v += 2) { k.rect(left, Y(v), x + w - left, 1, undefined, { ink: 'ink', a: v === lo ? 0.3 : 0.08 }); cap(k, left - 0.4 * em, Y(v) + 0.22 * em, String(v), em, { anchor: 'end' }); }
    T.mon[lang].forEach((m, i) => cap(k, X(i), base + 1.05 * em, m, em, { anchor: 'middle' }));
    const pts = (yr: number) => MONTHLY[s][yr].map((v, i): Pt => [X(i), Y(v)]);
    k.line(pts(2023), { ink: 'ink', w: 1, a: 0.4 });
    k.line(pts(2024), { ink: 'ink', w: 1.5, dash: [4, 3] });
    k.line(pts(2026), { ink: 'ink', w: 9, c: MARK, a: 0.55, cap: 'round' }); // 굵은 바탕 띠(곱하기 합성이라 검은 선 아래에 둔다)
    k.line(pts(2026), { ink: 'ink', w: 2.5 });
    pts(2026).forEach(([px, py]) => k.circle(px, py, 0.2 * em, { ink: 'ink', w: 1.5 }, { ink: 'bg' }));
    cap(k, x + w, base + 2.1 * em, T.axisNote[lang], em, { anchor: 'end' });
    // 숫자 세 칸: 변화, 기준선, 여유
    const cy = y + 17.3 * em;
    const r = RES[s];
    const cw = w / 3;
    k.rect(x, cy, w, 1, undefined, { ink: 'line' });
    [pp(r.main), pp(r.drift), pp(r.margin, true)].forEach((n, i) => {
      const cx = x + i * cw + (i ? 0.6 * em : 0);
      if (i) k.rect(x + i * cw, cy + 1, 1, ZONE_TOP(w, em) - 18.1 * em, undefined, { ink: 'line' });
      k.text(cx, cy + 1.6 * em, ppU(n, lang), { size: 1.15 * em, font: 'mono', w: 700 });
      cap(k, cx, cy + 2.5 * em, T.zoneCells[lang][i], em, { maxW: cw - 1.0 * em });
    });
    const ly = y + ZONE_TOP(w, em);
    const bh2 = ZONE_BOX(w, em);
    k.rect(x, ly, w, bh2 - 1, { ink: 'ink', w: 1.5 });
    body(k, x + 0.7 * em, ly + 1.4 * em, T.limit[lang], em, w - 1.4 * em, 0.86, { ink: 'ink', w: 700 });
    return regions;
  },
  alt: (state, lang) => zoneAlt(state.service === 'fhvhv' ? 'fhvhv' : 'yellow', lang),
};

/** 07장 픽업 불릿 뒤: 순위별 픽업 누적 비중(옐로캡 굵게, HVFHV 점선) + 세로로 끄는 기준선(그 비중을 채우는 구역 수) */
const CUMD = { min: 10, max: 95, step: 5, snaps: [50, 80] };
const cum: PaperFigure = {
  id: 'cum',
  chapter: '07',
  at: '0.0',
  init: { th: 80 },
  height: (_w, em) => 21.6 * em,
  draw({ k, x, y, w, em, lang, state, hint }) {
    const th = Number(state.th ?? 80);
    const t = cap(k, x, y + 0.9 * em, T.cumTitle[lang], em, { maxW: w }).y;
    tag(k, x, t + 0.5 * em, hint.drag, em);
    const left = x + 2.2 * em;
    const top = y + 5.6 * em;
    const base = y + 16.6 * em;
    const right = x + w - 2.8 * em;
    const N = CUM.yellow.length;
    const X = (r: number) => left + ((r - 1) / (N - 1)) * (right - left);
    const Y = (v: number) => base - (v / 100) * (base - top);
    for (const v of [0, 50, 100]) { k.rect(left, Y(v), right - left, 1, undefined, { ink: 'ink', a: v ? 0.08 : 0.3 }); cap(k, left - 0.4 * em, Y(v) + 0.22 * em, String(v), em, { anchor: 'end' }); }
    for (const r of [1, 50, 100, 150, 200, 250]) cap(k, X(r), base + 1.05 * em, String(r), em, { anchor: 'middle' });
    cap(k, right, base + 2.1 * em, T.cumAxis[lang], em, { anchor: 'end' });
    k.line(CUM.fhvhv.map((v, i): Pt => [X(i + 1), Y(v)]), { ink: 'ink', w: 1.5, dash: [4, 3] });
    k.line(CUM.yellow.map((v, i): Pt => [X(i + 1), Y(v)]), { ink: 'ink', w: 2.5 });
    k.line([[X(165), Y(34)], [X(180), Y(34)]], { ink: 'ink', w: 2.5 });
    cap(k, X(185), Y(34) + 0.22 * em, NAME.yellow[lang], em, { ink: 'ink', w: 700 });
    k.line([[X(165), Y(22)], [X(180), Y(22)]], { ink: 'ink', w: 1.5, dash: [4, 3] });
    cap(k, X(185), Y(22) + 0.22 * em, NAME.fhvhv[lang], em, { ink: 'ink' });
    // 기준선(세로로 끈다)과 두 곡선이 만나는 자리
    const ly = Y(th);
    k.rect(left, ly - 1.25, right - left, 2.5, undefined, { ink: 'ink', c: MARK });
    k.rect(right - 0.2 * em, ly - 0.7 * em, 0.9 * em, 1.4 * em, undefined, { ink: 'ink', c: MARK });
    k.text(right + 0.9 * em, ly + 0.28 * em, `${th}%`, { size: 0.78 * em, font: 'mono', w: 700 });
    SV.forEach((s) => {
      const dx = X(zonesAt(s, th));
      k.line([[dx, ly], [dx, base]], { ink: 'ink', w: 1, dash: [2, 2] });
      k.circle(dx, ly, 0.24 * em, undefined, { ink: 'ink' });
      if (base - ly > 1.4 * em) k.text(dx + 0.35 * em, base - 0.45 * em, String(zonesAt(s, th)), { size: 0.85 * em, font: 'mono', w: 700 });
    });
    const cy = y + 19.4 * em;
    k.rect(x, cy, w, 2.2 * em, { ink: 'line', w: 1 });
    cap(k, x + 0.6 * em, cy + 1.35 * em, cumCaption(th, lang), em, { maxW: w - 1.2 * em, ink: 'ink' });
    return [{ kind: 'drag', key: 'th', axis: 'y', min: CUMD.min, max: CUMD.max, step: CUMD.step, snaps: CUMD.snaps, value: th, valueText: cumCaption(th, lang), label: T.cumLabel[lang], x: left, y: Y(CUMD.max), w: right + 0.7 * em - left, h: Y(CUMD.min) - Y(CUMD.max) }];
  },
  alt: (state, lang) => cumCaption(Number(state.th ?? 80), lang),
};

/** 07장 주말 밤 불릿 뒤: 서비스별 12개월 띠(칸 = 그 달의 여유), 가장 약한 2025년 12월 강조 + 합친 주말 효과. 넓은 종이는 12칸 한 줄, 좁은 종이는 6칸 두 줄 */
const MCOLS = (w: number, em: number) => (w / 12 >= 2.3 * em ? 12 : 6);
const MCELL = 2.9;
const monthsH = (w: number, em: number) => { const n = 12 / MCOLS(w, em); return (4.2 + 2 * (1.0 + n * (MCELL + 0.15) + 0.7) + 1.3 + 4.3 + 1.6) * em; };
const monthName = (m: string, lang: Lang) => (lang === 'ko' ? String(+m.slice(5)) : 'JFMAMJJASOND'[+m.slice(5) - 1]);
const months: PaperFigure = {
  id: 'months',
  chapter: '07',
  at: '0.2',
  height: monthsH,
  draw({ k, x, y, w, em, lang }) {
    cap(k, x, y + 0.9 * em, T.monthsTitle[lang], em, { maxW: w });
    cap(k, x, y + 1.9 * em, T.monthsSub[lang], em, { maxW: w });
    const cols = MCOLS(w, em);
    const cw = w / cols;
    const h = MCELL * em;
    const max = Math.max(...SV.flatMap((s) => MONTHS[s].map((m) => m.margin)));
    let cy = y + 4.2 * em;
    for (const s of SV) {
      cap(k, x, cy + 0.6 * em, `${NAME[s][lang].toUpperCase()} · ${monthsPass(s, lang)}`, em, { ink: 'ink', w: 700 });
      cy += 1.0 * em;
      MONTHS[s].forEach((m, i) => {
        const weak = m.m === WEAK;
        const cx = x + (i % cols) * cw;
        const ry = cy + Math.floor(i / cols) * (h + 0.15 * em);
        k.rect(cx + 1, ry, cw - 2, h, weak ? { ink: 'ink', w: 1.5 } : undefined, weak ? { ink: 'ink', c: MARK, a: 0.55 } : { ink: 'ink', a: 0.06 + 0.3 * (m.margin / max) });
        cap(k, cx + cw / 2, ry + 0.95 * em, monthName(m.m, lang), em, { anchor: 'middle' });
        k.text(cx + cw / 2, ry + 2.15 * em, m.margin.toFixed(2), { size: 0.6 * em, font: 'mono', w: weak ? 700 : 400, anchor: 'middle' });
      });
      cy += (12 / cols) * (h + 0.15 * em) + 0.7 * em;
    }
    cap(k, x + w, cy + 0.3 * em, T.weakest[lang], em, { anchor: 'end', ink: 'ink', w: 700 });
    const by0 = cy + 1.3 * em;
    const hw = w / 2;
    k.rect(x, by0, w, 1, undefined, { ink: 'line' });
    SV.forEach((s, i) => {
      const cx = x + i * hw + (i ? 0.6 * em : 0);
      if (i) k.rect(x + hw, by0 + 1, 1, 3.6 * em, undefined, { ink: 'line' });
      k.text(cx, by0 + 1.6 * em, ppU(pp(POOLED[s], true), lang), { size: 1.25 * em, font: 'mono', w: 700 });
      cap(k, cx, by0 + 2.5 * em, `${NAME[s][lang]}, ${T.pooled[lang]}`, em, { maxW: hw - em });
    });
    body(k, x, by0 + 4.3 * em + 0.9 * em, T.shares[lang], em, w, 0.78, { ink: 'ink' });
    return [];
  },
  alt: (_s, lang) => `${SV.map((s) => `${NAME[s][lang]}: ${monthsPass(s, lang)}, ${T.pooled[lang]} ${ppU(pp(POOLED[s], true), lang)}`).join('. ')}. ${T.weakest[lang]} (${SV.map((s) => ppU(pp(MONTHS[s].find((m) => m.m === WEAK)!.margin), lang)).join(', ')}). ${T.shares[lang]}`,
};

/** 07장 공항 불릿 뒤: 공항 × 서비스 행렬(상위 5개 목적지 비중 − 전체 상위 5개 픽업 구역 비중, 판정). 옐로캡 Newark는 주의 문장과 함께, HVFHV Newark(유효 운행이 적어 판정 없음)는 칸이 없다 */
const AIRPORTS = ['JFK', 'LaGuardia'];
const AIRH = (w: number, em: number) => { const n = narrow(w, em); return { cell: (n ? 4.6 : 3.7) * em, newark: (n ? 7.2 : 5.6) * em }; };
const airports: PaperFigure = {
  id: 'airports',
  chapter: '07',
  at: '0.1',
  height: (w, em) => { const a = AIRH(w, em); return 4.1 * em + 2 * (a.cell + 0.4 * em) + a.newark + 2.6 * em; },
  draw({ k, x, y, w, em, lang }) {
    const a = AIRH(w, em);
    const t = cap(k, x, y + 0.9 * em, T.airTitle[lang], em, { maxW: w }).y;
    const lw = 5.6 * em;
    const gap = 0.4 * em;
    const cw = (w - lw - gap) / 2;
    let cy = Math.max(y + 4.1 * em, t + 1.4 * em);
    SV.forEach((s, i) => cap(k, x + lw + i * (cw + gap) + 0.6 * em, cy - 0.5 * em, NAME[s][lang].toUpperCase(), em, { ink: 'ink', w: 700 }));
    for (const ap of AIRPORTS) {
      k.text(x, cy + a.cell / 2 + 0.3 * em, ap, { size: 0.85 * em, font: 'body', w: 700 });
      SV.forEach((s, i) => {
        const r = AIR(s, ap);
        const cx = x + lw + i * (cw + gap);
        k.rect(cx, cy, cw, a.cell, { ink: r.name ? 'ink' : 'line', w: r.name ? 1.5 : 1 }, r.name ? { ink: 'ink', c: MARK, a: 0.4 } : { ink: 'ink', a: 0.03 });
        k.text(cx + 0.6 * em, cy + 1.75 * em, ppU(pp(r.delta, true), lang), { size: 1.2 * em, font: 'mono', w: 700 });
        cap(k, cx + 0.6 * em, cy + 2.9 * em, r.name ? T.airYes[lang] : T.airNo[lang], em, { ink: 'ink', w: r.name ? 700 : 400, maxW: cw - 1.2 * em });
      });
      cy += a.cell + gap;
    }
    k.text(x, cy + 1.6 * em, 'Newark', { size: 0.85 * em, font: 'body', w: 700, ink: 'ink2' });
    k.rect(x + lw, cy, cw, a.newark, { ink: 'line', w: 1, dash: [4, 3] });
    k.text(x + lw + 0.6 * em, cy + 1.5 * em, ppU(pp(NEWARK.delta, true), lang), { size: 0.85 * em, font: 'mono', w: 700, ink: 'ink2' });
    body(k, x + lw + 0.6 * em, cy + 2.6 * em, T.newark[lang], em, cw - 1.2 * em, 0.62, { ink: 'ink' });
    body(k, x, cy + a.newark + 1.4 * em, T.airFoot[lang], em, w, 0.78, { ink: 'ink' });
    return [];
  },
  alt: (_s, lang) => `${T.airTitle[lang]}. ${AIRPORTS.flatMap((ap) => SV.map((s) => { const r = AIR(s, ap); return `${ap}, ${NAME[s][lang]}: ${ppU(pp(r.delta, true), lang)}, ${r.name ? T.airYes[lang] : T.airNo[lang]}`; })).join('. ')}. Newark, ${NAME.yellow[lang]}: ${T.newark[lang]} ${T.airFoot[lang]}`,
};

/** 08장 첫 문단 뒤: 비교한 기간(세 해의 1~9월)과 쓰지 않은 2025년 1~9월, 요금 시작일. 날짜와 연도는 본문 03·08·10장 */
const TL_YEARS = [2023, 2024, 2025, 2026];
const timeline: PaperFigure = {
  id: 'timeline',
  chapter: '08',
  at: 0,
  height: (w, em) => (narrow(w, em) ? 21.6 : 19.2) * em,
  draw({ k, x, y, w, em, lang }) {
    cap(k, x, y + 0.9 * em, T.tlTitle[lang], em, { maxW: w });
    const top = y + 4.4 * em;
    const h = 2.6 * em;
    const yw = w / 4;
    const bw = (9 / 12) * yw - 2;
    TL_YEARS.forEach((yr, i) => {
      const yx = x + i * yw;
      k.rect(yx + 1, top, yw - 2, h, { ink: 'line', w: 1 });
      if (yr === 2025) { k.rect(yx + 1, top, bw, h, { ink: 'ink', w: 1.2, dash: [4, 3] }); k.hatch(yx + 1, top, bw, h, 0.5 * em, { ink: 'ink', w: 1, a: 0.25 }); }
      else k.rect(yx + 1, top, bw, h, undefined, yr === 2026 ? { ink: 'ink', c: MARK, a: 0.75 } : { ink: 'ink', a: yr === 2024 ? 0.55 : 0.22 });
      k.text(yx + 2, top + h + 1.3 * em, String(yr), { size: 0.85 * em, font: 'mono', w: 700 });
      cap(k, yx + 2, top + h + 2.3 * em, T.role[lang][i], em, { ink: yr === 2025 ? 'ink' : 'ink2', w: yr === 2025 ? 700 : 400, maxW: yw - 4 });
    });
    const fx = x + 2 * yw + (4 / 365) * yw + 1; // 2025년 1월 5일
    k.line([[fx, top - 1.5 * em], [fx, top + h + 0.3 * em]], { ink: 'ink', w: 2, c: MARK });
    cap(k, x + w, top - 0.9 * em, T.fee[lang], em, { ink: 'ink', w: 700, anchor: 'end' });
    k.line([[fx, top - 1.5 * em], [fx + 0.5 * em, top - 1.5 * em]], { ink: 'ink', w: 2, c: MARK });
    const b1 = top + h + 4.2 * em;
    k.path([[[x + 2, b1 - 0.4 * em], [x + 2, b1], [x + 2 * yw - 4, b1], [x + 2 * yw - 4, b1 - 0.4 * em]]], { ink: 'ink', w: 1 });
    const c1 = cap(k, x + yw, b1 + 1.1 * em, T.tlDrift[lang], em, { anchor: 'middle', maxW: 2 * yw - em }).y;
    const b2 = Math.max(b1 + 3.4 * em, c1 + 0.9 * em);
    k.path([[[x + yw + 2, b2 - 0.4 * em], [x + yw + 2, b2], [x + w - 2, b2], [x + w - 2, b2 - 0.4 * em]]], { ink: 'ink', w: 1.5 });
    const c2 = cap(k, x + 2.5 * yw, b2 + 1.1 * em, T.tlMain[lang], em, { anchor: 'middle', ink: 'ink', w: 700, maxW: 3 * yw - em }).y;
    body(k, x, c2 + 1.6 * em, T.tlNote[lang], em, w, 0.78, { ink: 'ink' });
    return [];
  },
  alt: (_s, lang) => `${T.tlTitle[lang]}: ${TL_YEARS.map((yr, i) => `${yr} ${T.role[lang][i]}`).join(', ')}. ${T.fee[lang]}. ${T.tlNote[lang]}`,
};

export const nyc: PaperFigure[] = [answers, cum, airports, months, zone, timeline];
