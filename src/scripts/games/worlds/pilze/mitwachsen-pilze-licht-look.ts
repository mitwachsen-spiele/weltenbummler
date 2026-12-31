// Tag, Abend und Nacht des Pilzwalds im Bild (#298 PZ12), gleich für 2D und 3D (Körper am Haken `View2D.bodies`) – rein,
// ohne DOM und Three.js. Wo und wann sagt mitwachsen-pilze-licht.ts.
// - Morgen: flache, durchscheinende Schleier aus hellem lila Dunst über dem Moos, aus kleinen Stücken, zum Rand hin
//   blasser; Tau glitzert als winzige weiße Glanzpunkte auf den Lagen der Hüte, jeder blitzt ab und zu weich auf, mit
//   langen, verschieden langen Pausen (kein Takt); nach dem Nieselregen ebenso.
// - Nieselregen: feine helle Tropfen fallen um die Figur, nie unter einen großen Hut (der Unterstand bleibt trocken).
// - Abend und Nacht: auf jedem großen Hut flache Leuchtflecken in Blau oder Lila mit weichem Schein (`halo`, wie die
//   Laterne im Zelt der Wüste), die mit dem Glimmen wachsen; nachts ganz. Mitten in jedem ein heller Kern (Review PZ14:
//   sonst stach Blau auf der hellblauen und Lila auf der orangen Kuppe kaum ab). Jeder liegt auf der Lage des Huts unter ihm
//   (`surfaceOf`). Einen Schein bekommen nur die Flecken der nächsten Hüte (`GLOW_HALOS`). Keine Punktlichter.
// - Nacht: ein paar Sporen schweben langsam auf, blass lila (ohne Schein).
// Nichts davon wirft in 3D einen Schatten (`shadowless`): Licht, Dunst und Tropfen sind keine Dinge.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ keine Tropfen und keine Sporen, der Tau glitzert nicht (er liegt
// ruhig), der Dunst zieht nicht; das Leuchten bleibt. Alles stumm. Kein Rot, kein Aktionsgold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, PZ12)

import type { Part } from '../../../../lib/games/front';
import { PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { wideRow } from '../../mitwachsen-crowns';
import { riesenWide } from './mitwachsen-pilze-riesen-look';
import {
  LICHT,
  dry,
  dunstAt,
  glimm,
  glintOf,
  huete,
  inPilze,
  nieselAt,
  openMoss,
  pilzSky,
  sporeAt,
  surfaceOf,
  type Hut,
} from './mitwachsen-pilze-licht';

const L = PILZE_COLORS.licht;

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/**
 * Ein flacher Fleck, der leuchtet (Seite `s` Felder, höchstens so groß, dass er einen Schein bekommt); ohne `halo` nur
 * der Fleck (weit weg von der Figur, `GLOW_HALOS`)
 */
const fleck = (s: number, color: string, halo: boolean): Part => [
  -s / 2,
  -s / 2,
  0,
  s,
  s,
  0.03,
  color,
  color,
  undefined,
  halo ? { plain: true, noShadow: true, halo: true } : { plain: true, noShadow: true },
];

/** So groß ist der helle Kern mitten im Leuchtfleck (Anteil seiner Seite, Review PZ14) */
export const KERN = 0.45;
/** Heller Kern in der Farbe des Flecks: liegt knapp über ihm, ohne eigenen Schein */
const kern = (s: number, color: string): Part => {
  const k = s * KERN;
  const c = color === L.blau ? L.kernBlau : L.kernLila;
  return [-k / 2, -k / 2, 0.005, k, k, 0.03, c, c, undefined, { plain: true, noShadow: true }];
};

/** Größte Seite eines Leuchtflecks (Felder; der Schein reicht das 1,5-Fache) */
export const FLECK = 0.5;

/**
 * Höchstens so viele Leuchtflecken bekommen einen weichen Schein: die der Hüte, die der Figur am nächsten stehen (ganze
 * Hüte). Weiter weg leuchtet nur der Fleck. So bleibt unter `HALO_LIMIT` (64) Platz für die übrigen Scheine (Haus von
 * Schnirkel, Orte, Laternen), und kein Hut am Rand verliert seinen Schein mal hier, mal da (Review PZ12)
 */
export const GLOW_HALOS = 36;

/**
 * Wo auf Hut `h` seine Leuchtflecken liegen (Versatz zur Mitte, Felder) und wie groß jeder höchstens ist: auf einem
 * Riesenpilz einer mitten auf der Kuppe und zwei kleinere links und rechts auf der mittleren Lage, in ihrem Streifen,
 * den die Kuppe nicht deckt (neben den Tupfen der roten Hüte); fünf quer über den Schirmpilz, je auf seiner Lage; sechs
 * im Kreis auf dem ebenen Hut des Weltenpilzes (zwischen seinen acht Flecken der Welten, außen um die Kuppe); einer
 * mitten auf einem Ort (Hüpfhut, Spitze des Glockenpilzes). Jeder liegt ganz auf einer Lage (Test), die Höhe sagt
 * `surfaceOf`
 */
export function fleckenOf(h: Hut): readonly (readonly [number, number, number])[] {
  if (h.ort) return [[0, 0, h.ort]];
  if (h.id === 'weltenpilz')
    return Array.from({ length: 6 }, (_, k) => {
      const a = (k / 6) * 2 * Math.PI;
      return [Math.cos(a) * h.half * 0.85, Math.sin(a) * h.half * 0.85, FLECK] as const;
    });
  if (h.id === 'schirm') return SCHIRM_FLECKEN.map(([u, v, s]) => [u, v, s] as const);
  const side = Math.min(FLECK, 0.24 * h.half);
  return [
    [0, 0, FLECK],
    [0.62 * h.half, 0.1 * h.half, side],
    [-0.62 * h.half, -0.1 * h.half, side],
  ];
}

/**
 * Leuchtflecken auf dem Schirmpilz (Versatz zur Mitte des Unterstands, Felder; Seite): zwei auf dem Buckel oben, je einer
 * links und rechts auf der mittleren Lage, einer vorn über dem Bett auf der mittleren Lage
 */
const SCHIRM_FLECKEN = [
  [-0.6, 0, FLECK],
  [0.6, 0, FLECK],
  [-2.1, 0, 0.4],
  [2.1, 0, 0.4],
  [0, 1.9, 0.4],
] as const;

/**
 * Höhe, auf der ein Leuchtfleck mit Seite `most` bei (dx, dy) auf Hut `h` liegt: die höchste Stelle der Lage unter seiner
 * Mitte und seinen Ecken (ein Tupfen oder ein Fleck der Welten darunter verschwindet nicht in ihm); null, wenn eine
 * Stelle neben dem Hut liegt
 */
function flaecheOf(world: World, h: Hut, dx: number, dy: number, most: number): number | null {
  const r = (most / 2) * 0.98;
  let top = -Infinity;
  for (const [u, v] of [
    [0, 0],
    [-r, -r],
    [r, -r],
    [-r, r],
    [r, r],
  ] as const) {
    const z = surfaceOf(world, h, dx + u, dy + v);
    if (z === null) return null;
    top = Math.max(top, z);
  }
  return top;
}

/**
 * Reihe, in der 2D etwas oben auf Hut `h` zeichnet (`RideBody.row`): beim Riesenpilz die Reihe der Vorderkante seines
 * Huts, denn dort malt 2D den Hut als großes Ding; vorher lagen Leuchtflecken und Tau in der Reihe ihres Felds darunter,
 * und der Hut malte sie zu (Review PZ14). Schirmpilz, Weltenpilz und Orte zeichnet 2D je Feld: keine eigene Reihe
 */
export function rowOn(world: World, h: Hut): number | undefined {
  if (!h.stiel) return undefined;
  const boxes = riesenWide(world, ...h.stiel);
  return boxes ? wideRow(h.stiel[1], boxes) : undefined;
}

/** Leuchtflecken auf den großen Hüten um die Figur, so hell, wie sie gerade glimmen (Abend) oder leuchten (Nacht) */
function glowBodies(world: World, s: State, at: RideAt): RideBody[] {
  const eve = at.evening ?? 0;
  const night = at.night ?? 0;
  if (eve <= 0 && night <= 0) return [];
  const { x: px, y: py } = s.player;
  const away = (h: Hut) => Math.hypot(h.x - px, h.y - py);
  const lit = huete(world)
    .filter((h) => Math.max(Math.abs(h.x - px), Math.abs(h.y - py)) <= LICHT.reach + h.half)
    .map((h) => ({ h, level: Math.round(glimm(h, eve, night) * 10) / 10 })) // in Stufen: Das Modell gilt je Schlüssel
    .filter((e) => e.level > 0)
    .sort((a, b) => away(a.h) - away(b.h) || (a.h.id < b.h.id ? -1 : 1));
  const out: RideBody[] = [];
  let halos = 0;
  for (const { h, level } of lit) {
    const spots = fleckenOf(h);
    const halo = halos + spots.length <= GLOW_HALOS;
    if (halo) halos += spots.length;
    spots.forEach(([dx, dy, most], k) => {
      const z = flaecheOf(world, h, dx, dy, most);
      if (z === null) return;
      const row = rowOn(world, h);
      out.push({
        id: `pilze:glimm:${h.id}:${k}`,
        key: `pilze:glimm:${h.color}:${most}:${level}:${halo ? 1 : 0}`,
        x: h.x + dx,
        y: h.y + dy,
        z: z + 0.01,
        dir: 's',
        parts: [fleck(most * (0.4 + 0.6 * level), h.color, halo), kern(most * (0.4 + 0.6 * level), h.color)],
        foot: 0,
        glow: true,
        fixed: true, // gehört zum Hut: macht ihn nicht durchsichtig
        shadowless: true, // Licht wirft keinen Schatten
        ...(row !== undefined && { row }),
      });
    });
  }
  return out;
}

/** Ein Glanzpunkt des Taus: winzig, weiß (ohne Schein: so klein, dass er keinen braucht, Review PZ12) */
const tauPart = (s: number): Part => [-s / 2, -s / 2, 0, s, s, s, L.tau, L.tau, undefined, { plain: true }];

/** Tau auf den Hüten um die Figur (am Morgen und nach dem Nieselregen): höchstens `LICHT.glints` Glanzpunkte */
function tauBodies(world: World, s: State, tau: number, at: RideAt): RideBody[] {
  if (tau <= 0.05) return [];
  const { x: px, y: py } = s.player;
  const out: RideBody[] = [];
  const near = huete(world)
    .filter((h) => !h.ort && Math.max(Math.abs(h.x - px), Math.abs(h.y - py)) <= LICHT.dew + h.half)
    .sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py));
  const most = Math.round(LICHT.glints * tau);
  for (const h of near)
    for (let k = 0; k < LICHT.perHat && out.length < most; k++) {
      const g = glintOf(world, h, k, at.now, still(at));
      if (!g) continue;
      const shine = Math.round(g.shine * 8) / 8; // in feinen Stufen: Das Modell gilt je Schlüssel
      const row = rowOn(world, h);
      out.push({
        id: `pilze:tau:${h.id}:${k}`,
        key: `pilze:tau:${shine}`,
        x: g.x,
        y: g.y,
        z: g.z + 0.02,
        dir: 's',
        parts: [tauPart(0.07 * shine)],
        foot: 0,
        fixed: true,
        shadowless: true,
        ...(row !== undefined && { row }),
      });
    }
  return out;
}

/**
 * Ein Schleier des Morgendunsts (Teile: vorn, rechts): flach und quer breit wie ein Streifen, aus kleinen Stücken ohne Überlappung, innen etwas
 * dichter (`dunst`), zum Rand hin in ungleichen Stufen blasser (`dunstRand`), so wirkt er weich und nicht wie eine Platte
 * oder ein Kreuz (Review PZ12)
 */
const DUNST: readonly Part[] = [
  [-0.2, -0.45, 0.04, 0.4, 0.9, 0.01, L.dunst, L.dunst],
  [-0.12, -0.7, 0.04, 0.3, 0.25, 0.01, L.dunstRand, L.dunstRand],
  [-0.14, 0.45, 0.04, 0.26, 0.3, 0.01, L.dunstRand, L.dunstRand],
  [-0.35, -0.3, 0.04, 0.15, 0.55, 0.01, L.dunstRand, L.dunstRand],
  [0.2, -0.15, 0.04, 0.15, 0.5, 0.01, L.dunstRand, L.dunstRand],
];

/** Lila Dunst am Morgen: flache Schleier über offenem Moos um die Figur, so viele, wie der Morgen noch dauert */
function dunstBodies(world: World, s: State, dunst: number, at: RideAt): RideBody[] {
  if (dunst <= 0.05) return [];
  const out: RideBody[] = [];
  for (let i = 0; i < Math.round(LICHT.veils * dunst); i++) {
    const d = dunstAt(i, at.now, s.player.x, s.player.y, still(at));
    const [cx, cy] = [Math.round(d.x), Math.round(d.y)];
    if (!openMoss(world, cx, cy) || world.cell(cx, cy).deco) continue;
    out.push({
      id: `pilze:dunst:${i}`,
      key: 'pilze:dunst',
      x: d.x,
      y: d.y,
      z: world.cell(cx, cy).h,
      dir: 's',
      parts: DUNST,
      foot: 0,
      sheer: true,
      shadowless: true,
    });
  }
  return out;
}

/** Ein Tropfen des Nieselregens: fein, hell, oben heller */
const TROPFEN: readonly Part[] = [[-0.025, -0.025, 0, 0.05, 0.05, 0.22, L.tropfen[0], L.tropfen[1]]];

/** Tropfen im Nieselregen um die Figur; nie unter einem großen Hut; keine bei reduzierter Bewegung */
function nieselBodies(world: World, s: State, niesel: number, at: RideAt): RideBody[] {
  if (niesel <= 0 || still(at)) return [];
  const [px, py] = [Math.round(s.player.x), Math.round(s.player.y)];
  const out: RideBody[] = [];
  for (let i = 0; i < Math.round(LICHT.drops * niesel); i++) {
    const { x, y, fall } = nieselAt(i, at.now, px, py);
    if (!openMoss(world, x, y) || dry(world, x, y)) continue;
    out.push({
      id: `pilze:niesel:${i}`,
      key: 'pilze:niesel',
      x,
      y,
      z: world.cell(x, y).h + fall,
      dir: 's',
      parts: TROPFEN,
      foot: 0,
      aloft: true,
      shadowless: true,
    });
  }
  return out;
}

/** Eine Spore: winzig, blass lila (ohne Schein: Sie wandern und gingen sonst um die Scheine der Hüte, Review PZ12) */
const sporePart = (s: number): Part => [-s / 2, -s / 2, 0, s, s, s, L.spore, L.spore, undefined, { plain: true }];

/** Sporen in der Nacht: ein paar schweben langsam um die Figur auf; keine bei reduzierter Bewegung */
function sporeBodies(world: World, s: State, at: RideAt): RideBody[] {
  const night = at.night ?? 0;
  if (night <= 0.3 || still(at)) return [];
  const out: RideBody[] = [];
  for (let i = 0; i < LICHT.spores; i++) {
    const p = sporeAt(i, at.now, s.player.x, s.player.y);
    const [cx, cy] = [Math.round(p.x), Math.round(p.y)];
    const fade = Math.round(p.fade * 3) / 3; // in Stufen: Das Modell gilt je Schlüssel
    if (fade <= 0 || world.realm(cx, cy) !== 'pilze') continue;
    out.push({
      id: `pilze:spore:${i}`,
      key: `pilze:spore:${fade}`,
      x: p.x,
      y: p.y,
      z: world.cell(cx, cy).h + p.lift,
      dir: 's',
      parts: [sporePart(0.06 * fade)],
      foot: 0,
      aloft: true,
      shadowless: true,
    });
  }
  return out;
}

/**
 * Körper je Bild im Pilzwald: Dunst und Tau am Morgen, Tropfen im Nieselregen, Leuchten der Hüte am Abend und in der
 * Nacht, Sporen in der Nacht. Außerhalb des Pilzwalds nichts
 */
export function lichtBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (!inPilze(world, state)) return [];
  const sky = pilzSky(world, state, at.evening ?? 0, at.night ?? 0);
  if (!sky) return [];
  return [
    ...dunstBodies(world, state, sky.dunst, at),
    ...tauBodies(world, state, sky.tau, at),
    ...nieselBodies(world, state, sky.niesel, at),
    ...glowBodies(world, state, at),
    ...sporeBodies(world, state, at),
  ];
}
