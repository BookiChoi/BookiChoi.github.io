// 탭 02 DECISION: 주인공 = 큰 질문(04장 결정을 줄인 라벨). 분기도(답에 따라 달라지는 것, 실제로 일어난 쪽 굵게),
// 의미(기준선, 잠정), 날짜가 있는 예측(타임라인), 작은 카드 둘(왜 Netflix, AI 코치 비판). 문장은 02·04·07장 표현
import type { BpTab } from '../index';
import type { Kit } from '../../blueprintKit';

export const decision: BpTab = {
  label: { en: 'DECISION', ko: '결정' },
  draw(k: Kit) {
    const L = <T>(en: T, ko: T) => k.L({ en, ko });
    // ---- 주인공: 질문 ----
    k.label(52, 118, L('THE DECISION', '결정'));
    let y = k.text(52, 158, L('Should the second-half genre mix differ from the first half?', '하반기 장르 비중을 상반기와 다르게 볼까?'), { size: 34, w: 700, maxW: 540, lh: 40 }).y;
    y = k.text(52, y + 2, L('Content planning and release leads, July to December plan', '콘텐츠 기획·편성 담당, 하반기(7~12월) 공개·라이선스 계획'), { size: 17, ink: 'ink2', maxW: 540, lh: 21 }).y;

    // ---- 분기도 ----
    y += 12;
    k.label(52, y, L('WHAT EACH ANSWER CHANGES', '답에 따라 달라지는 것'));
    y = k.text(52, y + 22, L('written in the questions document ^^before any analysis^^', '^^분석 전^^에 질문 문서에 적었습니다'), { size: 16.2, ink: 'ink2', maxW: 540 }).y;
    const bx = 100;
    const bw = 490;
    const box = (top: number, head: string, body: string, thick: boolean, name: string) => {
      k.text(bx + 14, top + 24, head, { size: 16.2, font: L('mono', 'body'), w: 700 });
      const end = k.text(bx + 14, top + 46, body, { size: 16.2, maxW: bw - 28, lh: 19 }).y;
      const h = end - top - 19 + 4 + 12;
      k.card(bx, top, bw, h, { ink: thick ? 'ink' : 'line', w: thick ? 3 : 1.3 }, name);
      return { top, h };
    };
    const a = box(y + 4, L('A PASS', '통과하면'), L("Use the seasonal pattern as a planning assumption. Raise that genre's weight in its rising half by at most its average observed shift, and leave a dated prediction to be scored.", '계절 패턴을 계획 가정으로 씁니다. 그 장르가 오르는 반기에 비중을 평균 관측 이동 이내로만 높이고, 날짜가 있는 예측을 남겨 채점합니다.'), false, 'A pass');
    const b = box(a.top + a.h + 12, L('NO PASS', '통과한 게 없으면'), L("Don't plan the genre mix on seasonal shifts. Use the latest half-year's mix as the baseline.", '계절 이동으로 장르 구성을 짜지 않고, 가장 최근 반기의 구성을 기준선으로 둡니다.'), true, 'No pass');
    // 실제로 일어난 쪽 표시
    const tag = L('WHAT HAPPENED', '실제로 일어난 쪽');
    const tw = k.text(0, -1000, tag, { size: 16.2, font: L('mono', 'body'), w: 700 }).w;
    k.ops.pop();
    k.boxes.pop();
    k.rect(bx + bw - tw - 28, b.top + 7, tw + 16, 23, { ink: 'ink', w: 1.5 }); // 상자 안 오른쪽 위(본문 첫 줄 위)
    k.text(bx + bw - tw - 20, b.top + 24, tag, { size: 16.2, font: L('mono', 'body'), w: 700 });
    // 노드와 두 갈래
    const ny = (a.top + a.h / 2 + b.top + b.h / 2) / 2;
    k.circle(66, ny, 8, undefined, { ink: 'ink' });
    k.line([[66, ny], [66, a.top + a.h / 2], [bx, a.top + a.h / 2]], { ink: 'line', w: 1.5 }, 1); // 실제로 일어난 쪽(굵은 선) 다음에
    k.line([[66, ny], [66, b.top + b.h / 2], [bx, b.top + b.h / 2]], { ink: 'ink', w: 3 }, true);
    k.text(bx, b.top + b.h + 22, L('Either way, report the result.', '어느 쪽이든 결과를 보고합니다.'), { size: 16.2, font: L('mono', 'body'), ink: 'ink2' });

    // ---- 오른쪽 위: 의미 ----
    const rx = 628;
    const rw = 320;
    k.label(rx, 118, L('WHAT IT MEANS', '의미'));
    let ry = k.text(rx, 150, L("The baseline is the latest half-year's mix, and it is ^^provisional^^.", '기준선은 가장 최근 반기의 구성이고, ^^잠정^^입니다.'), { size: 20, w: 700, maxW: rw, lh: 25 }).y;
    const prov = L('PROVISIONAL', '잠정');
    const pw = k.text(0, -1000, prov, { size: 16.2, font: L('mono', 'body'), w: 700 }).w;
    k.ops.pop();
    k.boxes.pop();
    k.card(rx, ry - 6, pw + 24, 34, { ink: 'ink', w: 1.4, dash: [5, 4] }, 'provisional');
    k.text(rx + 12, ry + 15.5, prov, { size: 16.2, font: L('mono', 'body'), w: 700 });

    // ---- 오른쪽 아래: 날짜가 있는 예측 ----
    let py = ry + 70;
    k.label(rx, py, L('A DATED PREDICTION', '날짜가 있는 예측'));
    py += 42; // 작성 날짜는 선 위(본문 표기 그대로라 길어서 오른쪽 라벨과 한 줄에 안 들어간다)
    k.circle(rx + 8, py, 7, { ink: 'ink', w: 2 }, { ink: 'ink' });
    k.line([[rx + 15, py], [rx + rw - 30, py]], { ink: 'line', w: 1.5, dash: [5, 4] }, true);
    k.circle(rx + rw - 22, py, 7, { ink: 'ink', w: 2 }, { ink: 'bg' });
    k.text(rx, py - 16, L('12 November 2026', '2026년 11월 12일'), { size: 16.2, font: L('mono', 'body'), w: 600 });
    k.text(rx + rw, py + 28, L('Q1 2027 (expected)', '2027년 1분기(예상)'), { size: 16.2, font: L('mono', 'body'), w: 600, anchor: 'end' });
    k.text(rx + rw, py + 48, L("Netflix's first annual report", 'Netflix의 첫 연간 보고서'), { size: 16.2, ink: 'ink2', anchor: 'end' });
    py = k.text(rx, py + 84, L("Each tested genre's second-half 2026 share will be within ^^2 pp^^ of its first-half 2026 share.", '검정한 각 장르의 2026년 하반기 점유율은 상반기와 ^^2pp^^ 안에서 같을 것입니다.'), { size: 17, w: 600, maxW: rw, lh: 22 }).y;
    k.text(rx, py + 4, L('It can fail simply because the 2026 slate differs.', '2026년 라인업이 달라서 틀릴 수도 있습니다.'), { size: 16.2, ink: 'ink2', maxW: rw, lh: 20 });

    // ---- 아래: 작은 카드 둘 ----
    const cy = 548;
    const cards: [string, string][] = L(
      [['WHY NETFLIX', 'I wanted a real company and recent data the company published itself. I also watch Netflix almost every day.'], ['AN AI COACH CRITIQUED IT', 'An AI question-coach critiqued the questions without rewriting them, and the questions document was revised after its feedback. The 2 pp threshold stayed as it was.']],
      [['왜 NETFLIX인가', '실제 기업의, 그 기업이 직접 공개한 최근 데이터를 쓰고 싶었습니다. 저도 Netflix를 거의 매일 봅니다.'], ['AI 코치가 비판했다', 'AI question-coach가 질문을 비판했고(질문을 대신 고쳐 쓰지는 않았습니다), 질문 문서는 그 피드백을 반영해 고쳤습니다. 2pp는 그대로 남았습니다.']],
    );
    cards.forEach(([h, t], i) => {
      const x = 52 + i * 456;
      k.label(x + 14, cy + 24, h, { ink: 'ink' });
      const end = k.text(x + 14, cy + 46, t, { size: 16.2, ink: 'ink2', maxW: 412, lh: 19 }).y;
      k.card(x, cy, 440, end - cy - 19 + 4 + 12, { ink: 'line', w: 1.3 }, h);
    });
  },
};
