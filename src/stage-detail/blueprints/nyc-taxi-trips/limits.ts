// 탭 08 LIMITS: 주인공 = "같은 달을 2024년과 2026년으로 비교했을 뿐이라, 요금의 효과를 따로 떼어낼 수 없다".
// 아래는 한계 장부 두 칸: 왼쪽 전후 비교(간격이 다른 두 묶음선, 통제하지 않은 것 칩, 2025 없음 등), 오른쪽 데이터(중복 행과 여유, 빠진 운행, 공항, 기준값, 후속 분석으로 남긴 것). 문장은 본문 08장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { pp, ZONE } from './data';
import { chips, item } from './kit';

export const limits: BpTab = {
  label: { en: 'LIMITS', ko: '한계' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    const u = (v: string) => L(`${v} pp`, `${v}pp`);
    k.label(52, 118, L('WHAT IT CAN’T TELL YOU', '말해주지 못하는 것'));
    k.bracket(52, 134, 218, 1, { ink: 'ink', w: 3 }, 16);
    const r = k.text(84, 166, L('This compares the same months of 2024 and 2026,', '같은 달을 2024년과 2026년으로 비교했을 뿐이라,'), { size: 34, w: 700, maxW: 860, lh: 42 });
    k.text(84, r.y, L('so the effect of the fee cannot be separated out.', '혼잡통행료의 효과를 따로 떼어낼 수 없습니다.'), { size: 34, w: 400, maxW: 860, lh: 42 });
    // ---- 왼쪽: 전후 비교 ----
    const lx = 52;
    const lw = 430;
    k.label(lx, 248, L('BEFORE AND AFTER', '전후 비교'));
    // 간격이 다른 두 묶음선: 본 변화는 2년, 기준선은 1년
    const unit = 62;
    k.path([[[lx, 262], [lx, 270], [lx + 2 * unit, 270], [lx + 2 * unit, 262]]], { ink: 'ink', w: 2 });
    k.text(lx + 2 * unit + 12, 274, L('main change: two years (2024 to 2026)', '본 변화: 2년 간격(2024→2026)'), { size: 16.2, ink: 'ink2' });
    k.path([[[lx, 286], [lx, 294], [lx + unit, 294], [lx + unit, 286]]], { ink: 'ink2', w: 1.4 });
    k.text(lx + unit + 12, 298, L('usual movement: one (2023 to 2024)', '평소 움직임: 1년 간격(2023→2024)'), { size: 16.2, ink: 'ink2' });
    let y = item(k, lx, 326, '', L(`The usual movement is one pair of years, and for HVFHV it is not flat (${u(pp(ZONE.fhvhv.drift))}).`, `평소 움직임은 연도 한 쌍뿐이고, HVFHV의 평소 움직임(${u(pp(ZONE.fhvhv.drift))})은 평평하지도 않습니다.`), lw);
    k.text(lx, y + 8, L('Not controlled:', '통제하지 않음:'), { size: 16.2, w: 700 });
    y = chips(k, lx + L(124, 110), y + 8, L(['demand', 'fares', 'passenger mix', 'mix of weekdays', '29 February 2024: not adjusted for'], ['수요', '운임', '승객 구성', '요일 구성', '2024년 2월 29일: 보정하지 않음']), lx + lw) + 34;
    y = item(k, lx, y, L('No 2025:', '2025년이 없습니다:'), L('I did not use January–September 2025, so I cannot say when the change started.', '2025년 1~9월은 쓰지 않아서 변화가 언제 시작됐는지 알 수 없습니다.'), lw) + 4;
    y = item(k, lx, y, L('Yellow taxis, June–September 2026:', '옐로캡, 2026년 6~9월:'), L('close to 2024 (−0.40 pp against a usual movement of −0.34 pp: about zero beyond the usual).', '2024년과 거의 같습니다(−0.40pp, 평소 움직임 −0.34pp, 평소보다 더 움직인 만큼은 약 0).'), lw) + 4;
    item(k, lx, y, L('6 neighbouring zones only.', '인접 구역은 6개만 봤습니다.'), L('“No obvious new hotspot” rests on a top-15 list with no noise threshold.', '“눈에 띄는 새 핫스팟이 없다”는 말은 잡음 기준 없이 본 상위 15개 구역에만 근거합니다.'), lw);
    // ---- 오른쪽: 데이터 ----
    const rx = 512;
    const rw = 436;
    k.label(rx, 248, L('THE DATA', '데이터'));
    y = item(k, rx, 274, L('Not checked:', '확인하지 못함:'), L('the time zone of the timestamps, whether zone IDs mean the same thing across years, the chart images.', '시각이 뉴욕 현지 시각인지, 구역 ID의 뜻이 해마다 같은지, 차트 이미지.'), rw) + 4;
    // 중복 행을 지우면 여유가 어떻게 되는지: 눈금 둘
    y = item(k, rx, y, L('Duplicate rows (1.14% of yellow trips) were not removed.', '중복 행(옐로캡 1.14%)은 지우지 않았습니다.'), L('Removing them: beyond the usual', '지우면 평소보다 더 움직인 만큼이'), rw);
    const m1 = k.text(rx + 18, y + 2, u('+1.81'), { size: 16.2, font: 'mono', w: 600 });
    k.arrow([rx + 18 + m1.w + 8, y - 3], [rx + 18 + m1.w + 40, y - 3], { ink: 'ink', w: 1.5 }, 7);
    k.text(rx + 18 + m1.w + 48, y + 2, u('+1.89'), { size: 16.2, font: 'mono', w: 700 });
    y += 26;
    y = item(k, rx, y, L('HVFHV trips dropped for invalid zone IDs:', 'HVFHV에서 구역 ID가 잘못돼 빠진 운행:'), L('4–4.5% and rising.', '4~4.5%이고 늘고 있습니다.'), rw) + 4;
    y = item(k, rx, y, '', L('The files hold completed trips only, and trip counts are not earnings.', '파일에는 끝난 운행만 있고, 운행 건수는 수입이 아닙니다.'), rw) + 4;
    y = item(k, rx, y, L('Airports:', '공항:'), L('13–20% of HVFHV airport trips have no known destination and were left out. Trips that end at the same airport stay in.', 'HVFHV 공항 운행의 13~20%는 목적지를 몰라 뺐습니다. 같은 공항에서 끝나는 운행은 그대로 들어 있습니다.'), rw) + 4;
    y = item(k, rx, y, L('Cutoffs:', '기준값:'), L('the list lengths (50%, 30 zones, 40%) are justified only as “short enough to read”.', '목록 길이(50%, 30개, 40%)는 “기사가 읽을 만큼 짧게”가 전부입니다.'), rw) + 4;
    // 후속 분석으로 남긴 것 → R3
    y = item(k, rx, y, L('Left for follow-up analysis:', '후속 분석으로 남긴 것:'), L('2025 data, trip counts, a comparison group, placebo year pairs, a check of request_source.', '2025년 데이터, 운행 건수, 비교 집단, 가짜 연도 쌍으로 해 보는 확인, request_source 확인.'), rw, { open: true });
    k.arrow([rx + 18, y - 4], [rx + 42, y - 4], { ink: 'ink', w: 1.5 }, 7);
    k.text(rx + 50, y + 1, L('Recommendation R3 proposes these.', '권고 R3이 이 후속 분석을 제안합니다.'), { size: 16.2, w: 700, maxW: rw - 50, lh: 20 });
  },
};
