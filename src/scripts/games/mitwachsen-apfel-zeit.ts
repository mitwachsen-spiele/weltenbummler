// Wann die Äpfel auf der Krone des Riesenbaums nachwachsen (#168 Aufgabe C3, Rückmeldung des Vaters vom 13.12.2026:
// „die äpfel wachsen zu schnell. wenn man alles eingesammelt hat, gibt es da schon neue“) – rein, ohne DOM. Ein
// gepflücktes Nest wächst erst nach `APPLE_REGROW` Takten Spielzeit am Tag wieder voll (4 Minuten), und immer nur eins
// nach dem anderen: Die leeren Nester stehen in einer Schlange in der Reihenfolge des Pflückens, nur das vorderste wächst.
// Gezählt werden nur wache Takte (nachts ist es still, die Äpfel warten); Fahren, Laufen und Stehen zählen gleich.
// Eintrag `packs.wald.aepfel` (Paket der Wald-Welt): `leer`, die leeren Nester als "x,y" in der Reihenfolge der
// Schlange, und `wuchs`, wie viele Takte das vorderste schon gewachsen ist. Gezählte Takte statt eines Takts des Spiels,
// denn der Takt beginnt nach jedem Laden bei 0: So übersteht der Stand das Neuladen (gespeichert wie jeder Paketzustand,
// spätestens alle 10 s und beim Verlassen der Seite). Liegt im Kern, weil der Takt der Regeln im Kern läuft; die
// Wald-Welt (mitwachsen-wald-aepfel.ts) liest und schreibt ihn beim Pflücken. Kein neues Format des Spielstands
// (`VERSION` bleibt): Ältere Stände ohne Eintrag haben alle Nester voll, Kaputtes fällt weg, andere Felder bleiben.
// Seit #217 Aufgabe 3 dieselbe Schlange ein zweites Mal für die Oase der Wüstenwelt (`packs.sand.fruechte`): Datteln an
// den Dattelpalmen und Kaktusfeigen an den Kakteen wachsen genauso langsam nach, eine Frucht nach der anderen (gepflückt
// in mitwachsen-chores.ts). Die Schlange der Äpfel ist dieselbe wie vorher (Tests unverändert). Seit #235 W4 ein drittes
// Mal für die Wasserwelt (`packs.wasser.fruechte`): Kokosnüsse an den Kokospalmen und Seegras am Ufer, genauso langsam.
// Seit #298 PZ3 ein viertes Mal für den Pilzwald (`packs.pilze.fruechte`): Walderdbeeren an den kleinen Büschen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wald-Welt“, Äpfel auf der Krone, „Die Wüstenwelt“, Oase,
// „Die Wasserwelt“, Zuhause, und „Der Pilzwald“, Zuhause)

import { fromKey } from '../../lib/games/chunks';

/** So viele wache Takte (je 100 ms) wächst ein Nest, bis wieder Äpfel darin liegen: 4 Minuten Spielzeit am Tag */
export const APPLE_REGROW = 2400;
/** So viele wache Takte wächst eine gepflückte Dattelpalme oder Kaktusfeige der Oase nach: wie die Äpfel, 4 Minuten */
export const FRUIT_REGROW = APPLE_REGROW;

/** Die leeren Stellen in der Reihenfolge der Schlange und wie weit die vorderste schon gewachsen ist (Takte) */
export type Aepfel = { leer: readonly string[]; wuchs: number };

type Packs = Readonly<Record<string, unknown>>;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const KEY = /^-?\d+,-?\d+$/;
const NONE: Aepfel = { leer: [], wuchs: 0 };

/** Wohin das Ereignis des Nachwachsens geht (wie `regrow` am Busch; mit `apple`: 3D baut nichts neu) */
type Events = { push(e: { type: 'regrow'; x: number; y: number; apple?: true }): unknown };

/**
 * Eine Schlange leerer Stellen im Zustand eines Pakets (`packs[pack][entry]`), die nur am Tag nachwächst, eine nach der
 * anderen, je `regrow` wache Takte. `apple`: Das Ereignis des Nachwachsens trägt `apple` (die Nester liegen als Körper
 * auf der Krone, 3D baut kein Stück neu); ohne sieht das Feld selbst anders aus (Palme, Kaktus), 3D baut es neu
 */
function slowQueue(pack: string, entry: string, regrow: number, apple: boolean) {
  const own = (packs: Packs): Record<string, unknown> => {
    const p = packs[pack];
    return isRecord(p) ? p : {};
  };
  /** Der Eintrag; ohne oder kaputt: alles voll. Doppelte und kaputte Felder fallen weg */
  const of = (packs: Packs): Aepfel => {
    const a = own(packs)[entry];
    if (!isRecord(a) || !Array.isArray(a.leer)) return NONE;
    const leer = [...new Set(a.leer.filter((k): k is string => typeof k === 'string' && KEY.test(k)))];
    if (!leer.length) return NONE;
    const w = typeof a.wuchs === 'number' && Number.isFinite(a.wuchs) ? Math.floor(a.wuchs) : 0;
    return { leer, wuchs: Math.min(regrow - 1, Math.max(0, w)) };
  };
  /** Neuer Zustand der Pakete mit diesem Eintrag; andere Felder des Pakets und alle Pakete bleiben */
  const write = (packs: Packs, q: Aepfel): Record<string, unknown> => ({
    ...packs,
    [pack]: { ...own(packs), [entry]: { leer: [...q.leer], wuchs: q.wuchs } },
  });
  return {
    of,
    /** Ist die Stelle (x, y) gerade leer (gepflückt und noch nicht nachgewachsen)? */
    isEmptied: (packs: Packs, x: number, y: number) => of(packs).leer.includes(`${x},${y}`),
    /** Die Stelle (x, y) ist gepflückt: Sie stellt sich hinten an (war die Schlange leer, wächst sie gleich von vorn) */
    emptied: (packs: Record<string, unknown>, x: number, y: number): Record<string, unknown> => {
      const a = of(packs);
      const k = `${x},${y}`;
      return a.leer.includes(k) ? packs : write(packs, { leer: [...a.leer, k], wuchs: a.leer.length ? a.wuchs : 0 });
    },
    /**
     * Ein wacher Takt: Die vorderste leere Stelle wächst einen Takt; nach `regrow` ist sie wieder voll (Ereignis
     * `regrow`, stumm), dann wächst die nächste. Ohne leere Stellen bleibt der Zustand der Pakete (dasselbe Objekt)
     */
    grow: (s: { packs: Record<string, unknown> }, events: Events) => {
      const a = of(s.packs);
      const [head, ...rest] = a.leer;
      if (head === undefined) return;
      if (a.wuchs + 1 < regrow) return void (s.packs = write(s.packs, { leer: a.leer, wuchs: a.wuchs + 1 }));
      s.packs = write(s.packs, { leer: rest, wuchs: 0 });
      const [x, y] = fromKey(head);
      events.push({ type: 'regrow', x, y, ...(apple && { apple: true as const }) });
    },
  };
}

const APFEL = slowQueue('wald', 'aepfel', APPLE_REGROW, true);
/** Die Schlange der Früchte der Oase (`packs.sand.fruechte`): Dattelpalmen und Kaktusfeigen, eine nach der anderen */
const OASE = slowQueue('sand', 'fruechte', FRUIT_REGROW, false);

/** Der Eintrag (`packs.wald.aepfel`); ohne oder kaputt: alle Nester voll. Doppelte und kaputte Felder fallen weg */
export const aepfelOf = APFEL.of;

/** Ist das Nest auf (x, y) gerade leer (gepflückt und noch nicht nachgewachsen)? */
export const isEmptied = APFEL.isEmptied;

/**
 * Das Nest auf (x, y) ist gepflückt: Es stellt sich hinten an (war die Schlange leer, wächst es gleich von vorn). Schon
 * leer: Der Zustand bleibt, wie er ist
 */
export const emptied = APFEL.emptied;

/**
 * Ein wacher Takt (`tick` im Kern, nicht nachts): Das vorderste leere Nest wächst einen Takt; nach `APPLE_REGROW` liegen
 * darin wieder Äpfel (Ereignis `regrow` mit `apple`, stumm), dann wächst das nächste. Ohne leere Nester bleibt der
 * Zustand der Pakete, wie er ist (dasselbe Objekt)
 */
export const growApples = APFEL.grow;

/** Der Eintrag der Oase (`packs.sand.fruechte`); ohne oder kaputt: alle Palmen und Kakteen voll */
export const fruechteOf = OASE.of;
/** Hängen an der Dattelpalme oder dem Kaktus auf (x, y) gerade keine Früchte (gepflückt, noch nicht nachgewachsen)? */
export const isPicked = OASE.isEmptied;
/** Die Früchte auf (x, y) sind gepflückt: Die Stelle stellt sich hinten in die Schlange der Oase */
export const fruitPicked = OASE.emptied;
/**
 * Ein wacher Takt für die Oase: Die vorderste gepflückte Stelle wächst; nach `FRUIT_REGROW` hängen dort wieder Früchte
 * (Ereignis `regrow` ohne `apple`: 3D baut das Stück neu, die Palme trägt wieder Datteln)
 */
export const growFruit = OASE.grow;

/** Die Schlange der Wasserwelt (`packs.wasser.fruechte`): Kokospalmen und Seegras, eins nach dem anderen (#235 W4) */
const STRAND = slowQueue('wasser', 'fruechte', FRUIT_REGROW, false);

/** Der Eintrag der Wasserwelt (`packs.wasser.fruechte`); ohne oder kaputt: alle Palmen und alles Seegras voll */
export const strandOf = STRAND.of;
/** Hängen an der Kokospalme auf (x, y) gerade keine Nüsse bzw. ist das Seegras dort gepflückt (noch nicht nachgewachsen)? */
export const isShorePicked = STRAND.isEmptied;
/** Kokosnüsse oder Seegras auf (x, y) sind gepflückt: Die Stelle stellt sich hinten in die Schlange der Wasserwelt */
export const shorePicked = STRAND.emptied;
/**
 * Ein wacher Takt für die Wasserwelt: Die vorderste gepflückte Stelle wächst; nach `FRUIT_REGROW` hängen dort wieder
 * Kokosnüsse bzw. steht dort wieder Seegras (Ereignis `regrow` ohne `apple`: 3D baut das Stück neu)
 */
export const growShore = STRAND.grow;

/** Die Schlange des Pilzwalds (`packs.pilze.fruechte`): Erdbeerbüsche, einer nach dem anderen (#298 PZ3) */
const WALD_BEEREN = slowQueue('pilze', 'fruechte', FRUIT_REGROW, false);

/** Der Eintrag des Pilzwalds (`packs.pilze.fruechte`); ohne oder kaputt: alle Erdbeerbüsche voll */
export const erdbeerenOf = WALD_BEEREN.of;
/** Hängen am Erdbeerbusch auf (x, y) gerade keine Walderdbeeren (gepflückt, noch nicht nachgewachsen)? */
export const isBerryPicked = WALD_BEEREN.isEmptied;
/** Die Walderdbeeren auf (x, y) sind gepflückt: Der Busch stellt sich hinten in die Schlange des Pilzwalds */
export const berryPicked = WALD_BEEREN.emptied;
/**
 * Ein wacher Takt für den Pilzwald: Der vorderste gepflückte Erdbeerbusch wächst; nach `FRUIT_REGROW` hängen dort wieder
 * Walderdbeeren (Ereignis `regrow` ohne `apple`: 3D baut das Stück neu)
 */
export const growErdbeeren = WALD_BEEREN.grow;
