// Bild und Ton von Glitzi, dem Glitzerdrachen (Welt-Paket der Wolkenwelt, Haken `View2D.heraldFx`, `View2D.lacks` und
// `View2D.ajar`) – rein, ohne DOM und Three.js. Töne in der C-Pentatonik, nichts lauter als die Tiere: Die Sternschnuppe
// beim Einschlafen gleitet hell hinab und funkelt an seinem Platz (Funken in Vanille und Pastell, bei reduzierter
// Bewegung bleiben nur die Töne), schnarchen ist ein leises „Zzz“, aufwachen ein weiches „Hatschi“ mit Glitzer, dann
// sein Triller G5–A5–C6 mit Flügel-Fwupp, der Glitzerpuff beim Warten ein leiser Triller. Am Wolkentor: tief Luft holen,
// Glitzerfeuer als aufsteigender Lauf C–D–E–G–A mit Funken in fünf Pastelltönen (kein Rot, kein Aktionsgold), das
// „Hatschi“ der Riesenwolke, der Akkord beim Öffnen (fünf Stimmen), Extra-Glitzerwölkchen auf Tastendruck, sein Flug
// durch das Tor. Wie weit das Tor im Glitzerfeuer offen ist (`glitterAjar`): bis zum Niesen zu, dann die Phasen der
// Riesenwolke aus mitwachsen-gate-wolken.ts (kitzeln bis 0,2, strecken und Regenbogen bis 1). Was dem Wolkentor fehlt
// (`lacks`): die erste noch nicht getroffene Art (Lichtung, Eis, Höhle), dann Glitzi selbst, bis er wach bereitsteht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi kommt, Glitzerfeuer)

import { keyInPlay, type GateId, type SpeciesId } from '../../../../data/games/mitwachsen';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import type { Heave } from '../../mitwachsen-guide';
import { OPENING, unmet } from '../../mitwachsen-guide';
import type { HeraldEvent, Heralded } from '../../mitwachsen-herald';
import type { RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { WING_BLANKET } from '../../../../data/games/worlds/wolken/mitwachsen-drache-model';
import type { Scored } from '../../sfx';
import { DRACHE, dracheReady } from './mitwachsen-drache';
import { VOICES } from '../../../../data/games/worlds/wolken/mitwachsen-wolken-stimmen';
import { GATE, OPEN, SNEEZE } from './mitwachsen-glitzer';

/** Funken des Glitzers: Vanille, Hellgelb, Rosa, Mint, Hellblau (Plan, Teil A; kein Rot, kein Aktionsgold) */
export const GLITTER = ['#ffe9a8', '#fff6c2', '#f6c1d1', '#8fe0c4', '#9fd3f2'] as const;
/** Die Sternschnuppe beim Einschlafen funkelt in Weiß, Vanille und Pastell */
const STAR = ['#ffffff', '#fff6c2', RAINBOW_SOFT[4], RAINBOW_SOFT[0]] as const;

const C5 = 523.25;
const PENTA = [C5, 587.33, 659.25, 783.99, 880]; // C–D–E–G–A
/** Triller G5–A5–C6, ab `at` s */
export const trill = (at = 0, gain = 0.06): Scored[] =>
  [783.99, 880, 1046.5].map((f, i): Scored => [f, 0.09, 'sine', gain, 1, at + i * 0.12]);
/** Flügel-Fwupp: weiches Dreieck, gleitet hinauf */
export const fwupp = (at = 0): Scored => [329.63, 0.16, 'triangle', 0.04, 523.25 / 329.63, at];
/** Leises „Zzz“: Sinus G4, gleitet zu E4 */
export const ZZZ: Scored = [392, 0.5, 'sine', 0.03, 329.63 / 392, 0];
/** Weiches „Hatschi“: kurz hinauf, dann hinab (Glitzi beim Aufwachen, die Riesenwolke beim Glitzerfeuer) */
export const sneeze = (at = 0, [a, b] = [659.25, 783.99]): Scored[] => [
  [a, 0.08, 'sine', 0.05, b / a, at],
  [b, 0.18, 'triangle', 0.05, (b * 2) / 3 / b, at + 0.12],
];
/** Sternschnuppe: hell hinab gleitend, dann zwei Funkel-Töne */
const shooting = (): Scored[] => [
  [2093, 0.9, 'sine', 0.025, 1046.5 / 2093, 0],
  [1318.5, 0.08, 'sine', 0.03, 1, 0.95],
  [1567.98, 0.1, 'sine', 0.03, 1, 1.1],
];
/** Glitzerfeuer: aufsteigender Lauf C–D–E–G–A, ab `at` s */
const run = (at = 0): Scored[] => PENTA.map((f, i): Scored => [f, 0.14, 'sine', 0.05, 1, at + i * 0.1]);
/** Akkord beim Öffnen: höchstens fünf Stimmen (C–E–G–A–C6) */
const chord = (): Scored[] => [C5, 659.25, 783.99, 880, 1046.5].map((f): Scored => [f, 1.2, 'sine', 0.035, 1, 0]);

/**
 * Bild und Ton zu einem Ereignis von Glitzi: Sternschnuppe und Funkeln an seinem Platz (`appear`), zieht an ein anderes
 * Bett (`nap`, leises Zzz), schnarcht (`snore`), wacht auf (`wake`: Hatschi mit Glitzer, Triller, Hüpfer), pustet beim
 * Warten einen Glitzerpuff oder tauscht den Platz (`call`), landet neben der Torplatte (`arrive`: Fwupp, Hüpfer, Herz),
 * Schritte des Glitzerfeuers (`glitter`), Glitzerpuff nach dem Öffnen (`board`: er bleibt als Begleiter); Ereignisse eines
 * anderen Boten: undefined
 */
export function dracheFx(e: HeraldEvent): RideFx | undefined {
  if (e.id !== DRACHE) return undefined;
  switch (e.what) {
    case 'appear':
      return { score: shooting(), burst: STAR };
    case 'nap':
      return { score: [ZZZ], zzz: true };
    case 'snore':
      return { score: [ZZZ], zzz: true, burst: GLITTER.slice(0, 3) }; // er schnarcht Glitzerwölkchen
    case 'wake':
      return { score: [...sneeze(), fwupp(0.35), ...trill(0.5)], who: e.id, burst: GLITTER };
    case 'call':
      return { score: trill(0, 0.03), who: e.id, burst: GLITTER.slice(0, 2) };
    case 'arrive':
      return { score: [fwupp(), ...trill(0.2)], who: e.id, heart: true };
    case 'board':
      return { score: [fwupp(), ...trill(0.15)], burst: GLITTER };
    case 'glitter':
      return glitterFx(e.n ?? 0);
    default:
      return undefined;
  }
}

/** Schritte des Glitzerfeuers: Luft holen, Glitzerfeuer, Hatschi der Wolke, Akkord, Extra-Wölkchen */
function glitterFx(n: number): RideFx {
  if (n === 0) return { score: [[261.63, 0.6, 'sine', 0.03, 392 / 261.63, 0]], who: DRACHE }; // tief Luft holen
  // „Der Drache pustet Glitzer – pfffff!“ und „Hatschi! sagt die Wolke.“: die Stimme, sobald es die Aufnahme gibt (#28)
  if (n === 1) return { score: run(), who: DRACHE, burst: GLITTER, voice: VOICES.pusten };
  if (n === 2) return { score: sneeze(0, [392, 523.25]), burst: ['#ffffff', '#eef4fb'], voice: VOICES.hatschi }; // tiefer
  if (n === 3) return { score: chord(), who: DRACHE, heart: true, burst: RAINBOW_SOFT };
  return { score: [[1046.5, 0.08, 'sine', 0.03, 1.12, 0]], who: DRACHE, burst: GLITTER.slice(0, 3) };
}

/**
 * Was dem Wolkentor als nächster Schritt fehlt, solange es zu ist und Glitzi kommen kann (nach der Höhlenwelt, nur mit
 * dem Schalter): die erste noch nicht getroffene Art (Lichtung, Eis, Höhle), sonst Glitzi selbst (schlafen gehen, ihn
 * wecken; seit dem Abend schlafend: morgen), bis er wach bereitsteht. Vorher nichts von hier: Das Tor zeigt das
 * Zeichen seiner Welt
 */
export const lacks = (
  state: Pick<Heralded, 'openGates' | 'met' | 'packs'> & Partial<Pick<Heralded, 'garden'>>,
  gate: GateId,
): SpeciesId | undefined => {
  if (gate !== GATE || state.openGates.includes(GATE) || !keyInPlay(GATE, state.openGates)) return undefined;
  return unmet(state, OPENING.wolken) ?? (dracheReady(state.packs) ? undefined : 'drache');
};

/**
 * Wie weit das Wolkentor im Glitzerfeuer offen ist (`View2D.ajar`, 2D, 3D und Postkarte): bis zum Niesen der Wolke
 * kaum (0,01: Glitzi steht schon auf der Postkarte), dann kitzeln (bis 0,2) und strecken samt Regenbogen (bis 1, beim
 * Öffnen); bei reduzierter Bewegung springt es beim Öffnen. Ohne Glitzerfeuer null
 */
export function glitterAjar(s: { tick: number; heave?: Heave }, reduced: boolean): readonly [GateId, number] | null {
  const h = s.heave;
  if (h?.gate !== GATE) return null;
  if (h.n >= 3) return [GATE, 1];
  const t = s.tick - h.at;
  if (reduced || t < SNEEZE) return [GATE, 0.01];
  const tickle = SNEEZE + 5;
  const open = t < tickle ? 0.2 * ((t - SNEEZE) / 5) : 0.2 + 0.8 * Math.min(1, (t - tickle) / (OPEN - tickle));
  return [GATE, Math.max(0.01, open)];
}

/**
 * Gute Nacht im Kachelofen-Bett der Lava-Welt (#96, Aufgabe 10): Schläft die Figur dort und liegt Glitzi schlafend am
 * Bett (am Fußende, `FOOT`), deckt er sich mit einem Flügel zu. Der Flügel liegt über ihm (eine Reihe später gezeichnet,
 * sonst läge er in 2D unter ihm); sonst leer
 */
export function wingBodies(state: State, world: World): readonly RideBody[] {
  if (!state.sleeping || world.realm(state.player.x, state.player.y) !== 'lava') return [];
  const d = state.animals.find((a) => a.id === DRACHE && a.nap && !a.aloft);
  if (!d || world.realm(d.x, d.y) !== 'lava') return [];
  const z = world.cell(d.x, d.y).h;
  return [
    {
      id: 'wolken:fluegeldecke',
      key: 'wolken:fluegeldecke',
      x: d.x,
      y: d.y + 0.02,
      z,
      dir: d.dir,
      parts: WING_BLANKET,
      foot: 0,
    },
  ];
}
