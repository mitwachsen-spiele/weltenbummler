// Jeder Seed behält sein Gleis (#175 Aufgabe D2, Durchsicht): Seit das Gleis auf dem Bogen liegt, kann das Legen auf
// neue Weise scheitern (der Bogen passt nicht, wo die Treppe passte). Über alle Seeds 1–900 (im tiefen Lauf; sonst die
// Seeds 1, 33 und 589 mit den Regressions-Seeds) hat jede Welt eine Linie von Bahnhof Bär bis zum Prellbock und weiter
// bis Bahnhof Fledermaus in der Grotte, genau wo sie sie vor dem Bogen hatte (gemessen gegen den Stand vor D2 mit allen
// Paketen wie im Spiel und mit Grotte und Bahn allein: dieselben Seeds); seit #197 H2 überall rund gelegt (nie der alte
// Weg mit engem Bogen, `lastLay`) und kein Bogen enger als `MIN_RADIUS` (vorher der Guard mit 0,3), dazu in jedem Lauf
// die engsten gemessenen Seeds. Im tiefen Lauf auch `wideSeeds` aus dem ganzen 32-Bit-Bereich, den das Spiel vergibt.
// Die Seeds liegen reihum in drei Dateien (`mitwachsen-line-seeds-1` bis `-3`, sonst gleich): je Seed eine ganze Welt,
// zusammen 900 (im Container mit einem Worker 346 s am Stück in einer Datei, auf dem Runner riss das am 14.12.2026 die
// 8 min von Teil 6 des tiefen Laufs); so liegt jede Datei in einem eigenen Teil (`DEEP_CUTS` in vitest.config.ts).
// Spezifikation: docs/specs/mitwachsen.md („Tok und die Bahn“, Gleis als Boden)

import { describe, expect, it } from 'vitest';
import { tightest } from '../../../../lib/games/bend';
import { createWorld } from '../../mitwachsen-world';
import { BAHN_PACK, BUILT, HOEHLE_PACK, seedChunks, seedRange, seedsFor, wideSeeds } from '../../test-worlds';
import { lastLay } from './mitwachsen-line';
import { lineBend, lineOf } from './mitwachsen-train';

/**
 * Seeds ohne Gleis, schon vor dem Bogen (Teiche oder Hügel im Bereich von Bahnhof Bär, offene Frage an den Vater in
 * docs/todo.md): Dort baut Tok keine Bahn. Nur kürzer werden, nie länger
 */
const NO_LINE: ReadonlySet<number> = new Set([33, 360, 365, 367, 394, 446, 483, 518, 695, 771, 822, 898]);
/**
 * Seeds, in denen die Grotte seit der Freischaltung der Wüste (#217 Aufgabe 14) über 600 Felder gerade hinter ihrem Gang
 * liegt (vom Vater am 20.12.2026 angenommen; 367 hat ohnehin kein Gleis): Das Gleis reicht bis zum Prellbock, nicht bis
 * in die Grotte, Bau 2 beginnt dort nie (`canBuild2`). Nur kürzer werden, nie länger
 */
const FAR_GROTTE: ReadonlySet<number> = new Set([640]);
/** Seed, der beim Legen auf den Bogen zuerst sein Gleis verlor (der Bogen berührte sich selbst, jetzt `tidy`) */
const TIDY = 589;
/**
 * So eng (Halbmesser, Felder) darf der Bogen höchstens werden (#197 H2): das Gemessene über Seeds 1–900 und `wideSeeds`
 * (2,42 in Seed 94) − 10 %, damit das Gleis nicht wieder enger wird; der Guard (`NARROW.hoehle` in
 * mitwachsen-bogen-guard.test.ts) lässt allein bis `ROUND_NARROW` 2 zu. Vorher `MIN_RADIUS` des Guards, 0,3
 */
const MIN_RADIUS = 2.18;
/** Die engsten gemessenen Seeds über 1–900 (#197 H2): 2,42 und 2,43 in der Grotte, wo zwei Ecken 5 Felder auseinander liegen */
const TIGHTEST = [94, 571];
/** Diese Datei: Block `BLOCK` von `BLOCKS` der Seeds, reihum verteilt */
const BLOCK = 2;
const BLOCKS = 3;
const SEEDS = seedsFor([...seedRange(1, 900), ...wideSeeds(42)], [1, TIDY, 33, ...TIGHTEST]).filter(
  (_, i) => i % BLOCKS === BLOCK - 1,
);

describe('Jeder Seed behält sein Gleis auf dem Bogen', () => {
  it.each(seedChunks(SEEDS, 30))(
    'Seeds $label: Linie bis zum Prellbock und bis Bahnhof Fledermaus, wo es sie vor dem Bogen gab',
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        // ohne Ablage: 900 Welten blieben sonst im Speicher (`worldOf`)
        const w = createWorld(seed, [HOEHLE_PACK, BAHN_PACK], BUILT);
        const near = lineOf(w, false);
        const far = lineOf(w, true);
        if (NO_LINE.has(seed)) {
          if (near.length) bad.push(`Seed ${seed}: hat jetzt ein Gleis, aus NO_LINE streichen`);
          continue;
        }
        if (FAR_GROTTE.has(seed)) {
          if (!near.length) bad.push(`Seed ${seed}: ohne Gleis`);
          if (far.length > near.length) bad.push(`Seed ${seed}: Gleis bis in die Grotte, aus FAR_GROTTE streichen`);
          continue;
        }
        const end = far.at(-1);
        if (!near.length) bad.push(`Seed ${seed}: ohne Gleis`);
        else if (far.length <= near.length || !end || w.cell(...end).region !== 'hoehle')
          bad.push(`Seed ${seed}: ohne Gleis in die Grotte`);
        const bend = lineBend(w, true);
        const r = bend ? tightest(bend.curve) : 0;
        if (near.length && r < MIN_RADIUS) bad.push(`Seed ${seed}: Bogen ${r.toFixed(2)} Felder`);
        if (near.length && !(lastLay.seed === seed && lastLay.round)) bad.push(`Seed ${seed}: nicht rund gelegt`);
      }
      expect(bad).toEqual([]);
    },
  );
});
