// 책상 위 결과 종이 묶음의 질감(보이기용 공용 플레이스홀더, 읽히는 크기 아님), 장마다 한 장: 1장 = 프로젝트 제목 + 01장, 2장 = 07장 + 그래프 자리,
// 3장 = 08장, 4장 = 10장 + 출처 자리. 2~4장 위에는 작은 제목 줄(러닝 헤더). 본문 자리는 회색 줄, 그래프 자리는 숫자·축·범례 없는 추상 막대.
// 결과처럼 읽힐 숫자나 문구는 그리지 않는다. 글은 페이지 DOM(h1, 챕터 h2)에서 그대로 가져온다. 본문이 TODO뿐인 챕터는 짧은 줄 하나만
import { seeded } from './kit3d';

import { DESK } from './desk.config';

const NUMS = DESK.desk3d.sheets.pages;
/** 장마다 본문 자리 줄 수 */
const LINES = [7, 4, 9, 4];

/** canvas(종이 질감, 세로) 위에 그린다. w·h = canvas px */
export function drawPaperArt(x: CanvasRenderingContext2D, w: number, h: number, root: ParentNode, page = 0) {
  const cs = getComputedStyle(document.documentElement);
  const body = cs.getPropertyValue('--font-body').trim() || 'sans-serif';
  const ink = '#2a251f';
  const gray = 'rgba(42, 37, 31, 0.16)';
  const faint = 'rgba(42, 37, 31, 0.09)';
  const rule = 'rgba(42, 37, 31, 0.22)';
  const rand = seeded(5);
  const m = w * 0.1;
  const iw = w - 2 * m;
  const bar = (y: number, len: number, color = gray) => {
    const bh = w * 0.012;
    x.fillStyle = color;
    x.beginPath();
    x.roundRect(m, y, iw * len, bh, bh / 2);
    x.fill();
  };
  /** 한 줄 글(넘치면 글자를 70%까지 줄여 맞추고, 그래도 넘치면 말줄임 없이 잘라 낸다: 보이기용) */
  const text = (s: string, y: number, size: number, weight: number) => {
    x.font = `${weight} ${size}px ${body}`;
    const fit = iw / x.measureText(s).width;
    if (fit < 1) x.font = `${weight} ${size * Math.max(0.7, fit)}px ${body}`;
    x.fillStyle = ink;
    let t = s;
    while (t.length > 1 && x.measureText(t).width > iw) t = t.slice(0, -1);
    x.fillText(t, m, y);
  };
  const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

  const num = NUMS[page];
  let y = m + w * 0.05;
  if (page === 0) {
    text(clean(root.querySelector('.desk-paper h1')?.textContent), y, w * 0.052, 600);
    y += w * 0.045;
    bar(y, 0.42, faint);
    y += w * 0.03;
    bar(y, 0.3, faint);
    y += w * 0.06;
  } else { // 러닝 헤더: 작은 프로젝트 제목
    y -= w * 0.02;
    text(clean(root.querySelector('.desk-paper h1')?.textContent), y, w * 0.026, 400);
    y += w * 0.035;
  }
  const ch = root.querySelector(`.desk-paper .chapter[data-num="${num}"]`);
  if (ch) {
    x.fillStyle = rule;
    x.fillRect(m, y, iw, Math.max(1, w * 0.0015));
    y += w * 0.05;
    text(clean(ch.querySelector('h2')?.textContent), y, w * 0.032, 600);
    y += w * 0.03;
    const n = ch.hasAttribute('data-todo') ? 1 : LINES[page];
    for (let i = 0; i < n; i++) {
      bar(y, i === n - 1 ? 0.35 + rand() * 0.25 : 0.82 + rand() * 0.18);
      y += w * 0.03;
    }
    if (num === '07') { // 그래프 자리: 점선 틀 + 높이가 다른 막대(값이 아님)
      y += w * 0.01;
      const gh = w * 0.2;
      x.strokeStyle = rule;
      x.lineWidth = Math.max(1, w * 0.002);
      x.setLineDash([w * 0.01, w * 0.008]);
      x.strokeRect(m, y, iw, gh);
      x.setLineDash([]);
      const k = 7;
      const bw = (iw * 0.8) / k;
      const gap = (iw * 0.2) / (k + 1);
      x.fillStyle = 'rgba(42, 37, 31, 0.2)';
      for (let i = 0; i < k; i++) {
        const bh = gh * (0.25 + rand() * 0.6);
        x.fillRect(m + gap + i * (bw + gap), y + gh - w * 0.02 - bh, bw, bh);
      }
    }
  }
  if (page !== NUMS.length - 1) return;
  // 맨 아래 출처 자리: 옅은 줄 두 개
  const by = h - m;
  bar(by - w * 0.03, 0.7, faint);
  bar(by, 0.5, faint);
}
