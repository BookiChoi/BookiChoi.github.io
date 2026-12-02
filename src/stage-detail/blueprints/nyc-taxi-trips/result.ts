// 탭 01 RESULT: 주인공 = 혼잡 구역 비중의 변화(옐로캡 · HVFHV), 그 옆에 전·후 수준 값과 전후 비교 주의 한 줄.
// 나머지 세 질문의 답은 아래 작은 카드이고, 카드마다 그 답에 붙는 단서(시험하지 않은 것, 기준, S3의 2025년 12월)를 표식으로 단다. 문장은 본문 01·07장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { BASE_FHVHV, LEVEL, N80, PASS, POOLED, pp, ZONE } from './data';
import { item } from './kit';

export const result: BpTab = {
  label: { en: 'RESULT', ko: '결과' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    const u = (v: string) => L(`${v} pp`, `${v}pp`);
    k.label(52, 118, L('FOUR QUESTIONS, FOUR ANSWERS', '질문 넷, 답 넷'));
    // ---- 주인공: 네 번째 질문 ----
    k.card(52, 138, 896, 190, { ink: 'ink', w: 2.2 }, 'card hero', { fill: { ink: 'ink', a: 0.06 } });
    k.rect(52, 138, 8, 190, undefined, { ink: 'ink' });
    k.label(84, 172, L('Q4 · DID TRIPS MOVE AWAY FROM THE CONGESTION ZONE?', 'Q4 · 운행이 혼잡 구역에서 멀어졌나?'), { ink: 'ink' });
    const b = k.text(84, 238, `${pp(ZONE.yellow.main)} · ${pp(ZONE.fhvhv.main)}`, { size: 70, w: 700, count: true });
    k.text(84 + b.w + 10, 238, 'pp', { size: 30, w: 700 });
    k.text(84, 264, L('yellow taxis · HVFHV', '옐로캡 · HVFHV'), { size: 17, font: L('mono', 'body'), w: 600 });
    k.text(84, 290, L('It is a before-and-after comparison, so the effect of the fee cannot be separated out.', '전후 비교라서 요금의 효과를 따로 떼어낼 수는 없습니다.'), { size: 16.2, maxW: 470, lh: 21 });
    k.text(590, 198, L('The share of trips starting or ending in the zone fell between January–September 2024 and the same months of 2026.', '구역에서 출발하거나 도착한 운행의 비중이 2024년 1~9월에서 2026년 같은 달 사이에 줄었습니다.'), { size: 16.2, ink: 'ink2', maxW: 336, lh: 21 });
    // 전·후 수준 값(눈금 둘과 화살표)
    ([['yellow', L('yellow taxis', '옐로캡')], ['fhvhv', 'HVFHV']] as ['yellow' | 'fhvhv', string][]).forEach(([s, name], i) => {
      const y = 282 + i * 24;
      const a = k.text(590, y, `${LEVEL[s].before.toFixed(2)}%`, { size: 16.2, font: 'mono', w: 600 });
      k.arrow([590 + a.w + 8, y - 5], [590 + a.w + 40, y - 5], { ink: 'ink', w: 1.5 }, 7);
      const c = k.text(590 + a.w + 48, y, `${LEVEL[s].after.toFixed(2)}%`, { size: 16.2, font: 'mono', w: 700 });
      k.text(590 + a.w + 48 + c.w + 12, y, name, { size: 16.2, ink: 'ink2' });
    });
    // ---- 나머지 세 답 ----
    const X = (i: number) => 52 + i * 304;
    const head = (i: number, q: string, a: string) => {
      k.card(X(i), 344, 288, 302, { ink: 'ink', w: 1.6 }, `card ${i + 1}`, { corner: true });
      const t = k.label(X(i) + 18, 376, q, { maxW: 252, lh: 21 });
      k.text(X(i) + 18, t.y + 26, a, { size: 30, w: 700 });
      return t.y + 58;
    };
    let y = head(0, L('Q1 · WHERE ARE THE PICKUPS?', 'Q1 · 픽업은 어디에 몰려 있나?'), L(`${N80.yellow} zones`, `${N80.yellow}개 구역`));
    y = k.text(X(0) + 18, y, L(`hold 80% of yellow-taxi pickups. HVFHV need ${N80.fhvhv}.`, `옐로캡 픽업의 80%를 차지합니다. HVFHV는 ${N80.fhvhv}개 구역이 필요합니다.`), { size: 16.2, ink: 'ink2', maxW: 252, lh: 21 }).y;
    item(k, X(0) + 18, y + 14, L('Not tested:', '시험하지 않음:'), L('whether the lists would hold in other periods.', '이 목록이 다른 기간에도 같을지.'), 252, { open: true });
    y = head(1, L('Q2 · WHERE DO AIRPORT TRIPS END?', 'Q2 · 공항에서 출발한 운행은 어디서 끝나나?'), L('HVFHV only', 'HVFHV만'));
    y = k.text(X(1) + 18, y, L('gets destination zones named in driver guidance, from JFK and LaGuardia. Yellow taxis from the same airports do not.', 'JFK·LaGuardia 출발 운행에서 기사 안내에 목적지 구역을 적습니다. 같은 공항의 옐로캡은 적지 않습니다.'), { size: 16.2, ink: 'ink2', maxW: 252, lh: 21 }).y;
    item(k, X(1) + 18, y + 14, '', L(`HVFHV’s low baseline (${BASE_FHVHV.toFixed(2)}%) may explain part of the contrast.`, `HVFHV는 기준이 ${BASE_FHVHV.toFixed(2)}%로 낮아서 차이의 일부는 거기서 나왔을 수 있습니다.`), 252, { open: true });
    y = head(2, L('Q3 · ARE WEEKEND NIGHTS DIFFERENT?', 'Q3 · 주말 밤은 다른가?'), L(`${PASS} of 12 months`, `12개월 중 ${PASS}개월`));
    y = k.text(X(2) + 18, y, L(`Main definition: ${u(pp(POOLED.yellow.coef, true))} for yellow taxis, ${u(pp(POOLED.fhvhv.coef, true))} for HVFHV.`, `기본 정의: 옐로캡 ${u(pp(POOLED.yellow.coef, true))}, HVFHV ${u(pp(POOLED.fhvhv.coef, true))}.`), { size: 16.2, ink: 'ink2', maxW: 252, lh: 21 }).y;
    // S3에서 HVFHV가 통과하지 못한 한 달: 차이와 월~목 편차를 막대 둘로(값은 본문 07장)
    k.label(X(2) + 18, y + 16, L('S3 · DEC 2025 · HVFHV', 'S3 · 2025년 12월 · HVFHV'));
    ([[7.25, L('gap', '차이')], [8.3, L('Mon–Thu spread', '월~목 편차')]] as [number, string][]).forEach(([v, name], i) => {
      const by0 = y + 26 + i * 20;
      k.rect(X(2) + 18, by0, v * 8, 12, i ? { ink: 'ink', w: 1.4 } : undefined, i ? undefined : { ink: 'ink', a: 0.7 });
      k.text(X(2) + 18 + v * 8 + 8, by0 + 12, `${name} ${u(v.toFixed(2))}`, { size: 16.2, ink: 'ink2' });
    });
    item(k, X(2) + 18, y + 84, '', L('Night trips per day were not counted.', '일별 야간 건수는 세지 않았습니다.'), 252, { open: true });
  },
};
