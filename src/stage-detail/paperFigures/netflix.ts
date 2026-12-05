// Netflix 결과 종이의 그림. 숫자는 src/data/netflix/*.csv(분석 레포 outputs/q1에서 복사한 집계값만: 제목·ID 열 없음)와 본문(en.md·ko.md)에서만 온다.
//   check_matrix.csv, shares_c1.csv, shift_bars.csv: 청사진과 같은 파일(blueprints/netflix/data.ts가 읽는다)
//   perm_null_c1.csv  = chart4a_perm_null_check1.csv 그대로(반기 순서 5,040가지 각각에서 "가장 나은 그룹의 첫 번째 검정 margin" M과 그 개수 n)
//   shares_c2.csv     = shares_all_variants.csv의 variant c2 행(반기마다 시청시간 상위 10개 key를 뺀 점유율, 56행)
// 종이는 질문별 구획(netflixSections: 질문이 하나라 그 질문에 답하는 과정을 한 쪽에 하나씩)이다. 그림 안 라벨은 이 파일의 T에, 구획의 글은 netflixSections에 영·한으로 둔다
import checkCsv from '../../data/netflix/check_matrix.csv?raw';
import permCsv from '../../data/netflix/perm_null_c1.csv?raw';
import c2Csv from '../../data/netflix/shares_c2.csv?raw';
import type { Kit, Pt } from '../blueprintKit';
import { CLOSEST, CLOSEST_C2, GROUPS, HALVES, JUMP, MEAN, PRIORITY, SCIFI, SHARE, pp } from '../blueprints/netflix/data';
import type { Region } from '../paperText';
import type { Lang, PaperFigure, PaperSection } from './index';

export const MARK = '#E50914'; // 강조색(도형만): netflix 표지 카드의 마크 색, 청사진 강조색과 같다(coverArt, blueprints/netflix)
const rows = (csv: string) => csv.trim().split(/\r?\n/).slice(1).map((l) => l.split(','));

// ---- 데이터 ----
const checks = rows(checkCsv);
/** 그룹 → 첫 번째 검정(c1)의 margin(pp): 여섯 전환을 패턴 방향에 맞춰 봤을 때 가장 작은 값. 음수 = 적어도 한 전환이 반대로 움직였다 */
const C1: Record<string, number> = Object.fromEntries(checks.filter((r) => r[2] === 'c1').map((r) => [r[0], Number(r[3])]));
/** 네 검정을 모두 통과한 그룹 수(2pp) */
const PASSED = GROUPS.filter((g) => checks.filter((r) => r[0] === g).every((r) => r[6] === 'True')).length;
/** 우연 분포: [M, 개수] */
const PERM = rows(permCsv).map((r): [number, number] => [Number(r[0]), Number(r[1])]);
const TOTAL = PERM.reduce((a, [, n]) => a + n, 0);
/** 기준 th(pp) 이상인 순서의 수 */
const passAt = (th: number) => PERM.reduce((a, [m, n]) => a + (m >= th - 1e-9 ? n : 0), 0);
/** Sci-Fi & Fantasy의 반기별 점유율(%), 반기마다 상위 10개를 뺀 것 */
const c2 = rows(c2Csv);
const SCIFI_C2 = HALVES.map((h) => Number(c2.find((r) => r[0] === SCIFI && r[1] === h)![2]));
/** 여섯 전환을 "하반기에 오른다" 방향에 맞춘 값(d1, −d2, d3, −d4, d5, −d6) */
const aligned = (s: number[]) => s.slice(1).map((v, i) => (v - s[i]) * (i % 2 ? -1 : 1));
/** 평균 정렬 이동(pp, 첫 번째 검정) */
const MEAN_ALIGNED = aligned(SHARE[SCIFI]).reduce((a, b) => a + b, 0) / 6;
const num = (n: number) => n.toLocaleString('en-US');
/** 본문에만 있는 숫자(CSV 없음). 본문을 고치면 여기도 같이: 08장 "57.0%", "725", "3.08% … 4.49%", 05장 "668 of 725" */
const BODY = { relabelPct: 57.0, keys: 725, byVotes: 668, unlabelled: [3.08, 4.49] };
const CRIME = 'Crime & Thriller';
/** 장르 → 두 방향 중 더 잘 맞는 쪽(check_matrix의 direction: up = 하반기에 오른다) */
const DIR: Record<string, 'up' | 'down'> = Object.fromEntries(checks.filter((r) => r[2] === 'c1').map((r) => [r[0], r[1] === 'down' ? 'down' : 'up']));
/** 장르의 여섯 전환을 그 장르의 방향에 맞춘 값(pp): 가장 작은 값이 margin */
const movesOf = (g: string) => aligned(SHARE[g]).map((v) => (DIR[g] === 'down' ? -v : v));
const ALL_MOVES = GROUPS.flatMap(movesOf);
const MOVE_LO = Math.min(0, ...ALL_MOVES);
const MOVE_HI = Math.max(2.4, ...ALL_MOVES) + 0.8;
/** 장르 매핑표(우선순위 순): 장르 이름과 그 장르에 들어가는 IMDb 장르. Short·Adult는 넣지 않는다. 본문 03·05장 */
const MAP: [string, string[]][] = [
  ['Documentary & Reality', ['Documentary', 'News', 'Reality-TV', 'Talk-Show', 'Game-Show']],
  ['Kids & Family', ['Family']],
  ['Animation', ['Animation']],
  [SCIFI, ['Sci-Fi', 'Fantasy']],
  [CRIME, ['Crime', 'Mystery', 'Thriller', 'Horror', 'Film-Noir']],
  ['Action & Adventure', ['Action', 'Adventure', 'Western', 'Sport']],
  ['Comedy & Romance', ['Comedy', 'Romance']],
  ['Drama', ['Drama', 'History', 'War', 'Biography', 'Music', 'Musical']],
];
/** 한 작품의 IMDb 장르 조합 → 들어가는 장르(우선순위에서 가장 앞선 줄) */
const landsIn = (combo: string[]) => MAP.findIndex(([, list]) => combo.some((v) => list.includes(v)));
/** 사다리 그림의 조합 예시(작품이 아니라 장르 조합만) */
const COMBOS = [['Crime', 'Drama'], ['Animation', 'Comedy', 'Family'], ['Drama', 'Romance'], ['Documentary', 'Crime']];

if (import.meta.env.DEV) {
  console.assert(GROUPS.every((g) => g in C1) && pp(C1[SCIFI]) === '0.49' && PASSED === 0, 'netflix figures: c1 값·통과 수가 본문과 다름', C1, PASSED);
  console.assert(PERM.length === 108 && TOTAL === 5040 && passAt(2) === 0 && passAt(1.5) === 24 && passAt(3) === 0, 'netflix figures: 우연 분포가 본문(0, 24 / 5,040)과 다름', TOTAL, passAt(1.5), passAt(2));
  console.assert(c2.length === 56 && pp(Math.min(...aligned(SCIFI_C2))) === pp(CLOSEST_C2) && pp(CLOSEST_C2) === '−0.54' && pp(Math.min(...aligned(SHARE[SCIFI]))) === '0.49', 'netflix figures: 상위 10개 제외 점유율의 margin이 본문(−0.54)과 다름', aligned(SCIFI_C2));
  console.assert(MEAN_ALIGNED.toFixed(2) === '1.85', 'netflix figures: 평균 정렬 이동이 본문(1.85)과 다름', MEAN_ALIGNED);
  console.assert(GROUPS.every((g) => pp(Math.min(...movesOf(g))) === pp(C1[g])), 'netflix figures: 여섯 전환의 최솟값이 check_matrix의 margin과 다름', GROUPS.map((g) => [g, Math.min(...movesOf(g)), C1[g]]));
  console.assert(MAP.map(([g]) => g).join() === PRIORITY.join() && MEAN.Drama.toFixed(2) === '4.88' && COMBOS.map(landsIn).join() === '4,1,6,0', 'netflix figures: 매핑표 순서·Drama 평균·조합 예시가 본문과 다름');
}

// ---- 문구(새 라벨, 영·한). 읽는 사람은 이 분야도 이 분석도 모른다고 보고 쓴다 ----
const T = {
  weakest: { en: 'weakest of the six moves (margin)', ko: '여섯 번 중 가장 약한 움직임(margin)' },
  weakestTop10: { en: 'weakest of the six moves (margin), top 10 titles removed', ko: '여섯 번 중 가장 약한 움직임(margin), 상위 10개 작품 제외' },
  ask: { en: 'Does any genre’s share of viewing rise and fall in turn, first half and second half, year after year?', ko: '어떤 장르의 시청 비중이, 해마다 상반기와 하반기에 번갈아 오르내릴까?' },
  no: { en: 'NO', ko: '없음' }, // 청사진 RESULT 탭과 같은 말
  noSub: { en: `${PASSED} of the ${GROUPS.length} genres tested pass`, ko: `검정한 ${GROUPS.length}개 장르 중 통과 ${PASSED}` },
  stepsEmpty: { en: 'Press a question and its answer appears here.', ko: '질문을 누르면 답이 여기에 나옵니다.' },
  answer: { en: 'Answer', ko: '답' },
  steps: {
    en: [
      ['How were genres assigned?', 'IMDb genres were grouped into eight, and the seven with a share of at least 5% were tested.'],
      ['What counts as a “pass”?', 'All six half-year steps move in the same zigzag direction, by at least 2 pp each.'],
      ['Which genre came closest?', `${SCIFI}: its weakest move was ${pp(CLOSEST.pp)} pp.`],
      ['Is the rule hard to pass even by chance?', `Of the ${num(TOTAL)} shuffled orders of the half-years, ${passAt(2)} cleared 2 pp.`],
      ['So what is done with it?', 'The second-half genre mix is not changed for seasons, and a dated prediction is on record.'],
    ],
    ko: [
      ['장르는 어떻게 붙였나?', 'IMDb 장르를 8개로 묶고, 비중이 5% 이상인 7개를 검정'],
      ['무엇을 “통과”로 보나?', '여섯 번의 반기 전환이 모두 같은 지그재그 방향으로 2pp 이상'],
      ['가장 가까웠던 장르는?', `${SCIFI}, 가장 약한 전환 ${pp(CLOSEST.pp)}pp`],
      ['우연으로도 통과하기 어려운 규칙인가?', `반기 순서를 뒤섞은 ${num(TOTAL)}가지 중 2pp를 넘은 순서 ${passAt(2)}가지`],
      ['그래서 무엇을 하나?', '하반기 장르 구성을 계절에 맞춰 바꾸지 않고, 날짜가 있는 예측을 남김'],
    ],
  },
  ladderBig: { en: 'IMDb genres → 8 genres → 7 tested', ko: 'IMDb 장르 → 8개 장르 → 검정 7개' },
  ladderPick: { en: 'PICK A SET OF IMDb GENRES · THE FIRST ROW FROM THE TOP THAT HOLDS ONE OF THEM WINS', ko: 'IMDb 장르 조합을 골라 보세요 · 위에서부터 처음 걸리는 줄에 들어갑니다' },
  choose: { en: 'choose', ko: '고르기' },
  dramaOut: { en: `average share ${MEAN.Drama.toFixed(2)}%: not tested`, ko: `평균 비중 ${MEAN.Drama.toFixed(2)}% · 검정에서 빠짐` },
  goesTo: { en: 'goes to', ko: '→ 들어가는 장르:' },
  c7: { en: 'SEVEN HALF-YEARS ONLY · SIX STEPS', ko: '반기 7개뿐 · 전환 여섯 번' },
  cCoarse: { en: 'BROADLY GROUPED GENRES', ko: '넓게 묶은 장르' },
  coarseNote: { en: 'of viewing hours land in a genre different from the one the first-listed IMDb genre would give', ko: '시청시간이, IMDb에 첫 번째로 적힌 장르로 정했을 때와 다른 장르에 들어갑니다' },
  cLarge: { en: 'A LARGE GENRE CAN HIDE OPPOSITE MOVES · AVERAGE SHARE', ko: '큰 장르 안의 반대 움직임이 가려질 수 있음 · 평균 비중' },
  cMatch: { en: 'AMBIGUOUS KEYS (2+ CANDIDATES)', ko: '모호한 key(후보 2개 이상)' },
  byVotes: { en: 'settled by most IMDb votes', ko: 'IMDb 투표 수 최다로 정함' },
  noHand: { en: 'none checked by hand', ko: '손으로 확인하지 않음' },
  cCover: { en: 'NO-GENRE HOURS, % OF IN-SCOPE', ko: '장르가 없는 시간, 범위 안 시간 중 %' },
  notSteady: { en: 'not rising steadily', ko: '꾸준히 오른 것은 아님' },
  cNotDone: { en: 'CHECKS NOT RUN', ko: '해 보지 않은 확인' },
  notDone: { en: ['a test that plants a fake seasonal pattern to see if the rule catches it', 'an alternative genre mapping', 'a per-half scope', 'hand checks of ambiguous matches'], ko: ['가짜 계절 패턴을 넣어 규칙이 잡아내는지 보는 시험', '대체 장르 매핑', '반기별 범위', '모호한 매칭의 손 확인'] },
  ruleBig: { en: 'All six times, by at least 2 pp', ko: '여섯 번 모두, 2pp 이상' },
  dir: { en: { up: 'direction that fits better: up in second halves', down: 'direction that fits better: down in second halves' }, ko: { up: '더 잘 맞는 방향: 하반기에 오르는 쪽', down: '더 잘 맞는 방향: 하반기에 내리는 쪽' } },
  movesAxis: { en: 'six steps, turned to the zigzag direction, pp · dashed line = 2 pp', ko: '여섯 전환을 지그재그 방향에 맞춘 값, pp · 점선 = 2pp' },
  closestSub: { en: 'It fell short of the 2 pp bar.', ko: '기준 2pp에는 못 미쳤습니다.' },
  chanceSub: { en: 'shuffled orders that cleared the 2 pp bar', ko: '2pp 기준을 넘은 뒤섞은 순서' },
  histTitle: { en: `${num(TOTAL)} SHUFFLED ORDERS OF THE HALF-YEARS · ALL TITLES`, ko: `반기 순서를 뒤섞은 ${num(TOTAL)}가지 · 전체 작품 기준` },
  histAxis: { en: 'highest margin among the 7 genres in one order, pp', ko: '한 순서에서 7개 장르 중 가장 높은 margin, pp' },
  histY: { en: 'number of orders', ko: '순서 수' },
  legend: { en: ['shuffled orders', 'orders over the bar', `actual order (${pp(CLOSEST.pp)})`], ko: ['뒤섞은 순서들', '기준을 넘은 순서들', `실제 순서(${pp(CLOSEST.pp)})`] },
  observed: { en: 'actual order', ko: '실제 순서' },
  threshold: { en: 'Bar', ko: '기준' },
  linesTitle: { en: 'SHARE OF VIEWING HOURS, % · SCI-FI & FANTASY IN BOLD', ko: '시청시간 비중, % · 굵은 선이 SCI-FI & FANTASY' },
  top10: { en: "Without each half-year's top 10 titles", ko: '반기마다 상위 10개 작품 제외' },
  meanAligned: { en: 'average of the six moves (average aligned shift)', ko: '여섯 움직임의 평균(평균 정렬 이동)' },
  nextBig: { en: 'The second-half genre mix is not changed for seasons.', ko: '하반기 장르 구성을 계절에 맞춰 바꾸지 않습니다.' },
  predTitle: { en: 'FIRST-HALF 2026 SHARE, % · BAND = PREDICTED RANGE FOR SECOND-HALF 2026 (±2 PP)', ko: '2026년 상반기 비중, % · 띠 = 2026년 하반기 예측 범위(±2pp)' },
};
const ppU = (v: string, lang: Lang) => (lang === 'ko' ? `${v}pp` : `${v} pp`); // 본문 표기: en "2 pp", ko "2pp"
const th = (v: number) => String(+v.toFixed(2));
/** 반기 표기: en "H1 ’25", ko "2025 상반기"(본문과 같은 말) */
const half = (h: string, lang: Lang) => { const [a, y] = h.split(' '); return lang === 'ko' ? `${y} ${a === 'H1' ? '상반기' : '하반기'}` : `${a} ’${y.slice(2)}`; };

/**
 * 종이 구획(질문이 하나라서 그 질문에 답하는 과정을 한 쪽에 하나씩): 이 분석이 답하려는 것 → 장르 → 통과 → 가장 가까웠던 장르 → 우연 → 그래서 → 말해주지 못하는 것 → 출처(본문 10장 그대로).
 * 질문 쪽의 뼈대는 질문 → 큰 답(그림 맨 위) → 근거 그림 → 풀이 → 한계 한 줄. 숫자·사실은 본문(en.md·ko.md)과 src/data/netflix/*.csv에 있는 것만. 본문을 고치면 여기도 같이.
 * 그림의 at은 구획의 블록 순서를 센다. src = 스크린리더가 그 쪽에서 읽는 본문 장
 */
export const netflixSections: Record<Lang, PaperSection[]> = {
  en: [
    { id: 'intro', src: '01', title: 'What this analysis answers', blocks: [
      '>> The analysis uses the ^^seven^^ half-year viewing reports Netflix has published, first-half 2023 to first-half 2026.',
      'Genres come from IMDb.',
      'The assumed user of the answer is someone who ^^plans content and release schedules^^: the person who decides, in the second-half (July–December) release and licensing plan, which genres to weight more than in the first half.',
      'That is an ^^absence of evidence^^ under a strict rule, not proof that no seasonality exists.',
    ] },
    { id: 'labels', src: '07', title: 'How were genres assigned?', blocks: [
      '>> Titles in the reports were matched to IMDb titles to bring in genres.',
      'Season and part markers were removed from each title, and the result was combined with the title type into one ^^key^^. Of 4,398 keys, ^^4,146 (94.27%)^^ were matched.',
      'IMDb genres were grouped into eight genres. A title with several IMDb genres goes to the one that comes first in ^^a fixed priority order^^. Genres set by format or audience, such as documentary and reality, kids and family, and animation, come first; Drama comes last because IMDb attaches it to a great many titles.',
      'As a result, 57.0% of viewing hours land in a genre different from the one the first-listed IMDb genre would give.',
      'Only genres averaging at least a 5% share were tested. Drama, at ^^4.88%^^, was left out; including it gives the same result.',
      '!! the 725 ambiguous keys (two or more candidates) were settled by the most IMDb votes (668 of them) and were not checked by hand.',
    ] },
    { id: 'rule', src: '07', title: 'What counts as a “pass”?', blocks: [
      '>- A genre’s share is its part of the viewing hours that have a genre in that half-year.',
      'Seven half-years have ^^six steps^^ between them. A genre that follows the seasons should zigzag: one way from first half to second half, the opposite way from second half to first half. The direction is not fixed in advance; the one of the two that fits better is used.',
      'The weakest of the six moves (the ^^margin^^) must be at least 2 pp to pass. If even one step goes the wrong way, the margin falls below 0 and the genre does not pass.',
      'A ^^pp^^ (percentage point) is the difference between two shares. Going from 10% to 12% is +2 pp.',
      'The same verdict is run four times: on all titles, without each half-year’s top 10 titles by viewing hours, on titles new to the report in that half-year only, and on titles carried over from the previous half-year only. ^^All four^^ must pass. 1.5 pp and 3 pp are checks with a different bar, separate from the conclusion.',
      '!! the 2 pp is a fixed value with no business basis. An argument from the size of the noise was added later, but it is not a business reason.',
    ] },
    { id: 'closest', src: '07', title: 'Which genre came closest?', blocks: [
      '>- Without the top 10 titles the margin falls to ^^−0.54 pp^^.',
      'That means a few big titles make the movement.',
      'The largest move is ^^+4.86 pp^^ from first-half to second-half 2025. That period overlaps with the large viewing hours of Stranger Things and Wednesday. It is one observation, and the two titles did not appear to have made this move.',
      'The average of the six moves (the ^^average aligned shift^^) is 1.85 pp, with a 95% interval of 0.33 to 3.46. The interval resamples titles, so it shows how much the result leans on a few titles.',
      '!! the average is only a lead, not grounds for a pass. The verdict uses the weakest move.',
    ] },
    { id: 'chance', src: '07', title: 'Is the rule hard to pass even by chance?', blocks: [
      '>> Shuffling the order of the seven half-years in every possible way gives 5,040 orders (7!).',
      'For each order, it was counted whether any of the seven genres ^^clears the bar^^.',
      'At 2 pp, 0 orders cleared it; at 1.5 pp, ^^24 (0.48%)^^. The actual order, at 0.49 pp, clears neither bar.',
      'The rule is strict enough that chance almost never passes it. So not passing does not mean there is no ^^small seasonal effect^^.',
    ] },
    { id: 'next', src: '07', title: 'So what is done with it?', blocks: [
      '>- The ^^baseline^^ is the genre mix of the most recent half-year, first-half 2026.',
      'It is ^^provisional^^: it was not tested as a forecast, and the latest half-year is also shaped by big titles.',
      'A ^^dated prediction^^: on 12 November 2026 it was written down that, for each tested genre, the second-half 2026 share will be within 2 pp of its first-half share. It will be checked when Netflix’s annual report is out (expected Q1 2027). Whether second-half values can be derived from that report is not yet known.',
      '!! the prediction can fail simply because the 2026 slate differs.',
    ] },
    { id: 'limits', src: '08', title: 'What it can’t tell you', blocks: [
      '>> This is not proof that no seasonality exists. It means none was found under this rule and in this data.',
      [
        'There are only seven half-years, so only six steps.',
        'Crime & Thriller averages ^^30.94%^^, so a large genre can hide opposite moves.',
        'The share of hours with no genre rose from 3.08% in the first half-year to ^^4.49%^^ in the last, but not steadily.',
        'The ^^30^^ pilot matching checks were done by AI.',
      ],
    ] },
    { id: 'sources', src: '10' },
  ],
  ko: [
    { id: 'intro', src: '01', title: '이 분석이 답하려는 것', blocks: [
      '>> Netflix가 공개한 반기별 작품 시청시간 보고서 ^^7개^^(2023년 상반기~2026년 상반기)로 분석했습니다.',
      '장르는 IMDb에서 가져왔습니다.',
      '이 답을 쓸 사람으로 ^^콘텐츠 기획·공개 일정 담당자^^를 가정했습니다. 하반기(7~12월) 공개·라이선스 계획에서 어느 장르를 상반기보다 키울지 정하는 사람입니다.',
      '엄격한 규칙 아래서 ^^증거를 찾지 못했다^^는 뜻이고, 계절성이 없다는 증명은 아닙니다.',
    ] },
    { id: 'labels', src: '07', title: '장르는 어떻게 붙였나?', blocks: [
      '>> 보고서의 작품 제목을 IMDb 작품에 맞춰(매칭) 장르를 가져왔습니다.',
      '제목은 시즌·파트 같은 표시를 지우고 작품 유형과 함께 묶어 하나의 ^^key^^로 만들었습니다. key 4,398개 중 ^^4,146개(94.27%)^^가 맞춰졌습니다.',
      'IMDb 장르를 8개 장르로 묶었습니다. 한 작품에 IMDb 장르가 여럿이면 ^^미리 정한 우선순위^^에서 가장 앞선 하나에 넣습니다. 다큐·예능, 키즈·가족, 애니메이션처럼 형식이나 관객으로 정해지는 장르가 앞이고, Drama는 IMDb가 아주 많은 작품에 붙이기 때문에 맨 뒤입니다.',
      '그래서 시청시간의 57.0%가, IMDb에 첫 번째로 적힌 장르로 정했을 때와 다른 장르에 들어갑니다.',
      '평균 비중 5% 이상인 장르만 검정했습니다. Drama는 ^^4.88%^^로 빠졌고, 넣어도 결과는 같습니다.',
      '!! 모호한 key 725개(후보가 둘 이상)는 IMDb 투표 수가 가장 많은 작품으로 정했고(668개), 손으로 확인하지 않았습니다.',
    ] },
    { id: 'rule', src: '07', title: '무엇을 “통과”로 보나?', blocks: [
      '>- 장르의 비중은 그 반기에 장르가 붙은 시청시간 중 그 장르의 비율입니다.',
      '반기 7개 사이에는 전환이 ^^여섯 번^^ 있습니다. 계절을 따르는 장르라면 상반기→하반기에 한 방향, 하반기→상반기에 반대 방향으로, 지그재그로 움직여야 합니다. 방향은 미리 정하지 않고 두 방향 중 더 잘 맞는 쪽을 봅니다.',
      '여섯 번의 움직임 중 가장 약한 것(^^margin^^)이 2pp 이상이어야 통과입니다. 한 번이라도 반대로 움직이면 margin이 0보다 작아져 통과하지 못합니다.',
      '^^pp^^(퍼센트포인트)는 비율끼리의 차이입니다. 10%에서 12%가 되면 +2pp입니다.',
      '같은 판정을 네 번 합니다: 전체 작품 / 반기마다 시청시간 상위 10개 작품을 뺀 것 / 그 반기에 새로 보고서에 들어온 작품만 / 직전 반기에서 이어진 작품만. ^^넷 다^^ 통과해야 합니다. 1.5pp와 3pp는 결론과 별개로 기준을 바꿔 본 확인입니다.',
      '!! 2pp는 사업상 근거 없이 고정한 값입니다. 나중에 잡음 규모 논거가 붙었지만 사업적 근거는 아닙니다.',
    ] },
    { id: 'closest', src: '07', title: '가장 가까웠던 장르는?', blocks: [
      '>- 상위 10개 작품을 빼면 margin이 ^^−0.54pp^^로 내려갑니다.',
      '큰 작품 몇 개가 움직임을 만든다는 뜻입니다.',
      '가장 큰 움직임은 2025년 상반기→하반기 ^^+4.86pp^^입니다. 이 시기는 Stranger Things, Wednesday의 큰 시청시간과 겹칩니다. 한 번의 관찰이고, 두 작품이 이 움직임을 만들었다고 보이지는 않았습니다.',
      '여섯 움직임의 평균(^^평균 정렬 이동^^)은 1.85pp, 95% 구간은 0.33~3.46입니다. 구간은 작품을 다시 뽑아 계산해서, 결과가 몇 작품에 얼마나 기대는지를 보여 줍니다.',
      '!! 평균은 단서일 뿐 통과의 근거가 아닙니다. 판정은 가장 약한 움직임으로 합니다.',
    ] },
    { id: 'chance', src: '07', title: '우연으로도 통과하기 어려운 규칙인가?', blocks: [
      '>> 반기 7개의 순서를 모두 뒤섞으면 5,040가지(7!)가 나옵니다.',
      '순서마다 7개 장르 중 하나라도 ^^기준을 넘는지^^ 셌습니다.',
      '2pp에서는 0가지, 1.5pp에서는 ^^24가지(0.48%)^^가 넘었습니다. 실제 순서는 0.49pp로 어느 기준도 넘지 못했습니다.',
      '규칙이 엄격해서 우연으로도 거의 통과하지 못합니다. 그래서 통과하지 못한 것이 ^^작은 계절 효과^^가 없다는 뜻은 아닙니다.',
    ] },
    { id: 'next', src: '07', title: '그래서 무엇을 하나?', blocks: [
      '>- ^^기준선^^은 가장 최근 반기(2026년 상반기)의 장르 구성입니다.',
      '이 기준선은 예측 검정을 하지 않았고 최근 반기도 큰 작품의 영향을 받아서 ^^잠정^^입니다.',
      '^^날짜가 있는 예측^^: 2026년 11월 12일에, 검정한 장르마다 2026년 하반기 비중이 상반기 비중과 2pp 안이라고 적었습니다. Netflix 연간 보고서(2027년 1분기 예상)가 나오면 맞는지 봅니다. 그 보고서로 하반기 값을 만들 수 있을지는 아직 모릅니다.',
      '!! 2026년 라인업이 달라서 예측이 틀릴 수도 있습니다.',
    ] },
    { id: 'limits', src: '08', title: '말해주지 못하는 것', blocks: [
      '>> 계절성이 없다는 증명이 아니라, 이 규칙과 이 데이터에서 찾지 못했다는 뜻입니다.',
      [
        '반기는 7개뿐이라 전환은 여섯 번입니다.',
        'Crime & Thriller가 평균 ^^30.94%^^라서 큰 장르 안의 반대 움직임이 가려질 수 있습니다.',
        '장르가 없는 시간의 비율은 첫 반기 3.08%에서 마지막 반기 ^^4.49%^^로 올랐지만, 꾸준히 오른 것은 아닙니다.',
        '파일럿 매칭 확인 ^^30건^^은 AI가 했습니다.',
      ],
    ] },
    { id: 'sources', src: '10' },
  ],
};

// ---- 그리기 도우미 ----
const cap = (k: Kit, x: number, y: number, s: string, em: number, o: { anchor?: 'start' | 'middle' | 'end'; maxW?: number; w?: 400 | 700; ink?: 'ink' | 'ink2' } = {}) =>
  k.text(x, y, s, { size: 0.62 * em, lh: 0.62 * em * 1.3, font: 'mono', ink: o.ink ?? 'ink2', w: o.w, anchor: o.anchor, maxW: o.maxW, soft: true });
/** 조작 안내 꼬리표(점선 알약) */
const tag = (k: Kit, x: number, y: number, s: string, em: number) => {
  const size = 0.55 * em;
  const w = k.text(x + 0.5 * em, y, s.toUpperCase(), { size, font: 'mono', ink: 'ink2' }).w;
  k.rect(x, y - size * 1.15, w + em, size * 1.7, { ink: 'line', w: 1, dash: [3, 2], c: MARK });
  return w + em;
};
/** 큰 답 한 줄(본문 글꼴, 굵게): 크기가 아니라 아래 강조색 밑줄로 눈에 띄게. 돌려주는 값: 아래 끝 y */
const answer = (k: Kit, x: number, y: number, s: string, w: number, em: number, size = 1.35) => {
  const t = k.text(x, y + size * em, s, { size: size * em, lh: size * em * 1.25, font: 'body', w: 700, maxW: w, soft: true });
  const end = y + size * em + (t.lines - 1) * size * em * 1.25 + 0.3 * em;
  k.rect(x, end, Math.min(w, 9 * em), 0.24 * em, undefined, { ink: 'ink', c: MARK, a: 0.85 });
  return end + 0.24 * em;
};
const narrow = (w: number, em: number) => w < 26 * em;
const line = (g: string, lang: Lang) => `${g}: ${T.weakest[lang]} ${ppU(pp(C1[g]), lang)}. ${T.dir[lang][DIR[g]]}. ${movesOf(g).map((v, i) => `${stepName(i, lang)} ${pp(v, true)}`).join(', ')}.`;
const short = (g: string) => g.split(' ')[0]; // 좁은 칸의 장르 이름(첫 단어)
/** 전환 i(0~5)의 짧은 이름: ko "23 상→하", en "H1→H2 ’23" */
const stepName = (i: number, lang: Lang) => { const [a, y] = HALVES[i].split(' '); return lang === 'ko' ? `${y.slice(2)} ${a === 'H1' ? '상→하' : '하→상'}` : `${a === 'H1' ? 'H1→H2' : 'H2→H1'} ’${y.slice(2)}`; };

/** 1쪽 맨 위: 이 분석의 큰 질문(글만, 왼쪽에 강조색 막대) */
/** 큰 질문의 줄 수 어림(한글 글자 폭 ≈ 0.95em, 라틴 ≈ 0.52em, 여유 12%) → 높이 */
/** 큰 질문의 글자(질문 단계): 1.7em, en은 제목 서체(이탤릭), ko는 본문 서체 600 */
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

/** 1쪽 큰 답("없음" + 통과한 장르 수). 바로 다음 문단("증거를 찾지 못했다는 뜻이지 없다는 증명이 아니다")과 항상 같은 쪽에 놓인다(withNext) */
const no: PaperFigure = {
  id: 'no',
  chapter: 'intro',
  at: 2,
  withNext: true,
  height: (_w, em) => 6.3 * em,
  draw({ k, x, y, em, lang }) {
    k.text(x - 0.05 * em, y + 4.5 * em, T.no[lang], { size: 5.5 * em, font: 'body', w: 700 }); // 종이 주인공 단계 5.5em
    k.text(x, y + 6.0 * em, T.noSub[lang], { size: 0.95 * em, font: 'mono', w: 700 });
    return [];
  },
  alt: (_s, lang) => `${T.no[lang]}. ${T.noSub[lang]}.`,
};

/** 1쪽 끝: 과정 줄 다섯(다음 쪽들의 질문). 누르면 그 질문의 답이 아래 한 칸에 펼쳐진다(처음엔 아무것도 고르지 않음). 높이는 상태와 무관 */
const STEP = (w: number, em: number) => { const n = narrow(w, em); return { h: (n ? 2.5 : 1.5) * em, ans: (n ? 3.6 : 2.3) * em, gap: 0.1 * em }; };
const steps: PaperFigure = {
  id: 'steps',
  chapter: 'intro',
  at: 'end',
  init: { step: '' },
  height: (w, em) => { const c = STEP(w, em); return T.steps.en.length * (c.h + c.gap) + 0.2 * em + c.ans; },
  draw({ k, x, y, w, em, lang, state }) {
    const c = STEP(w, em);
    const list = T.steps[lang];
    const sel = list.findIndex((_q, i) => state.step === `s${i + 2}`);
    const regions: Region[] = list.map(([q], i) => {
      const cy = y + i * (c.h + c.gap);
      const on = i === sel;
      k.rect(x, cy, w, c.h, { ink: 'ink', w: on ? 1.6 : 1 }, on ? { ink: 'ink', c: MARK, a: 0.22 } : { ink: 'ink', a: 0.03 });
      k.text(x + 0.5 * em, cy + 1.0 * em, String(i + 2), { size: 0.7 * em, font: 'mono', w: 700 }); // 그 질문이 나오는 구획 순서(2~6)
      k.text(x + 2.0 * em, cy + 1.0 * em, q, { size: 0.76 * em, lh: 0.76 * em * 1.25, font: 'body', w: 700, maxW: w - 2.5 * em, soft: true });
      return { kind: 'press', key: 'step', value: `s${i + 2}`, on, label: q, x, y: cy, w, h: c.h };
    });
    const ay = y + list.length * (c.h + c.gap) + 0.2 * em;
    k.rect(x, ay, w, c.ans, { ink: sel < 0 ? 'line' : 'ink', w: sel < 0 ? 1 : 1.6, dash: sel < 0 ? [4, 3] : undefined });
    if (sel < 0) cap(k, x + 0.6 * em, ay + 1.35 * em, T.stepsEmpty[lang], em, { maxW: w - 1.2 * em });
    else k.text(x + 0.6 * em, ay + 0.95 * em, [[`${T.answer[lang]}  `, 700], [list[sel][1], 400]], { size: 0.7 * em, lh: 0.7 * em * 1.25, font: 'body', maxW: w - 1.2 * em, soft: true });
    return regions;
  },
  alt: (state, lang) => { const list = T.steps[lang]; const i = list.findIndex((_q, j) => state.step === `s${j + 2}`); return i < 0 ? list.map(([q]) => q).join(' ') : `${list[i][0]} ${T.answer[lang]}: ${list[i][1]}`; },
};

/** 2쪽 맨 위: 큰 답 + 우선순위 사다리(8개 장르를 순서대로). IMDb 장르 조합을 고르면 위에서부터 처음 걸리는 줄(들어가는 장르)에 불이 켜지고, 조합의 다른 장르가 속한 줄은 옅게 표시된다. 작품 이름은 쓰지 않는다 */
const COMBO = (state: Record<string, unknown>) => COMBOS[Math.min(COMBOS.length - 1, Math.max(0, Number(state.combo ?? 0) || 0))];
const comboAlt = (c: string[], lang: Lang) => `${c.join(' + ')} ${T.goesTo[lang]} ${MAP[landsIn(c)][0]}`;
const LAD = (w: number, em: number) => { const n = narrow(w, em); return { top: (n ? 4.6 : 2.9) * em, chips: (n ? 7.4 : 3.7) * em, row: (n ? 2.0 : 1.12) * em }; };
const ladder: PaperFigure = {
  id: 'ladder',
  chapter: 'labels',
  at: 'top',
  init: { combo: 0 },
  height: (w, em) => { const c = LAD(w, em); return c.top + 1.3 * em + c.chips + MAP.length * c.row + 2.9 * em; },
  draw({ k, x, y, w, em, lang, state }) {
    const n = narrow(w, em);
    const c = LAD(w, em);
    const combo = COMBO(state);
    const win = landsIn(combo);
    answer(k, x, y + 0.2 * em, T.ladderBig[lang], w, em);
    cap(k, x, y + c.top + 0.8 * em, T.ladderPick[lang], em, { maxW: w });
    // 조합 단추: 폭을 넘으면 다음 줄로
    let cx = x;
    let cy = y + c.top + 1.3 * em + (n ? 1.0 * em : 0.4 * em);
    const regions: Region[] = COMBOS.map((cb, i) => {
      const label = cb.join(' + ');
      const bw = label.length * 0.62 * 0.6 * em + 1.2 * em;
      if (cx > x && cx + bw > x + w) { cx = x; cy += 1.75 * em; }
      const on = cb === combo;
      k.rect(cx, cy, bw, 1.4 * em, { ink: 'ink', w: 1 }, on ? { ink: 'ink', c: MARK, a: 0.3 } : undefined);
      k.text(cx + bw / 2, cy + 0.95 * em, label, { size: 0.62 * em, font: 'mono', w: on ? 700 : 400, anchor: 'middle' });
      const r: Region = { kind: 'press', key: 'combo', value: String(i), on, label, x: cx, y: cy, w: bw, h: 1.4 * em };
      cx += bw + 0.4 * em;
      return r;
    });
    // 사다리
    const ty = y + c.top + 1.3 * em + c.chips;
    const lw = n ? 0 : 9.4 * em;
    MAP.forEach(([g, list], i) => {
      const ry = ty + i * c.row;
      const hit = combo.some((v) => list.includes(v));
      const on = i === win;
      k.rect(x, ry, w, c.row - 2, on ? { ink: 'ink', w: 1.5 } : undefined, on ? { ink: 'ink', c: MARK, a: 0.3 } : hit ? { ink: 'ink', a: 0.1 } : { ink: 'ink', a: 0.03 });
      k.text(x + 0.4 * em, ry + 0.78 * em, String(i + 1), { size: 0.62 * em, font: 'mono', ink: 'ink2' });
      k.text(x + 1.5 * em, ry + 0.8 * em, g, { size: 0.7 * em, font: 'body', w: on ? 700 : 400, ink: g === 'Drama' && !on ? 'ink2' : 'ink' });
      const segs: [string, 400 | 700][] = list.flatMap((v, j): [string, 400 | 700][] => [[j ? ', ' : '', 400], [v, combo.includes(v) ? 700 : 400]]);
      k.text(n ? x + 1.5 * em : x + 1.5 * em + lw, ry + (n ? 1.65 : 0.78) * em, segs, { size: 0.58 * em, font: 'mono', ink: hit ? 'ink' : 'ink2' });
    });
    cap(k, x, ty + MAP.length * c.row + 1.1 * em, comboAlt(combo, lang), em, { ink: 'ink', w: 700, maxW: w });
    cap(k, x, ty + MAP.length * c.row + 2.1 * em, `Drama: ${T.dramaOut[lang]}`, em);
    if (!n) tag(k, x + w - 6 * em, y + c.top + 0.8 * em - 1.6 * em, T.choose[lang], em);
    return regions;
  },
  alt: (state, lang) => `${T.ladderBig[lang]}. ${comboAlt(COMBO(state), lang)}. ${MAP.map(([g, list], i) => `${i + 1} ${g} (${list.join(', ')})`).join('; ')}. Drama: ${T.dramaOut[lang]}.`,
};

/** 2쪽 "57.0%" 문단 뒤: 100칸 와플(넓게 묶은 장르) */
const coarse: PaperFigure = {
  id: 'coarse',
  chapter: 'labels',
  at: 3,
  withPrev: true,
  height: (_w, em) => 7.0 * em,
  draw({ k, x, y, w, em, lang }) {
    k.rect(x, y, w, 1, undefined, { ink: 'line' });
    cap(k, x, y + 1.0 * em, T.cCoarse[lang], em, { maxW: w });
    const c = 0.5 * em;
    const filled = Math.round(BODY.relabelPct);
    for (let i = 0; i < 100; i++) {
      const cx = x + (i % 10) * c;
      const cy = y + 1.6 * em + Math.floor(i / 10) * c;
      k.rect(cx + 0.5, cy + 0.5, c - 1.5, c - 1.5, i < filled ? undefined : { ink: 'line', w: 1 }, i < filled ? { ink: 'ink' } : undefined);
    }
    const tx = x + 10 * c + 0.9 * em;
    big(k, tx, y + 3.3 * em, `${BODY.relabelPct.toFixed(1)}%`, em, 1.6);
    body(k, tx, y + 4.5 * em, T.coarseNote[lang], em, x + w - tx, 0.7);
    return [];
  },
  alt: (_s, lang) => `${T.cCoarse[lang]}: ${BODY.relabelPct.toFixed(1)}% ${T.coarseNote[lang]}.`,
};

/** 3쪽 맨 위: 큰 답 + 장르 타일 7개(하나 선택) → 그 장르의 여섯 전환을 지그재그 방향에 맞춘 막대(가장 약한 것에 불, 2pp 점선). 넓은 종이는 타일 한 줄, 좁은 종이는 4 + 3 두 줄 */
const tileCols = (w: number, em: number) => (w / 7 >= 3.9 * em ? 7 : 4);
const tileH = (w: number, em: number) => (tileCols(w, em) === 7 ? 1.6 : 3.4) * em; // 두 줄일 때(좁은 종이)는 줄끼리 누르는 칸(44px)이 겹치지 않게 높인다
const MOVES_TOP = (w: number, em: number) => (narrow(w, em) ? 4.6 : 2.4) * em;
const tiles: PaperFigure = {
  id: 'tiles',
  chapter: 'rule',
  at: 'top',
  init: { group: SCIFI },
  height: (w, em) => MOVES_TOP(w, em) + Math.ceil(7 / tileCols(w, em)) * (tileH(w, em) + 0.3 * em) + (narrow(w, em) ? 10.6 : 7.1) * em,
  draw({ k, x, y, w, em, lang, state }) {
    const cols = tileCols(w, em);
    const gap = 0.3 * em;
    const tw = (w - gap * (cols - 1)) / cols;
    const h = tileH(w, em);
    const sel = String(state.group ?? SCIFI) in C1 ? String(state.group ?? SCIFI) : SCIFI;
    answer(k, x, y + 0.2 * em, T.ruleBig[lang], w, em);
    const y0 = y + MOVES_TOP(w, em);
    const regions: Region[] = [];
    GROUPS.forEach((g, i) => {
      const tx = x + (i % cols) * (tw + gap);
      const ty = y0 + Math.floor(i / cols) * (h + gap);
      const on = g === sel;
      k.rect(tx, ty, tw, h, { ink: 'line', w: on ? 1.5 : 1, c: on ? MARK : undefined }, on ? { ink: 'ink', c: MARK, a: 0.22 } : { ink: 'ink', a: 0.03 });
      k.text(tx + tw / 2, ty + h / 2 + 0.2 * em, short(g), { size: (cols === 7 ? 0.52 : 0.6) * em, // 한 줄 7칸에서는 "Documentary"가 칸 가장자리에 닿지 않게
        font: 'body', w: on ? 700 : 400, anchor: 'middle' });
      regions.push({ kind: 'press', key: 'group', value: g, on, label: g, x: tx, y: ty, w: tw, h });
    });
    const by = y0 + Math.ceil(GROUPS.length / cols) * (h + gap);
    k.text(x, by + 1.0 * em, [[`${sel}  `, 700], [`${T.weakest[lang]}  `, 400], [ppU(pp(C1[sel], true), lang), 700]], { size: 0.68 * em, lh: 0.68 * em * 1.3, font: 'mono', ink: 'ink', maxW: w, soft: true });
    cap(k, x, by + (narrow(w, em) ? 2.9 : 2.0) * em, `${T.dir[lang][DIR[sel]]} · ${T.movesAxis[lang]}`, em, { maxW: w });
    // 여섯 전환 막대: 모든 장르가 같은 눈금(위 = 지그재그 방향으로 움직임, 아래 = 반대로 움직임)
    const top = by + (narrow(w, em) ? 4.6 : 3.2) * em;
    const base = by + (narrow(w, em) ? 8.8 : 5.7) * em;
    const Y = (v: number) => base - ((v - MOVE_LO) / (MOVE_HI - MOVE_LO)) * (base - top);
    k.rect(x, Y(0), w, 1, undefined, { ink: 'ink', a: 0.4 });
    k.line([[x, Y(2)], [x + w, Y(2)]], { ink: 'ink', w: 1.2, dash: [4, 3] });
    const mv = movesOf(sel);
    const weak = mv.indexOf(Math.min(...mv));
    const sw = w / mv.length;
    mv.forEach((v, i) => {
      const bx = x + i * sw + sw * 0.22;
      const on = i === weak;
      k.rect(bx, Math.min(Y(v), Y(0)), sw * 0.56, Math.max(2, Math.abs(Y(v) - Y(0))), on ? { ink: 'ink', w: 1.5 } : undefined, on ? { ink: 'ink', c: MARK, a: 0.85 } : { ink: 'ink', a: 0.28 });
      k.text(bx + sw * 0.28, (v >= 0 ? Y(v) : Y(0)) - 0.3 * em, pp(v, true), { size: 0.6 * em, font: 'mono', w: on ? 700 : 400, anchor: 'middle' });
      cap(k, bx + sw * 0.28, base + 1.2 * em, stepName(i, lang), em, { anchor: 'middle', ink: on ? 'ink' : 'ink2', w: on ? 700 : 400 });
    });
    return regions;
  },
  alt: (state, lang) => `${T.ruleBig[lang]}. ${line(String(state.group ?? SCIFI) in C1 ? String(state.group ?? SCIFI) : SCIFI, lang)}`,
};

/** 5쪽 맨 위: 큰 답(2pp에서 기준을 넘은 뒤섞은 순서 수) + 우연 분포 히스토그램 + 끌 수 있는 기준선. 기준을 넘은 순서(막대)를 강조하고 아래 한 줄에 개수를 적는다. 뒤섞은 순서에는 "통과"라는 말을 쓰지 않는다(장르 판정과 헷갈리지 않게) */
const HIST = { lo: -1, hi: 3.2, bin: 0.1, min: 0, max: 3, step: 0.05, snaps: [1.5, 2, 3] };
const histCaption = (v: number, lang: Lang) => (lang === 'ko'
  ? `${ppU(th(v), lang)} 기준: 뒤섞은 순서 ${num(TOTAL)}가지 중 ${num(passAt(v))}가지가 기준을 넘음 · ${T.observed.ko} ${ppU(pp(CLOSEST.pp), lang)}`
  : `At ${ppU(th(v), lang)}: ${num(passAt(v))} of ${num(TOTAL)} shuffled orders are over the bar · ${T.observed.en} ${ppU(pp(CLOSEST.pp), lang)}`);
const HIST_TOP = 3.6;
const HIST_LEG = (w: number, em: number) => (narrow(w, em) ? 3.3 : 1.5) * em;
const hist: PaperFigure = {
  id: 'hist',
  chapter: 'chance',
  at: 'top',
  init: { theta: 2 },
  height: (w, em) => (HIST_TOP + 14.9) * em + HIST_LEG(w, em),
  draw({ k, x, y: yy, w, em, lang, state, hint }) {
    const v = Number(state.theta ?? 2);
    // 큰 답(2pp 기준의 값으로 고정)
    const bw0 = k.text(x, yy + 1.9 * em, lang === 'ko' ? `${num(TOTAL)}가지 중 ${passAt(2)}가지` : `${passAt(2)} of ${num(TOTAL)}`, { size: 1.7 * em, font: 'mono', w: 700 }).w;
    k.rect(x, yy + 2.2 * em, bw0, 0.24 * em, undefined, { ink: 'ink', c: MARK, a: 0.85 });
    cap(k, x, yy + 3.3 * em, T.chanceSub[lang], em, { ink: 'ink', w: 700, maxW: w });
    const y = yy + HIST_TOP * em;
    const tw = cap(k, x, y + 0.9 * em, T.histTitle[lang], em).w;
    tag(k, Math.min(x + tw + 0.8 * em, x + w - 8 * em), y + 0.9 * em + (x + tw + 0.8 * em > x + w - 8 * em ? 1.1 * em : 0), hint.drag, em);
    const top = y + 3.1 * em; // 그래프 위(기준선 손잡이·라벨 자리 포함)
    const base = y + 9.8 * em;
    const X = (m: number) => x + ((m - HIST.lo) / (HIST.hi - HIST.lo)) * w;
    const n = Math.round((HIST.hi - HIST.lo) / HIST.bin);
    const bins = Array.from({ length: n }, () => [0, 0]); // [기준 미만, 기준 이상]
    for (const [m, c] of PERM) bins[Math.min(n - 1, Math.max(0, Math.floor((m - HIST.lo) / HIST.bin + 1e-9)))][m >= v - 1e-9 ? 1 : 0] += c;
    const max = Math.max(...bins.map(([a, b]) => a + b));
    const bw = w / n;
    const H = base - top - 1.2 * em;
    bins.forEach(([a, b], i) => {
      const bx = x + i * bw + 0.5;
      const ha = (a / max) * H;
      const hb = (b / max) * H;
      if (a) k.rect(bx, base - ha, bw - 1, ha, undefined, { ink: 'ink', a: 0.24 });
      if (b) k.rect(bx, base - ha - Math.max(hb, 2), bw - 1, Math.max(hb, 2), undefined, { ink: 'ink', c: MARK }); // 기준을 넘은 순서는 적어도 2px로 보이게
    });
    k.rect(x, base, w, 1, undefined, { ink: 'line' });
    cap(k, x, top + 2.0 * em, `↑ ${T.histY[lang]}`, em); // 세로축 이름(왼쪽 위, 분포의 빈 곳)
    for (let t = -1; t <= 3; t++) cap(k, X(t), base + 1.1 * em, String(t).replace('-', '−'), em, { anchor: 'middle' });
    cap(k, x + w, base + 2.2 * em, T.histAxis[lang], em, { anchor: 'end', maxW: w });
    // 실제 순서
    const ox = X(CLOSEST.pp);
    k.rect(ox - 0.75, top + 1.2 * em, 1.5, base - top - 1.2 * em, undefined, { ink: 'ink' });
    k.circle(ox, top + 1.2 * em, 0.22 * em, undefined, { ink: 'ink' });
    cap(k, ox - 0.4 * em, top + 1.0 * em, `${T.observed[lang]} ${pp(CLOSEST.pp)}`, em, { anchor: 'end', w: 700, ink: 'ink' });
    // 기준선(끌기)
    const lx = X(v);
    k.rect(lx - 1.25, top, 2.5, base - top, undefined, { ink: 'ink', c: MARK });
    k.rect(lx - 0.7 * em, top - 0.45 * em, 1.4 * em, 0.9 * em, undefined, { ink: 'ink', c: MARK });
    const right = lx + 5 * em < x + w;
    k.text(lx + (right ? 0.95 : -0.95) * em, top + 0.28 * em, `${T.threshold[lang]} ${ppU(th(v), lang)}`, { size: 0.78 * em, font: 'mono', w: 700, anchor: right ? 'start' : 'end' });
    // 범례: 회색 막대, 강조 막대, 세로선
    const ly = y + 12.3 * em;
    const nrw = narrow(w, em);
    T.legend[lang].forEach((s, i) => {
      const gx = nrw ? x : x + i * (w / 3);
      const gy = ly + (nrw ? i * 1.05 * em : 0);
      if (i < 2) k.rect(gx, gy + 0.15 * em, 0.9 * em, 0.7 * em, undefined, i ? { ink: 'ink', c: MARK } : { ink: 'ink', a: 0.24 });
      else { k.rect(gx + 0.4 * em, gy, 1.5, 0.95 * em, undefined, { ink: 'ink' }); k.circle(gx + 0.45 * em, gy, 0.18 * em, undefined, { ink: 'ink' }); }
      cap(k, gx + 1.2 * em, gy + 0.75 * em, s, em, { ink: 'ink' });
    });
    // 아래 한 줄
    const cy = ly + HIST_LEG(w, em);
    k.rect(x, cy, w, 2.2 * em, { ink: 'line', w: 1 });
    cap(k, x + 0.6 * em, cy + 0.95 * em, histCaption(v, lang), em, { maxW: w - 1.2 * em, ink: 'ink' });
    return [{ kind: 'drag', key: 'theta', axis: 'x', min: HIST.min, max: HIST.max, step: HIST.step, snaps: HIST.snaps, value: v, valueText: histCaption(v, lang), label: `${T.threshold[lang]}, pp`, x: X(HIST.min), y: top - 0.45 * em, w: X(HIST.max) - X(HIST.min), h: base - top + 0.45 * em }];
  },
  alt: (state, lang) => `${T.histAxis[lang]}. ${T.legend[lang].join(', ')}. ${histCaption(Number(state.theta ?? 2), lang)}`,
};

/** 4쪽 맨 위: 큰 답(가장 가까웠던 장르와 margin) + 7개 장르 비중 선 그래프(Sci-Fi & Fantasy 강조, +4.86pp 구간 표시) + "상위 10개 작품 제외" 토글(켜면 제외 비중이 점선으로 겹치고 아래 margin이 바뀐다) + 여섯 움직임의 평균 */
const linesAlt = (on: boolean, lang: Lang) => {
  const m = ppU(pp(on ? CLOSEST_C2 : CLOSEST.pp, true), lang);
  const year = 'H1 2025'.split(' ')[1];
  return lang === 'ko'
    ? `Sci-Fi & Fantasy 비중은 ${year}년 상반기에서 하반기로 ${ppU(pp(JUMP, true), lang)} 움직였습니다. ${on ? T.weakestTop10.ko : T.weakest.ko} ${m}. ${T.closestSub.ko}`
    : `Sci-Fi & Fantasy share: ${ppU(pp(JUMP, true), lang)} from ${half('H1 2025', lang)} to ${half('H2 2025', lang)}. ${(on ? T.weakestTop10 : T.weakest).en} ${m}. ${T.closestSub.en}`;
};
const LINES_TOP = (w: number, em: number) => (narrow(w, em) ? 6.4 : 4.3) * em;
const lines: PaperFigure = {
  id: 'lines',
  chapter: 'closest',
  at: 'top',
  init: { top10: false },
  height: (w, em) => LINES_TOP(w, em) + (narrow(w, em) ? 14.4 : 13.5) * em,
  draw({ k, x, y: yy, w, em, lang, state, hint }) {
    const on = !!state.top10;
    const ae = answer(k, x, yy + 0.2 * em, `${SCIFI}, margin ${ppU(pp(CLOSEST.pp, true), lang)}`, w, em);
    k.text(x, ae + 1.0 * em, T.closestSub[lang], { size: 0.85 * em, font: 'body', w: 700 });
    const y = yy + LINES_TOP(w, em);
    cap(k, x, y + 0.9 * em, T.linesTitle[lang], em, { maxW: w });
    // 토글 줄
    const ty = y + 1.6 * em;
    const sw = 2.1 * em;
    const sh = 1.1 * em;
    k.rect(x, ty, sw, sh, { ink: 'ink', w: 1 }, on ? { ink: 'ink', c: MARK, a: 0.55 } : undefined);
    k.rect(x + (on ? sw - sh + 2 : 2), ty + 2, sh - 4, sh - 4, undefined, { ink: 'ink' }); // 손잡이: 꺼짐 = 왼쪽, 켜짐 = 오른쪽
    const lw = cap(k, x + sw + 0.5 * em, ty + 0.8 * em, T.top10[lang], em, { ink: 'ink' }).w;
    const tagW = x + sw + lw + 7 * em < x + w ? tag(k, x + sw + 0.5 * em + lw + 0.7 * em, ty + 0.8 * em, hint.toggle, em) : 0;
    // 그래프
    const left = x + 1.8 * em;
    const top = y + 3.7 * em;
    const base = y + (lang === 'ko' ? 7.8 : 8.4) * em; // ko 눈금은 두 줄("2025" / "상반기")
    const X = (i: number) => left + (i / (HALVES.length - 1)) * (x + w - left - 1.3 * em);
    const Y = (s: number) => base - (s / 36) * (base - top);
    for (const s of [0, 10, 20, 30]) { k.rect(left, Y(s), x + w - left, 1, undefined, { ink: 'ink', a: s ? 0.08 : 0.3 }); cap(k, left - 0.4 * em, Y(s) + 0.22 * em, String(s), em, { anchor: 'end' }); }
    HALVES.forEach((h, i) => half(h, lang).split(lang === 'ko' ? ' ' : '\n').forEach((t, n) => cap(k, X(i), base + (1.05 + n * 0.8) * em, t, em, { anchor: 'middle' })));
    for (const g of GROUPS) if (g !== SCIFI) k.line(SHARE[g].map((s, i): Pt => [X(i), Y(s)]), { ink: 'ink', w: 1, a: 0.28 });
    const s1 = SHARE[SCIFI];
    if (on) k.line(SCIFI_C2.map((s, i): Pt => [X(i), Y(s)]), { ink: 'ink', w: 1.5, dash: [4, 3] });
    const a = HALVES.indexOf('H1 2025');
    k.line([[X(a), Y(s1[a])], [X(a + 1), Y(s1[a + 1])]], { ink: 'ink', w: 9, c: MARK, cap: 'round' }); // 굵은 바탕 띠(곱하기 합성이라 검은 선 아래에 둔다)
    k.line(s1.map((s, i): Pt => [X(i), Y(s)]), { ink: 'ink', w: 2.5 });
    s1.forEach((s, i) => k.circle(X(i), Y(s), 0.2 * em, { ink: 'ink', w: 1.5 }, { ink: 'bg' }));
    k.text(X(a + 1), Y(s1[a + 1]) - 0.7 * em, ppU(pp(JUMP, true), lang), { size: 0.8 * em, font: 'mono', w: 700, anchor: 'middle' });
    // 아래: 지금 보는 판정의 margin + 여섯 움직임의 평균
    const by = y + 10.0 * em; // 아래 숫자 칸: 라벨이 두 줄까지(그림 높이 안에서)
    k.rect(x, by, w, 1, undefined, { ink: 'line' });
    const cw = w / 2;
    k.text(x, by + 1.6 * em, ppU(pp(on ? CLOSEST_C2 : CLOSEST.pp, true), lang), { size: 1.25 * em, font: 'mono', w: 700 });
    cap(k, x, by + 2.45 * em, on ? T.weakestTop10[lang] : T.weakest[lang], em, { maxW: cw - 0.8 * em });
    k.rect(x + cw, by + 1, 1, 3.3 * em - 1, undefined, { ink: 'line' });
    k.text(x + cw + 0.6 * em, by + 1.6 * em, ppU(MEAN_ALIGNED.toFixed(2), lang), { size: 1.25 * em, font: 'mono', w: 700 });
    cap(k, x + cw + 0.6 * em, by + 2.45 * em, T.meanAligned[lang], em, { maxW: cw - 0.8 * em });
    return [{ kind: 'toggle', key: 'top10', on, label: T.top10[lang], x, y: ty - 0.2 * em, w: sw + 0.5 * em + lw + tagW + 0.7 * em, h: sh + 0.4 * em }];
  },
  alt: (state, lang) => linesAlt(!!state.top10, lang),
};

/** 6쪽 맨 위: 큰 답 + 날짜가 있는 예측의 그림: 관측된 2026년 상반기 비중(숫자 + 굵은 눈금)과 그 위아래 2pp 띠만. 미래 값은 그리지 않는다. 띠는 장르마다 같은 크기(높이가 비중을 뜻하지 않는다) */
const PRED_TOP = (w: number, em: number) => (narrow(w, em) ? 6.2 : 4.4) * em;
const predict: PaperFigure = {
  id: 'predict',
  chapter: 'next',
  at: 'top',
  height: (w, em) => PRED_TOP(w, em) + (narrow(w, em) ? 7.4 : 6.4) * em,
  draw({ k, x, y: yy, w, em, lang }) {
    answer(k, x, yy + 0.2 * em, T.nextBig[lang], w, em, 1.2);
    const y = yy + PRED_TOP(w, em);
    const h = (narrow(w, em) ? 7.4 : 6.4) * em;
    const t = cap(k, x + 0.6 * em, y + 1.0 * em, T.predTitle[lang], em, { maxW: w - 1.2 * em });
    k.rect(x, y, w, h, { ink: 'line', w: 1 });
    const mid = y + h - 2.2 * em;
    void t;
    const cw = (w - 1.2 * em) / GROUPS.length;
    const i = HALVES.indexOf('H1 2026');
    GROUPS.forEach((g, n) => {
      const cx = x + 0.6 * em + (n + 0.5) * cw;
      const bw = Math.min(cw * 0.62, 2.4 * em);
      k.rect(cx - bw / 2, mid - 0.55 * em, bw, 1.1 * em, undefined, { ink: 'ink', c: MARK, a: 0.45 });
      k.rect(cx - bw / 2, mid - 1, bw, 2, undefined, { ink: 'ink' });
      cap(k, cx, mid - 0.85 * em, SHARE[g][i].toFixed(1), em, { anchor: 'middle', ink: 'ink', w: 700 });
      cap(k, cx, mid + 1.55 * em, g.split(' ')[0], em, { anchor: 'middle' });
    });
    return [];
  },
  alt: (_s, lang) => `${T.nextBig[lang]} ${T.predTitle[lang]}: ${GROUPS.map((g) => `${g} ${SHARE[g][HALVES.indexOf('H1 2026')].toFixed(1)}`).join(', ')}.`,
};

// ---- 7쪽: 한계를 칸 그림으로(두 칸씩, 줄마다 그림 하나라 쪽 사이에서 나뉠 수 있다). 값은 본문 08장 문장과 CSV에서만 ----
const ROW_H = 7.6;
type Cell = { title: (l: Lang) => string; alt: (l: Lang) => string; draw(k: Kit, x: number, y: number, w: number, em: number, lang: Lang): void };
/** 칸 줄(한 칸이면 전체 폭): 칸마다 위 선 + 작은 제목, 내용은 draw(칸 x, 칸 폭, 제목 아래 y) */
const row2 = (id: string, cells: Cell[]): PaperFigure => ({
  id,
  chapter: 'limits',
  at: 0,
  height: (_w, em) => ROW_H * em,
  draw({ k, x, y, w, em, lang }) {
    const gap = 1.2 * em;
    const cw = (w - gap * (cells.length - 1)) / cells.length;
    cells.forEach((c, i) => {
      const cx = x + i * (cw + gap);
      k.rect(cx, y, cw, 1, undefined, { ink: 'line' });
      const t = cap(k, cx, y + 1.0 * em, c.title(lang), em, { maxW: cw });
      c.draw(k, cx, y + 1.0 * em + (t.lines - 1) * 0.62 * em * 1.3, cw, em, lang);
    });
    return [];
  },
  alt: (_s, lang) => cells.map((c) => c.alt(lang)).join(' '),
});
function body(k: Kit, x: number, y: number, s: string, em: number, maxW: number, size = 0.7) { return k.text(x, y, s, { size: size * em, lh: size * em * 1.35, font: 'body', ink: 'ink2', maxW, soft: true }); }
function big(k: Kit, x: number, y: number, s: string, em: number, size = 1.9) { return k.text(x, y, s, { size: size * em, font: 'mono', w: 700 }); }

const limitsA = row2('limitsA', [
  { // 반기 7개: 점 7개
    title: (l) => T.c7[l],
    alt: (l) => `${T.c7[l]}: ${half(HALVES[0], l)} – ${half(HALVES[HALVES.length - 1], l)}.`,
    draw(k, x, y, w, em, l) {
      big(k, x, y + 2.3 * em, String(HALVES.length), em);
      const step = Math.min(1.25 * em, (w - 0.8 * em) / (HALVES.length - 1));
      HALVES.forEach((_h, i) => k.circle(x + 0.4 * em + i * step, y + 3.7 * em, 0.34 * em, undefined, { ink: 'ink' }));
      cap(k, x, y + 5.1 * em, half(HALVES[0], l), em);
      cap(k, x + 0.8 * em + (HALVES.length - 1) * step, y + 5.1 * em, half(HALVES[HALVES.length - 1], l), em, { anchor: 'end' });
    },
  },
  { // 장르별 평균 비중: 큰 장르(Crime & Thriller) 강조
    title: (l) => T.cLarge[l],
    alt: (l) => `${T.cLarge[l]}: ${CRIME} ${MEAN[CRIME].toFixed(2)}%.`,
    draw(k, x, y, w, em) {
      const lw = 5.4 * em;
      const max = Math.max(...GROUPS.map((g) => MEAN[g]));
      const rh = (ROW_H - 2.6) * em / GROUPS.length;
      GROUPS.forEach((g, i) => {
        const ry = y + 0.6 * em + i * rh;
        const on = g === CRIME;
        cap(k, x + lw - 0.4 * em, ry + rh * 0.72, short(g), em, { anchor: 'end', ink: on ? 'ink' : 'ink2', w: on ? 700 : 400 });
        const bw = (MEAN[g] / max) * (w - lw - 3.6 * em);
        k.rect(x + lw, ry + rh * 0.18, bw, rh * 0.64, undefined, { ink: 'ink', a: on ? 1 : 0.28 });
        if (on) cap(k, x + lw + bw + 0.3 * em, ry + rh * 0.72, `${MEAN[g].toFixed(2)}%`, em, { ink: 'ink', w: 700 });
      });
    },
  },
]);
const limitsB = row2('limitsB', [
  { // 모호한 key 725개 중 668개는 투표 수로
    title: (l) => T.cMatch[l],
    alt: (l) => `${T.cMatch[l]}: ${BODY.keys}. ${BODY.byVotes} ${T.byVotes[l]}. ${T.noHand[l]}.`,
    draw(k, x, y, w, em, lang) {
      big(k, x, y + 2.3 * em, String(BODY.keys), em);
      const a = (BODY.byVotes / BODY.keys) * w;
      k.rect(x, y + 3.0 * em, a - 1, 0.9 * em, undefined, { ink: 'ink' });
      k.rect(x + a + 1, y + 3.0 * em, w - a - 1, 0.9 * em, undefined, { ink: 'ink', c: MARK });
      const t = cap(k, x, y + 4.8 * em, `${BODY.byVotes} ${T.byVotes[lang]}`, em, { maxW: w, ink: 'ink' });
      body(k, x, y + 4.8 * em + t.lines * 0.62 * em * 1.3 + 0.2 * em, T.noHand[lang], em, w);
    },
  },
  { // 장르가 없는 시간: 첫 반기와 마지막 반기 값만(본문이 "꾸준히 오른 것은 아님"이라 했으므로 둘을 선으로 잇지 않는다)
    title: (l) => T.cCover[l],
    alt: (l) => `${T.cCover[l]}: ${half(HALVES[0], l)} ${BODY.unlabelled[0]}%, ${half(HALVES[HALVES.length - 1], l)} ${BODY.unlabelled[1]}%. ${T.notSteady[l]}.`,
    draw(k, x, y, w, em, lang) {
      const [a, b] = BODY.unlabelled;
      const Y = (v: number) => y + 4.3 * em - ((v - a) / (b - a)) * 1.3 * em;
      const xs = [x + 1.2 * em, x + w - 1.6 * em];
      [a, b].forEach((v, i) => {
        k.circle(xs[i], Y(v), 0.26 * em, undefined, { ink: 'ink' });
        cap(k, xs[i], Y(v) - 0.6 * em, `${v.toFixed(2)}%`, em, { anchor: 'middle', ink: 'ink', w: 700 });
        cap(k, xs[i], y + 5.4 * em, half(HALVES[i ? HALVES.length - 1 : 0], lang), em, { anchor: 'middle' });
      });
      cap(k, (xs[0] + xs[1]) / 2, y + 3.9 * em, T.notSteady[lang], em, { anchor: 'middle', maxW: xs[1] - xs[0] - 3 * em });
    },
  },
]);
const limitsC = row2('limitsC', [
  { // 해 보지 않은 확인: 빈 네모 넷(전체 폭, 두 단)
    title: (l) => T.cNotDone[l],
    alt: (l) => `${T.cNotDone[l]}: ${T.notDone[l].join(', ')}.`,
    draw(k, x, y, w, em, lang) {
      const two = !narrow(w, em);
      const cw = two ? (w - 1.2 * em) / 2 : w;
      const ty = [y + 1.5 * em, y + 1.5 * em];
      T.notDone[lang].forEach((s, i) => {
        const c = two ? i % 2 : 0;
        const cx = x + c * (cw + 1.2 * em);
        k.rect(cx + 0.5, ty[c] - 0.62 * em, 0.7 * em, 0.7 * em, { ink: 'ink', w: 1 });
        ty[c] += body(k, cx + 1.1 * em, ty[c], s, em, cw - 1.1 * em, 0.72).lines * 0.72 * em * 1.35 + 0.25 * em;
      });
    },
  },
]);

export const netflix: PaperFigure[] = [ask, no, steps, ladder, coarse, tiles, lines, hist, predict, limitsA, limitsB, limitsC];
