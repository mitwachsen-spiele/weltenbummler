# Die Lava-Welt: Plan

Im Repo seit Aufgabe 0 (Tracking #96). Die fünfte Welt, vor der Wasserwelt, Wunsch meines Sohnes vom 03.12.2026 (er sagt „Lava-Welt“). Entwurf mit Skizzen im Hub-Artefakt, Seite „Lava-Welt öffnen“ (`lavawelt.html`); wo der Entwurf von den Entscheidungen unten abweicht, gelten die Entscheidungen. Im Code heißt die Gegend `lava`, die Tor-Geschichte „Lavaberge“ bleibt wörtlich, in allen neuen Texten heißt sie „Lava-Welt“.

## Kurz gesagt

Ist die Wolken-Leiste voll und schläft das Kind in irgendeinem Bett, sitzt beim Aufwachen **Pünktchen** (runder Salamander mit fünf leuchtenden Punkten) neben genau diesem Bett. Glitzi fliegt Kind und Pünktchen zum Vorfeld des Lavators, dort geht die Erde sanft auf, Basaltplatten zeigen den Weg, die Glutkaskade erkaltet, das Tor ist offen. Dahinter: Glutsee mit Insel, Glutfluss, drei klingende Basaltbrücken, Kochtopfberg (pustet nur Dampfringe), acht Tierarten, Dampfzeit, Stapftopf und Drehkran als Rundfahrten, Glutballon als Pendel zur Lichtung.

## Entscheidungen (03.12.2026)

- **Auslöser (0):** alle Wolken-Arten in der Leiste („getroffen“, wie bei Glitzi) und das Kind schläft in irgendeinem Bett. Pünktchen sitzt am Bett, an dem es aufwacht (Schneebett, Grottenbett, Wolkenbett, Lichtung), und Glitzi fliegt beide zum Vorfeld des Lavators. Der Otter rückt hinter die Lava.
- **Alles auf einmal (1):** Kein „eins nach dem anderen“. Ist die Welt offen, ist alles nutzbar: alle acht Tierarten, Ballon, Stapftopf, Drehkran, Zahlensteine, Brücken, Spielorte, auch beim ersten Besuch. Das gilt auch für die anderen Welten (Aufgabe 11).
- **Pünktchen (2):** Name bleibt, **kein** fester Begleiter. Er bringt das Ereignis und taucht öfter auf (warmer Stein am Lava-Bett, Ballon-Halt, Gute Nacht), führt aber nicht. Zu Sehenswürdigkeiten führt immer Glitzi.
- **Wo die Erde aufgeht (3):** nur am Vorfeld des Lavators, Plattenreihe neben dem Weg, nichts Begehbares glüht offen.
- **Rundfahrt (4):** beides: Stapftopf (Kupfertopf auf vier Beinen, eine Runde um den See auf Basalt) und Drehkran (Topf am Metallarm, dreht sich langsam wie ein Karussell über dem See; geschlossener Topf, das Kind sitzt sicher drin).
- **Tiere (5):** Wasserschwein, Gürteltier, Glutschnecke, Kleiner Panda, Glutküken, Badeäffchen, Kiwi, Langhals-Dino (sandbeige mit braunen Flecken); alle acht mit der Öffnung.
- **Wetter (6):** Dampfzeit (Geysire, weiße Wolken, kleiner Regenbogen), keine Glimmerflocken.
- **Glutbäume (7):** keine Kerzenflammen, nur Glut wie Laternen.
- **Futter (8):** Kürbisse.
- **Lavarand (9):** Hände wärmen, „blubb“, Dampfwölkchen; folgende Tiere nur auf dem Saum.
- **Name (10):** „Lava-Welt“ in allen neuen Texten; die Tor-Geschichte bleibt.

### Glitzi bleibt fester Begleiter

Glitzi ist überall dabei und hat in jedem Fahrzeug einen **sichtbaren Platz**:

- Glutballon: sitzt auf dem Korbrand neben der Figur, Flügel angelegt
- Stapftopf: sitzt oben auf dem Deckelknauf und schaukelt mit
- Drehkran: sitzt auf der Spitze des Arms und dreht sich mit
- Beim Ereignis trägt er Kind und Pünktchen im Sattel (Pünktchen vorn auf seinem Hals)
- Er führt zu allem Neuen in der Lava-Welt (Brücken, Topf, Kran, Geysire, Spielorte), wie in den anderen Welten

### Regel für die Freigabe

Alles entsteht hinter `LAVA_LIVE` (aus) und `?entwickler=lava`. Das Tor geht für das Kind erst auf, wenn die Welt spielbar ist: Grundriss, Zuhause, alle acht Arten, Brücken, beide Rundfahrten, Ballon, Wetter und Gute Nacht sind gebaut. Das Freischalten ist die letzte Aufgabe. Solange der Schalter aus ist, ändert sich an der Welt des Kindes nichts (Abdruck-Test `mitwachsen-lava-live.test.ts`). Jede Aufgabe kommt als eigene Änderungsanfrage mit „Teil von #96“, `gates:ci` vor dem Hochladen.

## Aufgaben

| Nr. | Aufgabe | Inhalt |
| --- | --- | --- |
| 0 | Schalter, Messung, Budget | `mitwachsen-live.ts` verallgemeinert, `allMet`/`unmet` mit Liste, Auslöser als reine Regel, Otter hinter die Lava, Verschiebung von Grotte und Gleis gemessen, Planzahlen (unten) |
| 1 | Grundriss | `lava` in `REGION_IDS`/`REGIONS` vor `hoehle` mit `room`, Bucht, Dampftal, Glutsee mit Insel, Glutfluss, Krustensaum, Terrassen (nie mehr als eine Stufe), drei Brücken, Ring für den Topf, Platz für den Drehkran, Rand-Art `lava`; Lava nie begehbar, Erreichbarkeit, `seamFaults` |
| 2 | Zuhause | Kachelofen-Bett, Wiese, Kürbisbeet und Futterkrippe, Warmquelle und Steinschale, Säulendach, Klangstein, Pünktchens warmer Stein |
| 3 | Alle acht Tierarten | je viermal mit Modell, Ton, Lieblingsort, Begegnung und Leiste; keine Dopplung mit anderen Welten, kein Rot |
| 4 | Lavarand und Brücken | freundliche Antwort am Rand, Brückenschalter mit Laternenknubbeln und Steinxylophon (blass, aber begehbar bis zum Anschalten) |
| 5 | Pünktchen und das Ereignis | fünf Pünktchen in der Nacht, Pünktchen am Bett des Aufwachens (jedes Bett), schlafend zur Bettzeit, Glitzi fliegt beide zum Vorfeld, Plattenreihe, Ritual mit der gebauten Kaskade, Postkarte; Pünktchen nie auf Gleis, Torplatte oder Lava |
| 6 | Glutballon | Pendel Lichtung ↔ Lava-Welt (`oneway`/`air`), Glitzis Platz auf dem Korbrand, Pünktchen am Halt |
| 7 | Stapftopf | Rundfahrt um den See (`LoopSpec`), Kesselpfeife, drei Halte mit Ziffern, Zahlensteine ab dem ersten Besuch, Glitzi auf dem Deckelknauf |
| 8 | Drehkran | Topf am Arm dreht sich über dem See, langsam, geschlossen, Glitzi auf der Spitze des Arms |
| 9 | Wetter und Licht | Dampfzeit mit Geysiren und Regenbogen, Kochtopfberg mit Dampfringen, Bernsteinabend, Glutbäume zum Bett, Herdplatten-Nacht; reduzierte Bewegung ohne Teilchen |
| 10 | Spielorte und Gute Nacht | Zahlenpfad 1–9, Säulenorgel, Obsidianrutsche, Kullerglut, Steinmännchen; Gute-Nacht-Ablauf (Pünktchens Punkte 5–1, Deckel drauf), Festfahrt; Glitzi führt zu jedem Ort |
| 11 | Alles nutzbar in den anderen Welten | Schneeraupe (Eis) und Glitzerblase samt Zahlensteinen (Wolken) ab dem ersten Besuch statt ab dem zweiten; weitere gestufte Freigaben suchen und aufheben |
| 12 | Freischalten | `LAVA_LIVE` an, wenn 0–10 fertig sind; Grotten-Verschiebung und Bahn-Tests erneut; danach `docs/todo.md`, Spec und Hub-Einträge („reisewege“, „rundfahrten“, „wasserwelt“) anpassen, Otter neu einordnen |

## Aufgabe 0: Schalter, Messung, Budget (#96, 03.12.2026)

### Schalter

- `src/data/games/mitwachsen-live.ts`: je späte Welt ein Schalter (`LIVE_IDS` = `wolken`, `lava`), `WOLKEN_LIVE` bleibt an, `LAVA_LIVE` ist aus. `liveOn(id)` und `tryLive(id, on)` gelten für beide; `wolkenOn`/`tryWolken` sind nur noch Kurzformen. `Region.live` nimmt `'wolken' | 'lava'`, `roomOf` fragt `liveOn(r.live)`.
- Entwickler-Schalter: `?entwickler=lava` schaltet `LAVA_LIVE` nur für diese Seite an (`livesIn` in `mitwachsen-dev.ts`) und speichert nichts, auch ohne Paket. Bis Aufgabe 1 ändert das nichts an der Welt, es gibt noch keine Gegend `lava`.
- Das Lavator bleibt `opens: 'never'`, auch mit Schalter: Sein Schlüssel ist Pünktchen, den es erst mit Aufgabe 5 als Art gibt. Dann wird `opens` ein Getter wie beim Wolkentor (`liveOn('lava') ? { key: …, after: 'wolken' } : 'never'`).

### Auslöser

- `unmet(s, opening)` und `allMet(s, opening)` in `mitwachsen-guide.ts` nehmen die Liste der Gegenden, die beim Auslöser noch nicht mitzählen (`OPENING`): für Glitzi `['wolken', 'lava']` (wie bisher: die Wolkenwelt zählt nie), für Pünktchen `['lava']` (die Wolkenwelt zählt mit).
- `lavaWanted` in `mitwachsen-pack.ts` (rein, getestet, noch an keinem Paket): Schalter an, Wolkentor offen, Lavator zu, jede Art aller erreichten Gegenden getroffen, die Wolkenwelt eingeschlossen. Fällig beim Einschlafen und der Spielstand (wie bei Glitzi `packs.fahrt.<fahrzeug> = { stage: 'faellig' }` und das Bett) kommen mit Pünktchen in Aufgabe 5, ins Paket der Lava-Welt.
- **Otter:** Einen Auslöser im Code gibt es nicht, nur die Notiz in `docs/todo.md` („Wolken-Leiste voll und Glitzi hat das Kind einmal heimgeflogen“). Er rückt hinter die Lava: Der Otter kommt, wenn die Lava-Leiste voll ist und der Glutballon das Kind einmal heimgeflogen hat. So hängen Lava und Otter nie an derselben Bedingung.

### Gemessen: Grotte, Gleis und Wolkenwelt mit `lava` vor `hoehle`

Gemessen über die Seeds 1 bis 900 (Messung, nicht im Repo: je Seed die Welt mit Eis-Welt, Grotte, Bahn mit Ausbau 2 und Wolkenwelt, einmal wie heute und einmal mit einer Gegend `lava` vor `hoehle`, Platz `room` 29 × 41 mit Abstand 2: Fläche etwa 48 × 72 wie im Entwurf, 5 Felder Klippen; verglichen wurden die Betten und alle Gleisfelder):

| Was | rückt | Anmerkung |
| --- | --- | --- |
| Grotte (Höhlenbett) | 141 von 900 Seeds (15,7 %) | zum Vergleich: die Wolkenwelt verschob mit Lieferung 4 119 von 900 |
| Gleis der Höhlenbahn (Ausbau 2) | 139 von 900 Seeds | nur dort, wo auch die Grotte rückt (in 2 Seeds rückt die Grotte, das Gleis bleibt); in den geänderten Seeds im Median 25 Gleisfelder mehr, höchstens 79; längste Linie 271 statt 264 Felder |
| Wolkenwelt (Wolkenbett) | 8 von 900 Seeds (5, 61, 71, 115, 295, 715, 793, 836) | nur Welten, die neben ihren Gang rücken (`aside`): Sie halten Abstand zu allem, was nach ihnen in `REGIONS` kommt |
| Eis-Welt | 0 | |

Die Verschiebung kommt erst mit Aufgabe 1 (Gegend in `REGIONS`) und wirkt für das Kind erst mit dem Freischalten (Aufgabe 12, hinter `LAVA_LIVE` fehlt der Platz in der Hüllenrechnung). Dann laufen die Tests der Bahn und des Hau-rucks erneut (zwei Ecken, lange Linien wie Seed 221), und `mitwachsen-wolken-live.test.ts` bekommt bewusst neue Abdrücke. Spielstände dürfen verloren gehen; die Figur wacht immer in einem Bett auf (Test „alte Spielstände nach der Freischaltung“).

### Planzahlen (Budget)

Gemessen auf diesem Zweig mit `npm run build` und `npm run verify` (KB wie in der Ausgabe der Gates):

| Grenze | gemessen | Grenze | Luft |
| --- | --- | --- | --- |
| Kern (Spielseite) | 209,4 KB | 217,6 KB | 3,8 % |
| Welt-Paket Wolken (zum Vergleich, eine ganze Welt) | 89,8 KB | 96,8 KB | 7,2 % |
| Welt-Paket Fahrzeuge | 11,2 KB | 11,8 KB | 5,1 % |
| Vorab gespeichert ohne Three.js (`PRECACHE_BUDGET`) | 904,5 KiB | 958,0 KiB | 5,6 % |

Geplant, jeweils erst in der Aufgabe, die es braucht (Regel „Grenzen mit Luft statt Tretmühle“: angehoben wird erst unter 3 % Luft, dann auf gemessen + 10 %):

- **Welt-Paket Lava** (`welt-lava` samt `welt-lava-3d`): neue Zeile in `scripts/verify-bundles.ts` mit Aufgabe 1, Startgrenze gemessen + 10 %. Ziel 60–90 KB für die ganze Welt (die Wolkenwelt liegt heute bei 89,8 KB); danach dieselbe Regel.
- **Vorab gespeichert:** Das Paket bringt etwa 80–85 KiB eigene Dateien (Wolken heute 84 KiB), am Ende also etwa 985–990 KiB. Das reißt die Grenze von 958 KiB: einmal anheben, sobald unter 3 % Luft bleiben (ab etwa 929 KiB, voraussichtlich mit Aufgabe 2 oder 3), auf gemessen + 10 %, erwartet um 1 020–1 090 KiB. Die Zahl „gut 950 KiB“ im Entwurf stammt aus älteren Messungen und gilt nicht mehr.
- **Kern:** dazu kommen `lava` in `REGIONS`/`HOMES`/`LOADERS`/`PackId`, Kacheln und Rand-Antwort `lava`, Licht, Auslöser und „noch nicht“, geschätzt 2–3 KB über die Aufgaben 1 und 5: unter 3 % Luft, einmal anheben, erwartet um 233 KB.
- **Fahrzeuge:** Ballon (`oneway`/`air`), Stapftopf (`LoopSpec`) und Drehkran brauchen in der Engine voraussichtlich nichts Neues; der Drehkran ist der Kandidat für eine neue Fahrart, das misst Aufgabe 8.

Keine Grenze ändert sich in Aufgabe 0.

## Aufgabe 1: Grundriss (#96, 03.12.2026)

Gebaut im Paket `src/scripts/games/worlds/lava/` (Daten `src/data/games/worlds/lava/mitwachsen-lava.ts`), hinter `LAVA_LIVE`; zu sehen mit `?entwickler=lava` (die Figur wacht im Bett im Dampftal auf, das Lavator bleibt zu).

- **Gegend:** `lava` in `REGION_IDS`/`REGIONS` vor `hoehle`, `room` 29 × 41 mit Abstand 2 (`LAVA_ROOM`: Fläche 24 × 36, Klippen 5), gerade hinter dem Gang (`straightCentre`). Ein Basaltsteg führt vom Ende des Gangs in die Bucht. Ohne Schalter hat die Gegend keinen Platz; der Abdruck der Welt des Kindes bleibt, auch wenn das Paket da ist.
- **Grundriss** (`lavaPlan`, hängt nicht vom Seed ab, nur Lage und Drehung; Lagen [quer, vom Tor weg] ab der Mündung):

| Was | Lage | Anmerkung |
| --- | --- | --- |
| Bucht | um (0, 6), Radius 9 | flach, Basalt; Halt des Glutballons bei (9, 7), 3 × 3 frei |
| Dampftal | um (−12, 22), Radius 10 | flach, Moos; Bett bei (−13, 22), 8 Felder ringsum eben und frei; bis Aufgabe 2 ein Platzhalter-Zuhause (Bett, Trog, Wassertrog, Unterstand mit Basalt-Rückwand) |
| Glutsee | Ellipse um (4, 38), 7 × 6 Halbachsen (13 × 11 Felder) | Muschelinsel in der Mitte (Radius 2,6), nur über Brücke A |
| Glutfluss | vom Kochtopfberg hinter der oberen Klippe über (1, 66), (−3, 59) bis in die Glutpfütze bei (−8, 54) | gut 3 Felder breit; berührt den See nie, mehr als 5 Felder Abstand; in der Klippe nur eine Kerbe, die äußeren zwei Reihen bleiben geschlossen (kein Loch nach draußen) |
| Terrassenberg | um (−11, 63), Radius 12 | Gipfel auf Höhe 5, je 3 Felder eine Stufe tiefer: vier Terrassen; Landweg links an der Glutpfütze vorbei, Brücke B ist kürzer |
| Säulenfeld | um (10, 60), Radius 7 | eine Stufe hoch, Sand; zu Fuß erreichbar, Brücke C vom Terrassenberg ist eine Abkürzung |
| Brücken | A (4, 30) → (4, 37), B (−1, 53) → (−7, 60), C (−5, 64) → (5, 64) | 3 Felder breit auf Höhe 1, runde Steinknubbel außen (`lavaknob`, fest); feste Kennungen `a`, `b`, `c` (`LAVA_BRIDGE_IDS`, `note` 0 … 2) |
| Ring des Stapftopfs | Ellipse um den See, 10 × 9 | 76 Felder Schritt für Schritt (der Entwurf rechnete etwa 60 als Kreisbogen); Basalt außerhalb des Saums, eben, Nachbarn frei, `Cell.lane` mit `RideId` `'topf'`, beginnt beim Dampftal |
| Drehkran | (17, 38), 3 × 3 frei | am Ostufer außerhalb des Rings; Arm 13 Felder reicht bis über die Mitte des Sees |

- **Lava und Saum:** Lava ist Gelände auf Höhe 0 und nie begehbar. Jedes Feld daneben, auch schräg, ist Krustensaum (Basalt, Höhe 1, ein Feld breit), Brückenboden oder Geländer. Die Höhen werden zum Saum, zu den Brücken und zu allem, was eben bleibt, geglättet: Zwei benachbarte begehbare Felder trennt nie mehr als eine Stufe (`seamFaults`).
- **Rand `lava`:** Lava und Basaltklippen antworten als eine Rand-Art (`edgeOf`), bis Aufgabe 4 mit dem weichen, tiefen Ton der Ränder; die Lava der Landschaft draußen nicht.
- **Farbe der Lava:** Lava der Lava-Welt (See, Fluss, Pfütze) zeichnet das Paket über die Haken `ground`, wie Honig nur in Orange #ff7a1a und Gelb #ffd34d mit Glanz in Vanille, nie das dunkle Rost #b8380a der Lava draußen: in 2D Seiten Orange, oben je Feld fest Gelb, Orange oder Vanille (`glutBox` in `worlds/lava/mitwachsen-lava-look.ts`), in 3D glatt, oben je Feld dieselbe Farbe wie in 2D (`glutTop`; der Haken `View3D.ground` bekommt dafür die Lage x, y), mit eigenem Leuchten in Orange (`Ground.glow`, ein Material je Leuchtfarbe in mitwachsen-3d.ts) statt #ff5a10. Die Lava der Landschaft draußen und die Kachel `lava` bleiben, wie sie sind.
- **Zusammen mit allen Welten:** Mit Schalter neben Eis-Welt, Grotte, Fahrt, Wolkenwelt und ganz gebautem Gleis bleibt der Grundriss unversehrt, kein Feld der Lava-Welt gehört einer anderen Gegend oder trägt Gleis, und die Betten von Lava-Welt, Grotte und Wolkenwelt sind von ihrem Platz beim Aufwachen aus erreichbar (`mitwachsen-lava-mix.test.ts`, Seeds 1–20 im tiefen Lauf, gemessen 13 s).
- **Vorfeld des Lavators:** Mit Schalter bleiben 7 Felder links neben dem Weg zur Torplatte frei, eben und erreichbar (`lavaRow` in mitwachsen-apron.ts), auch wo der Felsring neben dem Tor nach innen ragt. Dort legt Aufgabe 5 die Plattenreihe.
- **Budget:** neue Zeile „Welt-Paket Lava“ im Bundle-Gate, gemessen 10,0 KB, Startgrenze 11,0 KB (gemessen + 10 %); mit der Farbe der Lava 10,4 KB. Kern 211,0 KB von 217,6 KB (3,0 % Luft), vorab gespeichert ohne Three.js 914,2 KiB von 958,0 KiB: keine andere Grenze geändert.
- **Offen für spätere Aufgaben:** Glutstein und Laternen der Brücken sowie die freundliche Antwort am Rand kamen mit Aufgabe 4 (unten); Zuhause (Aufgabe 2), Tiere (Aufgabe 3), Kochtopfberg als Bild kam mit Aufgabe 9 (unten). Im Himmel der Richtung Lava stiegen orange Pünktchen auf (`mitwachsen-sky.ts`), die wie Funken aussahen: mit Aufgabe 9 durch Dampf ersetzt (hinter dem Schalter).

## Aufgabe 4: Lavarand und Brücken (#96, 03.12.2026)

Gebaut hinter `LAVA_LIVE`, zu sehen mit `?entwickler=lava`.

- **Am Lavarand** (Kern: `edgeAnswer` in mitwachsen-edge.ts entscheidet, `edge` in larmic-mitwachsen.ts zeigt und spielt): Läuft die Figur gegen Lava der Lava-Welt, bleibt sie auf dem Saum stehen und hält die offenen Hände nach vorn wie an einen warmen Ofen (`warmFigure` in `src/data/games/mitwachsen.ts`: die hängenden Arme fallen weg (`hangingArm`), oben bleiben kurze Oberarme, daran die Unterarme mit den Händen nach vorn (`WARM_PARTS`), also zwei Hände, nicht vier; `Scene.warm`, 1,5 s oder bis zum nächsten Schritt, 2D und 3D). Mit vollen Händen (Eimer oder Kanne, Netz, Laterne; `handsFree` in mitwachsen-carry.ts) wärmt sie nicht, sonst schwebte das Getragene neben den Armen; der Korb auf dem Rücken stört nicht. Dazu ein weiches, aufsteigendes „blubb“ mit einem tiefen Ton C2, D2 oder G2 (`sfx.blubb`) und Dampf (`steamPuff` in mitwachsen-glyphs.ts): zuerst steigt eine runde Blase in hellem Vanille auf (`BUBBLE`) und platzt, danach ein kleines weißes Wölkchen (`STEAM`) aus weichen, runden, halb durchsichtigen Teilchen (`Particle.soft`), das ohne Schwerkraft langsam aufsteigt, etwas wächst und verblasst; nichts sprüht oder fällt zurück. Kein Fehlerton, kein Anstoßen, kein Schieben; höchstens alle 1,5 s wie jeder Rand. Bei reduzierter Bewegung kein Dampf (Haltung und Ton bleiben). An den Basaltklippen bleibt der weiche Ton der Ränder (das kullernde Steinchen des Entwurfs ist offen).
- **Glutsteine** (`worlds/lava/mitwachsen-lava-bruecken.ts`, Grundriss `switchSpot` in mitwachsen-lava.ts): je Brücke einer am Brückenkopf zum Bett hin, auf dem Boden in der Linie des Geländers, höchstens 3 Felder vor der ersten Platte, nie am Saum, im Ring oder auf einem freien Platz. Lagen [quer, vom Tor weg]: A (6, 31), B (−2, 57), C (−5, 61). Fest (`lavaswitch`, `note` = Brücke), zu Fuß erreichbar.
- **Laternen:** Oben auf jedem Knubbel des Geländers sitzt eine Laterne mit Steinhut. Blass, bis der Glutstein angeht; danach Vanille und Honig mit weichem Schein. Die Platten der Brücke leuchten nie (Regel „Begehbares glüht nie offen“). Hineinlaufen in den Glutstein: Die Figur hüpft, am Glutstein glitzert es kurz in Weiß, Vanille und Honig (`SPARKS.lava`, still, also auch bei reduzierter Bewegung), wie am Brückenschalter der Wolkenwelt; die Laternen gehen nacheinander vom Brückenkopf zum anderen Ende an (2 s), dazu eine kleine Tonleiter C4–A4 und ein warmer Klang; gespeichert in `packs.lava.bruecken` (`a` … `c`), der goldene Rand am Glutstein ist danach fort. In 3D baut die Ansicht die Stücke neu (`stamp`), der Lauf kommt als Körper (blasse Kappen über den noch nicht erreichten Laternen, ein Schein an der Front); bei reduzierter Bewegung gleich alle an.
- **Steinxylophon:** Auf einer angeschalteten Brücke klingt jede Platte beim Betreten (Ereignis `xylo`, C-Pentatonik C4–A4, tief und warm). Der Ton steht beim Bau an jeder Platte (`Cell.tone`, gelesen mit `plateNote`): gezählt in Schritten entlang ihrer Brücke vom Kopf aus (`stepsAlong`, auch die Treppe über die schräge Brücke B), daraus der Ton hinauf und hinab (`plateTone`: 0 1 2 3 4 3 2 1 0 …), die erste Platte am Kopf ist der tiefste. Über die Brücke klingt so eine Tonleiter ohne Sprung; ein Schritt quer über eine gerade Brücke wiederholt den Ton.
- **Glitzi führt hin:** Jeder Glutstein ist eine Sehenswürdigkeit (`lava:bruecke-a` … `-c`), bis seine Brücke an ist. Kein Vorrang (`first`), Glitzi als Begleiter führt zum nächsten vom Bett aus, wie in der Wolkenwelt; ohne Begleiter der Funkelfreund.
- **Kern:** zwei Ereignisse (`glutbridge`, `xylo` in `PackEvent`, `SIGHT_OF`, `PACK_TYPES`), Deko-Art `lavaswitch`, `Cell.tone`, Antwort des Rands `edgeAnswer`, Haltung `warmFigure` mit `hangingArm` und `WARM_PARTS`, `handsFree`, `sfx.blubb`, Dampf `steamPuff` (`STEAM`, `BUBBLE`) mit weichen Teilchen `Particle.soft` (in `fly` und im `Renderer`), Aktionsgold `ACTION_GOLD` (eine Quelle für Glitzis Sattel und den Glutstein).
- **Budget:** Kern 211,2 KB: unter 3 % Luft, Grenze nach gemessen + 10 % auf 232,3 KB (Plan: „erwartet um 233 KB“); Welt-Paket Lava 14,8 KB über der Startgrenze 11,0 KB, neu 16,3 KB (gemessen + 10 %); vorab gespeichert ohne Three.js 918,4 KiB von 958,0 KiB (keine Änderung); `max-lines` von larmic-mitwachsen.ts 1013 Zeilen, Grenze 1064 (gemessen + 5 %). Nach dem Review und auf #100 neu gemessen: Kern 212,6 KB, Welt-Paket Lava 15,2 KB, vorab gespeichert 920,1 KiB, larmic-mitwachsen.ts 1033 Zeilen (alles mit mehr als 3 % Luft, keine Grenze angehoben); `src/data/games/mitwachsen.ts` 588 von 589 Zeilen (`warmFigure`, `hangingArm`, `ACTION_GOLD`), darum Grenze nach gemessen + 5 % auf 618.
- **Tests:** `worlds/lava/mitwachsen-lava-bruecken.test.ts` (Lage im Grundriss und in der Welt, Seeds 1–20 im tiefen Lauf; Spielstand; Anschalten und Steinxylophon über `step`; Sehenswürdigkeiten; Bild ohne Rot, goldener Rand nur aus; Laternen nacheinander; Hände wärmen), Browser-Test „Spiel: Glutstein schaltet die Laternen von Brücke A an, am Rand Hände wärmen, ohne Fehler“ (2D und 3D).
- **Offen:** Steinchen an den Klippen; beim ersten Spielen mit Jonas schauen, ob das Händewärmen sich wie ein Spiel anfühlt (Entwurf, Frage 9).

## Aufgabe 9: Wetter und Licht (#96, 03.12.2026)

Gebaut im Paket der Lava-Welt hinter `LAVA_LIVE`, zu sehen mit `?entwickler=lava`: `worlds/lava/mitwachsen-lava-wetter.ts` (Takt, Geysirsteine, Herdplatte), `mitwachsen-lava-wetter-look.ts` (Dinge und Körper, gleich in 2D und 3D), `mitwachsen-lava-wetter-ton.ts` (Töne); Lagen und Takt in `LAVA` und `LAVA_TIMES` (`src/data/games/worlds/lava/mitwachsen-lava.ts`).

- **Wetter-Reihe `lava`** (Kern, `mitwachsen-weather.ts`, Salz 61): Sonne 75 %, Dampfzeit 25 % (`steam`, den ganzen Abschnitt, weich ein- und ausgeblendet: `WeatherLook.steam`), jeder Tag beginnt mit Sonne, nie Regen. Die Reihen der anderen Gegenden bleiben. Den „Zischregen“ des Entwurfs gibt es nicht (Entscheidung 6 nennt nur die Dampfzeit).
- **Geysirsteine** (`geysir`, fest, Ziffer 1–3 in Vanille) bei (−19, 28), (−16, 30), (−12, 31) am Rand des Dampftals, außerhalb des Zuhauses. In der Dampfzeit pusten sie nacheinander, eins, zwei, drei (alle 9 s, je 1,5 s versetzt), große, runde, weiße Wolken, die 4 s wachsen und steigen; über dem mittleren steht der kleine Regenbogen. Hineinlaufen lässt einen Stein bei jedem Wetter nach 1 s pusten, „fuuuh“ in seinem Ton (C, E, G). Glitzi führt zu Stein 1 (`lava:geysire`), bis einer angestoßen ist.
- **Kochtopfberg**: Bild hinter der oberen Klippe (Körper an [2, 74], Mitte [2, 82], schaut zum Tor), runde Stufen aus schokobraunem Basalt mit Moospolstern, oben die Mulde, die sanft orange glimmt, vorn der **Lavafall** wie Honig aus dem Glas mit einem hellen Band, das hinunterwandert. Er pustet am Tag alle 30 bis 40 s einen weißen Dampfring (6 s, wird größer und blasser), am Abend langsamer (×1,5) und weiterhin weiß (Dampf ist immer weiß, den Bernstein gibt der Abend dem ganzen Bild), nachts schläft er (kein Ring). Mulde und Lavafall kühlen genau wie See und Fluss ab (Herdplatte, `coolOf` aus `RideAt.evening` und `RideAt.night`, dieselben acht Stufen), das helle Band im Fall hat den Glanz dieser Stufe, ganz abgekühlt läuft keins mehr. Er bricht nie aus.
- **Atmender See**: vier Blasen mitten im Glutsee (ringsum nur Lava), jede alle 7 bis 10 s, wächst in drei Stufen und platzt mit einem kleinen weißen Hauch, „blobb“ in C-Pentatonik. **Blubberschlamm** (`lavamud`, fest) im Säulenfeld bei (13, 57), zwei Blasen, „blubb, plopp“.
- **Bernsteinabend**: Der goldene Abend ist in der Lava-Welt Bernstein (`View2D.dusk`). **Glutbäume** (`glutbaum`, fest) bei (5, 10), (1, 12), (−3, 13), (−6, 15), (−4, 22) von der Bucht zum Bett: Ab dem Abend und nachts leuchten ihre Kronen einer nach dem anderen (je 0,9 s) wie Laternen mit Halo, keine Kerzenflamme; am Tag gedämpft.
- **Herdplatten-Nacht**: Ab der Bettzeit (25 min) wird die Lava langsam dunkler, ganz ab 35 min und nachts (`coolOf`): in 2D in acht Stufen zu tiefem Bernstein (`LAVA_COLORS.cool`, `View2D.ground` bekommt dafür Abend und Nacht), in 3D dimmt das Leuchtmaterial der Lava (neuer Haken `View3D.cool`). `Region.night` der Lava-Welt ist 0,75: ein warmes Nachtlicht, nie ganz dunkel.
- **Reduzierte Bewegung** und „Kamera bewegen: aus“: keine Teilchen (keine Ringe, Blasen, Bänder im Lavafall); die Wolken der Dampfzeit stehen still über den Steinen, der Regenbogen steht ganz da. Dann klingen auch Blasen, Schlamm und die Geysire im Takt nicht (`View2D.ambient` bekommt `still`); ein angestoßener Geysirstein pustet und klingt weiter.
- **Himmel der Richtung Lava** (`mitwachsen-sky.ts`): Mit dem Schalter steigen runde weiße Dampfwölkchen auf statt der orangen Pünktchen (Offen aus Aufgabe 1 erledigt); ohne Schalter bleibt der Himmel des Kindes.
- **Budget** (gemessen auf Aufgabe 4, 04.12.2026): Welt-Paket Lava 25,4 KB über der Grenze 16,3 KB, neu nach gemessen + 10 % 27,9 KB; Kern 213,3 KB von 232,3 KB (gut 8 % Luft, bleibt); vorab gespeichert ohne Three.js 930,6 KiB von 958,0 KiB (2,9 % Luft, bleibt; beim nächsten Wachsen nach der Regel neu setzen).
- **Neben Aufgabe 4**: Das Paket reicht das Hineinlaufen erst an den Geysirstein, dann an Glutstein und Platten weiter (`rules.bump`); Glitzi führt zu den Glutsteinen und den Geysirsteinen, zum nächsten vom Bett aus (die Geysirsteine liegen am nächsten). Die Bäume, Geysirsteine und der Schlamm stehen nie auf dem Platz eines Glutsteins.
- **Tests**: `worlds/lava/mitwachsen-lava-wetter.test.ts` (Reihe, Grundriss, Welt über Seeds, Takt, Licht, Körper, Töne, Himmel), Browser-Test „Spiel: Dampfzeit und Kochtopfberg in der Lava-Welt, ohne Fehler“ (2D und 3D).
- **Geysir angestoßen**: Wolke und „fuuuh“ beginnen zugleich nach `BUMP_DELAY` (1 s; das Ereignis `geysir` trägt dafür `bumped`, `geyserEventScore`), Glitzis Ruf zu den Steinen klingt sofort.
- **Offen für spätere Aufgaben (Rest von Aufgabe 9, eingetragen in #96 in der Zeile von Aufgabe 3)**: Wasserschwein und Badeäffchen gehen in der Dampfzeit in die Becken, das Glutküken hüpft durch die Wölkchen: braucht die Arten (Aufgabe 3) und die Becken (Warmquelle, Steinschale, Aufgabe 2). Haken: die Dampfzeit (`WeatherLook.steam`, `kindOf(…, 'lava') === 'steam'`); als eigene Regel neben `sheltering`, nicht über `shelterPlaces`, denn es ist kein Unterstand. Der letzte große Ring beim Gute-Nacht-Ablauf und die Antwort des Bergs an den Stapftopf (Aufgaben 7 und 10) können `ringParts` und `bergBodies` nutzen. Pünktchens Punkte zählen in Aufgabe 10.

## Aufgabe 6: Glutballon (#96, 03.12.2026)

Gebaut im Paket `src/scripts/games/worlds/lava/` (Regeln `mitwachsen-ballon.ts`, Bild und Ton `mitwachsen-ballon-look.ts`, Modelle `src/data/games/worlds/lava/mitwachsen-ballon-model.ts`), hinter `LAVA_LIVE`; seine Fahrregeln bringt das Paket der Fahrzeuge (`worlds/fahrt/`).

- **Eintrag:** `RIDES` `'ballon'`, ein Pendel (`ShuttleSpec`, Tor `lava`, `out: 'bereit'`, Wimpel `glut`) mit `always` (vom ersten Besuch an da, Entscheidung 1) und neu `perch` (Glitzi hat darin einen Platz). Signal „Puff“ A2 → E3 (110 und 164,81 Hz, C-Pentatonik).
- **Immer da, auch als Pendel:** Ein Pendel mit `always` zählt ohne Stufe im Spielstand wie `bereit` (`rankOf` in mitwachsen-ride-kit.ts, genutzt von `parked` und `blocks` der Fahr-Engine): Er steht vom ersten Besuch an an beiden Halten, an dem der Gegend, in der die Figur ist. Nach der ersten Fahrt merkt `withRiddenAlways` Stufe `bereit` mit `gefahren` (wie bei Schneeraupe und Glitzerblase); bis dahin pulsiert der Korbrand in Aktionsgold und sein Halt lockt (`haltSight`, Glitzi führt hin).
- **Halte:** in der Bucht der Basaltkreis bei (9, 7) (der freigehaltene Platz aus Aufgabe 1), auf der Lichtung der Basaltkreis am Portalstein der Lava (Reiseknoten wie der Schlitten am Eis-Portal, `ballonStop`): auf der Linie des Weltpfads vom Portalstein zum Tor bis 12 Felder weit das nächste freie Feld am Stein, sonst so nah wie möglich (12, dann 24 Felder). Frei heißt: 3 × 3 begehbar auf der Lichtung, nichts darauf, kein Wasser daneben, nicht auf Plattform, Klangstein samt Nachbarn, Gleis, Bahnsteig oder Wiese, außerhalb des Kreises der Portalsteine. Liegt nur auf der Strecke, nie im Feld: Die Lichtung bleibt mit und ohne Paket gleich. Am Halt in der Bucht liegt neben dem Sitz, quer zur Strecke, Pünktchens Stein (`RideRoute.shed`, fest wie der Laternenpfahl des Schlittens).
- **Strecke** (`ballonRoute`, je Welt einmal, `air`, `solo`, kein `oneway`: Er pendelt hin und zurück): vom Basaltkreis in der Bucht an den Rand der Bucht vor dem Steg, durch Steg, Gang und Tür neben der Torplatte vorbei (Reihe der Platte, `BESIDE`, wie Glitzi), 4 Reihen vor die Bucht des Lavators und zum Basaltkreis am Portalstein; nie über eine Torplatte (sonst ein Umweg über das Lichtungsbett). Nur mit offenem Lavator (`ballon.route`).
- **Dauer:** Die Strecke ist je nach Lage der Lava-Welt knapp 90 bis 302 Felder lang (gemessen über Seeds 1–100; die langen hinter weiten Gängen, etwa Seeds 20, 27 und 56 mit 302). Jede Fahrt dauert 15 bis 20 s (`ticks` 150 bis 200): Kurze Strecken fahren langsam (6 bis 10 Felder je s), `pace` 1,5 (15 Felder je s, samt `LONG` bis 16,5) hält Strecken bis 330 Felder in 20 s. Der erste Stand (`pace` 1,3) ließ die längsten gut 20 s fahren (Review); schneller als 15 Felder je s fährt der Ballon nur auf Strecken über 300 Feldern.
- **Glitzi im Korb:** Fährt die Figur im Glutballon, sitzt Glitzi als Mitfahrer (`aboard`, `alongside` in worlds/wolken/mitwachsen-drache.ts fragt jetzt auch `RideSpec.perch`) auf dem Korbrand rechts neben ihr, Flügel angelegt (`BALLON_PERCH`, der Korb gibt den Platz `RideBody.spare`, `withPillion` setzt ihn hinein, wie im Zug #74); am Ziel steigt er mit aus.
- **Pünktchen am Halt:** Steht der Ballon in der Bucht (vom ersten Besuch an, `parked`), steigt die Figur dort ein, hebt er von dort ab oder schwebt er dort zur Landung heran, sitzt Pünktchen auf seinem Stein, solange die Figur höchstens 6 Felder vom Halt entfernt ist, und schaut zu ihr; beim Abflug bleibt er sitzen, bis der Ballon mehr als 6 Felder weg ist (sein „tschipp“ beim Abheben kommt sichtbar von ihm), bei der Landung sind seine Punkte noch aus. Beim Aussteigen in der Bucht grüßt er: „tschipp“, dann leuchten seine fünf Punkte nacheinander auf, je mit einem Ton aufwärts (C5 D5 E5 G5 A5), Herz für die Figur; beim Abflug von dort ein „tschipp“. Er ist kein Begleiter und führt nicht (Entscheidung 2); sein Modell (rund, schokobraun, fünf Punkte in Orange, Stummelbeine, Glanzpunkte in den Augen, Lächeln ohne Zähne) liegt vorerst in `mitwachsen-ballon-model.ts` (`puenktchenParts`), bis Aufgabe 5 ihn als Wesen bringt; dann teilen beide ein Modell.
- **Bild** (gleich in 2D und 3D, `View2D.bodies`): Hülle aus zehn Schichten einer runden Birne (unten schmal, oben breit und rund), jede Schicht ein waagerechtes Band, abwechselnd Türkis und Weiß, unten Türkis (Stoff; je Schicht zwei gekreuzte Quader mit abgeschnittenen Ecken, `ROUND` 0,7: von oben fast rund; `SLICES`, `envelope` in `mitwachsen-ballon-model.ts`), Weidenkorb mit Rand (Holz; golden bis zur ersten Fahrt), vier Seile, darüber im Halter der Glutstein: rund, dunkel, oben weich glimmend in Orange und Honig (`halo`), keine Flamme, kein Rauch. Am Halt wiegt er sich sanft (nicht bei reduzierter Bewegung und „Kamera bewegen: aus“); beim Einsteigen „Puff“, die Hülle ist kurz praller; unterwegs gleitet er durch die Felder (`rollAt`) und steigt langsam (8 Felder) auf die Reisehöhe zwei über der höchsten Stelle darunter (`flightTop`), sinkt am Ende sanft; hoch in der Luft zeichnet 2D ihn nach allen Reihen (`aloft`). Bei reduzierter Bewegung in Sprüngen von 4 Feldern. Basaltkreise flach an beiden Halten, Pünktchens Stein dunkel und rund (er leuchtet nicht). Kein Rot.
- **Töne:** Anstoßen und Einsteigen „Puff“ (A2 und E3), Abheben „Puff“ und ein langer, leiser Ton, Winken unterwegs leise, Aufsetzen weich, Aussteigen ein Herz (in der Bucht Pünktchens Gruß). „Gute Nacht“: Steht er in Sichtweite des Lichtungsbetts (`bedSight`), pufft er leise, danach glimmt sein Glutstein nicht mehr.
- **Budget:** Welt-Paket Lava gemessen 24,7 KB auf Aufgabe 1 (mit dem Ballon und den geteilten Stücken der Fahrzeuge: ride-kit, ride-save, track; Aufgabe 1 allein 10,4 KB); auf Aufgabe 4 (#101, dort 15,2 KB von 16,3 KB) neu gemessen 29,6 KB, über der Grenze: nach Regel angehoben auf 32,6 KB (gemessen + 10 %); zusammen mit Aufgabe 9 (#102) gemessen 39,8 KB, Grenze nach Regel 43,8 KB. Kern 212,7 KB von 232,3 KB, Fahrzeuge 11,3 KB von 11,8 KB, vorab gespeichert ohne Three.js 929,8 KiB von 958,0 KiB: unter 3 % Luft, darum nach Regel auf 1022,8 KiB (gemessen + 10 %, `PRECACHE_BUDGET` in scripts/verify-pwa.ts; mit Aufgabe 9 940,3 KiB); sonst keine Grenze geändert.
- **Tests:** `worlds/lava/mitwachsen-ballon.test.ts` (Eintrag; Strecke und Halte über die Stichprobe, im tiefen Lauf Seeds 1–20 samt 20, 27 und 56, keine Fahrt über 20 s; nur mit offenem Lavator; vom ersten Besuch an an beiden Halten, Tiere meiden Halt und Stein; hin und zurück über `step`, die erste Fahrt gemerkt, Pünktchen grüßt; Aussteigen in den ersten 2 s; Bild, Glitzis Platz, nichts Rotes, alles fein; Töne und „Gute Nacht“), `worlds/fahrt/mitwachsen-ride.test.ts` („Pendel mit `always`“), `worlds/wolken/mitwachsen-begleiter.test.ts` („im Glutballon … sitzt er auf dem Korbrand“), `mitwachsen-ride-pillion.test.ts` („Glitzi im Glutballon“), Browser-Test „Spiel: Glutballon fliegt von der Bucht auf die Lichtung, ohne Fehler“ (2D und 3D).
- **Offen:** Die Festfahrt beim ersten Heimflug mit voller Lava-Leiste (Runde über der Lichtung, Wimpel `glut`, fünf Dampfwölkchen an der Plattenreihe) kommt mit Aufgabe 10; der Auslöser des Otters („der Glutballon hat das Kind einmal heimgeflogen“) braucht dann ein eigenes Merkmal, `gefahren` zählt jede Richtung. Pünktchens Modell mit Aufgabe 5 zusammenführen. Mit dem Freischalten (Aufgabe 12) die Strecke über mehr Seeds messen (hier 1–100) und `scripts/measure-ride.ts` für den Ballon laufen lassen.

## Aufgabe 11: Alles nutzbar in den anderen Welten (#96, 03.12.2026)

Live für das Kind, nicht hinter `LAVA_LIVE`: Entscheidung 1 („Alles auf einmal“) gilt auch in den Welten, die schon offen sind.

- **Schneeraupe (Eis) und Glitzerblase samt Zahlensteinen (Wolken)** stehen vom ersten Besuch an an ihrem Halt, statt erst ab dem zweiten. Neu ist `RideSpec.always` (in `RIDES` bei `'raupe'` und `'blase'`) und `alwaysThere(spec)` in `src/data/games/mitwachsen-rides.ts`: immer da, ohne Stufe im Spielstand, wie der Rodelreifen (`slide`) und die Trage-Wölkchen (`ferry`). Die Fahr-Engine (`parked`, `tick`, `blocks`) fragt nur noch `alwaysThere`. Nach der ersten Fahrt merkt `withRiddenAlways` (mitwachsen-ride-save.ts) Stufe `bereit` mit `gefahren`, dasselbe Format wie zuvor; der goldene Tritt und das Locken des Halts enden dann wie bisher.
- **Besuchszählung entfernt:** `visit`/`visitsOf` (Eis) und `visitsOf`/`known` samt Zählung in `blaseBump` (Wolken) gibt es nicht mehr; `blaseBump` wählt nur noch am Zahlenstein die Runden. Alte Stände mit `packs.eis.gast` oder `packs.wolken.gast` bleiben gültig, das Feld liest niemand. Keine Migration, kein `VERSION`-Wechsel (Spielstände dürfen ohnehin verloren gehen).
- **Gesucht, nicht geändert:** Sonst gibt es in offenen Welten keine Besuchszählung. Was danach noch in Stufen kommt, hängt an einer Tat des Kindes, nicht an Besuchen: Funkel gräbt das Kind aus, Brücken schaltet es an, Wolkenhaufen wachsen zu Schafen, Bau 2 der Bahn kommt mit der ersten Fahrt nach dem Hau-ruck, der Schlitten hält auf der Lichtung nach der ersten Heimfahrt, Glitzi wird mit dem Glitzerfeuer Begleiter. Das sind Geschichten der Welt, keine Sperren.
- **Volle Leiste, bewusst behalten:** Schlitten (`ready` in `worlds/eis/mitwachsen-sled.ts`), Glitzis Festfahrt (`feastDue` in `worlds/wolken/mitwachsen-flight.ts`) und die Laternenfahrt des Zugs (`feast` in `worlds/bahn/mitwachsen-train.ts`) kommen erst, wenn die Leiste ihrer Welt voll ist (`full(s, …)`: von jeder Art eines zu Hause). Das ist die Schleife der Geschichte (Tiere heimbringen, dafür bringt ein Fahrzeug das Kind heim auf die Lichtung oder es gibt ein Fest), keine Sperre in der offenen Welt; es bleibt so (Spezifikation, Regel 14).
- **Hinführen ohne Stufe:** Die Zahlensteine der Blase locken vom ersten Besuch an (kein `ready`, bis dahin erst nach der ersten Fahrt), gleichzeitig mit ihrem Halt; Funkels Zahlensteine locken, sobald er ausgegraben ist (`dug`), nicht erst nach der ersten Fahrt.
- **Festfahrt Glitzis:** Es tuten auch Schneeraupe und Glitzerblase, wenn das Kind sie nie gefahren hat (`toots` zählt jede Rundfahrt mit `always`, deren Tor offen ist); bis dahin tuteten sie ab dem zweiten Besuch, nach #96 sonst erst nach der ersten Fahrt.
- **Für die Lava-Welt:** Stapftopf und Drehkran bekommen `always: true` (sie sind vom ersten Besuch an da), Zahlensteine wählen ohne Stufe. Regel in CLAUDE.md („Alles auf einmal“).
- **Tests:** `mitwachsen-cat.test.ts` und `mitwachsen-blase.test.ts` („vom ersten Besuch an …“, alte Stände, keine Zählung, erste Fahrt gemerkt), `mitwachsen-sight.test.ts` (der Halt der Raupe lockt schon beim ersten Besuch), „beide locken vom ersten Besuch an“ (`mitwachsen-blase.test.ts`), Funkels Zahlensteine (`mitwachsen-funkel-look.test.ts`), „Festfahrt: wer tutet“ (`mitwachsen-spielorte.test.ts`), Browser-Tests „Schneeraupe“ und „Glitzerblase“ ohne vorgespielten zweiten Besuch. Fingerabdrücke der Welt ändern sich nicht (nur Regeln, keine Karte).
