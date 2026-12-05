// 탭 03 DATA: 주인공 = 큰 "4,398"(최종 범위 key). 라벨된 시청시간 80.4~85.6% 띠, 두 출처 → 장르 8개 고정 표 도식,
// 우선순위 순 8개 그룹의 평균 점유율 가로 막대(CSV에서 계산, 5% 점선, Drama 빗금), 작은 카드 셋(범위, IMDb 선택, 공개하지 않음). 문장은 03·05·10장 표현
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';
import { item } from './kit';
import { MEAN, PRIORITY } from './data';

export const data: BpTab = {
  label: { en: 'DATA', ko: '데이터' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    // ---- 주인공: 최종 범위 ----
    k.label(52, 118, L('THE FINAL SCOPE', '최종 범위'));
    k.text(48, 222, '4,398', { size: 104, font: 'mono', w: 700, count: true });
    k.text(52, 264, L('keys', 'key'), { size: 22, font: L('mono', 'body'), w: 600 });
    k.text(52, 292, L('A movie and a show with the same title count ^^separately^^.', '제목이 같은 영화와 시리즈는 ^^따로^^ 셉니다.'), { size: 16.2, ink: 'ink2', maxW: 340, lh: 20 });
    // 커버리지 띠: 0~100% 막대 위 80.4~85.6% 구간
    const cy = 356;
    k.label(52, cy, L('COVERAGE', '커버리지'));
    const x0 = 52;
    const w = 340;
    const lo = 80.4;
    const hi = 85.6;
    k.rect(x0, cy + 18, w, 16, { ink: 'line', w: 1.2 });
    k.rect(x0 + (w * lo) / 100, cy + 18, (w * (hi - lo)) / 100, 16, undefined, { ink: 'ink' });
    k.line([[x0 + (w * lo) / 100, cy + 10], [x0 + (w * lo) / 100, cy + 42]], { ink: 'ink', w: 1 });
    k.line([[x0 + (w * hi) / 100, cy + 10], [x0 + (w * hi) / 100, cy + 42]], { ink: 'ink', w: 1 });
    k.text(x0 + (w * lo) / 100 - 6, cy + 60, `${lo}%`, { size: 16.2, font: 'mono', w: 600, anchor: 'end' });
    k.text(x0 + (w * hi) / 100 + 6, cy + 60, `${hi}%`, { size: 16.2, font: 'mono', w: 600 });
    k.text(52, cy + 88, L('Labelled hours are ^^80.4% to 85.6%^^ of all listed viewing hours in every half-year.', '라벨이 붙은 시간은 반기마다 목록 전체 시청시간의 ^^80.4~85.6%^^입니다.'), { size: 16.2, ink: 'ink2', maxW: 340, lh: 20 });

    // ---- 오른쪽 위: 두 출처, 두 일 ----
    const rx = 440;
    k.label(rx, 118, L('TWO SOURCES, TWO JOBS', '출처는 둘이고, 맡은 일이 다릅니다'));
    const src: [string, string][] = L(
      [['VIEWING HOURS', 'Netflix What We Watched, seven half-year reports'], ['GENRE LABELS', 'IMDb Non-Commercial Datasets, used only to label genres']],
      [['시청시간', 'Netflix What We Watched 보고서, 반기 7개'], ['장르 라벨', 'IMDb Non-Commercial Datasets, 장르 라벨 붙이는 데만']],
    );
    const sw = 300;
    src.forEach(([h, t], i) => {
      const y = 136 + i * 80;
      k.label(rx + 12, y + 21, h, { ink: 'ink' });
      k.text(rx + 12, y + 41, t, { size: 16.2, ink: 'ink2', maxW: sw - 24, lh: 19 });
      k.card(rx, y, sw, 72, { ink: 'line', w: 1.3 }, h);
    });
    const tx = rx + sw + 44;
    const tY = 180;
    k.arrow([rx + sw, 172], [tx - 4, tY + 22], { ink: 'ink', w: 1.6 }, 9, 1);
    k.arrow([rx + sw, 252], [tx - 4, tY + 42], { ink: 'ink', w: 1.6 }, 9, 2);
    k.card(tx, tY, 948 - tx, 64, { ink: 'ink', w: 2.5 }, 'fixed table');
    k.text(tx + 12, tY + 26, L('8 genres', '장르 8개'), { size: 16.2, font: L('mono', 'body'), w: 700 });
    k.text(tx + 12, tY + 48, L('fixed table', '고정 매핑표'), { size: 16.2, ink: 'ink2' });

    // ---- 오른쪽: 우선순위 순 평균 점유율 ----
    const by = 310;
    k.label(rx, by, L('BY PRIORITY · AVERAGE SHARE, %', '우선순위 순 · 평균 점유율, %'));
    const bx = rx + 218;
    const bwid = 948 - bx - 76;
    const max = Math.max(...PRIORITY.map((g) => MEAN[g]));
    const X = (v: number) => bx + (bwid * v) / max;
    PRIORITY.forEach((g, i) => {
      const y = by + 16 + i * 20;
      const v = MEAN[g];
      const drama = g === 'Drama';
      k.text(rx, y + 15, g, { size: 16.2, font: 'mono', ink: drama ? 'ink2' : 'ink' });
      if (drama) { k.rect(bx, y + 3, X(v) - bx, 13, { ink: 'ink2', w: 1.2 }); k.hatch(bx, y + 3, X(v) - bx, 13, 5, { ink: 'ink2', w: 1 }); }
      else k.rect(bx, y + 3, X(v) - bx, 13, undefined, { ink: 'ink', a: 0.85 });
      k.text(X(v) + 8, y + 15, v.toFixed(2), { size: 16.2, font: 'mono', w: drama ? 400 : 600, ink: drama ? 'ink2' : 'ink' });
    });
    const y5 = by + 16 + 8 * 20;
    k.line([[X(5), by + 12], [X(5), y5 + 2]], { ink: 'ink', w: 1.3, dash: [4, 4] });
    k.text(X(5), y5 + 20, '5%', { size: 16.2, font: 'mono', w: 600, anchor: 'middle' });
    // 가장 큰 그룹(Crime & Thriller)의 막대에서 내린 표식: 본문 08장 "so a large group can hide opposite moves"
    const gy = by + 16 + PRIORITY.indexOf('Crime & Thriller') * 20 + 10;
    k.line([[934, gy], [944, gy], [944, y5 - 6]], { ink: 'ink2', w: 1.3 });
    k.text(948, y5 + 6, L('so a large genre can hide opposite moves', '큰 장르 안의 반대 움직임이 가려질 수 있습니다'), { size: 16.2, ink: 'ink2', anchor: 'end', maxW: 200, lh: 18 });

    // ---- 아래: 작은 카드 셋 ----
    const ky = 518;
    const cards: [string, string][] = L(
      [['SCOPE', 'The biggest titles, aiming at 80% of viewing hours. I chose to raise the cap from 3,000 to 4,500, before any label or genre share existed.'], ['WHY IMDb, NOT TMDB', 'IMDb needs no API key, and local files pinned by checksum make the labelling reproducible.'], ['NOT PUBLISHED', 'The raw files are not redistributed; only aggregated results are shown.']],
      [['범위', '큰 타이틀부터, 시청시간 80%를 목표로 했습니다. 상한을 3,000에서 4,500으로 올리기로 한 것은 저이고, 라벨도 장르 점유율도 나오기 전이었습니다.'], ['TMDB 대신 IMDb', 'IMDb는 API 키가 필요 없고, 체크섬으로 고정한 로컬 파일이라 라벨링을 다시 재현할 수 있습니다.'], ['공개하지 않음', '원본 파일은 공개하지 않고 집계한 결과만 보여줍니다.']],
    );
    const widths = [380, 260, 224]; // 글 길이에 맞춘 폭(합 + 간격 = 시트 안쪽 폭)
    let x = 52;
    cards.forEach(([h, t], i) => {
      const cw = widths[i];
      k.label(x + 14, ky + 24, h, { ink: 'ink' });
      let end = k.text(x + 14, ky + 46, t, { size: 16.2, ink: 'ink2', maxW: cw - 28, lh: 19 }).y;
      // 범위 크기 세 가지가 모두 계획의 상한을 넘어 analyst가 멈췄다(03장)
      if (i === 0) end = item(k, x + 14, end + 2, L('7,523 · 5,683 · 4,398 keys:', '7,523 / 5,683 / 4,398 key:'), L('all three scope sizes were above the plan’s cap of 3,000.', '범위 크기 세 가지가 모두 계획의 상한 3,000을 넘었습니다.'), cw - 28) + 2;
      k.card(x, ky, cw, end - ky - 19 + 16, { ink: 'line', w: 1.3 }, h);
      x += cw + 16;
    });
  },
};
