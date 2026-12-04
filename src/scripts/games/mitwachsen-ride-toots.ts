// Die Fahrzeuge tuten zu einem Fest (Glitzis Festfahrt, Wolkenwelt #26; seit #96 Aufgabe 10 auch die des Glutballons) –
// rein, nur für die Pakete (Regel `ride-kit-is-for-packs`), eigene Datei, damit die Fahr-Engine (worlds/fahrt/) die
// Liste aller Fahrzeuge nicht mitbringt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wolkenwelt“, Festfahrt, und „Die Lava-Welt“, Festfahrt)

import type { GateId } from '../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../data/games/mitwachsen-rides';
import { stageOf } from './mitwachsen-ride-save';
import type { Scored } from './sfx';

/** Alle Fahrzeuge tuten auf einem Fest zusammen höchstens so lange (s) */
export const TOOT_MAX = 6;

/**
 * Die Signale aller Fahrzeuge, die das Kind schon kennt (ohne das feiernde `self`), nacheinander, zusammen höchstens
 * `TOOT_MAX` s (Glitzis Festfahrt, seit #96 Aufgabe 10 auch die des Glutballons). Bekannt ist ein Fahrzeug mit Stufe im
 * Spielstand und jede Rundfahrt mit `always` (Schneeraupe, Glitzerblase, Stapftopf, Drehkran), deren Welt offen ist:
 * Sie steht dort vom ersten Besuch an (#96), auch wenn das Kind sie nie gefahren ist
 */
export function toots(
  packs: Readonly<Record<string, unknown>>,
  open: readonly GateId[] = [],
  self: RideId = 'wolken',
): Scored[] {
  const known = RIDES.filter((r) => r.id !== self && (!!stageOf(packs, r.id) || (!!r.always && open.includes(r.gate))));
  const gap = known.length ? Math.min(0.7, (TOOT_MAX - 0.4) / known.length) : 0;
  return known.flatMap((r, i) =>
    r.signal.map((f, j): Scored => [f, 0.14, 'triangle', 0.035, 1, i * gap + j * Math.min(0.13, gap / 3)]),
  );
}
