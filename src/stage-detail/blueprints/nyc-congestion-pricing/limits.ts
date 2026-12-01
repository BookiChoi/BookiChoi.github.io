// 탭 06 LIMITS: 주인공 = "같은 달을 2024년과 2026년으로 비교했을 뿐이라, 요금의 효과를 따로 떼어낼 수 없다".
// 숫자 카드 넷, 하지 않은 것(빈 네모), 오른쪽 아래에 종이에서 뺀 08장 불릿 셋(데이터, 공항, 기준값의 이유). 문장은 본문 08장
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { pp, ZONE } from './data';

export const limits: BpTab = {
  label: { en: 'LIMITS', ko: '한계' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    k.label(52, 118, L('WHAT IT CAN’T TELL YOU', '말해주지 못하는 것'));
    k.bracket(52, 138, 240, 1, { ink: 'ink', w: 3 }, 16);
    const r = k.text(84, 182, L('This compares the same months of 2024 and 2026,', '같은 달을 2024년과 2026년으로 비교했을 뿐이라,'), { size: L(33, 34), w: 700, maxW: 860, lh: 44 });
    k.text(84, r.y, L('so the effect of the fee cannot be separated out.', '요금의 효과를 따로 떼어낼 수 없습니다.'), { size: L(33, 34), w: 400, maxW: 860, lh: 44 });
    // ---- 숫자 카드 ----
    const cards: [string, string][] = L(
      [['2025', 'January–September was not used: I cannot say when the change started'], [`${pp(ZONE.fhvhv.drift)} pp`, 'the HVFHV baseline, 2023 to 2024, is not flat'], ['1 pair', 'of years is the whole baseline'], ['6', 'neighbouring zones looked at']],
      [['2025', '1~9월은 쓰지 않아서 변화가 언제 시작됐는지 알 수 없습니다'], [`${pp(ZONE.fhvhv.drift)}pp`, 'HVFHV 기준선(2023→2024년)은 평평하지 않습니다'], ['한 쌍', '기준선은 연도 한 쌍뿐입니다'], ['6개', '인접 구역은 6개만 봤습니다']],
    );
    const ends = cards.map(([n, c], i) => {
      const x = 52 + i * 228;
      k.text(x + 16, 318, n, { size: n.length > 5 ? 32 : 40, font: L('mono', 'body'), w: 700 });
      return k.text(x + 16, 350, c, { size: 16.2, ink: 'ink2', maxW: 180, lh: 20 }).y;
    });
    const bottom = Math.max(...ends) - 20 + 18;
    cards.forEach(([n], i) => k.card(52 + i * 228, 270, 212, bottom - 270, { ink: 'ink', w: 1.6 }, `card ${n}`, { corner: true }));
    // ---- 하지 않은 것 ----
    k.label(52, bottom + 40, L('NOT DONE', '하지 않은 것'));
    k.list(52, bottom + 68, L(['2025 data', 'trip counts', 'a comparison group', 'placebo year pairs', 'a check of request_source'], ['2025년 데이터', '운행 건수', '비교 집단', '가짜 연도 쌍으로 해 보는 확인', 'request_source 확인']), { size: 16.2, mark: 'box', maxW: 330, gap: 5 });
    // ---- 그 밖의 한계(데이터, 공항, 기준값) ----
    k.label(420, bottom + 40, L('ALSO', '그 밖에'));
    k.list(420, bottom + 68, L(
      ['The time zone of the timestamps and whether zone IDs mean the same thing across years were not checked. Duplicate rows (1.14% of yellow trips) were not removed.', '13–20% of HVFHV airport trips have no known destination and were left out.', 'The list lengths (50%, 30 zones, 40%) are justified only as “short enough to read”.'],
      ['시각이 뉴욕 현지 시각인지, 구역 ID의 뜻이 해마다 같은지 확인하지 못했습니다. 중복 행(옐로캡 1.14%)은 지우지 않았습니다.', 'HVFHV 공항 운행의 13~20%는 목적지를 몰라 뺐습니다.', '목록 길이(50%, 30개, 40%)의 이유는 “기사가 읽을 만큼 짧게”가 전부입니다.'],
    ), { size: 16.2, ink: 'ink2', mark: 'dash', maxW: 520, lh: 20, gap: 6 });
  },
};
