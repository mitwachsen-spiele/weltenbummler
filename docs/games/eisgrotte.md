# Eisgrotte

Der Geheimort der Eis-Welt, X3 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“. Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Die Eisgrotte“ (Skizzen 5a und 5b). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234) und der Garten oben ([garten-oben.md](garten-oben.md), X1).

**Status:** Schritte a (Pläne mit Prüfungen), b (Tür und Zone 1 mit erster Messung), c (Zonen 2 und 3 mit ihren Wesen), d (Zone 4 mit der Geschichte, dem Geheimweg und dem Andenken) und e (Feinschliff mit zweiter Messung, Anleitung fürs Tablet [eisgrotte-messen.md](eisgrotte-messen.md)) gebaut, hinter dem eigenen Schalter `EISGROTTE_LIVE` (aus); für Jonas ändert sich nichts (Abdrücke). Zu sehen nur im Blick hinein `?entwickler=eis&innen=1` (mit `&wegweiser=1` auch der Wegweiser an der Schmelzwand, mit `&messen=1` die Leiste zum Messen). Es folgt f (Spieltest, beim Vater).

## Aus der Hub-Seite

- Stufe 4, XL, über die Schulter. Etwas gedämpfter als das helle Tal, aber die Eiswände leuchten von innen blau mit türkisen Adern, jede Zone in einem eigenen Blau. Keine Dunkelheit, keine Laterne, nie die Lila- und Rosatöne der Höhle.
- Hinein: ein Spalt im gefrorenen Eisfall am Talende, 3 bis 5 Schritte neben dem Eis-Portal. Schlafend mit Raureif zu, das Eisbärkind schläft davor; wach schimmert er türkis, das Eisbärkind winkt. Bedingung: Eis-Leiste voll, dann schlafen.
- Vier Zonen, Zone für Zone tiefer in den Berg, dazwischen eine breite Eistreppe mit kurzem Abblenden. Hauptweg 1 bis 9, Nebenräume B bis F, Bett A, Geheimweg G.
- Bett drinnen: die Iglu-Bettkammer (A) gleich hinter dem Spalt mit einem Schneebett. Mond-Knopf, Aufwachen und Neustart dort.
- Die Geschichte: Die Eiskrümel-Familie wartet auf ihre große Flocke. Sie leuchtet erst, wenn alle acht beschlagenen Fenster frei gepustet sind, zwei je Zone.
- Wesen: die Eiskrümel-Familie, der schlafende Silberfisch hinter seinem Fenster, die Fische unter dem Eissee. Das Eisbärkind bleibt draußen.
- Kamera: in engen Durchgängen steiler von oben, die Eiswände neben ihr wie Milchglas; Ecken nur als leichter Versatz, keine Spitzkehre; auf dem Eissee geht Jonas ganz normal.

## Schritt a: Pläne mit Prüfungen

Daten im eigenen Paket des Orts `src/scripts/games/worlds/eisgrotte/mitwachsen-eisgrotte.ts` (wie `worlds/garten/`), Tests in `mitwachsen-eisgrotte.test.ts` daneben. Die Prüfungen sind die neutralen aus `mitwachsen-inside.ts` und `mitwachsen-inside-zonen.ts`, die der Garten oben schon nutzt; neu war nichts nötig außer einem kleinen Schritt der Geheimwand (unten, „Geheimweg über zwei Zonen“).

### Die vier Zonen

Lage im Platz der Eisgrotte an der Stelle weit weg (`FAR_SLOTS.eisgrotte`, 120 × 100), mindestens 3 Felder Mauerwerk dazwischen (`EISGROTTE_ZONES`, `ZONE_GAP`):

| Zone | Größe | Lage | begehbar | Höhen | Räume am Hauptweg | Nebenräume |
| --- | --- | --- | ---: | --- | --- | --- |
| 1 Eisgang (`eisgang`) | 32 × 28 | [2, 2] | 364 | 1, 0 | 1 Raum am Spalt, 2 Eisgang (3 breit, ein Versatz, mit dem ersten Fenster), 3 Krümel-Kammer mit Spiegelwand | Iglu-Bettkammer (A, Bett `B`), Spiegel-Nische `S` (B) |
| 2 Klingende Halle (`klanghalle`) | 42 × 30 | [37, 2] | 488 | 1, 0 | 4 Eisröhre (3 breit, ein Versatz), 5 die hohe Halle mit sieben Eiszapfen | Schal-Nische `C` (C), Silberfisch-Becken `D` (D) |
| 3 Stiller Eissee (`eissee`) | 40 × 32 | [2, 35] | 429 | 2, 1, 0 | 6 Eisgang, 7 der Eissee (Eis als Boden), 8 Gang hinab | Schlitten-Höhle `E` (E), Krümel-Kinderzimmer `K` (F) |
| 4 Flockensaal (`flockensaal`) | 36 × 35 | [45, 35] | 871 | 0 | 9 der runde Saal mit der großen Flocke | – (Schmelzwand G) |

Zusammen **2 152 begehbare Felder** (Issue: 2 000 bis 3 000; Hub-Seite für die Eisgrotte: 2 000 bis 2 600).

Zeichen, begehbar: `.` Boden, `T` Tür (der Spalt), `U`, `V`, `W` Eistreppen zwischen den Zonen, `1` bis `9` Mitte der Räume am Hauptweg (Boden, nur Merkfeld), `S`, `C`, `D`, `E`, `K` Funde der Nebenräume (eigene Zeichen, weil `B` das Bett und `F` das Fenster ist), `e` das dicke Eis des Sees, `z` Boden unter einem klingenden Eiszapfen, `B` das Schneebett (fest gebaut wie in der Pyramide). Nicht begehbar: `#` Eiswand, `F` beschlagenes Fenster in der Wand (`FENSTER`), `Y` Spiegelwand (`SPIEGEL`), `G` Schmelzwand und `g` ihr Bild drüben in der Bettkammer (`SCHMELZ`), `X` die große Flocke (2 × 2, `FLOCKE`).

### Was die Tests garantieren

| Regel | Wie |
| --- | --- |
| Erreichbar | In jeder Zone ist jedes begehbare Feld vom Übergang zurück (Tür oder Eistreppe zurück) zu Fuß erreichbar (`reachInFloor`, `stepsFrom`) |
| Größe | zusammen 2 000 bis 3 000 begehbare Felder (`planArea`, `PLAN_LIMITS.size`), jede Zone mindestens 350, die gemessenen Zahlen je Zone stehen im Test |
| Gänge 2 breit | jedes begehbare Feld liegt in einem Quadrat 2 × 2 aus begehbaren Feldern (`narrowSpots`); das Bett zählt dabei als fest wie in der Pyramide |
| Kurzer Rückweg | von jedem Feld höchstens 30 Schritte bis zum Übergang zurück (`PLAN_LIMITS.wayBack`). Gemessen: 30, 30, 30, 28. Darum ist die Halle rund gewölbt statt eckig, und die Eistreppe kommt im Flockensaal in einem Eisblock etwas unter der Mitte an |
| Rampen | Höhen bis 2, zwischen Nachbarn höchstens eine Stufe (`levelProblems`), jede Rampe eine einzelne Stufe zwischen zwei ebenen Stücken (`rampProblems`) |
| Tiefer in den Berg | auf dem kürzesten Weg vom Eingang einer Zone zum Ziel vorn geht es nur hinab oder eben: Eisgang 1 → 0, Halle 1 → 0, Eissee 2 → 1 → 0, Flockensaal eben |
| Keine Spitzkehre | derselbe Weg geht nie zurück Richtung Eingang (Ecken nur als leichter Versatz) |
| Gänge und Räume | Eisgang (2), Eisröhre (4), Eisgang am See (6) und Gang hinab (8) sind 3 breit, je Zone mindestens 6 Felder Gang am Hauptweg; die Räume 1, 3, 5, 7, 9 mindestens 6 breit |
| Nebenräume | jede Sackgasse (`pockets`, Ziele `GOALS`: Tür, Eistreppen, Bett, der Flockensaal mit der 9) höchstens 6 Felder tief und mit ihrem Fund am Ende; jeder Fund in einer Sackgasse; Spiegel-Nische im Eisgang, Schal und Silberfisch in der Halle, Schlitten und Kinderzimmer am See, der Flockensaal keiner |
| Eistreppen | Paare `U` Eisgang–Halle, `V` Halle–Eissee, `W` Eissee–Flockensaal, je 2 breit mit Absatz, Zone für Zone tiefer (`stairProblems`) |
| Hauptweg 1 bis 9 | jeder Raum genau einmal: 1–3 im Eisgang, 4–5 in der Halle, 6–8 am Eissee, 9 im Flockensaal, in jeder Zone weiter weg vom Übergang zurück |
| Das nächste Ziel vorn | vom Absatz jedes Eingangs sieht man gerade zur Eistreppe tiefer hinein, im Flockensaal zur großen Flocke (`inSight`) |
| Bett | genau ein Bett, im Eisgang; `buildInside` mit `bed: 'drinnen'` baut alle vier Zonen in den Platz weit weg (nur Felder des Platzes, ganz, das Bett darin), mit `bed: 'draussen'` wäre es ein Fehler. Ringsum ums Bett Boden (Aufwachen in jeder Drehung), höchstens 5 Schritte hinter dem Spalt (gemessen 5: 4 Schritte vom Absatz vor der Tür), der Hauptweg führt nie durch den Ring ums Bett |
| Tür und Raus | die Tür nur im Eisgang, 2 Felder nebeneinander am Rand, dahinter Eis, davor der Raum am Spalt (1) höchstens 8 Schritte weit (gemessen 3); jede Zone hängt über ihre Eistreppe zurück an der Tür (`wayBack`), der Weg drinnen kennt Tür und alle Treppen in beide Richtungen |
| Geheimweg | genau einer: die Schmelzwand `G` im Flockensaal, 2 Felder in der geraden Ostwand, davor je ein Feld Boden, dahinter nichts Begehbares; höchstens 30 Schritte von der Ankunft (gemessen 20). Drüben kommt Jonas in der Iglu-Bettkammer heraus, auf Boden vor dem Bild `g`, den Blick in die Kammer, höchstens 8 Schritte bis ans Bett und 15 bis zur Tür. Er spart den Weg zurück durch alle Zonen (gemessen 98 Schritte zu Fuß, Test: über 80). Gleich neben der Reihe vor der Wand ein Feld Boden für den Wegweiser mit dem Bett (#255 K3) |
| Acht Fenster | zwei je Zone, je 2 Felder in der Wand, nur von einer Seite zu sehen, davor Boden zum Stehenbleiben: im Eisgang am Gang (2) und in der Krümel-Kammer; in der Halle am Ende der Schal-Nische und des Silberfisch-Beckens; am See am Ende der Schlitten-Höhle und an der Südwand des Sees; im Flockensaal zwei in der Rückwand hinter der Flocke |
| Plätze der Wesen und Dinge | die Spiegelwand (2 Felder) nur in der Krümel-Kammer; sieben Eiszapfen nur in der Halle (5), auf ihrer Höhe, je mindestens 4 Schritte auseinander, ungleich verteilt (nie im Takt); der Eissee ein zusammenhängendes Stück Eis um die 7 (mindestens 150 Felder, Platz für die Fische darunter), eben auf der Höhe des Ufers, ringsum Ufer; die große Flocke 2 × 2 hinten im Saal, nördlich der Ankunft, mit Boden ringsum |

### Geheimweg über zwei Zonen

Die Hub-Seite sagt: „Eine Milchglas-Wand im Flockensaal schmilzt, wenn Jonas hineinläuft. Dahinter führt ein kurzer Gang zurück zur Bettkammer am Spalt.“ Der Flockensaal ist Zone 4, die Bettkammer liegt in Zone 1. Die neutrale Geheimwand (`geheimWalls` in `mitwachsen-inside-geheim.ts`, #255 K1, die Käferwand der Pyramide ist ein Nutzer) kannte bisher nur zwei Seiten in derselben Zone. Neu und neutral: `GeheimPlan.toFloor` (wahlweise) legt die andere Seite (`to`, `back`, `look`) in eine andere Zone; ohne Angabe bleibt alles wie bisher. Getestet in `worlds/pyramide/mitwachsen-pyramide-baukasten.test.ts` („über zwei Zonen“): die Käferwand probehalber mit der anderen Seite in der Halle der Pyramide, diesseits gleich, drüben in der Halle, hindurch steht Jonas dort. Die Schmelzwand selbst (Schmelzen, Bild, Ton, Wegweiser) baut Schritt e.

### Wo der Plan offen war, nächstliegend gewählt

- **Kurzer Gang als Abblenden:** Der „kurze Gang zurück zur Bettkammer“ wäre über vier Zonen hinweg kein kurzer Gang im Plan. Hindurch geht es wie bei der Käferwand mit dem kurzen Abblenden einer Treppe (`insideSlip`), und Jonas steht in der Bettkammer. So bleiben die Zonen, wie sie sind, und kein Feld ändert sich.
- **Bettkammer ein Schritt von draußen:** Die Hub-Seite will die Iglu-Bettkammer „gleich hinter dem Spalt … ein Schritt von draußen“. Ganz an die Tür kann das Bett nicht: Von der Tür sieht Jonas geradeaus den Eisgang hinauf bis zur Eistreppe, und der Hauptweg dorthin führt nie durch den Ring Boden ums Bett (Aufwachen in jeder Drehung). Darum steht das Bett gleich östlich neben diesem Weg, 4 Schritte vom Absatz vor der Tür (5 von der Tür, `PLAN_LIMITS.bed`), am Übergang vom Raum am Spalt in die Kammer; das Bild der Schmelzwand `g` sitzt in der Ostwand auf Höhe des Betts (7 und 8 Schritte bis ans Bett).
- **Eistreppen 2 breit:** Die Hub-Seite nennt sie „breit“. Gebaut sind sie wie alle Treppen der Orte 2 breit mit einem Absatz von mindestens 2 Feldern; der Gang davor ist 3 bis 4 breit. Ob sie im Bild breiter wirken sollen, zeigt Schritt b.
- **Höhen:** Es geht Zone für Zone tiefer, aber jede Zone ist eine eigene Karte, die Höhen gelten je Zone. In jeder Zone geht der Hauptweg nur hinab (je eine Stufe), am See zweimal: hinab zum See, dann der Gang hinab (8).
- **Fenster:** Die Hub-Seite nennt acht, zwei je Zone, und hinter ihnen Schal, Schlitten, Silberfisch und Eisblumen; Skizze 5b zeigt vier in der Rückwand des Flockensaals. Gewählt sind zwei je Zone; die Nebenräume mit „Fenster oder Fund“ haben ihren Fund am Ende, Schal, Silberfisch und Schlitten zusätzlich ihr Fenster dort. Was hinter den übrigen Fenstern steckt, bestimmt Schritt d mit der Geschichte.
- **Spiegel-Nische und Spiegelwand:** Die Krümel-Kammer (3) hat ihre Spiegelwand `Y` in der Westwand, die Spiegel-Nische (B) liegt als Nebenraum am Raum hinter dem Spalt.
- **Raum-Nummern im Plan:** `1` bis `9` stehen als Merkfeld im Plan, damit die Tests den Hauptweg prüfen können; gebaut werden sie als Boden. Die 9 zählt für die Sackgassen als Ziel, denn der Flockensaal ist das Ziel des ganzen Orts.
- **Eiszapfen als Boden:** Ein Zapfen hängt von oben; das Feld darunter ist Boden (`z`), damit Jonas darunter gehen kann und es klingt. Sieben, damit die Halle nicht im Takt klingt, wenn Jonas sie quert.

## Schritt b: Tür und Zone 1 mit erster Messung

Spec: Abschnitt „Eisgrotte: Tür und Zone 1 (#255 X3b)“. Alles hinter `EISGROTTE_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich, auch mit dem Paket der Eisgrotte in der Liste (`mitwachsen-eisgrotte-live.test.ts`).

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Gegend | `eisgrotte` in `REGIONS` (nach dem Garten oben, vor Wasserwelt und Grotte): in der Eis-Welt (`within`), an der Stelle weit weg (`far`), ohne Tor, Platz und Tiere; das Bett steht drinnen (die Iglu-Bettkammer, eigener Eintrag in `HOMES` wie die Bettkammer der Pyramide) | src/data/games/mitwachsen.ts, mitwachsen-homes.ts |
| Tür im Eisfall | der Spalt im Fuß des Eisfalls gerade hinter der Plattform des Eis-Portals am Talende: vom Portal zum Fall geblickt die Spalte der Mitte und die rechts daneben, in der ersten Reihe, in der eine der beiden auf den Fall trifft (`SPALT`, `spaltAt`; der Rand des Tals ist leicht gewellt, darum je Seed gesucht). Diese zwei Felder werden fest und niedrig in der Farbe des Falls (`SPALT_CELL`), davor liegen zwei Felder des gefrorenen Beckens (`porch`). Gelegt gleich nach den Plattformen, vor allem Gewürfelten (`spaltDoors` in `buildKessel`), gemeldet als `Kessel.doors.eisgrotte`; dann ändern sich draußen genau diese zwei Felder (Test je Seed). Wach nach der Tür-Kette (Stufe 4, über Schlaf) | worlds/eis/mitwachsen-eisgrotte-tuer.ts |
| Bild der Tür | ein Block aus dem Eis des Falls (zwei Felder breit, 3,1 hoch, unter der Kante des Falls) mit türkisen Adern und einem schmalen Spalt in der Mitte. Schlafend: Raureif vor dem Spalt, das Eisbärkind liegt eingerollt rechts davor (Augen zu). Wach: Der Raureif ist fort, der Spalt leuchtet von innen türkis, ein türkiser Schimmer liegt davor auf dem Eis, das Eisbärkind sitzt und winkt langsam (zwei Bilder, je 0,9 s; still bei reduzierter Bewegung), darüber der weiße Wach-Stern wie an jeder wachen Tür. 2D und 3D dieselben Körper. Wo der Spalt sitzt, nimmt das Bild von der Tür, die die Welt gelegt hat (`spaltOf` aus `World.insides`), nicht aus einem zweiten Suchen | worlds/eis/mitwachsen-eisgrotte-tuer-look.ts |
| Zone 1 | der Eisgang aus dem Plan in seinem Platz weit weg (`buildEisgrotte`, nur die fertigen Zonen `EISGROTTE_BUILT`), mit dem Schneebett der Iglu-Bettkammer (`bed: 'drinnen'`); die Eistreppe `U` hinab in die Klingende Halle ist bis Schritt c zu (fest, in der Gegend). Felder: Boden aus festem Schnee (`snow`, die Schritte knirschen), Wände aus Eis 2 darüber; Fenster, Spiegelwand und das Bild der Schmelzwand sind Wand | worlds/eisgrotte/mitwachsen-eisgrotte-bau.ts |
| Aussehen | Wände aus hellem, blauem Eis (Muster `eisblock`), am Fuß ein Band aus türkisen Adern mit hellen Lichtpunkten, Boden aus Schnee (Muster `schnee`) mit Tönen je Feld, Schneewehen in den Ecken; kein Dunkel von oben (`top` fehlt), statt Laternen kleine Eiskristalle, die von selbst leuchten (dieselben Lichtinseln), das Licht um die Figur kühl statt warm (`light.nearColor`, neu und neutral). Note je Raum (`EISGROTTE_NOTES`, `ortOf`): Raum am Spalt hell, Eisgang kühler, Krümel-Kammer tiefer blau (die weißen Krümel heben sich ab), Iglu-Bettkammer weiß, Spiegel-Nische hellblau. Dinge: der Spalt von innen (Tageslicht zwischen zwei Eissäulen unter einem Sturz), die Eistreppe hinab zu (ein Vorhang aus Eiszapfen vor Milchglas), das Schneebett unter einer halben Kuppel aus Schneeblöcken (oben offen), die beschlagenen Fenster (Milchglas im Eisrahmen mit einer Eisblume), die Spiegelwand (glattes, helles Eis mit Glanzlicht), das Bild der Schmelzwand in der Bettkammer (Milchglas), Eiskristalle und Schneebüschel an den Wänden | worlds/eisgrotte/mitwachsen-eisgrotte-look.ts |
| Erstes Wesen | die Eiskrümel-Familie in der Krümel-Kammer: drei sitzen schlafend in den Ecken der runden Kammer (ein großer, ein mittlerer, ein kleiner), das Krümelkind rollt langsam auf einer Bahn von 4 Feldern hin und her (alle 4 bis 7 s ein Feld, nie im Takt; neutrale Regeln: nie auf Jonas zu, nie hinter ihn), Jonas darf ihm folgen. Läuft Jonas in einen Krümel, öffnet er die Augen, rollt einen kleinen Kreis und schläft weiter, dazu ein leises „flöck“. Die Mitte der Kammer, der Absatz der Treppe und die Felder vor Spiegelwand und Fenster bleiben frei; gesammelt wird nie | worlds/eisgrotte/mitwachsen-eisgrotte-wesen.ts, -wesen-look.ts |
| Raus, Mond-Knopf | neutral wie in der Pyramide: Raus aus jedem Feld vor den Spalt im Tal; der Mond-Knopf bringt Jonas am Abend ins Schneebett der Iglu-Bettkammer, dort schläft und wacht er | mitwachsen-inside-rules.ts |
| Blick hinein | `?entwickler=eis&innen=1`: Eis-Welt und Eisgrotte kommen, Jonas wacht im Iglubett auf, der Spalt ist wach (Stufe 4 nur im Arbeitsspeicher), gespeichert wird nichts. Mit `&messen=1` die Leiste zum Messen auf dem Tablet | mitwachsen-dev.ts |

Neu und neutral (aus dem Garten oben verallgemeinert, statt eine Kopie anzulegen; der Garten nutzt sie jetzt auch): Treppen in Schritten (`stairsBuilt`, `stairsClosed`), die Felder eines Zeichens auf der Karte (`placeCells`), wohin im Plan „oben“ liegt (`placeUp`), der Raum je Feld (`placeRooms`) und die Wesen vom Plan auf die Karte (`beingsOnPlan`, Typ `BeingOnPlan`), alle in `mitwachsen-inside-zonen.ts`; dazu die Farbe des Lichts um die Figur (`InsideLook3D.light.nearColor`).

### Alle Töne in der Eisgrotte (Schritt b)

| Ton | Wann | Noten |
| --- | --- | --- |
| Eiskrümel „flöck“ | nur als Antwort, wenn Jonas in einen Krümel läuft, einmal je Annäherung | E6 abwärts gleitend, dann H5, Sinus, leise (0,022 und 0,014), zusammen unter 0,3 s |

Der Spalt hat in Schritt b keinen eigenen Ton: Wach geht es beim Hineinlaufen gleich hinein (das Abblenden mit dem Ton der Tür, neutral), schlafend stößt Jonas sanft an. Die Töne der Tür und die knirschenden Schritte kommen mit dem Feinschliff (Schritt e).

### Erste Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, gemessen auf main vom 26.12.2026 (nach #284, mit der Kamera aus dem Review), `taskset -c 0,1`, `ORT=eisgrotte node scripts/measure-inside.ts` (die allgemeine Messung der Orte). Die echten Zahlen kommen vom Tablet. Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Raum am Spalt Stand / Gehen | Eisgang am Fenster Stand / Gehen | Krümel-Kammer Stand / Gehen |
| --- | --- | ---: | ---: | ---: |
| 3D über der Schulter | fein | 11,4 / 10,8 | 8,1 / 9,9 | 17,2 / 14,4 |
| 3D über der Schulter | einfach | 30,5 / 25,6 | 21,4 / 35,0 | 49,0 / 34,9 |
| 2D von oben | fein | 59,8 / 59,9 (0,8 ms je Bild) | 59,8 / 59,8 (1,1 ms) | 59,8 / 59,8 (1,3 ms) |

Zeichenaufrufe in 3D: im Mittel 29 bis 55 je Bild, höchstens 91 (im Gehen, wenn die Wände am Gang neu geschnitten werden). Zum Vergleich der Garten oben in Schritt b im selben Container: fein 20,6 / 25,9 in der Halle, 7,3 / 8,8 im Tunnel, 11,1 / 10,2 an der Quelle. Der Eisgang liegt gleichauf: Im schmalen Gang am Fenster ist es am langsamsten (die Kamera steht steil, viele Wände im Bild), in der runden Krümel-Kammer am schnellsten. Wie überall kosten die feinen Wände in 3D im Container gut die Hälfte bis zwei Drittel der Bildrate; „Feine Wände drinnen: aus“ ist der Rückfall. Auf dem Tablet misst der Vater mit `?entwickler=eis&innen=1&messen=1` (Anleitung wie [pyramide-messen.md](pyramide-messen.md), die Stellen: Raum am Spalt, Eisgang am Fenster, Krümel-Kammer).

### Wo der Plan offen war, nächstliegend gewählt

- **Der Spalt liegt im Fall, nicht 3 bis 5 Schritte neben dem Portal:** Die Hub-Seite will den Spalt „im gefrorenen Eisfall am Talende, 3 bis 5 Schritte neben dem Eis-Portal“. Im Tal steht der Eisfall aber 13 bis 16 Felder hinter dem Mittelfeld der Plattform (über die Seeds 1 bis 120 gemessen), und kein Tal wird gekürzt, keine Plattform rückt. Gewählt ist der Spalt im Fall, gerade hinter dem Portal: Wer mit dem Portal vom Schneebett kommt, sieht ihn geradeaus und ist mit gut einem Dutzend Schritten dort, kein langer Weg.
- **Zwei Felder, sonst nichts:** Der Rand des Tals ist leicht gewellt; der Spalt nimmt die vordere Reihe der beiden Spalten. Steht der Fall in einer Spalte ein Feld weiter hinten, wird dort das Feld des Beckens zum Spalt (in 14 von 120 Seeds); dahinter beginnt der Fall gleich, es bleibt keine Lücke. In allen Seeds liegt davor das gefrorene Becken (Höhe 1, Eis), nie ein Hügel, ein Fähnchen oder eine Spur.
- **Die Tür steht, sobald der Schalter an ist, und schläft dann:** wie im Garten oben; die Felder einer Welt hängen nicht am Spielstand.
- **Das Eisbärkind gehört zum Bild der Tür:** Es ist kein Tier der Leiste und kein neues Tier (Entscheidung: „kein neues Tier“), sondern ein Teil des Bilds: Es liegt auf dem rechten Feld des Spalts vor dem Block, so steht es nie im Weg.
- **Die Bedingung „Eis-Leiste voll“ kommt mit Schritt e:** wie im Garten oben (dort kam „Höhlen-Leiste voll“ mit dem Feinschliff); bis dahin wacht der Spalt nach der Tür-Kette (K2).
- **Das erste Wesen sind die Eiskrümel:** Die Hub-Seite setzt die Krümel „in die Ecken“, die kleinsten ins Kinderzimmer (Zone 3). Die Krümel-Kammer im Eisgang trägt ihren Namen; dort wohnt die Familie, das Kinderzimmer bekommt mit Schritt c die kleinsten. Silberfisch und Fische kommen mit ihren Zonen.
- **Fenster und Spiegel nur im Bild:** Die beschlagenen Fenster stehen als Milchglas in der Wand; freigepustet werden sie mit der Geschichte (Schritt d). Die Spiegelwand ist glattes, helles Eis; das Spiegelbild der Figur kommt mit dem Feinschliff.
- **Die Eistreppe hinab ist bis Schritt c zu:** ein Vorhang aus Eiszapfen vor Milchglas, gegen den man sanft stößt, statt ins Leere zu führen.
- **Kein Dunkel, kühles Licht:** Die Hub-Seite sagt „keine Dunkelheit, keine Laterne“. Darum gibt es kein Dunkel von oben; die neutralen Lichtinseln sind kleine Eiskristalle an den Wänden. Das Licht um die Figur war in jeder Ansicht drinnen warm wie eine Laterne; die Eisgrotte wählt es kühl (`light.nearColor`, ohne Angabe bleibt es warm).
- **Der Blick hinein weckt den Spalt:** Wie beim Garten oben (`awakeIn` gilt für jeden Ort an der Stelle weit weg): Jonas wacht im Iglubett auf, und auch der Weg hinaus und wieder hinein lässt sich zeigen und messen. Gespeichert wird nichts.
- **Holen nur im Blick hinein:** Wie die Pakete von Pyramide und Garten holt das Spiel das Paket der Eisgrotte nie von selbst; das Holen bei wachem Spalt kommt mit dem Freischalten.

## Schritt c: Zonen 2 und 3

Spec: Abschnitt „Eisgrotte: Zonen 2 und 3 (#255 X3c)“. Alles weiter hinter `EISGROTTE_LIVE` (aus); die Welt des Kindes bleibt gleich.

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Bau | `EISGROTTE_BUILT`: Eisgang, Klingende Halle, Stiller Eissee. Die Eistreppen `U` (Eisgang–Halle) und `V` (Halle–See) sind offen (je 2 Felder in beiden Zonen, kurzes Abblenden wie jede Treppe), `W` hinab in den Flockensaal bleibt bis Schritt d zu (der Vorhang aus Eiszapfen). Der See ist Boden aus Eis (`ON_ICE`: das dicke Eis `e` und die Mitte `7`), eben auf der Höhe des Ufers | worlds/eisgrotte/mitwachsen-eisgrotte-bau.ts |
| Aussehen | jede Zone in ihrem eigenen Blau (eigene Bänder je Raum): die Klingende Halle hell und türkis (Eisröhre kühler, die Halle fast weiß mit einem Mosaik aus Reif, Schal-Nische, Silberfisch-Becken), der Stille Eissee tiefer und ruhiger (Eisgang am See, Ufer aus Schnee, der See aus klarem, dunklerem Eis, der Gang hinab am tiefsten, Schlitten-Höhle, das Kinderzimmer weich und weiß). Dinge: offene Eistreppen mit türkisen Kanten und Eissäulchen an den Seiten, die sieben Eiszapfen der Halle (ein Brocken Eis oben, der Zapfen in Absätzen bis 1,8 über dem Boden, knapp über Jonas' Kopf, darunter ein Kranz aus Reif: so sieht man, wo es klingt), feine weiße Risse und Glanzpunkte im Eis des Sees (flach, nichts bricht), das Becken vor dem Fenster des Silberfischs (niedriger Rand aus Eis um dunkles Wasser, leer bis Schritt d), das Schneenest der kleinsten Krümel | worlds/eisgrotte/mitwachsen-eisgrotte-look.ts |
| Silberfisch | schläft hinter seinem beschlagenen Fenster am Ende der Nische (Hub-Seite: „hinter seinem Fenster“), dicht am Glas, längs des Fensters in dessen nördlicher Hälfte (so verdeckt ihn Jonas vor `D` nicht), von der Seite, das Auge zum Gang. Bis das Fenster frei ist (Schritt d), sieht man ihn nur als blassen, blauen Schatten (durchscheinend). Sein Feld ist der Fund `D` vor dem Fenster (dort das leere Becken): Läuft Jonas hinein, kommt er ans Glas (deutlich), das Auge geht auf, die Schwanzflosse schlägt dreimal, eine Luftblase steigt am Glas, „blubb“; dann schläft er weiter | worlds/eisgrotte/mitwachsen-eisgrotte-wesen.ts, -wesen-look.ts |
| Fische unter dem Eis | drei, jeder auf seiner langen Bahn nur auf dem Eis (zweimal quer, einmal längs), alle 3 bis 5 s ein Feld; im Bild ein flacher, dunkelblauer, durchscheinender Schatten. Jonas geht über sie hinweg; tritt er über einen, schlägt er mit der Flosse, ein Ring kleiner Blasen legt sich unter das Eis, „plopp“. Nach den neutralen Regeln nie auf Jonas zu, nie unter ihn; ist er nah, warten sie, und er kann ihnen folgen | ebenda |
| Die kleinsten Krümel | drei winzige im Nest am Ende des Kinderzimmers (einer auf dem Fund `K`), antworten wie die großen mit einem kleinen Kreis und „flöck“; davor ein freies Feld zum Stehen | ebenda |
| Klingende Eiszapfen | geht Jonas unter einem hindurch, klingt er einmal mit seinem eigenen, leisen Glockenton, der Zapfen leuchtet von innen, ein Ring aus Glitzer legt sich auf den Boden, drei Körner rieseln herab; nie von selbst, nie im Takt (die Zapfen stehen ungleich weit auseinander, die Töne liegen in der Reihe des Plans durcheinander) | ebenda |
| Neu und neutral | `BeingKind.steppedOn`: ein Wesen, über oder unter dem die Figur hindurchgeht. Es hält kein Feld; steht die Figur auf seinem Feld, antwortet es einmal, still, bis sie es verlassen hat; rollen nach den Regeln jedes Wesens. Ohne Angabe bleibt alles wie bisher (Pyramide, Garten). Gedacht auch für das Riff. Dazu zeichnet die Szene drinnen in 3D durchscheinende Wesen (`sheer`, `veil`) wie 2D | mitwachsen-inside-wesen.ts, mitwachsen-inside-3d.ts |
| Messstellen | `SPOTS=halle,see`: in der Halle zwischen den Eiszapfen (Plan der Halle 21, 14) und am Ufer des Sees (Plan des Sees 20, 19, Blick über das Eis) | scripts/measure-inside.ts |

### Alle Töne in der Eisgrotte (bis Schritt c)

| Ton | Wann | Noten |
| --- | --- | --- |
| Eiskrümel „flöck“ | nur als Antwort, wenn Jonas in einen Krümel läuft, einmal je Annäherung | E6 abwärts gleitend, dann H5, Sinus, leise (0,022 und 0,014), zusammen unter 0,3 s |
| Silberfisch „blubb“ | nur als Antwort, wenn Jonas hineinläuft | G4 und C5, je aufwärts gleitend, Sinus, leise (0,02 und 0,013) |
| Fisch „plopp“ | nur als Antwort, wenn Jonas über einen Fisch tritt, einmal je Darauftreten | D5 kurz aufwärts, dann A5, Sinus, leise (0,018 und 0,01) |
| Eiszapfen | nur, wenn Jonas darunter tritt, einmal je Daruntergehen | je Zapfen ein Ton der Pentatonik C5 bis D6 (in der Reihe des Plans A5, D5, D6, E5, C6, C5, G5), Sinus 0,7 s, leise (0,026), dazu ein sehr leiser Oberton |

### Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`, `ORT=eisgrotte SPOTS=halle,see node scripts/measure-inside.ts`, auf dem Stand von Schritt c. Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Klingende Halle Stand / Gehen | Am Eissee Stand / Gehen |
| --- | --- | ---: | ---: |
| 3D über der Schulter | fein | 19,7 / 9,9 | 8,0 / 8,4 |
| 3D über der Schulter | einfach | 55,0 / 19,6 | 24,4 / 27,2 |
| 2D von oben | fein | 59,9 / 59,6 (1,5 ms je Bild) | 59,2 / 59,5 (1,6 ms) |

Zeichenaufrufe in 3D im Mittel 25 bis 42 je Bild, höchstens 119 (im Gehen in der Halle, wenn die Wände neu geschnitten werden). Damit liegen Halle und See im Bereich von Zone 1 (fein 8,1 bis 17,2) und des Gartens oben. Am See ist es in 3D mit feinen Wänden am langsamsten: Der Blick geht weit über die große, offene Fläche, viele Wände und Felder im Bild. „Feine Wände drinnen: aus“ bleibt der Rückfall; die echten Zahlen kommen vom Tablet (Stellen wie oben).

**Bundle:** „Welt-Paket Eisgrotte“ gemessen 71,6 KB, über der Grenze von 69,9 KB; die Grenze steigt nach der Regel auf gemessen + 10 % (78,8 KB). Vorab gespeichert 1672,5 von 1796,6 KiB, Grenze unverändert. Nach dem Review (Silberfisch hinter dem Fenster, durchscheinend in 3D) 72,3 KB, unter der Grenze.

### Wo der Plan offen war, nächstliegend gewählt

- **Der Silberfisch schläft hinter seinem Fenster:** Die Hub-Seite nennt ihn „den schlafenden Silberfisch hinter seinem Fenster“ und zählt ihn zu den Stücken Geschichte hinter den beschlagenen Fenstern; der Nebenraum heißt „Silberfisch-Becken“. Darum schwimmt er hinter dem Fenster am Ende der Nische und ist bis Schritt d nur als blasser Schatten durch das Glas zu sehen; pustet Jonas das Fenster frei (Schritt d), sieht er ihn ganz. Hineinlaufen kann Jonas nicht in eine Wand: Das Feld des Fischs ist der Fund `D` vor dem Fenster, dort steht ein kleines, leeres Becken aus Eis, und der Fisch antwortet von dort aus hinter dem Glas. Ob er nach Schritt d ins Becken kommt, bestimmt die Geschichte. Gezeichnet wird er in der nördlichen Hälfte des zwei Felder breiten Fensters, sonst stünde Jonas vor `D` genau davor.
- **Durchscheinend auch in 3D:** Die Szene drinnen zeichnete jedes Wesen deckend, auch die Fische unter dem Eis, die in 2D durchscheinen. Neu und neutral zeichnet sie `sheer` und `veil` wie 2D und die Szene draußen (mitwachsen-inside-3d.ts); kein Wesen von Pyramide oder Garten nutzt es.
- **Von oben (2D) ist die Nische verdeckt:** In 2D liegt die Nische des Beckens hinter ihrer Südwand; wie jedes Wesen in einer Nische zeigt 2D den Fisch halb durchsichtig obenauf (`seeInside`), von oben nur als schmaler Rücken am Fenster. Das Becken (ein Ding) verdeckt die Wand.
- **Fische unter dem Eis als Wesen, über die man geht:** Die Wesen-Regeln kannten nur Wesen, in die man hineinläuft. Neu und neutral `steppedOn`: Die Fische halten kein Feld (Jonas geht über das Eis wie über Boden) und antworten, wenn er über einen tritt. Sie rollen nach denselben Regeln wie jedes Wesen, also nie unter Jonas und nie auf ihn zu.
- **Die Eiszapfen nutzen dieselbe Regel:** Sie sind kein Wesen der Hub-Seite, sondern ein Ding, das antwortet; „unter jedem Eiszapfen klingt ein Ton, nur wenn Jonas darunter geht“ ist genau „auf sein Feld treten“. Jeder Zapfen ist eine eigene Art, so hat jeder seinen Ton, ohne dass das neutrale Ereignis wächst.
- **Die Eiszapfen hängen vom Dunkel:** Drinnen gibt es keine Decke (Spieltest der Pyramide vom 24.12.2026); die Zapfen hängen mit einem Brocken Eis aus dem Dunkel über der Halle, ihre Spitze knapp über Jonas' Kopf. Über der Schulter sieht man sie vor sich hängen; stehen sie über ihm, sieht man den Ring am Boden und das Rieseln.
- **Schal-Nische und Schlitten-Höhle haben nur ihr Fenster:** Schal und Schlitten stecken nach der Hub-Seite hinter den Fenstern; die Nischen bleiben bis zur Geschichte (Schritt d) leer bis auf ihr beschlagenes Fenster.
- **Die kleinsten Krümel liegen im Nest:** drei winzige auf einem Schneenest am Ende des Kinderzimmers; sie liegen still (rollen nicht), antworten aber wie die großen.

## Schritt d: Zone 4 mit der Geschichte

Spec: Abschnitt „Eisgrotte: Zone 4 und die Geschichte (#255 X3d)“. Alles hinter `EISGROTTE_LIVE` (aus); die Welt des Kindes bleibt gleich (`mitwachsen-eisgrotte-live.test.ts` unverändert grün). Tests: `worlds/eisgrotte/mitwachsen-eisgrotte-geschichte.test.ts`.

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Bau | `EISGROTTE_BUILT` mit allen vier Zonen, alle Eistreppen offen (auch `W` hinab in den Flockensaal, im Eisblock etwas unter der Mitte des Saals) | worlds/eisgrotte/mitwachsen-eisgrotte-bau.ts |
| Flockensaal | das hellste, klarste Blau der Grotte (Note `saal`: silbriger Boden, türkises Band), rund, oben offen wie jeder Raum drinnen (keine Decke) | worlds/eisgrotte/mitwachsen-eisgrotte-look.ts |
| Acht Fenster | `FENSTER_PLAN`: zwei je Zone, genau die Fenster `F` der Pläne. Läuft Jonas von einem der zwei Felder davor hinein, pustet er es frei: Klares Glas legt sich in 1,5 s von der Mitte jeder Hälfte darüber, ein paar Reifkörnchen wirbeln zu ihm hin davon, dahinter steckt das Stück Geschichte. Es bleibt frei, für immer; danach glänzt es nur leise | worlds/eisgrotte/mitwachsen-eisgrotte-geschichte.ts, -geschichte-look.ts |
| Hinter den Fenstern | Eisgang: zweimal Eisblumen (am Gang und in der Krümel-Kammer); Klingende Halle: der Schal des Pinguins (Schal-Nische, türkis-weiß gestreift an einem Haken aus Eis, mit Fransen) und der Silberfisch (Silberfisch-Becken, hinter dem freien Fenster deckend statt als blasser Schatten); Eissee: der alte Schlitten (Schlitten-Höhle, Kufen, Latten und Seil aus Holz) und Eisblumen (Südwand); Flockensaal: zweimal Eisblumen hinter der Flocke. Die Eisblumen sind je Fenster anders verzweigt | ebenda, -wesen-look.ts |
| Große Flocke | auf einem runden Sockel aus Eis eine flache, hohe Schneeflocke mit sechs Armen und Seitenzweigen (bis knapp 2,5 über dem Boden), Gesicht zur Ankunft, in der Mitte ein türkiser Kern; matt hellblau, solange Fenster fehlen. Am Sockel acht kleine Kristalle, einer je Fenster, die leuchten, sobald ihr Fenster frei ist: So sieht Jonas, wie weit er ist. Sind alle frei und ist Jonas im Saal, leuchtet sie in 3 s auf, weiß mit weichem Schein (Ereignis 'flocke') | ebenda |
| Polarlicht | sobald die Flocke leuchtet, über dem Saal hinter ihr drei Vorhänge aus türkisen, hellgrünen und hellblauen Bändern über den Wänden, die sich langsam wiegen (16 Bilder in 12 s, nach der Uhr); bei reduzierter Bewegung still | -geschichte-look.ts |
| Geheimweg | die Schmelzwand `G` in der Ostwand: die neutrale Geheimwand über zwei Zonen (`toFloor`, Schritt a). Hineinlaufen: Das Milchglas schmilzt von oben nach unten (1,2 s, Tropfen fallen, eine Pfütze aus hellem Eis bleibt, dahinter ein türkiser Gang); danach hindurch mit kurzem Abblenden, Jonas steht in der Iglu-Bettkammer vor dem Bild der Wand. Daneben derselbe Wegweiser wie auf der Lichtung mit dem Bett (`wayBackSign`, hinter `WEGWEISER_LIVE`) | -geschichte.ts, -geschichte-look.ts |
| Andenken | im selben Takt wie die Flocke merkt der Spielstand das Andenken (`markKeepsake`): Draußen ziehen für immer türkise, leuchtende Adern mit hellen Glitzern durch den Eisfall links, rechts und über dem Spalt. Genau eins, nur Bild, kein Feld ändert sich, kein Tier | worlds/eis/mitwachsen-eisgrotte-tuer-look.ts |
| Messung | `ORT=eisgrotte SPOTS=saal node scripts/measure-inside.ts`, mit `STORY=1` alles erzählt (alle Fenster frei, die Flocke leuchtet, das Polarlicht zieht) | scripts/measure-inside.ts |

### Alle Töne in der Eisgrotte (bis Schritt d)

| Ton | Wann | Noten |
| --- | --- | --- |
| Eiskrümel „flöck“ | nur als Antwort, wenn Jonas in einen Krümel läuft, einmal je Annäherung | E6 abwärts gleitend, dann H5, Sinus, leise (0,022 und 0,014), zusammen unter 0,3 s |
| Silberfisch „blubb“ | nur als Antwort, wenn Jonas hineinläuft | G4 und C5, je aufwärts gleitend, Sinus, leise (0,02 und 0,013) |
| Fisch „plopp“ | nur als Antwort, wenn Jonas über einen Fisch tritt, einmal je Darauftreten | D5 kurz aufwärts, dann A5, Sinus, leise (0,018 und 0,01) |
| Eiszapfen | nur, wenn Jonas darunter tritt, einmal je Daruntergehen | je Zapfen ein Ton der Pentatonik C5 bis D6, Sinus 0,7 s, leise (0,026), dazu ein sehr leiser Oberton |
| Freipusten | ein Fenster wird frei | weiches Hauchen (Rauschen um 1,2 kHz, 0,012), dann E6 (Sinus, 0,014), unter 0,7 s |
| Fenster glänzt | ein freies Fenster, einmal je Annäherung | G6, Sinus, sehr leise (0,01), 0,2 s |
| Flocke glitzert | Jonas läuft in die Flocke, einmal je Annäherung | E6, dann A6, Sinus, sehr leise (0,01 und 0,008) |
| Schmelzwand | sie schmilzt | leises Rieseln (Rauschen um 0,7 kHz, 0,014), zwei Tropfen A5 und E5 (Sinus, gleitend), unter 0,9 s |
| Flocke leuchtet | einmal, am Ende der Geschichte | C5 E5 G5 C6 E6 nacheinander, Sinus, leise (0,026 bis 0,016), unter 1,2 s |
| Hindurch | durch die offene Schmelzwand | das kurze Abblenden der Treppen (neutral) |

Von selbst klingt nichts: zehn Minuten im Saal mit leuchtender Flocke ohne Zutun bleiben still (Test).

### Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`, `ORT=eisgrotte SPOTS=saal node scripts/measure-inside.ts` (die allgemeine Messung der Orte), im Flockensaal gleich vor der Ankunft mit Blick zur großen Flocke. Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Geschichte | Stand / Gehen |
| --- | --- | --- | ---: |
| 3D über der Schulter | fein | noch nichts | 20,0 / 10,9 |
| 3D über der Schulter | fein | alles erzählt (`STORY=1`) | 20,2 / 11,0 |
| 3D über der Schulter | einfach | alles erzählt | 60,2 / 24,5 |
| 2D von oben | fein | alles erzählt | 59,9 / 59,9 (1,4 und 1,1 ms je Bild) |

Zeichenaufrufe in 3D im Mittel 18 bis 41 je Bild, höchstens 121 (im Gehen, wenn die Wände neu geschnitten werden). Der Saal liegt gleichauf mit der Klingenden Halle (fein 19,7 / 9,9) und über dem Eissee (8,0 / 8,4); Flocke, Fenster und Polarlicht kosten im Container kaum etwas. „Feine Wände drinnen: aus“ bleibt der Rückfall; die echten Zahlen kommen vom Tablet (neue Stelle: Flockensaal vor der Flocke).

**Bundle:** „Welt-Paket Eisgrotte“ gemessen 85,4 KB, über der Grenze von 78,8 KB; die Grenze steigt nach der Regel auf gemessen + 10 % (94,0 KB). Die Hub-Seite rechnete für die ganze Eisgrotte mit 55 bis 85 KB; mit dem Feinschliff (Schritt e) kommt noch etwas dazu. „Welt-Paket Eis“ mit dem Andenken 135,0 von 140,6 KB, Grenze unverändert. Vorab gespeichert ohne Three.js 1696,4 von 1796,6 KiB, Grenze unverändert.

### Wo der Plan offen war, nächstliegend gewählt

- **Freipusten heißt hineinlaufen.** Die Hub-Seite sagt „freipusten“; drinnen läuft alles über Hineinlaufen (wie Gießen und Drehen im Garten oben). Läuft Jonas ins Fenster, pustet er es frei; Glitzi zeigt den Weg zu den Fenstern erst mit dem Feinschliff (Schritt e), wenn der Spieltest zeigt, wo Jonas sucht.
- **Was hinter den übrigen Fenstern steckt:** Die Hub-Seite nennt vier Stücke Geschichte (Schal, Schlitten, Silberfisch, Eisblumen) für acht Fenster. Schal, Silberfisch und Schlitten stecken hinter dem Fenster des Nebenraums mit ihrem Namen; hinter den übrigen fünf wachsen Eisblumen, jedes Mal anders verzweigt. Kein neues Ding, das die Hub-Seite nicht nennt.
- **Der Silberfisch bleibt hinter seinem Fenster.** Frei gepustet sieht man ihn deutlich (deckend statt durchscheinend); er schläft weiter und antwortet wie bisher. Ins leere Becken kommt er nicht: Die Hub-Seite nennt ihn „hinter seinem Fenster“.
- **Fortschritt an der Flocke statt im Album.** Die acht Kristalle am Sockel zeigen, wie viele Fenster schon frei sind; ein Album wie im Garten braucht es nicht, die Fenster selbst bleiben frei.
- **Die Flocke wartet auf Jonas im Saal.** Sind alle Fenster frei, leuchtet sie erst, wenn er im Flockensaal ist, damit er sie aufleuchten sieht (wie die Sonnenblume des Gartens). Nichts eilt, nichts geht verloren.
- **Das Polarlicht hängt über den Wänden des Saals,** hinter der Flocke, wo man über der Schulter zur Flocke blickt; oben gibt es drinnen keine Decke. Es ist nur Bild, klingt nicht und wiegt sich nach der Uhr, nie im Takt eines Tons.
- **Der Eisfall schimmert türkis als Adern.** Der Fall selbst ist Gelände (Block, „Gelände bleibt Block“); das Andenken liegt als leuchtende Adern dicht vor seiner Wand im Bild der Tür, so ändert sich kein Feld.
- **Schmelzwand, Wegweiser und Andenken schon jetzt:** Der Plan legte die Schmelzwand auf Schritt e; die Aufgabe zu Schritt d nennt den Geheimweg mit dem Wegweiser und das Andenken, wie beim Garten oben. Die Töne der Tür und die knirschenden Schritte bleiben beim Feinschliff.

## Schritt e: Feinschliff mit zweiter Messung

Spec: Abschnitt „Eisgrotte: Feinschliff (#255 X3e)“. Hub-Seite, Schritt e: „Geheimweg mit Wegweiser, Andenken draußen, Töne, Elternmenü, Platz in der Tür-Kette, Vorab-Speicher nach der Regel anheben. Zweite Messung auf dem Tablet, alle Zonen.“ Geheimweg mit Wegweiser und Andenken kamen schon mit Schritt d. Alles hinter `EISGROTTE_LIVE` (aus); die Welt des Kindes bleibt gleich (`mitwachsen-eisgrotte-live.test.ts` unverändert grün). Tests: `worlds/eisgrotte/mitwachsen-eisgrotte-feinschliff.test.ts`, `worlds/eisgrotte/mitwachsen-eisgrotte-toene.test.ts`.

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Platz in der Tür-Kette | Der Spalt wacht erst, wenn die Eis-Leiste voll ist (von jeder Art des Eises wohnt ein Tier zu Hause) und Jonas geschlafen hat (Hub-Seite „Hinein“: „Bedingung: Eis-Leiste voll, dann schlafen“). Dasselbe neutrale `StagePlace.full` wie beim Garten oben, hier `eis`. Ist die Leiste nicht voll, wird die Eisgrotte übersprungen und kommt in einer späteren Nacht dazu; ein wacher Spalt schläft nicht wieder ein | src/data/games/mitwachsen-stage.ts |
| Elternmenü | Text und Satz beim Hochstellen sagen, worauf der Spalt wartet: „… wenn im Eis von jeder Art ein Tier zu Hause wohnt“ | src/data/games/mitwachsen-stage.ts |
| Jede Zone ihr Blau | Bilder vorher: Über der Schulter lag in Halle, See und Saal ein nachtblauer Dunst über der fernen Wand, die große Flocke stand darin als dunkler Schatten, die Eiszapfen hingen schiefergrau. Jetzt leuchtet jede Zone in ihrem eigenen Blau (Hub-Seite): Helligkeit je Zone (`EISGROTTE_LIFT`: Eisgang 0,4, Halle 0,6, See 0,5, Saal 0,9; neutral `lift`), Hintergrund und Dunst gleiten damit vom Eisblau `#4a7fb0` (vorher Nachtblau `#23466e`) zum leuchtenden Eis `#d2ecf8` (neutral `open`), in hellen Zonen kommt Licht vom Eis zurück (neutral `light.bounce`). Der Eisgang bleibt etwas gedämpfter, der Saal ist am hellsten. Von oben (2D) ändert sich nichts | worlds/eisgrotte/mitwachsen-eisgrotte-licht.ts, -look.ts |
| Dunst weiter weg | neu neutral `InsideLook3D.fog`: wo der Dunst hinter der Figur beginnt und alles deckt; ohne Angabe wie bisher 5 bis 13 Felder (Pyramide, Garten). Die Eisgrotte 8 bis 24: Die Hallen sind über 30 Felder weit, die Flocke steht 12 Felder vor der Ankunft | mitwachsen-inside-look.ts, mitwachsen-inside-3d.ts |
| Flocke und Eiszapfen | die matte Flocke heller (`#d2e6f4` statt `#b8d0e4`), die Eiszapfen in eigenem, hellerem Eis (`zapfen` `#c6e2f4`) statt im Eis der Wände | -geschichte-look.ts, -farben.ts, -look.ts |
| Schritte knirschen | Die Hub-Seite will festen Schnee; Schritt b nannte das Knirschen, gebaut war es nur im Kessel. Jetzt knirscht jeder Schritt auf Schnee und Eis auch in einer Gegend in der Eis-Welt (`stepSound` mit `realmsOfBed`), auf der Lichtung bleibt es der Tapp | mitwachsen-air.ts |
| Töne | eine Liste für die ganze Eisgrotte (unten), gegen den Code geprüft wie in Pyramide und Garten. Dabei kamen zwei Töne aus der Pentatonik heraus: Der Krümel endet jetzt auf A5 statt H5, der Fisch gleitet D5 hinauf zur A5 und A5 hinauf zur D6 (vorher ins Ais und Dis) | -wesen-look.ts |
| Ansehen und Messen | Anleitung für den Vater: [eisgrotte-messen.md](eisgrotte-messen.md) | – |

### Alle Töne in der Eisgrotte

Die vollständige Liste, abgeglichen mit dem Code (Test `worlds/eisgrotte/mitwachsen-eisgrotte-toene.test.ts`): Jede Antwort jedes Wesens und jedes Ereignis der Geschichte läuft durch den Ton-Haken der Eisgrotte; klingt es, steht es hier in seiner Zeile mit jeder Note, ein Gleiten um einen Ganzton oder mehr mit seiner Zielnote. Alles aus der C-Pentatonik (Rauschen hat keine Note), höchstens 0,03 laut, nie länger als 1,2 s, nur als Antwort. Melden ist still, von selbst klingt nichts: zehn Minuten im Saal mit leuchtender Flocke ohne Zutun bleiben still (`mitwachsen-eisgrotte-geschichte.test.ts`).

| Ton | Wann | Noten |
| --- | --- | --- |
| Eiskrümel „flöck“ | als Antwort, wenn Jonas in einen Krümel läuft, einmal je Annäherung | E6 abwärts gleitend bis C6, dann A5, Sinus, leise (0,022 und 0,014), zusammen unter 0,3 s |
| Silberfisch „blubb“ | als Antwort, wenn Jonas hineinläuft | G4 aufwärts gleitend bis D5, dann C5 aufwärts gleitend bis G5, Sinus, leise (0,02 und 0,013) |
| Fisch „plopp“ | als Antwort, wenn Jonas über einen Fisch tritt, einmal je Darauftreten | D5 aufwärts gleitend bis A5, dann A5 aufwärts gleitend bis D6, Sinus, leise (0,018 und 0,01) |
| Eiszapfen | nur, wenn Jonas darunter tritt, einmal je Daruntergehen | je Zapfen einer von C5, D5, E5, G5, A5, C6, D6, Sinus 0,7 s, leise (0,026), dazu sehr leise (0,007) seine Oktave C6, D6, E6, G6, A6, C7, D7 |
| Freipusten | ein Fenster wird frei | weiches Hauchen (Rauschen um 1,2 kHz, 0,012), dann E6 (Sinus, 0,014), unter 0,7 s |
| Fenster glänzt | ein freies Fenster, einmal je Annäherung | G6, Sinus, sehr leise (0,01), 0,2 s |
| Flocke glitzert | Jonas läuft in die Flocke, einmal je Annäherung | E6, dann A6, Sinus, sehr leise (0,01 und 0,008) |
| Schmelzwand | sie schmilzt | leises Rieseln (Rauschen um 0,7 kHz, 0,014), zwei Tropfen A5 aufwärts gleitend bis D6 und E5 aufwärts gleitend bis A5 (Sinus), unter 0,9 s |
| Flocke leuchtet | einmal, am Ende der Geschichte | C5 E5 G5 C6 E6 nacheinander, Sinus, leise (0,026 bis 0,016), unter 1,2 s |
| Schritte | jeder Schritt auf Schnee und Eis | das Knirschen der Eis-Welt (gebaut, `crunch`) |
| Tür hinein | Jonas läuft in den wachen Spalt im Eisfall | tiefer Glockenton G4, Oberton G5 leise (gebaut, `bell`), wie jede Tür |
| Spalt schläft | Jonas läuft gegen den schlafenden Spalt | sanft anstoßen wie an allem Festen (gebaut, `bump`), kein eigener Ton |
| Eistreppe | zwischen zwei Zonen, kurzes Abblenden | Pling der Treppe (gebaut) |
| Hindurch | durch die offene Schmelzwand in die Iglu-Bettkammer | Pling der Treppe (gebaut), kurzes Abblenden |
| Tür hinaus zu Fuß, Raus-Knopf | hinaus vor den Spalt im Tal | Ton des Aufwachens C5 E5 G5 (gebaut, `wake`) |
| Mond-Knopf | am Abend ins Schneebett der Iglu-Bettkammer | gebaut wie in der Pyramide |
| Morgen-Ruf | Glitzi bringt Jonas am Morgen vor den frisch erwachten Spalt | gebaut (#255 K2), still abgeblendet |

### Zweite Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`, `ORT=eisgrotte node scripts/measure-inside.ts` (die allgemeine Messung der Orte) an allen sechs Stellen in einem Lauf, am 26.12.2026 mit dem Feinschliff (dazu `WALLS=einfach` und `TWO_D=1`). Bilder je Sekunde, je 10 s im Stand und im Gehen; „erste Messung“ ist die Zahl aus dem Schritt der Zone (b, c, d):

| Stelle | erste Messung, 3D fein | jetzt, 3D fein | erste Messung, 3D einfach | jetzt, 3D einfach | jetzt, 2D (ms je Bild) | Zeichenaufrufe jetzt (höchstens) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Raum am Spalt | 11,4 / 10,8 (b) | 11,4 / 10,4 | 30,5 / 25,6 | 30,2 / 24,0 | 59,8 / 59,9 (1,1 und 1,0) | 38–48 (122) |
| Eisgang am Fenster | 8,1 / 9,9 (b) | 7,0 / 7,6 | 21,4 / 35,0 | 18,6 / 22,8 | 59,8 / 59,8 (1,1 und 1,2) | 88–93 (106) |
| Krümel-Kammer | 17,2 / 14,4 (b) | 9,9 / 8,1 | 49,0 / 34,9 | 28,1 / 21,0 | 59,8 / 59,8 (1,3 und 1,1) | 94–100 (110) |
| Klingende Halle | 19,7 / 9,9 (c) | 11,0 / 10,0 | – | 31,0 / 25,6 | 59,8 / 59,9 (1,3 und 1,2) | 90–96 (104) |
| Eissee | 8,0 / 8,4 (c) | 8,8 / 9,5 | – | 29,1 / 32,6 | 59,8 / 59,9 (1,3 und 1,2) | 29–40 (40) |
| Flockensaal | 20,0 / 10,9 (d) | 15,7 / 16,4 | 60,2 / 24,5 (d, erzählt) | 46,7 / 41,1 | 59,9 / 59,8 (1,3 und 1,3) | 28–33 (113) |

Was die Zahlen sagen: In 2D bleibt jede Stelle bei vollen 60 Bildern (gut 1 ms je Bild). In 3D liegen Raum am Spalt, Eissee und Saal gleichauf mit der ersten Messung oder darüber. Langsamer sind die Krümel-Kammer und die Klingende Halle: Dort stieg die Zahl der Zeichenaufrufe von 29 bis 55 (Schritt b, nur der Eisgang war gebaut) auf über 90, weil die Zonen nebeneinander im Platz liegen und mit jeder gebauten Zone mehr Stücke hinter den Wänden ins Bild fallen (die neutralen Stücke von 16 × 16 Feldern aus dem Garten oben lassen nur weg, was ganz außerhalb des Bilds liegt). Mit „Feine Wände drinnen: aus“ liegt jede Stelle bei gut 20 bis 47 Bildern. Der weitere Dunst kostet nichts (er zeichnet nichts weg und nichts dazu). Nichts an der Ansicht wird hier geändert: Ob das Tablet mit feinen Wänden reicht, zeigt erst die Messung dort ([eisgrotte-messen.md](eisgrotte-messen.md)); reicht es nicht, ist der nächste Schritt, nur die Zone der Figur zu zeichnen (neutral, für alle Orte), nicht ein Sparen an der Eisgrotte.

### Vorab-Speicher und Bundle

- **Vorab-Speicher:** vorab gespeichert 2 231,8 KiB, ohne Three.js 1 696,9 KiB von 1 796,6 KiB Budget (5,5 % Luft). Nach der Regel (`PRECACHE_BUDGET` in scripts/verify-pwa.ts: angehoben erst unter 3 % Luft, dann auf gemessen + 10 %, nie auf Vorrat) bleibt die Grenze. Die ganze Eisgrotte ist seit Schritt b darin: 37,4 KiB vorab (Paket 37,2 KiB und 3D-Teil 0,2 KiB).
- **Bundle-Gate:** „Welt-Paket Eisgrotte“ 85,7 KB von 94,0 KB (8,8 % Luft), Grenze bleibt; die Hub-Seite rechnete mit 55 bis 85 KB. „Welt-Paket Eis“ 135,0 von 140,6 KB, unverändert.

### Wo der Plan offen war, nächstliegend gewählt

- **„Eis-Leiste voll“ als Bedingung der Kette, wie im Garten oben:** dasselbe Feld `full`, keine eigene Regel für die Eisgrotte.
- **Der Spalt bekommt keinen eigenen Ton:** Schritt b ließ die Töne der Tür für den Feinschliff offen. Wie am Garten oben: hinein die Glocke jeder Tür, schlafend das Anstoßen. Ein eigener Ton am schlafenden Spalt lüde zum Hineinwollen ein, ohne dass es geht.
- **Helligkeit statt Nachtblau:** Die Hub-Seite sagt „etwas dunkler, das Eis leuchtet von selbst“. Das Nachtblau als Hintergrund las sich über der Schulter als Dunkelheit, die die Hub-Seite nicht will. Gewählt: die neutralen Bausteine des Gartens (`lift`, `open`, `bounce`), so dass jede Zone ihr eigenes Blau bekommt und der Eisgang die gedämpfteste bleibt; das „Dunkle Orte hell“ der Eltern wirkt wie überall.
- **Das Spiegelbild der Figur kommt noch nicht:** Schritt b stellte es für den Feinschliff in Aussicht. Ein echtes Spiegelbild braucht eine neue, neutrale Figur-Kopie in beiden Ansichten (2D und 3D) samt Tests, mehr als ein Feinschliff; die Hub-Seite nennt nur die Spiegelwand. Sie bleibt glattes, helles Eis mit Glanzlicht. Ob Jonas ein Spiegelbild vermisst, zeigt der Spieltest (f).
- **Glitzi zeigt den Weg zu den Fenstern noch nicht:** wie in Schritt d entschieden, erst wenn der Spieltest zeigt, wo Jonas sucht (wie im Garten oben).
- **Zwei Töne geändert statt die Regel aufzuweichen:** Krümel und Fisch lagen nicht in der C-Pentatonik, die Pyramide und Garten einhalten. Kleinere Schritte im selben Charakter (A5 statt H5, reine Quinte und Quarte beim Gleiten).

