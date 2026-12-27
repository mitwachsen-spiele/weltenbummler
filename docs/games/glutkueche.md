# Glutküche

Der Geheimort der Lava-Welt, X4 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“. Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Die Glutküche“ (Skizzen 7a und 7b). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234), der Garten oben ([garten-oben.md](garten-oben.md), X1) und die Eisgrotte ([eisgrotte.md](eisgrotte.md), X3).

**Status:** Schritt a gebaut (Pläne mit Prüfungen), Schritt b gebaut (Gegend, Ofenklappe am Westfuß des Kochtopfbergs mit den Platten über die Lava, Zone 1 mit Aussehen, Regeln, den Fünkchen und der Topf-Orgel, erste Messung), Schritt c gebaut (Backstube und Speisesaal mit offenen Treppen, Aussehen je Zone, den Fünkchen im Aschenest und auf den Bänken und der Mühle der Mühlenkammer), Schritt d gebaut (die Küchenhalle mit Kessel, goldenem Kochplatz, Oma Glimm und Blasebalg, die Geschichte von der Geburtstagssuppe mit Holen, Tragen, Backen und Kochen, der bunte Ring, die Lampen im Saal, die Durchreiche mit dem Wegweiser und das Andenken draußen), Schritt e gebaut (Feinschliff: Platz in der Tür-Kette mit voller Lava-Leiste, Pünktchen mit dem Kochlöffel an der Klappe, jede Zone ihr warmes Licht, alle Töne in einer Liste, zweite Messung; Anleitung fürs Tablet [glutkueche-messen.md](glutkueche-messen.md)), alles hinter dem eigenen Schalter `GLUTKUECHE_LIVE` (aus): Für Jonas ändert sich nichts. Ansehen mit `?entwickler=lava&innen=1` (mit `&wegweiser=1` der Wegweiser an der Durchreiche, mit `&messen=1` die Leiste zum Messen). Es folgt f (Spieltest, beim Vater).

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

## Schritt b: Tür und Zone 1 mit erster Messung

Spec: Abschnitt „Glutküche: Tür und Zone 1 (#255 X4b)“. Alles hinter `GLUTKUECHE_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich, auch mit dem Paket der Glutküche in der Liste (`mitwachsen-glutkueche-live.test.ts`).

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Gegend | `glutkueche` in `REGIONS` (nach der Eisgrotte, vor Wasserwelt und Grotte): in der Lava-Welt (`within`), an der Stelle weit weg (`far`), ohne Tor, Platz und Tiere; das Bett steht drinnen (die Gästestube mit Oma Glimms Ofenbett, eigener Eintrag in `HOMES` wie die Bettkammer der Pyramide) | src/data/games/mitwachsen.ts, mitwachsen-homes.ts |
| Tür am Berg | die runde Ofenklappe am Westfuß der Insel des Kochtopfbergs: zwei Felder der Insel übereinander (`OFENKLAPPE`, im Grundriss [−3, 23] und [−3, 24], in jedem Seed gleich), Blick hinaus nach Westen. Davor der kurze Weg aus erkalteten Basaltplatten vom Westufer über die Lava (`PLATTEN`, 2 breit, 4 lang, auf der Höhe der Lava, hell wie der Rundweg), die letzten zwei sind die Felder vor der Klappe (`porch`). Gelegt ganz zuletzt im Bau der Lava-Welt (`ofenklappeDoors` in `buildLava`, nach allem, was würfelt, wohnt und erreichbar ist), gemeldet als `Kessel.doors.glutkueche`; dann ändern sich draußen genau diese zehn Felder (Test je Seed). Wach nach der Tür-Kette (Stufe 4, über Schlaf) | worlds/lava/mitwachsen-glutkueche-tuer.ts |
| Bild der Tür | ein kleines Ofenhaus aus Terrakotta mit einem Bogen aus Cremekacheln (hell vor dem dunklen Berg), darin die runde Klappe aus Kupfer. Schlafend: zu, kein Licht, der Griff dunkles Kupfer. Wach: Die Klappe steht halb offen (an der linken Angel schräg nach vorn), dahinter warmes Licht in Honig und Creme, davor ein warmer Schimmer auf den Platten, der Griff golden (dort geht man hinein), darüber der weiße Wach-Stern wie an jeder wachen Tür. 2D und 3D dieselben Körper; wo die Klappe sitzt, nimmt das Bild von der Tür, die die Welt gelegt hat (`ofenklappeOf` aus `World.insides`). In 2D legt `platteBox` die Platten als flache Steine hin (Boden auf Höhe 0 zeichnet die Ansicht sonst nicht) | worlds/lava/mitwachsen-glutkueche-tuer-look.ts |
| Kante der Lava | In 2D zeigt Block-Lava jetzt eine Vorderseite, wo davor eine der Platten zur Ofenklappe liegt (`frontBelow`: begehbarer Rundweg-Basalt auf Höhe 0, tiefer als die Lava); sonst schien zwischen Lava und Platten der Himmel durch. Nur vor den Platten, die es ohne Schalter nicht gibt: vor Dampfbank, Saum und Ufer keine Kante (Test: ohne Schalter vor keinem Lavafeld der Lava-Welt, Seeds 1, 42, 7). Die Blasen im Glutsee prüfen dazu die gebaute Welt (`lakeBubbles`): Auf und neben den Platten steigt keine auf | mitwachsen-glut-2d.ts |
| Zone 1 | der warme Gang aus dem Plan in seinem Platz weit weg (`buildGlutkueche`, nur die fertigen Zonen `GLUTKUECHE_BUILT`), mit Oma Glimms Ofenbett (`bed: 'drinnen'`); die Treppe `U` hinab in die Backstube ist bis Schritt c zu (fest, in der Gegend). Felder: Boden aus Terrakotta-Platten (Gelände `basalt`), Wände aus Basalt 2 darüber; das Bild der Durchreiche ist Wand | worlds/glutkueche/mitwachsen-glutkueche-bau.ts |
| Aussehen | Wände aus warmem, dunklem Basalt (Muster `sandstein`, gemauert), am Fuß ein Band aus Cremekacheln mit honigfarbenen Punkten, Boden aus Terrakotta-Platten (Muster `platte` und seine Spielarten) mit Tönen je Feld; kein Dunkel von oben, warmes Grundlicht wie in einem Bauernhaus am Abend, Lampen hinter Glas an den Wänden (die neutralen Lichtinseln, alle 5 Felder). Note je Raum (`GLUTKUECHE_NOTES`, `ortOf`): Raum an der Klappe Honig, Gang (2) Terrakotta, Gang mit der Topf-Orgel etwas dunkler, Gästestube rosig, Vorratskammer und Gewürzstube heller. Dinge: die Ofenklappe von innen (eine runde Öffnung mit dem warmen Schein des Kraters, die Klappe halb offen, ringsum Kacheln), die Treppe hinab zu (eine Holztür mit Kupferbeschlägen und einem runden Fensterchen, durch das warmes Licht fällt), Oma Glimms Ofenbett (eine Bank aus Cremekacheln, rot bezogen, am Kopfende der gekachelte Ofen mit einem Fenster aus Ofenglas, hinter dem Glut glimmt), die Stange der Topf-Orgel über der Ostseite des Gangs (3), das Bild der Durchreiche (eine Holzklappe mit Kupferband im Kachelrahmen, dort kommt in Schritt e der Geheimweg an), ein Regal mit Beeren und Glutpilzen in der Vorratskammer, eins mit bunten Gläsern in der Gewürzstube, an den Wänden Kochlöffel, Kupferschalen und Kräuterbündel. Kein Gold | worlds/glutkueche/mitwachsen-glutkueche-look.ts |
| Erstes Wesen | die Fünkchen: drei dösen in der Gästestube auf ihren Aschekissen an Nord- und Ostwand, gegenüber dem Ofenbett (Plan 22/20, 25/20, 26/23), kleine Flammen in Orange und Honig mit einem hellen Schopf, nicht alle gleich groß; sie glimmen sacht. Schein (`halo`) trägt nur die Spitze, bei der Antwort dazu der helle Kern, nie der Leib: so sehen sie in 2D aus wie in 3D (Farbe und Augen bleiben), nicht wie die Lampen an der Wand. Läuft Jonas in eins, öffnet es die Augen, blinzelt einmal und leuchtet kurz heller (2 s: die Flamme wächst, jede Lage eine Farbstufe heller, ein heller Kern), dazu ein leises, warmes „fff“. Sie bleiben an ihrem Platz (keine Bahn), der Ring ums Bett und der Weg hinein bleiben frei; gesammelt wird nie | worlds/glutkueche/mitwachsen-glutkueche-wesen.ts, -wesen-look.ts |
| Topf-Orgel | die sieben Kupfertöpfe hängen an Haken unter der Stange über den Feldern `o` (Unterkante 1,55 über dem Boden, Jonas geht darunter durch). Tritt Jonas unter einen Topf, schwingt er sacht aus und klingt tief und warm, einmal je Darunter-Gehen (neutral `steppedOn` wie die Eiszapfen der Eisgrotte); von Süden nach Norden steigen die Töne, in ungleichen Abständen, nie im Takt | worlds/glutkueche/mitwachsen-glutkueche-wesen.ts, -wesen-look.ts |
| Raus, Mond-Knopf | neutral wie in der Pyramide: Raus aus jedem Feld auf die Platten vor der Klappe; der Mond-Knopf bringt Jonas am Abend in Oma Glimms Ofenbett, dort schläft und wacht er | mitwachsen-inside-rules.ts |
| Blick hinein | `?entwickler=lava&innen=1`: Lava-Welt und Glutküche kommen, Jonas wacht im Ofenbett auf, die Klappe ist wach (Stufe 4 nur im Arbeitsspeicher), gespeichert wird nichts. Mit `&messen=1` die Leiste zum Messen auf dem Tablet | mitwachsen-dev.ts (unverändert, gilt für jeden Ort) |

Nichts Neues im Neutralen drinnen: Treppen in Schritten, Felder und Räume vom Plan, Wesen vom Plan und `steppedOn` kamen mit Garten oben und Eisgrotte und reichen. Neu und allgemein ist nur die Kante der Block-Lava in 2D (`frontBelow`).

### Alle Töne in der Glutküche (Schritt b)

| Ton | Wann | Noten |
| --- | --- | --- |
| Fünkchen „fff“ | nur als Antwort, wenn Jonas in ein Fünkchen läuft, einmal je Annäherung | G4 leicht fallend, dann C5, Sinus, leise (0,018 und 0,011), zusammen unter 0,3 s |
| Topf der Topf-Orgel | nur als Antwort, wenn Jonas unter einen Topf tritt, einmal je Darunter-Gehen | je Topf ein Ton von C3 (Süden) bis D4 (Norden): C3, D3, E3, G3, A3, C4, D4, Sinus 0,9 s (0,032) mit leiser Oktave darüber (0,008) |

Die Ofenklappe hat in Schritt b keinen eigenen Ton: Wach geht es beim Hineinlaufen gleich hinein (das Abblenden mit dem Ton der Tür, neutral), schlafend stößt Jonas sanft an. Blubbern nur ab und zu und die Töne der Tür kommen mit den späteren Schritten.

### Erste Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, gemessen auf dem Stand dieses Schritts (auf feat/255-glut-a vom 26.12.2026), `taskset -c 0,1`, `ORT=glutkueche node scripts/measure-inside.ts` (die allgemeine Messung der Orte). Die echten Zahlen kommen vom Tablet. Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Raum an der Klappe Stand / Gehen | Gang (2) Stand / Gehen | Gang mit der Topf-Orgel Stand / Gehen | Gästestube Stand / Gehen |
| --- | --- | ---: | ---: | ---: | ---: |
| 3D über der Schulter | fein | 15,5 / 13,5 | 9,3 / 10,8 | 12,7 / 12,0 | 12,0 / 10,5 |
| 3D über der Schulter | einfach | 37,7 / 33,7 | 24,3 / 30,5 | 32,9 / 28,7 | 32,9 / 25,3 |
| 2D von oben | fein | 59,9 / 59,9 (0,9 ms je Bild) | 59,8 / 59,8 (1,2 ms) | 59,9 / 59,9 (1,2 ms) | 59,8 / 59,9 (1,0 ms) |

Zeichenaufrufe in 3D: im Mittel 25 bis 49 je Bild, höchstens 101 (im Gehen am Gang mit der Topf-Orgel, wenn die Wände neu geschnitten werden). Zum Vergleich die Eisgrotte in Schritt b im selben Container: fein 11,4 / 10,8 am Spalt, 8,1 / 9,9 im Eisgang, 17,2 / 14,4 in der Krümel-Kammer. Der warme Gang liegt gleichauf: im schmalen Gang (2) am langsamsten (die Kamera steht steil, viele Wände im Bild), im Raum an der Klappe am schnellsten. Die feinen Wände kosten in 3D im Container wie überall gut die Hälfte bis zwei Drittel der Bildrate; „Feine Wände drinnen: aus“ ist der Rückfall. Auf dem Tablet misst der Vater mit `?entwickler=lava&innen=1&messen=1` (Anleitung wie [eisgrotte-messen.md](eisgrotte-messen.md), die Stellen: Raum an der Klappe, Gang (2), Gang mit der Topf-Orgel, Gästestube).

### Wo der Plan offen war, nächstliegend gewählt

- **Die Klappe am Westfuß, nicht vorn:** Vorn auf der Insel, zum Bett hin, fällt der Lavafall des Kochtopfbergs in den See; dort sitzt keine Tür (Jonas fasst nie Feuer an). Am Westfuß ist die Insel gerade, und das Westufer ist über den Rundweg schnell erreicht. Die Platten sind 4 Felder lang („ein kurzer Weg“).
- **Die Platten liegen auf der Höhe der Lava, das Topfboot gleitet darüber:** Die Runde des Topfboots führt einmal um die Insel, jeder Weg vom Ufer zur Insel kreuzt sie. Lägen die Platten eine Stufe höher (wie der Saum), führe das Boot durch sie hindurch; so gleitet es flach über sie hinweg (die Prüfung, dass kein Fahrzeug unter eine Oberfläche fährt, bleibt auch mit dem Schalter erfüllt). Jonas geht von Ufer und Insel eine Stufe hinab auf die Platten, wie in eine flache Rinne; die Lava daneben zeigt ihre Kante.
- **Platten und Klappe stehen, sobald der Schalter an ist; die Klappe schläft dann:** wie Spalt und Wurzeltreppe; die Felder einer Welt hängen nicht am Spielstand. Dass sich die Platten am Morgen „hinlegen“ (Pünktchen klopft dreimal), kommt mit dem Feinschliff (Schritt e), mit der Bedingung „Lava-Leiste voll“ und Pünktchen mit dem Kochlöffel am Bett; bis dahin wacht die Klappe nach der Tür-Kette (K2).
- **Das erste Wesen sind die Fünkchen in der Gästestube:** Die Hub-Seite setzt im warmen Gang kein Wesen; die Fünkchen dösen „auf den Bänken im Speisesaal und im Aschenest“, Oma Glimm am Kessel. Am nächsten liegen die Fünkchen bei Oma Glimms warmem Ofenbett (wie die Tropfis an der Quelle im Garten oben); Bänke und Aschenest bekommen ihre mit den Zonen 2 und 3, Oma Glimm kommt mit der Küchenhalle.
- **Die Topf-Orgel klingt schon:** Sie steht im warmen Gang und ist „Was Jonas tut“ in Zone 1; gebaut mit den neutralen Regeln der Eiszapfen. Sie ist kein Wesen der Hub-Seite und wird nie gesammelt.
- **Die Treppe hinab ist bis Schritt c zu:** eine kleine Holztür mit Kupferbeschlag und warmem Licht im Fensterchen, gegen die man sanft stößt, statt ins Leere zu führen.
- **Holen nur im Blick hinein:** Wie die Pakete von Pyramide, Garten und Eisgrotte holt das Spiel das Paket der Glutküche nie von selbst; das Holen bei wacher Klappe kommt mit dem Freischalten.

## Schritt c: Zonen 2 und 3

Spec: Abschnitt „Glutküche: Zonen 2 und 3 (#255 X4c)“. Alles hinter `GLUTKUECHE_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich (`mitwachsen-glutkueche-live.test.ts`). Tests: `worlds/glutkueche/mitwachsen-glutkueche-zonen.test.ts`.

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Bau | `GLUTKUECHE_BUILT` hat jetzt warmen Gang, Backstube und Speisesaal. Die Treppen `U` (hinab in die Backstube) und `V` (hinauf in den Saal) sind offen: 8 Treppen-Felder, kurzes Abblenden wie jede Treppe drinnen. `W` hinauf in die Küchenhalle bleibt bis Schritt d zu (die kleine Holztür). Die lange Tafel `L` und die Bänke `n` liegen fest in der Gegend auf der Höhe des Saals (`IM_SAAL`, `SAAL_STUFE`: der Baukasten gibt einem festen Stück die Höhe seiner begehbaren Nachbarn, die Mitte der 2 breiten Tafel hat keine), der Plätzchen-Ofen `O` ist Wand, die Trittplatte `p` Boden | worlds/glutkueche/mitwachsen-glutkueche-bau.ts, mitwachsen-glutkueche.ts |
| Aussehen | Note je Raum (`ortOf` mit Zone): die Backstube mehlig hell (Mehlgang wie bestäubt, die runde Backstube am hellsten, die Mühlenkammer holzig, das Aschenest grau), der Speisesaal in Honig und Holz (Aufgang Terrakotta, Saal honiggelb, Teestube rosig); jede Zone mit eigenen Bändern, alle Böden warm, kein Gold. Dinge: offene Treppen mit Kanten aus Kupfer und Pfosten aus Holz mit Kupferkappe; der Plätzchen-Ofen gekachelt in der Nordwand der Backstube, ein rundes Fenster aus Ofenglas über beide Felder mit Glut dahinter (flach an der Wand: Glut nur hinter Glas), ein Bogen aus Kupfer; davor die Trittplatte aus Kacheln mit Kupferrand, flach im Boden; das Aschenest als graue Mulde mit niedrigem Rand; die lange Tafel aus Holz mit Tischtuch, Tellern und Bechern, die Bänke daneben, darüber drei Hängelampen an einer Schnur (aus: Creme ohne Schein, über Jonas' Kopf); in der Teestube ein Regal mit bunten Teegläsern und einer Kupferkanne; an den Wänden der Backstube Mehlsäcke und Backbleche, im Saal Krüge und Tellerborde | worlds/glutkueche/mitwachsen-glutkueche-look.ts |
| Fünkchen | wie in der Gästestube (Art `fuenkchen`, „fff“), dazu zwei kleine im Aschenest (eins auf dem Fund `E`) und sechs auf den Bänken an der Tafel: vier auf der Ostbank am Weg (Plan Spalte 14, Zeilen 8, 10, 13, 16, ungleiche Abstände), zwei auf der Westbank (Spalte 11, Zeilen 12 und 15), mit dem Blick von der Tafel weg. Auf einer Bank sitzt ein Fünkchen auf dem Sitz (`SAAL_MOEBEL.bench`). Sie bleiben an ihrem Platz, keins steht auf dem Hauptweg, vor einer Treppe oder auf der Trittplatte | worlds/glutkueche/mitwachsen-glutkueche-wesen.ts, -wesen-look.ts |
| Mühle | die kleine Mühle der Mühlenkammer (Hub-Seite: „deren kleine Mühle sich dreht, wenn Jonas hineinläuft“): ein Holzbock mit zwei runden Mühlsteinen, oben ein Trichter, eine Kurbel, daneben ein Mehlsack, an der Wand am Ende der Kammer auf dem Fund `D` und dem Feld daneben. Läuft Jonas hinein, dreht sich die Kurbel zweimal herum (vier Stellungen je Runde), vorn stäubt ein wenig Mehl, dazu ein leises, hölzernes Klappern. Ein Ding, das antwortet, kein Wesen der Hub-Seite (wie der Krug der Pyramide), mit denselben neutralen Regeln | ebenda |

Nichts Neues im Neutralen: Treppen, Räume und Wesen vom Plan, Wesen mit mehreren Feldern (`more`) und fest auf Bänken gab es schon.

### Alle Töne in der Glutküche (Schritt c)

| Ton | Wann | Noten |
| --- | --- | --- |
| Fünkchen „fff“ | wie in Schritt b, auch im Aschenest und auf den Bänken | wie in Schritt b |
| Topf der Topf-Orgel | wie in Schritt b | wie in Schritt b |
| Mühle | nur als Antwort, wenn Jonas in die Mühle läuft, einmal je Annäherung | drei kurze Sinustöne A3, G3, A3 (0,09 s, 0,016, 0,013, 0,011), nach 0 s, 0,38 s und 1,0 s: ungleiche Abstände, nie im Takt |

Die Treppen klingen wie jede Treppe drinnen (neutral). Nichts meldet sich von selbst.

### Messung (Container, Schritt c)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, auf dem Stand dieses Schritts (27.12.2026), `taskset -c 0,1`, `ORT=glutkueche SPOTS=backstube,saal node scripts/measure-inside.ts`. Die Stellen: mitten in der runden Backstube (Plan der Backstube 18, 12, Blick zum Plätzchen-Ofen) und im Saal neben der Tafel (Plan des Saals 17, 18, Blick die Tafel entlang mit den Fünkchen). Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Backstube Stand / Gehen | Saal an der Tafel Stand / Gehen |
| --- | --- | ---: | ---: |
| 3D über der Schulter | fein | 21,2 / 11,8 | 9,0 / 9,8 |
| 3D über der Schulter | einfach | 58,9 / 29,7 | 29,1 / 32,0 |
| 2D von oben | fein | 59,9 / 59,9 (1,4 ms je Bild) | 59,8 / 59,8 (1,5 ms) |

Zeichenaufrufe in 3D: im Stand 24 (Backstube) und 35 (Saal), im Gehen bis 128 (in der Backstube, wenn die Wände neu geschnitten werden). Der Saal liegt mit den feinen Wänden gleichauf mit dem Gang (2) des warmen Gangs (9,3 / 10,8) und dem Eissee der Eisgrotte (8,0 / 8,4): viel Tafel, Bänke, Teller und acht Körper im Bild. Mit einfachen Wänden um 30. Die echten Zahlen kommen vom Tablet (`?entwickler=lava&innen=1&messen=1`, die neuen Stellen: Backstube, Saal an der Tafel).

**Bundle:** „Welt-Paket Glutküche“ gemessen 75,5 KB, über der Grenze von 74,1 KB; die Grenze steigt nach der Regel auf gemessen + 10 % (83,1 KB). Vorab gespeichert 1 744,6 von 1 796,6 KiB (ohne Three.js), nur noch 2,9 % Luft; nach der Regel steigt die Grenze auf gemessen + 10 % (1 919,1 KiB). Die Lava-Welt bleibt, wie sie ist.

### Wo der Plan offen war, nächstliegend gewählt

- **Backen kommt mit der Geschichte:** Die Hub-Seite lässt den Plätzchen-Ofen auf der Trittplatte nach 3 bis 4 Sekunden einen leuchtenden Keks backen, der ins Album kommt und den die Feuerwesen draußen bekommen. Das ist Geschichte und Spielstand (Schritt d: Holen und Tragen, Fortschritt). In Schritt c stehen Ofen und Trittplatte schon da, die Platte noch ohne Gold (Gold nur für Aktionen); sie wird mit dem Backen golden.
- **Die Lampen im Saal sind aus:** „im Speisesaal gehen alle Lampen an“ ist das Ende der Geschichte. Die drei Hängelampen über der Tafel hängen schon, noch ohne Schein; hell ist der Saal trotzdem durch die neutralen Lampen hinter Glas an den Wänden.
- **Die Mühle antwortet beim Hineinlaufen in sie:** „dreht sich, wenn Jonas hineinläuft“; wie bei jedem Wesen drinnen antwortet sie, wenn Jonas in sie hineinläuft (am Ende der Kammer), einmal je Annäherung. Sie hält die zwei Felder am Ende, wie der Silberfisch der Eisgrotte seinen Fund.
- **Fünkchen auf den Bänken antworten beim Hineinlaufen:** „Läuft Jonas vorbei, blinzelt eins“; wie in der Gästestube (Schritt b) antwortet ein Fünkchen, wenn Jonas in es hineinläuft, also an die Bank tritt, auf der es sitzt. Ein Blinzeln schon beim bloßen Vorbeigehen hätte beim Gang die Tafel entlang viele Antworten hintereinander gebracht, fast im Schritt.
- **Acht Fünkchen:** Die Hub-Seite nennt keine Zahl. Zwei im kleinen Nest, sechs auf den 15 Bänken, damit die Tafel bewohnt aussieht und nicht voll; mehr Körper kosten im Saal Bildrate.
- **Blick der Fünkchen auf den Bänken:** von der Tafel weg in den Saal, so sieht Jonas ihre Gesichter, wenn er an der Tafel entlanggeht.


## Schritt d: Zone 4 mit der Geschichte

Spec: Abschnitt „Glutküche: Zone 4 und die Geschichte (#255 X4d)“. Alles hinter `GLUTKUECHE_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich (`mitwachsen-glutkueche-live.test.ts`). Tests: `worlds/glutkueche/mitwachsen-glutkueche-geschichte.test.ts`, das Andenken in `worlds/lava/mitwachsen-glutkueche-tuer.test.ts`.

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Bau | `GLUTKUECHE_BUILT` hat alle vier Zonen, die Treppe `W` hinauf in die Küchenhalle ist offen (12 Treppen-Felder). Kessel `X` und Ofenbank `S` liegen fest auf der Höhe der Halle (`IN_DER_HALLE`), die Durchreiche `H` ist Wand | worlds/glutkueche/mitwachsen-glutkueche-bau.ts |
| Aussehen | die Halle am hellsten und wärmsten (Honig und Kupfer), der Gang (8) Terrakotta, die Blasebalgkammer holzig; der goldene Kochplatz (Gold in Kupferrand, flach im Boden) und Oma Glimms Ofenbank aus Cremekacheln mit einem Kissen in Honig (`halle`); die Trittplatte vor dem Plätzchen-Ofen ist jetzt golden (Backen ist Aktion) | -look.ts, -dinge.ts |
| Kessel | ein bauchiger Kessel aus Kupfer mit zwei Henkeln auf einem gekachelten Herd, vorn hinter einem Gitter die Glut (Glut nur dort und hinter Ofenglas). Oben die Suppe: helle Brühe, dann die Mischfarbe der letzten sechs Zutaten (Beeren himbeerrosa, Gewürz honig, Keks karamell, Tee mint). Ab und zu steigt eine Blase (alle 2,3 s eine von drei Stellen, nach der Uhr, nie zu einem Ton; still keine). Ein Körper der Geschichte, weil die Suppe die Farbe wechselt | -geschichte-look.ts |
| Holen und tragen | Tritt Jonas auf den Fund der Vorratskammer (R), der Gewürzstube (C) oder der Teestube (F), nimmt er ein Schälchen Beeren, ein Gewürzglas oder ein Teeglas (ein weiches „tock“). Er trägt immer eins: Ein anderer Fund tauscht (das alte steht wieder im Regal). Getragen wird es in der linken Hand seitlich neben der Figur, auf Höhe der Hand mit der Oberkante über der Hüfte (Review: vorn vor dem Bauch verdeckte der eigene Körper es über der Schulter ganz), neutral im Kern (`State.thing`; die Teile bringt das Paket mit, `WorldPack.things` aus -hand.ts, der Kern trägt sie beim Ankommen ein, `addThings`/`thingOf` in data/games/mitwachsen-dinge.ts); es bleibt in der Glutküche wie die Laterne in der Grotte (Raus, ein anderer Ort oder die Nacht nehmen es weg) | -geschichte.ts, -hand.ts, mitwachsen-carry.ts, mitwachsen-state.ts |
| Plätzchen-Ofen | 3,5 s auf der goldenen Trittplatte stehen (`BACKEN`, der Kern zählt `State.still`): Das Ofenglas glüht in vier Stufen heller, dann liegt ein leuchtender Keks vor dem Glas, Jonas hat ihn in der Hand, ein warmes Pusten aus dem Ofen (kein „Pling, fertig“). Die Formen kommen der Reihe nach (Phönix, Feuersalamander, Lavawal, Glutseepferdchen, Flämmchen, Glutqualle, Glutraupe, Glutdino; `KEKS_FORMEN`), jede einmal ins Album (die Leiste unten, flache Umrisse 7 × 7, `KEKS_UMRISS`). Wieder backen nach einem Schritt von der Platte | -geschichte.ts, -geschichte-look.ts |
| Kamera am Kessel | Tritt Jonas auf ein Feld des Kochplatzes, schaut die Figur zum Kessel; die Kamera über der Schulter dreht wie bei jeder Vierteldrehung sanft mit (etwa eine halbe Sekunde) und bleibt dort. Zurück mit dem Wendepfeil; solange er auf dem Platz bleibt, dreht nichts zurück. Oma Glimm gähnt, rührt einmal und kichert | -geschichte.ts |
| Kochen | vom Kochplatz in den Kessel laufen (ein Druck auf „vor“): Was Jonas trägt, kommt hinein, „blubb-blubb“, die Suppe wechselt die Farbe, ein kleiner Ring in ihrer Farbe steigt auf (2 s). Mit leeren Händen blubbert er nur leise, einmal je Annäherung | -geschichte.ts, -geschichte-look.ts |
| Das Ende | Ist aus jeder der drei ersten Zonen etwas im Kessel (Beeren oder Gewürz, ein Keks, Tee; Reihenfolge und Menge gleich): ein großer bunter Ring aus 30 Wölkchen in Honig, Rosa, Lila, Himmelblau, Mint und Pfirsich steigt aus dem Kessel (4 s); er steht schräg wie ein Rauchring, der zu Jonas schaut (45° nach hinten gelehnt, Review: flach lag er über der Schulter fast auf der Kante), so ist er in 3D und von oben rund. Die sechs Farben stehen einmal für Ring und Andenken (`GLUTKUECHE_RING` in data/games/mitwachsen-geheimorte.ts), Oma Glimm gähnt, rührt und kichert, der Blasebalg zieht dreimal, die drei Hängelampen im Speisesaal leuchten von da an. Gespeichert in `packs.glutkueche.geschichte` (`zonen`, `fertig`) | -geschichte.ts, -geschichte-look.ts |
| Oma Glimm | die Salamanderfrau auf ihrer Ofenbank gleich rechts neben dem Kessel (Art `glimm`, zwei Felder, keine Bahn): rund, apricot mit honigfarbenen Tupfen, cremefarbene Schürze, lila Kopftuch, der Schwanz über die Bank geringelt, ein großer Holzlöffel. Döst; bei der Antwort (3 s) gähnt sie, taucht den Löffel in den Kessel und kichert. Sie kommt nie auf Jonas zu | -wesen.ts, -glimm-look.ts |
| Blasebalg | in der Blasebalgkammer auf dem Fund `G` und dem Feld daneben (Art `blasebalg`, ein Ding, das antwortet, wie die Mühle): zwei Bretter mit Lederfalten und einer Düse aus Kupfer. Hineinlaufen oder das Ende der Geschichte: Er zieht dreimal in ungleichen Abständen, aus der Düse pustet ein Wölkchen | -wesen.ts, -glimm-look.ts |
| Geheimweg | die Durchreiche in der Ostwand der Halle (neutral `geheimWalls` mit `toFloor`, wie die Schmelzwand der Eisgrotte): Hineinlaufen, die Klappe aus Holz schwingt nach oben auf (1,2 s), dahinter warmes Licht; danach hindurch mit kurzem Abblenden, Jonas steht im Gang (2) vor dem Bild der Durchreiche, nah an Klappe und Bett. Daneben derselbe Wegweiser wie auf der Lichtung, mit dem Bett (`wayBackSign`, hinter `WEGWEISER_LIVE`) | -geschichte.ts, -geschichte-look.ts |
| Andenken | genau eins, kein Tier: Draußen schwebt für immer ein bunter Ring aus 18 Wölkchen in denselben sechs Farben um den Hals des Kochtopfbergs wie eine Kette (frei um die dritte Stufe, Unterkante 2,9 über dem Ofenhaus und dem Wach-Stern), und wiegt sich langsam auf und ab (bei reduzierter Bewegung still). Nur Bild, kein Feld ändert sich (neutral `markKeepsake`, `andenkenBodies`) | worlds/lava/mitwachsen-glutkueche-tuer-look.ts |

Neu und neutral ist das Ding in der Hand (`State.thing`, `WorldPack.things`, `addThings`/`thingOf`, `carried`, `carryKey`, `handsFree`, `keepLamp` und `sleep` im Kern; die Modelle bleiben im Paket). Nach dem Review verallgemeinert statt zum dritten Mal kopiert: der Stand jeder Geschichte (`DONE`, `progressOf`, `settled`, `settledAll`, `storyRecord`, `writePackKey` in mitwachsen-inside-geschichte.ts) und das Bild jeder Geheimwand samt Wegweiser (`slidOpen`, `geheimBodies` in mitwachsen-inside-geheim-look.ts), genutzt von Garten oben, Eisgrotte und Glutküche. Geheimwand, Wegweiser, Wesen auf festen Feldern, `beingSays` und `markKeepsake` kamen mit Pyramide, Garten oben und Eisgrotte und reichen.

### Alle Töne in der Glutküche (Schritt d)

| Ton | Wann | Noten |
| --- | --- | --- |
| Fünkchen, Topf, Mühle | wie in den Schritten b und c | wie dort |
| Nehmen | Jonas nimmt eine Zutat, einmal | G4, dann C5, Sinus, leise (0,014 und 0,011) |
| Keks | der Keks ist fertig, einmal je Stehen | warmes Pusten (Rauschen um 0,5 kHz, 0,01), dann E4 (0,014); kein „Pling“ |
| Kessel | etwas kommt in den Kessel | „blubb-blubb“: E4, C4, G4, je kurz und hinab gleitend, nach 0, 0,19 und 0,47 s (ungleich) |
| Blubb | mit leeren Händen am Kessel, einmal je Annäherung | D4, kurz, hinab gleitend (0,012) |
| Ring | das Ende, einmal | weiches Rauschen, dann C5 D5 E5 G5 A5 nacheinander, weich (höchstens 0,024) |
| Oma Glimm | wenn Jonas auf den Kochplatz tritt oder in sie hineinläuft, am Ende | ein leises Gähnen E4 hinab gleitend, nach 2,1 s „hi-hi-hi“ C5 D5 C5, sehr leise |
| Blasebalg | wenn Jonas hineinläuft, am Ende | dreimal weiches Pusten (Rauschen um 0,3 kHz) nach 0, 0,9 und 2,0 s |
| Durchreiche | die Klappe schwingt auf, einmal | G3 (Dreieck), dann D3 |

Nichts meldet sich von selbst, nichts klingt im Takt; zehn Minuten in der Halle ohne Zutun bleiben still (Test).

### Messung (Container, Schritt d)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, auf dem Stand dieses Schritts (27.12.2026), `taskset -c 0,1`, `ORT=glutkueche SPOTS=halle node scripts/measure-inside.ts` (mit `STORY=1` die Suppe gekocht). Die Stelle: in der Küchenhalle vor dem Kochplatz (Plan der Halle 22, 9, Blick zum Kessel mit Oma Glimm daneben). Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Halle vor dem Kessel Stand / Gehen | mit erzählter Geschichte Stand / Gehen |
| --- | --- | ---: | ---: |
| 3D über der Schulter | fein | 21,1 / 11,7 | 21,1 / 11,7 |
| 3D über der Schulter | einfach | – | 60,0 / 29,6 |
| 2D von oben | fein | – | 60,0 / 59,9 (1,2 / 1,4 ms je Bild) |

Zeichenaufrufe in 3D: im Stand 22, im Gehen im Mittel 69, höchstens 131 (wenn die Wände neu geschnitten werden). Die Halle liegt gleichauf mit der Backstube (21,2 / 11,8): Kessel, Oma Glimm und Kochplatz kosten wenig, die feinen Wände wie überall gut die Hälfte. Die echten Zahlen kommen vom Tablet (`?entwickler=lava&innen=1&messen=1`, die neue Stelle: Halle vor dem Kessel); die zweite Messung aller Zonen kommt mit Schritt e.

**Bundle:** „Welt-Paket Glutküche“ gemessen 93,2 KB, über der Grenze von 83,1 KB; die Grenze steigt nach der Regel auf gemessen + 10 % (102,5 KB). Der Kern (das Ding in der Hand) gemessen 308,3 KB, nur 2,7 % Luft unter 316,9 KB: nach der Regel gemessen + 10 % (339,1 KB). Nach dem Review (die Modelle der Dinge im Paket, `WorldPack.things`) misst der Kern 307,7 KB, mit 2,9 % unter 316,9 KB weiter unter 3 % Luft, darum bleibt die Grenze bei 339,1 KB; „Welt-Paket Glutküche“ 94,8 von 102,5 KB, „Welt-Paket Lava“ 155,5 von 163,6 KB. Vorab gespeichert ohne Three.js 1 761,5 von 1 919,1 KiB (8,2 % Luft), unverändert.

### Wo der Plan offen war, nächstliegend gewählt

- **Jonas trägt immer eins:** wie die Hub-Seite sagt, eine Zutat nach der anderen zum Kessel. Wer viel trägt, geht über die Durchreiche zurück in den warmen Gang (dafür ist der Geheimweg da). Ein anderer Fund tauscht, statt „Hände voll“ zu sagen: kein Scheitern.
- **Ein Ding in der Hand, neutral im Kern:** Die Zutaten brauchen ein Bild in der Hand in 2D und 3D. Statt Korb oder Eimer umzudeuten (die füttern draußen Tiere), trägt die Figur ein Ding eines Geheimorts (`State.thing`) mit den Regeln der Laterne: Es bleibt in seiner Gegend und ist über Nacht weg. Der Kern kennt nur den Mechanismus; Teile und Regeln bringt das Paket (`WorldPack.things`), so lädt Jonas die Modelle nicht mit dem Kern, solange der Schalter aus ist. Später nutzbar für andere Orte.
- **„Aus jeder Zone etwas“ heißt: aus jeder der drei ersten Zonen mindestens eine Zutat**, gleich welche, in welcher Reihenfolge und wie viele („Kein Rezept, jede Mischung klappt“). Das Glas zählt aus der Gewürzstube (warmer Gang) oder der Teestube (Saal): Für das Ende braucht es dann aus dem warmen Gang Beeren oder Gewürz und aus dem Saal den Tee.
- **„Jede Mischung gibt einen Ring“:** Jede Zutat lässt einen kleinen Ring in der Farbe der Suppe aufsteigen; der große bunte Ring kommt einmal, am Ende.
- **„Mit einem Tippen in den Kessel“:** wie überall drinnen ein Druck auf „vor“ vom Kochplatz in den Kessel (der Kessel steht geradeaus vor jedem Feld des Platzes).
- **Die Kamera zum Topf:** Die Figur schaut beim Betreten des Platzes zum Kessel; die Kamera über der Schulter folgt wie bei jeder Vierteldrehung sanft. Es braucht keine eigene Kamera, der Plan stellt den Kessel geradeaus vor den Platz.
- **Die Fünkchen am Blasebalg:** Der Blasebalg steht in seiner Kammer, weit weg von Oma Glimms Bank. Am Ende antworten Oma Glimm und der Blasebalg zugleich; die Fünkchen dösen weiter an ihren Plätzen (sie kommen nie auf Jonas zu und wandern nicht). Was man hört: Glimm, Blasebalg und der Ring.
- **Der Keks für die Feuerwesen draußen:** Die Hub-Seite lässt die Feuerwesen draußen an der Tür warten und den Keks bekommen. Das wäre ein zweites Zeichen draußen und brächte Tiere an die Tür; nach der Regel „genau ein Andenken, kein neues Tier“ und „nichts kommt auf Jonas zu“ geht der Keks in den Kessel oder bleibt drinnen (über Nacht weg), seine Form bleibt im Album.
- **Nach der Durchreiche den Gang hinab:** Drüben schaut Jonas jetzt nach Süden den Gang (2) hinab zur Ofenklappe und zur Gästestube (`DURCHREICHE.look`, in Schritt a nach Westen). Mit dem Blick nach Westen stand die Kamera über der Schulter in der Wand mit dem Bild der Durchreiche (Bildprüfung); so geht der Blick „zurück Richtung Eingang“, wie der Geheimweg es will.
- **Das Andenken schwebt:** „draußen der bunte Ring“ ist kein Dampfring, der nur ab und zu kommt und nachts schläft, sondern ein bleibendes Zeichen ohne Ton. Erst stand er knapp über dem Krater; die Bilder im Review zeigten, dass die Kamera draußen in 3D den Berg nur bis etwa 3 hoch zeigt, der Ring lag also immer über dem Bild. Jetzt liegt er um den Hals des Bergs wie eine Kette, die der Berg sich umgelegt hat: von der Klappe und den Platten in 3D und 2D zu sehen, vom Südufer in 2D. Nicht durchscheinend wie der nahe Berg, sonst wäre er gerade an der Klappe nur ein Hauch.

## Schritt e: Feinschliff mit zweiter Messung

Spec: Abschnitt „Glutküche: Feinschliff (#255 X4e)“. Hub-Seite, Schritt e: „Geheimweg mit Wegweiser, Andenken draußen, Töne, Elternmenü, Platz in der Tür-Kette, Vorab-Speicher nach der Regel anheben. Zweite Messung auf dem Tablet, alle Zonen.“ Geheimweg mit Wegweiser und Andenken kamen schon mit Schritt d. Alles hinter `GLUTKUECHE_LIVE` (aus); die Welt des Kindes bleibt gleich (`mitwachsen-glutkueche-live.test.ts` unverändert grün). Tests: `worlds/glutkueche/mitwachsen-glutkueche-feinschliff.test.ts`, `worlds/glutkueche/mitwachsen-glutkueche-toene.test.ts`, `worlds/lava/mitwachsen-glutkueche-punkt.test.ts`, `mitwachsen-stage.test.ts`, `mitwachsen-tuer-kette.test.ts`.

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Platz in der Tür-Kette | Die Ofenklappe wacht erst, wenn die Lava-Leiste voll ist (von jeder Art der Lava-Welt wohnt ein Tier zu Hause) und Jonas geschlafen hat (Hub-Seite „Hinein“: „Ist die Lava-Leiste voll und Jonas hat geschlafen“). Dasselbe neutrale `StagePlace.full` wie bei Garten oben und Eisgrotte, hier `lava`. Ist die Leiste nicht voll, wird die Glutküche übersprungen (die nächste Tür der Kette ist dran) und kommt in einer späteren Nacht dazu; eine wache Klappe schläft nicht wieder ein | src/data/games/mitwachsen-stage.ts |
| Elternmenü | Text und Satz beim Hochstellen sagen, worauf die Klappe wartet: „… wenn in der Lava-Welt von jeder Art ein Tier zu Hause wohnt“ | src/data/games/mitwachsen-stage.ts |
| Pünktchen wartet an der Klappe | Hub-Seite „Hinein“: „liegt morgens Pünktchen mit einem Kochlöffel … Pünktchen bringt Jonas bis an die Ofenklappe und wartet draußen“. Ist die Klappe wach und Jonas war noch nie drin (`punktAnDerKlappe`), sitzt Pünktchen vor der Klappe auf der rechten Reihe der Platten, eine Platte vor den Feldern davor (`punktSitz`; Review X4e: vorher saß er mitten in der Spur zur Tür, sein Schwanz stieß an die Klappe), so groß wie am Bett, schaut zu Jonas. Neben ihm steht aufrecht ein Kochlöffel aus hellem Holz (`#d8a870`, kein Gold), frei vom Körper und höher als er: flach am Boden unter ihm sah man ihn weder über der Schulter noch in 2D. Er liegt frei von Klappe, Griff und Ofenhaus, wohin er auch schaut (Test); die linke Reihe bleibt frei bis hinein. Läuft Jonas in ihn, antwortet er wie am warmen Stein mit seinen fünf Tönen (Ereignis `punkt`, höchstens alle `KOMM_FOR` Takte; `punktKlappeMeet`), Jonas bleibt stehen. Solange sitzt er nicht auf seinem warmen Stein am Bett (nie zweimal zu sehen), und der leere Stein antwortet nicht (`punktBump`); nach dem ersten Besuch ist er wieder dort. Nachts liegt er wie immer am Bett | worlds/lava/mitwachsen-glutkueche-tuer.ts, -tuer-look.ts, mitwachsen-puenktchen.ts, mitwachsen-puenktchen-look.ts |
| Jede Zone ihr warmes Licht | Bilder vorher: Über der Schulter lag in jeder Zone ein dunkelbrauner Dunst, über den Wänden stand fast Schwarz, die ferne Wand von Speisesaal und Halle verschwand darin. Jetzt hat jede Zone ihr Licht wie ein Bauernhaus am Abend (Hub-Seite): Helligkeit je Zone (`GLUTKUECHE_LIFT`: warmer Gang 0,5, Backstube 0,62, Speisesaal 0,7, Küchenhalle 0,88; neutral `lift`, je Zone über das neue neutrale `zoneLift`), Hintergrund und Dunst gleiten damit vom warmen Braun zum Honig `#f6d6aa` (neutral `open`), in hellen Zonen kommt warmes Licht vom Terrakotta-Boden zurück (neutral `light.bounce`). Der Gang bleibt am gedämpftesten (dort tragen die Lichtinseln), die Halle ist am hellsten. Von oben (2D) ändert sich nichts | worlds/glutkueche/mitwachsen-glutkueche-licht.ts, -look.ts |
| Dunst weiter weg | `InsideLook3D.fog` (neutral seit der Eisgrotte): 8 bis 24 Felder statt 5 bis 13, Saal und Halle sind über 40 Felder breit | -licht.ts |
| Töne | eine Liste für die ganze Glutküche (unten), gegen den Code geprüft wie in Garten und Eisgrotte; das Werkzeug dafür ist jetzt neutral (`test-inside-toene.ts`, genutzt von allen drei Orten). Dabei glitten Kessel und Blubb aus der Pentatonik hinaus (in Ais3, Fis3, Cis4 und Gis3); jetzt gleitet jedes Blubb in einen Ton der Pentatonik (E4 bis C4, C4 bis G3, G4 bis D4, D4 bis A3). Das dritte Blubb des Kessels kommt nach 0,5 s statt 0,47 s: Die Abstände 0,19 und 0,28 s lagen fast gleich, jetzt klar ungleich | -geschichte-look.ts, src/scripts/games/test-inside-toene.ts |
| Ansehen und Messen | Anleitung für den Vater: [glutkueche-messen.md](glutkueche-messen.md) | – |

Neu und neutral: `zoneLift` (Helligkeit je Zone aus einer Tabelle, mitwachsen-inside-zonen.ts; die Eisgrotte nutzt es jetzt auch) und das Werkzeug der Ton-Listen `test-inside-toene.ts` (nur für Tests; Garten, Eisgrotte und Glutküche).

### Alle Töne in der Glutküche

Die vollständige Liste, abgeglichen mit dem Code (Test `worlds/glutkueche/mitwachsen-glutkueche-toene.test.ts`): Jede Antwort jedes Wesens und jedes Ereignis der Geschichte läuft durch den Ton-Haken der Glutküche; klingt es, steht es hier in seiner Zeile mit jeder Note, ein Gleiten um einen Ganzton oder mehr mit seiner Zielnote. Alles aus der C-Pentatonik (auch wohin ein Ton gleitet; Rauschen hat keine Note), höchstens 0,032 laut (die tiefen Töpfe), jeder Ton höchstens 1 s, jede Antwort nach höchstens 2,6 s vorbei, nur als Antwort. Was mehrmals klopft oder pustet (Mühle, Blasebalg, Kessel), tut es in ungleichen Abständen, nie im Takt. Melden ist still, von selbst klingt nichts: zehn Minuten in der Halle ohne Zutun bleiben still (`mitwachsen-glutkueche-geschichte.test.ts`).

| Ton | Wann | Noten |
| --- | --- | --- |
| Fünkchen „fff“ | als Antwort, wenn Jonas in ein Fünkchen läuft, einmal je Annäherung | G4 leicht fallend, dann C5, Sinus, leise (0,018 und 0,011), zusammen unter 0,3 s |
| Topf der Topf-Orgel | als Antwort, wenn Jonas unter einen Topf tritt, einmal je Darunter-Gehen | je Topf ein Ton von Süden nach Norden C3, D3, E3, G3, A3, C4, D4, Sinus 0,9 s (0,032), dazu sehr leise (0,008) seine Oktave C4, D4, E4, G4, A4, C5, D5 |
| Mühle | als Antwort, wenn Jonas in die Mühle läuft, einmal je Annäherung | A3, G3, A3, kurz (0,09 s, 0,016 bis 0,011), nach 0, 0,38 und 1,0 s |
| Oma Glimm | wenn Jonas auf den Kochplatz tritt oder in sie hineinläuft, am Ende | ein leises Gähnen E4 hinab gleitend bis C4 (0,014), nach 2,1 s „hi-hi-hi“ C5 D5 C5, sehr leise (0,011 bis 0,009) |
| Blasebalg | wenn Jonas hineinläuft, am Ende | dreimal weiches Pusten (Rauschen um 0,3 kHz, 0,012 bis 0,01) nach 0, 0,9 und 1,98 s, keine Note |
| Nehmen | Jonas nimmt eine Zutat, einmal | G4, dann C5, Sinus, leise (0,014 und 0,011) |
| Keks | der Keks ist fertig, einmal je Stehen | warmes Pusten (Rauschen um 0,5 kHz, 0,01), dann E4 (0,014); kein „Pling“ |
| Kessel | etwas kommt in den Kessel | „blubb-blubb“: E4 hinab gleitend bis C4, C4 hinab gleitend bis G3, G4 hinab gleitend bis D4, je kurz, nach 0, 0,19 und 0,5 s (ungleich), leise (0,02 bis 0,012) |
| Blubb | mit leeren Händen am Kessel, einmal je Annäherung | D4 hinab gleitend bis A3, kurz (0,012) |
| Ring | das Ende, einmal | weiches Rauschen (um 0,4 kHz), dann C5 D5 E5 G5 A5 nacheinander, weich (0,024 bis 0,016) |
| Durchreiche | die Klappe schwingt auf, einmal | G3 (Dreieck), dann D3, leise (0,012) |
| Schritte | jeder Schritt auf den Platten | der Tapp drinnen (gebaut, `step`) |
| Tür hinein | Jonas läuft in die wache Ofenklappe | tiefer Glockenton G4, Oberton G5 leise (gebaut, `bell`), wie jede Tür |
| Ofenklappe schläft | Jonas läuft gegen die schlafende Klappe | sanft anstoßen wie an allem Festen (gebaut, `bump`), kein eigener Ton |
| Treppe | zwischen zwei Zonen, kurzes Abblenden | Pling der Treppe (gebaut) |
| Hindurch | durch die offene Durchreiche in den warmen Gang | Pling der Treppe (gebaut), kurzes Abblenden |
| Tür hinaus zu Fuß, Raus-Knopf | hinaus auf die Platten vor der Klappe | Ton des Aufwachens C5 E5 G5 (gebaut, `wake`) |
| Mond-Knopf | am Abend in Oma Glimms Ofenbett | gebaut wie in der Pyramide |
| Morgen-Ruf | Glitzi bringt Jonas am Morgen vor die frisch erwachte Klappe | gebaut (#255 K2), still abgeblendet |

### Zweite Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`, `ORT=glutkueche node scripts/measure-inside.ts` (die allgemeine Messung der Orte) an allen sieben Stellen in einem Lauf, am 27.12.2026 mit dem Feinschliff (dazu `WALLS=einfach` und `TWO_D=1`). Bilder je Sekunde, je 10 s im Stand und im Gehen; „erste Messung“ ist die Zahl aus dem Schritt der Zone (b, c, d). „vor dem Feinschliff“ (Review X4e): derselbe Lauf auf `main` ohne diesen Schritt (Stand 5fc64cb, alles aus d, also alle vier Zonen gebaut, aber noch der alte Dunst von 5 bis 13 Feldern, ohne `lift`, `open` und `bounce`), gleich danach auf diesem Schritt noch einmal gemessen (gleiche Stellen, Seed und Kerne), damit beide Zahlen unter gleicher Last stehen:

| Stelle | erste Messung, 3D fein | vor dem Feinschliff, 3D fein | jetzt, 3D fein | erste Messung, 3D einfach | jetzt, 3D einfach | jetzt, 2D (ms je Bild) | Zeichenaufrufe jetzt (höchstens) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Raum an der Klappe | 15,5 / 13,5 (b) | 15,2 / 11,5 | 15,4 / 11,4 | 37,7 / 33,7 | 37,5 / 29,0 | 59,8 / 59,9 (1,0 und 1,2) | 52–72 (132) |
| Gang (2) | 9,3 / 10,8 (b) | 7,5 / 7,5 | 7,5 / 7,7 | 24,3 / 30,5 | 19,6 / 19,8 | 59,8 / 59,9 (1,3 und 1,2) | 101–105 (111) |
| Gang mit der Topf-Orgel | 12,7 / 12,0 (b) | 7,3 / 6,3 | 7,5 / 6,8 | 32,9 / 28,7 | 20,3 / 18,5 | 59,9 / 59,9 (1,2 und 1,1) | 103–106 (117) |
| Gästestube | 12,0 / 10,5 (b) | 8,7 / 8,1 | 8,9 / 8,1 | 32,9 / 25,3 | 23,7 / 19,7 | 59,8 / 59,8 (1,1 und 1,2) | 98–110 (131) |
| Backstube | 21,2 / 11,8 (c) | 9,8 / 9,2 | 9,8 / 9,2 | 58,9 / 29,7 | 27,2 / 22,1 | 59,8 / 59,9 (1,3 und 1,2) | 110–112 (113) |
| Speisesaal an der Tafel | 9,0 / 9,8 (c) | 8,9 / 9,5 | 9,0 / 9,6 | 29,1 / 32,0 | 28,0 / 30,6 | 59,9 / 59,9 (1,3 und 1,3) | 30–37 (37) |
| Küchenhalle vor dem Kessel | 21,1 / 11,7 (d) | 16,8 / 14,2 | 16,9 / 14,2 | 60,0 / 29,6 (d, erzählt) | 47,0 / 31,0 | 59,8 / 59,9 (1,3 und 1,2) | 26–34 (113) |

Was die Zahlen sagen: In 2D bleibt jede Stelle bei vollen 60 Bildern (gut 1 ms je Bild). In 3D liegen Raum an der Klappe, Speisesaal und Küchenhalle gleichauf mit der ersten Messung (die Halle im Gehen sogar darüber). Langsamer als in der ersten Messung sind die Stellen im warmen Gang und die Backstube, aber nicht durch diesen Schritt: Vor dem Feinschliff (alter Dunst, ohne `lift`, `open`, `bounce`) liegt jede Stelle innerhalb von 0,5 Bildern bei denselben Zahlen, mit denselben Zeichenaufrufen. Weiterer Dunst und zurückgeworfenes Licht kosten also nichts Messbares; Dunst und `bounce` bleiben darum in allen Zonen. Der Abstand zur ersten Messung kam mit den Schritten c und d: Die erste Messung im Gang stammt aus Schritt b, als nur der warme Gang gebaut war (24 bis 49 Zeichenaufrufe), die der Backstube aus Schritt c, als die Küchenhalle noch fehlte. Seit alle vier Zonen nebeneinander im Platz liegen, fallen die Stücke der Nachbarzonen hinter der Wand mit ins Bild (über 100 Zeichenaufrufe; Three.js lässt nur weg, was ganz außerhalb des Bilds liegt). Dasselbe zeigte die Eisgrotte in Schritt e (Krümel-Kammer und Klingende Halle). Mit „Feine Wände drinnen: aus“ liegt jede Stelle bei gut 18 bis 47 Bildern. Nichts an der Ansicht wird hier geändert: Ob das Tablet mit feinen Wänden reicht, zeigt erst die Messung dort ([glutkueche-messen.md](glutkueche-messen.md)); reicht es nicht, ist der nächste Schritt, nur die Zone der Figur zu zeichnen (neutral, für alle Orte), nicht ein Sparen an der Glutküche.

### Vorab-Speicher und Bundle

- **Vorab-Speicher:** vorab gespeichert 2 311,1 KiB, ohne Three.js 1 776,2 KiB von 1 919,1 KiB Budget (7,4 % Luft; gemessen nach dem Rebase auf main mit Review X4e). Nach der Regel (`PRECACHE_BUDGET` in scripts/verify-pwa.ts: angehoben erst unter 3 % Luft, dann auf gemessen + 10 %, nie auf Vorrat) bleibt die Grenze; sie stieg schon in Schritt c. Die ganze Glutküche ist darin: 45,4 KiB vorab (Paket 45,2 KiB und 3D-Teil 0,2 KiB).
- **Bundle-Gate:** „Welt-Paket Glutküche“ 95,0 KB von 102,5 KB (7,3 % Luft), Grenze bleibt; die Hub-Seite rechnete mit 60 bis 95 KB.

### Wo der Plan offen war, nächstliegend gewählt

- **„Lava-Leiste voll“ als Bedingung der Kette, wie in Garten oben und Eisgrotte:** dasselbe Feld `full`, keine eigene Regel für die Glutküche.
- **Pünktchen wartet an der Klappe, nicht am Bett:** Die Hub-Seite lässt ihn morgens mit dem Kochlöffel am Bett liegen und Jonas bis an die Klappe bringen. Am Morgen der wachen Tür bringt Glitzi Jonas schon vor die Klappe (Morgen-Ruf, K2; keine langen Wege), am Bett sähe er Pünktchen also nicht. Darum wartet Pünktchen dort, wo Jonas ankommt: vor der Klappe, mit dem Kochlöffel, bis Jonas einmal drin war. Er folgt nicht und läuft nicht (nichts kommt auf Jonas zu), und es gibt ihn nie zweimal.
- **Die Platten legen sich nicht sichtbar hin:** Schritt b stellte „Pünktchen klopft dreimal, die Platten legen sich“ für den Feinschliff in Aussicht. Die Felder einer Welt hängen nicht am Spielstand (Schritt b): Die Platten liegen, sobald der Schalter an ist. Ein Hinlegen am Morgen sieht Jonas nur, wenn er gerade dort steht, und bräuchte ein eigenes Bild je Stand. Der Morgen-Ruf bringt ihn vor die wache Klappe, Pünktchen wartet dort; ob ihm das Hinlegen fehlt, zeigt der Spieltest (f).
- **Die Klappe bekommt keinen eigenen Ton:** wie Spalt und Wurzeltreppe: hinein die Glocke jeder Tür, schlafend das Anstoßen.
- **Warmes Licht statt dunklem Braun:** Die Hub-Seite will „heller und wärmer als der Krater“. Das dunkle Braun als Hintergrund las sich über der Schulter als Dunkelheit. Gewählt: die neutralen Bausteine von Garten und Eisgrotte (`lift`, `open`, `bounce`, `fog`), jede Zone ihr Ton, der Gang am gedämpftesten; 2D bleibt, wie es ist.
- **Ein Ton geändert statt die Regel aufzuweichen:** Kessel und Blubb glitten aus der Pentatonik hinaus; jetzt gleiten sie in Quarte und große Terz hinab. Das dritte Blubb kommt etwas später, damit die drei klar ungleich bleiben.
