// Tag, Abend und Nacht des Pilzwalds im Bild (#298 PZ12), gleich für 2D und 3D (Körper am Haken `View2D.bodies`) – rein,
// ohne DOM und Three.js. Wo und wann sagt mitwachsen-pilze-licht.ts.
// - Morgen: flache, durchscheinende Schleier aus hellem lila Dunst über dem Moos; Tau glitzert als winzige weiße
//   Glanzpunkte auf den Hüten (mit weichem Schein), jeder in seiner eigenen Zeit; nach dem Nieselregen ebenso.
// - Nieselregen: feine helle Tropfen fallen um die Figur, nie unter einen großen Hut (der Unterstand bleibt trocken).
// - Abend und Nacht: auf jedem großen Hut flache Leuchtflecken in Blau oder Lila mit weichem Schein (`halo`, wie die
//   Laterne im Zelt der Wüste), die mit dem Glimmen wachsen; nachts ganz. Keine Punktlichter.
// - Nacht: ein paar Sporen schweben langsam auf, blass lila mit weichem Schein.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ keine Tropfen und keine Sporen, der Tau glitzert nicht (er liegt
// ruhig), der Dunst zieht nicht; das Leuchten bleibt. Alles stumm. Kein Rot, kein Aktionsgold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, PZ12)

import type { Part } from '../../../../lib/games/front';
import { PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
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
  type Hut,
} from './mitwachsen-pilze-licht';

const L = PILZE_COLORS.licht;

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/** Ein flacher Fleck, der leuchtet (Seite `s` Felder, höchstens so groß, dass er einen Schein bekommt) */
const fleck = (s: number, color: string): Part => [
  -s / 2,
  -s / 2,
  0,
  s,
  s,
  0.03,
  color,
  color,
  undefined,
  { plain: true, noShadow: true, halo: true },
];

/** Größte Seite eines Leuchtflecks (Felder; der Schein reicht das 1,5-Fache) */
export const FLECK = 0.5;

/**
 * Wo auf Hut `h` seine Leuchtflecken liegen (Versatz zur Mitte, Felder): drei quer über einen Riesenpilz, fünf über den
 * Schirmpilz, sechs im Kreis über den Hut des Weltenpilzes (zwischen seinen acht Flecken der Welten), einer mitten auf
 * einem Ort (Hüpfhut, Spitze des Glockenpilzes)
 */
export function fleckenOf(h: Hut): readonly (readonly [number, number])[] {
  if (h.ort) return [[0, 0]];
  if (h.id === 'weltenpilz')
    return Array.from({ length: 6 }, (_, k) => {
      const a = (k / 6) * 2 * Math.PI;
      return [Math.cos(a) * h.half * 0.85, Math.sin(a) * h.half * 0.85] as const;
    });
  const n = h.id === 'schirm' ? 5 : 3;
  return Array.from({ length: n }, (_, k) => [(k / (n - 1) - 0.5) * h.half * 1.2, 0] as const);
}

/** Leuchtflecken auf den großen Hüten um die Figur, so hell, wie sie gerade glimmen (Abend) oder leuchten (Nacht) */
function glowBodies(world: World, s: State, at: RideAt): RideBody[] {
  const eve = at.evening ?? 0;
  const night = at.night ?? 0;
  if (eve <= 0 && night <= 0) return [];
  const { x: px, y: py } = s.player;
  const out: RideBody[] = [];
  for (const h of huete(world)) {
    if (Math.max(Math.abs(h.x - px), Math.abs(h.y - py)) > LICHT.reach + h.half) continue;
    const level = Math.round(glimm(h, eve, night) * 10) / 10; // in Stufen: Das Modell gilt je Schlüssel
    if (level <= 0) continue;
    const size = h.ort ?? FLECK;
    const parts = [fleck(size * (0.4 + 0.6 * level), h.color)];
    fleckenOf(h).forEach(([dx, dy], k) =>
      out.push({
        id: `pilze:glimm:${h.id}:${k}`,
        key: `pilze:glimm:${h.color}:${size}:${level}`,
        x: h.x + dx,
        y: h.y + dy,
        z: h.z + 0.01,
        dir: 's',
        parts,
        foot: 0,
        glow: true,
        fixed: true, // gehört zum Hut: macht ihn nicht durchsichtig
      }),
    );
  }
  return out;
}

/** Ein Glanzpunkt des Taus: winzig, weiß, mit kleinem Schein */
const tauPart = (s: number): Part => [-s / 2, -s / 2, 0, s, s, s, L.tau, L.tau, undefined, { plain: true, halo: true }];

/** Tau auf den Hüten um die Figur (am Morgen und nach dem Nieselregen): höchstens `LICHT.glints` Glanzpunkte */
function tauBodies(world: World, s: State, tau: number, at: RideAt): RideBody[] {
  if (tau <= 0.05) return [];
  const { x: px, y: py } = s.player;
  const out: RideBody[] = [];
  const near = huete(world)
    .filter((h) => !h.ort && Math.max(Math.abs(h.x - px), Math.abs(h.y - py)) <= LICHT.dew + h.half)
    .sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py));
  for (const h of near)
    for (let k = 0; k < LICHT.perHat && out.length < Math.round(LICHT.glints * tau); k++) {
      const g = glintOf(h, k, at.now, still(at));
      const shine = Math.round(g.shine * 4) / 4; // in Stufen: Das Modell gilt je Schlüssel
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
      });
    }
  return out;
}

/** Ein Schleier des Morgendunsts: flach, breit, zur Seite schmaler (durchscheinend) */
const DUNST: readonly Part[] = [
  [-0.45, -0.7, 0.04, 0.9, 1.4, 0.012, L.dunst, L.dunst],
  [-0.3, -1.1, 0.05, 0.6, 0.45, 0.012, L.dunst, L.dunst],
  [-0.3, 0.65, 0.05, 0.6, 0.45, 0.012, L.dunst, L.dunst],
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
    });
  }
  return out;
}

/** Eine Spore: winzig, blass lila, mit weichem Schein */
const sporePart = (s: number): Part => [
  -s / 2,
  -s / 2,
  0,
  s,
  s,
  s,
  L.spore,
  L.spore,
  undefined,
  { plain: true, halo: true },
];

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
