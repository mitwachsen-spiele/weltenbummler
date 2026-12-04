// Modell von Glitzi, dem Glitzerdrachen, nur im Welt-Paket der Wolkenwelt (Teile wie in `front.ts`: vorn, rechts,
// unten, Länge, Breite, Höhe, Farbe, oben). Nach dem Plan docs/games/wolkenwelt.md (Teil E): rund und pastellig, etwa
// 1,3-mal so groß wie die Figur, runder Körper in Mint, Bauch in Vanille mit drei Sternen, große Augen mit Lichtpunkt,
// rosa Wangen, keine Zähne, zwei runde Hornknubbel, rosa Flügel an den Seiten, sechs runde Regenbogenknubbel statt
// Zacken, kurzer Schwanz aus drei kleiner werdenden Quadern mit Glitzerbausch, vier Stummelbeine und auf dem Rücken die
// Sattelmulde aus Wolkenbausch mit Lehne und zwei Griffen. Aktionsgold nur am Sattel (Saum und Griffe: „hier kannst du
// etwas tun“), Leuchten (`halo`) nur an den kompakten Sternen und am Glitzerbausch in Hellgelb. Die Grundform
// `DRACHE_MODEL` ist der Umriss von „Noch nicht“ (`WorldPack.outlines`), fein ist `DRACHE_FINE`.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi)

import { eyes, type Part } from '../../../../lib/games/front';
import { ACTION_GOLD, LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { RAINBOW_SOFT } from '../../mitwachsen-wolken';

const MINT = '#8fe0c4';
const MINT_TOP = '#a6ead2';
const VANILLA = '#ffe9a8';
const STAR = '#fff6c2';
const PINK = '#f6c1d1';
const CHEEK = '#f7a8c4';
const EYE = '#2b3a52';
const SADDLE = '#ffffff';
/** Aktionsgold am Sattel (wie `--gold`): hier steigt das Kind auf */
export const SADDLE_GOLD = ACTION_GOLD;

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Grundform: Glitzi steht (vorn ist +x) */
export const DRACHE_MODEL: readonly Part[] = [
  ...both([0.12, -0.21, 0, 0.12, 0.1, 0.12, MINT]), // vier Stummelbeine
  ...both([-0.22, -0.21, 0, 0.12, 0.1, 0.12, MINT]),
  [-0.32, -0.25, 0.1, 0.62, 0.5, 0.42, MINT, MINT_TOP], // runder Körper
  [0.3, -0.17, 0.14, 0.03, 0.34, 0.3, VANILLA], // Bauch
  [0.2, -0.2, 0.5, 0.36, 0.4, 0.34, MINT, MINT_TOP], // Kopf
  [0.56, -0.12, 0.52, 0.12, 0.24, 0.13, MINT_TOP], // kurze runde Schnauze, ohne Zähne
  ...eyes(0.56, 0.2, 0.68, 0.07, 0.08, 0.05, EYE), // große Augen mit Lichtpunkt
  ...both([0.56, -0.19, 0.6, 0.02, 0.05, 0.04, CHEEK]), // rosa Wangen
  ...both([0.3, -0.15, 0.84, 0.08, 0.07, 0.07, VANILLA]), // zwei runde Hornknubbel
  ...both([-0.2, -0.31, 0.36, 0.34, 0.06, 0.26, PINK]), // Flügel an den Seiten
  [-0.46, -0.08, 0.16, 0.14, 0.16, 0.14, MINT], // Schwanz aus drei kleiner werdenden Quadern
  [-0.56, -0.06, 0.2, 0.1, 0.12, 0.1, MINT],
  [-0.64, -0.04, 0.24, 0.08, 0.08, 0.08, MINT],
  [-0.72, -0.05, 0.23, 0.08, 0.1, 0.1, STAR], // Glitzerbausch
  ...[-0.3, -0.22, -0.14].map((x, i): Part => [x, -0.035, 0.52, 0.06, 0.07, 0.05, RAINBOW_SOFT[i]!]), // Knubbel
  [-0.42, -0.03, 0.3, 0.05, 0.06, 0.05, RAINBOW_SOFT[3]], // Knubbel auf dem Schwanz
  [-0.53, -0.03, 0.3, 0.05, 0.06, 0.04, RAINBOW_SOFT[4]],
  [-0.62, -0.025, 0.32, 0.04, 0.05, 0.04, RAINBOW_SOFT[5]],
  [-0.06, -0.18, 0.52, 0.24, 0.36, 0.06, SADDLE], // Sattelmulde aus Wolkenbausch
  [-0.08, -0.16, 0.52, 0.02, 0.32, 0.2, SADDLE], // Lehne
  [0.18, -0.18, 0.52, 0.02, 0.36, 0.07, SADDLE_GOLD], // Goldsaum vorn
  ...both([0.12, -0.18, 0.58, 0.04, 0.03, 0.08, SADDLE_GOLD]), // zwei Griffe
];

/** Feinheit: Körper als feine Schuppen (Lack), Sattel als Stoff, drei Sterne auf dem Bauch leuchten weich */
const BY: Dress = {
  [MINT]: { skin: 'lack' },
  [MINT_TOP]: { skin: 'lack' },
  [SADDLE]: { skin: 'stoff' },
  [STAR]: { halo: true },
};
/** Zusatzteile: drei Sterne auf dem Bauch (berühren ihn, stecken in nichts) */
export const DRACHE_EXTRA: readonly Part[] = [
  [0.33, -0.03, 0.34, 0.01, 0.06, 0.06, STAR],
  [0.33, -0.12, 0.22, 0.01, 0.06, 0.06, STAR],
  [0.33, 0.06, 0.22, 0.01, 0.06, 0.06, STAR],
];
export const DRACHE_FINE: readonly Part[] = dress([...DRACHE_MODEL, ...DRACHE_EXTRA], BY);

/** Die Figur sitzt im Sattel (ohne Beine, sie hängen an den Flanken), an der Lehne */
const RIDER: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f - 0.04, r, z + 0.24, ...rest]);

/** So viele Teile am Ende der Grundform sind der Sattel (Mulde, Lehne, Goldsaum, zwei Griffe) */
const SADDLE_PARTS = 5;
/**
 * Glitzi als Begleiter, ohne Sattel (#33: folgend ist er nur Begleiter, nie Gold beim Hinführen); als Wesen das Modell
 * ohne den, der auf ihm sitzt (`WorldPack.solos`)
 */
export const DRACHE_BARE: readonly Part[] = dress([...DRACHE_MODEL.slice(0, -SADDLE_PARTS), ...DRACHE_EXTRA], BY);

/**
 * Flügelschlag (#33): die Flügel in Ruhe an den Seiten (0), dann hoch (1), waagrecht ausgebreitet (2) und tief (3) –
 * je Bild ein festes Modell; geflogen wird 1, 2, 3, 2 (`FLAP`)
 */
const WINGS: readonly (readonly Part[])[] = [
  both([-0.2, -0.31, 0.36, 0.34, 0.06, 0.26, PINK]),
  [...both([-0.2, -0.45, 0.6, 0.3, 0.2, 0.05, PINK]), ...both([-0.16, -0.51, 0.65, 0.22, 0.06, 0.15, PINK])],
  both([-0.2, -0.57, 0.5, 0.32, 0.32, 0.05, PINK]),
  [...both([-0.2, -0.45, 0.36, 0.3, 0.2, 0.05, PINK]), ...both([-0.16, -0.51, 0.24, 0.22, 0.06, 0.13, PINK])],
];
/** Bilder des Flügelschlags im Flug, nacheinander */
export const FLAP = [1, 2, 3, 2] as const;

/** Glitzi mit den Flügeln im Bild `wing` (0: in Ruhe), mit oder ohne Sattel */
function winged(wing: number, saddle: boolean): Part[] {
  const body = (saddle ? DRACHE_MODEL : DRACHE_MODEL.slice(0, -SADDLE_PARTS)).filter((p) => p[6] !== PINK);
  return dress([...body, ...(WINGS[wing] ?? WINGS[0]!), ...DRACHE_EXTRA], BY);
}

/**
 * Glitzi als Fahrzeug (Lieferung 4): `gold` der Goldsaum des Sattels (bis zur ersten Fahrt: hier steigt das Kind auf),
 * sonst Vanille; `seated` die Figur sitzt im Sattel; `wing` Bild des Flügelschlags (0 oder ohne: in Ruhe)
 */
export function dracheRide({ gold, seated, wing = 0 }: { gold: boolean; seated: boolean; wing?: number }): Part[] {
  const base = wing ? winged(wing, true) : DRACHE_FINE;
  const saddle = gold ? base : base.map((p): Part => (p[6] === SADDLE_GOLD ? recolor(p, VANILLA) : p));
  return [...saddle, ...(seated ? RIDER : [])];
}
const recolor = ([f, r, z, l, w, h, , , ...rest]: Part, c: string): Part => [f, r, z, l, w, h, c, c, ...rest];

/** Glitzi als Begleiter in der Luft (neben einem Fahrzeug, voraus zu Neuem): ohne Sattel, Flügel im Bild `wing` */
export const dracheFly = (wing: number): Part[] => winged(wing, false);

/** Ein Glitzerfunke der Spur hinter ihm im Flug und der Sternschnuppe (leuchtet weich) */
export const sparkParts = (color: string, size: number): Part[] =>
  dress([[-size / 2, -size / 2, -size / 2, size, size, size, color]], { [color]: { halo: true } });
/** Die Sternschnuppe: ein heller Stern mit vier Zacken */
export const STAR_PARTS: readonly Part[] = dress(
  [
    [-0.09, -0.09, -0.09, 0.18, 0.18, 0.18, STAR],
    [-0.04, -0.2, -0.04, 0.08, 0.4, 0.08, STAR],
    [-0.04, -0.04, -0.2, 0.08, 0.08, 0.4, STAR],
  ],
  { [STAR]: { halo: true } },
);

/**
 * Sein Flügel als Decke (#96, Aufgabe 10: Gute Nacht im Kachelofen-Bett der Lava-Welt): eine weiche rosa Fläche über
 * dem Rücken, an beiden Seiten hängt sie herab; liegt über ihm, wie er da schläft (vorn ist +x)
 */
export const WING_BLANKET: readonly Part[] = dress(
  [
    [-0.38, -0.29, 0.53, 0.56, 0.58, 0.05, PINK, PINK], // über dem Rücken
    ...both([-0.34, -0.31, 0.22, 0.48, 0.04, 0.32, PINK]), // an den Seiten herab
  ],
  { [PINK]: { skin: 'stoff' } },
);
