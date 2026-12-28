// Der Biberbau von innen – Bild und Ton der Geschichte (#255 X6d), gleich für 2D und 3D – rein, ohne DOM und Three.js.
// Alles als Körper (`RideBody`, wie die Geschichten der anderen Orte), nur in der Zone der Figur:
// - Die Löcher: Solange eins nicht ganz zu ist, wehen Blätter heraus in den Gang (drei, halb gestopft nur noch eins; sie
//   segeln langsam bis gut zwei Felder weit, so sieht man auch von oben, wo es zieht, selbst wenn die Südwand das Loch
//   zudeckt). Gestopft: Stöckchen quer vor dem Loch, Moos darin, ein runder Pfropfen aus zwei Grüntönen; was gerade
//   hineinkam, schiebt sich in 1 s hinein.
// - Die Lichterkette im Wohnkessel: Ist das letzte Loch zu, leuchten ihre Lichter eins nach dem anderen rings um den
//   Kessel auf (in `LICHTER` Takten), warm in den Farben `BIBERBAU_LICHTER` (dieselben wie das Andenken draußen), und
//   bleiben an.
// - Die Hintertür in der Westwand des Kessels: eine runde Tür aus Rinde in einem Kranz aus Stöcken. Läuft Jonas hinein,
//   schwingt sie in 1,2 s nach innen auf, dahinter die dunkle Röhre und an ihrem Ende das grüne Tageslicht vom Eingang.
//   Daneben derselbe Wegweiser wie auf der Lichtung, mit dem Bett (#255 K3, hinter `WEGWEISER_LIVE`).
// Gold nirgends (keine Aktion), kein Rot. Töne nur als Antwort, leise, kurz, aus der C-Pentatonik (Liste „Alle Töne im
// Biberbau“ in docs/games/biberbau.md); kein „Pling, fertig“.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Zone 4 und die Geschichte (#255 X6d)“)

import { BIBERBAU_LICHTER } from '../../../../data/games/mitwachsen-geheimorte';
import type { Fine, Part } from '../../../../lib/games/front';
import { geheimBodies } from '../../mitwachsen-inside-geheim-look';
import { zoneOf } from '../../mitwachsen-inside-zonen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { BIBERBAU_PLACE } from './mitwachsen-biberbau';
import {
  LICHTER,
  STOPFEN,
  biberbauStory,
  geschichteOf,
  hinterOf,
  hinterOpen,
  lochZu,
  progressOf,
  type Lage,
  type LochAt,
} from './mitwachsen-biberbau-geschichte';
import { C } from './mitwachsen-biberbau-teile';
import { KETTE, kettenPlaetze } from './mitwachsen-biberbau-wohnkessel';

/** Farben der Geschichte, die das Aussehen nicht schon hat: die Röhre hinter der Hintertür, Rinde der Tür */
export const GESCHICHTE_COLORS = {
  tube: '#1e140c',
  tubeRing: '#3a2818',
  door: '#7a5232',
  doorTop: '#946640',
  doorDark: '#5a3a22',
} as const;
const G = GESCHICHTE_COLORS;
const GLOW: Fine = { halo: true, noShadow: true };
const WOOD: Fine = { skin: 'holz' };
const RINDE: Fine = { skin: 'rinde' };
const FELL: Fine = { skin: 'fell' };

/** Ein Quader im Körper (Blick nach vorn): vorn, rechts, unten, tief, breit, hoch (nicht um die Mitte) */
const q = (
  f: number,
  r: number,
  z: number,
  d: number,
  w: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
) => [f, r, z, d, w, h, color, top ?? color, undefined, fine] as Part;

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/** Das Loch im Bild (wie in mitwachsen-biberbau-dinge.ts): Mitte so hoch über dem Boden, Halbmesser */
export const LOCH_FORM = { z: 0.75, r: 0.38 } as const;

/**
 * Was in einem Loch steckt (Blick in die Wand, die Wand bei vorn 0,5): mit Moos ein runder Pfropfen in fünf Reihen, in
 * der Mitte ein wenig gewölbt; mit Stöckchen drei Stöckchen davor, zwei quer, eins hoch. `push` (0 … 1): wie weit das
 * zuletzt Hineingekommene schon drin ist (es schiebt sich aus dem Gang hinein)
 */
export function stopfParts(lagen: readonly Lage[], push = 1): Part[] {
  const out: Part[] = [];
  const back = (1 - push) * 0.3;
  const { z: mz, r: R } = LOCH_FORM;
  if (lagen.includes('moos')) {
    for (let i = 0; i < 5; i++) {
      const dz = -R + ((2 * R) / 5) * (i + 0.5);
      const half = Math.sqrt(R * R - dz * dz);
      out.push(q(0.4 - back, -half, mz + dz - R / 5, 0.1, 2 * half, (2 * R) / 5, C.moss, C.mossTop, FELL));
    }
    out.push(q(0.34 - back, -0.18, mz - 0.18, 0.08, 0.36, 0.36, C.mossTop, C.mossTop, FELL));
  }
  if (lagen.includes('stock')) {
    const f = 0.28 - back;
    out.push(q(f, -0.5, mz + 0.12, 0.07, 1.0, 0.07, C.stick, C.stickTop, WOOD));
    out.push(q(f + 0.02, -0.46, mz - 0.2, 0.07, 0.92, 0.07, C.stickDark, C.stickTop, WOOD));
    out.push(q(f - 0.02, -0.04, mz - 0.46, 0.07, 0.08, 0.92, C.stickLight, C.stickTop, WOOD));
  }
  return out;
}

/**
 * Die Blätter, die aus einem offenen Loch heraus in den Gang wehen (`n` Blätter, Blick in die Wand): jedes segelt in
 * `ZUG_MS` von der Wand bis `ZUG_WEIT` Felder weit, sinkt dabei und schaukelt, jedes zu seiner Zeit; `t` die Uhr (ms).
 * Still: ein festes Bild, die Blätter mitten auf dem Weg
 */
export const ZUG_MS = 3400;
export const ZUG_WEIT = 2.6;
export function zugParts(n: number, t: number, quiet: boolean): Part[] {
  const tones = [C.leaf1, C.leaf2, C.leaf3] as const;
  const out: Part[] = [];
  for (let i = 0; i < n; i++) {
    const raw = quiet ? 0.25 + i * 0.25 : (t / ZUG_MS + i / Math.max(1, n)) % 1;
    const ph = Math.round(raw * 16) / 16; // in Stufen: so bleibt der Körper je Stufe derselbe
    const f = 0.42 - ph * ZUG_WEIT;
    const z = LOCH_FORM.z - ph * 0.55 + 0.08 * Math.sin(ph * 12 + i);
    const r = 0.28 * Math.sin(ph * 7 + i * 2.1);
    const tone = tones[i % 3]!;
    out.push(q(f - 0.08, r - 0.06, z, 0.16, 0.12, 0.02, tone, C.leafTop));
  }
  return out;
}

const body = (id: string, k: string, x: number, y: number, z: number, dir: RideBody['dir'], parts: Part[]) =>
  ({ id, key: k, x, y, z, dir, parts, landmark: true, fixed: true, foot: 0 }) satisfies RideBody;

/** Ein Loch im Bild: Pfropfen und Stöckchen (was drin ist), solange es nicht zu ist die Blätter im Zug */
function lochBodies(world: World, state: State, at: RideAt, l: LochAt): RideBody[] {
  const st = geschichteOf(state.packs);
  const lagen = st.loecher[l.id] ?? [];
  const [x, y] = l.front;
  const z = world.cell(x, y).h;
  const out: RideBody[] = [];
  const quiet = still(at);
  if (lagen.length) {
    const p = st.in === l.id && st.zuletzt !== undefined ? progressOf(st.zuletzt, state.tick + at.frac, STOPFEN) : 1;
    const push = quiet ? 1 : Math.round(p * 5) / 5;
    out.push(body(`innen:${l.id}`, `innen:stopfen:${lagen.join('+')}:${push}`, x, y, z, l.to, stopfParts(lagen, push)));
  }
  if (!lochZu(st, l.id)) {
    const n = lagen.length ? 1 : 3;
    const parts = zugParts(n, at.now, quiet);
    out.push(
      body(`innen:${l.id}:zug`, `innen:zug:${n}:${parts.map((p) => p[0].toFixed(2)).join(',')}`, x, y, z, l.to, parts),
    );
  }
  return out;
}

/**
 * Die Lichter der Lichterkette, wenn sie leuchtet (`fertig`): je Licht eine warme Kugel mit hellem Kern vor der
 * dunklen; der Reihe nach rings um den Kessel an, bis alle leuchten (still: alle gleich)
 */
function lichterBodies(world: World, state: State, at: RideAt): RideBody[] {
  const st = geschichteOf(state.packs);
  if (st.fertig === undefined) return [];
  const { lights } = kettenPlaetze(world);
  const p = still(at) ? 1 : progressOf(st.fertig, state.tick + at.frac, LICHTER);
  const on = Math.ceil(p * lights.length);
  const b = KETTE.bulb;
  return lights.slice(0, on).map((s, i) => {
    const color = BIBERBAU_LICHTER[i % BIBERBAU_LICHTER.length]!;
    return {
      ...body(`innen:licht:${i}`, `innen:licht:${color}`, s.x, s.y, world.cell(s.x, s.y).h, s.to, [
        q(0.5 - 0.15, -b * 0.65, KETTE.z - b * 1.15, 0.15, b * 1.3, b * 1.3, color, color, GLOW),
        q(0.5 - 0.17, -b * 0.25, KETTE.z - b * 0.75, 0.03, b * 0.5, b * 0.5, '#fffaf0', '#fffaf0', GLOW),
      ]),
      shine: true as const,
    };
  });
}

/**
 * Die Hintertür (`p` 0 … 1: so weit aufgeschwungen; Blick in die Wand, die Wand bei vorn 0,5, über 2 Felder): ein Kranz
 * aus Stöcken, darin die runde Tür aus drei Brettern Rinde, links angeschlagen, sie schwingt nach innen in die Röhre;
 * dahinter die dunkle Röhre mit einem Ring und an ihrem Ende das grüne Tageslicht vom Eingang
 */
export function hintertuerParts(p: number): Part[] {
  const out: Part[] = [];
  const R = 0.82;
  const mz = 0.86;
  // der Kranz aus Stöcken: sieben Reihen, außen breiter als die Tür
  for (let i = 0; i < 7; i++) {
    const dz = -R + ((2 * R) / 7) * (i + 0.5);
    const half = Math.sqrt(Math.max(0, R * R - dz * dz)) + 0.12;
    const tone = i % 2 ? C.stick : C.stickDark;
    out.push(q(0.42, -half, mz + dz - R / 7, 0.08, 0.14, (2 * R) / 7, tone, C.stickTop, WOOD));
    out.push(q(0.42, half - 0.14, mz + dz - R / 7, 0.08, 0.14, (2 * R) / 7, tone, C.stickTop, WOOD));
  }
  out.push(q(0.42, -0.5, mz + R - 0.04, 0.08, 1.0, 0.14, C.stickDark, C.stickTop, WOOD));
  if (p > 0) {
    // die Röhre: dunkel, ein Ring darin, am Ende rund das Tageslicht vom Eingang
    for (let i = 0; i < 6; i++) {
      const dz = -R + 0.08 + ((2 * (R - 0.08)) / 6) * (i + 0.5);
      const half = Math.sqrt(Math.max(0, (R - 0.08) ** 2 - dz * dz));
      out.push(q(0.47, -half, mz + dz - (R - 0.08) / 6, 0.03, 2 * half, (2 * (R - 0.08)) / 6, G.tube, G.tube));
    }
    out.push(q(0.465, -0.42, mz - 0.42, 0.01, 0.84, 0.06, G.tubeRing, G.tubeRing));
    out.push(q(0.46, -0.2, mz - 0.2, 0.02, 0.4, 0.4, C.daylight, C.daylightCore, GLOW));
  }
  // die Tür aus Rinde, links angeschlagen: zu flach in der Öffnung, offen nach innen geschwenkt (schmal von der Seite)
  const a = (p * Math.PI) / 2;
  const wide = Math.max(0.08, 1.3 * Math.cos(a));
  const deep = Math.max(0.08, Math.min(0.4, 1.3 * Math.sin(a)));
  const left = -0.65;
  const rows = 5;
  const RD = 0.66;
  for (let i = 0; i < rows; i++) {
    const dz = -RD + ((2 * RD) / rows) * (i + 0.5);
    const half = Math.sqrt(Math.max(0, RD * RD - dz * dz));
    const k = (half * 2) / 1.32; // wie breit diese Reihe der runden Tür ist
    const tone = i % 2 ? G.door : G.doorDark;
    out.push(
      q(
        0.36,
        left + ((1.3 - 1.3 * k) / 2) * (wide / 1.3),
        mz + dz - RD / rows,
        deep,
        wide * k,
        (2 * RD) / rows,
        tone,
        G.doorTop,
        RINDE,
      ),
    );
  }
  if (p < 0.5) out.push(q(0.32, 0.38 * (wide / 1.3), mz - 0.08, 0.05, 0.1, 0.16, C.stickLight, C.stickTop, WOOD)); // ein Knauf aus Holz
  return out;
}

/** Die Hintertür und der Wegweiser daneben (neutral wie jede Geheimwand, `geheimBodies`) */
function hinterBodies(world: World, state: State, at: RideAt): RideBody[] {
  const open = hinterOpen(state.packs);
  return hinterOf(world).flatMap((g) =>
    geheimBodies(world, g, open[g.id], state.tick, at, 'hintertuer', hintertuerParts),
  );
}

/** Alles der Geschichte im Bild, nur in der Zone der Figur (die anderen Zonen sind eigene Karten, nicht zu sehen) */
export function geschichteBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('biberbau') || world.realm(state.player.x, state.player.y) !== 'biberbau') return [];
  const zone = zoneOf(world, 'biberbau', BIBERBAU_PLACE, [state.player.x, state.player.y]);
  const story = biberbauStory(world);
  const loecher = story.loecher.filter((l) => zoneOf(world, 'biberbau', BIBERBAU_PLACE, l.front) === zone);
  const out = loecher.flatMap((l) => lochBodies(world, state, at, l));
  if (zone === 'wohnkessel') out.push(...lichterBodies(world, state, at), ...hinterBodies(world, state, at));
  return out;
}

/* ---------- Töne ---------- */

/**
 * Die Töne der Geschichte, nur als Antwort, leise (höchstens 0,018), kurz (unter 1,5 s), C-Pentatonik, kein „Pling“:
 * - 'nehmen': Jonas nimmt Moos oder Stöckchen, ein weiches D4, dann G4
 * - 'stopfen': etwas kommt ins Loch, ein hölzernes „tock“ G3, dann ein leises C4
 * - 'zu': das Loch ist ganz zu, „tock“ und ein warmes E4, dann G4 (es wird wärmer)
 * - 'lichter': die Lichterkette geht an, ein weiches Rauschen, dann C5 E5 G5 A5 C6 nacheinander, weich und leiser werdend
 * - 'hintertuer': die runde Tür schwingt auf, ein hölzernes D3, dann A3
 */
export const GESCHICHTE_TOENE = {
  nehmen: [
    [293.66, 0.08, 'sine', 0.012, 1, 0],
    [392.0, 0.1, 'sine', 0.009, 1, 0.07],
  ],
  stopfen: [
    [196.0, 0.06, 'triangle', 0.012, 1, 0],
    [261.63, 0.1, 'sine', 0.01, 1, 0.09],
  ],
  zu: [
    [196.0, 0.06, 'triangle', 0.012, 1, 0],
    [329.63, 0.25, 'sine', 0.012, 1, 0.12],
    [392.0, 0.3, 'sine', 0.01, 1, 0.3],
  ],
  lichter: [
    [420, 0.9, RAUSCHEN, 0.008, 1, 0],
    [523.25, 0.3, 'sine', 0.018, 1, 0.3],
    [659.25, 0.3, 'sine', 0.016, 1, 0.5],
    [783.99, 0.3, 'sine', 0.014, 1, 0.7],
    [880.0, 0.35, 'sine', 0.012, 1, 0.9],
    [1046.5, 0.45, 'sine', 0.01, 1, 1.1],
  ],
  hintertuer: [
    [146.83, 0.14, 'triangle', 0.012, 1, 0],
    [220.0, 0.18, 'sine', 0.01, 1, 0.14],
  ],
} satisfies Readonly<Record<string, readonly Scored[]>>;

/** Was der Geschichte gehört (Art im Ereignis `innenwesen`) */
export type GeschichteArt = keyof typeof GESCHICHTE_TOENE;

/** Ton zu einem Ereignis der Geschichte; ein anderes: undefined */
export function geschichteScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in GESCHICHTE_TOENE)) return undefined;
  return GESCHICHTE_TOENE[e.who as GeschichteArt].map((t): Scored => [...t]);
}
