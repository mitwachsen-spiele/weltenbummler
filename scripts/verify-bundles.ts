// Guard-Gate nach dem Build (Teil von npm run verify): Das Spiel lädt schnell und ohne Ballast.
// Das Spiel liegt an der Wurzel (index.html). Andere Seiten (404) laden kein Spiel und kein Three.js und bleiben unter
// einem festen Budget. Die Spielseite lädt beim Start nur ihren eigenen Code (den Kern); Three.js (im Build _astro/three.<hash>.js) kommt
// nur nachträglich per import() und hat eine eigene Grenze, an seine Version gebunden. Die 3D-Ansicht ohne Three.js
// (samt der nachgeladenen Drehung zur Torfront) enthält nichts, was nur eine Welt hinter einem Tor braucht. Jedes
// Welt-Paket (src/scripts/games/worlds/, im Build _astro/welt-<welt>.<hash>.js) misst samt seinem 3D-Teil
// (_astro/welt-<welt>-3d.<hash>.js) eine eigene Grenze, ebenso alles, was der Kern selbst nachlädt.
// Grenzen mit Luft statt Tretmühle: Jede Grenze liegt bei gemessen + gut 10 % (Three.js + 5 %). Angehoben wird erst,
// wenn weniger als 3 % Luft bleiben, und dann wieder auf gemessen + 10 %, mit einem Satz Begründung in der
// Commit-Nachricht. Kein Tagebuch neben den Zahlen: Die Geschichte steht in git. Die wahren/falschen Regeln (kein
// Spiel und kein Three.js außerhalb der Spielseite, Three.js nur per import(), Proben) bleiben fest.
// Logik und Tests: scripts/bundles.ts, scripts/bundles.test.ts

import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { check, type Rule, type Usage } from './bundles.ts';

const DIST = 'dist';
// Spielcode, Three.js und die Anmeldung des Service Workers (die gibt es nur auf der Spielseite)
const GAME_CODE = /larmic-mitwachsen|Mitwachsen|WebGLRenderer|three\.module|serviceWorker/;

export const RULES: Rule[] = [
  // Alle Seiten außer dem Spiel (404) bleiben ohne Spielcode und im festen Budget
  { name: 'Seiten ohne Spiel', pages: /^(?!index\.html$)/, budget: 32 * 1024, forbidden: GAME_CODE },
  {
    name: 'Spiel lädt 3D erst bei Bedarf',
    pages: /^index\.html$/,
    // Kern: Regeln, Welt, 2D-Ansicht und Daten des Spiels; 3D (Three.js) und die Welt-Pakete kommen erst per import().
    // Grenze nach gemessen + 10 % bei 308,3 KB (27.12.2026, #255 X4d: das Ding eines Geheimorts in der Hand,
    // `State.thing`; mit 2,7 % blieb unter der Grenze von 316,9 KB weniger als 3 % Luft). Nach dem Review liegen die
    // Modelle der Dinge im Paket (`WorldPack.things`): gemessen 307,7 KB, mit 2,9 % unter 316,9 KB weiter weniger als
    // 3 % Luft, darum bleibt die Grenze
    budget: 339.1 * 1024,
    // Probe: Der Höhlenhimmel der Grotte steht nur in ihrem Welt-Paket (GROTTE_COLORS.sky)
    forbidden: /WebGLRenderer|three\.module|#4a4370/,
  },
  {
    name: 'Three.js',
    pages: /^index\.html$/,
    // nur per import() erreichbar (kommt es beim Laden, meldet das Gate es), in eigener Datei three.<hash>.js
    chunks: /\/three\.[\w-]+\.js$/,
    // An die Version von Three.js gebunden (0.187): gemessen 530 152 Bytes (517,7 KB), dazu 5 % Luft.
    // Wächst es mit einem Update von Three.js, hier neu messen und wieder auf gemessen + 5 % setzen
    budget: 544 * 1024,
    forbidden: /larmic-mitwachsen|Mitwachsen/,
  },
  {
    name: '3D-Ansicht',
    pages: /^index\.html$/,
    parts: [
      // 3D-Ansicht samt Zugängen, ohne Three.js (eigene Regel oben)
      { chunks: /\/mitwachsen-3d\.[\w-]+\.js$/, after: /\/three\.[\w-]+\.js$/ },
      // Drehung zur Torfront: kommt erst nach der 3D-Ansicht, wenn die Figur einem Tor nah ist (`NEAR_GATE`)
      { chunks: /\/mitwachsen-turn-3d\.[\w-]+\.js$/, after: /\/mitwachsen-3d\.[\w-]+\.js$/ },
    ],
    // Gemessen 95,5 KB (mit feinen Flächen: Muster und Leuchten im Shader, feine Kronen, Pflanzen der Torhäuser;
    // vorher 92,5 KB): unter 3 % Luft, darum Grenze nach gemessen + 10 %. #188 F2: glatte Bänder der Feinteile in der
    // Geometrie (`Geo.ribbon`) brachten 102,8 KB, 2,2 % Luft unter der Grenze von 105,1 KB, darum gemessen + 10 %
    budget: 113.1 * 1024,
    // Three.js liegt nur in seiner eigenen Datei. Proben: Das Leuchten der Eiszapfen gibt es nur im 3D-Teil der
    // Eis-Welt (ICE_GLOW in worlds/eis/view-3d-gate.ts), den Höhlenhimmel nur im Paket der Grotte
    forbidden: /WebGLRenderer|three\.module|#7fd6ff|#4a4370/,
  },
  {
    name: 'Welt-Paket Eis',
    pages: /^index\.html$/, // nur die Spielseite lädt Welt-Pakete
    parts: [
      // Gletscherkessel, Regeln des Pinguins, der Schlitten (Strecke, Bild; seine Fahrregeln im Paket der Fahrzeuge),
      // Zeichenteile der 2D-Ansicht und Modelle der Eis-Tiere
      { chunks: /\/welt-eis\.[\w-]+\.js$/ },
      // 3D-Teil: kommt erst nach der 3D-Ansicht (Three.js, Baukasten der Zugänge) und dem Paket der Welt
      { chunks: /\/welt-eis-3d\.[\w-]+\.js$/, after: /\/(mitwachsen-3d|welt-eis)\.[\w-]+\.js$/ },
    ],
    // Gemessen 91,7 KB nach der Feinen Grafik (Issue 13; vorher 85,6 KB mit Fülle im Schnee, Issue 16, Rodelberg samt
    // Rodelreifen, Issue 50, Spielorten, Issue 52, und der Schneeraupe, Issue 54): unter 3 % Luft, darum Grenze nach
    // gemessen + 10 % (Issue 17). #175 Aufgabe D4: Schlitten, Schneeraupe und Rodelreifen fahren auf dem gemeinsamen
    // Bogen-Modul (bend.ts samt curve.ts, die Treppe auf dem Bogen bend-stair.ts, Lage bend-pose.ts, die feinen Spuren
    // band-fine.ts, die Runde mit Überhang, Piste und Rinne als Quader) brachte 111,8 KB (114 461 Bytes) über die Grenze
    // von 100,9 KB, darum gemessen + 10 %. #197 Aufgabe H1: die runde Schleife der Schneeraupe (loop-round.ts,
    // loop-level.ts) und die runde Schneespur des Schlittens brachten 127,8 KB (130 858 Bytes) über die Grenze von
    // 123,0 KB, darum gemessen + 10 %
    // Gemessen 147,0 KB (01.01.2027, #352 F4: glatte Rutschen über den gemeinsamen Baustein slide-slope.ts und den
    // Keil je Feld aus cell-strip.ts): über der Grenze von 140,6 KB, darum gemessen + 10 %
    budget: 161.7 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Höhle',
    pages: /^index\.html$/,
    parts: [
      // Kristallgrotte (Lage, Gelände, Zuhause, Licht, Portal am See, Fundorte der Höhlen-Tiere, Pilzbeete, Tropfquelle,
      // Tropfmoos), ihr Schmuck (Säulen-Glockenspiel mit Fledermaus-Runde, Grottenolm am Steg, Tropfsteine), ihre Füllung
      // (Stalagmiten-Gruppen, Kristallbüsche, Felsbrocken, Felsinseln, Pfützen, Moos und Farn, Lehmhang) und Fülle
      // (Kristallfelder, Adern, Leuchtmoos, Wasserfall am See, Ufersteine), Sammelstellen (Funke über vollen Beeten, Glitzern
      // der fernen Tropfquelle), die kleinen Lichtgeister (Verstecken an den Säulen, Kichern, Klangstein), die Tupfspinnen
      // (Netze als Harfe, Gruß der Spinne, Leuchten der Perlen), ihr Licht
      // (Ränder im Dunkel, Lichtkreis, Kristall-Laterne, Dunkelmaske), Zeichenteile der 2D-Ansicht und Modelle der Höhlen-Tiere; geholt
      // nah am Höhlentor, mit offenem Tor oder vor einem Halt des Zugs; dazu das Hau-ruck am
      // Höhlentor (Regeln, Hände auf dem Stein, Fledermaus, Glühwürmchen, Töne)
      { chunks: /\/welt-hoehle\.[\w-]+\.js$/ },
      // 3D-Teil: kommt erst nach der 3D-Ansicht und dem Paket der Welt
      { chunks: /\/welt-hoehle-3d\.[\w-]+\.js$/, after: /\/(mitwachsen-3d|welt-hoehle)\.[\w-]+\.js$/ },
    ],
    // Gemessen 80,4 KB (mit den vier Spielorten, Issue 56: Leuchtpilze, Kristalltürmchen, Zahlen-Kristalle, Echo-Wand;
    // vorher 73,3 KB): unter 3 % Luft, darum Grenze nach gemessen + 10 %. #197 Aufgabe H3: Die Grotte plant den runden
    // Bogen der Grubenbahn (`slantLine` und `roundPath` aus den gemeinsamen Teilen bend-slant und curve, die das Paket
    // vorher nicht lud) und hält um ihn Platz: 92,9 KB (95 114 Bytes, vorher 85,9 KB) über der Grenze von 88,4 KB,
    // darum gemessen + 10 %. #255 X1e: Toks Seil an der wachen Tür zum Garten oben brachte 99,2 KB, 2,9 % Luft unter
    // der Grenze von 102,2 KB, darum gemessen + 10 %
    budget: 109.1 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Wolken',
    pages: /^index\.html$/,
    parts: [
      // Wolkenwelt hinter dem Wolkentor (Plan docs/games/wolkenwelt.md), Lieferungen 1 und 2: Lage, Himmel, vier Inseln
      // mit Wolkenwulst, Regenbogenbrücken A, B und C mit Geländer, Zuhause (Wolkenbett, Wolkentrog, Wolkenschale,
      // Regenbogendach, Gieß-Wölkchen, Wolkenklee, Klangstein), Regenbogenbüsche, Schleife der Glitzerblase, Wohnorte und
      // Modelle der vier ersten Arten und die Zeichenteile der 2D-Ansicht; Lieferung 3: Glitzi als Bote (Regeln, Modell,
      // Bild und Ton, Spielstand) und das Glitzerfeuer am Wolkentor; Lieferung 4: Glitzi als Fahrzeug (erster Flug,
      // Pendel, Körper und Töne), Klangstein des Tors, Portal; #33: Glitzi bleibt als Begleiter (Flug von jedem Bett,
      // nebenher fliegen, voraus führen, Flügelschlag, Glitzerspur, Sternschnuppe); Lieferung 5: Regenbogenberg,
      // Sternwolke, Brücken D und E, Trage-Wölkchen (Strecken, Körper, Töne), Modelle der vier neuen Arten, neue Freunde;
      // #34: Brückenschalter (Regeln, Spielstand, Schleier, laufender Regenbogen, Töne); #35: Wolkenschafe und
      // Sternchen 1–9 (Regeln, Spielstand, Bild, Ziffern, Töne); #26: Spielorte (Trampolin, Rutsche, Glitzerbrunnen,
      // Sternenteich, Pusteblumen) und Festfahrt; Umbau U5 #49: Layout V2 und flache Füllung (Wolkenblumen, Sternstaub,
      // Sternlaternen); #27: Glitzerblase (Strecke, Besuche, Zahlensteine, Körper, Regenbogenring, Töne); #71: Papierdrache
      // am Pfahl und Rad des Pfaus; geholt, sobald
      // das Wolkentor eine Rolle spielt
      { chunks: /\/welt-wolken\.[\w-]+\.js$/ },
      // 3D-Teil: kommt erst nach der 3D-Ansicht und dem Paket der Welt
      { chunks: /\/welt-wolken-3d\.[\w-]+\.js$/, after: /\/(mitwachsen-3d|welt-wolken)\.[\w-]+\.js$/ },
    ],
    // Gemessen 113,8 KB (23.12.2026, #217 Aufgabe 10: Glitzis Flug zum Fuß der Treppe fragt auch, ob der Sandsegler mit
    // den Erdmännchen dort wartet, mitwachsen-foot.ts mit mitwachsen-erdmaennchen-save.ts): unter 3 % Luft (2,4 %), darum
    // gemessen + 10 %
    // Gemessen 132,2 KB (01.01.2027, #352 F4: glatte Rutschen über den gemeinsamen Baustein slide-slope.ts und den
    // Keil je Feld aus cell-strip.ts): über der Grenze von 125,2 KB, darum gemessen + 10 %
    budget: 145.4 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Lava',
    pages: /^index\.html$/,
    parts: [
      // Lava-Welt hinter dem Lavator (Plan docs/games/lavawelt.md, #96), Aufgabe 1: Grundriss (Bucht, Dampftal mit
      // Platzhalter-Zuhause, Glutsee mit Insel, Glutfluss, Krustensaum, Terrassen, Säulenfeld, Brücken mit Steinknubbeln,
      // Ring des Stapftopfs, Plätze für Drehkran und Ballon) und die Zeichenteile; Aufgabe 2: Zuhause im Dampftal;
      // Aufgabe 4: Glutsteine, Laternen, Steinxylophon; Aufgabe 5: Pünktchen, Plattenreihe, Glutkaskade; Aufgabe 9:
      // Wetter und Licht; Aufgabe 6: der Glutballon (Strecke, Halte, Modell, Bild und Ton, Pünktchen am Halt, samt
      // geteilten Stücken der Fahrzeuge: ride-kit, ride-save, track); Aufgabe 7: der Stapftopf (dazu `flight` und
      // `mitwachsen-digits`); Aufgabe 8: der Drehkran; Aufgabe 3: die acht Tierarten (Modelle, Lieblingsorte, Begegnung);
      // Aufgabe 12: freigeschaltet (`LAVA_LIVE`), geholt, sobald Pünktchen kommen kann oder das Lavator eine Rolle spielt;
      // Aufgabe 18: Krustensaum und Fülle am Boden (seit #125 Aufgabe 4 feste Orte statt Streu)
      { chunks: /\/welt-lava\.[\w-]+\.js$/ },
      // 3D-Teil: kommt erst nach der 3D-Ansicht und dem Paket der Welt
      { chunks: /\/welt-lava-3d\.[\w-]+\.js$/, after: /\/(mitwachsen-3d|welt-lava)\.[\w-]+\.js$/ },
    ],
    // Grenze nach gemessen + 10 % bei 14,8 KB (Aufgabe 4, Lavarand und Brücken; Plan: Ziel 60–90 KB für die ganze
    // Welt); zuletzt gemessen 15,2 KB (Aufgabe 4 fertig: Ton je Platte im Grundriss, Lava wie Honig in 3D aus #100), gut
    // 7 % Luft. Gemessen 25,4 KB (04.12.2026, Aufgabe 9, Wetter und Licht: Geysire, Kochtopfberg, Blasen, Glutbäume,
    // Herdplatte, Töne, auf Aufgabe 4): über der Grenze, darum gemessen + 10 %. Gemessen 39,8 KB (04.12.2026,
    // Aufgabe 6, Glutballon samt geteilten Stücken der Fahrzeuge, auf Aufgabe 9): über der Grenze, gemessen + 10 %.
    // Gemessen 51,5 KB (04.12.2026, Aufgabe 5, Pünktchen samt Modell, Stein, Plattenreihe und Glutkaskade, auf
    // Aufgabe 6): über der Grenze, darum gemessen + 10 %. Gemessen 61,8 KB (04.12.2026, Aufgabe 7, Stapftopf mit Regeln,
    // Halt und Zahlensteinen, Modell, Bild und Ton, dazu die mit dem Wolken-Paket geteilten Bausteine `flight` und
    // `mitwachsen-digits`, auf Aufgabe 5): über der Grenze, darum gemessen + 10 %. Gemessen 65,4 KB (04.12.2026, Aufgabe 2,
    // Zuhause im Dampftal, auf Aufgabe 7): 3,8 % Luft, Grenze unverändert. Gemessen 71,3 KB
    // (04.12.2026, Aufgabe 8, Drehkran mit Regeln, Mast und Halt, Modell, Bild und Ton, auf Aufgabe 2): über der Grenze,
    // darum gemessen + 10 %. Gemessen 77,8 KB (04.12.2026, Aufgabe 3, die acht Tierarten mit Tricks beim Treffen, auf
    // Aufgabe 8): unter der Grenze, unverändert. Gemessen 91,6 KB (04.12.2026, Aufgabe 10, Spielorte, Obsidianrutsche,
    // Gute Nacht und Festfahrt des Glutballons, auf Aufgabe 3): über der Grenze, darum gemessen + 10 %. Gemessen
    // 100,6 KB (04.12.2026, Aufgabe 14, mit dem Ballon zum Tor: Strecken von jedem Bett, Weg hinaus `wayOut`, Lockruf,
    // Pünktchen führt, auf Aufgabe 19): unter 3 % Luft, darum gemessen + 10 %. Gemessen 109,3 KB (05.12.2026, Aufgabe 18,
    // Krustensaum in eigener Farbe und Fülle am Boden: Glutblumen, Bernsteinsteine, Dampflöcher, Farn, Gras, Moos,
    // Kiesel, auf Aufgabe 15): 1,3 % Luft, darum gemessen + 10 %. Gemessen 122,5 KB (06.12.2026, #137 Aufgabe 2, kein
    // stummer Platz: Glutstern mit Feuerfontäne, Dampfgarten, Dampfloch, Becken, Blubberschlamm und Plattenreihe
    // antworten, auf #137 Aufgabe 1 mit 116,8 KB): über der Grenze, darum gemessen + 10 %. Gemessen 135,1 KB
    // (138 316 Bytes, 13.12.2026, #168 Aufgabe C5: das Topfboot fährt nach dem Aussteigen per Antippen leer weiter, dazu
    // `runOf` aus dem Ride-Kit; vorher 134,7 KB): über der Grenze, darum gemessen + 10 %. #188 F2: Rutschen als glatte
    // Bänder (ribbon.ts) brachten 148,7 KB (152 303 Bytes) über die Grenze von 148,6 KB, darum gemessen + 10 %
    // Gemessen 167,8 KB (01.01.2027, #352 F4: glatte Rutschen über den gemeinsamen Baustein slide-slope.ts und den
    // Keil je Feld aus cell-strip.ts): über der Grenze von 163,6 KB, darum gemessen + 10 %
    budget: 184.6 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Wald',
    pages: /^index\.html$/,
    parts: [
      // Wald-Welt „Der Baumwald“ hinter dem Tor im Spechtbaum (Plan docs/games/waldwelt.md, #147), Aufgabe 1: Gegend,
      // Grundriss und Bäume (Waldkessel mit Riesenbaum auf dem Hügel, Wurzeln und Wurzelbogen, Ringweg, Bach mit
      // Trittsteinen und Biberdamm, Biberteich, Baumgruppen, Waldweg vom Gang, Zuhause im hohlen Baumfuß) und die
      // Zeichenteile; Aufgabe 2: Rand (Tannendickicht mit Dachplatte, Moos und Nebel, Ringweg mit Blättern, Waldluft in
      // 3D); Aufgabe 3: feine Bäume (Krone des Riesenbaums, Spechtlöcher, hohler Baum mit Baumhaus und Laterne,
      // Blätterdecke); Aufgabe 4: die acht Tierarten (Modelle, Lieblingsorte, Spechte im Riesenbaum, Begegnung, Biberburg,
      // Weidenstumpf, Eicheln im Futtertrog); Aufgabe 5: die Orte, die antworten (Wurzelbogen, Rindenschiffchen,
      // Laubhaufen, Klanghölzer, Zahlenpfad, Beerenhecken; Regeln, Bild und Töne), begehbare Wurzeln, niedriger Baum;
      // Aufgabe 6: die Eichelgondel (Runde, Station, Baumscheiben, Modell, Bild und Töne; dazu erstmals die gemeinsamen
      // Teile curve, flight, glide-clock und track, die der Kern nicht lädt); Aufgabe 7: der Traktor (Halte, Weg über die
      // Felder, Glättung, Tempo in engen Kurven, Modell, Bild, Beeren und Töne); Aufgabe 8: Wetter, Abend und Gute Nacht
      // (Sonnenflecken, Blätterwind, Herbstregen, Pfützen, Licht im Baumhaus, Blatt der guten Nacht, „hu-hu“); Aufgabe 9:
      // die Öffnung (der alte Specht, Traktor vom Bett über die Baumscheibe, Ritual, goldenes Blatt); Aufgabe 12:
      // freigeschaltet (`WALD_LIVE`), geholt, sobald der Specht kommen kann (`waldWanted`) oder das Tor eine Rolle spielt
      { chunks: /\/welt-wald\.[\w-]+\.js$/ },
      // 3D-Teil: kommt erst nach der 3D-Ansicht und dem Paket der Welt
      { chunks: /\/welt-wald-3d\.[\w-]+\.js$/, after: /\/(mitwachsen-3d|welt-wald)\.[\w-]+\.js$/ },
    ],
    // Gemessen 165,1 KB (28.12.2026, #255 X6e: die Damm-Aufgabe am Biberteich, Regeln, Bild und Töne in
    // worlds/wald/mitwachsen-damm*.ts; die Hub-Seite rechnete mit 15 bis 25 KB), nur 0,8 % Luft zu 166,5 KB, darum
    // gemessen + 10 %
    budget: 181.6 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Sand',
    pages: /^index\.html$/,
    parts: [
      // Wüstenwelt „Sandwelt“ hinter dem Sandtor (Plan docs/games/wuestenwelt.md, #217): Grundriss mit Platzhaltern
      // (Aufgabe 2), Sandberge mit Sandfahnen (Aufgabe 2b), die Oase ums Zeltbett (Aufgabe 3), die acht Tierarten mit
      // feinen Modellen und Lieblingsorten (Aufgabe 4), die Orte, die antworten (Aufgabe 5), die Dünenrutsche (Aufgabe 6),
      // die Dattelbahn (Aufgabe 8), der Sandsegler (Aufgabe 9), die Öffnung mit den Erdmännchen (Aufgabe 10) und die
      // Pyramide außen mit Feuerschalen und Sturmglocke (Aufgabe 11), Buddelstellen (Aufgabe 11b) und Eingang mit den
      // Pharaonenkatzen (Aufgabe 11c); Aufgabe 14: freigeschaltet (`SAND_LIVE`), geholt, sobald die
      // Erdmännchen kommen können (`sandWanted`) oder das Sandtor eine Rolle spielt
      { chunks: /\/welt-sand\.[\w-]+\.js$/ },
      // 3D-Teil: kommt erst nach der 3D-Ansicht und dem Paket der Welt
      { chunks: /\/welt-sand-3d\.[\w-]+\.js$/, after: /\/(mitwachsen-3d|welt-sand)\.[\w-]+\.js$/ },
    ],
    // Gemessen 245,4 KB (29.12.2026, #336 R2: Boden, Gruppen, Steppenläufer, Sandrose), über der Grenze 238,3 KB,
    // darum gemessen + 10 %
    budget: 269.9 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Pyramide',
    pages: /^index\.html$/,
    // Die Pyramide von innen (#234, eine Gegend in der Wüste): P3b baut die Gegend in der freien Stelle der Wüste, seit P4
    // mit allen drei Etagen-Karten (das Neutrale aus mitwachsen-inside.ts liegt mit im Paket, ohne die Prüfungen der Pläne), seit P5 die Regeln drinnen, nur mit `PYRAMIDE_LIVE`
    // (seit P11 an) oder `?entwickler=sand&innen=1`; geholt erst ab Stufe 4 mit offenem Sandtor (`insideWanted`)
    parts: [
      { chunks: /\/welt-pyramide\.[\w-]+\.js$/ },
      // 3D-Teil (P6): die eigene Ansicht drinnen über die Schulter und (P8) von oben (neutral aus mitwachsen-inside-3d.ts,
      // dazu Kamera und Aussehen, die er mit dem Test-Gang in einer gemeinsamen Datei teilt); kommt erst nach der
      // 3D-Ansicht und dem Paket
      { chunks: /\/welt-pyramide-3d\.[\w-]+\.js$/, after: /\/(three|mitwachsen-3d|welt-pyramide)\.[\w-]+\.js$/ },
    ],
    // Gemessen 81,1 KB (83 037 Bytes, 26.12.2026, #255 X3b: das Neutrale drinnen wuchs um das Bauen in Schritten für alle
    // Orte, `placeCells`, `placeRooms`, `beingsOnPlan`, `stairsBuilt`; unter der Grenze von 81,7 KB blieben 0,7 % Luft):
    // gemessen + 10 % (Plan: mit allen Etagen, Wesen und Ansicht zusammen 60 bis 100 KB)
    budget: 89.2 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Garten',
    pages: /^index\.html$/,
    // Der Garten oben (#255 X1, der Geheimort der Grotte an der Stelle weit weg): seit Schritt b der Wurzeltunnel mit
    // Aussehen, Regeln drinnen und den Tropfis, seit Schritt c auch Moosstufen und Glashaus mit Knospis, seit Schritt d
    // der Garten im Lichtschacht mit Sonnenblume, Geschichte und Korb-Aufzug (das Neutrale aus
    // mitwachsen-inside*.ts teilt es mit der Pyramide), nur mit
    // `GARTEN_LIVE` oder `?entwickler=hoehle&innen=1`; kein Bedarf holt es. Die Tür draußen liegt im Paket der Grotte
    parts: [
      { chunks: /\/welt-garten\.[\w-]+\.js$/ },
      // 3D-Teil: die eigene Ansicht drinnen über der Schulter und von oben (neutral aus mitwachsen-inside-3d.ts); kommt
      // erst nach der 3D-Ansicht und dem Paket
      { chunks: /\/welt-garten-3d\.[\w-]+\.js$/, after: /\/(three|mitwachsen-3d|welt-garten)\.[\w-]+\.js$/ },
    ],
    // Gemessen 82,5 KB (26.12.2026, #255 X1d: dazu Zone 4 mit Sonnenblume, die Geschichte mit Gießen, Lichtfängern,
    // Album und Blütenblättern, der Korb-Aufzug; über der Grenze von 71,9 KB aus X1c): Grenze nach gemessen + 10 %
    // (Hub-Seite: der ganze Garten 55 bis 90 KB; davor 65,3 KB in X1c)
    budget: 90.8 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Eisgrotte',
    pages: /^index\.html$/,
    // Die Eisgrotte (#255 X3, der Geheimort der Eis-Welt an der Stelle weit weg): seit Schritt b der Eisgang mit
    // Aussehen, Regeln drinnen und der Eiskrümel-Familie (das Neutrale aus mitwachsen-inside*.ts teilt es mit Pyramide und
    // Garten), nur mit `EISGROTTE_LIVE` oder `?entwickler=eis&innen=1`; kein Bedarf holt es. Der Spalt draußen liegt im
    // Paket der Eis-Welt
    parts: [
      { chunks: /\/welt-eisgrotte\.[\w-]+\.js$/ },
      // 3D-Teil: die eigene Ansicht drinnen über der Schulter und von oben (neutral aus mitwachsen-inside-3d.ts); kommt
      // erst nach der 3D-Ansicht und dem Paket
      { chunks: /\/welt-eisgrotte-3d\.[\w-]+\.js$/, after: /\/(three|mitwachsen-3d|welt-eisgrotte)\.[\w-]+\.js$/ },
    ],
    // Gemessen 85,4 KB (26.12.2026, #255 X3d: alle vier Zonen mit Wesen, Geschichte, Schmelzwand, samt dem Neutralen
    // drinnen); Grenze nach gemessen + 10 % beim Anheben in X3d (Hub-Seite: die ganze Eisgrotte 55 bis 85 KB)
    budget: 94.0 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Glutküche',
    pages: /^index\.html$/,
    // Die Glutküche (#255 X4, der Geheimort der Lava-Welt an der Stelle weit weg): seit Schritt b der warme Gang mit
    // Aussehen, Regeln drinnen, den Fünkchen und den Töpfen der Topf-Orgel, seit Schritt c Backstube und Speisesaal mit
    // der Mühle (das Neutrale aus mitwachsen-inside*.ts teilt es mit Pyramide, Garten und Eisgrotte), nur mit `GLUTKUECHE_LIVE` oder `?entwickler=lava&innen=1`; kein Bedarf holt
    // es. Die Ofenklappe draußen liegt im Paket der Lava-Welt
    parts: [
      { chunks: /\/welt-glutkueche\.[\w-]+\.js$/ },
      // 3D-Teil: die eigene Ansicht drinnen über der Schulter und von oben (neutral aus mitwachsen-inside-3d.ts); kommt
      // erst nach der 3D-Ansicht und dem Paket
      { chunks: /\/welt-glutkueche-3d\.[\w-]+\.js$/, after: /\/(three|mitwachsen-3d|welt-glutkueche)\.[\w-]+\.js$/ },
    ],
    // Gemessen 93,2 KB (27.12.2026, #255 X4d: dazu die Küchenhalle mit Kessel, Oma Glimm, Blasebalg, der Geschichte, dem
    // Album der Kekse und der Durchreiche, samt dem Neutralen drinnen; über der Grenze von 83,1 KB aus X4c): Grenze nach
    // gemessen + 10 % (Hub-Seite: die ganze Glutküche 60 bis 95 KB)
    budget: 102.5 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Wolkenschloss',
    pages: /^index\.html$/,
    // Das Wolkenschloss (#255 X5, der Geheimort der Wolkenwelt an der Stelle weit weg): seit Schritt b die Wolkenwege mit
    // Aussehen, Regeln drinnen, Sprung und Pendel-Wölkchen und dem Aufzug-Wölkchen (das Neutrale aus mitwachsen-inside*.ts
    // teilt es mit Pyramide, Garten, Eisgrotte und Glutküche), nur mit `WOLKENSCHLOSS_LIVE` oder
    // `?entwickler=wolken&innen=1`; kein Bedarf holt es. Das Aufzug-Wölkchen draußen liegt im Paket der Wolkenwelt
    parts: [
      { chunks: /\/welt-wolkenschloss\.[\w-]+\.js$/ },
      // 3D-Teil: die eigene Ansicht drinnen über der Schulter und von oben (neutral aus mitwachsen-inside-3d.ts); kommt
      // erst nach der 3D-Ansicht und dem Paket
      {
        chunks: /\/welt-wolkenschloss-3d\.[\w-]+\.js$/,
        after: /\/(three|mitwachsen-3d|welt-wolkenschloss)\.[\w-]+\.js$/,
      },
    ],
    // Gemessen 100,9 KB (28.12.2026, #255 X5d: dazu der Glockensaal mit der Geschichte, den Federn in der Hand, dem
    // Federvögelchen und der Kuschelwand), Grenze gemessen + 10 %
    budget: 111.0 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Biberbau',
    pages: /^index\.html$/,
    // Der Biberbau (#255 X6, der Geheimort der Wald-Welt an der Stelle weit weg): seit Schritt b der Dammtunnel mit
    // Aussehen, Regeln drinnen und den Moospuscheln (das Neutrale aus mitwachsen-inside*.ts teilt er mit Pyramide, Garten,
    // Eisgrotte, Glutküche und Wolkenschloss), nur mit `BIBERBAU_LIVE` oder `?entwickler=wald&innen=1`; kein Bedarf holt
    // ihn. Der runde Eingang draußen liegt im Paket der Wald-Welt
    parts: [
      { chunks: /\/welt-biberbau\.[\w-]+\.js$/ },
      // 3D-Teil: die eigene Ansicht drinnen über der Schulter und von oben (neutral aus mitwachsen-inside-3d.ts); kommt
      // erst nach der 3D-Ansicht und dem Paket
      { chunks: /\/welt-biberbau-3d\.[\w-]+\.js$/, after: /\/(three|mitwachsen-3d|welt-biberbau)\.[\w-]+\.js$/ },
    ],
    // Gemessen 95,0 KB (28.12.2026, #255 X6d: dazu der Wohnkessel mit Nest, Spielecke und Lichterkette, die Geschichte
    // mit Moos und Stöckchen in der Hand und den drei Löchern, die Biberkinder und die Hintertür), über der Grenze von
    // 85,8 KB (X6c: 78,0 KB): Grenze nach der Regel gemessen + 10 % (Hub-Seite: der ganze Biberbau 50 bis 80 KB, wie die
    // Glutküche und das Wolkenschloss mit ihrer Geschichte darüber)
    budget: 104.5 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Lichternetz',
    pages: /^index\.html$/,
    // Das Lichternetz (#255 X7, der Geheimort der Pilzwelt an der Stelle weit weg): seit Schritt b die Fadengänge mit
    // Aussehen, Regeln drinnen und Glimmer, der vorausgeht (das Neutrale aus mitwachsen-inside*.ts teilt es mit den
    // anderen Geheimorten), nur mit `LICHTERNETZ_LIVE` oder `?entwickler=pilze&innen=1`; kein Bedarf holt es; seit
    // Schritt c Knollenkeller und Lamellensaal mit den Knollos; seit Schritt d das Herz mit der Schleierdame, die
    // Geschichte (Knoten, Fäden, Herzknoten, Sporen) und der Fadenvorhang. Die Hutklappe draußen liegt im Paket der
    // Pilzwelt, auch das Andenken (der Fadenring am Weltenpilz)
    parts: [
      { chunks: /\/welt-lichternetz\.[\w-]+\.js$/ },
      // 3D-Teil: die eigene Ansicht drinnen über der Schulter und von oben (neutral aus mitwachsen-inside-3d.ts); kommt
      // erst nach der 3D-Ansicht und dem Paket
      { chunks: /\/welt-lichternetz-3d\.[\w-]+\.js$/, after: /\/(three|mitwachsen-3d|welt-lichternetz)\.[\w-]+\.js$/ },
    ],
    // Gemessen 95,4 KB (02.01.2027, #255 X7d: Herz, Schleierdame, Geschichte und Fadenvorhang): über der Grenze von
    // 87,5 KB, darum gemessen + 10 %. Plan: das ganze Lichternetz 55 bis 90 KB; es liegt damit gut 5 KB darüber, wie die
    // Wasserwelt und der Pilzwald über ihrem Plan
    budget: 105.0 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Riff',
    pages: /^index\.html$/,
    // Das Riff (#255 X2, der Geheimort der Wasserwelt an der Stelle weit weg): seit Schritt b das Flachriff mit Aussehen,
    // Regeln drinnen und den Lichterfischen (das Neutrale aus mitwachsen-inside*.ts teilt es mit den anderen
    // Geheimorten), nur mit `RIFF_LIVE` oder `?entwickler=wasser&innen=1`; kein Bedarf holt es. Der Tauchsteg draußen
    // samt Korallentor liegt im Paket der Wasserwelt
    parts: [
      { chunks: /\/welt-riff\.[\w-]+\.js$/ },
      // 3D-Teil: die eigene Ansicht drinnen über der Schulter und von oben (neutral aus mitwachsen-inside-3d.ts); kommt
      // erst nach der 3D-Ansicht und dem Paket
      { chunks: /\/welt-riff-3d\.[\w-]+\.js$/, after: /\/(three|mitwachsen-3d|welt-riff)\.[\w-]+\.js$/ },
    ],
    // Gemessen 73,8 KB (02.01.2027, #255 X2b: das Flachriff mit Aussehen, Regeln drinnen und den Lichterfischen, samt
    // dem Neutralen drinnen), Grenze gemessen + 10 % (Plan: das ganze Riff 70 bis 110 KB)
    budget: 81.2 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Wasser',
    pages: /^index\.html$/,
    parts: [
      // Wasserwelt hinter dem Muscheltor (Plan docs/games/wasserwelt.md, #235): W0 die See-Probe für die Bildrate (mit
      // `?entwickler=wasser&probe=…`), W1 der Grundriss (Strand, See, Insel, Brücke, Stege, Riff) mit Platzhaltern im
      // Bild, W4 das Zuhause (Pfahlhaus, Kokospalmen, Seegras, Tröge aus Treibholz), W5 die Tiere (Modelle der acht Arten,
      // Lieblingsorte, Begegnung samt dem gemeinsamen Modul `mitwachsen-meet.ts`, die Schwimmer im See), W2 das Riff als
      // Rand (Höhe, Felsen, nasser Fuß mit Schaum), W7 die Muschelrutsche (Bau, Fahrt, Bild, Ton samt dem gemeinsamen
      // Bogen-Modul und dem gemeinsamen Weg der Rutschen `mitwachsen-ride-slide.ts`), W8 das Glasbodenboot (Runde,
      // Halte, Möwenfelsen, Boot, Fenster unter Wasser, Ton; das Tempo aus dem Bogen `paceOf`), W10b das Muschelboot
      // (Halte, Modell, Bild, Ton; dazu die gemeinsamen Module für Bodenfahrzeuge `mitwachsen-ride-ground.ts`,
      // `mitwachsen-ride-tor.ts` und neu `mitwachsen-ride-pendel.ts`, die das Paket mit der Wüste teilt), W6 die Orte, die
      // antworten (Regeln, Bau, Leuchtturm, Wasserfall, Fischschwarm, Gezeitenbecken, Schilf, Flaschenpost), W11 das
      // Öffnen (die Otter als Bote, Muschel, Morgen, Wellensteine, Ritual, Bild und Ton der Öffnung); W12: freigeschaltet
      // (`WASSER_LIVE`), geholt, sobald die Otter kommen können (`wasserWanted`) oder das Muscheltor eine Rolle spielt
      { chunks: /\/welt-wasser\.[\w-]+\.js$/ },
      // 3D-Teil: kommt erst nach der 3D-Ansicht und dem Paket der Welt
      { chunks: /\/welt-wasser-3d\.[\w-]+\.js$/, after: /\/(mitwachsen-3d|welt-wasser)\.[\w-]+\.js$/ },
    ],
    // Gemessen 153,2 KB (27.12.2026, W11: das Öffnen, gut 26 KB; über der Grenze von 139,7 KB aus W6, davor 127,0 KB
    // gemessen): Grenze nach gemessen + 10 % (die Wüste brauchte am Ende gut 180 KB; die Wasserwelt wächst mit jeder
    // Lieferung nach der Regel). #336 R3a: das Tretboot (Regeln, Weg allein zum Steg, Bild, Bojen) brachte 167,3 KB,
    // 0,7 % Luft unter 168,5 KB: darum gemessen + 10 %
    // Gemessen 183,0 KB (01.01.2027, #352 F4: glatte Rutschen über den gemeinsamen Baustein slide-slope.ts und den
    // Keil je Feld aus cell-strip.ts): 0,5 % Luft, darum gemessen + 10 %
    budget: 201.3 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Pilze',
    pages: /^index\.html$/,
    parts: [
      // Pilzwald hinter dem Pilztor (Plan docs/games/pilzwelt.md, #298), PZ0 die Pilz-Probe für die Bildrate (mit
      // `?entwickler=pilze&probe=…`), PZ1 der Grundriss (Vorplatz, Hauptweg und Ringweg, Stiel des Weltenpilzes,
      // Tauteich, Zonen) mit Platzhaltern im Bild, PZ2 der Pilzwall (Riesenpilze mit Moosbank, Höhe und Hutfarbe beim
      // Bau, Bild in 2D und 3D), PZ3 das Zuhause (Schirmpilz über dem Pilzbett, Hut- und Schalentrog,
      // Erdbeerbüsche), PZ4 die Riesenpilze und kleinen Pilze der Fläche, PZ5 der Weltenpilz (Hut, Rampe, Flecken), PZ6 die Tiere (Modelle der acht Arten,
      // Lieblingsorte, Begegnung aus dem gemeinsamen Modul `mitwachsen-meet.ts`), PZ7 die Orte, die antworten (Hüpfhüte,
      // Pustepilze, Tanzkreis, Tauteich, Krötenstein, Glitzerspur), PZ8 die Hutrutsche (Rinne, Moospolster, Blatt,
      // „pluff“; dazu die geteilten Stücke der Rutschen: `mitwachsen-ride-slide.ts`, Kurve, Fahrt-Hilfen), PZ9 das
      // Pilzkarussell (Hut, Sitze, Spitze, Fahrart „drehen am Ort“ aus `mitwachsen-ride-spin.ts`), PZ10 Schnecke
      // Schnirkel mit dem Blattwägelchen (Modell, Halte, Pendel; dazu die geteilten Stücke der Pendel:
      // `mitwachsen-ride-pendel.ts`, `mitwachsen-ride-ground.ts`), PZ11 das Öffnen (Schnirkel als Bote, Fahrt der Öffnung
      // von allen acht Betten mit dem geteilten `mitwachsen-ride-tor.ts`, Ritual am blauen Pilzhut, Nachtschnecke), PZ12
      // Tag, Abend und Nacht (Dunst, Tau, Nieselregen, Glimmen, Leuchten, Sporen, Hütchen mit tiefem Hut); hinter
      // `PILZ_LIVE`, mit ihm geholt, sobald Schnirkel kommen kann (`pilzeWanted`) oder das Pilztor eine Rolle spielt
      { chunks: /\/welt-pilze\.[\w-]+\.js$/ },
      // 3D-Teil: kommt erst nach der 3D-Ansicht und dem Paket der Welt
      { chunks: /\/welt-pilze-3d\.[\w-]+\.js$/, after: /\/(mitwachsen-3d|welt-pilze)\.[\w-]+\.js$/ },
    ],
    // Gemessen 108,0 KB (29.12.2026, PZ10: Schnirkel; vorher 74,3 KB aus PZ8, Grenze 81,7 KB): Grenze nach gemessen
    // + 10 % (die Wasserwelt brauchte am Ende gut 150 KB; der Pilzwald wächst mit jeder Lieferung nach der Regel). Der
    // Sprung kommt wie in PZ8 zum größten Teil aus geteilten Stücken: seit PZ10 das Pendel, das der Pilzwald mit Wüste
    // und Wasserwelt teilt (Wegsuche, Halte, Spuren durchs Tor, Warteplätze); sie zählen bei jedem Paket mit, das sie
    // nachlädt. Seit PZ8 vorher 74,3 KB (Hutrutsche), davor 41,6 KB. Mit PZ9 (Pilzkarussell, samt gemeinsamem
    // `loopFx`) gemessen 115,7 KB, unter der Grenze. Gemessen 136,3 KB (29.12.2026, PZ11: das Öffnen, gut 20 KB wie
    // W11 der Wasserwelt, zum Teil die geteilte Fahrt der Öffnung `mitwachsen-ride-tor.ts`): über der Grenze von
    // 118,8 KB, Grenze nach gemessen + 10 %. Gemessen 146,7 KB (29.12.2026, PZ12 nach dem Review: Tag, Abend und
    // Nacht, Höhe der Leuchtflecken und des Taus aus den Quadern der Hüte): 2,1 % Luft unter 149,9 KB, darum gemessen
    // + 10 %. Gemessen 159,0 KB (29.12.2026, PZ13 nach dem Review: Rückblick, Fest, Kette, Reise, Plätze der Boten im
    // Kreis ums Bett, Glitzi im Bild des Festes): 1,5 % Luft unter 161,4 KB, darum gemessen + 10 %
    // Gemessen 172,6 KB (01.01.2027, #352 F4: glatte Rutschen über den gemeinsamen Baustein slide-slope.ts und den
    // Keil je Feld aus cell-strip.ts): 1,3 % Luft, darum gemessen + 10 %. Gemessen 197,1 KB (01.01.2027, #352 F5
    // Schneckenbahn und F6 Schirmchenflug zusammen, jede für sich im Budget): über der Grenze, darum gemessen + 10 %
    budget: 216.8 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Bahn',
    pages: /^index\.html$/,
    parts: [
      // Gleis der Höhlenbahn auf Lichtung und Grotte: Trassen-Suche, Bahnhof Bär, Zeichenteile der 2D-Ansicht; Tok, der
      // Bote der Höhlenwelt (Regeln, Modell, Bild und Ton); Bau 1 mit Bahnhof Bär und Zug (Modelle, Körper, Töne); der Zug
      // als Fahrzeug (Strecke, Bild beim Fahren, Ton, Licht im Tunnel); Bau 2 mit Bahnhof Fledermaus;
      // Schmuck mit Zug (Pfeif-Gruß, Laternenfahrt mit Glühwürmchen und Kristall-Wimpel, warmes Licht, Gute Nacht);
      // geholt, sobald das Eistor offen ist
      { chunks: /\/welt-bahn\.[\w-]+\.js$/ },
      // 3D-Teil: kommt erst nach der 3D-Ansicht und dem Paket der Bahn
      { chunks: /\/welt-bahn-3d\.[\w-]+\.js$/, after: /\/(mitwachsen-3d|welt-bahn)\.[\w-]+\.js$/ },
    ],
    // Gemessen 55,2 KB (mit feinen Flächen an Zug, Gleis, Bahnhöfen und Tok; vorher 53,5 KB): unter 3 % Luft, darum
    // Grenze nach gemessen + 10 %. #175 Aufgabe D2: das Gleis auf dem Bogen (das gemeinsame Bogen-Modul bend.ts und
    // curve.ts beim Legen, das feine Gleis im Raster eines Achtels, der Bogen des Zugs) brachte 73,4 KB (75 168 Bytes;
    // vorher 58,3 KB) über die Grenze von 60,8 KB, darum gemessen + 10 %. #188 F2: Schienen und Schwellen als glatte
    // Bänder (ribbon.ts) brachten 81,6 KB (83 585 Bytes) über die Grenze von 80,7 KB, darum gemessen + 10 %
    budget: 89.8 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Fahrzeuge',
    pages: /^index\.html$/,
    // Die Fahr-Engine aller Fahrzeuge (einsteigen, fahren, Hindernis, Tunnel, ankommen), samt dem, was sie mit den Paketen
    // der Fahrzeuge teilt (Halte, Spielstand packs.fahrt); keine eigene Welt, kein 3D-Teil. Kommt, sobald es ein Fahrzeug
    // geben kann (Eistor offen); dazu das Schlafen am Halt, solange ein Paket fehlt (Vorladen), das Fest je Fahrzeug
    // (`Vehicle.feast`), das Aufwachen am neuen Spieltag (`schlaeft`), die Schleife (`RideRoute.loop`, Grubenbahn), die
    // Schleife mit Halten (`RideRoute.halts`, #217 Aufgabe 7) und Flüge (`RideRoute.air`, `oneway`: Glitzi)
    chunks: /\/welt-fahrt\.[\w-]+\.js$/,
    // Gemessen 11,6 KB (#96, Aufgabe 19: sanftes Anfahren und Ankommen, `RideRoute.ease` und lib/games/ramp.ts; vorher
    // 11,3 KB): unter 3 % Luft, darum Grenze nach gemessen + 10 %. #161 Aufgabe B3: die begehbare Ebene über den Feldern
    // (`RideRoute.deck`, der Seilzug auf die Krone des Riesenbaums: oben aussteigen, oben gehen, Halte übereinander)
    // brachte 13,6 KB (13 947 Bytes; vorher 12,6 KB) über die Grenze von 12,8 KB, darum gemessen + 10 %. #168 Aufgabe C5:
    // Aussteigen aus Rundfahrten per Antippen (Halt suchen, sanft halten, aussteigen, leer weiter; mitwachsen-ride-off.ts
    // und mitwachsen-ride-core.ts) brachte 18,5 KB (18 956 Bytes; vorher 14,2 KB) über die Grenze von 15,0 KB, darum
    // gemessen + 10 %. #217 Aufgabe 7: die Schleife mit Halten (mitwachsen-ride-halts.ts, Probe mitwachsen-ride-probe.ts,
    // Halte in ride-kit) brachte 23,9 KB (24 518 Bytes; vorher 19,9 KB) über die Grenze von 20,4 KB, darum gemessen + 10 %
    budget: 26.4 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Welt-Paket Grubenbahn',
    pages: /^index\.html$/,
    // Das Grubenbähnchen Funkel in der Grotte: sein schmales Gleis (legen und zeichnen, für 2D und 3D dieselben Quader,
    // darum kein eigener 3D-Teil), seine Strecke als Schleife, Modell, Körper und Töne; samt dem, was es mit den anderen
    // Fahrzeugen teilt (Spielstand packs.fahrt); dazu der Glitzergang mit den zwei Klingeltoren (Tore, Scheibe,
    // Wandkristalle, Wasserfall, Töne beim Durchfahren und zu Fuß, Licht im Gang) und der Maulwurf, der den Gang gräbt
    // (Regel, Erdwelle, Töne, Klangstein am Halt), samt seinen Sehenswürdigkeiten (Grubenhalt vor dem Graben, Funkels
    // Halt, Zahlensteine), dazu die vier Zahlensteine am Halt und die Lichter auf dem Dach des zweiten Wagens (Issue 48).
    // Kommt mit der Grotte
    chunks: /\/welt-grube\.[\w-]+\.js$/,
    // Gemessen 26,0 KB (#75, glatte Fahrt: track.ts samt Blickrichtung, geteilt mit Eis, Bahn und Wolken; vorher 24,2 KB,
    // dafür die Blickrichtung aus flight.ts gelöst, so lädt keine Fahrt die Flugkurve): Grenze nach gemessen + 10 %.
    // #175 Aufgabe D2: `spreadArcs` aus `cellsAlong` gelöst (curve.ts, der Bogen des Zugs braucht es) brachte 28,6 KB
    // (29 302 Bytes; vorher 29 286) knapp über die Grenze von 28,6 KB, darum gemessen + 10 %. #175 Aufgabe D3: Funkel
    // fährt auf dem gemeinsamen Bogen-Modul (bend.ts: Glätten und Runden, Tempo in Kurven; das feine Gleis aus
    // rail-fine.ts, das Legen in mitwachsen-grube-bend.ts) brachte 42,1 KB (43 061 Bytes) über die Grenze von 31,5 KB,
    // darum gemessen + 10 %. #188 F2: das feine Gleis als glatte Bänder (ribbon.ts) brachte 50,0 KB (51 149 Bytes) über
    // die Grenze von 46,3 KB, darum gemessen + 10 %
    budget: 54.9 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Test-Gang Pyramide',
    pages: /^index\.html$/,
    // Test-Gang der Pyramide (#234 P0): nur mit dem Entwickler-Schalter `?entwickler=pyramide` nachgeladen, nie für
    // das Kind. Plan, Gehen und Drehen, Kamera, Teile, Messung, Szene und Bedienung; kommt nach Three.js und der
    // 3D-Ansicht (deren Zeichner und feine Muster er mitbenutzt)
    parts: [{ chunks: /\/mitwachsen-gang\.[\w-]+\.js$/, after: /\/(three|mitwachsen-3d)\.[\w-]+\.js$/ }],
    // Gemessen 35,3 KB (36 153 Bytes, #255 X1b: die neutralen Helfer für drinnen `dirOf` und `wallSpots`, die er mit
    // der Pyramide teilt, liegen nun in mitwachsen-inside-look.ts), über der Grenze von 35,2 KB, darum gemessen + 10 %
    budget: 38.9 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Messung auf dem Gerät',
    pages: /^index\.html$/,
    // #234 P11: die Leiste „Messen“ (`&messen=1`, nur mit Entwickler-Schalter), dazu die Messung, die sie mit dem
    // Test-Gang teilt; nie für das Kind, nie vorab gespeichert
    parts: [{ chunks: /\/(mitwachsen-gang-messen|gang-meter)\.[\w-]+\.js$/ }],
    // Gemessen 4 731 Bytes (4,6 KB, 25.12.2026, #234 P11): gemessen + 10 %
    budget: 5.1 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
  {
    name: 'Nachgeladen vom Kern',
    pages: /^index\.html$/,
    // Seltenes, das der Kern erst bei Bedarf holt: „noch nicht“ an den Toren (Bild, Ton, Live-Region), Inhalt des
    // Menüs, Postkarte der Torfront, Anmeldung des Service Workers
    parts: [{ chunks: /\/(mitwachsen-(hint-look|menu|card)|pwa-register)\.[\w-]+\.js$/ }],
    // Gemessen 14 144 Bytes (13,8 KB, 28.12.2026, #317: Knopf „Nach neuer Fassung suchen“): gemessen + 10 %
    budget: 15.2 * 1024,
    forbidden: /WebGLRenderer|three\.module/,
  },
];

const pagesIn = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? pagesIn(join(dir, e.name)) : e.name.endsWith('.html') ? [join(dir, e.name)] : [],
  );

const read = (path: string) => {
  try {
    return readFileSync(join(DIST, path), 'utf8');
  } catch {
    return null;
  }
};

const pages = pagesIn(DIST);
const usage: Usage[] = [];
const problems = pages.flatMap((file) => check(relative(DIST, file), readFileSync(file, 'utf8'), read, RULES, usage));
const kib = (n: number) => `${(n / 1024).toFixed(1)} KB`;
const budgetOf = (name: string) => RULES.find((r) => r.name === name)?.budget ?? 0;
for (const u of usage.filter((x) => x.page === 'index.html'))
  console.log(`  ${u.rule}: ${u.file ?? u.page} ${kib(u.bytes)} von ${kib(budgetOf(u.rule))}`);
if (problems.length) {
  console.error(`Bundle-Gate: ${problems.length} Verstoß/Verstöße\n` + problems.map((p) => `  ✖ ${p}`).join('\n'));
  process.exit(1);
}
console.log(
  `✓ Bundle-Gate: ${pages.length} Seiten geprüft, übrige Seiten ohne Spiel, Kern, 3D-Ansicht und Welt-Pakete im Budget`,
);
