// Der Schirmchenflug im Bild und im Ton (#352 F6, mitwachsen-schirmchen.ts), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Der große Pustepilz steht als Quader im Gelände (`schirmchenBoxes`): rund und cremeweiß wie die kleinen im
// Hain, nur groß, obenauf stecken kleine Schirmchen wie bei einer Pusteblume, eins fehlt (das fliegt). Das Schirmchen
// (Modell in src/data/games/worlds/pilze/mitwachsen-schirmchen-model.ts) schwebt am Halt, an dem es zuletzt ankam, bis
// zum ersten Flug mit goldenem Ring darunter. Unterwegs liest das Bild dieselbe Strecke wie die Regeln: auf dem Bogen
// (`poseOnBend`), die Höhe längs des Bogens (`liftFor`), zwischen den Takten nach der glatten Uhr (`ridePos`). Das Kind
// hängt mit beiden Armen am Samenkorn; 2D hebt die Kamera mit ihm (`rise`) und zeichnet es nach allen Reihen, sobald es
// über dem Moos schwebt (`aloft`), 3D folgt ihm mit der Kamera wie jeder Fahrt. Holt die Figur es an den anderen Halt
// (`appear`), schwebt es leer herbei, genau so wie mit dem Kind: dasselbe Tempo, sanft an und ab, im Takt der Regeln
// (`Rider.fetching`: so lange steigt niemand ein). Bei reduzierter Bewegung kein Flug: Beim Abheben blendet das Bild kurz
// ab (`RideFx.fade`, die Spielseite), und das Schirmchen steht gleich am Ziel; geholt steht es gleich am Halt. Töne in
// der Pentatonik, leise: ein weiches Hinauf D5 → A5 → D6 beim Abheben, ein Hauch beim Ankommen, beim Ein- und
// Aussteigen zwei Töne; unterwegs still (nichts im Takt).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schirmchenflug)

import {
  SCHIRM,
  schirmKey,
  schirmchenParts,
  type SchirmLook,
} from '../../../../data/games/worlds/pilze/mitwachsen-schirmchen-model';
import { PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { arcOfBend, bendFor } from '../../../../lib/games/bend';
import { poseOnBend } from '../../../../lib/games/bend-pose';
import type { Part } from '../../../../lib/games/front';
import { ridePos, spline } from '../../../../lib/games/glide-clock';
import { brake, dip, gait, ramp, speedFrom } from '../../../../lib/games/ramp';
import type { Cell } from '../../mitwachsen-cell';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { SCHIRMCHEN, SCHIRMCHEN_SPEC, liftFor, schirmchenRoute } from './mitwachsen-schirmchen';

/** Kennung des Körpers mit dem Schirmchen (`ride:` trifft das Antippen) */
export const SCHIRMCHEN_ID = `ride:${SCHIRMCHEN}`;
/** Die Decos des Schirmchenflugs: der große Pustepilz */
export const SCHIRMCHEN_DECOS = ['schirmchenpilz'] as const;
/**
 * So lange (ms) blendet das Bild bei reduzierter Bewegung beim Abheben ab (`RideFx.fade`): so kurz wie eine Treppe
 * drinnen, lang genug, dass man den Sprung ans Ziel nicht sieht
 */
export const FADE_MS = 900;
/** So viele Takte nach dem Ende des Wartens gleitet das Bild des leeren Flugs noch aus (es läuft hinterher) */
const SETTLE = 1;
/** Über so viel (Blöcke) über dem Moos am Halt unten zeichnet 2D es nach allen Reihen (`aloft`) */
const ALOFT = 0.3;

const P = PILZE_COLORS.orte;
const S = PILZE_COLORS.schirmchen;
type Tone = readonly [string, string];

/* ---------- der große Pustepilz (fest im Gelände) ---------- */

/**
 * Breite und Höhe des Pustepilzes (Felder, Blöcke): gut doppelt so groß wie der größte im Hain, er ragt ein Viertel Feld
 * über sein Feld hinaus (nie bis an das Schirmchen am Halt daneben, Test)
 */
const BALL = { w: 1.46, h: 1.2 };
/**
 * Lagen der Kugel von unten nach oben: Breite (Anteil), unten, Höhe (Anteil der Höhe), wie die kleinen Pustepilze
 * (`pusteParts` in mitwachsen-pilze-orte-bild.ts), nur groß
 */
const LAGEN = [
  [0.62, 0, 0.1],
  [0.88, 0.1, 0.14],
  [1, 0.24, 0.22],
  [0.88, 0.46, 0.14],
  [0.64, 0.6, 0.1],
  [0.34, 0.7, 0.06],
] as const;
/** Die Schirmchen obenauf: Lage [vorn, rechts] um die Mitte, Neigung des Stiels nach außen (Felder oben); eins fehlt */
const OBEN = [
  [0, 0],
  [0.2, 0.18],
  [-0.2, 0.2],
  [0.18, -0.22],
  [-0.22, -0.16],
] as const;

const box = (x: number, y: number, z: number, l: number, w: number, h: number, t: Tone, see = false): Box =>
  see ? [x - l / 2, y - w / 2, z, l, w, h, t[0], t[1], 'see'] : [x - l / 2, y - w / 2, z, l, w, h, t[0], t[1]];

/**
 * Der große Pustepilz auf seinem Feld (Ecke x, y): die Kugel in Lagen (vor der Figur durchscheinend, `see`), obenauf
 * kleine Schirmchen (Stiel, Schirm) wie bei einer Pusteblume, zwei zarte Warzen. Sonst nichts
 */
export function schirmchenBoxes(_world: World, c: Cell, x: number, y: number): Box[] {
  if (c.deco !== 'schirmchenpilz') return [];
  const [cx, cy, z0] = [x + 0.5, y + 0.5, c.h];
  const top = z0 + BALL.h * 0.76;
  return [
    ...LAGEN.map(([w, z, h], i) =>
      box(cx, cy, z0 + z * BALL.h, w * BALL.w, w * BALL.w, h * BALL.h, i ? P.puste : P.warze, true),
    ),
    box(cx + 0.24, cy - 0.5, z0 + 0.5 * BALL.h, 0.1, 0.1, 0.05, P.warze),
    box(cx - 0.44, cy + 0.2, z0 + 0.36 * BALL.h, 0.1, 0.1, 0.05, P.warze),
    ...OBEN.flatMap(([f, r]) => [
      box(cx + f, cy + r, top - 0.04, 0.03, 0.03, 0.34, S.stiel),
      box(cx + f * 1.25, cy + r * 1.25, top + 0.3, 0.24, 0.24, 0.03, S.schirm),
      box(cx + f * 1.25, cy + r * 1.25, top + 0.33, 0.06, 0.06, 0.02, S.knopf),
    ]),
  ];
}

/* ---------- das Schirmchen ---------- */

const memo = new Map<string, readonly Part[]>();
/** Teile einer Variante, je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (l: SchirmLook) => {
  const k = schirmKey(l);
  return memo.get(k) ?? (memo.set(k, schirmchenParts(l)), memo.get(k)!);
};

const sweeps = new WeakMap<RideRoute, Map<string, readonly number[]>>();
/**
 * Fortschritt nach jedem Takt eines leeren Flugs über die ganze Strecke zum Halt `to`, gerechnet wie die Fahr-Engine
 * fährt (`stepAt` ohne Halt unterwegs, in mitwachsen-ride-pace.ts): Tempo aus der sichtbaren Länge, je Takt
 * `speed · gait · brake(ramp, dip)`, der letzte Schritt genau ans Ziel. So viele Takte wartet die Engine
 * (`Rider.fetching`), der Test prüft, dass es dieselben sind
 */
export function sweepOf(r: RideRoute, to: 'home' | 'out'): readonly number[] {
  const memo = sweeps.get(r) ?? new Map<string, readonly number[]>();
  sweeps.set(r, memo);
  const had = memo.get(to);
  if (had) return had;
  const len = r.path.length - 1;
  const speed = speedFrom(SCHIRMCHEN_SPEC, len, r.seen, 0);
  const pos = [0];
  for (let p = 0, n = 0; p < len && n < 10_000; n++) {
    const at = r.both && to === 'home' ? Math.max(0, len - p - 1e-3) : p;
    const slow = r.slow ? dip(at, r.slow.at, r.slow.width, r.slow.low) : 1;
    const v = speed * gait(r.seen, at) * brake(ramp(p, len, r.ease, r.even), slow);
    p = len - p - v < 1e-6 ? len : p + v;
    pos.push(p);
  }
  memo.set(to, pos);
  return pos;
}

/** Wo es steht: Fortschritt auf dem Bogen, rückwärts heim (`back`), mit Kind (`rider`) */
type Place = { p: number; back: boolean; rider: boolean };

/**
 * Fortschritt des leeren Flugs zum Halt `to` im Takt der Regeln (`Rider.fetching`), zwischen den Takten nach der glatten
 * Uhr wie jede Fahrt (`spline` durch die Stände der letzten drei Takte, `shownPos`); undefined, wenn er nicht fliegt. Das
 * Bild läuft einen halben Takt hinterher und kommt darum einen Takt nach dem Ende des Wartens an (`SETTLE`)
 */
function fetchPos(state: State, r: RideRoute, to: 'home' | 'out', at: RideAt): number | undefined {
  const f = state.fetching;
  if (!f || f.id !== SCHIRMCHEN || at.reduced) return undefined;
  const pos = sweepOf(r, to);
  const n = pos.length - 1;
  // die Engine wartet `n + 1` Takte ab dem Takt des Rufs: so viele Takte ist der Flug seit dem Ruf
  const k = state.tick - (f.until - n - 1);
  if (k < 0 || k > n + SETTLE) return undefined;
  const p = (i: number) => pos[Math.max(0, Math.min(n, i))]!;
  return Math.min(
    n === 0 ? 0 : pos[n]!,
    Math.max(0, spline(p(k - 2), p(k - 1), p(k), at.glide ?? at.frac, at.glide !== undefined)),
  );
}

function placeOf(state: State, world: World, r: RideRoute, at: RideAt): Place | undefined {
  const len = r.path.length - 1;
  const ride = state.ride?.id === SCHIRMCHEN ? state.ride : undefined;
  if (ride) {
    const back = ride.to === 'home';
    // reduzierte Bewegung: vor dem Abheben am Start, danach gleich am Ziel (das Bild blendet dabei ab, `FADE_MS`)
    const p = at.reduced ? (ride.phase === 'seated' ? ride.pos : len) : ridePos(ride, at);
    return { p, back, rider: true };
  }
  const halt = parked(SCHIRMCHEN_SPEC, r, state, world);
  if (!halt) return undefined;
  const back = halt.end === 'home';
  const q = fetchPos(state, r, halt.end, at);
  return { p: q ?? len, back, rider: false };
}

/**
 * Das Schirmchen im Bild, solange die Figur im Pilzwald ist oder an ihm hängt: am Halt (bis zum ersten Flug mit
 * goldenem Ring darunter), unterwegs mit Kind auf dem Bogen, leer herbei, wenn die Figur es ruft. Leer ohne Strecke
 */
export function schirmchenBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = schirmchenRoute(world);
  const b = r && bendFor(r);
  const lift = r && liftFor(r);
  const place = r && placeOf(state, world, r, at);
  if (!r || !b || !lift || !place) return [];
  const { p, back, rider } = place;
  const pose = poseOnBend(b, p, back);
  const s = arcOfBend(b, p, back);
  const z = lift.at(s);
  const up = z - lift.from > ALOFT; // über dem Moos am Halt unten (auch oben auf dem Hut: höher als alles davor)
  const off = s > 0.05 && s < lift.length - 0.05; // in der Luft, an keinem Halt
  const gold = !rider && !state.ride && !ridden(state.packs, SCHIRMCHEN) && !state.dozing?.includes(SCHIRMCHEN);
  const look: SchirmLook = { rider, gold };
  return [
    {
      id: SCHIRMCHEN_ID,
      key: `${SCHIRMCHEN_ID}:${schirmKey(look)}`,
      x: pose.x,
      y: pose.y,
      z,
      dir: pose.dir,
      yaw: pose.yaw,
      parts: model(look),
      // in der Luft kein Fleck darunter; hoch oben zeichnet 2D es nach allen Reihen (sonst deckten es Hüte weiter vorn)
      ...(off && { foot: 0 }),
      ...(up && { aloft: true as const }),
      // mit dem Kind: 2D hebt die Kamera mit ihm (`rise`)
      ...(rider && { seat: true as const, rise: true as const }),
    },
  ];
}

/** So weit (Blöcke über den Füßen) reicht das Schirmchen hinauf: für Tests und die Kamera */
export const SCHIRM_REACH = SCHIRM.knob;

/* ---------- Ton ---------- */

const [D5, A5, D6] = SCHIRMCHEN_SPEC.signal as readonly [number, number, number];
/** Das Signal: ein weiches Hinauf D5 → A5 → D6, ab `at` s */
const signal = (at = 0, gain = 0.03): Scored[] => [
  [D5, 0.22, 'sine', gain, 1, at],
  [A5, 0.22, 'sine', gain, 1, at + 0.22],
  [D6, 0.4, 'sine', gain * 0.9, 1, at + 0.44],
];

/** Bild und Ton zu einem Ereignis des Schirmchenflugs (ein anderes Fahrzeug: undefined) */
export function schirmchenFx(e: RideEvent): RideFx | undefined {
  if (e.id !== SCHIRMCHEN) return undefined;
  switch (e.what) {
    case 'board': // das Kind hängt sich an das Samenkorn
      return { score: [[D5, 0.16, 'triangle', 0.03, 1, 0]], who: 'player', heart: true };
    case 'go': // es hebt ab: das Signal, einmal; bei reduzierter Bewegung blendet die Spielseite kurz ab
      return { score: signal(), fade: FADE_MS };
    case 'wave': // jeder Druck ein Winken, das Signal klingt nur gedrosselt mit
      return { score: e.ring ? signal(0, 0.02) : [[A5, 0.12, 'sine', 0.02, 1, 0]], who: 'player' };
    case 'arrive': // es setzt auf: ein Hauch abwärts
      return { score: [[A5, 0.36, 'sine', 0.025, D5 / A5, 0]] };
    case 'appear': // es schwebt leer herbei: ein leises Gleiten
      return { score: [[D5, 0.5, 'sine', 0.018, A5 / D5, 0]] };
    case 'alight':
      return {
        score: [
          [A5, 0.12, 'triangle', 0.035, 1, 0],
          [D5, 0.22, 'triangle', 0.03, 1, 0.1],
        ],
        who: 'player',
        heart: true,
      };
    case 'snore':
      return { score: [[D5 / 2, 0.5, 'sine', 0.02, 0.9, 0]], zzz: true };
    default:
      return { score: e.what === 'nudge' ? [[A5, 0.14, 'sine', 0.025, 1, 0]] : [] };
  }
}
