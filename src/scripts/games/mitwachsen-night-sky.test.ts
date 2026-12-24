// Nachthimmel auf das Canvas (`drawNightSky`, mitwachsen-night-sky.ts): mit einem Kontext, der nur mitschreibt, was
// gezeichnet würde. Überall 46 Sterne und die Mondsichel wie vorher; der klarere Himmel der Wüste mehr Sterne; die
// Sternschnuppe nur dort, wo die Welt sie mitbringt (`stars.shooting`), und nie bei reduzierter Bewegung.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Zeile „Sternenhimmel“)
import { describe, expect, it } from 'vitest';
import { SHOOTING, STARS, drawNightSky } from './mitwachsen-night-sky';

/** Ein Kontext, der jedes `fillRect` mit seiner Deckkraft mitschreibt */
function recorder() {
  const rects: { x: number; y: number; w: number; alpha: number }[] = [];
  const ctx = {
    globalAlpha: 1,
    fillStyle: '',
    fillRect(x: number, y: number, w: number) {
      rects.push({ x, y, w, alpha: this.globalAlpha });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, rects };
}

const SCENE = { width: 960, height: 540, zoom: 1, now: 12_345, night: 1, reduced: false };
/** Mitten in der Sternschnuppe */
const MID = SHOOTING.from + SHOOTING.ms / 2;
/** Himmel (1), Sterne, Mondsichel (2) */
const plain = (stars: number) => 1 + stars + 2;

describe('Nachthimmel zeichnen (`drawNightSky`)', () => {
  it('ohne klareren Himmel: genau 46 Sterne und der Mond wie vorher, auch mitten in der Zeit der Sternschnuppe', () => {
    for (const reduced of [false, true]) {
      const { ctx, rects } = recorder();
      drawNightSky(ctx, { ...SCENE, reduced }, undefined, MID);
      expect(rects).toHaveLength(plain(STARS));
    }
  });

  it('eine Welt mit mehr Sternen, aber ohne `shooting`: keine Sternschnuppe', () => {
    const { ctx, rects } = recorder();
    drawNightSky(ctx, SCENE, { count: 130 }, MID);
    expect(rects).toHaveLength(plain(130));
  });

  it('mit `shooting`: mitten in ihrer Zeit zieht die Sternschnuppe (Schweif aus 15 Pixeln), davor und danach nicht', () => {
    const { ctx, rects } = recorder();
    drawNightSky(ctx, SCENE, { count: 130, shooting: true }, MID);
    expect(rects).toHaveLength(plain(130) + 15);
    for (const since of [0, SHOOTING.from - 1, SHOOTING.from + SHOOTING.ms + 1]) {
      const r = recorder();
      drawNightSky(r.ctx, SCENE, { count: 130, shooting: true }, since);
      expect(r.rects, `${since}`).toHaveLength(plain(130));
    }
  });

  it('bei reduzierter Bewegung keine Sternschnuppe und kein Funkeln: jeder Stern gleich hell', () => {
    const { ctx, rects } = recorder();
    drawNightSky(ctx, { ...SCENE, reduced: true }, { count: 130, shooting: true }, MID);
    expect(rects).toHaveLength(plain(130));
    const stars = rects.slice(1, 1 + 130);
    expect(new Set(stars.map((r) => r.alpha))).toEqual(new Set([1]));
  });
});
