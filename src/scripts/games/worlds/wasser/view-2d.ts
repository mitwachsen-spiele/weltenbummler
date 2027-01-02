// Zeichenteile der Wasserwelt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wasserwelt. W0 (#235): die
// Körper der See-Probe (mitwachsen-wasser-probe.ts), die beide Ansichten zeichnen (`bodies`), wenn der Entwickler-Schalter
// sie verlangt. W1 (Grundriss): Platzhalter für Stege, Plankenbrücke und den Sockel des Leuchtturms (Quader aus
// mitwachsen-wasser-look.ts, am Haken `drawDeco` des Kerns); Strand, Wiese und Wasser zeichnet der Kern wie überall.
// W4 (Zuhause): das Pfahlhaus mit Dielen, Schilfdach, Pfählen und Stufen, Kokospalmen, Seegras am Ufer und die Tröge aus
// Treibholz (mitwachsen-wasser-home-look.ts, `decos`, mit weichem Fleck `foot`; auf Dielen und Rückwand zuerst das Brett
// des Bodens) und das Bett aus Treibholz (`bedFrame`). W5 (Tiere): die Schwimmer im See (`bodies`,
// mitwachsen-wasser-schwimmer-look.ts), der leise Ruf einer Art, die noch niemand getroffen hat, und Stimme samt Klang
// des ersten Treffens eines Schwimmers (`score`); die Tiere an Land zeichnet der Kern aus ihren Modellen.
// W2 (Riff als Rand): helle, runde Felsen mit nassem Fuß und Schaum (mitwachsen-wasser-riff-look.ts), durchscheinend,
// wo sie die Figur oder ein Tier verdecken (`crowns`, wie die Sandberge der Wüste).
// W7 (Muschelrutsche): Rutschfelsen, Treppe, Startplatz, Rinne aus Muschelplatten und Planschbecken (`decos`), die
// Muschelschale mit Kind und Glitzi und die Spritzringe im Becken (`bodies`, gleich in 2D und 3D), der Platsch mit
// aufsteigenden Blasen (`rideFx`, mitwachsen-wasser-rutsche-look.ts).
// W8 (Glasbodenboot): der Möwenfelsen (`decos`), das Boot mit Kind und Glitzi und das Fenster unter Wasser (`bodies`,
// gleich in 2D und 3D), Tuten und Glocke (`rideFx`, mitwachsen-wasser-boot-look.ts).
// W10b (Muschelboot): Halteplätze aus Treibholz, das Boot mit Kind und Glitzi (`bodies`, gleich in 2D und 3D),
// Plätschern und Ankunft (`rideFx`), leise in der Nacht am Lichtungsbett (`goodNight`, mitwachsen-muschelboot-look.ts).
// W3 (Wasserbild): Glanzbilder, die nur etwa alle halbe Sekunde wechseln, und Schaum am Ufer (`waves`,
// mitwachsen-wasser-bild.ts) statt des wandernden Glitzerns des Kerns.
// W6 (Orte, die antworten): Gezeitenbecken, Lagune und Schilf unten (`decos`, mitwachsen-wasser-orte-look.ts), der
// Leuchtturm, der Wasserfall, die oberen Halme, Fische, Ohr, Blasen und die Flaschenpost (`bodies`, gleich in 2D und 3D),
// das leise Rauschen des Wasserfalls (`score`, mitwachsen-wasser-orte-bild.ts).
// W11 (Öffnen): Muschel, Otter, Wellensteine und das Kind darauf (`bodies`), ihre Töne (`heraldFx`), das Muscheltor im
// Ritual (`ajar`) und „Noch nicht“ an der Torplatte (`lacks`, mitwachsen-otter-look.ts).
// #336 R3a (Tretboot): das Boot und die Bojen (`bodies`, gleich in 2D und 3D, mitwachsen-tretboot-look.ts); der Bogen
// der Brücke über dem Wasser bei den Planken (mitwachsen-wasser-look.ts). Seit R3b der Pelikankopf, Glitzi darauf, die
// Seerosen und die Klippe (mitwachsen-tretboot-see-look.ts) und ein weiches „Plitsch“ beim Ein- und Aussteigen (`score`).
// #255 X2b (Riff): der Tauchsteg am Südufer der Bucht mit Leiter, Algen oder Blasenring und das große Korallentor
// (`bodies`, gleich in 2D und 3D, mitwachsen-riff-tuer-look.ts), seit der Regel des Vaters (#327) immer, verschlossen
// ohne `RIFF_LIVE`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { WASSER_BED } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { probeBodies, type WasserProbe } from './mitwachsen-wasser-probe';
import { WASSER_DECOS, wasserBoxes } from './mitwachsen-wasser-look';
import { HOME_DECOS, deckPlate, homeBoxes, homeFoot } from './mitwachsen-wasser-home-look';
import { swimBodies, wesenScore } from './mitwachsen-wasser-schwimmer-look';
import { meetScore } from './mitwachsen-wasser-tiere';
import { riffDeco } from './mitwachsen-wasser-riff-look';
import { MUSCHEL_DECOS, muschelBodies, muschelDeco, muschelFx } from './mitwachsen-wasser-rutsche-look';
import { bootBodies, bootFx, rockDeco } from './mitwachsen-wasser-boot-look';
import { waves } from './mitwachsen-wasser-bild';
import { muschelbootBodies, muschelbootFx, muschelbootGoodNight } from './mitwachsen-muschelboot-look';
import { ORTE_DECOS, orteDeco } from './mitwachsen-wasser-orte-look';
import { orteBodies, orteScore } from './mitwachsen-wasser-orte-bild';
import { lacks, otterBodies, otterFx } from './mitwachsen-otter-look';
import { wasserAjar } from './mitwachsen-wasser-ritual';
import { tretBodies, tretScore } from './mitwachsen-tretboot-look';
import { tauchstegBodies } from './mitwachsen-riff-tuer-look';

/** Dinge der Wasserwelt: Quader wie in 3D */
export const look: DrawDeco = (_world, c, x, y) => wasserBoxes(c, x, y);
/** Dinge des Zuhauses (W4): voll oder gepflückt, gefüllt oder leer, wie in 3D */
export const homeDeco: DrawDeco = (world, c, x, y, at) => homeBoxes(world, c, x, y, at);
/**
 * Dielen und Rückwand des Pfahlhauses (W4): zuerst das Brett des Bodens (`deckPlate`; 2D zeichnet den Haken `ground` nur
 * auf Böden der Welten ohne Textur, Sand gehört nicht dazu), darauf wie in 3D
 */
export const floored: DrawDeco = (world, c, x, y, at) => [deckPlate(c, x, y), ...(homeBoxes(world, c, x, y, at) ?? [])];

/** Zeichenteile der Wasserwelt: die Schwimmer im See (W5); mit `probe` dazu die Körper der See-Probe rund um die Figur */
export const viewWith = (probe: WasserProbe | null): View2D => ({
  decos: {
    ...Object.fromEntries(WASSER_DECOS.map((d) => [d, look])),
    ...Object.fromEntries(HOME_DECOS.map((d) => [d, homeDeco])),
    diele: floored,
    pfahlhaus: floored,
    riff: riffDeco, // das Riff am Rand: helle, runde Felsen, nasser Fuß mit Schaum (W2)
    ...Object.fromEntries(MUSCHEL_DECOS.map((d) => [d, muschelDeco])), // Muschelrutsche (W7)
    moewenfels: rockDeco, // der Möwenfelsen im See, um ihn fährt das Glasbodenboot (W8)
    ...Object.fromEntries(ORTE_DECOS.map((d) => [d, orteDeco])), // Gezeitenbecken, Lagune, Schilf (W6)
  },
  crowns: true, // Felsen vor Figur, Tieren und Booten scheinen durch (W2, wie die Sandberge der Wüste)
  ground: () => null,
  waves, // Glanz und Schaum auf dem See (W3)
  foot: (_world, c, x, y) => homeFoot(c, x, y),
  bedFrame: (c) => (c.biome === 'wasser' ? WASSER_BED : null), // Bett aus Treibholz im Pfahlhaus (W4)
  bodies: (state, world, at) => [
    ...swimBodies(state, world, at), // Seekühe und Delfine an ihren festen Stellen (W5)
    ...muschelBodies(state, world, at), // die Muschelschale und die Spritzringe im Planschbecken (W7)
    ...bootBodies(state, world, at), // das Glasbodenboot samt Fenster unter Wasser (W8)
    ...muschelbootBodies(state, world, at), // das Muschelboot, das Pendel zur Lichtung (W10b)
    ...orteBodies(state, world, at), // Leuchtturm, Wasserfall, Schilf, Fische, Flaschenpost (W6)
    ...otterBodies(state, world, at), // Muschel, Otter, Wellensteine und das Kind darauf (Öffnung, W11)
    ...tretBodies(state, world, at), // das Tretboot, seine Bojen (#336 R3a), Seerosen und Klippe (R3b)
    ...tauchstegBodies(state, world, at), // der Tauchsteg zum Riff mit dem Korallentor (#255 X2b), verschlossen ohne `RIFF_LIVE`
    ...probeBodies(probe, state.player.x, state.player.y, at),
  ],
  // eine Art, die noch niemand getroffen hat, ruft leise (W5); ein Schwimmer ist getroffen: seine Stimme, das erste
  // Treffen; ein Ort antwortet (W6): nur der Wasserfall rauscht leise; das Tretboot (#336 R3b): „Plitsch“ beim Ein- und
  // Aussteigen
  score: (e) => (e.type === 'meet' ? meetScore(e.voice) : (tretScore(e) ?? orteScore(e) ?? wesenScore(e))),
  // der Platsch am Ende der Rutschfahrt (W7); das Glasbodenboot (W8): Tuten, Glocke am Halt, an dem das Kind wartet;
  // das Muschelboot (W10b): Plätschern beim Anfahren, ein Ton beim Ankommen
  rideFx: (e, state) => muschelFx(e) ?? bootFx(e, state) ?? muschelbootFx(e),
  // am Lichtungsbett das Muschelboot ganz leise, wenn es in Sichtweite steht (W10b)
  goodNight: (state, world) => muschelbootGoodNight(state, world),
  heraldFx: (e) => otterFx(e), // die Otter, die Wellensteine und die Melodie (W11)
  ajar: (state, reduced) => wasserAjar(state, reduced), // das Muscheltor im Ritual (W11)
  lacks, // „Noch nicht“ am Muscheltor: eine Art, sonst ein Otter (W11)
});
