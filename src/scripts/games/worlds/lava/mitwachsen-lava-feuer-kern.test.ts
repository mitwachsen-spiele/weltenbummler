// Feuer-Bausteine im Kern (#217 Aufgabe 11): Flammenzunge, Funke, Glutfunke und Wiegen liegen seit der Wüste in
// mitwachsen-fire.ts. Die Lava-Welt baut ihr Feuer daraus mit denselben Zahlen; ihr Bild bleibt Teil für Teil gleich.
// Der Abdruck unten wurde vor dem Umzug aus dem Lava-Paket genommen (Zungen in allen Größen, die die Welt nutzt, Funken,
// Glut, Wiegen über 3 s, Kronen, Berg, Antworten, Fontänen, Schauer).
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { RideAt } from '../../mitwachsen-ride-view';
import { bergFlame } from './mitwachsen-lava-berg-look';
import { flameParts } from './mitwachsen-lava-antwort-look';
import {
  SPARK,
  emberParts,
  hopFlame,
  litFlames,
  showerBodies,
  sway,
  tongue,
  treeFlameBoxes,
} from './mitwachsen-lava-feuer-look';

/** Abdruck des Feuers der Lava-Welt vor dem Umzug der Bausteine in den Kern */
const LAVA_FIRE = '68f37b9474f0a5c98f7b0061b9cea95fe9b1c110aeaf8fb06770bc574a36d41d';

describe('Feuer der Lava-Welt aus den Bausteinen des Kerns (#217 Aufgabe 11)', () => {
  it('ist Teil für Teil dasselbe wie vor dem Umzug', () => {
    const out: unknown[] = [];
    for (const t of [0.15, 0.3, 0.32, 0.55, 0.62, 1, 1.1, 0.217])
      for (const f of [0, 1, 2]) for (const w of [undefined, 0.22, 0.3, 0.36, 0.56]) out.push(tongue(t, f, w));
    out.push(SPARK, emberParts(0), emberParts(1), emberParts(2), emberParts(5), emberParts(-1));
    for (let n = 0; n < 3000; n += 37) out.push(sway(n, false), sway(n, true), sway(n, false, 97), sway(n, false, 633));
    out.push(treeFlameBoxes(3, 4, 2), litFlames(0), litFlames(1), litFlames(2));
    out.push(bergFlame(true, 1), bergFlame(false, 2), flameParts(3, 1));
    const at = { now: 777, frac: 0, reduced: false, lit: false } as RideAt;
    out.push(hopFlame(2, 1, 1, [0.5, null, 1], at), showerBodies(1, 2, 3, 0.4));
    expect(createHash('sha256').update(JSON.stringify(out)).digest('hex')).toBe(LAVA_FIRE);
  });
});
