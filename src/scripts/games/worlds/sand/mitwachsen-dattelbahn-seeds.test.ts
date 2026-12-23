// Die Dattelbahn rückt nichts außerhalb der Wüste (#217 Aufgabe 8, „Seed-Verschiebung außerhalb der Wüste: keine“):
// Dieselbe Welt des Kindes mit dem Schalter und allen Paketen samt dem der Wüste wird zweimal gebaut, einmal mit dem
// Bohlengleis und einmal ohne (das Setzen des Gleises, `placeBahn`, über `BAHN_LAY` abgeschaltet). Außerhalb der Wüste ist jedes
// Feld im Fenster ± 130 gleich, dazu alle Betten und die Wohnorte aller Tiere außerhalb der Wüste. So fällt auf, wenn eine
// spätere Änderung am Gleis oder am Bau der Wüste Felder oder Wohnplätze in Welten rückt, die das Kind schon kennt.
// Seeds: 1 (gerade hinter dem Gang) und 140 (daneben, schmaler Steg), im tiefen Lauf dazu 320 und 628.
// Plan: docs/games/wuestenwelt.md (Aufgabe 8, „Gemessen“)
import { afterEach, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { createWorld, type World } from '../../mitwachsen-world';
import { DATTELBAHN, bahnRoute } from './mitwachsen-dattelbahn';
import { BAHN_LAY } from './mitwachsen-dattelbahn-place';
import { BAHN_PACK, BUILT, DEEP, LAVA_PACK, PACKS, SAND_PACK, WALD_PACK, WOLKEN_PACK } from '../../test-worlds';

afterEach(() => {
  BAHN_LAY.on = true;
  tryLive('sand', false);
});

/** Die ganze Welt des Kindes samt dem Paket der Wüste, die Bahn mit ganz gebautem Gleis */
const WITH_SAND = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK] as const;
/** So weit um die Mitte der Lichtung wird Feld für Feld verglichen (wie die Messung der Aufgabe) */
const WINDOW = 130;
const SEEDS = DEEP ? [1, 140, 320, 628] : [1, 140];

const build = (seed: number, track: boolean): World => {
  BAHN_LAY.on = track;
  tryLive('sand');
  return createWorld(seed, WITH_SAND, BUILT);
};

/** Abdruck außerhalb der Wüste: jedes Feld im Fenster, alle Betten, die Wohnorte der Tiere draußen */
function outside(w: World) {
  const cells: string[] = [];
  let sand = 0;
  for (let y = -WINDOW; y <= WINDOW; y++)
    for (let x = -WINDOW; x <= WINDOW; x++) {
      if (w.realm(x, y) === 'sand') sand++;
      else cells.push(`${x},${y} ${w.realm(x, y)} ${JSON.stringify(w.cell(x, y))}`);
    }
  const beds = Object.entries(w.homes).map(([r, h]) => `${r} ${h.bed.join()}`);
  const spawns = [...w.spawns].filter(([, p]) => w.realm(...p) !== 'sand').map(([id, p]) => `${id} ${p.join()}`);
  return { cells, sand, beds, spawns };
}

describe('Dattelbahn: Seed-Verschiebung außerhalb der Wüste', () => {
  it.each(SEEDS)(
    'Seed %i: mit und ohne Bohlengleis außerhalb der Wüste Feld für Feld gleich, Betten und Wohnorte draußen auch',
    (seed) => {
      const off = build(seed, false);
      const on = build(seed, true);
      // das Gleis liegt wirklich (sonst vergliche der Test zweimal dasselbe)
      const path = bahnRoute(on)?.path ?? [];
      expect(path.length).toBeGreaterThan(100);
      expect(path.every((p) => on.cell(...p).ride === DATTELBAHN && off.cell(...p).ride === undefined)).toBe(true);
      const [a, b] = [outside(off), outside(on)];
      expect(b.sand).toBe(a.sand);
      expect(b.beds).toEqual(a.beds);
      expect(b.spawns).toEqual(a.spawns);
      expect(b.cells.length).toBe(a.cells.length);
      const moved = b.cells.filter((c, i) => c !== a.cells[i]);
      expect(moved.slice(0, 5)).toEqual([]);
    },
  );
});
