// 뉴욕 택시 트립 결과 종이의 그림. 숫자는 src/data/nyc-taxi-trips/*.csv(분석 결과의 집계값, 그대로 복사)와 본문(en.md·ko.md)에서만 온다.
//   q4_monthly_share.csv · q4_share_results.csv: 혼잡 구역 비중(월별, 기간별 변화·기준선·여유)   q1_cumulative_share.csv · q1_concentration.csv: 픽업 누적 비중
//   q3_monthly_decision_primary.csv · q3_pooled_regression.csv: 주말 밤(달마다 여유, 합친 효과)   q2_airport_top5_vs_overall.csv: 공항 목적지
//   q1_top5_zones.csv · q1_guidance_list_sizes.csv: 픽업 상위 5개 구역, 시간대별 안내 목록 크기   q2_airport_top5_destinations.csv: 공항 목적지 상위 5개
// 종이는 질문별 구획(nycSections: 한 쪽에 질문 하나)이다. 그림 안 라벨은 이 파일의 T에, 구획의 글은 nycSections에 영·한으로 둔다. 쓰지 않는 값: 신뢰구간·p값 열, 옐로캡 2026년 비중의 수준 값(본문 숫자 확인 중)
import concCsv from '../../data/nyc-taxi-trips/q1_concentration.csv?raw';
import cumCsv from '../../data/nyc-taxi-trips/q1_cumulative_share.csv?raw';
import sizesCsv from '../../data/nyc-taxi-trips/q1_guidance_list_sizes.csv?raw';
import top5Csv from '../../data/nyc-taxi-trips/q1_top5_zones.csv?raw';
import destCsv from '../../data/nyc-taxi-trips/q2_airport_top5_destinations.csv?raw';
import airCsv from '../../data/nyc-taxi-trips/q2_airport_top5_vs_overall.csv?raw';
import monthsCsv from '../../data/nyc-taxi-trips/q3_monthly_decision_primary.csv?raw';
import pooledCsv from '../../data/nyc-taxi-trips/q3_pooled_regression.csv?raw';
import monthlyCsv from '../../data/nyc-taxi-trips/q4_monthly_share.csv?raw';
import resultsCsv from '../../data/nyc-taxi-trips/q4_share_results.csv?raw';
import type { Kit, Pt } from '../blueprintKit';
import type { Region } from '../paperText';
import type { Lang, PaperFigure, PaperSection } from './index';

export const MARK = '#F7B731'; // 강조색(도형만): 표지 택시 마크, 청사진 강조색과 같은 값. 크림색 종이 위 대비가 낮아 글자에는 쓰지 않는다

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
const AIR = (s: Sv, a: string) => { const r = air.find((x) => x.service === s && x.airport.startsWith(a))!; return { top5: +r.top5_airport * 100, delta: +r.delta_pp, valid: +r.valid_destination_trips, same: +r.same_airport_destination, name: r.decision_point_estimate.startsWith('name') }; };
const NEWARK = AIR('yellow', 'Newark');
const NEWARK_PCT = ((NEWARK.same / NEWARK.valid) * 100).toFixed(1);
const AIRPORTS = ['JFK', 'LaGuardia'];
const conc = rows(concCsv);
/** 평소(하루 전체) 상위 5개 픽업 구역이 차지하는 비중(%) */
const TOP5_ALL = by((s) => +conc.find((r) => r.service === s && r.daypart === 'all')!.top5 * 100);
type Zone = { name: string; pct: number };
const ranked = (rs: Record<string, string>[]): Zone[] => [...rs].sort((a, b) => +a.rank - +b.rank).map((r) => ({ name: r.zone_name, pct: +r.share_pct }));
/** 서비스별 픽업 상위 5개 구역(이름, 비중 %) */
const TOP5 = by((s) => ranked(rows(top5Csv).filter((r) => r.service === s)));
const destRows = rows(destCsv);
/** 공항 출발 운행의 목적지 상위 5개 구역(목적지를 아는 운행 중 비중 %) */
const DEST = (s: Sv, a: string) => ranked(destRows.filter((r) => r.service === s && r.airport === a));
const DAYPARTS = ['all', 'overnight', 'morning', 'midday', 'evening', 'night'];
const sizeRows = rows(sizesCsv);
/** 시간대별 안내 목록의 구역 수(상시 + 계절), DAYPARTS 순서 */
const SIZES = by((s) => DAYPARTS.map((d) => { const r = sizeRows.find((x) => x.service === s && x.daypart === d)!; return { zones: +r.zones, standing: +r.standing, seasonal: +r.seasonal, cov: +r.coverage_pct }; }));
const pct = (v: number) => `${v.toFixed(2)}%`;
const num = (n: number) => n.toLocaleString('en-US');
const pp = (v: number, sign = false) => `${v < 0 ? '−' : sign ? '+' : ''}${Math.abs(v).toFixed(2)}`;
/** 본문 표기: en "2 pp", ko "2pp" */
const ppU = (v: string, lang: Lang) => (lang === 'ko' ? `${v}pp` : `${v} pp`);

if (import.meta.env.DEV) {
  const n = (s: Sv, k: string) => +conc.find((r) => r.service === s && r.daypart === 'all')![k];
  console.assert(monthly.length === 54 && cumRows.length === 526 && monthRows.length === 24 && air.length === 6, 'nyc figures: 행 수');
  console.assert(zonesAt('yellow', 80) === 36 && zonesAt('fhvhv', 80) === 128 && zonesAt('yellow', 50) === 17 && zonesAt('fhvhv', 50) === 60 && SV.every((s) => zonesAt(s, 80) === n(s, 'n80') && zonesAt(s, 50) === n(s, 'n50')), 'nyc figures: 누적 곡선의 구역 수가 본문(17·36, 60·128)과 다름');
  console.assert(pp(RES.yellow.main) === '−1.99' && pp(RES.fhvhv.main) === '−4.26' && pp(RES.yellow.drift) === '−0.18' && pp(RES.fhvhv.drift) === '−1.69' && pp(RES.yellow.margin, true) === '+1.81' && pp(RES.fhvhv.margin, true) === '+2.57', 'nyc figures: 혼잡 구역 변화·기준선·여유가 본문과 다름', RES);
  const weakest = (s: Sv) => [...MONTHS[s]].sort((a, b) => a.margin - b.margin)[0];
  console.assert(SV.every((s) => MONTHS[s].length === 12 && MONTHS[s].every((m) => m.pass) && weakest(s).m === WEAK) && pp(weakest('yellow').margin) === '4.27' && pp(weakest('fhvhv').margin) === '6.57', 'nyc figures: 달마다 여유가 본문(12개월 통과, 2025년 12월 4.27·6.57)과 다름');
  console.assert(pp(POOLED.yellow) === '13.12' && pp(POOLED.fhvhv) === '10.16', 'nyc figures: 합친 주말 효과가 본문과 다름', POOLED);
  console.assert(pp(AIR('fhvhv', 'JFK').delta, true) === '+4.54' && pp(AIR('fhvhv', 'LaGuardia').delta, true) === '+8.55' && pp(AIR('yellow', 'JFK').delta) === '−3.42' && pp(AIR('yellow', 'LaGuardia').delta) === '−1.06' && NEWARK_PCT === '97.7' && NEWARK.valid === 6109, 'nyc figures: 공항 값이 본문과 다름');
  const sum = (z: Zone[]) => z.reduce((t, v) => t + v.pct, 0);
  console.assert(SV.every((v) => TOP5[v].length === 5 && pct(sum(TOP5[v])) === pct(TOP5_ALL[v]) && pct(+air.find((r) => r.service === v)!.top5_overall * 100) === pct(TOP5_ALL[v])) && pct(TOP5_ALL.yellow) === '19.64%' && pct(TOP5_ALL.fhvhv) === '7.17%', 'nyc figures: 픽업 상위 5개 구역의 합이 기존 값(19.64, 7.17)과 다름', TOP5);
  // 목적지 CSV는 소수 둘째 자리로 반올림한 값이라 합은 0.02 안에서 맞춘다(옐로캡 JFK: 반올림 합 16.23, 원값 16.22)
  console.assert(SV.every((v) => AIRPORTS.every((a) => DEST(v, a).length === 5 && Math.abs(sum(DEST(v, a)) - AIR(v, a).top5) < 0.02 && Math.abs(sum(DEST(v, a)) - sum(TOP5[v]) - AIR(v, a).delta) < 0.02)), 'nyc figures: 공항 목적지 상위 5개의 합이 airports 그림의 값과 다름');
  console.assert(SV.every((v) => SIZES[v].every((z) => z.zones === z.standing + z.seasonal)) && SIZES.yellow[0].zones === zonesAt('yellow', 50) && SIZES.fhvhv[0].zones === 43 && SIZES.yellow[0].cov === 50 && SIZES.fhvhv[0].cov === 40, 'nyc figures: 안내 목록 크기가 본문(17, 43)과 다름', SIZES);
}

// ---- 문구(새 라벨, 영·한). ko는 ko.md의 말을 따른다 ----
const NAME: Record<Sv, Record<Lang, string>> = { yellow: { en: 'Yellow taxis', ko: '옐로캡' }, fhvhv: { en: 'HVFHV', ko: 'HVFHV' } };
const PASS = Math.min(...SV.map((s) => MONTHS[s].filter((m) => m.pass).length));
/** 본문에만 있는 값(CSV 없음). 본문 07장을 고치면 여기도 같이: S3의 의도한 해석에서 통과한 달 수(옐로캡, HVFHV) */
const BODY = { s3: [12, 11] };
const T = {
  ask: { en: 'Which zones, and which hours, should New York drivers be pointed to?', ko: '뉴욕 택시 기사에게 어느 구역, 어느 시간대를 안내해야 할까?' },
  cardsEmpty: { en: 'Press a question and its answer appears here.', ko: '질문을 누르면 답이 여기에 나옵니다.' },
  answer: { en: 'Answer', ko: '답' },
  decides: { en: 'decides', ko: '정하는 것' },
  cards: {
    en: [
      ['Where are the pickups?', 'which zones go on the guidance list', `Yellow taxis: the top 5 zones hold ${pct(TOP5_ALL.yellow)} of pickups. HVFHV: ${pct(TOP5_ALL.fhvhv)}.`],
      ['Where do trips that start at an airport end?', 'whether airport guidance names destination zones', 'Only HVFHV guidance names them.'],
      ['Are weekend nights different from weekday nights?', 'separate night guidance for weekdays and weekends, or not', 'In all 12 months the weekend night share is higher.'],
      ['Did congestion-zone trips fall after congestion pricing began?', 'whether to review guidance for the zone and its neighbours', 'Both services fell by more than their usual movement.'],
    ],
    ko: [
      ['픽업은 어디에 몰려 있나?', '안내 목록에 넣을 구역', `옐로캡은 상위 5개 구역에 픽업의 ${pct(TOP5_ALL.yellow)}, HVFHV는 ${pct(TOP5_ALL.fhvhv)}`],
      ['공항에서 출발한 운행은 어디서 끝나나?', '공항 안내에 목적지 구역 이름을 적을지', 'HVFHV만 적는다'],
      ['주말 밤은 평일 밤과 다른가?', '밤 안내를 평일용과 주말용으로 따로 만들지', '12개월 모두 주말 밤 비중이 더 높다'],
      ['혼잡통행료가 시작된 뒤 혼잡 구역 운행이 줄었나?', '혼잡 구역과 주변 구역의 안내를 다시 볼지', '두 서비스 모두 평소 움직임보다 더 줄었다'],
    ],
  },
  top5Title: { en: 'TOP 5 PICKUP ZONES’ SHARE · OF ALL VALID PICKUPS PER SERVICE · OCT 2025 – SEP 2026', ko: '상위 5개 구역의 픽업 비중 · 서비스별 유효 픽업 전체 중 · 2025년 10월~2026년 9월' },
  top5Line: { en: 'Yellow taxis are far more concentrated in a few places.', ko: '옐로캡이 훨씬 몇 곳에 몰려 있습니다.' },
  top5Bars: { en: 'top 5 zones, % of pickups', ko: '상위 5개 구역, 픽업 중 %' },
  cumHow: { en: 'Zones are stacked from the most pickups down. Drag the line to see how many zones it takes to reach that share.', ko: '구역을 픽업이 많은 순서로 쌓았을 때, 선을 끌면 그 비율을 채우는 데 몇 구역이 필요한지 보입니다.' },
  sizesTitle: { en: 'ZONES ON THE GUIDANCE LIST BY TIME OF DAY · BELOW: STANDING + SEASONAL', ko: '시간대별 안내 목록의 구역 수 · 아래 작은 글: 상시 + 계절' },
  sizesCov: { en: (c: number) => `covers ${c}%`, ko: (c: number) => `${c}% 기준` },
  dayparts: { en: ['all day', '00:00–05:59', '06:00–09:59', '10:00–15:59', '16:00–19:59', '20:00–23:59'], ko: ['하루 전체', '00~05:59', '06~09:59', '10~15:59', '16~19:59', '20~23:59'] },
  destSub: { en: 'The no. 1 destination of trips leaving JFK and LaGuardia (no. 2 only for yellow taxis from JFK, where no. 1 is JFK Airport itself).', ko: 'JFK·LaGuardia 출발 운행의 목적지 1위입니다(옐로캡 JFK에서만 2위, 1위는 JFK 공항 자신).' },
  destBars: { en: 'top 5 destination zones, % of trips with a known destination', ko: '목적지 상위 5개 구역, 목적지를 알 수 있는 운행 중 %' },
  destTotal: { en: 'top 5 total', ko: '상위 5개 합계' },
  destBase: { en: 'usual top-5 pickup share', ko: '평소 상위 5개 픽업 비중' },
  cumTitle: { en: 'CUMULATIVE SHARE OF PICKUPS BY ZONE RANK, % · OCTOBER 2025 – SEPTEMBER 2026', ko: '구역 순위별 픽업 누적 비중, % · 2025년 10월~2026년 9월' },
  cumAxis: { en: 'zones, ranked by pickups', ko: '픽업이 많은 순서로 본 구역' },
  cumLabel: { en: 'Share of pickups, %', ko: '픽업 비중, %' },
  airTitle: { en: 'AIRPORT TOP-5 DESTINATIONS’ SHARE MINUS THE USUAL TOP-5 PICKUP ZONES’ SHARE, pp', ko: '공항 목적지 상위 5개 비중 − 평소 상위 5개 픽업 구역 비중, pp' },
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
  monthsMore: { en: 'The weekend night share was higher.', ko: '주말 밤 비중이 더 높았습니다.' },
  monthsLegend: { en: 'margin, pp · Oct 2025 – Sep 2026 · weakest: Dec 2025', ko: '여유, pp · 2025년 10월~2026년 9월 · 가장 약한 달: 2025년 12월' },
  monthsHow: { en: 'margin = (weekend night share − weekday night share) − the largest gap among Monday to Thursday. Above 0, the month passes.', ko: '여유 = (주말 밤 비중 − 평일 밤 비중) − 월~목 요일끼리의 가장 큰 차이. 0보다 크면 그 달 통과.' },
  fri: { en: 'Count Friday night as a weekend night', ko: '금요일 밤을 주말 밤으로 세기' },
  friHero: { en: `${BODY.s3[0]} · ${BODY.s3[1]} of 12`, ko: `${BODY.s3[0]}개월 · ${BODY.s3[1]}개월` },
  friSub: { en: `yellow taxis ${BODY.s3[0]} of 12 months, HVFHV ${BODY.s3[1]} of 12 (the cells below stay on the main definition)`, ko: `옐로캡 ${BODY.s3[0]}개월, HVFHV ${BODY.s3[1]}개월 통과(아래 칸은 기본 정의 그대로)` },
  fallTitle: { en: 'SHARE OF TRIPS STARTING OR ENDING IN THE CONGESTION ZONE · JAN–SEP 2024 → 2026', ko: '혼잡 구역에서 출발하거나 도착한 운행의 비중 · 2024 → 2026년 1~9월' },
  fallLine: { en: 'Both fell by more than their usual movement.', ko: '평소 움직임보다 더 줄었습니다.' },
  choose: { en: 'choose', ko: '고르기' },
  zonePeriod: { en: '2024 → 2026, January–September', ko: '2024 → 2026년, 1~9월' },
  zoneBase: { en: 'usual movement (before the fee, 2023 → 2024)', ko: '평소 움직임(요금 전 2023 → 2024년)' },
  zoneMargin: { en: 'moved beyond the usual by', ko: '평소보다 더 움직인 만큼' },
  axisNote: { en: 'axis does not start at zero', ko: '축이 0에서 시작하지 않습니다' },
  mon: { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'], ko: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월'] },
  role: { en: ['no fee', 'before', 'Jan–Sep not used', 'after'], ko: ['혼잡통행료 없음', '전', '1~9월 쓰지 않음', '후'] },
  fee: { en: '5 January 2025: the fee begins', ko: '2025년 1월 5일: 혼잡통행료 시작' },
  tlAlt: { en: 'Compared: January–September of 2023, 2024 and 2026', ko: '비교한 기간: 2023·2024·2026년의 1~9월' },
};
const zoneSmall = (s: Sv, lang: Lang) => [`${T.zoneBase[lang]} ${ppU(pp(RES[s].drift), lang)}`, `${T.zoneMargin[lang]} ${ppU(pp(RES[s].margin, true), lang)}`];
const cumHead = (th: number, lang: Lang) => (lang === 'ko' ? `${th}%를 채우는 구역 수` : `ZONES FOR ${th}%`);
const cumCaption = (th: number, lang: Lang) => (lang === 'ko'
  ? `${th}% 기준: 옐로캡 ${zonesAt('yellow', th)}개 구역, HVFHV ${zonesAt('fhvhv', th)}개 구역`
  : `At ${th}%: ${zonesAt('yellow', th)} zones for yellow taxis, ${zonesAt('fhvhv', th)} for HVFHV`);

/**
 * 종이 구획(질문별 쪽): 1쪽 이 분석이 답하려는 것, 2~5쪽 질문 하나씩(질문 → 큰 답 → 근거 그림 → 풀이 → 한계), 6쪽 출처(본문 10장 그대로).
 * 읽는 사람은 뉴욕 택시도 이 분석도 모른다고 보고 쓴다. 숫자·사실은 본문(en.md·ko.md)과 src/data/nyc-taxi-trips/*.csv에 있는 것만. 본문을 고치면 여기도 같이.
 * 그림의 at은 구획의 블록 순서를 센다. src = 스크린리더가 그 쪽에서 읽는 본문 장
 */
export const nycSections: Record<Lang, PaperSection[]> = {
  en: [
    { id: 'intro', src: '01', title: 'What this analysis answers', blocks: [
      '>- I analyzed trip records separately for yellow taxis and for ^^high-volume for-hire vehicles (HVFHV)^^ such as Uber and Lyft.',
      'The assumed decision makers are a yellow-taxi fleet operations manager and an Uber/Lyft platform operations manager. Neither assigns drivers to zones; they give drivers ^^zone and time-of-day guidance^^ such as “this zone is busy at this hour”.',
      'The four questions are about how to build that guidance. For each, the decision rule was set ^^before the answer was seen^^.',
    ] },
    { id: 'q1', src: '07', title: 'Q1 Where are the pickups?', blocks: [
      '>> Taxi zones are the areas the TLC divides New York City into.',
      'This analysis uses ^^263^^ valid zones. Zones differ in size, so large zones have an advantage.',
      'The guidance list is the smallest set of zones that covers half of the pickups. For yellow taxis, ^^17 zones^^ cover 50%. HVFHV needs more than 30 zones for 50%, so by the rule the target drops to 40%, which takes 43. The targets differ, so 17 and 43 cannot be compared directly.',
      'A zone on the list in all 12 months is marked “^^standing^^”; one on it only in some months is “seasonal”, because the busy zones shift a little from month to month. Yellow taxis have 15 standing and 2 seasonal zones; HVFHV has 38 and 5.',
      'The lists above are for the whole day. Split by time of day, they hold 15 to 18 zones for yellow taxis and 33 to 51 for HVFHV.',
      '!! the lists come from one year of data, October 2025 to September 2026. Whether the same zones would be picked in another year was not checked.',
    ] },
    { id: 'q2', src: '07', title: 'Q2 Where do trips that start at an airport end?', blocks: [
      '>> The operations manager decides whether guidance for airport pickups should name the destination zones that get many of those trips.',
      'The rule: name them if the top five destinations’ share of trips leaving the airport is larger than ^^the usual top five pickup zones’ share^^. Naming zones is only worth it when airport trips are more concentrated than usual.',
      'The result: ^^HVFHV names them^^ (JFK +4.54 pp, LaGuardia +8.55 pp). Yellow taxis do not (−3.42 pp, −1.06 pp).',
      'A ^^pp^^ (percentage point) is the difference between two shares. Going from 20% to 30% is +10 pp.',
      'HVFHV trips are usually spread widely, at 7.17%, so its bar is low. Yellow taxis already have 19.64% in five zones. So part of the difference between the two services may come from the difference in the bar.',
      'The shares are among ^^trips with a known destination^^. For HVFHV, about 20% of JFK trips and about 13% of LaGuardia trips have no known destination and were left out.',
      '!! this only counts where trips go. Whether naming the zones in guidance helps drivers was not tested.',
    ] },
    { id: 'q3', src: '07', title: 'Q3 Are weekend nights different from weekday nights?', blocks: [
      '>- The operations manager decides whether night guidance is made separately for weekdays and weekends.',
      'Night is ^^22:00 to 04:59^^. The night share is the share of a day’s trips that start at night. Weekends are Saturday and Sunday; weekdays are Monday to Friday, without public holidays.',
      'The rule: make them separately if, in every one of the 12 months, the gap between the weekend and weekday night shares is larger than ^^the largest gap among ordinary weekdays^^ (Monday to Thursday).',
      'The result: under the main definition both services pass in all 12 months. Under the reading that counts Friday night as the weekend (the reading I chose), HVFHV passes in ^^11^^.',
      '!! these are shares, not counts. A night share also rises when daytime trips fall. Trips per night were not counted.',
    ] },
    { id: 'q4', src: '08', title: 'Q4 Did congestion-zone trips fall after congestion pricing began?', blocks: [
      '>> Since 5 January 2025, vehicles entering the congestion zone set by the MTA (the Central Business District, 38 taxi zones) pay a fee.',
      'The operations manager decides whether to review guidance for the zone and its neighbours.',
      'Shares move a little from year to year even without a fee. So the change across the two years before the fee (2023 → 2024) is taken as the “^^usual movement^^”, and it was decided in advance to call the before-and-after change (2024 → 2026) a “real shift” only if it is larger.',
      'The result: yellow taxis, usual −0.18 pp, before and after −1.99 pp. HVFHV, usual −1.69 pp, before and after −4.26 pp. Both are ^^real shifts^^.',
      'The comparison is January–September 2024 (before the fee) against January–September 2026 (after it); ^^January–September 2025^^ is not used in the comparison.',
      'So recommendation R3 says not to make a decision such as entering a new zone on this result alone, and to run a ^^follow-up analysis^^ first: add 2025 data, compare trip counts, add a comparison group, and check other year pairs.',
      '!! it is a before-and-after comparison, so the effect of the fee cannot be separated out. In June–September 2026 a new column (request_source) appears in the yellow-taxi files and the share rebounds, so a change in the data could also be the cause.',
    ] },
    { id: 'sources', src: '10' },
  ],
  ko: [
    { id: 'intro', src: '01', title: '이 분석이 답하려는 것', blocks: [
      '>- 옐로캡과, Uber·Lyft 같은 ^^고용량 호출 차량(HVFHV)^^의 운행 기록을 따로 분석했습니다.',
      '가정한 의사결정자는 옐로캡 차량 운영 관리자와 Uber·Lyft 플랫폼 운영 관리자입니다. 둘 다 기사를 구역에 배차하지 않습니다. 대신 기사에게 ‘이 구역은 이 시간에 바쁘다’ 같은 ^^구역·시간대 안내^^를 줍니다.',
      '네 질문은 이 안내를 어떻게 만들지 정하려는 것이고, 질문마다 ^^답을 보기 전에^^ 판단 규칙을 정해 두었습니다.',
    ] },
    { id: 'q1', src: '07', title: 'Q1 픽업은 어디에 몰려 있나?', blocks: [
      '>> 택시 구역은 TLC가 뉴욕시를 나눈 구획이고, 이 분석에 쓴 유효한 구역은 ^^263개^^입니다.',
      '구역마다 크기가 달라 큰 구역이 유리합니다.',
      '안내 목록은 픽업의 절반을 덮는 가장 작은 구역 묶음으로 정했습니다. 옐로캡은 ^^17개^^면 50%를 덮습니다. HVFHV는 50%에 30개가 넘게 필요해서, 규칙대로 기준을 40%로 낮췄고 43개입니다. 기준이 달라서 17과 43을 그대로 견줄 수는 없습니다.',
      '12개월 내내 목록에 드는 구역은 ‘^^상시^^’, 일부 달에만 드는 구역은 ‘계절’로 표시합니다. 바쁜 구역이 달마다 조금씩 달라서입니다. 옐로캡은 상시 15·계절 2, HVFHV는 상시 38·계절 5입니다.',
      '위 목록은 하루 전체 기준이고, 시간대별로 나누면 옐로캡 15~18개, HVFHV 33~51개입니다.',
      '!! 2025년 10월~2026년 9월 한 해 자료로 만든 목록입니다. 다른 해에도 같은 구역이 뽑힐지는 확인하지 않았습니다.',
    ] },
    { id: 'q2', src: '07', title: 'Q2 공항에서 출발한 운행은 어디서 끝나나?', blocks: [
      '>> 운영 관리자는 공항에서 태운 운행의 안내에 ‘이 목적지 구역이 많다’고 이름을 적을지 정합니다.',
      '규칙: 공항 출발 운행의 목적지 상위 5개 비중이 ^^평소 상위 5개 픽업 구역 비중^^보다 크면 적습니다. 공항 운행이 평소보다 더 몰려 있을 때만 이름을 적는 의미가 있기 때문입니다.',
      '결과: ^^HVFHV는 적고^^(JFK +4.54pp, LaGuardia +8.55pp), 옐로캡은 적지 않습니다(−3.42pp, −1.06pp).',
      '^^pp^^(퍼센트포인트)는 비율끼리의 차이입니다. 20%에서 30%가 되면 +10pp입니다.',
      'HVFHV는 평소 7.17%로 넓게 퍼져 있어서 기준이 낮습니다. 옐로캡은 평소에도 19.64%가 몰려 있습니다. 그래서 두 서비스의 차이 일부는 기준의 차이일 수 있습니다.',
      '비중은 ^^목적지를 알 수 있는 운행 중^^의 값입니다. HVFHV는 JFK 약 20%, LaGuardia 약 13%가 목적지 불명이라 빠졌습니다.',
      '!! 어디로 많이 가는지만 셌고, 안내에 적었을 때 기사에게 도움이 되는지는 시험하지 않았습니다.',
    ] },
    { id: 'q3', src: '07', title: 'Q3 주말 밤은 평일 밤과 다른가?', blocks: [
      '>- 운영 관리자는 밤 안내를 평일용과 주말용으로 따로 만들지 정합니다.',
      '밤은 ^^22시~04시 59분^^입니다. 밤 비중은 그날 운행 중 밤에 시작한 운행의 비율입니다. 주말은 토·일, 평일은 월~금(공휴일 제외)입니다.',
      '규칙: 12개월 모든 달에서 주말과 평일의 밤 비중 차이가, ^^평범한 평일끼리(월~목)의 가장 큰 차이^^보다 크면 따로 만듭니다.',
      '결과: 기본 정의에서 두 서비스 모두 12개월 통과. 금요일 밤을 주말로 세는 읽기(제가 고른 해석)에서는 HVFHV가 ^^11개월^^입니다.',
      '!! 건수가 아니라 비중입니다. 낮 운행이 줄어도 밤 비중은 올라갑니다. 하루 밤 운행 건수는 세지 않았습니다.',
    ] },
    { id: 'q4', src: '08', title: 'Q4 혼잡통행료가 시작된 뒤 혼잡 구역 운행이 줄었나?', blocks: [
      '>> 2025년 1월 5일부터 MTA가 정한 혼잡 구역(Central Business District, 택시 구역 38개)에 들어가는 차량에 통행료를 받습니다.',
      '운영 관리자는 혼잡 구역과 주변 구역의 안내를 다시 볼지 정합니다.',
      '요금이 없던 해에도 비중은 해마다 조금씩 움직입니다. 그래서 요금 전 두 해(2023 → 2024)의 변화를 ‘^^평소 움직임^^’으로 두고, 요금 전후(2024 → 2026)의 변화가 이보다 크면 ‘실제 이동’으로 보기로 미리 정했습니다.',
      '결과: 옐로캡 평소 −0.18pp, 전후 −1.99pp. HVFHV 평소 −1.69pp, 전후 −4.26pp. 둘 다 ^^실제 이동^^입니다.',
      '요금 전 2024년과 요금 후 2026년을 같은 1~9월끼리 비교했고, ^^2025년 1~9월^^은 비교에 쓰지 않았습니다.',
      '그래서 권고(R3)는 이 결과 하나로 사업개발 쪽의 새 구역 진출 같은 결정을 하지 말고, 먼저 ^^후속 분석^^(2025년 자료 추가, 운행 건수 비교, 비교 집단 추가, 다른 연도 쌍으로 확인)을 하자는 것입니다.',
      '!! 전후 비교라 요금의 효과만 따로 떼어낼 수 없습니다. 2026년 6~9월 옐로캡 파일에 새 열(request_source)이 생기며 비중이 되돌아와, 데이터가 바뀐 탓일 가능성도 남아 있습니다.',
    ] },
    { id: 'sources', src: '10' },
  ],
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

/** 고르기 단추 줄(여럿 중 하나). 돌려주는 값: 누르는 영역 */
const picks = (k: Kit, x: number, y: number, em: number, key: string, opts: [value: string, label: string][], cur: string, bw = 5.8 * em): Region[] => opts.map(([v, label], i) => {
  const on = v === cur;
  const bh = 1.4 * em;
  k.rect(x + i * bw, y, bw, bh, { ink: 'ink', w: 1 }, on ? { ink: 'ink', c: MARK, a: 0.4 } : undefined);
  mono(k, x + i * bw + bw / 2, y + 0.95 * em, label, 0.65 * em, { w: on ? 700 : 400, anchor: 'middle' });
  return { kind: 'press', key, value: v, on, label, x: x + i * bw, y, w: bw, h: bh };
});
const BAR_H = 1.15;
/** 구역 이름 + 가로 막대 + 값(%) 줄들: 첫 줄(1위)만 강조. max = 막대 끝에 해당하는 값. 돌려주는 값: 아래 끝 y */
const bars = (k: Kit, x: number, y: number, w: number, em: number, items: Zone[], max: number) => {
  const lw = Math.min(13.2 * em, w * 0.52);
  items.forEach((z, i) => {
    const ry = y + i * BAR_H * em;
    k.text(x, ry + 0.8 * em, z.name, { size: 0.7 * em, font: 'body', w: i ? 400 : 700 });
    const bw = ((w - lw - 3.4 * em) * z.pct) / max;
    k.rect(x + lw, ry + 0.2 * em, bw, 0.7 * em, undefined, i ? { ink: 'ink', a: 0.28 } : { ink: 'ink', c: MARK, a: 0.8 });
    mono(k, x + lw + bw + 0.4 * em, ry + 0.8 * em, z.pct.toFixed(2), 0.62 * em, { w: i ? 400 : 700 });
  });
  return y + items.length * BAR_H * em;
};
const svOf = (v: unknown): Sv => (v === 'fhvhv' ? 'fhvhv' : 'yellow');
const svOpts = (lang: Lang): [string, string][] => SV.map((s) => [s, NAME[s][lang]]);

/** 1쪽 맨 위: 이 분석의 큰 질문(글만, 왼쪽에 강조색 막대) */
/** 큰 질문의 글자(질문 단계): 1.7em, en은 제목 서체(이탤릭), ko는 본문 서체 600. 줄 수 어림(한글 ≈ 0.95em, 이탤릭 ≈ 0.42em, 여유 12%)으로 높이를 잡는다 */
const ASK = 1.6;
const ASK_H = (w: number, em: number, lang: Lang) => (Math.ceil((T.ask[lang].length * (lang === 'ko' ? 0.95 : 0.42) * ASK * em * 1.12) / (w - 0.95 * em)) * ASK * 1.25 + 0.5) * em;
const ask: PaperFigure = {
  id: 'ask',
  chapter: 'intro',
  at: 'top',
  height: ASK_H,
  draw({ k, x, y, w, em, lang }) {
    k.rect(x, y + 0.2 * em, 0.3 * em, ASK_H(w, em, lang) - 0.5 * em, undefined, { ink: 'ink', c: MARK });
    k.text(x + 0.95 * em, y + 1.65 * em, T.ask[lang], { size: ASK * em, lh: ASK * em * 1.25, font: lang === 'en' ? 'display' : 'body', w: lang === 'en' ? 400 : 600, maxW: w - 0.95 * em, soft: true });
    return [];
  },
  alt: (_s, lang) => T.ask[lang],
};

/** 1쪽 끝: 질문 줄 넷(질문 + 그 답으로 정하는 것). 누르면 그 질문의 답이 아래 한 칸에 펼쳐진다(처음엔 아무것도 고르지 않음). 높이는 상태와 무관 */
const CARD = (w: number, em: number) => { const n = narrow(w, em); return { h: (n ? 3.5 : 1.5) * em, ans: (n ? 3.6 : 1.7) * em, gap: (n ? 0.1 : 0.05) * em }; };
const cards: PaperFigure = {
  id: 'cards',
  chapter: 'intro',
  at: 'end',
  init: { card: '' },
  height: (w, em) => { const c = CARD(w, em); return 4 * (c.h + c.gap) + 0.2 * em + c.ans; },
  draw({ k, x, y, w, em, lang, state }) {
    const c = CARD(w, em);
    const sel = T.cards[lang].findIndex((_q, i) => state.card === `q${i + 1}`);
    const regions: Region[] = T.cards[lang].map(([q, d], i) => {
      const cy = y + i * (c.h + c.gap);
      const on = i === sel;
      k.rect(x, cy, w, c.h, { ink: 'ink', w: on ? 1.6 : 1 }, on ? { ink: 'ink', c: MARK, a: 0.35 } : { ink: 'ink', a: 0.03 });
      mono(k, x + 0.5 * em, cy + 0.66 * em, `Q${i + 1}`, 0.7 * em);
      const t = k.text(x + 2.2 * em, cy + 0.66 * em, q, { size: 0.76 * em, lh: 0.76 * em * 1.25, font: 'body', w: 700, maxW: w - 2.7 * em, soft: true });
      cap(k, x + 2.2 * em, t.y - 0.1 * em, `→ ${T.decides[lang]}: ${d}`, em, { maxW: w - 2.7 * em });
      return { kind: 'press', key: 'card', value: `q${i + 1}`, on, label: `Q${i + 1} ${q}`, x, y: cy, w, h: c.h };
    });
    const ay = y + 4 * (c.h + c.gap) + 0.2 * em;
    k.rect(x, ay, w, c.ans, { ink: sel < 0 ? 'line' : 'ink', w: sel < 0 ? 1 : 1.6, dash: sel < 0 ? [4, 3] : undefined });
    if (sel < 0) cap(k, x + 0.6 * em, ay + 1.25 * em, T.cardsEmpty[lang], em, { maxW: w - 1.2 * em });
    else k.text(x + 0.6 * em, ay + 0.9 * em, [[`Q${sel + 1} ${T.answer[lang]}  `, 700], [T.cards[lang][sel][2], 400]], { size: 0.7 * em, lh: 0.7 * em * 1.25, font: 'body', maxW: w - 1.2 * em, soft: true });
    return regions;
  },
  alt: (state, lang) => { const i = T.cards[lang].findIndex((_q, j) => state.card === `q${j + 1}`); return i < 0 ? T.cards[lang].map(([q, d], j) => `Q${j + 1} ${q} ${T.decides[lang]}: ${d}`).join('. ') : `Q${i + 1} ${T.cards[lang][i][0]} ${T.answer[lang]}: ${T.cards[lang][i][2]}`; },
};

/** 두 서비스의 값을 크게 나란히: 숫자를 누르면 그 서비스를 고른다(고른 쪽에 강조색 밑줄과 굵은 이름). 돌려주는 값: 이름 줄의 y, 오른쪽 끝, 누르는 영역 */
const duoPick = (k: Kit, x: number, y: number, w: number, em: number, lang: Lang, order: Sv[], cur: Sv, key: string, val: (s: Sv) => string, unit = '') => {
  const sz = Math.min(2.6 * em, w / (16 * 0.62));
  const by0 = y + sz * 0.85;
  let cx = x;
  const regions: Region[] = [];
  order.forEach((s, i) => {
    if (i) cx += mono(k, cx, by0, ' / ', sz, { w: 400, ink: 'ink2' }).w;
    const on = s === cur;
    const nw = mono(k, cx, by0, val(s), sz).w;
    if (on) k.rect(cx, by0 + 0.22 * em, nw, 0.26 * em, undefined, { ink: 'ink', c: MARK, a: 0.8 }); else k.rect(cx, by0 + 0.34 * em, nw, 1, undefined, { ink: 'line' });
    cap(k, cx, by0 + 1.3 * em, NAME[s][lang], em, { ink: on ? 'ink' : 'ink2', w: on ? 700 : 400 });
    regions.push({ kind: 'press', key, value: s, on, label: NAME[s][lang], x: cx, y, w: nw, h: by0 + 1.6 * em - y });
    cx += nw;
  });
  if (unit) cx += mono(k, cx, by0, unit, sz * 0.5).w;
  return { y: by0 + 1.3 * em, end: cx, regions };
};

/** 2쪽 맨 위: 큰 답 = 상위 5개 구역의 픽업 비중(옐로캡 / HVFHV). 서비스를 고르면 그 서비스의 상위 5개 구역 이름과 막대 */
const TOP5_H = (w: number, em: number) => (narrow(w, em) ? 16.4 : 14.4) * em;
const top5: PaperFigure = {
  id: 'top5',
  chapter: 'q1',
  at: 'top',
  init: { svc5: 'yellow' },
  height: TOP5_H,
  draw({ k, x, y, w, em, lang, state }) {
    const s = svOf(state.svc5);
    const t = cap(k, x, y + 0.9 * em, T.top5Title[lang], em, { maxW: w }).y;
    const d = duoPick(k, x, t + 0.1 * em, w, em, lang, SV, s, 'svc5', (v) => pct(TOP5_ALL[v]));
    if (d.end + 7 * em < x + w) tag(k, d.end + 1.2 * em, d.y, T.choose[lang], em);
    k.text(x, d.y + 1.35 * em, T.top5Line[lang], { size: 0.85 * em, font: 'body', w: 700 });
    cap(k, x, d.y + 2.65 * em, `${NAME[s][lang]} · ${T.top5Bars[lang]}`, em);
    bars(k, x, d.y + 3.05 * em, w, em, TOP5[s], TOP5.yellow[0].pct);
    return d.regions;
  },
  alt: (state, lang) => { const s = svOf(state.svc5); return `${T.top5Title[lang]}: ${SV.map((v) => `${NAME[v][lang]} ${pct(TOP5_ALL[v])}`).join(', ')}. ${T.top5Line[lang]} ${NAME[s][lang]}: ${TOP5[s].map((z) => `${z.name} ${pct(z.pct)}`).join(', ')}.`; },
};

/** 2쪽 "시간대별로 나누면" 문단 뒤: 시간대별 안내 목록의 구역 수 표(큰 수 = 구역 수, 아래 작은 글 = 상시 + 계절). 정적 */
const SIZES_H = (w: number, em: number) => (narrow(w, em) ? 9.6 : 7.6) * em;
const sizes: PaperFigure = {
  id: 'sizes',
  chapter: 'q1',
  at: 4,
  withPrev: true,
  height: SIZES_H,
  draw({ k, x, y, w, em, lang }) {
    const n = narrow(w, em);
    const t = cap(k, x, y + 0.9 * em, T.sizesTitle[lang], em, { maxW: w }).y;
    const lw = (n ? 4.4 : 6.4) * em;
    const cw = (w - lw) / DAYPARTS.length;
    T.dayparts[lang].forEach((d, i) => cap(k, x + lw + i * cw + cw / 2, t + 0.6 * em, d, em, { anchor: 'middle', maxW: cw - 2, ink: i ? 'ink2' : 'ink', w: i ? 400 : 700 }));
    let cy = t + (n ? 1.9 : 1.1) * em;
    for (const s of SV) {
      cap(k, x, cy + 0.95 * em, NAME[s][lang], em, { ink: 'ink', w: 700 });
      cap(k, x, cy + 1.8 * em, T.sizesCov[lang](SIZES[s][0].cov), em);
      SIZES[s].forEach((z, i) => {
        const cx = x + lw + i * cw;
        k.rect(cx + 1, cy, cw - 2, 2.1 * em, i ? undefined : { ink: 'ink', w: 1.2 }, i ? { ink: 'ink', a: 0.05 } : { ink: 'ink', c: MARK, a: 0.4 });
        mono(k, cx + cw / 2, cy + 1.0 * em, String(z.zones), 0.85 * em, { anchor: 'middle', w: i ? 400 : 700 });
        cap(k, cx + cw / 2, cy + 1.8 * em, `${z.standing}+${z.seasonal}`, em, { anchor: 'middle' });
      });
      cy += 2.4 * em;
    }
    return [];
  },
  alt: (_s, lang) => `${T.sizesTitle[lang]}. ${SV.map((s) => `${NAME[s][lang]} (${T.sizesCov[lang](SIZES[s][0].cov)}): ${SIZES[s].map((z, i) => `${T.dayparts[lang][i]} ${z.zones} (${z.standing}+${z.seasonal})`).join(', ')}`).join('. ')}.`,
};

/** 3쪽 맨 위: 큰 답 = 목적지 1위 구역 이름. 공항과 서비스를 고르면 목적지 상위 5개 막대와 합계(평소 상위 5개 픽업 비중과 견줌) */
const DEST_H = (w: number, em: number) => (narrow(w, em) ? 22.6 : 18.2) * em;
const destOf = (state: Record<string, unknown>) => ({ a: state.ap === 'LaGuardia' ? 'LaGuardia' : 'JFK', s: svOf(state.dsv) });
const destSum = (s: Sv, a: string, lang: Lang) => `${T.destTotal[lang]} ${pct(AIR(s, a).top5)} · ${T.destBase[lang]} ${pct(TOP5_ALL[s])} · ${ppU(pp(AIR(s, a).delta, true), lang)} · ${AIR(s, a).name ? T.airYes[lang] : T.airNo[lang]}`;
const dest: PaperFigure = {
  id: 'dest',
  chapter: 'q2',
  at: 'top',
  init: { ap: 'JFK', dsv: 'fhvhv' },
  height: DEST_H,
  draw({ k, x, y, w, em, lang, state }) {
    const n = narrow(w, em);
    const { a, s } = destOf(state);
    const top = DEST(s, a)[0].name === 'Times Sq/Theatre District' ? DEST(s, a)[0].name : DEST(s, a)[1].name; // 큰 답은 네 경우 모두 같은 구역(옐로캡 JFK만 2위)
    k.text(x, y + 1.9 * em, top, { size: Math.min(1.9 * em, w / (top.length * 0.5)), font: 'body', w: 700 });
    k.rect(x, y + 2.25 * em, Math.min(w, 9 * em), 0.26 * em, undefined, { ink: 'ink', c: MARK, a: 0.8 });
    k.text(x, y + 3.7 * em, T.destSub[lang], { size: 0.8 * em, lh: 0.8 * em * 1.35, font: 'body', maxW: w, soft: true });
    const py = y + DEST_H(w, em) - (5 * BAR_H + (n ? 9.0 : 7.2)) * em;
    const regions = [...picks(k, x, py, em, 'ap', AIRPORTS.map((v) => [v, v]), a), ...picks(k, n ? x : x + 12.6 * em, n ? py + 1.7 * em : py, em, 'dsv', svOpts(lang), s)];
    if (!n) tag(k, x + 24.9 * em, py + 0.95 * em, T.choose[lang], em);
    const by0 = py + (n ? 4.4 : 2.6) * em;
    cap(k, x, by0, T.destBars[lang], em, { maxW: w });
    const end = bars(k, x, by0 + 0.4 * em, w, em, DEST(s, a), 6);
    // 합계 띠: 0~20% 눈금, 합계는 채운 막대, 평소 상위 5개 픽업 비중은 세로 선
    const lw = Math.min(13.2 * em, w * 0.52);
    const bw = w - lw - 3.4 * em;
    const X = (v: number) => x + lw + (bw * v) / 20;
    k.text(x, end + 1.25 * em, T.destTotal[lang], { size: 0.7 * em, font: 'body', w: 700 });
    k.rect(x + lw, end + 0.55 * em, bw, 0.9 * em, { ink: 'line', w: 1 });
    k.rect(x + lw, end + 0.55 * em, X(AIR(s, a).top5) - x - lw, 0.9 * em, undefined, { ink: 'ink', a: 0.55 });
    k.line([[X(TOP5_ALL[s]), end + 0.2 * em], [X(TOP5_ALL[s]), end + 1.8 * em]], { ink: 'ink', w: 2, c: MARK });
    mono(k, x + lw + bw + 0.4 * em, end + 1.25 * em, AIR(s, a).top5.toFixed(2), 0.62 * em);
    cap(k, x, end + 2.75 * em, destSum(s, a, lang), em, { maxW: w, ink: 'ink' });
    return regions;
  },
  alt: (state, lang) => { const { a, s } = destOf(state); return `${T.destSub[lang]} ${a}, ${NAME[s][lang]}: ${DEST(s, a).map((z) => `${z.name} ${pct(z.pct)}`).join(', ')}. ${destSum(s, a, lang)}.`; },
};

/** 2쪽, 상위 5개 그림 다음: 순위별 픽업 누적 비중(옐로캡 굵게, HVFHV 점선) + 세로로 끄는 기준선. 주인공 = 그 비중을 채우는 구역 수 둘(그래프 옆에 크게) */
const CUMD = { min: 10, max: 95, step: 5, snaps: [50, 80] };
const CUM_TOP = (w: number, em: number) => (narrow(w, em) ? 8.2 : 5.9) * em;
const cum: PaperFigure = {
  id: 'cum',
  chapter: 'q1',
  at: 'top',
  init: { th: 80 },
  height: (w, em) => CUM_TOP(w, em) + 9.2 * em,
  draw({ k, x, y, w, em, lang, state, hint }) {
    const th = Number(state.th ?? 80);
    const t0 = cap(k, x, y + 0.9 * em, T.cumTitle[lang], em, { maxW: w }).y;
    const t = cap(k, x, t0 + 0.1 * em, T.cumHow[lang], em, { maxW: w, ink: 'ink' }).y;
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
  alt: (state, lang) => `${T.cumHow[lang]} ${cumCaption(Number(state.th ?? 80), lang)}`,
};

/** 3쪽 풀이 끝, 한계 앞(판정 그림): 공항 × 서비스(공항 목적지 상위 5개 비중 − 평소 상위 5개 픽업 구역 비중). 주인공 = 목적지를 적는 HVFHV 두 칸, 옐로캡은 흐리게. 옐로캡 Newark는 작은 한 줄, HVFHV Newark(유효 운행이 적어 판정 없음)는 없다 */
const AIR_NAME = by((s) => AIRPORTS.every((a) => AIR(s, a).name));
const AIR_ROWS = (w: number, em: number) => (narrow(w, em) ? 5.4 : 3.3) * em;
const airports: PaperFigure = {
  id: 'airports',
  chapter: 'q2',
  at: 5,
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

/** 4쪽 맨 위(큰 답): 주인공 = 규칙을 통과한 달 수. "금요일 밤을 주말 밤으로 세기" 토글을 켜면 큰 숫자만 그 읽기의 달 수로 바뀐다(칸은 기본 정의 그대로). 그 아래 작은 한 줄(합친 주말 효과), 낮은 12개월 띠 두 줄(칸 = 그 달의 여유, 2025년 12월 강조). 넓은 종이는 12칸 한 줄, 좁은 종이는 6칸 두 줄 */
const MONTHS_H = (w: number, em: number) => (narrow(w, em) ? 24.6 : 13.6) * em;
/** 달 표시: en 머리글자, ko 달 숫자 */
const monthName = (m: string, lang: Lang) => (lang === 'ko' ? String(+m.slice(5)) : 'JFMAMJJASOND'[+m.slice(5) - 1]);
const months: PaperFigure = {
  id: 'months',
  chapter: 'q3',
  at: 'top',
  init: { fri: false },
  height: MONTHS_H,
  draw({ k, x, y, w, em, lang, state, hint }) {
    const n = narrow(w, em);
    const fri = state.fri === true;
    const hw = mono(k, x, y + 2.0 * em, fri ? T.friHero[lang] : T.monthsHero[lang], 1.8 * em).w;
    k.rect(x, y + 2.3 * em, hw, 0.26 * em, undefined, { ink: 'ink', c: MARK, a: 0.8 });
    k.text(x, y + 3.65 * em, fri ? T.friSub[lang] : T.monthsMore[lang], { size: 0.85 * em, lh: 0.85 * em * 1.3, font: 'body', w: 700, maxW: w, soft: true });
    let cy = cap(k, x, y + (n ? 6.2 : 5.0) * em, T.pooled[lang], em, { maxW: w, ink: 'ink' }).y + 0.2 * em;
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
    cap(k, x, cy + 0.15 * em, T.monthsHow[lang], em, { maxW: w });
    // 토글(그림 맨 아래 고정 자리): 네모 + 이름
    const ty = y + MONTHS_H(w, em) - 1.9 * em;
    const sq = 1.0 * em;
    k.rect(x, ty, sq, sq, { ink: 'ink', w: 1.5 }, fri ? { ink: 'ink', c: MARK, a: 0.8 } : undefined);
    if (fri) k.line([[x + 0.2 * em, ty + 0.5 * em], [x + 0.42 * em, ty + 0.75 * em], [x + 0.8 * em, ty + 0.25 * em]], { ink: 'ink', w: 2 });
    const fw = k.text(x + sq + 0.5 * em, ty + 0.8 * em, T.fri[lang], { size: 0.78 * em, font: 'body', w: 700 }).w;
    const tagW = x + sq + fw + 8 * em < x + w ? tag(k, x + sq + 0.5 * em + fw + 0.7 * em, ty + 0.78 * em, hint.toggle, em) : 0;
    return [{ kind: 'toggle', key: 'fri', on: fri, label: T.fri[lang], x, y: ty - 0.2 * em, w: sq + 0.5 * em + fw + tagW + 0.7 * em, h: sq + 0.4 * em }];
  },
  alt: (state, lang) => `${state.fri === true ? `${T.fri[lang]}: ${T.friSub[lang]}` : `${T.monthsHero[lang]}. ${T.monthsMore[lang]}`}. ${T.pooled[lang]}. ${T.monthsLegend[lang]} (${SV.map((s) => `${NAME[s][lang]} ${ppU(pp(MONTHS[s].find((m) => m.m === WEAK)!.margin), lang)}`).join(', ')}). ${T.monthsHow[lang]}`,
};

/** 5쪽 맨 위(큰 답): 혼잡 구역 비중의 변화(HVFHV / 옐로캡). 숫자를 눌러 서비스를 고르면 그 서비스의 평소 움직임, 평소보다 더 움직인 만큼, 월별 선(1~9월, 세 해)이 바뀐다 */
const zoneAlt = (s: Sv, lang: Lang) => `${NAME[s][lang]}: ${T.zonePeriod[lang]} ${ppU(pp(RES[s].main), lang)}. ${zoneSmall(s, lang).join('. ')}.`;
const ZONE_TOP = (w: number, em: number) => (narrow(w, em) ? 14.6 : 10.9) * em;
const zone: PaperFigure = {
  id: 'zone',
  chapter: 'q4',
  at: 'top',
  init: { service: 'fhvhv' },
  height: (w, em) => ZONE_TOP(w, em) + (narrow(w, em) ? 8.0 : 6.9) * em,
  draw({ k, x, y, w, em, lang, state }) {
    const n = narrow(w, em);
    const s: Sv = state.service === 'yellow' ? 'yellow' : 'fhvhv';
    const t = cap(k, x, y + 0.9 * em, T.fallTitle[lang], em, { maxW: w }).y;
    const d = duoPick(k, x, t + 0.1 * em, w, em, lang, ['fhvhv', 'yellow'], s, 'service', (v) => pp(RES[v].main), ' pp');
    if (d.end + 7 * em < x + w) tag(k, d.end + 1.2 * em, d.y, T.choose[lang], em);
    const regions = d.regions;
    k.text(x, d.y + 1.35 * em, T.fallLine[lang], { size: 0.85 * em, font: 'body', w: 700 });
    const z0 = cap(k, x, d.y + 2.6 * em, `${NAME[s][lang]} · ${T.zonePeriod[lang]} ${ppU(pp(RES[s].main), lang)}`, em, { ink: 'ink', w: 700, maxW: w }).y;
    const z1 = cap(k, x, z0 + 0.1 * em, zoneSmall(s, lang)[0], em, { maxW: w }).y;
    cap(k, x, z1 + 0.1 * em, zoneSmall(s, lang)[1], em, { maxW: w, ink: 'ink', w: 700 });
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
  alt: (state, lang) => `${T.fallTitle[lang]}: ${NAME.fhvhv[lang]} ${ppU(pp(RES.fhvhv.main), lang)}, ${NAME.yellow[lang]} ${ppU(pp(RES.yellow.main), lang)}. ${T.fallLine[lang]} ${zoneAlt(state.service === 'yellow' ? 'yellow' : 'fhvhv', lang)}`,
};

/** 5쪽 "2025년 1~9월은 비교에 쓰지 않았습니다" 문단 뒤: 주인공 = 쓰지 않은 2025년 1~9월(빗금, 가장 크게). 비교한 세 해의 1~9월은 낮은 띠, 요금 시작일은 선과 그 옆 한 줄. 날짜와 연도는 본문 03·08·10장 */
const TL_YEARS = [2023, 2024, 2025, 2026];
/** 2025 빗금 칸의 높이(em). 다른 해의 띠는 모두 같은 낮은 높이다(높이는 값을 뜻하지 않는다) */
const TL_H = 4.8;
const timeline: PaperFigure = {
  id: 'timeline',
  chapter: 'q4',
  at: 4,
  withPrev: true,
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

export const nyc: PaperFigure[] = [ask, cards, top5, cum, sizes, dest, airports, months, zone, timeline];
