// 탭 01 RESULT: 주인공 = 혼잡 구역 비중의 변화(옐로캡 · HVFHV)와 전후 비교 주의 한 줄. 나머지 세 질문의 답은 아래 작은 카드. 문장은 본문 01장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { N80, PASS, POOLED, pp, ZONE } from './data';

export const result: BpTab = {
  label: { en: 'RESULT', ko: '결과' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    const u = (v: string) => L(`${v} pp`, `${v}pp`);
    k.label(52, 118, L('FOUR QUESTIONS, FOUR ANSWERS', '질문 넷, 답 넷'));
    // ---- 주인공: 네 번째 질문 ----
    k.card(52, 140, 896, 214, { ink: 'ink', w: 2.2 }, 'card hero', { fill: { ink: 'ink', a: 0.06 } });
    k.rect(52, 140, 8, 214, undefined, { ink: 'ink' });
    k.label(84, 178, L('Q4 · DID TRIPS MOVE AWAY FROM THE CONGESTION ZONE?', 'Q4 · 운행이 혼잡 구역에서 멀어졌나?'), { ink: 'ink' });
    const b = k.text(84, 262, `${pp(ZONE.yellow.main)} · ${pp(ZONE.fhvhv.main)}`, { size: 68, w: 700 });
    k.text(84 + b.w + 12, 262, 'pp', { size: 34, w: 700 });
    k.text(84, 294, L('yellow taxis · HVFHV', '옐로캡 · HVFHV'), { size: 17, font: L('mono', 'body'), w: 600 });
    k.text(580, 214, L('The share of trips starting or ending in the zone fell between January–September 2024 and the same months of 2026.', '구역에서 출발하거나 도착한 운행의 비중이 2024년 1~9월에서 2026년 같은 달 사이에 줄었습니다.'), { size: 17, ink: 'ink2', maxW: 340, lh: 23 });
    k.text(84, 332, L('It is a before-and-after comparison, so the effect of the fee cannot be separated out.', '전후 비교라서 요금의 효과를 따로 떼어낼 수는 없습니다.'), { size: 17, maxW: 840 });
    // ---- 나머지 세 답 ----
    const cells: [string, string, string][] = [
      [L('Q1 · WHERE ARE THE PICKUPS?', 'Q1 · 픽업은 어디에 몰려 있나?'), L(`${N80.yellow} zones`, `${N80.yellow}개 구역`), L(`hold 80% of yellow-taxi pickups. HVFHV need ${N80.fhvhv}.`, `옐로캡 픽업의 80%를 차지합니다. HVFHV는 ${N80.fhvhv}개 구역이 필요합니다.`)],
      [L('Q2 · WHERE DO AIRPORT TRIPS END?', 'Q2 · 공항에서 출발한 운행은 어디서 끝나나?'), L('HVFHV only', 'HVFHV만'), L('gets destination zones named in driver guidance, from JFK and LaGuardia. Yellow taxis from the same airports do not.', 'JFK·LaGuardia 출발 운행에서 기사 안내에 목적지 구역을 적습니다. 같은 공항의 옐로캡은 적지 않습니다.')],
      [L('Q3 · ARE WEEKEND NIGHTS DIFFERENT?', 'Q3 · 주말 밤은 다른가?'), L(`${PASS} of 12 months`, `12개월 중 ${PASS}개월`), L(`Under the main definition the weekend night share is higher: ${u(pp(POOLED.yellow.coef, true))} for yellow taxis, ${u(pp(POOLED.fhvhv.coef, true))} for HVFHV.`, `기본 정의에서 야간 운행 비중은 주말이 더 높습니다. 옐로캡 ${u(pp(POOLED.yellow.coef, true))}, HVFHV ${u(pp(POOLED.fhvhv.coef, true))}입니다.`)],
    ];
    cells.forEach(([q, a, s], i) => {
      const x = 52 + i * 304;
      k.card(x, 378, 288, 244, { ink: 'ink', w: 1.6 }, `card ${i + 1}`, { corner: true });
      const t = k.label(x + 18, 412, q, { maxW: 252, lh: 21 });
      k.text(x + 18, t.y + 28, a, { size: 30, w: 700 });
      k.text(x + 18, t.y + 62, s, { size: 16.2, ink: 'ink2', maxW: 252, lh: 21 });
    });
  },
};
