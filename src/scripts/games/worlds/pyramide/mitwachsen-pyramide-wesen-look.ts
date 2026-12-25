// Pyramide von innen – Bild und Ton der Wesen (#234 P9), gleich für 2D und 3D – rein, ohne DOM und Three.js. Jedes Wesen
// ist ein Körper (`RideBody`, wie die Orte der Wüste): 2D zeichnet ihn drinnen von oben, 3D in der Szene drinnen über der
// Schulter und von oben (eine Engine). Eigene, runde, freundliche Formen (Konzeptseite, Skizze 6: „keine Zangen, keine
// grüne Haut, kein schlurfender Gang“), kein Rot, kein Gold (Gold nur für Aktionen):
// - Mumie: klein (kleiner als Jonas), rundlich in hellem Leinen mit Binden, döst mit Strich-Augen, atmet, kleine „z“
//   steigen auf. Antwort: Punkt-Augen, sie wackelt vor Kichern, eine Binde wickelt sich bis zum Boden ab, sie setzt sich
//   hin und steht nach 8 s wieder dösend da. Kommt Jonas in einem Besuch zum ersten Mal nah, rieselt vor ihrer Nische
//   leise Sand herab.
// - Skarabäus: runder, glänzender Panzer in Blaugrün, kleiner Kopf mit hellen Punkt-Augen, sechs kurze Beinchen, vor sich
//   eine warme Sonnenkugel, die beim Rollen ihren Streifen dreht. Antwort: ein Hüpfer zur Seite (quer zur Figur, auf die
//   freie Seite) und wieder zurück, die Kugel dreht sich; so ist die Antwort auch über der Schulter zu sehen (direkt vor
//   der Figur verdeckte sie sie sonst, Review P9).
// - Der müde Kind-Pharao: sitzt mit gestreiftem Kopftuch in Blau und Sand, nickt ein, „z“ steigen auf. Antwort: Er
//   reckt die Arme und gähnt.
// - Der Krug: bauchig aus Ton. Antwort: Er wackelt, aus dem Hals pufft etwas Staub bis über den Kopf der Figur (so ist er
//   auch über der Schulter zu sehen), „tsss“.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Zustand), die Töne
// bleiben; der Sand liegt dann als kleines Häufchen vor der Nische. Töne (Liste „Alle Töne drinnen“ in docs/games/pyramide-innen.md, geprüft): nur als Antwort auf Hineinlaufen,
// dazu das Rieseln einmal je Mumie und Besuch; nichts im Takt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wesen und Töne drinnen (#234 P9)“)

import type { Dir, Part } from '../../../../lib/games/front';
import { ROLL_SLIDE, beingsShown, type BeingShown } from '../../mitwachsen-inside-wesen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { sunLit } from './mitwachsen-pyramide-sonne';
import { PYRAMIDE_WESEN, WESEN_ARTEN, type WesenArt } from './mitwachsen-pyramide-wesen';

/** Farben der Wesen: warm und hell, kein Rot, kein Gold */
export const WESEN_COLORS = {
  linen: '#ece2c8',
  linenTop: '#f5eedb',
  bandage: '#cbb690',
  eye: '#4a3a2a',
  glint: '#ffffff',
  z: '#fff3d6',
  shell: '#3e6f91',
  shellTop: '#5d93b4',
  shellDark: '#2a4658',
  legs: '#33404a',
  sun: '#f29a4a',
  sunTop: '#ffc27c',
  sunLine: '#d9793a',
  skin: '#d9a47a',
  nemes: '#4f7cc0',
  stripe: '#e9d8a8',
  kilt: '#f4ecda',
  mouth: '#7a4a3a',
  clay: '#b5794a',
  clayDark: '#8e5c37',
  dust: '#dcc394',
  sand: '#d8b57e',
} as const;

const C = WESEN_COLORS;
const LINEN = { skin: 'stoff' } as const;
const SHELL = { skin: 'lack' } as const;

/** Ein Quader im Modell: vorn, rechts, unten, Länge, Breite, Höhe (um die Mitte des Felds) */
const bx = (
  f: number,
  r: number,
  z: number,
  lf: number,
  wr: number,
  h: number,
  color: string,
  top: string | null = null,
  face?: 'f',
  fine?: Part[9],
): Part => [f, r, z, lf, wr, h, color, top, face, fine];

/**
 * Größe der Wesen: Die Formen sind klein gezeichnet und wachsen mit diesem Faktor (Bilder P9: kleiner wirkten sie neben
 * Jonas und den Wänden von 2 Höhe wie Krümel). Die Mumie bleibt kleiner als Jonas (1,18), der Pharao sitzt
 */
export const WESEN_SIZE = { mumie: 1.25, pharao: 1.25, skarabaeus: 1.5, krug: 1.3 } as const;

/** Teile um die Mitte des Felds mit dem Faktor `k` vergrößern (vom Boden aus) */
const grow = (parts: readonly Part[], k: number): Part[] =>
  parts.map((p) => [p[0] * k, p[1] * k, p[2] * k, p[3] * k, p[4] * k, p[5] * k, ...p.slice(6)] as unknown as Part);

/** Zwei Augen vorn auf Höhe `z` an der Vorderseite `f`: Punkte mit Glanz (wach) oder Striche (döst) */
function eyes(f: number, z: number, gap: number, open: boolean): Part[] {
  return [-1, 1].flatMap((s) =>
    open
      ? [
          bx(f, s * gap - 0.025, z, 0.012, 0.05, 0.05, C.eye, null, 'f'),
          bx(f + 0.004, s * gap - 0.005, z + 0.03, 0.01, 0.015, 0.015, C.glint, null, 'f'),
        ]
      : [bx(f, s * gap - 0.035, z + 0.015, 0.012, 0.07, 0.014, C.eye, null, 'f')],
  );
}

/**
 * Die Mumie: `sit` 0 steht, 1 halb, 2 sitzt; `wrap` 0 … 3 wie weit die Binde abgewickelt ist; `open` Punkt-Augen;
 * `breath` 0 oder 1 (atmet ein); `wobble` versetzt sie seitlich (Kichern)
 */
export function mumieParts(sit: number, wrap: number, open: boolean, breath: number, wobble = 0): Part[] {
  const down = sit * 0.12;
  const w = wobble;
  const z0 = -down;
  const body: Part[] = [
    bx(-0.15, -0.17 + w, Math.max(0, z0), 0.3, 0.34, 0.1 + (sit ? 0 : 0.02), C.linen, C.linenTop, undefined, LINEN),
    bx(-0.17, -0.19 + w, z0 + 0.1, 0.34, 0.38, 0.36 + breath * 0.015, C.linen, C.linenTop, undefined, LINEN),
    // Binden: helle Streifen ringsum, leicht schräg versetzt
    ...[0.18, 0.3, 0.41].map((z, i) => bx(-0.175, -0.195 + w + (i % 2) * 0.01, z0 + z, 0.35, 0.39, 0.025, C.bandage)),
    // die Arme verschränkt vor dem Bauch
    bx(0.17, -0.15 + w, z0 + 0.26, 0.05, 0.3, 0.07, C.linen, C.linenTop, undefined, LINEN),
    // der runde Kopf mit Binde über der Stirn
    bx(-0.13, -0.14 + w, z0 + 0.47 + breath * 0.015, 0.26, 0.28, 0.25, C.linen, C.linenTop, undefined, LINEN),
    bx(-0.1, -0.11 + w, z0 + 0.72 + breath * 0.015, 0.2, 0.22, 0.04, C.linen, C.linenTop, undefined, LINEN),
    bx(-0.135, -0.145 + w, z0 + 0.66 + breath * 0.015, 0.27, 0.29, 0.025, C.bandage),
    ...eyes(0.13, z0 + 0.56 + breath * 0.015, 0.065, open),
  ];
  if (sit) body.push(bx(0.12, -0.16 + w, 0, 0.2 * sit, 0.32, 0.08, C.linen, C.linenTop, undefined, LINEN)); // Beine vorn
  if (open) body.push(bx(0.13, -0.03 + w, z0 + 0.5, 0.012, 0.06, 0.02, C.mouth, null, 'f')); // kleines Lachen
  // die Binde wickelt sich vom Arm ab und hängt bis zum Boden, am Ende ein kleiner Kringel
  for (let i = 0; i < wrap; i++)
    body.push(bx(0.2 + i * 0.05, 0.12 + w, z0 + 0.24 - i * 0.09, 0.05, 0.06, 0.1, C.bandage));
  if (wrap >= 3) body.push(bx(0.32, 0.1 + w, 0, 0.1, 0.1, 0.03, C.bandage));
  return grow(body, WESEN_SIZE.mumie);
}

/** Ein kleines „z“ aus drei hellen Strichen (oben, schräg, unten), flach zur Seite */
export const Z_PARTS: readonly Part[] = [
  bx(-0.005, -0.06, 0.1, 0.01, 0.12, 0.02, C.z),
  bx(-0.005, -0.02, 0.04, 0.01, 0.04, 0.05, C.z),
  bx(-0.005, -0.06, 0, 0.01, 0.12, 0.02, C.z),
];

/**
 * Der Skarabäus mit seiner Sonnenkugel vorn: `roll` 0 oder 1 (der Streifen der Kugel steht oben oder vorn), `hop` hebt
 * ihn kurz an (Antwort)
 */
export function skarabaeusParts(roll: number, hop = 0): Part[] {
  return grow(scarab(roll, hop), WESEN_SIZE.skarabaeus);
}

function scarab(roll: number, hop: number): Part[] {
  const z = hop;
  const legs = [-0.08, 0, 0.08].flatMap((f) =>
    [-1, 1].map((s) => bx(f - 0.015, s * 0.15 - 0.025, z, 0.03, 0.05, 0.05, C.legs)),
  );
  return [
    ...legs,
    bx(-0.2, -0.13, z + 0.04, 0.28, 0.26, 0.1, C.shell, C.shellTop, undefined, SHELL),
    bx(-0.17, -0.1, z + 0.14, 0.22, 0.2, 0.06, C.shell, C.shellTop, undefined, SHELL),
    bx(-0.17, -0.005, z + 0.2, 0.22, 0.01, 0.006, C.shellDark),
    bx(0.08, -0.07, z + 0.05, 0.07, 0.14, 0.08, C.shellDark),
    // zwei helle Punkt-Augen vorn am Kopf
    ...[-1, 1].map((s) => bx(0.15, s * 0.035 - 0.015, z + 0.1, 0.01, 0.03, 0.03, C.stripe, null, 'f')),
    // die Sonnenkugel: rund aus drei Lagen, mit einem dunkleren Streifen, der beim Rollen wandert
    bx(0.17, -0.1, 0.02, 0.2, 0.2, 0.2, C.sun, C.sunTop),
    bx(0.2, -0.12, 0.05, 0.14, 0.24, 0.14, C.sun, C.sunTop),
    bx(0.19, -0.07, 0, 0.16, 0.14, 0.24, C.sun, C.sunTop),
    roll
      ? bx(0.365, -0.1, 0.06, 0.012, 0.2, 0.05, C.sunLine, null, 'f')
      : bx(0.19, -0.1, 0.235, 0.16, 0.2, 0.01, C.sunLine),
  ];
}

/**
 * Der müde Kind-Pharao im Sitzen: `nod` 0 oder 1 (nickt ein), `yawn` reckt die Arme und gähnt; `smile` (#234 P11: seine
 * Sonne leuchtet wieder) lächelt er im Schlaf
 */
export function pharaoParts(nod: number, yawn: boolean, smile = false): Part[] {
  return grow(pharao0(nod, yawn, smile), WESEN_SIZE.pharao);
}

function pharao0(nod: number, yawn: boolean, smile: boolean): Part[] {
  const hz = 0.42 - nod * 0.03;
  const arms: Part[] = yawn
    ? [-1, 1].map((s) => bx(-0.03, s * 0.2 - 0.035, 0.42, 0.07, 0.07, 0.3, C.skin))
    : [-1, 1].map((s) => bx(0.06, s * 0.17 - 0.035, 0.12, 0.2, 0.07, 0.07, C.skin));
  return [
    bx(0.02, -0.16, 0, 0.3, 0.32, 0.1, C.kilt, C.kilt, undefined, LINEN), // die Beine vorn
    bx(0.3, -0.15, 0, 0.06, 0.3, 0.06, C.skin), // Füße
    bx(-0.13, -0.16, 0.1, 0.24, 0.32, 0.16, C.kilt, C.kilt, undefined, LINEN),
    bx(-0.12, -0.15, 0.26, 0.22, 0.3, 0.12, C.skin),
    bx(-0.135, -0.165, 0.36, 0.25, 0.33, 0.05, C.nemes, C.stripe), // Kragen
    ...arms,
    bx(-0.11, -0.13, hz, 0.22, 0.26, 0.22, C.skin),
    // Kopftuch in Blau und Sand: oben, Streifen, Seiten bis zur Schulter
    bx(-0.14, -0.16, hz + 0.16, 0.28, 0.32, 0.1, C.nemes, C.stripe),
    bx(-0.141, -0.161, hz + 0.2, 0.282, 0.322, 0.025, C.stripe),
    ...[-1, 1].map((s) => bx(-0.1, s * 0.15 - 0.03, hz - 0.08, 0.12, 0.06, 0.26, C.nemes, C.stripe)),
    ...eyes(0.11, hz + 0.1, 0.06, false),
    ...(yawn
      ? [bx(0.11, -0.035, hz + 0.02, 0.012, 0.07, 0.06, C.mouth, null, 'f')]
      : smile
        ? [
            bx(0.11, -0.035, hz + 0.035, 0.012, 0.07, 0.012, C.mouth, null, 'f'),
            ...[-1, 1].map((k) => bx(0.11, k * 0.04 - 0.006, hz + 0.045, 0.012, 0.012, 0.014, C.mouth, null, 'f')),
          ]
        : [bx(0.11, -0.02, hz + 0.04, 0.012, 0.04, 0.012, C.mouth, null, 'f')]),
  ];
}

/** Der bauchige Krug aus Ton; `tilt` versetzt ihn beim Wackeln seitlich */
export function krugParts(tilt = 0): Part[] {
  return grow(jug(tilt), WESEN_SIZE.krug);
}

function jug(tilt: number): Part[] {
  return [
    bx(-0.12, -0.12 + tilt * 0.5, 0, 0.24, 0.24, 0.06, C.clay),
    bx(-0.17, -0.17 + tilt, 0.06, 0.34, 0.34, 0.24, C.clay, C.clay),
    bx(-0.13, -0.13 + tilt, 0.3, 0.26, 0.26, 0.06, C.clay),
    bx(-0.08, -0.08 + tilt * 1.2, 0.36, 0.16, 0.16, 0.1, C.clay),
    bx(-0.1, -0.1 + tilt * 1.3, 0.46, 0.2, 0.2, 0.04, C.clayDark, C.clayDark),
    bx(0.17, -0.12 + tilt, 0.14, 0.01, 0.24, 0.025, C.clayDark),
  ];
}

/** Ein Korn (Sand, Staub): ein kleiner Würfel */
const GRAIN = (color: string, s = 0.05): readonly Part[] => [[-s / 2, -s / 2, 0, s, s, s, color, color]];

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;
const clamp01 = (p: number) => Math.max(0, Math.min(1, p));
/** Wie weit die Antwort ist (0 … 1), sonst undefined */
const answerOf = (b: BeingShown, kind: WesenArt, state: State, at: RideAt) => {
  if (b.said === undefined) return undefined;
  const p = (state.tick - b.said + at.frac) / WESEN_ARTEN[kind].answer;
  return p >= 0 && p < 1 ? p : undefined;
};

/** Ein Schritt in Richtung `dir` (vorn) und quer (rechts) als Versatz auf der Karte */
const FWD: Readonly<Record<Dir, readonly [number, number]>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const at2 = (b: { x: number; y: number }, dir: Dir, f: number, r: number) => {
  const [fx, fy] = FWD[dir];
  return { x: b.x + fx * f - fy * r, y: b.y + fy * f + fx * r };
};

/**
 * Körper eines Wesens im Bild (Kennung `innen:<wesen>`), dazu Körner und „z“; `beacon`: Es glimmt leise im Dunkel (Mumie,
 * Pharao, die Sonnenkugel des Skarabäus), so ist es von weitem zu sehen (Konzeptseite: „schon von weitem zu sehen“)
 */
const body = (
  id: string,
  key: string,
  x: number,
  y: number,
  z: number,
  dir: Dir,
  parts: readonly Part[],
  foot?: number,
  beacon = false,
): RideBody => ({
  id: `innen:${id}`,
  key: `innen:${key}`,
  x,
  y,
  z,
  dir,
  parts,
  landmark: true, // drinnen gibt es keinen Nebel (#234 P8): Wesen sind immer zu sehen
  ...(foot !== undefined ? { foot } : {}),
  ...(beacon ? { beacon: true as const } : {}),
});

/** Drei „z“ steigen langsam über einem dösenden Wesen auf (bei stillem Bild keine) */
function zs(b: BeingShown, z: number, top: number, at: RideAt, slow: number): RideBody[] {
  if (still(at)) return [];
  return [0, 1, 2].map((i) => {
    const t = (at.now / slow + i / 3 + b.x * 0.137) % 1;
    const p = at2(b, b.plan.dir, -0.05, 0.12 + t * 0.25);
    return body(`${b.plan.id}:z${i}`, 'z', p.x, p.y, z + top + t * 0.55, b.plan.dir, Z_PARTS, 0);
  });
}

/**
 * Sand rieselt einmal je Besuch vor der Nische herab (1,6 s), sechs Körner nacheinander; bei stillem Bild liegen sie
 * diese Zeit als kleines Häufchen am Boden (ein festes Bild, der Ton bleibt)
 */
function trickle(b: BeingShown, z: number, state: State, at: RideAt): RideBody[] {
  if (b.near === undefined) return [];
  const q = (state.tick - b.near + (still(at) ? 0 : at.frac)) / 16;
  if (q < 0 || q >= 1) return [];
  const out: RideBody[] = [];
  if (still(at)) {
    for (let i = 0; i < 3; i++) {
      const s = at2(b, b.plan.dir, 0.45 + (i === 2 ? 0.05 : 0), (i - 1) * 0.05);
      out.push(
        body(`${b.plan.id}:sand${i}`, 'sand', s.x, s.y, z + (i === 2 ? 0.04 : 0), b.plan.dir, GRAIN(C.sand, 0.05), 0),
      );
    }
    return out;
  }
  for (let i = 0; i < 6; i++) {
    const t = clamp01((q - i * 0.1) / 0.5);
    if (t <= 0 || t >= 1) continue;
    const s = at2(b, b.plan.dir, 0.42 + (i % 3) * 0.06, ((i * 37) % 5) * 0.08 - 0.16);
    out.push(body(`${b.plan.id}:sand${i}`, 'sand', s.x, s.y, z + 1.5 * (1 - t), b.plan.dir, GRAIN(C.sand, 0.04), 0));
  }
  return out;
}

/** Die Mumie mit Atem, „z“, Antwort und rieselndem Sand */
function mumie(b: BeingShown, z: number, state: State, at: RideAt): RideBody[] {
  const p = answerOf(b, 'mumie', state, at);
  const quiet = still(at);
  const breath = quiet ? 0 : Math.sin(at.now / 900 + b.x) > 0 ? 1 : 0;
  const sit = p === undefined || p < 0.12 ? 0 : p < 0.2 || p > 0.9 ? 1 : 2;
  const wrap = p === undefined ? 0 : p > 0.9 ? 1 : Math.min(3, Math.floor(p / 0.08)); // am Ende fast wieder aufgewickelt
  const open = p !== undefined && p < 0.85;
  const wobble = p !== undefined && !quiet && p < 0.25 ? (Math.floor(at.now / 90) % 2 ? 0.03 : -0.03) : 0;
  const parts = mumieParts(sit, wrap, open, p === undefined ? breath : 0, wobble);
  const key = `mumie:${sit}:${wrap}:${open ? 1 : 0}:${p === undefined ? breath : 0}:${wobble}`;
  const out = [body(b.plan.id, key, b.x, b.y, z, b.plan.dir, parts, 0.26, true)];
  if (p === undefined) out.push(...zs(b, z, 1.05, at, 2600));
  out.push(...trickle(b, z, state, at));
  return out;
}

/**
 * Wohin der Skarabäus bei seiner Antwort hüpft: quer zur Linie von der Figur zu ihm, auf die Seite, die frei ist (erst
 * rechts, dann links, von der Figur aus gesehen); ist keine frei, hüpft er nur hoch. Versatz auf der Karte je Feld
 */
function aside(b: BeingShown, world: World, state: State): readonly [number, number] {
  const [vx, vy] = [b.x - state.player.x, b.y - state.player.y];
  const [fx, fy] = Math.abs(vx) >= Math.abs(vy) ? [Math.sign(vx) || 1, 0] : [0, Math.sign(vy) || 1];
  const realm = world.realm(Math.round(b.x), Math.round(b.y));
  for (const [sx, sy] of [
    [-fy, fx],
    [fy, -fx],
  ] as const) {
    const [x, y] = [Math.round(b.x) + sx, Math.round(b.y) + sy];
    if (!world.cell(x, y).solid && world.realm(x, y) === realm) return [sx, sy];
  }
  return [0, 0];
}

/** So weit hüpft der Skarabäus bei seiner Antwort zur Seite (Felder) und so hoch (über der Schulter frei zu sehen) */
export const SCARAB_HOP = { aside: 0.65, up: 0.35 } as const;

/**
 * Der Hüpfer der Antwort (`p` 0 … 1, sonst undefined): wie weit zur Seite (`out` 0 … 1) und wie hoch (`hop`). Hin
 * (0 … 0,2), verweilen (gut eine Sekunde), zurück (0,75 … 0,95), hoch nur im Sprung; bei stillem Bild die ganze Antwort
 * lang an der Seite
 */
function hopOf(p: number | undefined, quiet: boolean): { out: number; hop: number } {
  if (p === undefined) return { out: 0, hop: 0 };
  if (quiet) return { out: 1, hop: 0 };
  const out = p < 0.2 ? p / 0.2 : p < 0.75 ? 1 : 1 - clamp01((p - 0.75) / 0.2);
  const leg = p < 0.2 ? p / 0.2 : clamp01((p - 0.75) / 0.2); // dazwischen am Boden (sin 0)
  return { out, hop: Math.sin(Math.PI * leg) * SCARAB_HOP.up };
}

/**
 * Der Skarabäus: rollt von Feld zu Feld (1 s je Feld, `ROLL_SLIDE`), die Kugel dreht ihren Streifen; Antwort: ein Hüpfer
 * zur freien Seite, kurz verweilen, zurück (bei stillem Bild steht er dabei neben seinem Feld)
 */
function skarabaeus(b: BeingShown, world: World, state: State, at: RideAt): RideBody[] {
  const q = still(at) ? 1 : clamp01((state.tick - b.at + at.frac) / ROLL_SLIDE);
  const e = q * q * (3 - 2 * q);
  const x = b.from[0] + (b.x - b.from[0]) * e;
  const y = b.from[1] + (b.y - b.from[1]) * e;
  const moved = b.from[0] !== b.x || b.from[1] !== b.y;
  const dir: Dir = moved ? (b.x > b.from[0] ? 'e' : b.x < b.from[0] ? 'w' : b.y > b.from[1] ? 's' : 'n') : b.plan.dir;
  const p = answerOf(b, 'skarabaeus', state, at);
  const { out, hop } = hopOf(p, still(at));
  const side = out > 0 ? aside(b, world, state) : ([0, 0] as const);
  const e2 = out * out * (3 - 2 * out);
  const turning = (moved && q < 1) || (p !== undefined && p < 0.95);
  const roll = !still(at) && turning ? Math.floor(at.now / 160) % 2 : 0;
  const z = world.cell(Math.round(x), Math.round(y)).h;
  return [
    body(
      b.plan.id,
      `skarabaeus:${roll}`,
      x + side[0] * SCARAB_HOP.aside * e2,
      y + side[1] * SCARAB_HOP.aside * e2,
      z + hop,
      dir,
      skarabaeusParts(roll),
      0.18,
      true,
    ),
  ];
}

/**
 * Der Pharao: nickt ein (langsam, nicht im Takt der Regeln), „z“; Antwort: gähnen. Leuchtet seine Sonne wieder (P11),
 * schläft er mit gesenktem Kopf und lächelt
 */
function pharao(b: BeingShown, z: number, state: State, at: RideAt): RideBody[] {
  const p = answerOf(b, 'pharao', state, at);
  const yawn = p !== undefined && p < 0.7;
  const smile = !yawn && sunLit(state.packs);
  const nod = smile || (!yawn && !still(at) && Math.sin(at.now / 1700) > 0.5) ? 1 : 0;
  const key = `pharao:${nod}:${yawn ? 1 : 0}${smile ? ':s' : ''}`;
  const out = [body(b.plan.id, key, b.x, b.y, z, b.plan.dir, pharaoParts(nod, yawn, smile), 0.3, true)];
  if (p === undefined) out.push(...zs(b, z, 0.95, at, 3400));
  return out;
}

/** Der Krug: wackelt und pufft Staub (Antwort) */
function krug(b: BeingShown, z: number, state: State, at: RideAt): RideBody[] {
  const p = answerOf(b, 'krug', state, at);
  const tilt = p !== undefined && p < 0.6 && !still(at) ? (Math.floor(at.now / 110) % 2 ? 0.025 : -0.025) : 0;
  const out = [body(b.plan.id, `krug:${tilt}`, b.x, b.y, z, b.plan.dir, krugParts(tilt), 0.2)];
  if (p !== undefined && p < 0.6 && !still(at))
    for (let i = 0; i < 4; i++) {
      const t = clamp01(p / 0.6 - i * 0.12);
      const s = at2(b, b.plan.dir, 0.02 + i * 0.03, (i - 1.5) * (0.04 + t * 0.1));
      // bis über den Kopf der Figur (1,2): über der Schulter zu sehen, auch wenn sie vor dem Krug steht
      out.push(
        body(`${b.plan.id}:staub${i}`, 'staub', s.x, s.y, z + 0.68 + t * 1.0, b.plan.dir, GRAIN(C.dust, 0.07), 0),
      );
    }
  return out;
}

/**
 * Die Wesen im Bild (`View2D.bodies`), nur solange die Figur in der Pyramide ist; ohne Innenraum keine. Je Bild gefragt,
 * in 2D und 3D dieselben
 */
export function wesenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('pyramide') || world.realm(state.player.x, state.player.y) !== 'pyramide') return [];
  return beingsShown(PYRAMIDE_WESEN, world, state.packs, state.tick).flatMap((b) => {
    const kind = b.plan.kind as WesenArt;
    const z = world.cell(Math.round(b.x), Math.round(b.y)).h;
    if (kind === 'mumie') return mumie(b, z, state, at);
    if (kind === 'pharao') return pharao(b, z, state, at);
    if (kind === 'krug') return krug(b, z, state, at);
    return skarabaeus(b, world, state, at);
  });
}

/**
 * Die Töne der Wesen (`View2D.score`; Liste „Alle Töne drinnen“ in docs/games/pyramide-innen.md): leise und kurz, nur
 * als Antwort, außer dem Rieseln einmal je Mumie und Besuch. Mumie kichert E5 D5 C5; Skarabäus zirpt A6 G6; der Pharao
 * gähnt G4 hinab zu C4, dann summt er leise C3; der Krug macht „tsss“ (Rauschen um 5,2 kHz); Sand rieselt (Rauschen um
 * 2,8 kHz). Ein anderes Ereignis: undefined
 */
export const WESEN_TOENE: Readonly<Record<WesenArt, readonly Scored[]>> & { rieseln: readonly Scored[] } = {
  mumie: [
    [659.25, 0.08, 'triangle', 0.035, 0.9, 0],
    [587.33, 0.08, 'triangle', 0.032, 0.9, 0.12],
    [523.25, 0.1, 'triangle', 0.028, 0.9, 0.24],
  ],
  skarabaeus: [
    [1760, 0.05, 'sine', 0.03, 1.08, 0],
    [1567.98, 0.05, 'sine', 0.026, 1.08, 0.09],
  ],
  pharao: [
    [392, 0.9, 'sine', 0.05, 0.667, 0],
    [130.81, 0.6, 'sine', 0.025, 1, 0.55],
  ],
  krug: [[5200, 0.45, RAUSCHEN, 0.02, 1, 0]],
  rieseln: [[2800, 0.9, RAUSCHEN, 0.022, 1, 0]],
};

export function wesenScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in WESEN_ARTEN)) return undefined;
  if (e.act === 'nah') return e.who === 'mumie' ? [...WESEN_TOENE.rieseln] : [];
  return [...WESEN_TOENE[e.who as WesenArt]];
}
