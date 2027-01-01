// Zeichenteile des Pilzwalds für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket des Pilzwalds. PZ0 (#298): die
// Körper der Pilz-Probe (mitwachsen-pilze-probe.ts), die beide Ansichten zeichnen (`bodies`), wenn der
// Entwickler-Schalter sie verlangt. PZ1 (Grundriss): Moos, Erdpfad und Tauteich zeichnet der Kern wie überall. PZ5
// (Weltenpilz): Stiel, Hut, Kuppe und die acht matten Flecken je Feld des Huts (mitwachsen-weltenpilz-look.ts, am Haken
// `drawDeco` des Kerns; die Säule darunter nur bis zum Moos, `Cell.swell`), die Rampe ist Erdpfad im Gelände.
// PZ2 (Rand Pilzwall): Riesenpilze Stiel an Stiel mit der Moosbank davor (mitwachsen-pilzwall-look.ts), vor Figur und
// Tieren durchscheinend (`crowns`, wie Sandberge und Riff). PZ3 (Zuhause): der Schirmpilz über dem Pilzbett, die
// Erdbeerbüsche und die Tröge aus hohlen Pilzhüten (mitwachsen-pilze-home-look.ts, `decos`, mit weichem Fleck `foot`) und
// das Pilzbett (`bedFrame`). PZ4 (Pilze und Füllung): die Riesenpilze der Fläche, auf ihrem Feld der Stiel, der Hut als
// großes Ding über mehrere Reihen (`wide`), über Figur und Tieren durchscheinend (`crowns`); die kleinen Pilze auf dem Moos
// (mitwachsen-pilze-riesen-look.ts). PZ6 (Tiere): der leise Ruf einer Art, die noch niemand getroffen hat (`score`);
// die Tiere zeichnet der Kern aus ihren Modellen. PZ7 (Orte, die antworten): Stiel der Hüpfhüte und Krötenstein im
// Gelände, alles, was sich bewegt, als Körper, und ihre Töne (mitwachsen-pilze-orte-bild.ts). PZ8 (Hutrutsche): Rinne,
// Moosrücken und Moospolster (`decos`), das Moospolster des Startplatzes auf dem Hut (am Haken des Weltenpilzes), das
// Blatt mit Kind und Glitzi (`bodies`, gleich in 2D und 3D) und das „pluff“ mit Moosflocken (`rideFx`,
// mitwachsen-hutrutsche-look.ts). PZ10 (Schnirkel und Blattwägelchen): Halteplätze aus Blatt, Schnirkel mit Kind,
// Glitzi und Glitzerspur (`bodies`, gleich in 2D und 3D), „blubb“ und Ankunft (`rideFx`), leise in der Nacht am
// Lichtungsbett (`goodNight`, mitwachsen-schnirkel-look.ts). PZ11 (Öffnen): die kleine Schnecke der Nacht, das Ritual am
// blauen Pilzhut (`bodies`, `heraldFx`, `ajar`, `lacks`, mitwachsen-schnirkel-bote-look.ts); seit dem Review die
// Torplatte als blauer Pilzhut wie in 3D (`plate`) und die Ranken auf dem Torbogen, die sich aufrollen (`gate`,
// mitwachsen-pilztor-2d.ts). PZ12 (Tag, Abend, Nacht): Dunst und Tau am Morgen, Tropfen im Nieselregen, das Glimmen
// der großen Hüte am Abend, ihr Leuchten und die Sporen in der Nacht (`bodies`, mitwachsen-pilze-licht-look.ts). PZ13
// (Das Besondere): die leuchtenden Flecken des Rückblicks mit Glitzis Bogen, die Boten auf der Lichtung, die
// Wimpelkette über dem Bett (`bodies`), ihre Töne (`score`, mitwachsen-pilze-fest-look.ts) und die Reise-Geschichte
// (`goodNight`, mitwachsen-pilze-reise-look.ts). #255 X7b: die Hutklappe zum Lichternetz am Fuß des Weltenpilzes
// (`bodies`, gleich in 2D und 3D, mitwachsen-lichternetz-tuer-look.ts), seit der Regel des Vaters (#327) immer,
// verschlossen ohne `LICHTERNETZ_LIVE`. #352 F5 (Schneckenbahn): die Moosbahn (`rails`), Schnirkel mit Blattwägelchen und
// zweitem Blatt und die Halteplätze (`bodies`), ihre Töne (`rideFx`, mitwachsen-schneckenbahn-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { PILZ_BED } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { HOME_DECOS, homeBoxes, homeFoot } from './mitwachsen-pilze-home-look';
import { probeBodies, type PilzProbe } from './mitwachsen-pilze-probe';
import { weltenpilzBoxes } from './mitwachsen-weltenpilz-look';
import { pilzwallDeco } from './mitwachsen-pilzwall-look';
import { RIESEN_WIDE, kleinBoxes, stielBoxes } from './mitwachsen-pilze-riesen-look';
import { meetScore } from './mitwachsen-pilze-tiere';
import { ORTE_DECOS, orteBodies, orteBoxes, orteScore } from './mitwachsen-pilze-orte-bild';
import {
  HUTRUTSCHE_DECOS,
  hutrutscheBodies,
  hutrutscheBoxes,
  hutrutscheFx,
  startBoxes,
} from './mitwachsen-hutrutsche-look';
import { schnirkelBodies, schnirkelFx, schnirkelGoodNight } from './mitwachsen-schnirkel-look';
import { KARUSSELL_DECOS, karussellBodies, karussellBoxes, karussellFx } from './mitwachsen-karussell-look';
import { SCHIRMCHEN_DECOS, schirmchenBodies, schirmchenBoxes, schirmchenFx } from './mitwachsen-schirmchen-look';
import { boteBodies, boteFx, lacks } from './mitwachsen-schnirkel-bote-look';
import { pilzAjar } from './mitwachsen-pilz-ritual';
import { rankenBoxes } from './mitwachsen-pilztor-2d';
import { PILZHUT_PLATE } from '../../mitwachsen-plate';
import { lichtBodies } from './mitwachsen-pilze-licht-look';
import { festAside, festBodies, festScore } from './mitwachsen-pilze-fest-look';
import { festGoodNight } from './mitwachsen-pilze-reise-look';
import { hutklappeBodies } from './mitwachsen-lichternetz-tuer-look';
import { schneckeBodies, schneckeFx, schneckeRails } from './mitwachsen-schneckenbahn-look';

/**
 * Der Weltenpilz (PZ5): Stiel, Hut, Kuppe und Flecken je Feld des Huts, Quader wie in 3D; auf dem Startplatz der
 * Hutrutsche dazu ihr Moospolster (PZ8)
 */
export const look: DrawDeco = (world, c, x, y) => [...weltenpilzBoxes(world, c, x, y), ...startBoxes(world, c, x, y)];
/** Die Hutrutsche (PZ8): Rinne mit Moosrücken oder als Brücke, Moospolster; wie in 3D */
export const rutsche: DrawDeco = (world, c, x, y) => hutrutscheBoxes(world, c, x, y);
/** Dinge des Zuhauses (PZ3): voll oder gepflückt, gefüllt oder leer, wie in 3D */
export const homeDeco: DrawDeco = (world, c, x, y, at) => homeBoxes(world, c, x, y, at);

/** Zeichenteile des Pilzwalds (Pilzwall, Zuhause, Pilze, Weltenpilz); mit `probe` die Körper der Pilz-Probe rund um die Figur */
export const viewWith = (probe: PilzProbe | null): View2D => ({
  decos: {
    weltenpilz: look, // der Weltenpilz in der Mitte: Stiel, Hut mit Kuppe und den acht Flecken (PZ5)
    pilzwall: pilzwallDeco, // der Pilzwall am Rand: Riesenpilze Stiel an Stiel, davor die Moosbank (PZ2)
    ...Object.fromEntries(HOME_DECOS.map((d) => [d, homeDeco])), // Schirmpilz, Erdbeerbüsche, Tröge (PZ3)
    riesenpilz: (_world, c, x, y) => stielBoxes(c, x, y), // Stiel eines Riesenpilzes; den Hut zeichnet `wide` (PZ4)
    pilzchen: (_world, c, x, y) => kleinBoxes(c, x, y), // kleine Pilze auf dem Moos (PZ4)
    // Stiel der Hüpfhüte und der Krötenstein; Hüte, Pustepilze und Glockenpilze sind Körper (PZ7)
    ...Object.fromEntries(ORTE_DECOS.map((d) => [d, (_world, c, x, y) => orteBoxes(c, x, y)])),
    ...Object.fromEntries(HUTRUTSCHE_DECOS.map((d) => [d, rutsche])), // Hutrutsche und Moospolster (PZ8)
    ...Object.fromEntries(KARUSSELL_DECOS.map((d) => [d, karussellBoxes])), // Karussell: nur Körper (PZ9)
    ...Object.fromEntries(SCHIRMCHEN_DECOS.map((d) => [d, schirmchenBoxes])), // der große Pustepilz (#352 F6)
  },
  rails: schneckeRails, // die Moosbahn der Schneckenbahn (#352 F5)
  wide: RIESEN_WIDE, // die Hüte der Riesenpilze, sortiert in der Reihe ihrer Vorderkante (PZ4)
  crowns: true, // Pilze des Pilzwalls und Hüte der Riesenpilze vor Figur und Tieren scheinen durch (PZ2, PZ4)
  ground: () => null,
  foot: (_world, c, x, y) => homeFoot(c, x, y),
  bedFrame: (c) => (c.biome === 'pilze' ? PILZ_BED : null), // das Pilzbett unter dem Schirmpilz (PZ3)
  // eine Art, die noch niemand getroffen hat, ruft leise (PZ6); ein Ort antwortet (PZ7)
  // das Besondere: Flecken, Kette und Boten (PZ13)
  score: (e) => (e.type === 'meet' ? meetScore(e.voice) : (festScore(e) ?? orteScore(e))),
  // das „pluff“ der Hutrutsche ins Moospolster (PZ8); Schnirkel: „blubb“ beim Anfahren, ein Ton beim Ankommen (PZ10);
  // das Karussell: leise Spieluhr beim Anfahren, ein Ton beim Ankommen (PZ9)
  // die Schneckenbahn (#352 F5): ein weiches Signal beim Anfahren, ein Ton beim Ankommen, die Glocke nur fürs wartende Kind
  // das Schirmchen: ein weiches Hinauf beim Abheben, bei reduzierter Bewegung kurz abblenden (#352 F6)
  rideFx: (e, state) => hutrutscheFx(e) ?? schnirkelFx(e) ?? karussellFx(e) ?? schneckeFx(e, state) ?? schirmchenFx(e),
  // am Lichtungsbett Schnirkel ganz leise, wenn sie in Sichtweite steht (PZ10)
  // in der Nacht nach dem Fest erzählt der Gute-Nacht-Stein einmal die Reise, vor allen Fahrzeugen (PZ13)
  // (beide: die Geschichte zuerst, Schnirkel danach mit ihrem Licht, #298 PZ13 Review)
  goodNight: (state, world) => [festGoodNight(state), schnirkelGoodNight(state, world)].filter((g) => g !== undefined),
  // Orte, die antworten (PZ7): Hüte, Pustepilze, Glockenpilze, Seerosen-Pilze, Glitzerspur, gesprossene Pilze
  bodies: (state, world, at) => [
    ...orteBodies(state, world, at),
    ...hutrutscheBodies(state, world, at), // das Blatt der Hutrutsche mit Kind und Glitzi (PZ8)
    ...schnirkelBodies(state, world, at), // Schnirkel, das Pendel zur Lichtung (PZ10)
    ...karussellBodies(state, world, at), // das Pilzkarussell, das sich am Ort dreht (PZ9)
    ...schneckeBodies(state, world, at), // die Schneckenbahn: Schnirkel, Blattwägelchen, zweites Blatt, Halteplätze (#352 F5)
    ...schirmchenBodies(state, world, at), // das Schirmchen, mit dem das Kind zum Weltenpilz schwebt (#352 F6)
    ...boteBodies(state, world, at), // die kleine Schnecke der Nacht, der Pilzhut im Ritual und das Kind darauf (PZ11)
    ...lichtBodies(state, world, at), // Dunst und Tau am Morgen, Nieselregen, Glimmen am Abend, Leuchten und Sporen (PZ12)
    ...festBodies(state, world, at), // Flecken des Rückblicks, Boten am Tag des Festes, die Wimpelkette (PZ13)
    ...hutklappeBodies(state, world, at), // die Hutklappe zum Lichternetz (#255 X7b), verschlossen ohne `LICHTERNETZ_LIVE`
    ...(probe ? probeBodies(probe, world, state.player.x, state.player.y) : []),
  ],
  // Glitzi fliegt im Bogen um den Weltenpilz und hängt die Wimpelkette auf: der Begleiter so lange nicht daneben (PZ13)
  aside: (state, world, still) => festAside(state, world, still),
  heraldFx: (e) => boteFx(e), // die kleine Schnecke, Schnirkels „blubb“, das „pomf“ und die Melodie (PZ11)
  ajar: (state, reduced) => pilzAjar(state, reduced), // das Pilztor im Ritual (PZ11)
  plate: PILZHUT_PLATE, // die Torplatte als blauer Pilzhut mit hellen Tupfen, wie in 3D (PZ11 Review)
  gate: rankenBoxes, // die Ranken auf dem Torbogen, die sich im Ritual aufrollen (PZ11 Review)
  lacks, // „Noch nicht“ am Pilztor: eine Art, sonst Schnirkel (PZ11)
});
