// 탭 01 RESULT: 답 넷을 질문 순서(Q1 → Q4)로. 위 줄에 Q1~Q3 카드, 아래 넓은 카드에 Q4(혼잡 구역 비중의 변화, 전·후 수준 값, 전후 비교 주의 한 줄).
// 말은 결과 종이(paperFigures/nyc-taxi-trips.ts)의 질문 쪽과 같게 쓴다. 위 세 카드는 카드마다 그 답에 붙는 단서(시험하지 않은 것, 기준, S3의 2025년 12월)를 표식으로 단다. 문장은 본문 01·07장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { BASE_FHVHV, BASE_YELLOW, LEVEL, PASS, POOLED, pp, ZONE } from './data';
import { item } from './kit';

export const result: BpTab = {
  label: { en: 'RESULT', ko: '결과' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    const u = (v: string) => L(`${v} pp`, `${v}pp`);
    k.label(52, 118, L('FOUR QUESTIONS, FOUR ANSWERS', '질문 넷, 답 넷'));
    // ---- Q1~Q3: 위 줄의 카드 셋 ----
    const X = (i: number) => 52 + i * 304;
    const head = (i: number, q: string, a: string) => {
      k.card(X(i), 138, 288, 318, { ink: 'ink', w: 1.6 }, `card ${i + 1}`, { corner: true });
      const t = k.label(X(i) + 18, 170, q, { maxW: 252, lh: 21 });
      k.text(X(i) + 18, t.y + 26, a, { size: 30, w: 700 });
      return t.y + 58;
    };
    let y = head(0, L('Q1 · WHERE ARE THE PICKUPS?', 'Q1 · 픽업은 어디에 몰려 있나?'), `${BASE_YELLOW.toFixed(2)}% · ${BASE_FHVHV.toFixed(2)}%`);
    y = k.text(X(0) + 18, y, L('of pickups are in the top 5 zones (yellow taxis · HVFHV). Yellow taxis are ^^far more concentrated^^ in a few places.', '상위 5개 구역의 픽업 비중(옐로캡 · HVFHV). 옐로캡이 ^^훨씬 몇 곳에 몰려^^ 있습니다.'), { size: 16.2, ink: 'ink2', maxW: 252, lh: 21 }).y;
    item(k, X(0) + 18, y + 14, L('Limit:', '한계:'), L('the lists come from one year of data, October 2025 to September 2026. Whether the same zones would be picked in another year was not checked.', '2025년 10월~2026년 9월 한 해 자료로 만든 목록입니다. 다른 해에도 같은 구역이 뽑힐지는 확인하지 않았습니다.'), 252, { open: true });
    y = head(1, L('Q2 · WHERE DO TRIPS THAT START AT AN AIRPORT END?', 'Q2 · 공항에서 출발한 운행은 어디서 끝나나?'), L('HVFHV only', 'HVFHV만'));
    y = k.text(X(1) + 18, y, L('airport guidance names destination zones (JFK, LaGuardia). Yellow-taxi guidance ^^does not^^.', '공항 안내에 목적지 구역 이름을 적습니다(JFK·LaGuardia). 옐로캡은 ^^적지 않습니다^^.'), { size: 16.2, ink: 'ink2', maxW: 252, lh: 21 }).y;
    item(k, X(1) + 18, y + 14, '', L(`HVFHV’s bar is low (usually ${BASE_FHVHV.toFixed(2)}%); yellow taxis already have ${BASE_YELLOW.toFixed(2)}%. Part of the difference may come from the bar.`, `HVFHV는 평소 ${BASE_FHVHV.toFixed(2)}%로 기준이 낮고, 옐로캡은 평소에도 ${BASE_YELLOW.toFixed(2)}%입니다. 차이 일부는 기준의 차이일 수 있습니다.`), 252, { open: true });
    y = head(2, L('Q3 · ARE WEEKEND NIGHTS DIFFERENT FROM WEEKDAY NIGHTS?', 'Q3 · 주말 밤은 평일 밤과 다른가?'), L(`${PASS} of 12 months`, `12개월 중 ${PASS}개월`));
    y = k.text(X(2) + 18, y, L(`Main definition: ${u(pp(POOLED.yellow.coef, true))} for yellow taxis, ${u(pp(POOLED.fhvhv.coef, true))} for HVFHV.`, `기본 정의: 옐로캡 ${u(pp(POOLED.yellow.coef, true))}, HVFHV ${u(pp(POOLED.fhvhv.coef, true))}.`), { size: 16.2, ink: 'ink2', maxW: 252, lh: 21 }).y;
    // S3에서 HVFHV가 통과하지 못한 한 달: 차이와 월~목 편차를 막대 둘로(값은 본문 07장)
    k.label(X(2) + 18, y + 16, L('S3 · DEC 2025 · HVFHV', 'S3 · 2025년 12월 · HVFHV'));
    ([[7.25, L('gap', '차이')], [8.3, L('Mon–Thu spread', '월~목 편차')]] as [number, string][]).forEach(([v, name], i) => {
      const by0 = y + 26 + i * 20;
      k.rect(X(2) + 18, by0, v * 8, 12, i ? { ink: 'ink', w: 1.4 } : undefined, i ? undefined : { ink: 'ink', a: 0.7 });
      k.text(X(2) + 18 + v * 8 + 8, by0 + 12, `${name} ${u(v.toFixed(2))}`, { size: 16.2, ink: 'ink2' });
    });
    item(k, X(2) + 18, y + 84, '', L('Trips per night were not counted.', '하루 밤 운행 건수는 세지 않았습니다.'), 252, { open: true });
    // ---- Q4: 넓은 카드(맨 아래) ----
    k.card(52, 472, 896, 180, { ink: 'ink', w: 2.2 }, 'card hero', { fill: { ink: 'ink', a: 0.06 } });
    k.rect(52, 472, 8, 180, undefined, { ink: 'ink' });
    k.label(84, 506, L('Q4 · DID CONGESTION-ZONE TRIPS FALL AFTER CONGESTION PRICING BEGAN?', 'Q4 · 혼잡통행료가 시작된 뒤 혼잡 구역 운행이 줄었나?'), { ink: 'ink' });
    const b = k.text(84, 562, `${pp(ZONE.yellow.main)} · ${pp(ZONE.fhvhv.main)}`, { size: 70, w: 700, count: true });
    k.text(84 + b.w + 10, 562, 'pp', { size: 30, w: 700 });
    k.text(84, 588, L('yellow taxis · HVFHV', '옐로캡 · HVFHV'), { size: 17, font: L('mono', 'body'), w: 600 });
    k.text(84, 614, L('Both fell by more than their ^^usual movement^^. Before and after only: the fee’s effect cannot be separated out.', '^^평소 움직임^^보다 더 줄었습니다. 전후 비교라 혼잡통행료의 효과만 따로 떼어낼 수 없습니다.'), { size: 16.2, maxW: 500, lh: 21 });
    k.text(590, 522, L('The share of trips starting or ending in the zone fell between January–September 2024 and the same months of 2026.', '혼잡 구역에서 출발하거나 도착한 운행의 비중이 2024년 1~9월에서 2026년 같은 달 사이에 줄었습니다.'), { size: 16.2, ink: 'ink2', maxW: 336, lh: 21 });
    // 전·후 수준 값(눈금 둘과 화살표)
    ([['yellow', L('yellow taxis', '옐로캡')], ['fhvhv', 'HVFHV']] as ['yellow' | 'fhvhv', string][]).forEach(([s, name], i) => {
      const y = 598 + i * 24;
      const a = k.text(590, y, `${LEVEL[s].before.toFixed(2)}%`, { size: 16.2, font: 'mono', w: 600 });
      k.arrow([590 + a.w + 8, y - 5], [590 + a.w + 40, y - 5], { ink: 'ink', w: 1.5 }, 7);
      const c = k.text(590 + a.w + 48, y, `${LEVEL[s].after.toFixed(2)}%`, { size: 16.2, font: 'mono', w: 700 });
      k.text(590 + a.w + 48 + c.w + 12, y, name, { size: 16.2, ink: 'ink2' });
    });
  },
};
