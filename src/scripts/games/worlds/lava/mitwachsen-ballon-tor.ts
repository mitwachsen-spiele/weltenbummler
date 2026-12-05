// Mit dem Ballon zum Tor (#96, Aufgabe 14 des Plans docs/games/lavawelt.md; Entscheidung des Vaters nach dem ersten
// Spielen: „Es könnte z. B. auch der Ballon morgens in der direkten Nähe zum Bett sein. Dieser fliegt zum Tor, egal aus
// welcher Welt, und da wartet Pünktchen.“) – rein, ohne DOM. Ist Pünktchen fällig oder bereit und das Lavator noch zu
// (`torOn`), steht der Glutballon morgens auf dem Platz neben dem Bett (`seatAt` in mitwachsen-puenktchen.ts), in jeder
// Welt mit Bett (Lichtung, Schneebett, Grottenbett, Wolkenbett): neben dem Bett der Gegend, in der die Figur ist, sonst
// neben dem gemerkten (`packs.lava.bett`). Er fliegt von dort zum Vorfeld des Lavators und landet `LAND` Felder hinter
// dem Anfang der Plattenreihe (`landAt`), wo Pünktchen wartet: aus Gletschertal, Grotte und Wolkenwelt erst durch Gang
// und Tür ihres Tors hinaus wie Glitzi (`wayOut`, mitwachsen-way-out.ts), dann quer über die Lichtung `FRONT` Reihen vor
// den Landeplatz und hinein; sonst um eine fremde Torplatte herum über das Lichtungsbett (`torWays`, die Strecke baut
// mitwachsen-ballon.ts mit der Glättung der anderen Fahrten, Aufgabe 19). Gelandet steht er am Vorfeld
// (`packs.lava.ballon` `tor`) und fliegt von dort auf Wunsch zurück an das Bett, von dem er kam; beim nächsten
// Einschlafen steht er am neuen Bett. Schläft Pünktchen seit dem Abend (`schlaeft`), schläft auch der Ballon (Glutstein
// aus, schnarcht beim Anstoßen) und wartet bis zum nächsten Spieltag. Glitzi lockt zu ihm, wenn die Figur nicht von
// selbst hingeht (`torSight`, Vorrang vor allem anderen in der Gegend).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Pünktchen und das Ereignis)

import { keyInPlay, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { parked } from '../../mitwachsen-ride-kit';
import type { Rider, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import { add, wayOut } from '../../mitwachsen-way-out';
import type { World } from '../../mitwachsen-world';
import { ballonAtGate, punktBett, punktOf } from './mitwachsen-lava-save';
import { BEDS, GATE, landAt, seatAt } from './mitwachsen-puenktchen';

/** So viele Reihen vor dem Landeplatz am Vorfeld schwenkt er auf die Landung ein (von der Lichtung her) */
export const FRONT = 4;

/** Gilt das Ereignis (Pünktchen fällig oder bereit, das Lavator zu, sein Schlüssel im Spiel)? */
export function torOn(s: Pick<Rider, 'packs' | 'openGates'>): boolean {
  const stage = punktOf(s.packs)?.stage;
  const open = s.openGates as Parameters<typeof keyInPlay>[1];
  return (stage === 'faellig' || stage === 'bereit') && !open.includes(GATE) && keyInPlay(GATE, open);
}

/** Schläft der Ballon des Ereignisses mit Pünktchen seit dem Abend (wartet bis zum nächsten Spieltag)? */
export const torAsleep = (s: Pick<Rider, 'packs' | 'openGates'>): boolean => torOn(s) && !!punktOf(s.packs)?.schlaeft;

/**
 * Das Bett, an dem der Ballon des Ereignisses jetzt steht bzw. von dem er fliegt: unterwegs (nach dem Abheben) und
 * gelandet am Vorfeld das gemerkte (`packs.lava.bett`), sonst das der Gegend der Figur, wenn sie eins hat
 */
export function torBed(world: World, s: Pick<Rider, 'packs'> & Partial<Pick<Rider, 'ride' | 'player'>>) {
  const flying = s.ride?.id === 'ballon' && s.ride.phase !== 'seated';
  const realm = s.player && world.realm(s.player.x, s.player.y);
  if (!flying && !ballonAtGate(s.packs) && realm && BEDS.includes(realm)) return realm;
  return punktBett(s.packs);
}

/**
 * Wegpunkte vom Platz neben dem Bett der Gegend `bett` zum Landeplatz am Vorfeld, der erste Vorschlag zuerst: hinaus
 * auf die Lichtung (`wayOut`), `FRONT` Reihen vor den Landeplatz, hinein; dann derselbe Weg über das Lichtungsbett (um
 * eine fremde Torplatte herum). Leer ohne Platz am Bett, Landeplatz oder Weg hinaus
 */
export function torWays(world: World, bett: RegionId): Point[][] {
  const seat = seatAt(world, bett);
  const land = landAt(world);
  const g = world.gates.get(GATE);
  const out = wayOut(world, bett);
  if (!seat || !land || !g || !out) return [];
  const tail = [add(land, g.out, -FRONT), land];
  return [
    [seat, ...out, ...tail],
    [seat, ...out, world.homes.lichtung.bed, ...tail],
  ];
}

/**
 * Glitzi (der Funkelfreund, wenn er nicht da ist) führt zum Ballon am Bett, solange das Ereignis gilt, der Ballon wach
 * am Bett steht und die Figur nicht von selbst hingeht; Vorrang vor allem anderen in der Gegend: Er ist der nächste
 * Schritt. Der Ruf ist sein Anstoß-Ton. Kein Zeichen auf der Karte
 */
export function torSight(v: Vehicle): Sight {
  const id = v.spec.id;
  return {
    id: 'lava:ballon-tor',
    cells: (world, s) => {
      if (!torOn(s) || torAsleep(s) || ballonAtGate(s.packs)) return [];
      const r = v.route(world, s);
      const at = r && !s.dozing?.includes(id) && parked(v.spec, r, s, world);
      return at ? [at.seat] : [];
    },
    done: (s) => !torOn(s),
    call: (_, [x, y]) => ({ type: 'ride', what: 'nudge', id, x, y }),
    color: v.spec.color,
    marks: () => [],
    first: true,
  };
}

/** Die Sehenswürdigkeit `sight` lockt nicht, solange das Ereignis gilt (der Halt des Pendels: Erst kommt `torSight`) */
export const notDuringTor = (sight: Sight): Sight => ({
  ...sight,
  cells: (world, s) => (torOn(s) ? [] : sight.cells(world, s)),
});
