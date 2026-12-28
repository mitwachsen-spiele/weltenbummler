// Das Wolkenschloss von innen – Bild und Ton des Sprungs und der Pendel-Wölkchen (#255 X5b), gleich für 2D und 3D –
// rein, ohne DOM und Three.js. Die Regeln (mitwachsen-wolkenschloss-sprung.ts) setzen die Figur gleich aufs Ziel und
// halten sie fest; das Bild führt sie dorthin, mit einem Körper, der sie ohne Fahrt trägt (`RideBody.seat` und `carry`,
// mitwachsen-ride-view.ts): Die Spielseite legt die Figur auf ihn, in 2D wie in 3D, und die Kamera über der Schulter
// folgt ihr wie bei jedem Schritt.
// - Sprung (Hub-Seite: „ein Bogen von etwa 0,7 Sekunden, ‚puff‘, Landung. Die Kamera im Sprung: Sie hebt sich sanft etwa
//   ein Feld und zieht etwa ein Feld zurück. Sie rollt nicht, dreht sich nicht, der Horizont bleibt gerade. Nach der
//   Landung gleitet sie in einer halben Sekunde zurück“): ein Bogen geradeaus, `SPRUNG_BOGEN` hoch. Die Sprung-Kamera
//   (`sprungCam`, über `RideBody.cam` an die neutrale Kamera drinnen, `glideCam`): Sie rechnet vom geraden Weg aus, nicht
//   vom Bogen (sie wippt nicht mit), hebt sich bis zur Mitte des Bogens sanft ein Feld und zieht ein Feld zurück, hält das
//   bis zur Landung und gleitet danach in einer halben Sekunde zurück; sie dreht nie, denn die Figur schaut geradeaus.
//   Bei reduzierter Bewegung gibt es keinen Bogen und keine gehobene Kamera: Die Figur steht gleich drüben, die
//   Spielseite blendet kurz ab (`fade` am Ereignis des Abhebens, wie auf einer Treppe).
// - Pendel-Wölkchen: ein kleines Aufzug-Wölkchen mit Gesicht wartet mitten in seiner Lücke (Augen auf, goldener Rand
//   obenauf: dort steigt man drauf). Will Jonas hinüber, schwebt es heran, er steigt auf, es trägt ihn langsam hinüber
//   (es lacht dabei), dann schwebt es zurück in die Mitte. Bei reduzierter Bewegung bleibt es in der Mitte.
// - Töne (Liste „Alle Töne im Wolkenschloss“ in docs/games/wolkenschloss.md): nur als Antwort. Ein Sprung: bei der
//   Landung ein weiches „puff“ und ein heller Harfenton, jede Lücke einen Ton höher (Hub-Seite: „Jede Landung klingt einen
//   Ton höher“; „Töne steigen mit der Höhe“). Das Pendel-Wölkchen: ein leises „puff“, wenn es kommt, ein Harfenton, wenn
//   es absetzt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Tür und Zone 1 (#255 X5b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { aufzugParts } from '../../../../data/games/mitwachsen-aufzug-model';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import {
  PENDEL_TAKTE,
  SPRUNG_TAKTE,
  hopAge,
  hopOf,
  lueckenOf,
  type Hop,
  type Luecke,
} from './mitwachsen-wolkenschloss-sprung';

/** So hoch (Felder) steigt der Bogen eines Sprungs in der Mitte über die Linie von Kante zu Ziel */
export const SPRUNG_BOGEN = 0.9;
/** Größe eines Pendel-Wölkchens (Anteil des großen Aufzug-Wölkchens) */
export const PENDEL_SIZE = 0.55;
/** So hoch steht Jonas auf dem Pendel-Wölkchen über dem Boden der Kante; so tief schwebt es in der Mitte der Lücke */
export const PENDEL_LIFT = { ride: 0.3, rest: -0.35 } as const;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const groundAt = (world: World, x: number, y: number) => world.cell(Math.round(x), Math.round(y)).h;

/** Wo die Figur bei einem Sprung im Bogen ist (`t` 0 … 1): geradeaus von `from` nach `to`, darüber der Bogen */
export function sprungAt(
  from: Point,
  to: Point,
  h0: number,
  h1: number,
  t: number,
): { x: number; y: number; z: number } {
  const u = clamp01(t);
  return {
    x: lerp(from[0], to[0], u),
    y: lerp(from[1], to[1], u),
    z: lerp(h0, h1, u) + SPRUNG_BOGEN * 4 * u * (1 - u),
  };
}

/** Mitte einer Lücke auf der Karte (zwischen beiden Seiten, über alle ihre Felder) */
export function lueckenMitte(l: Luecke): [number, number] {
  const all = [...l.sides[0].cells, ...l.sides[1].cells];
  return [all.reduce((a, p) => a + p[0], 0) / all.length, all.reduce((a, p) => a + p[1], 0) / all.length];
}

/**
 * Wo Jonas und das Pendel-Wölkchen bei einer Fahrt sind (`u` Takte seit dem Beginn): erst schwebt das Wölkchen aus der
 * Mitte heran (Jonas steht noch, steigt mit ihm ein wenig), dann trägt es ihn langsam hinüber, dann schwebt es allein
 * zurück. `seat` fehlt, sobald es ihn abgesetzt hat
 */
export function pendelAt(
  hop: Pick<Hop, 'from' | 'to'>,
  rest: readonly [number, number],
  h0: number,
  h1: number,
  u: number,
): { seat?: { x: number; y: number; z: number }; cloud: { x: number; y: number; z: number } } {
  const { come, ride, back } = PENDEL_TAKTE;
  const under = (p: { x: number; y: number; z: number }) => ({ x: p.x, y: p.y, z: p.z - PENDEL_LIFT.ride });
  const restAt = { x: rest[0], y: rest[1], z: lerp(h0, h1, 0.5) + PENDEL_LIFT.rest };
  if (u < come) {
    const t = smooth(clamp01(u / come));
    const seat = { x: hop.from[0], y: hop.from[1], z: h0 + PENDEL_LIFT.ride * t };
    const c = under({ ...seat, z: h0 + PENDEL_LIFT.ride });
    return { seat, cloud: { x: lerp(restAt.x, c.x, t), y: lerp(restAt.y, c.y, t), z: lerp(restAt.z, c.z, t) } };
  }
  if (u < come + ride) {
    const t = smooth(clamp01((u - come) / ride));
    const seat = {
      x: lerp(hop.from[0], hop.to[0], t),
      y: lerp(hop.from[1], hop.to[1], t),
      z: lerp(h0, h1, t) + PENDEL_LIFT.ride,
    };
    return { seat, cloud: under(seat) };
  }
  const t = smooth(clamp01((u - come - ride) / back));
  const c = { x: hop.to[0], y: hop.to[1], z: h1 };
  return { cloud: { x: lerp(c.x, restAt.x, t), y: lerp(c.y, restAt.y, t), z: lerp(c.z, restAt.z, t) } };
}

/**
 * Die Sprung-Kamera (Hub-Seite: „Sie hebt sich sanft etwa ein Feld und zieht etwa ein Feld zurück. Sie rollt nicht, dreht
 * sich nicht, der Horizont bleibt gerade. Nach der Landung gleitet sie in einer halben Sekunde zurück“): so weit hebt sie
 * sich und zieht zurück (Felder), bis zur Mitte des Bogens (`rise`, Anteil) sanft steigend, dann gehalten bis zur Landung
 */
export const SPRUNG_KAMERA = { lift: 1, back: 1, rise: 0.5 } as const;

/**
 * Hinweis an die Kamera drinnen während eines Sprungs (`RideBody.cam`) beim Anteil `t` des Bogens: Sie rechnet vom geraden
 * Weg von Kante zu Ziel aus (`floor`, nicht vom Bogen: sie wippt nicht mit), hebt sich und zieht zurück, ohne je wieder
 * zu sinken, bis die Figur gelandet ist (danach gleitet sie zurück, `glideCam`)
 */
export function sprungCam(h0: number, h1: number, t: number): { floor: number; lift: number; back: number } {
  const u = clamp01(t);
  const k = smooth(clamp01(u / SPRUNG_KAMERA.rise));
  return { floor: lerp(h0, h1, u), lift: SPRUNG_KAMERA.lift * k, back: SPRUNG_KAMERA.back * k };
}

/** Der Körper, der die Figur trägt (unsichtbar; nur sein Sitz zählt), beim Sprung mit Hinweis an die Kamera */
const carry = (
  p: { x: number; y: number; z: number },
  dir: Hop['dir'],
  cam?: { floor: number; lift: number; back: number },
): RideBody => ({
  id: 'innen:sprung',
  key: 'innen:sprung',
  x: p.x,
  y: p.y,
  z: p.z,
  dir,
  parts: [],
  seat: true,
  carry: true,
  foot: 0,
  ...(cam && { cam }),
});

/** Sprung und Pendel-Wölkchen im Bild, nur wenn die Figur im Wolkenschloss ist */
export function sprungBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('wolkenschloss') || world.realm(state.player.x, state.player.y) !== 'wolkenschloss')
    return [];
  const hop = hopOf(state.packs);
  const u = at.reduced ? undefined : hopAge(hop, state.tick, at.frac);
  const out: RideBody[] = [];
  if (hop && u !== undefined && hop.kind === 'sprung' && u < SPRUNG_TAKTE) {
    const [h0, h1] = [groundAt(world, ...hop.from), groundAt(world, ...hop.to)];
    const t = u / SPRUNG_TAKTE;
    out.push(carry(sprungAt(hop.from, hop.to, h0, h1, t), hop.dir, sprungCam(h0, h1, t)));
  }
  for (const l of lueckenOf(world)) {
    if (l.kind !== 'pendel') continue;
    const rest = lueckenMitte(l);
    const [a, b] = [l.sides[0].cells[0]!, l.sides[1].cells[0]!];
    const [ha, hb] = [groundAt(world, ...a), groundAt(world, ...b)];
    const mine = hop && hop.kind === 'pendel' && hop.id === l.id && u !== undefined;
    const span = PENDEL_TAKTE.come + PENDEL_TAKTE.ride + PENDEL_TAKTE.back;
    const dir = l.sides[1].dir; // das Gesicht schaut zur Seite, von der man meist kommt (zur Tür hin)
    if (mine && u < span) {
      const [h0, h1] = [groundAt(world, ...hop.from), groundAt(world, ...hop.to)];
      const p = pendelAt(hop, rest, h0, h1, u);
      if (p.seat) out.push(carry(p.seat, hop.dir));
      const riding = u >= PENDEL_TAKTE.come && u < PENDEL_TAKTE.come + PENDEL_TAKTE.ride;
      out.push(pendelBody(l, p.cloud, dir, riding ? 'lacht' : 'wach'));
      continue;
    }
    out.push(pendelBody(l, { x: rest[0], y: rest[1], z: (ha + hb) / 2 + PENDEL_LIFT.rest }, dir, 'wach'));
  }
  return out;
}

/** Ein Pendel-Wölkchen im Bild: klein, mit Gesicht und goldenem Rand obenauf (dort steigt man drauf) */
function pendelBody(
  l: Luecke,
  p: { x: number; y: number; z: number },
  dir: Hop['dir'],
  face: 'wach' | 'lacht',
): RideBody {
  return {
    id: `innen:pendel:${l.id}`,
    key: `innen:pendel:${face}`,
    x: p.x,
    y: p.y,
    z: p.z,
    dir,
    parts: aufzugParts(PENDEL_SIZE, face, 0, true),
    foot: 0,
    landmark: true,
  };
}

/**
 * Die Harfentöne der Landungen: je Lücke einen Ton höher (G5, A5), das Pendel-Wölkchen setzt sanft auf E5 ab. Genau zwei,
 * so viele Lücken wie Hüpfkanten (#255 X5e: das dritte H5 lag außerhalb der C-Pentatonik und klang nie)
 */
export const LANDUNG_HZ = [783.99, 880.0] as const;
/** Das weiche „puff“: ein tiefer, kurzer Sinus, sehr leise */
const PUFF: Scored = [196.0, 0.18, 'sine', 0.03, 1, 0];

/**
 * Die Töne von Sprung und Pendel-Wölkchen (`View2D.score`): nur als Antwort, jeder gleich, wenn sein Ereignis kommt. Das
 * Abheben eines Sprungs ist still (`huepf-<n>`), seine Landung (`landung-<n>`, die Regeln melden sie erst, wenn die Figur
 * landet) klingt: „puff“ und ein heller Harfenton, je Lücke höher. Das Pendel-Wölkchen pustet leise, wenn es kommt
 * (`pendel`), und klingt hell, wenn es absetzt (`pendel-ab`). Wer mitten im Bogen hinausgeht, hört nichts mehr. Ein
 * anderes Ereignis: undefined
 */
export function sprungScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen') return undefined;
  if (e.who.startsWith('huepf-')) return [];
  if (e.who.startsWith('landung-')) {
    const hz = LANDUNG_HZ[Number(e.who.slice(8))] ?? LANDUNG_HZ[0];
    return [PUFF, [hz, 0.7, 'sine', 0.022, 1, 0.02], [hz * 1.5, 0.5, 'sine', 0.008, 1, 0.05]];
  }
  if (e.who === 'pendel') return [[PUFF[0] * 1.5, 0.22, 'sine', 0.02, 1, 0]];
  if (e.who === 'pendel-ab') return [[659.25, 0.7, 'sine', 0.02, 1, 0]];
  return undefined;
}
