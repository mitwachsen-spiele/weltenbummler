// Das Pilzkarussell im Tanzkreis des Pilzwalds (#298 PZ9, Plan docs/games/pilzwelt.md, Konzept „Pilzwelt öffnen“, „Die
// Rundfahrt: das Pilzkarussell“) – rein, ohne DOM: was die Fahr-Engine über es wissen muss (`karussell`,
// `WorldRules.more`). Vom ersten Besuch an da: mitten im Kreis der Glockenpilze ein großer, flacher Pilz, dessen Hut sich
// langsam dreht, darauf kleine Pilzsitze. Wer am Halt (im Süden, zum Ringweg hin) oder gleich daneben auf den Hut läuft
// oder ihn antippt, setzt sich auf den Sitz am Halt, Glitzi oben auf die Spitze (`RideSpec.perch`), und der Hut dreht sich einmal ganz
// herum, eine Runde in gut 12 s (seit #352 F2, vorher 20 s), danach steigt das Kind vor dem Halt ab. Der Einstieg ist
// deutlich (#352 F2): Gerade vom Ringweg her liegt eine Lücke zwischen zwei Glockenpilzen, dahinter auf dem Feld vor dem
// Halt der Trittpilz; ein Schritt von dort oder Antippen steigt ein, und Glitzi führt bis zur ersten Fahrt genau dorthin
// (`einstiegSight`). Aussteigen per Antippen geht unterwegs wie bei
// jeder Rundfahrt: Der Hut dreht sanft aus, das Kind steigt neben dem Sitz ab, der Hut dreht leer zurück an den Halt.
// Keine Strecke, keine Spur, kein neuer Weg: Neu ist nur die Fahrart „drehen am Ort“ (mitwachsen-ride-spin.ts), mit dem
// Glätte-Test wie alle Fahrten (der Guard „Alle Fahrzeuge so natürlich wie der Traktor“ fährt sie samt Aussteigen).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Pilzkarussell)

import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { haltSight } from '../../mitwachsen-ride-kit';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import { spinRoute } from '../../mitwachsen-ride-spin';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { pilzField } from './mitwachsen-pilze-feld';

/** Kennung des Karussells in `RIDES` */
export const KARUSSELL = 'karussell';
/** Sein Eintrag in `RIDES` */
export const KARUSSELL_SPEC = RIDES.find((r) => r.id === KARUSSELL)!;

/** Ein Feld, auf dem man stehen kann: kein Ding, nicht fest */
const free = (world: World, x: number, y: number) => {
  const c = world.cell(x, y);
  return !c.solid && !c.deco;
};

const cache = new WeakMap<World, RideRoute | null>();

/**
 * Strecke des Karussells (je Welt einmal): der Sitz einmal auf seinem Kreis um den Stiel herum und zurück an den Halt
 * (`spinRoute`); folgende Tiere warten am Rand des Tanzkreises. Undefined ohne Pilzwald oder ohne Karussell (der Bau
 * legt es nur auf freies Moos)
 */
export function karussellRoute(world: World): RideRoute | undefined {
  if (cache.has(world)) return cache.get(world) ?? undefined;
  const at = pilzField(world);
  let r: RideRoute | undefined;
  const k = PILZE.karussell;
  if (at) {
    const centre = at(...k.at);
    const c = world.cell(...centre);
    if (c.deco === 'karussell' && c.note === 0)
      r = spinRoute({
        at: centre,
        halt: at(...k.halt),
        toward: at(...k.toward),
        r: k.r,
        seats: k.seats.map((s) => at(...s)).filter(([x, y]) => free(world, x, y)),
        ease: k.ease,
      });
  }
  cache.set(world, r ?? null);
  return r;
}

/** Wo das Kind nach der Runde absteigt: vor dem Halt außerhalb des Rings, die besten zuerst (`PILZE.karussell.exit`) */
export function karussellExit(world: World): readonly Point[] {
  const at = pilzField(world);
  return at ? PILZE.karussell.exit.map((s) => at(...s)) : [];
}

/** Das Karussell für die Fahr-Engine (`pack.rules.more`): vom ersten Besuch an da, die erste Fahrt gemerkt (kein Gold mehr) */
export const karussell: Vehicle = {
  spec: KARUSSELL_SPEC,
  route: karussellRoute,
  exit: (_, world) => karussellExit(world),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, KARUSSELL);
  },
};

/**
 * Glitzi führt zum Einstieg (#352 F2: „Man sieht sofort, wo man einsteigt … Glitzi zeigt hin“): wie jeder Halt bis zur
 * ersten Fahrt (`haltSight`, dieselbe Kennung, derselbe Ruf), aber auf das Feld des Trittpilzes vor dem Sitz am Halt
 * (`karussellExit`, das erste) statt auf den Sitz mitten im Hut: Dort steht man richtig, ein Schritt steigt ein
 */
export const einstiegSight: Sight = (() => {
  const halt = haltSight(karussell);
  return {
    ...halt,
    cells: (world, s) => (halt.cells(world, s).length ? karussellExit(world).slice(0, 1) : []),
  };
})();
