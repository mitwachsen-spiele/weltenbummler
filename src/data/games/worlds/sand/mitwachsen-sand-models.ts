// Modelle der acht Tierarten der Wüstenwelt „Sandwelt“, nur im Welt-Paket der Wüste (Teile wie in `front.ts`: vorn,
// rechts, unten, Länge, Breite, Höhe, Farbe, oben). Aufgabe 4 „Tiere“ (#217, Entwurf Teil C, „Tiere: 8 Arten zu je 4“,
// Spalte „Aussehen“ und die Voxel-Skizzen der Entwurfsseite): Kamel (sandbraun, zwei runde Höcker, lange Wimpern; das
// Kamel aus der Tor-Geschichte), Fennek (cremeweiß, riesige Ohren mit hellem Inneren), Springmaus (winzig, sandgelb,
// große Hinterfüße, langer Schwanz mit Puschel), Strauß (dicke dunkle Federkugel mit weißem Schwanz, langen Beinen und
// langem Hals), Sandflughuhn (rundes Huhn in Sandfarben mit hellen Tupfen und dunklem Brustband), Oryx (weiß mit braunem
// Band, braunen Socken und Gesichtsstreifen, kurze abgerundete Hörnchen), Klippschliefer (rundes braunes Pelzknäuel mit
// kleinen Ohren) und Chamäleon (rund, mit Ringelschwanz, Kugelaugen und kleinem Helm; wechselt langsam den Farbton,
// `CHAMAELEON_TINTS`). Alle rund, große Augen mit Glanzpunkt, nie leuchtend; keine Zähne, Krallen, Stacheln oder
// Zacken; kein Aktionsgold, kein Rot (Bäckchen und Ohren innen in Pfirsich), kein Lila. Die Grundform `SAND_MODELS` ist
// der Umriss von „Noch nicht“ und der Leiste (`WorldPack.outlines`); fein (Muster je Material und ein paar Zusatzquader
// in der Hülle) sind `SAND_FINE_MODELS`. Der Kern kennt Name, Ton, Gangart und Trick (`SAND_SPECIES` in
// src/data/games/mitwachsen-sand.ts); die Modelle trägt die Spielseite ein, wenn das Paket ankommt.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Tiere)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';
import type { SandSpeciesId } from '../../mitwachsen-sand';

/** Farben der Tiere der Wüste (eine Quelle für Modelle und Tests) */
export const SAND_ANIMAL_COLORS = {
  eye: '#2b2420',
  smile: '#5a3a28',
  cheek: '#f0c0a4', // Bäckchen in Pfirsich (nie Rosa-Rot)
  white: '#f6f2ea',
  // Kamel: sandbraun, Höcker und Beine etwas dunkler, Bauch und Maul hell, dunkle Wimpern
  camel: '#c99a5e',
  camelTop: '#d4a76a',
  camelDeep: '#b8884e',
  camelLight: '#e0b97e',
  lash: '#4a3426',
  // Fennek: sandgelb (Review der Wüste: „sandgelb statt weiß“, vorher cremeweiß wie eine weiße Katze), Beine und
  // Schwanzspitze etwas dunkler, Bauch und Schnauze hell, Ohren innen Pfirsich
  fox: '#e9c98f',
  foxTop: '#f0d6a4',
  foxDeep: '#d3ab6c',
  foxLight: '#fbf0da',
  foxEar: '#f0c4a8',
  foxTip: '#b8946a',
  nose: '#2b2b2b',
  // Springmaus: sandgelb, Bauch hell, Schwanz mit dunklem Puschel und heller Spitze
  jerboa: '#e0c08a',
  jerboaTop: '#e8cc9a',
  jerboaDeep: '#c8a472',
  jerboaLight: '#fff4e0',
  tuft: '#4a3a30',
  // Strauß: dunkle Federkugel, weißer Schwanz und weiße Flügelspitzen, Hals und Beine hell beige, Schnabel hell ocker
  ostrich: '#4a3c38',
  ostrichTop: '#5a4a44',
  skin: '#e2c0aa',
  skinTop: '#ead0bc',
  beak: '#d0a074',
  // Sandflughuhn: sandbraun (dunkler als der Sandboden, damit es sich abhebt), Kopf ocker, dunkle Flügel mit hellen
  // Tupfen, dunkles Brustband, graue Füße und ein dunkler Schnabel
  grouse: '#b4895a',
  grouseTop: '#c29766',
  grouseHead: '#cf9558',
  grouseWing: '#86603c',
  grouseBack: '#a27a4c',
  band: '#5e4028',
  dot: '#f4e6c8',
  grey: '#7a6a5e',
  grouseBeak: '#4e4038',
  // Oryx: weiß, braunes Band an der Seite, braune Socken und Gesichtsstreifen, Hörnchen graubraun
  oryx: '#f4f0e6',
  oryxTop: '#fbf8f0',
  oryxBrown: '#8a5a34',
  horn: '#6a5646',
  // Klippschliefer: braunes Pelzknäuel, heller Bauch, dunkle Nase
  hyrax: '#8a6a4a',
  hyraxTop: '#9a7a56',
  hyraxLight: '#b8946a',
  hyraxDeep: '#6e5238',
  // Chamäleon: salbeigrün (der erste seiner Farbtöne), Kamm und Helm dunkler, Bauch hell
  cham: '#7ab86a',
  chamTop: '#8cc47a',
  chamDeep: '#5e9a52',
  chamLight: '#c8e0a8',
} as const;
const C = SAND_ANIMAL_COLORS;

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/**
 * Ein Ohr des Fenneks (rechts bei `shift` > 0 weiter vorn, links bei `shift` < 0 weiter hinten): drei Stufen, unten
 * 0,18 lang, zur Spitze schmal, mehr hinauf als nach außen; innen Pfirsich vorn und an der Außenseite, damit es von vorn und von der
 * Seite zu sehen ist
 */
const ear = (shift: number): Part[] => {
  const side = ([f, r, ...rest]: Part): Part => (shift > 0 ? [f, r, ...rest] : [f, -r - rest[2], ...rest]);
  const x = 0.06 + shift;
  // seit dem Review der Wüste (#217) übertrieben groß: unten 0,22 lang und 0,1 breit, weiter nach außen
  const parts: Part[] = [
    [x, -0.13, 0.34, 0.22, 0.1, 0.1, C.fox, C.foxTop],
    [x + 0.04, -0.16, 0.44, 0.15, 0.1, 0.1, C.fox, C.foxTop],
    [x + 0.08, -0.18, 0.54, 0.08, 0.09, 0.08, C.fox, C.foxTop],
    [x + 0.22, -0.12, 0.35, 0.005, 0.08, 0.08, C.foxEar], // innen Pfirsich vorn …
    [x + 0.06, -0.165, 0.45, 0.1, 0.005, 0.08, C.foxEar], // … und an der Außenseite
  ];
  return parts.map(side);
};

/** Grundform je Art (wie es schaukelt, trippelt, hüpft, flattert oder robbt; vorn ist +x) */
export const SAND_MODELS: Record<SandSpeciesId, readonly Part[]> = {
  kamel: [
    ...both([0.12, -0.12, 0, 0.07, 0.07, 0.3, C.camelDeep, C.camel]), // lange Beine
    ...both([-0.2, -0.12, 0, 0.07, 0.07, 0.3, C.camelDeep, C.camel]),
    ...both([0.11, -0.125, 0, 0.09, 0.08, 0.03, C.camelLight]), // breite, weiche Füße
    ...both([-0.21, -0.125, 0, 0.09, 0.08, 0.03, C.camelLight]),
    [-0.26, -0.13, 0.3, 0.48, 0.26, 0.18, C.camel, C.camelTop], // Körper
    [-0.2, -0.1, 0.29, 0.36, 0.2, 0.01, C.camelLight], // heller Bauch
    [-0.2, -0.09, 0.48, 0.15, 0.18, 0.1, C.camelDeep, C.camel], // zwei runde Höcker …
    [-0.18, -0.07, 0.58, 0.11, 0.14, 0.04, C.camelDeep, C.camel],
    [0.0, -0.09, 0.48, 0.15, 0.18, 0.1, C.camelDeep, C.camel],
    [0.02, -0.07, 0.58, 0.11, 0.14, 0.04, C.camelDeep, C.camel],
    [-0.3, -0.02, 0.32, 0.04, 0.04, 0.14, C.camelDeep], // Schwanz mit Quaste
    [-0.31, -0.025, 0.28, 0.05, 0.05, 0.05, C.lash],
    [0.22, -0.06, 0.38, 0.09, 0.12, 0.24, C.camel, C.camelTop], // Hals, nach vorn und oben
    [0.22, -0.09, 0.6, 0.2, 0.18, 0.13, C.camel, C.camelTop], // Kopf
    [0.42, -0.065, 0.6, 0.07, 0.13, 0.06, C.camelLight, C.camelLight], // weiches Maul
    ...both([0.49, -0.04, 0.63, 0.006, 0.02, 0.012, C.smile]), // Nasenlöcher
    [0.49, -0.03, 0.605, 0.006, 0.06, 0.008, C.smile], // Lächeln
    ...both([0.24, -0.12, 0.7, 0.04, 0.03, 0.04, C.camelDeep, C.camel]), // kleine runde Ohren
    ...eyes(0.42, 0.09, 0.665, 0.04, 0.045, 0.03, C.eye), // große Augen …
    ...both([0.4, 0.025, 0.712, 0.025, 0.055, 0.012, C.lash]), // … mit langen Wimpern vorn …
    ...both([0.32, 0.085, 0.712, 0.05, 0.025, 0.012, C.lash]), // … und an der Seite
  ],
  fennek: [
    ...both([0.06, -0.08, 0, 0.05, 0.05, 0.1, C.foxDeep, C.fox]), // Beine
    ...both([-0.14, -0.08, 0, 0.05, 0.05, 0.1, C.foxDeep, C.fox]),
    [-0.18, -0.1, 0.1, 0.32, 0.2, 0.14, C.fox, C.foxTop], // Körper
    [-0.14, -0.07, 0.095, 0.24, 0.14, 0.005, C.foxLight], // heller Bauch
    [-0.34, -0.06, 0.14, 0.16, 0.12, 0.1, C.fox, C.foxTop], // buschiger Schwanz …
    [-0.4, -0.05, 0.15, 0.06, 0.1, 0.08, C.foxTip, C.foxTip], // … mit dunkler Spitze
    [0.08, -0.1, 0.18, 0.18, 0.2, 0.16, C.fox, C.foxTop], // Kopf
    [0.26, -0.045, 0.19, 0.06, 0.09, 0.07, C.foxLight, C.foxLight], // spitze Schnauze
    [0.32, -0.02, 0.23, 0.012, 0.04, 0.03, C.nose], // schwarze Nase
    [0.32, -0.025, 0.2, 0.006, 0.05, 0.008, C.smile], // Lächeln
    // riesige Ohren: unten lang (vorn nach hinten), zur Spitze schmal, nach außen; das rechte ein wenig weiter vorn,
    // das linke ein wenig weiter hinten, damit sie von der Seite als zwei breite Dreiecke zu sehen sind
    ...ear(0.045),
    ...ear(-0.045),
    ...eyes(0.26, 0.1, 0.25, 0.045, 0.055, 0.025, C.eye), // große Augen
  ],
  springmaus: [
    // steht aufrecht auf den großen Hinterfüßen (Review der Wüste, #217: „steht aufrecht und hüpft“), der lange
    // Schwanz mit Puschel liegt hinter ihr im Sand und stützt sie
    ...both([-0.08, -0.12, 0, 0.24, 0.06, 0.04, C.jerboaDeep]), // große, lange Hinterfüße
    ...both([-0.09, -0.13, 0.04, 0.14, 0.04, 0.13, C.jerboa, C.jerboaTop]), // kräftige Sprungbeine an den Seiten
    [-0.09, -0.09, 0.04, 0.17, 0.18, 0.25, C.jerboa, C.jerboaTop], // aufrechter, runder Körper
    [0.08, -0.06, 0.07, 0.005, 0.12, 0.18, C.jerboaLight], // heller Bauch
    ...both([0.08, -0.06, 0.17, 0.04, 0.03, 0.05, C.jerboaLight]), // kleine Vorderpfötchen vor der Brust
    [-0.05, -0.085, 0.29, 0.17, 0.17, 0.15, C.jerboa, C.jerboaTop], // Kopf obenauf
    ...both([-0.04, -0.08, 0.44, 0.05, 0.05, 0.12, C.jerboa, C.jerboaTop]), // lange Ohren
    [0.12, -0.015, 0.35, 0.01, 0.03, 0.02, C.cheek], // Näschen in Pfirsich
    [0.12, -0.02, 0.325, 0.006, 0.04, 0.008, C.smile], // Lächeln
    [-0.31, -0.015, 0.05, 0.22, 0.03, 0.03, C.jerboaDeep], // langer Schwanz nach hinten …
    [-0.45, -0.015, 0.03, 0.14, 0.03, 0.03, C.jerboaDeep],
    [-0.53, -0.035, 0.02, 0.08, 0.07, 0.06, C.tuft, C.tuft], // … mit Puschel …
    [-0.57, -0.03, 0.025, 0.04, 0.06, 0.05, C.jerboaLight, C.jerboaLight], // … und heller Spitze
    ...eyes(0.12, 0.085, 0.36, 0.045, 0.05, 0.03, C.eye), // große Augen
  ],
  strauss: [
    [0.02, -0.08, 0, 0.05, 0.05, 0.36, C.skin, C.skinTop], // lange Beine, eines ein wenig vor dem anderen
    [-0.04, 0.03, 0, 0.05, 0.05, 0.36, C.skin, C.skinTop],
    [0.01, -0.09, 0, 0.1, 0.07, 0.025, C.skin, C.skinTop], // breite Zehen
    [-0.05, 0.02, 0, 0.1, 0.07, 0.025, C.skin, C.skinTop],
    [-0.15, -0.12, 0.33, 0.3, 0.24, 0.03, C.ostrich, C.ostrichTop], // dicke Federkugel: unten rund …
    [-0.19, -0.15, 0.36, 0.38, 0.3, 0.16, C.ostrich, C.ostrichTop], // … dick …
    [-0.15, -0.12, 0.52, 0.3, 0.24, 0.04, C.ostrich, C.ostrichTop], // … oben rund
    [-0.3, -0.1, 0.42, 0.11, 0.2, 0.16, C.white, C.white], // weißer Schwanz
    ...both([-0.13, -0.155, 0.4, 0.2, 0.005, 0.1, C.white]), // weiße Flügelspitzen
    [0.19, -0.035, 0.44, 0.07, 0.07, 0.21, C.skin, C.skinTop], // langer Hals vor der Federkugel
    [0.15, -0.075, 0.64, 0.17, 0.15, 0.12, C.skin, C.skinTop], // Kopf
    [0.32, -0.045, 0.66, 0.06, 0.09, 0.04, C.beak, C.beak], // breiter, stumpfer Schnabel
    [0.38, -0.03, 0.672, 0.006, 0.06, 0.008, C.smile], // Lächeln
    ...eyes(0.32, 0.075, 0.7, 0.045, 0.05, 0.025, C.eye), // große Augen
  ],
  sandflughuhn: [
    ...both([0.0, -0.09, 0, 0.04, 0.04, 0.13, C.grey]), // sichtbare Beinchen unter dem Bauch …
    ...both([0.04, -0.095, 0, 0.05, 0.05, 0.025, C.grey]), // … mit Zehen nach vorn
    [-0.16, -0.11, 0.13, 0.3, 0.22, 0.04, C.grouse, C.grouseTop], // runder Körper: unten schmal …
    [-0.2, -0.13, 0.17, 0.38, 0.26, 0.14, C.grouse, C.grouseTop], // … in der Mitte breit …
    [-0.16, -0.11, 0.31, 0.3, 0.22, 0.04, C.grouse, C.grouseBack], // … oben rund, die Flügel über dem Rücken gefaltet
    [0.18, -0.12, 0.24, 0.005, 0.24, 0.065, C.band], // breites dunkles Brustband vorn …
    ...both([0.04, -0.135, 0.24, 0.14, 0.005, 0.065, C.band]), // … und um die Seiten herum
    ...both([-0.2, -0.15, 0.18, 0.23, 0.02, 0.12, C.grouseWing, C.grouseBack]), // dunkle Flügel
    [-0.32, -0.025, 0.26, 0.12, 0.05, 0.04, C.grouseWing, C.grouse], // spitzer Schwanz, schräg nach oben …
    [-0.42, -0.02, 0.29, 0.1, 0.04, 0.035, C.grouseWing, C.grouse], // … bis zur Spitze
    [0.08, -0.05, 0.35, 0.08, 0.1, 0.05, C.grouseHead, C.grouseHead], // kurzer Hals …
    // … und ein großer runder Kopf deutlich über dem Rücken (seit dem Review der Wüste, #217, größer: „Kopf, Schnabel“)
    [0.05, -0.09, 0.4, 0.18, 0.18, 0.15, C.grouseHead, C.grouseHead],
    [0.07, -0.07, 0.55, 0.14, 0.14, 0.02, C.grouseHead, C.grouseHead], // runder Scheitel
    [0.23, -0.03, 0.45, 0.1, 0.06, 0.04, C.grouseBeak, C.grouseBeak], // kurzer, kräftiger Schnabel nach vorn
    ...eyes(0.23, 0.09, 0.48, 0.04, 0.045, 0.035, C.eye), // große Augen
  ],
  oryx: [
    ...both([0.12, -0.1, 0, 0.06, 0.06, 0.25, C.oryx, C.oryxTop]), // Beine
    ...both([-0.2, -0.1, 0, 0.06, 0.06, 0.25, C.oryx, C.oryxTop]),
    ...both([0.12, -0.1, 0.08, 0.06, 0.06, 0.05, C.oryxBrown]), // braune Socken
    ...both([-0.2, -0.1, 0.08, 0.06, 0.06, 0.05, C.oryxBrown]),
    [-0.24, -0.12, 0.25, 0.46, 0.24, 0.19, C.oryx, C.oryxTop], // Körper
    ...both([-0.24, -0.125, 0.25, 0.46, 0.005, 0.05, C.oryxBrown]), // braunes Band an der Seite
    [-0.28, -0.02, 0.3, 0.04, 0.04, 0.12, C.oryxBrown], // Schwanz
    [0.16, -0.06, 0.38, 0.1, 0.12, 0.08, C.oryx, C.oryxTop], // Hals
    [0.18, -0.08, 0.44, 0.2, 0.16, 0.14, C.oryx, C.oryxTop], // Kopf (etwas tiefer: Platz für die langen Hörner)
    [0.38, -0.05, 0.44, 0.05, 0.1, 0.07, C.oryx, C.oryxTop], // Maul
    ...both([0.43, -0.05, 0.46, 0.006, 0.02, 0.1, C.oryxBrown]), // Gesichtsstreifen
    [0.43, -0.02, 0.46, 0.006, 0.04, 0.008, C.smile], // Lächeln
    ...both([0.2, -0.12, 0.52, 0.05, 0.04, 0.04, C.oryx, C.oryxTop]), // Ohren zur Seite
    // zwei lange, gerade Spießhörner (Review der Wüste, #217), schräg nach hinten hinauf, je vier Stufen, oben stumpf
    ...[0, 1, 2, 3].flatMap((i) => both([0.24 - 0.045 * i, -0.06, 0.58 + 0.045 * i, 0.06, 0.04, 0.05, C.horn, C.horn])),
    ...eyes(0.38, 0.08, 0.51, 0.035, 0.04, 0.03, C.eye), // große Augen
  ],
  klippschliefer: [
    ...both([0.06, -0.1, 0, 0.05, 0.05, 0.03, C.hyraxDeep]), // kleine Füße
    ...both([-0.14, -0.1, 0, 0.05, 0.05, 0.03, C.hyraxDeep]),
    [-0.14, -0.12, 0.03, 0.26, 0.24, 0.04, C.hyrax, C.hyraxTop], // rundes Pelzknäuel: unten schmal …
    [-0.18, -0.15, 0.07, 0.32, 0.3, 0.12, C.hyrax, C.hyraxTop], // … in der Mitte am dicksten …
    [-0.15, -0.13, 0.19, 0.26, 0.26, 0.05, C.hyrax, C.hyraxTop], // … oben rund
    [-0.1, -0.09, 0.24, 0.18, 0.18, 0.02, C.hyrax, C.hyraxTop],
    // rundes Gesicht (Review der Wüste, #217: „rundes Gesicht mit Ohren“): ein großer Kopf, oben und unten schmaler
    [0.08, -0.13, 0.06, 0.16, 0.26, 0.16, C.hyrax, C.hyraxTop], // Kopf
    [0.09, -0.11, 0.22, 0.13, 0.22, 0.03, C.hyrax, C.hyraxTop], // runder Scheitel
    [0.24, -0.07, 0.05, 0.03, 0.14, 0.08, C.hyraxLight, C.hyraxLight], // helle Schnauze
    [0.27, -0.025, 0.1, 0.008, 0.05, 0.03, C.hyraxDeep], // dunkle Nase
    [0.27, -0.025, 0.07, 0.006, 0.05, 0.008, C.smile], // Lächeln
    ...both([0.1, -0.15, 0.2, 0.06, 0.06, 0.08, C.hyraxDeep, C.hyraxLight]), // runde Ohren seitlich am Scheitel
    ...eyes(0.24, 0.13, 0.15, 0.045, 0.05, 0.03, C.eye), // große Augen
  ],
  chamaeleon: [
    ...both([0.06, -0.08, 0, 0.04, 0.04, 0.12, C.chamDeep, C.cham]), // Beinchen
    ...both([-0.1, -0.08, 0, 0.04, 0.04, 0.12, C.chamDeep, C.cham]),
    [-0.14, -0.07, 0.1, 0.26, 0.14, 0.18, C.cham, C.chamTop], // hoher, schmaler Körper …
    [-0.1, -0.06, 0.28, 0.18, 0.12, 0.04, C.cham, C.chamTop], // … mit rundem Rücken
    [-0.1, -0.05, 0.095, 0.2, 0.1, 0.005, C.chamLight], // heller Bauch
    [-0.06, -0.015, 0.32, 0.1, 0.03, 0.025, C.chamDeep, C.chamDeep], // weicher Kamm auf dem Rücken
    [0.12, -0.065, 0.12, 0.12, 0.13, 0.14, C.cham, C.chamTop], // Kopf …
    [0.08, -0.03, 0.26, 0.1, 0.06, 0.06, C.chamDeep, C.chamDeep], // … mit kleinem Helm nach hinten
    // große runde Kugelaugen an den Seiten (seit dem Review der Wüste, #217, größer und weiter heraus)
    ...both([0.13, -0.11, 0.13, 0.1, 0.045, 0.1, C.cham, C.chamTop]),
    [0.24, -0.035, 0.14, 0.006, 0.07, 0.008, C.smile], // Lächeln
    // Ringelschwanz, groß eingerollt (Review: übertrieben, damit man ihn erkennt)
    [-0.32, -0.02, 0.17, 0.18, 0.04, 0.05, C.cham, C.chamTop], // nach hinten …
    [-0.38, -0.02, 0.02, 0.06, 0.04, 0.2, C.cham, C.chamTop], // … hinunter …
    [-0.32, -0.02, 0.0, 0.14, 0.04, 0.05, C.cham, C.chamTop], // … unten nach vorn …
    [-0.22, -0.02, 0.05, 0.04, 0.04, 0.08, C.cham, C.chamTop], // … hinauf …
    [-0.28, -0.02, 0.09, 0.06, 0.04, 0.04, C.cham, C.chamTop], // … und eingerollt
    ...eyes(0.25, 0.13, 0.165, 0.05, 0.055, 0.07, C.eye), // Augen in den Kugeln
  ],
};

type SandFine = { readonly by: Dress; readonly extra: readonly Part[] };
const FELL = { skin: 'fell' } as const;
const LACK = { skin: 'lack' } as const;
const all = (colors: readonly string[], how: Dress[string]): Dress => Object.fromEntries(colors.map((c) => [c, how]));

/**
 * Feinheit je Art: Fell (Kamel, Fennek, Springmaus, Oryx, Klippschliefer) und Federn wie Fell (Strauß, Sandflughuhn),
 * das Chamäleon mit glatter, glänzender Haut (Lack); nichts leuchtet. Dazu kleine Zusatzquader in der Hülle (Bäckchen,
 * Tupfen, Federränder), die ihr Teil berühren und in nichts stecken
 */
export const SAND_ANIMAL_FINE: Readonly<Record<SandSpeciesId, SandFine>> = {
  kamel: {
    by: all([C.camel, C.camelTop, C.camelDeep], FELL),
    extra: both([0.32, -0.095, 0.62, 0.05, 0.005, 0.03, C.cheek]), // Bäckchen
  },
  fennek: {
    by: all([C.fox, C.foxTop, C.foxDeep], FELL),
    extra: both([0.22, -0.105, 0.2, 0.04, 0.005, 0.03, C.cheek]), // Bäckchen
  },
  springmaus: {
    by: all([C.jerboa, C.jerboaTop, C.jerboaDeep], FELL),
    extra: both([0.02, -0.095, 0.19, 0.06, 0.005, 0.06, C.jerboaLight]), // heller Bauch an den Seiten
  },
  strauss: {
    by: all([C.ostrich, C.ostrichTop, C.skin, C.skinTop], FELL),
    extra: [
      ...both([0.09, -0.155, 0.44, 0.06, 0.005, 0.04, C.ostrichTop]), // Federränder
      ...both([0.19, -0.08, 0.67, 0.06, 0.005, 0.03, C.cheek]), // Bäckchen
    ],
  },
  sandflughuhn: {
    by: all([C.grouse, C.grouseTop, C.grouseHead, C.grouseWing], FELL),
    extra: [
      ...both([-0.17, -0.155, 0.22, 0.04, 0.005, 0.03, C.dot]), // helle Tupfen mitten auf den Flügeln
      ...both([-0.1, -0.155, 0.25, 0.04, 0.005, 0.03, C.dot]),
      ...both([-0.03, -0.155, 0.22, 0.04, 0.005, 0.03, C.dot]),
    ],
  },
  oryx: {
    by: all([C.oryx, C.oryxTop], FELL),
    extra: both([0.32, -0.085, 0.52, 0.04, 0.005, 0.03, C.cheek]), // Bäckchen
  },
  klippschliefer: {
    by: all([C.hyrax, C.hyraxTop, C.hyraxDeep], FELL),
    extra: [
      ...both([0.18, -0.135, 0.1, 0.04, 0.005, 0.03, C.cheek]), // Bäckchen
      [-0.04, -0.03, 0.26, 0.06, 0.06, 0.006, C.hyraxLight], // heller Fleck auf dem Rücken
    ],
  },
  chamaeleon: {
    by: all([C.cham, C.chamTop, C.chamDeep], LACK),
    extra: [
      ...both([-0.06, -0.075, 0.14, 0.04, 0.005, 0.04, C.chamLight]), // helle Tupfen an den Seiten
      ...both([0.04, -0.075, 0.18, 0.04, 0.005, 0.03, C.chamLight]),
    ],
  },
};

/** Die Modelle der Tiere fein (Grundform, Zusatzteile, Muster); die Grundform allein bleibt `SAND_MODELS` */
export const SAND_FINE_MODELS = {} as Record<SandSpeciesId, readonly Part[]>;
for (const id of Object.keys(SAND_MODELS) as SandSpeciesId[]) {
  const { by, extra } = SAND_ANIMAL_FINE[id];
  SAND_FINE_MODELS[id] = dress([...SAND_MODELS[id], ...extra], by);
}

/**
 * Die Farbtöne des Chamäleons (`Species.tints`, Entwurf: „wechselt die Farbe“; nichts Erschreckendes): reihum von
 * Salbeigrün über Blattgrün, Graugrün und Sandgelb zu hellem Apricot und zurück, je Ton Körper, Oberseite, Kamm und
 * Bauch. Kein Rot, kein Gold, kein Lila, kein Leuchten; die Ansichten wechseln langsam (`tintOf`)
 */
export const CHAMAELEON_HUES: readonly (readonly [string, string, string, string])[] = [
  [C.cham, C.chamTop, C.chamDeep, C.chamLight], // Salbeigrün
  ['#6aae5a', '#7cbc6a', '#4f8f46', '#bedc9e'], // Blattgrün
  ['#7fae8a', '#92c09c', '#5f8f6c', '#cbe2cc'], // Graugrün
  ['#a8b86a', '#b8c67a', '#86964e', '#dfe6b0'], // Gelbgrün
  ['#c8b878', '#d0c28a', '#a89a58', '#ece6c0'], // Sandgelb
  ['#dca878', '#e4b688', '#bc8a5c', '#f4dcc0'], // helles Apricot
];

/** Das feine Chamäleon in jedem seiner Farbtöne (der erste ist `SAND_FINE_MODELS.chamaeleon` selbst) */
export const CHAMAELEON_TINTS: readonly (readonly Part[])[] = [
  ...CHAMAELEON_HUES,
  ...CHAMAELEON_HUES.slice(1, -1).reverse(),
].map((hue, i) => {
  if (i === 0) return SAND_FINE_MODELS.chamaeleon;
  const swap = new Map(CHAMAELEON_HUES[0]!.map((c, k) => [c, hue[k]!]));
  const to = (c: string | null | undefined) => (c ? (swap.get(c) ?? c) : c);
  return SAND_FINE_MODELS.chamaeleon.map((p): Part => [
    p[0],
    p[1],
    p[2],
    p[3],
    p[4],
    p[5],
    to(p[6])!,
    to(p[7]),
    p[8],
    p[9],
  ]);
});

/**
 * Das Kamel liegt (#217 Aufgabe 10: das Kamel aus der Tor-Geschichte am Wasserloch der Oase, nach der Fahrt hinein):
 * dieselbe Grundform ohne die langen Beine, der Körper auf dem Sand, die Beine seitlich untergeschlagen; fein wie
 * `SAND_FINE_MODELS.kamel`
 */
export const KAMEL_LIES: readonly Part[] = (() => {
  const DOWN = 0.27; // so tief sinkt alles über den Beinen (Körper vorher ab 0,3, jetzt ab 0,03)
  const legs = 8; // die ersten acht Teile der Grundform: Beine und Füße
  const body = [...SAND_MODELS.kamel.slice(legs), ...SAND_ANIMAL_FINE.kamel.extra].map(([f, r, z, ...rest]): Part => [
    f,
    r,
    z - DOWN,
    ...rest,
  ]);
  const folded: Part[] = [
    ...both([0.1, -0.16, 0, 0.14, 0.04, 0.05, C.camelDeep, C.camel]), // untergeschlagene Beine
    ...both([-0.22, -0.16, 0, 0.14, 0.04, 0.05, C.camelDeep, C.camel]),
  ];
  return dress([...folded, ...body], SAND_ANIMAL_FINE.kamel.by);
})();

/**
 * Das Kamel trinkt (Review nach Aufgabe 10: „das Kamel trinkt mit gesenktem Kopf“): dieselbe Grundform, der Hals
 * reicht nach vorn hinab, der Kopf liegt tief über der Mulde vor ihm; fein wie `SAND_FINE_MODELS.kamel`. Der Kopf
 * bleibt so weit vorn wie im Stehen (Mitte rund 0,36 vor der Mitte des Körpers, im Bild 1,6-fach: gut ein halbes Feld,
 * `CAMEL_REACH` in mitwachsen-erdmaennchen-platz.ts), nur tief unten, das Maul knapp über dem Wasser
 */
export const KAMEL_TRINKT: readonly Part[] = (() => {
  const NECK = 16; // die Teile davor: Beine, Füße, Körper, Bauch, Höcker, Schwanz; danach Hals und Kopf
  const [DF, DZ] = [0, -0.5]; // so weit rückt der Kopf nach vorn und hinab (Review C: vorher 0,1 nach vorn, 0,44 hinab)
  const head = [...SAND_MODELS.kamel.slice(NECK + 1), ...SAND_ANIMAL_FINE.kamel.extra].map(
    ([f, r, z, ...rest]): Part => [f + DF, r, z + DZ, ...rest],
  );
  const neck: Part[] = [
    [0.2, -0.06, 0.36, 0.12, 0.12, 0.12, C.camel, C.camelTop], // Hals, nach vorn …
    [0.28, -0.06, 0.22, 0.1, 0.12, 0.16, C.camel, C.camelTop], // … und hinab
  ];
  return dress([...SAND_MODELS.kamel.slice(0, NECK), ...neck, ...head], SAND_ANIMAL_FINE.kamel.by);
})();

/**
 * Der Fennek eingerollt zur guten Nacht (#217 Aufgabe 12, Entwurf „Gute Nacht, kleine Oase“: „der Fennek, der sich vor
 * dem Zelt einrollt“; `Species.curled`, `WorldPack.curls`): Schläft die Figur in der Wüste, liegt jeder Fennek, der ihr
 * nicht folgt, rund im Sand: Körper flach, der buschige Schwanz um die Vorderseite gelegt, der Kopf darauf, die großen
 * Ohren flach nach hinten, die Augen zu (zwei kurze Striche, kein Glanzpunkt). Fell wie am Tag
 */
export const FENNEK_CURLED: readonly Part[] = dress(
  [
    [-0.18, -0.12, 0, 0.32, 0.24, 0.12, C.fox, C.foxTop], // runder Körper, flach
    [-0.12, -0.08, 0.12, 0.2, 0.16, 0.03, C.fox, C.foxTop], // runder Rücken
    [-0.16, 0.1, 0, 0.34, 0.1, 0.09, C.fox, C.foxTop], // buschiger Schwanz um die Seite …
    [0.14, 0.02, 0, 0.1, 0.1, 0.08, C.fox, C.foxTop], // … nach vorn …
    [0.16, -0.06, 0, 0.08, 0.08, 0.07, C.foxTip, C.foxTip], // … mit dunkler Spitze
    [0.04, -0.12, 0.06, 0.16, 0.16, 0.11, C.fox, C.foxTop], // Kopf auf dem Schwanz
    [0.2, -0.08, 0.07, 0.05, 0.07, 0.05, C.foxLight, C.foxLight], // Schnauze
    [0.25, -0.055, 0.1, 0.01, 0.03, 0.025, C.nose], // Nase
    ...both([-0.12, -0.16, 0.12, 0.17, 0.07, 0.03, C.fox, C.foxTop]), // Ohren flach nach hinten …
    ...both([-0.08, -0.15, 0.15, 0.1, 0.05, 0.003, C.foxEar]), // … innen Pfirsich
    [0.21, -0.11, 0.14, 0.005, 0.035, 0.008, C.eye], // Augen zu: kurze Striche
    [0.21, -0.03, 0.14, 0.005, 0.035, 0.008, C.eye],
  ],
  all([C.fox, C.foxTop, C.foxDeep], FELL),
);
