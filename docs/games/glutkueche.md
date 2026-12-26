# Glutküche

Der Geheimort der Lava-Welt, X4 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“. Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Die Glutküche“ (Skizzen 7a und 7b). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234), der Garten oben ([garten-oben.md](garten-oben.md), X1) und die Eisgrotte ([eisgrotte.md](eisgrotte.md), X3).

**Status:** Schritt a gebaut (Pläne mit Prüfungen). Noch keine Gegend, keine Ofenklappe am Kochtopfberg, kein Paket in der Welt, nichts zu sehen; für Jonas ändert sich nichts. Es folgen b (Tür und Zone 1 mit erster Messung, hinter dem eigenen Schalter `GLUTKUECHE_LIVE`, aus, Entwickler-Schalter wie beim Garten), c (Zonen 2 und 3), d (Zone 4 mit der Geschichte), e (Feinschliff mit zweiter Messung) und f (Spieltest, beim Vater).

## Aus der Hub-Seite

- Stufe 4, XL, über die Schulter. Heller und wärmer als der Krater, wie ein Bauernhaus am Abend: Honig, Cremekacheln, Terrakotta, Kupfer, im Gang warme Lichtinseln. Glut nur hinter Ofenglas und unter dem Kessel, Jonas fasst nie Feuer an. Blubbern nur ab und zu, keine Küchenuhr, kein „Pling, fertig“.
- Hinein: Ist die Lava-Leiste voll und Jonas hat geschlafen, liegt morgens Pünktchen mit einem Kochlöffel am Bett. Ein kurzer Weg aus erkalteten Basaltplatten legt sich zur Insel; die runde Ofenklappe am Fuß des Kochtopfbergs ist die Tür, halb offen mit warmem Licht, der Griff golden.
- Vier Zonen, ein Haus mit Stockwerken, dazwischen je eine kurze Treppe mit Abblenden. Hauptweg 1 bis 9, Nebenräume B bis G, Bett A, Geheimweg H.
- Bett drinnen: die Gästestube (A) mit Oma Glimms Ofenbett gleich hinter der Ofenklappe. Mond-Knopf, Aufwachen und Neustart dort.
- Die Geschichte: Der Kochtopfberg hat Geburtstag. Jonas holt aus jeder Zone etwas (Beeren, einen Keks, ein Glas), auf dem goldenen Kochplatz kommt alles in den Kessel, jede Mischung klappt; dann pustet der Berg einen bunten Ring, und im Speisesaal gehen alle Lampen an.
- Wesen: Oma Glimm, die Salamanderfrau am Kessel, und die Fünkchen. Sie antworten und bleiben an ihrem Platz; gesammelt wird keins. Pünktchen wartet draußen.
- Kamera: Kein Weg um den Kessel. Vom Gang kommt Jonas gerade auf den goldenen Kochplatz zu; steht er darauf, dreht sich die Kamera in etwa einer halben Sekunde sanft zum Topf und bleibt dort, zurück mit dem Wendepfeil. Im Speisesaal geht der Weg an der Tafel entlang, nicht um sie herum.

## Schritt a: Pläne mit Prüfungen

Daten im eigenen Paket des Orts `src/scripts/games/worlds/glutkueche/mitwachsen-glutkueche.ts` (wie `worlds/garten/` und `worlds/eisgrotte/`), Tests in `mitwachsen-glutkueche.test.ts` daneben. Die Prüfungen sind die neutralen aus `mitwachsen-inside.ts` und `mitwachsen-inside-zonen.ts` und das Werkzeug `src/scripts/games/test-inside-plans.ts`. Dort ist neu und neutral (unten, „Verallgemeinert“): Stücke in der Wand, feste Stücke ohne Weg rundherum, Spitzkehren und der Geheimweg in Zahlen.

### Die vier Zonen

Lage im Platz der Glutküche an der Stelle weit weg (`FAR_SLOTS.glutkueche`, 120 × 100), mindestens 3 Felder Mauerwerk dazwischen (`GLUTKUECHE_ZONES`, `ZONE_GAP`):

| Zone | Größe | Lage | begehbar | Höhen | Räume am Hauptweg | Nebenräume |
| --- | --- | --- | ---: | --- | --- | --- |
| 1 Warmer Gang (`warmgang`) | 28 × 30 | [2, 2] | 269 | 0 | 1 Raum an der Ofenklappe, 2 Gang (3 breit, ein Versatz, mit dem Bild der Durchreiche), 3 Gang mit der Topf-Orgel (4 breit, sieben Töpfe an der Ostseite) | Gästestube (A, Bett `B`), Vorratskammer `R` (B), Gewürzstube `C` (C) |
| 2 Backstube (`backstube`) | 38 × 32 | [33, 2] | 559 | 1, 0 | 4 Mehlgang (3 breit, ein Versatz), 5 die runde Backstube mit dem Plätzchen-Ofen | Mühlenkammer `D` (D), Aschenest `E` (E) |
| 3 Speisesaal (`speisesaal`) | 41 × 35 | [2, 37] | 641 | 0, 1 | 6 Aufgang aus dem Block (3 breit), 7 der Saal mit der langen Tafel | Teestube `F` (F) |
| 4 Küchenhalle (`kuechenhalle`) | 42 × 28 | [46, 37] | 666 | 1, 0 | 8 Gang aus dem Block (3 breit), 9 die Halle mit dem Kochplatz am Kessel | Blasebalgkammer `G` (G) |

Zusammen **2 135 begehbare Felder** (Issue: 2 000 bis 3 000; Hub-Seite für die Glutküche: 2 000 bis 2 600).

Zeichen, begehbar: `.` Boden, `T` Tür (die Ofenklappe), `U`, `V`, `W` Treppen zwischen den Zonen, `1` bis `9` Mitte der Räume am Hauptweg (Boden, nur Merkfeld), die Funde `R`, `C`, `D`, `E`, `F`, `G` (die Buchstaben der Skizze, nur die Vorratskammer heißt `R`, weil `B` das Bett ist), `o` Boden unter einem Topf der Topf-Orgel (`TOPF`), `p` die Trittplatte vor dem Plätzchen-Ofen (`TRITT`), `k` der goldene Kochplatz (`KOCHPLATZ`), `B` das Ofenbett (fest gebaut wie in der Pyramide). Nicht begehbar: `#` Wand, `O` Plätzchen-Ofen in der Wand (`OFEN`), `X` der Kessel 4 × 3 (`KESSEL`), `S` Oma Glimms Ofenbank (`OFENBANK`), `L` die lange Tafel (`TAFEL`), `n` die Bänke der Fünkchen (`BANK`), `H` die Durchreiche und `h` ihr Bild drüben im warmen Gang (`DURCH`).

Weitere Daten für die späteren Schritte: `ZUTATEN` (was Jonas je Zone für die Suppe holt und wo sie in den Kessel kommt) und `WESEN` (Oma Glimm auf der Ofenbank, die Fünkchen auf den Bänken und im Aschenest).

### Was die Tests garantieren

| Regel | Wie |
| --- | --- |
| Erreichbar | In jeder Zone ist jedes begehbare Feld vom Übergang zurück (Ofenklappe oder Treppe zurück) zu Fuß erreichbar (`reachInFloor`, `stepsFrom`) |
| Größe | zusammen 2 000 bis 3 000 begehbare Felder (`planArea`, `PLAN_LIMITS.size`), der warme Gang mindestens 250, jede Halle mindestens 500, die gemessenen Zahlen je Zone stehen im Test |
| Gänge 2 breit | jedes begehbare Feld liegt in einem Quadrat 2 × 2 aus begehbaren Feldern (`narrowSpots`); das Bett zählt dabei als fest |
| Kurzer Rückweg | von jedem Feld höchstens 30 Schritte bis zum Übergang zurück (`PLAN_LIMITS.wayBack`). Gemessen: 27, 30, 30, 30. Darum kommen die Treppen im Speisesaal und in der Küchenhalle in einem Block unter der Mitte an, und die Hallen sind rund gewölbt |
| Rampen | Höhen bis 1, zwischen Nachbarn höchstens eine Stufe (`levelProblems`), jede Rampe eine einzelne Stufe zwischen zwei ebenen Stücken (`rampProblems`) |
| Ein Haus mit Stockwerken | auf dem Hauptweg jeder Zone geht es nur in eine Richtung, je eine Stufe: warmer Gang eben, Backstube hinab (1 → 0), Speisesaal hinauf (0 → 1), Küchenhalle hinab (1 → 0) |
| Keine Spitzkehre | der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher (`turnsBack`) |
| Gänge und Räume | Gang (2), Mehlgang (4), Aufgang (6) und Gang (8) 3 breit, der Gang mit der Topf-Orgel (3) 4 breit; je Zone mindestens 5 Felder Gang am Hauptweg; die Räume 1, 5, 7, 9 mindestens 6 breit |
| Nebenräume | jede Sackgasse (`pockets`, Ziele `GOALS`: Tür, Treppen, Bett, die 9) höchstens 6 Felder tief und mit ihrem Fund am Ende; jeder Fund in einer Sackgasse; Vorratskammer und Gewürzstube im warmen Gang, Mühlenkammer und Aschenest in der Backstube, Teestube im Saal, Blasebalgkammer in der Halle |
| Höchstens eine Abzweigung je Raum | Hub-Seite, Verlaufen: jeder Raum 1 bis 9 hat höchstens einen Nebenraum (`branchesPerRoom`: der Raum eines Merkfelds ist, was ohne die Nebenräume zusammenhängend so breit ist wie das Merkfeld, ein Saal breiter als 4, ein Gang höchstens 4; ein Nebenraum zählt für den Raum vor seinem Eingang). Gemessen: Gänge 2 und 3 (ein Gang) die Gewürzstube, 1 die Vorratskammer, 4 die Mühlenkammer, 5 das Aschenest, 7 die Teestube, 9 die Blasebalgkammer |
| Treppen | Paare `U` Gang–Backstube, `V` Backstube–Speisesaal, `W` Speisesaal–Küchenhalle, je 2 breit mit Absatz (`stairProblems`) |
| Hauptweg 1 bis 9 | jeder Raum genau einmal: 1–3 im warmen Gang, 4–5 in der Backstube, 6–7 im Speisesaal, 8–9 in der Küchenhalle, in jeder Zone weiter weg vom Übergang zurück |
| Das nächste Ziel vorn | vom Absatz jedes Eingangs sieht man gerade zur Treppe tiefer hinein, in der Küchenhalle zum Kessel (`inSight`) |
| Bett | genau ein Bett, im warmen Gang; `buildInside` mit `bed: 'drinnen'` baut alle vier Zonen in den Platz weit weg (nur Felder des Platzes, ganz, das Bett darin), mit `bed: 'draussen'` wäre es ein Fehler. Ringsum ums Bett Boden, höchstens 5 Schritte hinter der Ofenklappe (gemessen 5), der Hauptweg führt nie durch den Ring ums Bett |
| Tür und Raus | die Ofenklappe nur im warmen Gang, 2 Felder nebeneinander am Rand, dahinter Wand, davor der Raum an der Klappe (1) höchstens 8 Schritte weit; jede Zone hängt über ihre Treppe zurück an der Tür (`wayBack`), der Weg drinnen kennt Tür und alle Treppen in beide Richtungen |
| Geheimweg | genau einer: die Durchreiche `H` in der geraden Ostwand der Küchenhalle, 2 Felder, davor je ein Feld Boden, dahinter nichts Begehbares, höchstens 30 Schritte von der Ankunft. Drüben steht Jonas im Gang (2) des warmen Gangs auf Boden vor dem Bild `h`, den Blick in den Gang, höchstens 15 Schritte bis zur Ofenklappe und zum Bett. Er spart den Weg zurück durch alle Zonen (Test: über 80 Schritte). Gleich neben der Reihe davor ein Feld Boden für den Wegweiser mit dem Bett (#255 K3) |
| Kochplatz | der Kessel 4 × 3 an der Rückwand der Küchenhalle (`leansOnWall`: kein Weg um ihn herum), Oma Glimms Ofenbank daneben an der Wand; der goldene Kochplatz 2 × 2 gleich vor dem Kessel, schmaler als er, vom Absatz der Treppe in derselben Spalte geradeaus erreicht, der ganze Hauptweg der Halle in einer Spalte |
| Tafel | die lange Tafel (2 breit, mindestens 8 lang, in der Richtung des Wegs) lehnt an der Wand, kein Weg um sie herum; mindestens 12 Bänke für die Fünkchen gleich daneben, jede mit Boden davor; der Hauptweg geht neben ihr her |
| Topf-Orgel | sieben Töpfe nur im Gang (3), in einer Reihe längs der Ostwand (rechts, wenn Jonas nach Norden geht), in ungleichen Abständen (nie im Takt) |
| Plätzchen-Ofen | 2 Felder in der Wand der Backstube, nur von einer Seite zu sehen, die Trittplatte 2 Felder gleich davor |
| Geschichte und Wesen | aus jeder der ersten drei Zonen eine Zutat (`ZUTATEN`), in der Küchenhalle der Kochplatz; zwei Wesen (`WESEN`) mit ihren Plätzen im Plan |

### Verallgemeinert

Statt die Prüfungen der Eisgrotte zu kopieren, sind die allgemeinen Teile ins neutrale Werkzeug `test-inside-plans.ts` gewandert (`planTools`):

- `inWallProblems`: ein Stück in der Wand (Fenster der Eisgrotte, Plätzchen-Ofen, Durchreiche) hängt zusammen, ist nur von einer Seite zu sehen, davor Boden, dahinter nichts.
- `leansOnWall`: ein festes Stück (Kessel, Tafel) berührt über die acht Nachbarn die Außenwand; dann führt kein Weg rundherum.
- `turnsBack`: wo ein Weg seinem Anfang wieder näher kommt (Spitzkehre), unabhängig von der Himmelsrichtung.
- `secretWay`: der Geheimweg in Zahlen (Wand, Bild drüben, Blick, Schritte von der Ankunft, zur Tür und zum Bett drüben, der Weg zu Fuß zurück über die Zonen, Platz für den Wegweiser).
- `branchesPerRoom`: wie viele Nebenräume von jedem Raum mit Merkfeld abgehen (Hub-Seite: „höchstens eine Abzweigung je Raum“); nur ganze Sackgassen zählen, nicht jede Engstelle darin.

Die Eisgrotte nutzt `inWallProblems` und `secretWay` jetzt auch (ihre Zahlen bleiben); der Garten oben hat keine Geheimwand und bleibt, wie er ist.

### Wo der Plan offen war, nächstliegend gewählt

- **Nebenräume je Zone:** wie in Skizze 7b: Gästestube (A), Vorratskammer (B) und Gewürzstube (C) im warmen Gang, die Gewürzstube rechts vom Gang (2) gegenüber der Vorratskammer; Mühlenkammer (D) und Aschenest (E) an der Backstube; Teestube (F) am Speisesaal; Blasebalgkammer (G) in der Küchenhalle beim Kessel. Die Geschichte („aus jeder Zone etwas“) geht so auch: Das Glas für den Saal kommt aus der Teestube. Die Vorratskammer hängt am Raum an der Ofenklappe (1), nicht am Gang (2), damit jeder Raum höchstens eine Abzweigung hat.
- **Zwei Wesen:** Die Hub-Seite nennt zwei (Oma Glimm, die Fünkchen); das Issue erlaubt 2 bis 4. Es bleibt bei den zweien der Hub-Seite.
- **Ankunft im Block:** Damit jedes Feld höchstens 30 Schritte vom Übergang liegt und der Ort trotzdem über 2 000 Felder kommt, kommen die Treppen in Speisesaal und Küchenhalle in einem Block unter der Mitte an (wie im Flockensaal der Eisgrotte). Der Aufgang (6) und der Gang (8) sind die Gänge aus dem Block hinaus.
- **Höhen:** „Eine Treppe tiefer“ und „oben“ sind die Stockwerke (Zonen). In jeder Zone geht der Hauptweg nur in eine Richtung: hinab in die Backstube, hinauf in den Saal, hinab vom Gang (8) in die Halle, so schaut Jonas vom Gang auf den Kessel.
- **Durchreiche drüben:** „Er steht wieder im warmen Gang“: Er kommt im Gang (2) heraus, nicht in der Gästestube; das Bild der Durchreiche sitzt in dessen Ostwand, nah an der Ofenklappe.
- **Topf-Orgel:** Sieben Töpfe hängen über der Ostseite des 4 breiten Gangs (3), rechts, wenn Jonas nach Norden geht, wie Skizze 7a („Rechts hängen sieben Kupfertöpfe an einer Stange“). Die Abstände sind 1 und 2 Felder gemischt, damit sie beim Gehen nicht im Takt klingen.
- **Kochplatz 2 × 2:** schmaler als der Kessel (4 breit), damit der Kessel von jedem Feld des Platzes geradeaus vor Jonas steht und die Kamera nur einen Blick braucht.
