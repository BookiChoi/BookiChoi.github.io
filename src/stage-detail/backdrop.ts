// 배경 층(장면 로직과 분리). 지금은 "코드 패닝": 판마다 같은 사진 <img>를 두고, 움직임은 장면이 세계 transform으로 준다.
// 나중에 영상 배경으로 갈아 끼울 때는 같은 인터페이스로 attach에서 <video>를 붙이고 update(t)에서 currentTime을 옮긴다
// (그때 오버레이는 장면이 정지 상태(종이, 청사진) 카메라로 맞춘다).
export interface Backdrop {
  /** 판 n개에 배경을 붙이고 판마다의 배경 요소를 돌려준다(첫 판은 서버가 그린 원본 <img>) */
  attach(plates: HTMLElement[]): HTMLElement[];
  /** 그릴 준비가 될 때까지(상한 ms). 실패해도 풀린다 */
  ready(timeoutMs: number): Promise<void>;
  /** 패닝 진행 t(0..1). 코드 패닝은 세계 transform이 움직이므로 할 일이 없다 */
  update(t: number): void;
  destroy(): void;
}

export function createPanBackdrop(img: HTMLImageElement): Backdrop {
  const clones: HTMLImageElement[] = [];
  return {
    attach(plates) {
      for (const c of clones.splice(0)) c.remove();
      return plates.map((p, i) => {
        if (i === 0) return img;
        const c = img.cloneNode() as HTMLImageElement; // 같은 src(캐시)를 다른 크롭으로 보여 준다
        p.prepend(c);
        clones.push(c);
        return c;
      });
    },
    ready: (ms) => Promise.race([img.decode().catch(() => {}), new Promise<void>((r) => setTimeout(r, ms))]),
    update() {},
    destroy() {
      for (const c of clones.splice(0)) c.remove();
    },
  };
}
