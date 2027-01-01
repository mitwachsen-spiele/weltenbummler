// Die Tür zum Biberbau im Bild (#255 X6b), gleich für 2D und 3D – rein, ohne DOM und Three.js: der runde Eingang aus
// Stöcken am Ufer vor der Biberburg, als Körper (`View2D.bodies`, wie die Ofenklappe der Glutküche und das
// Aufzug-Wölkchen). Eigene Form: eine runde, niedrige Kuppel aus Stöcken in drei Brauntönen, kreuz und quer gelegt, oben
// ein Büschel Moos, vorn zum Ufer hin ein runder Eingang.
// - Schlafend: Der Eingang ist mit einem Gitter aus Zweigen zu, dahinter dunkel, kein Gold.
// - Wach (über Schlaf, Tür-Kette #255 K2; Hub-Seite: „Wach liegt davor ein goldener Trittstein, darüber der weiße
//   Stern“): Das Gitter ist fort, im runden Eingang glimmt warmes Bernsteinlicht (nie Gold), davor auf den zwei Feldern
//   vor dem Eingang ein flacher goldener Trittstein (Gold ist Aktion: Hier geht es hinein), darüber der weiße Wach-Stern
//   wie an jeder wachen Tür (mitwachsen-inside-stern.ts).
// - Das Andenken (#255 X6d; Entscheidung vom 24.12.2026: „je Geheimort genau ein kleines bleibendes Zeichen in der Welt,
//   aber kein neues Tier“): Ist die Geschichte drinnen erzählt (`keepsakes`), hängt über dem runden Eingang für immer
//   eine kleine Lichterkette im Bogen, sieben warme Lichter in den kräftigen Farben der Lichterkette im Wohnkessel
//   (Bernstein und Pfirsich aus `BIBERBAU_LICHTER`), schlafend wie wach; nur Bild.
// Den Eingang gibt es seit #327 immer (ohne den Schalter `BIBERBAU_LIVE` verschlossen); das Andenken nur mit dem
// Schalter (`eingangOn`). Wo er sitzt, sagt die Tür, die die Welt gemeldet hat (`World.insides`, ohne Schalter
// `World.doors`; `eingangOf`), nicht ein zweites Rechnen. Stumm: Den Ton der wachen Tür spielt der Kern als Antwort,
// wenn Jonas hineingeht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Biberbau: Tür und Zone 1 (#255 X6b)“ und „Biberbau: Zone 4 und
// die Geschichte (#255 X6d)“)

import { around, placeTor, torKeep, torLage, torShown, type TorLage } from '../../mitwachsen-inside-tor';
import { kroneRoute } from './mitwachsen-gondel';
import type { Point } from '../../../../data/games/mitwachsen';
import { BIBERBAU_LICHTER } from '../../../../data/games/mitwachsen-geheimorte';
import type { Fine, Part } from '../../../../lib/games/front';
import { BACK } from '../../mitwachsen-inside-turn';
import { doorOf } from '../../mitwachsen-inside-tuer';
import { trittParts, wachBodies } from '../../mitwachsen-inside-tuer-look';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { keepsakes } from '../../mitwachsen-stage-door';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { eingangOn, eingangWach, type Eingang } from './mitwachsen-biberbau-tuer';

/** Farben des Eingangs: Stöcke in drei Brauntönen, Moos, das Dunkel dahinter, Bernsteinlicht (kein Gold) */
export const EINGANG_COLORS = {
  stick: '#7a5030',
  stickTop: '#9a6a40',
  stickDark: '#5e3c22',
  stickLight: '#b0804e',
  moss: '#6f9446',
  mossTop: '#88ad58',
  hole: '#2e1e14',
  amber: '#e09a4a',
  amberCore: '#f6c27e',
  twig: '#8a6038',
} as const;
const C = EINGANG_COLORS;
const WOOD: Fine = { skin: 'holz' };
const GLOW: Fine = { halo: true, noShadow: true };

/** Maße der Kuppel (Felder): so breit quer, so tief, so hoch, die Mitte so weit hinter der Reihe des Eingangs */
export const KUPPEL = { wide: 2.1, deep: 1.5, high: 1.25, back: 0.15 } as const;
/** Der runde Eingang vorn: Halbmesser, Höhe seiner Mitte über dem Boden */
export const LOCH = { r: 0.42, z: 0.48 } as const;
/**
 * Der goldene Trittstein vor dem wachen Eingang: so weit vor der Reihe, so breit, so tief, so hoch. Ein eigener Körper auf
 * der Reihe davor: Hinge er an der Kuppel, malte 2D die Reihe davor erst danach und deckte ihn zu
 */
export const TRITTSTEIN = { out: 1.0, wide: 1.3, deep: 0.7, high: 0.07 } as const;
/** Wo der Wach-Stern schwebt: so hoch über dem Boden, ein Stück vor der Kuppel (über dem Eingang) */
export const STERN_AT = { out: 0.9, z: 2.4 } as const;

/** Ein Quader um die Mitte (vorn `f`, rechts `r`), unten `z`, Länge `lf` (vorn–hinten), Breite `wr`, Höhe `h` */
const bx = (
  f: number,
  r: number,
  z: number,
  lf: number,
  wr: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
): Part => [f - lf / 2, r - wr / 2, z, lf, wr, h, color, top ?? color, undefined, fine];

/**
 * Die Kuppel aus Stöcken (vorn heißt hinaus zum Ufer, zur Mitte der Kuppel `KUPPEL.back` dahinter): fünf Lagen, nach
 * oben schmaler, in jeder Lage Stöcke abwechselnd quer und längs (eine feste Reihe, kein Zufall), oben ein Büschel Moos
 */
export function kuppelParts(): Part[] {
  const out: Part[] = [];
  const { wide, deep, high, back } = KUPPEL;
  const layers = 5;
  for (let i = 0; i < layers; i++) {
    const k = 1 - (i / layers) ** 1.6; // rund: unten breit, oben schmal
    const [w, d] = [wide * k, deep * k];
    const z = (high / layers) * i;
    const h = high / layers;
    const tones = [C.stick, C.stickDark, C.stickLight] as const;
    const tone = tones[i % 3]!;
    // der Kern der Lage, dazu je Lage zwei Stöcke quer und einer längs, die ein wenig herausstehen
    out.push(bx(-back, 0, z, d, w, h, tone, C.stickTop, WOOD));
    const sway = i % 2 ? 0.12 : -0.12;
    out.push(bx(-back + d * 0.25, sway, z + h * 0.55, 0.08, w + 0.18, 0.07, C.stickDark, C.stickLight, WOOD));
    out.push(bx(-back - d * 0.25, -sway, z + h * 0.3, 0.08, w + 0.14, 0.07, C.stickLight, C.stickTop, WOOD));
    out.push(bx(-back, sway * 3, z + h * 0.7, d + 0.16, 0.08, 0.07, C.stick, C.stickTop, WOOD));
  }
  // das Büschel Moos obenauf
  out.push(bx(-back - 0.05, 0.15, high, 0.5, 0.6, 0.1, C.moss, C.mossTop));
  out.push(bx(-back + 0.1, -0.2, high - 0.05, 0.3, 0.35, 0.12, C.moss, C.mossTop));
  return out;
}

/**
 * Der runde Eingang vorn an der Kuppel, in sechs Reihen (rund wie die Ofenklappe der Glutküche): schlafend dunkel mit
 * einem Gitter aus Zweigen davor, wach warmes Bernsteinlicht mit einem helleren Kern
 */
export function lochParts(wach: boolean): Part[] {
  const out: Part[] = [];
  const front = -KUPPEL.back + (KUPPEL.deep * (1 - (1 / 5) ** 1.6)) / 2; // die Vorderseite der untersten Lagen
  const rows = 6;
  for (let i = 0; i < rows; i++) {
    const dz = -LOCH.r + ((2 * LOCH.r) / rows) * (i + 0.5);
    const half = Math.sqrt(LOCH.r * LOCH.r - dz * dz);
    const z = LOCH.z + dz - LOCH.r / rows;
    out.push(
      wach
        ? bx(front + 0.02, 0, z, 0.06, 2 * half, (2 * LOCH.r) / rows, C.amber, C.amberCore, GLOW)
        : bx(front + 0.02, 0, z, 0.06, 2 * half, (2 * LOCH.r) / rows, C.hole, C.hole),
    );
  }
  if (wach) out.push(bx(front + 0.05, 0, LOCH.z - 0.15, 0.04, 0.3, 0.3, C.amberCore, C.amberCore, GLOW));
  else {
    // das Gitter aus Zweigen: zwei quer, zwei hoch
    for (const dz of [-0.15, 0.15])
      out.push(bx(front + 0.07, 0, LOCH.z + dz, 0.05, 2 * LOCH.r, 0.05, C.twig, C.stickLight));
    for (const dr of [-0.17, 0.17])
      out.push(bx(front + 0.07, dr, LOCH.z - LOCH.r + 0.04, 0.05, 0.05, 2 * LOCH.r - 0.08, C.twig, C.stickLight));
  }
  return out;
}

/** Die Lichterkette des Andenkens: so viele Lichter im Bogen über dem Eingang, so weit von seiner Mitte, so groß */
export const ANDENKEN_KETTE = { n: 7, r: 0.66, bulb: 0.14 } as const;

/**
 * Die Farben der Lichter draußen: nur die kräftigen der Kette drinnen, Bernstein und Pfirsich im Wechsel (das warme Weiß
 * und das helle Honig sähen im Tageslicht draußen weiß aus)
 */
export const ANDENKEN_FARBEN = [BIBERBAU_LICHTER[0], BIBERBAU_LICHTER[2]] as const;

/** Wo die Vorderseite der Kuppel in der Höhe `z` liegt (vorn heißt hinaus zum Ufer; oben schmaler, wie `kuppelParts`) */
function frontAt(z: number): number {
  const { deep, high, back } = KUPPEL;
  const i = Math.max(0, Math.min(4, Math.floor(z / (high / 5))));
  return -back + (deep * (1 - (i / 5) ** 1.6)) / 2;
}

/**
 * Das Andenken: eine kleine Lichterkette im Bogen über dem runden Eingang, die Lichter in den kräftigen Farben der
 * Lichterkette drinnen (`ANDENKEN_FARBEN`, im Wechsel), jedes mit hellem Kern, dazwischen die dunkle Schnur; dicht vor der
 * Kuppel
 */
export function andenkenParts(): Part[] {
  const { n, r: R, bulb } = ANDENKEN_KETTE;
  const out: Part[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.05 + (0.9 * i) / (n - 1)); // von rechts unten über oben nach links unten
    const r = R * Math.cos(a);
    const z = LOCH.z + R * Math.sin(a);
    const f = frontAt(z) + 0.05;
    const color = ANDENKEN_FARBEN[i % ANDENKEN_FARBEN.length]!;
    out.push(bx(f, r, z - bulb / 2, bulb, bulb, bulb, color, color, GLOW));
    out.push(bx(f + bulb / 2, r, z - bulb * 0.1, 0.02, bulb * 0.3, bulb * 0.3, '#fffaf0', '#fffaf0', GLOW));
    if (i < n - 1) {
      // die Schnur zum nächsten Licht: ein kurzes Stück dazwischen, ein wenig tiefer
      const a2 = Math.PI * (0.05 + (0.9 * (i + 0.5)) / (n - 1));
      const [r2, z2] = [R * Math.cos(a2), LOCH.z + R * Math.sin(a2)];
      out.push(bx(frontAt(z2) + 0.02, r2, z2 - 0.03, 0.03, 0.18, 0.03, EINGANG_COLORS.stickDark));
    }
  }
  return out;
}

/**
 * Der goldene Trittstein vor dem wachen Eingang: flach auf den zwei Feldern davor (Gold ist Aktion: hier hinein; neutral
 * `trittParts` in mitwachsen-inside-tuer-look.ts, seit #255 X7b für jede Tür)
 */
export const trittsteinParts = (): Part[] => trittParts(TRITTSTEIN);

/**
 * Das große Damm-Tor (#355, Vater 31.12.2026: „ein großes Damm-Tor am Biberteich“, so groß wie die Pyramide): Über dem
 * runden Eingang steht die große Biberburg auf zwei Pfählen aus Stämmen (`pfahl`), die mit einem Querbalken das Tor
 * bilden; darauf ein Damm aus liegenden Stämmen (`damm`) und die Kuppel aus Stöcken (`burg`, Lagen nach oben schmaler,
 * kreuz und quer), obenauf Moos und ein paar Stöcke, die herausragen. Unten steht es nur auf den Feldern des Eingangs
 * (`fitTor`), die Burg liegt über Kopfhöhe: Man geht unter ihr hindurch. Im Rahmen der Tür (vorn zum Ufer)
 */
export const DAMMTOR = {
  pfahl: { innen: 0.72, dick: 0.28, hoch: 3.6 },
  balken: { z: 3.0, h: 0.55, halb: 1.45 },
  damm: { z: 3.55, h: 0.75, halb: 3.8, tief: 4.3 },
  burg: { z: 4.3, halb: 3.5, tief: 4.0, hoch: 4.6, lagen: 6 },
  spitze: 10.1,
} as const;

const TOR_WOOD: Fine = { skin: 'holz', noShadow: true };
const TOR_PLAIN: Fine = { noShadow: true };

/** Das Damm-Tor im Rahmen der Tür (f nach vorn zum Ufer, r rechts vom Blick des Tors, z über dem Boden) */
export function dammtorParts(): Part[] {
  const { pfahl, balken, damm, burg, spitze } = DAMMTOR;
  const p = (
    f: number,
    r: number,
    z: number,
    d: number,
    w: number,
    h: number,
    c: string,
    t?: string,
    fine = TOR_WOOD,
  ): Part => [f, r, z, d, w, h, c, t ?? c, undefined, fine];
  const out: Part[] = [];
  // zwei Pfähle aus Stämmen rechts und links des Eingangs, mit zwei Bändern aus hellen Zweigen
  for (const r0 of [-pfahl.innen - pfahl.dick, pfahl.innen]) {
    out.push(p(-0.35, r0, 0, 0.6, pfahl.dick, pfahl.hoch, C.stickDark, C.stickTop));
    for (const z of [1.1, 2.3])
      out.push(p(-0.38, r0 - 0.03, z, 0.66, pfahl.dick + 0.06, 0.12, C.stickLight, C.stickTop));
  }
  // der Querbalken über dem Eingang
  out.push(p(-0.4, -balken.halb, balken.z, 0.7, 2 * balken.halb, balken.h, C.stick, C.stickTop));
  // der Damm: drei liegende Stämme vorn, dahinter Schlamm und Stöcke
  const back = 0.45 - damm.tief;
  out.push(p(back, -damm.halb + 0.2, damm.z, damm.tief - 0.1, 2 * damm.halb - 0.4, damm.h, C.stickDark, C.stick));
  for (let k = 0; k < 3; k++) {
    const z = damm.z + k * (damm.h / 3);
    const half = damm.halb - (k % 2) * 0.25;
    out.push(p(0.2, -half, z, 0.25, 2 * half, damm.h / 3 - 0.02, [C.stick, C.stickLight, C.stickDark][k]!, C.stickTop));
  }
  // die Burg: Lagen aus Stöcken, nach oben schmaler (rund), in jeder Lage Stöcke quer und längs, die herausstehen
  const cf = 0.3 - burg.tief / 2; // Mitte der Burg (vorn, hinten)
  const h = burg.hoch / burg.lagen;
  for (let i = 0; i < burg.lagen; i++) {
    const k = 1 - (i / burg.lagen) ** 1.6;
    const [w, d] = [2 * burg.halb * k, burg.tief * k];
    const z = burg.z + h * i;
    const tone = [C.stick, C.stickDark, C.stickLight][i % 3]!;
    out.push(p(cf - d / 2, -w / 2, z, d, w, h, tone, C.stickTop));
    const sway = i % 2 ? 0.3 : -0.3;
    out.push(p(cf + d * 0.2, -w / 2 - 0.3 + sway, z + h * 0.5, 0.16, w + 0.6, 0.14, C.stickDark, C.stickLight));
    out.push(p(cf - d / 2 - 0.25, sway * 2 - 0.08, z + h * 0.3, d + 0.5, 0.16, 0.14, C.stickLight, C.stickTop));
  }
  // obenauf Moos und Stöcke, die schräg herausragen (gestuft), bis zur Spitze
  const top = burg.z + burg.hoch;
  out.push(p(cf - 0.6, -0.8, top, 1.2, 1.6, 0.22, C.moss, C.mossTop, TOR_PLAIN));
  for (const [r, hh] of [
    [-1.3, spitze - top - 1.2],
    [-0.35, spitze - top],
    [0.7, spitze - top - 0.6],
    [1.5, spitze - top - 1.6],
  ] as const) {
    out.push(p(cf - 0.1, r, top, 0.18, 0.18, hh * 0.6, C.stickDark, C.stickTop));
    out.push(p(cf - 0.1, r + (r < 0 ? -0.15 : 0.15), top + hh * 0.6, 0.18, 0.18, hh * 0.4, C.stick, C.stickTop));
  }
  // Moosbüschel am Damm
  for (const r of [-3.2, -1.9, 2.1, 3.1])
    out.push(p(0.35, r, damm.z + damm.h - 0.05, 0.2, 0.5, 0.18, C.moss, C.mossTop, TOR_PLAIN));
  return out;
}

/**
 * Das Damm-Tor unten auf den Platz zugeschnitten (#355): unten steht es nur auf den zwei Feldern des Eingangs (und auf
 * festen Feldern ohne Weg und Tierplatz daneben), nie am Ufer, im Teich oder auf dem Damm der Damm-Aufgabe (`torFree`)
 */
export function dammtorOf(world: World, e: Eingang, l: TorLage): Part[] {
  // die Eichelgondel fährt hoch über den Wipfeln: ihre Runde samt Seil bleibt in jeder Höhe frei (#355 Review)
  const gondel = around(kroneRoute(world)?.path ?? []);
  return placeTor(world, 'wald', l, e.gate, dammtorParts(), (c) => !c.deco, gondel);
}

/**
 * Der Eingang einer Welt, wie sie ihn gemeldet hat: die Tür des Biberbaus (`World.insides`), Blick hinein gegen
 * `outward`; ohne Tür (Schalter aus, Paket noch nicht da) undefined. Eine Quelle für Bau, Regeln und Bild
 */
export const eingangOf = (world: Pick<World, 'insides' | 'doors'>): Eingang | undefined => doorOf(world, 'biberbau');

/**
 * Der Eingang je Bild: schlafend oder wach, wach dazu Trittstein und Wach-Stern, nach der Geschichte das Andenken (das
 * nur mit `BIBERBAU_LIVE`; ohne ihn bleibt der Eingang verschlossen, #327)
 */
export function eingangBodies(state: State, world: World, at: RideAt): RideBody[] {
  const e = eingangOf(world);
  if (!e) return [];
  const wach = eingangWach(state.packs, state.age);
  const keep = eingangOn() && keepsakes(state.packs).includes('biberbau');
  const face = BACK[e.inward]; // der Eingang schaut hinaus zum Ufer
  const [g0, g1] = e.gate as [Point, Point];
  const mid: [number, number] = [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2];
  const z = world.cell(...g0).h;
  const kuppel: RideBody = {
    id: 'wald:biberbau',
    key: `wald:biberbau:${wach}:${keep}`,
    x: mid[0],
    y: mid[1],
    z,
    dir: face,
    parts: [...kuppelParts(), ...lochParts(wach), ...(keep ? andenkenParts() : [])],
    foot: 0,
    fixed: true,
    landmark: true,
  };
  const l = torLage(e.gate, e.inward, z);
  const vorfeld = world.doors?.get('biberbau')?.vorfeld ?? e.porch;
  const tor = torShown(
    world,
    'wald:dammtor',
    'tor',
    l,
    () => dammtorOf(world, e, l),
    at,
    [state.player.x, state.player.y],
    wach ? [] : vorfeld,
    () => torKeep(world, l),
  );
  if (!wach) return [kuppel, ...tor];
  // Trittstein und Wach-Stern wie an jeder wachen Tür (neutral seit #255 X7b)
  const [p0] = e.porch as [Point];
  const front = world.cell(...p0).h;
  return [
    kuppel,
    ...wachBodies('wald:biberbau', mid, face, z, front, { tritt: TRITTSTEIN, stern: STERN_AT }, at),
    ...tor,
  ];
}
