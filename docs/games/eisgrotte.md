# Eisgrotte

Der Geheimort der Eis-Welt, X3 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“. Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Die Eisgrotte“ (Skizzen 5a und 5b). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234) und der Garten oben ([garten-oben.md](garten-oben.md), X1).

**Status:** Schritt a gebaut (Pläne mit Prüfungen). Noch keine Gegend, keine Tür im Eisfall, kein Paket in der Welt, nichts zu sehen; für Jonas ändert sich nichts. Es folgen b (Tür und Zone 1 mit erster Messung, hinter dem eigenen Schalter `EISGROTTE_LIVE`, aus), c (Zonen 2 und 3), d (Zone 4 mit der Geschichte), e (Feinschliff mit zweiter Messung) und f (Spieltest, beim Vater).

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
