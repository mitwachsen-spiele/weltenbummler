# Wolkenschloss

Der Geheimort der Wolkenwelt, X5 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“. Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Das Wolkenschloss“ (Skizzen 6a und 6b). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234), der Garten oben ([garten-oben.md](garten-oben.md), X1), die Eisgrotte ([eisgrotte.md](eisgrotte.md), X3) und die Glutküche ([glutkueche.md](glutkueche.md), X4).

**Status:** Schritt a gebaut (Pläne mit Prüfungen), Schritt b gebaut (Gegend, Aufzug-Wölkchen am Rand der Kuschelwolke, die Wolkenwege mit Aussehen, Regeln, Sprung, Pendel-Wölkchen und dem Aufzug-Wölkchen an der Tür, erste Messung), Schritt c gebaut (Schlosshof mit dem Himmelbett und die zwei Türme, die Pusteln, das kleine Aufzug-Wölkchen, die Windharfe und das Sternbild), Schritt d gebaut (der Glockensaal mit Balkon, die vier Federn, die Glocken, das Wolkenlied mit dem Regenbogen, das Federvögelchen, die Kuschelwand als Geheimweg mit Wegweiser und draußen das Andenken), Schritt e gebaut (Feinschliff: Platz in der Tür-Kette mit Wolken-Leiste und Sternwolke, Elternmenü, Abblenden in Weiß-Rosa, Himmel je Zone, Liste aller Töne, zweite Messung), alles hinter dem eigenen Schalter `WOLKENSCHLOSS_LIVE` (aus): Für Jonas ändert sich nichts. Ansehen und messen: [wolkenschloss-messen.md](wolkenschloss-messen.md) (`?entwickler=wolken&innen=1&wegweiser=1&messen=1`, man wacht im Himmelbett auf). Es folgt f (Spieltest, beim Vater).

## Aus der Hub-Seite

- Stufe 4, XL, über die Schulter. Der hellste Ort im Spiel: Morgenlicht, unten Dunst statt Abgrund, abends rosa-gold; Wolkenweiß, Himmelblau, Regenbogen in Pastell. Weiche Harfe, Töne steigen mit der Höhe.
- Hinein: Am Rand der Kuschelwolke, wenige Schritte vom Wolkenbett, wohnt ein dickes Aufzug-Wölkchen mit Gesicht. Schlafend schnarcht es ganz leise, wach lächelt es, goldener Rand dort, wo man draufsteigt. Es steigt sanft, dann Abblenden in Weiß-Rosa. Bedingung: Wolken-Leiste voll und einmal auf der Sternwolke gewesen.
- Vier Zonen, jede höher als die vorige: 1 Wolkenwege (das Wölkchen setzt ab (1), zwei goldene Hüpfkanten (2, 3), die Regenbogenbrücke zum Tor (4)), 2 Schlosshof (5), 3 Zwei Türme (Sternenzimmer im rosa Turm (6), Windharfe im lila Turm (7), hinauf über eine breite Wendeltreppe), 4 Glockensaal (8). Nebenräume B bis E, Bett A, Geheimweg F.
- Bett drinnen: Gleich hinter dem Tor liegt das Gästezimmer mit dem Himmelbett (A). Mond-Knopf, Aufwachen und Neustart dort. „So muss er nie über die Hüpfkanten zurück.“
- Die Geschichte: Das Schloss hat sein Wolkenlied vergessen. Die vier Töne sind leuchtende Federn: bei den Pusteln im Hof, im Sternenzimmer, in der Windharfe und auf dem Balkon. Jonas trägt jede Feder zu ihrer Glocke; mit allen vier spielt das Schloss das Wolkenlied, und ein Regenbogen geht hinunter zur Kuschelwolke, er bleibt als Andenken.
- Wesen: die Pusteln auf den Simsen, die Aufzug-Wölkchen mit Gesicht und das Federvögelchen, das von Feder zu Feder hüpft und ein Stück vor Jonas bleibt. Gesammelt wird keins.
- Springen für 3,5 Jahre: nur geradeaus, in Jonas' Blickrichtung, nur von einer goldenen Kante zu ihrem festen Ziel; ein Tippen, ein Bogen von etwa 0,7 s, „puff“, Landung. Die Kamera hebt sich sanft etwa ein Feld und zieht etwa ein Feld zurück, rollt nicht, dreht sich nicht. Jonas kann nie fallen: Der Wulst am Rand hält ihn, ohne Kante passiert nichts, jede Kante hat genau ein Ziel. Zurück mit dem Wendepfeil zur Kante auf der anderen Seite. Wer nicht springen mag, nimmt ein langsames Pendel-Wölkchen. Mit „weniger Bewegung“ wird aus dem Bogen ein kurzes Abblenden.

## Schritt a: Pläne mit Prüfungen

Daten im eigenen Paket des Orts `src/scripts/games/worlds/wolkenschloss/mitwachsen-wolkenschloss.ts` (wie `worlds/garten/`, `worlds/eisgrotte/` und `worlds/glutkueche/`), Tests in `mitwachsen-wolkenschloss.test.ts` daneben. Die Prüfungen sind die neutralen aus `mitwachsen-inside.ts` und `mitwachsen-inside-zonen.ts` und das Werkzeug `src/scripts/games/test-inside-plans.ts`; dort ist neu und neutral der Sprung (unten, „Verallgemeinert“).

### Die vier Zonen

Lage im Platz des Wolkenschlosses an der Stelle weit weg (`FAR_SLOTS.wolkenschloss`, 120 × 100), mindestens 3 Felder dazwischen (`WOLKENSCHLOSS_ZONES`, `ZONE_GAP`):

| Zone | Größe | Lage | begehbar | Höhen | Räume am Hauptweg | Nebenräume |
| --- | --- | --- | ---: | --- | --- | --- |
| 1 Wolkenwege (`wolkenwege`) | 28 × 31 | [2, 2] | 258 | 0, 1 | 1 die breite Wolke, wo das Wölkchen absetzt, 2 vor der ersten Hüpfkante, 3 vor der zweiten, 4 die Regenbogenbrücke (4 breit, eine Stufe hinauf) | Kissengarten `G` (B), über einen festen Steg |
| 2 Schlosshof (`schlosshof`) | 40 × 36 | [33, 2] | 627 | 0, 1 | 5 der weite Hof, rund und nach oben spitz wie ein Dach | Gästezimmer (A, Bett `B`), Kissenkammer `C` (C) |
| 3 Zwei Türme (`tuerme`) | 33 × 23 | [2, 41] | 270 | 0, 1 | 6 der hohe rosa Turm mit dem Sternenzimmer, der Wandelgang (6 lang, 2 breit, in der Mitte eine Stufe hinauf), 7 der kleinere lila Turm mit der Windharfe | Sternbild-Kammer `D` (D) |
| 4 Glockensaal (`glockensaal`) | 54 × 33 | [38, 41] | 882 | 0, 1 | 8 der Saal mit den vier Glocken, nach oben spitz wie ein Glockenturm | Balkon `E` (E) |

Zusammen **2 037 begehbare Felder** (Issue: 2 000 bis 3 000; Hub-Seite für das Wolkenschloss: 2 000 bis 2 600, „dazu viel Himmel“).

Zeichen, begehbar: `.` Boden, `T` die Stelle, an der das Aufzug-Wölkchen Jonas absetzt (Innenseite der Tür), `U` das Tor am Ende der Regenbogenbrücke, `V` die Wendeltreppe hinauf zu den Türmen, `W` die Treppe hinauf in den Glockensaal (Übergänge mit kurzem Abblenden), `1` bis `8` Mitte der Räume am Hauptweg (Boden, nur Merkfeld), die Funde `G`, `C`, `D`, `E` (die Buchstaben der Skizze, nur der Kissengarten heißt `G`, weil `B` das Bett ist), `k` eine goldene Hüpfkante (`KANTE`), `P` ein Halt eines Pendel-Wölkchens (`PENDEL_HALT`), `f` eine Feder (`FEDER`), `g` ein Kissen unter einer Glocke (`KISSEN`), `m` die Mitte des Sternenzimmers (`STERNMITTE`), `B` das Himmelbett (fest gebaut wie in der Pyramide). Nicht begehbar: `#` Wand (in den Wolkenwegen der weiche Wulst am Rand, im Schloss Mauer), `~` offener Himmel (`HIMMEL`, rings um die Wolkenwege und in den Lücken), `H` die Windharfe in der Wand (`HARFE`), `p` ein Sims mit einer Pustel (`SIMS`), `Q` die Kuschelwand und `q` drüben im Hof der Halt des kleinen Aufzug-Wölkchens (`KUSCHEL`).

Weitere Daten für die späteren Schritte: `HUEPFKANTEN` und `PENDEL` (je Lücke Kante, Ziel und Richtung, Typ `Sprung`), `FEDERN` (wie viele Federn in welcher Zone liegen) und `WESEN` (die Pusteln auf den Simsen, die Aufzug-Wölkchen an der Tür und am Geheimweg, das Federvögelchen bei den Federn).

### Was die Tests garantieren

| Regel | Wie |
| --- | --- |
| Erreichbar | In jeder Zone ist jedes begehbare Feld vom Übergang zurück (Tür oder Treppe zurück) erreichbar, in den Wolkenwegen über die Hüpfkanten und ebenso nur über die Pendel-Wölkchen (`stepsBack` mit `links`) |
| Größe | zusammen 2 000 bis 3 000 begehbare Felder (`planArea`, `PLAN_LIMITS.size`), jede Zone mindestens 250, die gemessenen Zahlen je Zone stehen im Test |
| Gänge 2 breit | jedes begehbare Feld liegt in einem Quadrat 2 × 2 aus begehbaren Feldern (`narrowSpots`); das Bett zählt dabei als fest |
| Kurzer Rückweg | von jedem Feld höchstens 30 Schritte bis zum Übergang zurück (`PLAN_LIMITS.wayBack`), ein Sprung oder eine Fahrt mit dem Pendel-Wölkchen zählt wie ein Schritt. Gemessen: 24, 30, 30, 30 (in den Wolkenwegen nur über die Pendel-Wölkchen 29). Darum sind Hof und Glockensaal nach oben spitz und die Türme nicht größer |
| Rampen | Höhen bis 1, zwischen Nachbarn höchstens eine Stufe (`levelProblems`), jede Rampe eine einzelne Stufe zwischen zwei ebenen Stücken (`rampProblems`); jedes begehbare Feld und das Bett haben in `levels` ihre Ziffer, unter dem Bett die Höhe des Bodens ringsum |
| Jede Zone höher | auf dem Hauptweg jeder Zone geht es nur hinauf, genau eine Stufe: die Regenbogenbrücke, vom Tor in den Hof, im Wandelgang, von der Treppe in den Saal |
| Keine Spitzkehre | der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher (`turnsBack`) |
| Gänge und Räume | die Regenbogenbrücke (4) 4 breit; der Wandelgang zwischen den Türmen ein Stück am Stück, mindestens 6 lang und 2 breit (Skizze 6b); die Räume 1, 5, 6, 7, 8 mindestens 6 breit |
| Nebenräume | jede Sackgasse (`pockets`, Ziele `GOALS`: Tür, Übergänge, Bett, Hüpfkanten, Pendel-Halte, Kissen) höchstens 6 Felder tief und mit ihrem Fund am Ende; jeder Fund in einer Sackgasse; der Kissengarten an den Wolkenwegen zu Fuß über den Steg, ohne Sprung |
| Höchstens eine Abzweigung je Raum | `branchesPerRoom` für die Räume 1 bis 8: der Kissengarten an der 3, die Kissenkammer am Hof, die Sternbild-Kammer am rosa Turm, der Balkon am Saal |
| Übergänge | Paare `U` Wolkenwege–Hof, `V` Hof–Türme, `W` Türme–Glockensaal, je 2 breit mit Absatz (`stairProblems`) |
| Hauptweg 1 bis 8 | jeder Raum genau einmal: 1–4 in den Wolkenwegen, 5 im Hof, 6–7 in den Türmen, 8 im Glockensaal, in jeder Zone weiter weg vom Übergang zurück |
| Das nächste Ziel vorn | vom Absatz jedes Eingangs sieht man gerade zum Übergang tiefer hinein, in den Wolkenwegen über die Lücken hinweg zum Tor (Himmel verdeckt nichts), im Glockensaal zu jedem der vier Kissen (`inSight`) |
| Hüpfkanten | genau zwei, beide auf dem Hauptweg (der kürzeste Weg von der Tür zum Tor springt genau zweimal, zu Fuß kommt niemand über eine Lücke); jede 2 Felder Gold, geradeaus in eine der vier Richtungen über genau 2 Felder Himmel zu ihrem Ziel, das selbst die Kante zurück ist; davor und dahinter Boden in derselben Richtung (Anlauf und Weg zurück), quer zur Richtung kein Himmel; jedes Feld `k` gehört zu genau einem Sprung. Die Merkfelder 2 und 3 liegen gleich vor ihrer Kante |
| Pendel-Wölkchen | je Hüpfkante eins gleich daneben, über dieselbe Lücke, mit denselben Regeln für seine Halte `P` |
| Wulst | nur Hüpfkanten und Pendel-Halte grenzen an den Himmel; jedes andere Feld hat ringsum Wulst oder Boden, so kann niemand fallen. Himmel gibt es nur in den Wolkenwegen |
| Bett | genau ein Himmelbett, im Gästezimmer des Hofs; `buildInside` mit `bed: 'drinnen'` baut alle vier Zonen in den Platz weit weg (nur Felder des Platzes, ganz, das Bett darin), mit `bed: 'draussen'` wäre es ein Fehler. Ringsum ums Bett Boden, höchstens 5 Schritte hinter dem Tor (gemessen 5), der Hauptweg führt nie durch den Ring ums Bett, und das Bett liegt hinter den Hüpfkanten |
| Tür und Raus | die Tür nur in den Wolkenwegen, 2 Felder nebeneinander am Rand, dahinter fest (dort wartet das Aufzug-Wölkchen), davor die breite Wolke (1) höchstens 8 Schritte weit; jede Zone hängt über ihren Übergang zurück an der Tür (`wayBack`), der Weg drinnen kennt Tür und alle Übergänge in beide Richtungen |
| Geheimweg | genau einer: die Kuschelwand `Q` in der geraden Westwand des Glockensaals, 2 Felder, davor je ein Feld Boden, dahinter nichts Begehbares, höchstens 30 Schritte von der Ankunft. Drüben steht Jonas in der Torhalle des Hofs auf Boden vor dem Halt des kleinen Aufzug-Wölkchens `q`, den Blick nach Norden in den Hof, höchstens 15 Schritte zum Tor und zum Bett. Er spart den Weg zurück durch die Türme (Test: über 60 Schritte, gemessen 73). Gleich neben der Reihe davor ein Feld Boden für den Wegweiser mit dem Bett (#255 K3) |
| Glocken | vier Kissen 2 × 2 frei im Saal, ringsum Boden, jedes von der Treppe aus zu sehen |
| Federn | vier, so viele wie Glocken: eine bei den Pusteln im Hof, eine im Sternenzimmer (höchstens 4 Schritte von seiner Mitte), eine in der Windharfe (höchstens 3 Schritte vom Boden vor der Harfe), eine auf dem Balkon (in seiner Sackgasse) |
| Sternenzimmer, Windharfe, Simse | die Mitte des Sternenzimmers 2 × 2 mitten im rosa Turm, auf dem Hauptweg; die Windharfe 2 Felder in der Wand des lila Turms (`inWallProblems`); fünf Simse in der Wand des Hofs, jeder mit Boden davor |
| Wesen | drei (`WESEN`: die Pusteln, die Aufzug-Wölkchen, das Federvögelchen), jedes mit seinen Plätzen im Plan |

### Verallgemeinert

Der Sprung ist neu. Statt eigener Wegsuche für die Wolkenwege rechnet das neutrale Werkzeug `test-inside-plans.ts` jetzt wahlweise mit Sprüngen: `PlanSetup.links` nennt je Zone Paare von Feldern [Kante, Ziel], die in beide Richtungen wie ein Schritt zählen. Damit rechnen `stepsVia` (neu, der Rückweg `stepsBack`) und `shortestWay` (der Hauptweg). Ohne `links` ist `stepsVia` genau `stepsFrom`, und `shortestWay` nimmt dieselben Nachbarn in derselben Reihe: Garten oben, Eisgrotte und Glutküche rechnen unverändert. Der Typ `Sprung` (Kante, Ziel, Richtung in Lagen des Texts wie `GeheimPlan`) liegt bis zum Bau des Sprungs (Schritt b) im Paket; braucht ihn ein zweiter Ort, kommt er ins Neutrale.

### Wo der Plan offen war, nächstliegend gewählt

- **Das Bett im Hof, nicht in Zone 1:** Das Issue sagt „Bettkammer gleich hinter der Tür“, die Hub-Seite genauer „Gleich hinter dem Tor liegt das Gästezimmer mit dem Himmelbett (A). … So muss er nie über die Hüpfkanten zurück“, und Skizze 6b zeichnet A im Schlosshof. Das Bett liegt darum im Gästezimmer gleich hinter dem Tor `U`, höchstens 5 Schritte, nicht neben dem Wölkchen in den Wolkenwegen. Raus geht trotzdem mit einem Tippen von überall.
- **Acht Räume am Hauptweg:** Die Hub-Seite nennt für das Wolkenschloss acht (1 bis 8), nicht neun wie die anderen Orte; die Merkfelder 2 und 3 sind die Plätze vor den Hüpfkanten.
- **Pendel-Wölkchen schon im Plan:** Die Hub-Seite verlangt sie („Wer nicht springen mag“). Sie brauchen ihren eigenen Platz an der Lücke, darum stehen ihre Halte schon jetzt im Plan, links neben der Hüpfkante, getrennt durch ein Stück Wulst. Gebaut werden sie mit Schritt b.
- **Lücken 2 Felder:** Ein Sprung von etwa 0,7 s über 3 Felder (Kante, zwei Felder Himmel, Ziel) ist ruhig und gut zu sehen; beide Lücken gleich, damit kein Sprung schwerer ist.
- **Hof und Saal spitz nach oben:** Höchstens 30 Schritte zum Übergang zurück und trotzdem über 2 000 Felder geht nur, wenn die großen Räume gleich hinter ihrem Eingang breit sind und nach hinten schmaler werden. Im Hof sieht das aus wie ein Dach, im Saal wie ein Glockenturm.
- **Türme ungleich:** Rosa Turm, Wandelgang und lila Turm liegen in einer Reihe, damit man von der Wendeltreppe geradeaus zur Treppe in den Saal sieht. Mit einem echten Wandelgang (6 lang, 2 breit, wie Skizze 6b) bleibt für zwei Türme in 30 Schritten wenig Platz: Der rosa Turm liegt nah an der Wendeltreppe und darf darum hoch und groß sein (13 × 18), der lila Turm am fernen Ende ist kleiner (9 × 8). So bleibt die Zone über 250 Felder.
- **Kuschelwand im Westen, Balkon im Osten:** Skizze 6b zeichnet beide an derselben Seite; der Balkon gehört an die Seite, wo der Saal breit genug ist, damit er höchstens 30 Schritte von der Treppe liegt.
- **Drei Wesen:** Die Hub-Seite nennt drei (Pusteln, Aufzug-Wölkchen, Federvögelchen); das Issue erlaubt 2 bis 4.

## Schritt b: Tür und Zone 1 mit erster Messung

Spec: Abschnitt „Wolkenschloss: Tür und Zone 1 (#255 X5b)“. Alles hinter `WOLKENSCHLOSS_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich, auch mit dem Paket des Wolkenschlosses in der Liste (`mitwachsen-wolkenschloss-live.test.ts`).

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Gegend | `wolkenschloss` in `REGIONS` (nach der Glutküche, vor Wasserwelt und Grotte): in der Wolkenwelt (`within`), an der Stelle weit weg (`far`), ohne Tor, Platz und Tiere; eigener Eintrag in `HOMES`. Bis Schritt c ohne Bett drinnen (`bed: 'draussen'`): Zuhause, Mond-Knopf und Neustart im Wolkenbett draußen (`homeIn`) | src/data/games/mitwachsen.ts, mitwachsen-homes.ts |
| Tür an der Kuschelwolke | das Aufzug-Wölkchen sitzt auf zwei Feldern des Wulsts am Rand der Kuschelwolke, 8 Felder vom Wolkenbett, dahinter Himmel, davor freier Wolkenboden (nicht auf Aufwachen, Trog und Schale). Die Kuschelwolke liegt je Seed gedreht, das Zuhause nicht; darum sucht `aufzugAt` in fester Reihe (Osten, Westen, Süden; quer 0, −1, 1, −2, 2) die erste passende Stelle, in jedem geprüften Seed gibt es eine. Kein Feld ändert sich: Die Welt meldet nur die Tür (`Kessel.doors`) | worlds/wolken/mitwachsen-wolkenschloss-tuer.ts |
| Bild der Tür | ein dickes Wölkchen mit Gesicht (`aufzugParts`, ein Modell für beide Pakete), Blick zur Wolke. Schlafend: Augen zu, der Bauch hebt sich langsam (alle 4,2 s, nur Bild, kein Ton; still bei reduzierter Bewegung), kein Gold. Wach: Augen auf, ein Lächeln, rosa Bäckchen, obenauf vorn ein schmaler goldener Rand (dort steigt man auf), darüber der weiße Wach-Stern, hoch über den Bauschen und vor dem Gesicht, mit blauem Umriss (die Seiten seiner Arme im Blau der Augen; Weiß auf Weiß sah man sonst nur seinen Schatten) | worlds/wolken/mitwachsen-wolkenschloss-tuer-look.ts, src/data/games/mitwachsen-aufzug-model.ts |
| Zone 1 | die Wolkenwege aus dem Plan in ihrem Platz weit weg (`buildWolkenschloss`, nur `WOLKENSCHLOSS_BUILT`); das Tor `U` ist bis Schritt c zu (fest, in der Gegend). Felder: Wolke (Gelände `cloud`) auf der Höhe des Plans, der weiche Wulst eine halbe Stufe darüber (man sieht über ihn hinweg), der offene Himmel `~` fest und zwei Stufen tiefer: der Dunst. Er gehört zur Gegend, so sieht ihn die Ansicht drinnen als Boden, die Kamera schaut über ihn hinweg | worlds/wolkenschloss/mitwachsen-wolkenschloss-bau.ts |
| Aussehen | Wolke weiß (Muster `schnee`), kein Dunkel, keine Laternen, kein Band, überall ganz hell, darüber der offene Himmel; Note je Stück: die breite Wolke an der Tür weiß, die Wege mit einem Hauch Rosa, der Kissengarten rosig, die Regenbogenbrücke in sechs Streifen Pastell, der Dunst hellblau. Dinge: die goldenen Hüpfkanten (eine Platte, an der Lücke eine Kante: das einzige Gold, es ist Aktion), die Halte der Pendel-Wölkchen (ein blasser lila Ring), Kissen im Kissengarten (Muster `quilt`), das Tor zu (zwei Flügel aus Wolkenstein) und dahinter das Schloss als Kulisse: Mauer mit Zinnen, vier Türme mit Dächern in Rosa, Lila und Blau | worlds/wolkenschloss/mitwachsen-wolkenschloss-look.ts |
| Sprung | Auf einem Feld der goldenen Kante einmal geradeaus über die Lücke drücken: Jonas steht im Feld gegenüber in derselben Reihe (die Kante zurück). Ein Bogen von 0,7 s, 0,9 Felder hoch; das Bild trägt die Figur auf ihm (`RideBody.carry`). Die Sprung-Kamera (`sprungCam`, über `RideBody.cam` an die neutrale Kamera drinnen): Sie rechnet vom geraden Weg von Kante zu Ziel aus, nicht vom Bogen (kein Wippen), hebt sich bis zur Mitte des Bogens sanft ein Feld und zieht ein Feld zurück, hält das bis zur Landung und gleitet danach in 0,5 s zurück; nur das Auge bewegt sich, das Ziel bleibt, sie rollt und dreht nie. Während des Bogens wartet jeder Druck; Raus geht immer und räumt den Hüpfer weg (dann klingt keine Landung mehr). In eine andere Richtung ist es ein Schritt wie überall, gegen den Himmel passiert nichts. Zurück: umdrehen (Wendepfeil) und wieder geradeaus. Mit reduzierter Bewegung kein Bogen und keine gehobene Kamera: Jonas steht gleich drüben, die Spielseite blendet kurz ab (wie auf einer Treppe). Ein Hüpfer aus einem früheren Laden ist vorbei, auch wenn der Takt ihn später einholt | worlds/wolkenschloss/mitwachsen-wolkenschloss-sprung.ts, -sprung-look.ts |
| Pendel-Wölkchen | je eins wartet mitten in seiner Lücke neben der Hüpfkante, klein, mit Gesicht und goldenem Rand obenauf. Vom Halt geradeaus: Es schwebt heran (0,6 s), trägt Jonas langsam hinüber (2,4 s, es lacht dabei) und schwebt zurück in die Mitte | ebenda |
| Erstes Wesen | das große Aufzug-Wölkchen an der Tür, im Wulst gleich hinter `T`, mit dem Gesicht zu den Wegen. Kommt Jonas auf 3 Schritte nah, lächelt es breit (einmal je Besuch, still); wer auf `T` tritt, fährt mit ihm hinab | worlds/wolkenschloss/mitwachsen-wolkenschloss-wesen.ts, -wesen-look.ts |
| Raus, Mond-Knopf | neutral: Raus aus jedem Feld, auch mitten im Sprung, vor das Aufzug-Wölkchen draußen; der Mond-Knopf bringt Jonas am Abend ins Wolkenbett | mitwachsen-inside-rules.ts |
| Blick hinein | `?entwickler=wolken&innen=1`: Wolkenwelt und Wolkenschloss kommen, Jonas wacht im Wolkenbett auf, das Aufzug-Wölkchen ist wach, gespeichert wird nichts | mitwachsen-dev.ts (unverändert) |

Neu und neutral: `RideBody.carry` (ein Körper trägt die Figur ohne Fahrt, `ownSeat` lässt ihn nur ohne Fahrt), `RideBody.cam` mit `CamHint`, `glideCam` und `liftedView` (die gehobene Kamera, `InsideEye` jetzt in mitwachsen-inside-eye.ts), `fade` am Ereignis `innenwesen` (kurzes Abblenden nur bei reduzierter Bewegung), `InsideNote.plain` (ein Boden ohne feines Muster im einfachen Stoff), `sternParts` mit `edge` (Umriss vor weißem Grund), `InsideLook.noBand` (kein Band an den Wänden), `lanternGap` 0 (keine Laternen) und `chunkMesh` ohne Teile (leere Gruppe, keine Warnung in der Konsole).

### Alle Töne im Wolkenschloss (Schritt b)

| Ton | Wann | Noten |
| --- | --- | --- |
| Landung nach einem Sprung | nur als Antwort, wenn die Figur landet (die Regeln melden es dann, 0,7 s nach dem Druck; wer vorher hinausgeht, hört nichts) | ein weiches „puff“ (G3, Sinus 0,18 s, 0,03), dazu ein Harfenton: an der ersten Lücke G5, an der zweiten A5 (jede Landung einen Ton höher), Sinus 0,7 s (0,022) mit leiser Quinte (0,008) |
| Pendel-Wölkchen | nur als Antwort: ein leises Pusten, wenn es kommt, ein Harfenton, wenn es absetzt (gemeldet beim Absetzen, nicht vorher eingeplant) | D4 0,22 s (0,02), E5 0,7 s (0,02) |

Das Aufzug-Wölkchen ist still: Es schnarcht nur im Bild (nichts klingt in regelmäßigen Abständen), wach geht es beim Hineinlaufen gleich hinein (das Abblenden mit dem Ton der Tür, neutral).

### Erste Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, gemessen auf dem Stand dieses Schritts (auf feat/255-wolkenschloss-a vom 27.12.2026), `taskset -c 0,1`, `ORT=wolkenschloss node scripts/measure-inside.ts` (die allgemeine Messung der Orte). Die echten Zahlen kommen vom Tablet. Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Breite Wolke an der Tür Stand / Gehen | Weg zwischen den Lücken Stand / Gehen | Kissengarten Stand / Gehen | Regenbogenbrücke Stand / Gehen |
| --- | --- | ---: | ---: | ---: | ---: |
| 3D über der Schulter | fein | 8,5 / 19,2 | 7,4 / 7,3 | 5,2 / 5,6 | 14,5 / 10,8 |
| 3D über der Schulter | einfach | 27,3 / 20,3 | 22,5 / 26,2 | 15,6 / 20,9 | 30,9 / 26,1 |
| 2D von oben | fein | 60,3 / 59,9 (0,9 ms je Bild) | 58,8 / 59,9 (1,3 ms) | 59,9 / 59,9 (1,2 ms) | 59,9 / 60,0 (1,2 ms) |

Zeichenaufrufe in 3D: im Mittel 13 bis 32 je Bild, höchstens 88 (im Gehen auf der breiten Wolke, wenn die Figur über die Kante springt). Zum Vergleich die Glutküche in Schritt b im selben Container: fein 9,3 bis 15,5 im Stand. Die Wolkenwege sind fein langsamer, am langsamsten am Kissengarten: Über der Schulter sieht man hier über den niedrigen Wulst weit über den Dunst, und die ganze Fläche lag mit dem feinen Muster `schnee` im Bild (in den anderen Orten verdecken Wände den Blick). Mit einfachen Wänden liegt es bei 15 bis 31.

### Messung nach dem Review von Schritt b: Dunst ohne feines Muster

Der Dunst und die blassen Felder weiter draußen haben jetzt kein feines Muster mehr (`InsideNote.plain`): Die Szene zeichnet sie im einfachen Stoff, auch mit feinen Wänden. Gleich gemessen wie oben, ebenfalls im Container:

| Ansicht | Wände | Breite Wolke an der Tür Stand / Gehen | Weg zwischen den Lücken Stand / Gehen | Kissengarten Stand / Gehen | Regenbogenbrücke Stand / Gehen |
| --- | --- | ---: | ---: | ---: | ---: |
| 3D über der Schulter | fein | 9,3 / 19,4 | 9,2 / 8,9 | 5,9 / 6,4 | 14,6 / 12,1 |
| 3D über der Schulter | einfach | 27,3 / 20,2 | 22,5 / 26,0 | 15,5 / 20,8 | 33,1 / 26,1 |
| 2D von oben | fein | 59,9 / 59,9 (0,9 ms je Bild) | 59,9 / 59,9 (1,2 ms) | 59,8 / 59,9 (1,2 ms) | 59,8 / 59,9 (1,2 ms) |

Fein wurde es um 10 bis 25 % schneller (am Weg 7,4 → 9,2, am Kissengarten 5,2 → 5,9), einfach bleibt gleich. Der Dunst war also nicht der größte Teil: Was fein jetzt noch kostet, ist das Muster `schnee` auf den Wegen und dem Wulst, die über der Schulter fast das halbe Bild füllen (einfach ist es dreimal so schnell). Darum gilt: **Die Zonen 2 bis 4 (Schritte c und d) beginnen erst, wenn das geklärt ist**, mit der Zahl vom Tablet (Anleitung wie im Garten oben). Liegt sie dort unter dem Ziel, bekommen die Wolkenwege ein leichteres Muster oder einfache Wände als Vorgabe; die Kulisse des Schlosses wird ohnehin im Feinschliff zusammengefasst.

### Wo der Plan offen war, nächstliegend gewählt

- **Bis Schritt c kein Bett drinnen:** Das Himmelbett steht im Gästezimmer des Schlosshofs (Zone 2, Schritt c). Bis dahin ist das Wolkenbett draußen das Bett (`bed: 'draussen'` wie im Garten oben), wenige Schritte vom Aufzug-Wölkchen.
- **Das Aufzug-Wölkchen im Wulst, 8 Felder vom Bett:** „Am Rand der Kuschelwolke, wenige Schritte vom Wolkenbett“. Der Rand liegt 8 Felder vom Bett; Osten zuerst, weil dort in den geprüften Seeds der Rand frei ist. Es ändert kein Feld: Der Wulst bleibt Wulst, mit dem Schalter ändert sich draußen nichts.
- **Schnarchen nur im Bild, Abblenden neutral:** Ein leises Schnarchen wäre ein Ton im Takt; nach der Regel „Spiel ruhig halten“ atmet es nur sichtbar. Das Abblenden in Weiß-Rosa und das sanfte Steigen kommen mit dem Feinschliff (Schritt e), bis dahin das neutrale Abblenden der Tür.
- **Die Bedingung zum Aufwachen kommt mit Schritt e:** Bis dahin wacht das Wölkchen wie jede Tür der Kette nach dem Schlafen (K2); „Wolken-Leiste voll und einmal auf der Sternwolke gewesen“ kommt mit dem Feinschliff, wie die Bedingung der Glutküche in X4e.
- **Der Himmel ist Dunst unten, nicht Abgrund:** Er ist fest und liegt zwei Stufen tiefer, gehört aber zur Gegend, damit die Kamera ihn wie Boden behandelt und über ihn hinwegsieht. So kann Jonas nie fallen, und die Lücken sehen aus wie Lücken.
- **Der Wulst eine halbe Stufe hoch:** Eine ganze Stufe stand über der Schulter wie eine Mauer vor dem Himmel; halb so hoch ist er ein weicher Rand, über den man in die Weite sieht.
- **Der Sprung über das Bild, mit eigener Sprung-Kamera:** Die Regeln setzen Jonas gleich aufs Ziel und halten ihn 0,7 s fest; das Bild führt ihn auf dem Bogen (der Körper `carry`) und sagt der Kamera, wie sie steht (`RideBody.cam`). So bleibt die Kamera neutral und kennt keinen Sprung. Bei reduzierter Bewegung blendet die Spielseite kurz ab (`fade` am Ereignis des Abhebens), wie die Hub-Seite es will; sonst lässt sie Abblenden bei reduzierter Bewegung aus, Abblenden ist aber keine Bewegung.
- **Erstes Wesen das Aufzug-Wölkchen:** In Zone 1 nennt die Hub-Seite das Wölkchen, das absetzt; Pusteln (Hof) und Federvögelchen (bei den Federn) kommen mit ihren Zonen. Die Pendel-Wölkchen sind dieselbe Art im Kleinen.
- **Das Schloss als Kulisse:** Hinter dem Tor liegt bis Schritt c nur Himmel; damit Jonas sieht, wohin die Wege führen, steht dort das Schloss als Bild (es ist kein Feld).

## Schritt c: Zonen 2 und 3

Spec: Abschnitt „Wolkenschloss: Zonen 2 und 3 (#255 X5c)“. Alles weiter hinter `WOLKENSCHLOSS_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich (`mitwachsen-wolkenschloss-live.test.ts`).

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Bau | `WOLKENSCHLOSS_BUILT` sind jetzt Wolkenwege, Schlosshof und Türme. Das Tor `U` und die Wendeltreppe `V` sind offen (je zwei Felder auf beiden Seiten, kurzes Abblenden), die Treppe `W` in den Glockensaal bleibt bis Schritt d zu. Im Schloss ist `#` Mauer aus Wolkenstein, `MAUER_UP` (2) über dem Boden, ohne Decke; in den Wolkenwegen bleibt der weiche Wulst. Neu und neutral: `buildInside` gibt `cellOf` die Kennung der Zone mit | worlds/wolkenschloss/mitwachsen-wolkenschloss-bau.ts, mitwachsen-inside.ts |
| Himmelbett | im Gästezimmer gleich hinter dem Tor (`bed: 'drinnen'`, sobald der Hof gebaut ist): Mond-Knopf, Schlaf, Aufwachen und Neustart dort, auch aus den Wolkenwegen (so muss Jonas nie über die Hüpfkanten zurück). Bild: weißer Rahmen, himmelblaue Decke, vier lila Pfosten, ringsum ein rosa Himmel, offen nach oben, davor ein runder rosa Teppich | -bau.ts, -schloss.ts (`himmelbettParts`) |
| Aussehen | Böden aus Platten von Wolkenstein (neutral neu `InsideNote.skin`: Muster je Note, hier `platte3`), eine Note je Raum: der weite Hof mit einem Mosaik in Pastell, die Torhalle, das Gästezimmer rosig, die Kissenkammer gesteppt, der rosa Turm mit Mosaik, der Wandelgang, der lila Turm, die Sternbild-Kammer himmelblau. Mauern aus Wolkenstein (Muster `sandstein`), je Raum getönt: Hof weiß, rosa Turm rosa, lila Turm lila (neutral neu `InsideLook3D.walls`, `WallNote`, `wallParts` mit `wallAt`); auf jeder Mauer neben einem Boden jedes zweite Feld eine Zinne. Die Zinnen zählen für die Kamera über der Schulter zur Mauer (neutral neu `InsideLook3D.crowned`, `crownsOf`/`crownedGrid` in mitwachsen-inside-camera.ts): Das Auge bleibt über ihnen, und stehen sie zwischen Auge und Figur, fallen sie mit der Mauer weg (Review: im Gästezimmer mit dem Rücken zur Südwand stak das Auge in einer Zinne). Hinter der zwei Felder dicken Mauer liegt tiefer Himmel; dort steht das Auge knapp über der Mauer, darum fällt auch ihre zweite Reihe zwischen Auge und Figur weg (neutral neu `InsideLook3D.cutBehind`; vorher verdeckte sie Jonas vor dem Himmelbett ganz) | -look.ts (`wolkenschlossWalls`, `ortOf`), -schloss.ts (`zinnen`), mitwachsen-inside-3d.ts |
| Dinge | Über den offenen Übergängen ein Rundbogen aus Wolkenstein mit lila und rosa Rand, am Tor der Wolkenwege dazu die zwei Flügel weit offen, an der Wendeltreppe drei Stufen, die in die Wand hinaufdrehen; die Treppe in den Glockensaal mit geschlossenen Flügeln. Helle Simse in der Mauer des Hofs, ein Stern aus Platten in der Mitte des Sternenzimmers (blasses Gelb, kein Gold), in der Sternbild-Kammer ein gemaltes Sternbild an der Wand am Ende, in der Kissenkammer Kissen wie im Kissengarten. Hinter dem Hof ragen der rosa und der lila Turm als Kulisse auf, nur in 3D und nur aus Hof und Wolkenwegen; das Schloss aus Schritt b als Kulisse nur noch von den Wolkenwegen (neutral neu `InsideLook3D.backdrop`; Review: von oben deckten die Kulissen Boden und Wände der Türme, und im Turm stand ein Abbild von ihm). Kein Gold im Schloss (nichts davon ist eine Aktion) | -schloss.ts (`uebergaenge`, `simse`, `sternMitte`, `sternbildKammer`, `tuermeKulisse`), -look.ts (`kissen`, `wolkenschlossBackdrop`) |
| Pusteln | fünf kleine Wolken auf den Simsen `p` (zwei in der Westwand, drei über der Torhalle), Augen zu. Bleibt Jonas höchstens 3 Schritte zu Fuß vom Feld vor einer entfernt stehen (nie durch Wände, neutral `stepsOnFoot` wie `near`; genau 1 s still, `State.still`, so geschieht es einmal je Stehenbleiben), pustet sich die nächste in eine Form aus kleinen Würfeln, die ihn ansieht: Herz, Stern oder Alpaka (fest aus Pustel und Takt), 2,5 s lang, dann schläft sie wieder. Läuft er in den Sims, antwortet sie ebenso. Still (weniger Bewegung): die Form gleich ganz. Die Pustel ist leicht blaugrau, jede Form hat einen lila Rand (Alpaka cremeweiß), so heben sie sich von der hellen Mauer ab; von oben (2D, neutral `RideAt.plan`) steht die Form fast doppelt so groß über dem Sims (neben Jonas, nicht über ihm) und schaut zum Bild | -wesen.ts (`pustelTick`, `withPusteln`), -wesen-look.ts (`pustelParts`, `formParts`, `formOf`, `growOf`) |
| Kleines Aufzug-Wölkchen | im Halt `q` in der Wand der Torhalle (dort kommt mit Schritt d der Geheimweg an), Blick in den Hof, ohne Gold; lächelt still, wenn Jonas auf 3 Schritte nah kommt | -wesen.ts, -wesen-look.ts |
| Windharfe | ein Rahmen aus lila Holz mit sieben Saiten an der Nordwand des lila Turms (`H`). Kommt Jonas auf 3 Schritte heran, klingt sie einmal je Besuch (`near`), die Saiten leuchten nacheinander auf; läuft er hinein, klingt sie wieder | ebenda (`harfeParts`) |
| Sternbild | hoch über dem Sternenzimmer, vor seiner Mitte, sieben blasse Sterne. Tritt Jonas auf die Mitte `m` (`steppedOn`), leuchten sie auf, mit feinen Linien dazwischen, 6 s, dann verblassen sie; einmal je Hineintreten. Von oben (2D) läge es hoch im Norden am Rand des Bilds: dort leuchtet es flach auf dem Boden rings um die Mitte, größer, nur solange es leuchtet | ebenda (`sternbildParts`, `sternGlow`) |
| Blick hinein | `?entwickler=wolken&innen=1`: Die Figur wacht jetzt im Himmelbett auf (`glimpse` nimmt das Zuhause des Orts) | mitwachsen-dev.ts (unverändert) |

Neu und neutral (aus der Glutküche hierher, ohne Kopie): `BACK`, `floorsBeside` und `across` liegen jetzt in mitwachsen-inside-look.ts; die Glutküche reicht sie nur weiter.

### Alle Töne im Wolkenschloss (seit Schritt c)

Wie in Schritt b, dazu (alle nur als Antwort, Sinus, leise, C-Pentatonik, höher als in den Wolkenwegen: „Töne steigen mit der Höhe“):

| Ton | Wann | Noten |
| --- | --- | --- |
| Pustel | wenn sie sich in eine Form pustet (Stehenbleiben oder Hineinlaufen) | ein weiches „puff“ E4 0,2 s (0,018), dann C6 0,7 s (0,016) |
| Windharfe | einmal je Besuch beim Vorbeigehen, sonst beim Hineinlaufen | C6 D6 E6 G6 A6 nacheinander (je 0,09 s), 0,9 s, 0,013 |
| Sternbild | beim Hineintreten in die Mitte | G6 A6 C7 nacheinander (je 0,22 s), 1,2 s, 0,01 |
| Aufzug-Wölkchen (beide) | – | still |

Nichts klingt in regelmäßigen Abständen: Eine Minute vor einer Pustel stehen bringt eine Antwort, zehn Minuten im lila Turm eine Harfe.

### Messung von Schritt c (Container)

Gemessen am 28.12.2026 im Container (Software-WebGL, zwei Kerne mit `taskset -c 0,1`, Seed 1, 1024 × 768), `ORT=wolkenschloss SPOTS=hof,gaeste,turm,lila node scripts/measure-inside.ts`. Wie in Schritt b sagen die Zahlen in 3D wenig über das Tablet; sie vergleichen die Stellen untereinander und mit Schritt b.

| Stelle | 3D fein: Stand / Gehen (Bilder je s, Aufrufe) | 3D einfach: Stand / Gehen | 2D: Stand / Gehen (ms je Bild) |
| --- | --- | --- | --- |
| Schlosshof, Blick nach Norden | 7,2 (12) / 4,4 (42, höchstens 67) | 25,2 / 12,9 | 59,1 (1,22) / 59,9 (1,19) |
| Absatz des Tors, Blick zum Himmelbett | 5,0 (66) / 4,9 (65) | 13,9 / 13,7 | 59,9 (1,03) / 59,5 (1,21) |
| rosa Turm, Blick zum Sternbild | 6,0 (25) / 6,4 (21) | 19,2 / 23,9 | 60 (1,33) / 59,3 (1,43) |
| lila Turm, vor der Windharfe | 5,7 (21) / 9,6 (17) | 15,3 / 23,4 | 60 (1,17) / 60 (1,18) |

Zum Vergleich Schritt b (Wolkenwege, gleiche Maschine): 3D fein 6 bis 15, einfach 15 bis 33 Bilder je s, 2D 60. In 2D bleibt alles bei 60 Bildern je s und gut 1 ms je Bild. In 3D liegen Hof und Türme im Bereich der Wolkenwege. Am Tor sind es die meisten Zeichenaufrufe (66, bisher höchstens 37), weil Bogen, Flügel, Himmelbett, Simse, Pusteln und das kleine Aufzug-Wölkchen zugleich im Blick sind. Das ist die erste Stelle für den Feinschliff in Schritt e, mit der Zahl vom Tablet (zum Beispiel die Dinge eines Raums zu einem Stück zusammenfassen).

### Wo der Plan offen war, nächstliegend gewählt

- **Gebaut ohne die Zahl vom Tablet:** Nach Schritt b stand hier, die Zonen 2 bis 4 begännen erst mit der Zahl vom Tablet. Das Issue sagt aber „Wir warten nicht auf Jonas' Pyramiden-Test“, und der Schalter bleibt aus; darum ist c gebaut. Im Schloss stehen Mauern, die den weiten Blick begrenzen, und die Böden haben das leichtere Muster `platte3` statt `schnee`; die Frage nach den Wolkenwegen bleibt für den Feinschliff (Schritt e) mit der Zahl vom Tablet offen.
- **Das Federvögelchen kommt mit der Geschichte (Schritt d):** Die Hub-Seite sagt, es „zeigt, wo die nächste Feder liegt“. Ohne Federn zum Tragen hätte es nichts zu zeigen; die Federn liegen darum in c noch nicht aus. In Hof und Türmen antworten die Pusteln, das kleine Aufzug-Wölkchen, die Windharfe und das Sternbild.
- **Pusteln nach 1 s Stehen, die nächste:** „Bleibt Jonas stehen“ heißt hier 1 s ohne Schritt höchstens 3 Felder vor einer; es pustet nur die nächste, damit nicht drei Töne zugleich klingen. Die Form wechselt fest (Herz, Stern, Alpaka), nie zufällig.
- **Die Windharfe mit `near`:** „klingt einmal, wenn er an ihr vorbeigeht“: einmal je Besuch, wenn er auf 3 Schritte herankommt (der Weg durch den lila Turm führt 3 Felder an ihr vorbei); danach nur, wenn er in sie hineinläuft.
- **Das Sternbild am Himmel über dem Turm:** Der Turm hat keine Decke; die Sterne stehen 2,5 Felder hoch und 3,5 Felder vor der Mitte (nach Norden, `STERNBILD_VOR`). Genau über der Mitte sah man sie im Bild über der Schulter nicht (gemessen am Bild); so stehen sie vor Jonas, wenn er von Süden auf die Mitte tritt, und man sieht sie schon blass vom Eingang des Turms.
- **Das kleine Aufzug-Wölkchen schon jetzt:** Es wohnt im Hof und ist eins der drei Wesen der Hub-Seite; in Schritt d bringt es Jonas über den Geheimweg hierher.
- **Mauern 2 hoch, Zinnen obenauf:** wie die Wände der anderen Orte, damit die Kamera über der Schulter gleich arbeitet; die Zinnen machen sie zum Schloss.

## Schritt d: Zone 4 mit der Geschichte

Spec: Abschnitt „Wolkenschloss: Zone 4 und die Geschichte (#255 X5d)“. Alles weiter hinter `WOLKENSCHLOSS_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich (`mitwachsen-wolkenschloss-live.test.ts`).

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Bau | `WOLKENSCHLOSS_BUILT` sind jetzt alle vier Zonen; die Treppe `W` aus den Türmen in den Glockensaal ist offen (12 Felder Treppe). Der Balkon im Osten des Saals bekommt eine niedrige Brüstung (`BRUESTUNG` 0,4 über dem Boden, fest, ohne Zinnen; jede Mauer ab `BALKON_AB` in den Reihen des Balkons und je einer darüber und darunter, bis zum Rand), damit man über sie hinunter zur eigenen Kuschelwolke sieht | worlds/wolkenschloss/mitwachsen-wolkenschloss-bau.ts (`bruestung`), -schloss.ts (`zinnen`) |
| Glockensaal | ein weiter Saal mit hellem Mosaik, die Mauern himmelblau (`MAUERN.saal`), der Balkon mit eigener Note. Vier Glocken hängen unter kleinen Wolken über je einem Kissen `g` (2 × 2) mit dünnem goldenem Saum (Aktion: hier stellt man sich drauf) | -look.ts (`saalOrt`, `glockenKissen`, `kuschelwolkeTief`), -geschichte-look.ts (`glockeParts`, `glockenBodies`) |
| Federn | vier kleine leuchtende Federn in den Farben ihrer Töne: rosa im Hof bei den Pusteln, gelb im Sternenzimmer (rosa Turm), lila an der Windharfe (lila Turm), himmelblau auf dem Balkon. Sie schweben leicht und wippen (still: ruhig). Tritt Jonas auf ihr Feld, nimmt er sie (`State.thing`, neutral im Kern wie die Zutaten der Glutküche): Er trägt sie links in der Hand, in 2D und 3D. Er trägt immer eine; eine andere tauscht, die alte liegt wieder an ihrem Platz. Raus, Schlaf oder ein anderer Ort legen sie zurück | -geschichte.ts (`wolkenschlossGeschichteTick`), -hand.ts (`WOLKENSCHLOSS_THINGS`), -geschichte-look.ts (`federBodies`) |
| Glocken | Draufstellen läutet die Glocke darüber, einmal je Hineintreten, sie schwingt aus und wird ruhig (still: schwingt nicht). Mit einer Feder in der Hand und ohne Feder an der Glocke fliegt die Feder hinauf: Das ist jetzt ihre Glocke, sie leuchtet in deren Farbe und klingt in ihrem Ton. Welche Glocke, ist gleich (kein „falsch“); hängt schon eine, läutet sie nur | -geschichte.ts (`ring`) |
| Das Wolkenlied | Hängen alle vier Federn, spielt das Schloss das Wolkenlied, über den Glocken wächst ein Regenbogen in Pastell von links nach rechts und bleibt. Danach läuten die Glocken weiter | -geschichte.ts, -geschichte-look.ts (`bogenParts`, `bogenBodies`) |
| Andenken | genau eins, kein neues Tier: draußen geht neben dem Aufzug-Wölkchen am Rand der Kuschelwolke für immer ein kleiner Regenbogen in denselben Farben hinaus über den Himmel (nur Bild, kein Feld; neutral `markKeepsake`, `keepsakes`) | worlds/wolken/mitwachsen-wolkenschloss-tuer-look.ts (`andenkenParts`, `andenkenBodies`) |
| Federvögelchen | ein kleiner weißer Vogel mit hellblauem Bauch und lila Flügeln, nur Bild, kein Feld (nie im Weg, kommt nie auf Jonas zu), in Hof, Türmen und Saal. Er sitzt beim nächsten Ziel: bei der nächsten Feder in Jonas' Zone; mit einer Feder in der Hand im Saal beim nächsten freien Kissen, sonst an der Treppe dorthin; liegt in der Zone keine mehr, an der Treppe zur nächsten. Ändert sich das Ziel, hüpft er hinüber. Kommt Jonas auf 3 Schritte zu Fuß heran, tschilpt er einmal je Ziel | -geschichte.ts (`vogelZiel`, `vogelTick`), -geschichte-look.ts (`vogelParts`, `vogelBodies`) |
| Geheimweg | die Kuschelwand in der Westwand des Saals aus vier gesteppten Kissen (neutral `geheimWalls`): Hineinlaufen, „flupp“, die Kissen geben nach, dahinter lacht das kleine Aufzug-Wölkchen; danach hindurch mit kurzem Abblenden in die Torhalle vor das kleine Aufzug-Wölkchen im Hof, nah an Tor und Himmelbett. Daneben der Wegweiser wie auf der Lichtung (`wayBackSign`, hinter `WEGWEISER_LIVE`) | -geschichte.ts (`KUSCHEL_WALLS`), -geschichte-look.ts (`kuschelParts`, `kuschelBodies`) |
| Gespeichert | `packs.wolkenschloss.geschichte` (Glocken mit ihren Federn, Klang, fertig, Vögelchen), die Kuschelwand in `packs.wolkenschloss.geheim`, das Andenken in `packs.innen.andenken`; jeder Takt räumt auf (`wolkenschlossSettle`): Nach dem Laden laufen Lied und Regenbogen nicht noch einmal ab | -geschichte.ts |

### Alle Töne im Wolkenschloss (seit Schritt d)

Wie in Schritt c, dazu (alle nur als Antwort, Sinus, leise, C-Pentatonik, im Saal am höchsten):

| Ton | Wann | Noten |
| --- | --- | --- |
| Feder | beim Aufheben | ihr Ton (Hof G5, Sternenzimmer A5, Harfe C6, Balkon D6) 0,5 s (0,012), dann eine Quarte darunter (0,008) |
| Glocke mit Feder | beim Draufstellen | ihr Ton 1,6 s (0,018), leise die Oktave darüber |
| Glocke ohne Feder | beim Draufstellen | C5 1,6 s (0,012), weich und tief |
| Wolkenlied | einmal, wenn die vierte Feder hängt | weiches Rauschen, dann sieben Glockentöne nacheinander (G5 A5 C6 D6 C6 A5 G5, je 0,42 s) |
| Federvögelchen | einmal je Ziel, wenn Jonas auf 3 Schritte herankommt | E6 und G6 ganz kurz (0,008) |
| Kuschelwand | beim Hineinlaufen | ein weiches „flupp“ (Rauschen und G4, 0,3 s) |

Nichts klingt in regelmäßigen Abständen: Zehn Minuten im Saal ohne etwas zu tun bringen höchstens ein Tschilpen zu Beginn.

### Messung von Schritt d (Container)

Gemessen am 28.12.2026 im Container (Software-WebGL, zwei Kerne mit `taskset -c 0,1`, Seed 1, 1024 × 768), `ORT=wolkenschloss SPOTS=saal node scripts/measure-inside.ts`, mit `STORY=1` hängen alle vier Federn, das Lied ist gesungen und der Regenbogen steht. Wie in den Schritten b und c sagen die Zahlen in 3D wenig über das Tablet; sie vergleichen die Stellen untereinander.

| Stelle | 3D fein: Stand / Gehen (Bilder je s, Aufrufe) | 3D einfach: Stand / Gehen | 2D: Stand / Gehen (ms je Bild) |
| --- | --- | --- | --- |
| Glockensaal, Blick über die Kissen nach Norden | 7,2 (23) / 4,3 (46, höchstens 68) | – | – |
| ebenso, mit Federn an den Glocken und Regenbogen (`STORY=1`) | 7,3 (24) / 4,3 (45, höchstens 66) | 26,1 / 13,4 | 59,7 (1,5) / 60 (1,17) |

Der Saal liegt im Bereich von Hof und Türmen (Schritt c: 3D fein 4,4 bis 9,6, einfach 12,9 bis 25,2, 2D 60). Der Regenbogen kostet kaum etwas (ein Aufruf mehr). Das Gehen ist wie im Hof am teuersten, weil beim Laufen durch den weiten Saal viele Mauerstücke und Zinnen in den Blick kommen; das bleibt mit dem Tor die Stelle für den Feinschliff in Schritt e, mit der Zahl vom Tablet. Das Paket „Welt-Paket Wolkenschloss“ wuchs von 82,8 auf 100,9 KB (Grenze nach gemessen + 10 %: 111 KB).

### Wo der Plan offen war, nächstliegend gewählt

- **Welche Glocke:** Die Hub-Seite sagt „Jonas trägt jede Feder zu ihrer Glocke“ und „alle vier in beliebiger Reihenfolge“. Damit nichts „falsch“ ist, wird die Glocke, an die er eine Feder bringt, ihre Glocke; sie klingt von da an in deren Ton. Eine Glocke ohne Feder läutet trotzdem, weich und tief.
- **Eine Feder in der Hand:** wie die Zutaten der Glutküche: Er trägt immer nur eine, eine andere tauscht. So bleibt es einfach, und keine Feder geht verloren.
- **Das Federvögelchen nur als Bild:** „bleibt immer ein Stück vor ihm“: Er hat kein Feld und kommt nie auf Jonas zu; er sitzt beim nächsten Ziel und hüpft weiter, wenn es sich ändert. In den Wolkenwegen ist er nicht (dort liegt keine Feder, und die Hüpfkanten sollen allein stehen).
- **Der Regenbogen drinnen bleibt:** Nach dem Lied steht er für immer über den Glocken; das Lied klingt nur einmal.
- **Das Andenken draußen:** „ein Regenbogen geht hinunter zur Kuschelwolke, er bleibt als Andenken“: ein kleiner Regenbogen neben dem Aufzug-Wölkchen, der vom Rand der Kuschelwolke über den Himmel geht, in denselben sechs Farben wie drinnen (`WOLKENSCHLOSS_REGENBOGEN`). Nur Bild, kein Feld; er ist auch zu sehen, wenn das Wölkchen schläft.
- **Die Brüstung am Balkon:** Mit Mauern von 2 Feldern sähe man vom Balkon nicht hinunter. Die Brüstung ist 0,4 hoch und fest und reicht bis zum Rand des Plans; tiefer und weiter draußen (`TIEF` 1,5 unter dem Boden, `TIEF_WEIT` 10 Felder ab `BALKON_AB`) schwebt eine winzige Kuschelwolke mit Bett und einem Regenbogendach, das quer zum Balkon steht, damit der Blick hinunter etwas zeigt. Gemessen im Bild über der Schulter (Review X5d): Mit 0,6, der äußeren Mauerreihe in voller Höhe und der Wolke 9 Felder weiter und 2,6 tiefer verdeckte die Brüstung sie ganz. Sie ist nur Kulisse in 3D aus dem Saal: Von oben (2D) zeichnen Dinge Säulen bis zum Grund, das Wölkchen wurde ein Haufen Klötze, und hinunterschauen kann man von oben nicht.
- **Gold am Saum der Kissen:** Die Kissen unter den Glocken sind eine Aktion (draufstellen läutet), darum ein dünner goldener Saum; die Glocken selbst, die Federn und der Regenbogen sind ohne Gold.


## Schritt e: Feinschliff mit zweiter Messung

Spec: Abschnitt „Wolkenschloss: Feinschliff (#255 X5e)“. Hub-Seite, Schritt e: „Geheimweg mit Wegweiser, Andenken draußen, Töne, Elternmenü, Platz in der Tür-Kette, Vorab-Speicher nach der Regel anheben. Zweite Messung auf dem Tablet, alle Zonen.“ Geheimweg mit Wegweiser und Andenken kamen schon mit Schritt d. Alles hinter `WOLKENSCHLOSS_LIVE` (aus); die Welt des Kindes bleibt gleich (`mitwachsen-wolkenschloss-live.test.ts` unverändert grün). Tests: `worlds/wolkenschloss/mitwachsen-wolkenschloss-feinschliff.test.ts`, `worlds/wolkenschloss/mitwachsen-wolkenschloss-toene.test.ts`, `mitwachsen-stage.test.ts`, `mitwachsen-tuer-kette.test.ts`.

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Platz in der Tür-Kette | Das Aufzug-Wölkchen wacht erst, wenn die Wolken-Leiste voll ist (von jeder Art der Wolkenwelt wohnt ein Tier zu Hause, dasselbe `StagePlace.full` wie bei Garten oben, Eisgrotte und Glutküche) und Jonas einmal auf der Sternwolke war, dann über Schlaf (Hub-Seite „Hinein“: „Bedingung: Wolken-Leiste voll und einmal auf der Sternwolke gewesen“). „Auf der Sternwolke gewesen“ zählt neu und neutral `StagePlace.seen`: eins der Dinge, die nur dort stehen, ist gefunden (Glitzerbrunnen `wolken:brunnen` oder Sternenteich `wolken:teich`, die gespeicherten Sehenswürdigkeiten `found`; `placeReady`, `chainNext` und `wakeDoors` bekommen sie aus `sleep`). Fehlt eins, wird das Wolkenschloss übersprungen und kommt in einer späteren Nacht dazu; ein waches Wölkchen schläft nicht wieder ein | src/data/games/mitwachsen-stage.ts, mitwachsen-stage-door.ts, mitwachsen-state.ts |
| Elternmenü | Text und Satz beim Hochstellen sagen, worauf das Wölkchen wartet: „… wenn in der Wolkenwelt von jeder Art ein Tier zu Hause wohnt und Ihr Kind einmal auf der Sternwolke war“ | src/data/games/mitwachsen-stage.ts |
| Abblenden in Weiß-Rosa | Hub-Seite „Hinein“: „Es steigt sanft, so geschmeidig wie die anderen Fahrten, dann Abblenden in Weiß-Rosa“. Statt des warmen Sands blendet das Bild im Wolkenschloss in Weiß und hellem Rosa ab, an Tür, Treppe, Kuschelwand, Raus- und Mond-Knopf. Hinein und zu Fuß hinaus (das Aufzug-Wölkchen trägt Jonas) dauert es 1,4 s wie der Flug am Schluss der Pyramide, und die Farben ziehen dabei langsam am Bild vorbei: nach unten beim Steigen, nach oben beim Sinken. Neutral neu: `GEHEIMORT_FADE` (je Geheimort Farben und Dauer) und `fadePlan` (rein, getestet); ohne Eintrag blendet jeder Ort warm ab wie bisher. Bei reduzierter Bewegung harter Schnitt wie überall; der Sprung blendet dann kurz in denselben Farben ab | src/data/games/mitwachsen-geheimorte.ts, mitwachsen-raus-ui.ts, larmic-mitwachsen.ts |
| Jede Zone ihr Himmel | Bilder vorher: Über allen vier Zonen stand derselbe hellblaue Himmel, und der Dunst deckte im weiten Hof und im Glockensaal die ferne Mauer schon nach 12 bis 30 Feldern. Jetzt wird der Himmel mit der Höhe klarer („Jede Zone liegt höher als die vorige“, „Morgenlicht“): Morgenrosa über den Wolkenwegen, helles Flieder über dem Hof, zartes Lila um die Türme, klares Himmelblau über dem Glockensaal (`WOLKENSCHLOSS_HIMMEL`; neutral neu `InsideLook3D.openAt` und `zoneOpen`, wie `zoneLift`). Hintergrund und Dunst nehmen die Farbe an; zwischen den Zonen liegt eine Treppe mit Abblenden, darum wechselt sie dort ohne Gleiten. Der Dunst beginnt erst 16 Felder hinter der Figur und deckt nach 42 (`WOLKENSCHLOSS_FOG`). Von oben (2D) ändert sich nichts | worlds/wolkenschloss/mitwachsen-wolkenschloss-licht.ts, -look.ts, mitwachsen-inside-3d.ts, mitwachsen-inside-zonen.ts |
| Töne | eine Liste für das ganze Wolkenschloss (unten), gegen den Code geprüft wie in Garten, Eisgrotte und Glutküche (neutral `test-inside-toene.ts`). Dabei fiel ein dritter Landeton H5 auf, der außerhalb der Pentatonik lag und nie klang (es gibt zwei Lücken); `LANDUNG_HZ` hat jetzt genau zwei Töne | worlds/wolkenschloss/mitwachsen-wolkenschloss-sprung-look.ts |
| Ansehen und Messen | Anleitung für den Vater: [wolkenschloss-messen.md](wolkenschloss-messen.md) | – |

### Alle Töne im Wolkenschloss

Die vollständige Liste, abgeglichen mit dem Code (Test `worlds/wolkenschloss/mitwachsen-wolkenschloss-toene.test.ts`): Jede Antwort jedes Wesens, jede Landung und jedes Ereignis der Geschichte läuft durch den Ton-Haken des Wolkenschlosses; klingt es, steht es hier in seiner Zeile mit jeder Note, ein Gleiten um einen Ganzton oder mehr mit seiner Zielnote. Alles aus der C-Pentatonik (Rauschen hat keine Note), höchstens 0,03 laut, jede Antwort nach höchstens 2,6 s vorbei (das Wolkenlied einmal am Ende nach 4,3 s), nur als Antwort. Melden ist still, außer der Windharfe, die im Vorbeigehen klingt (Hub-Seite). Von selbst klingt nichts: Zehn Minuten im Saal ohne etwas zu tun bringen höchstens ein Tschilpen zu Beginn (`mitwachsen-wolkenschloss-geschichte.test.ts`). Die Töne steigen mit der Höhe: unten das „puff“ (G3) und die Landungen (G5, A5), oben im Saal die Glocken bis D7.

| Ton | Wann | Noten |
| --- | --- | --- |
| Landung nach einem Sprung | nur als Antwort, wenn die Figur landet (0,7 s nach dem Druck; wer vorher hinausgeht, hört nichts); das Abheben ist still | ein weiches „puff“ G3 (0,18 s, 0,03), dazu ein Harfenton, an der ersten Lücke G5, an der zweiten A5 (0,7 s, 0,022), mit leiser Quinte D6 und E6 (0,008) |
| Pendel-Wölkchen | ein leises Pusten, wenn es kommt; ein Harfenton, wenn es absetzt | D4 0,22 s (0,02), E5 0,7 s (0,02) |
| Pustel | wenn sie sich in eine Form pustet (Stehenbleiben oder Hineinlaufen) | ein weiches „puff“ E4 0,2 s (0,018), dann C6 0,7 s (0,016) |
| Windharfe | einmal je Besuch beim Vorbeigehen, sonst beim Hineinlaufen | C6 D6 E6 G6 A6 nacheinander (je 0,09 s), 0,9 s, 0,013 |
| Sternbild | beim Hineintreten in die Mitte | G6 A6 C7 nacheinander (je 0,22 s), 1,2 s, 0,01 |
| Aufzug-Wölkchen (beide) | wenn Jonas nah kommt (es lächelt) | still |
| Feder | beim Aufheben | ihr Ton 0,5 s (0,012), dann eine Quarte darunter (0,008): Hof G5 und D5, Sternenzimmer A5 und E5, Harfe C6 und G5, Balkon D6 und A5 |
| Glocke mit Feder | beim Draufstellen | ihr Ton 1,6 s (0,018), leise die Oktave darüber: G5 und G6, A5 und A6, C6 und C7, D6 und D7 |
| Glocke ohne Feder | beim Draufstellen | C5 1,6 s (0,012), leise C6, weich und tief |
| Wolkenlied | einmal, wenn die vierte Feder hängt | weiches Rauschen, dann sieben Glockentöne nacheinander G5 A5 C6 D6 C6 A5 G5 (je 0,42 s), jede mit ihrer Oktave G6 A6 C7 D7 |
| Federvögelchen | einmal je Ziel, wenn Jonas auf 3 Schritte herankommt | E6 und G6 ganz kurz (0,008) |
| Kuschelwand | beim Hineinlaufen | ein weiches „flupp“: Rauschen und G4, das bis D4 hinabgleitet (0,3 s, 0,012) |
| Schritte | jeder Schritt auf Wolke und Platten | der Tapp drinnen (gebaut, `step`) |
| Tür hinein | Jonas läuft in das wache Aufzug-Wölkchen | tiefer Glockenton G4, Oberton G5 leise (gebaut, `bell`), wie jede Tür |
| Aufzug-Wölkchen schläft | Jonas läuft gegen das schlafende Wölkchen | sanft anstoßen wie an allem Festen (gebaut, `bump`), kein eigener Ton; es schnarcht nur im Bild |
| Treppe | zwischen zwei Zonen (Tor, Wendeltreppe, Treppe in den Saal), kurzes Abblenden | Pling der Treppe (gebaut) |
| Hindurch | durch die offene Kuschelwand in die Torhalle | Pling der Treppe (gebaut), kurzes Abblenden |
| Tür hinaus zu Fuß, Raus-Knopf | hinaus auf die Kuschelwolke vor das Aufzug-Wölkchen | Ton des Aufwachens C5 E5 G5 (gebaut, `wake`) |
| Mond-Knopf | am Abend ins Himmelbett | gebaut wie in der Pyramide |
| Morgen-Ruf | Glitzi bringt Jonas am Morgen vor das frisch erwachte Wölkchen | gebaut (#255 K2), still abgeblendet |

### Zweite Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`, `ORT=wolkenschloss node scripts/measure-inside.ts` (die allgemeine Messung der Orte) an allen neun Stellen in einem Lauf, am 28.12.2026 mit dem Feinschliff (dazu `WALLS=einfach` und `TWO_D=1`). Bilder je Sekunde, je 10 s im Stand und im Gehen; „erste Messung“ ist die Zahl aus dem Schritt der Zone (b nach dem Review, c, d). „vor dem Feinschliff“: derselbe Lauf auf dem Stand von Schritt d (feat/255-wolkenschloss-d, alle vier Zonen, noch ein Himmel für alle und der Dunst von 12 bis 30 Feldern), gleich danach auf diesem Schritt noch einmal gemessen (gleiche Stellen, Seed und Kerne), damit beide Zahlen unter gleicher Last stehen:

| Stelle | erste Messung, 3D fein | vor dem Feinschliff, 3D fein | jetzt, 3D fein | erste Messung, 3D einfach | jetzt, 3D einfach | jetzt, 2D (ms je Bild) | Zeichenaufrufe jetzt (höchstens) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| breite Wolke an der Tür | 9,3 / 19,4 (b) | 9,6 / 4,4 | 9,4 / 4,3 | 27,3 / 20,2 | 27,0 / 12,9 | 59,8 / 60,0 (1,0 und 1,2) | 37–49 (68) |
| Weg zwischen den Lücken | 9,2 / 8,9 (b) | 6,7 / 6,1 | 6,7 / 6,1 | 22,5 / 26,0 | 16,9 / 16,9 | 59,8 / 60,3 (1,4 und 1,3) | 59–61 (61) |
| Kissengarten | 5,9 / 6,4 (b) | 5,8 / 6,1 | 5,9 / 6,4 | 15,5 / 20,8 | 15,3 / 20,5 | 59,8 / 59,9 (1,3 und 1,3) | 33–37 (37) |
| Regenbogenbrücke | 14,6 / 12,1 (b) | 6,1 / 3,9 | 6,5 / 4,1 | 33,1 / 26,1 | 17,1 / 12,8 | 60,0 / 59,3 (1,3 und 1,2) | 48–53 (57) |
| Schlosshof | 7,2 / 4,4 (c) | 3,7 / 3,7 | 3,8 / 3,7 | 25,2 / 12,9 | 12,1 / 11,8 | 57,9 / 59,5 (1,3 und 1,3) | 50 (51) |
| Gästezimmer | 5,0 / 4,9 (c) | 4,8 / 4,8 | 4,8 / 4,8 | 13,9 / 13,7 | 13,8 / 13,5 | 59,8 / 59,0 (1,1 und 1,2) | 61–64 (64) |
| rosa Turm | 6,0 / 6,4 (c) | 5,8 / 6,2 | 5,8 / 6,2 | 19,2 / 23,9 | 18,8 / 22,7 | 60,0 / 59,8 (1,4 und 1,4) | 24–27 (27) |
| lila Turm | 5,7 / 9,6 (c) | 5,4 / 8,9 | 5,5 / 8,9 | 15,3 / 23,4 | 14,8 / 21,8 | 60,0 / 60,3 (1,3 und 1,3) | 18–24 (24) |
| Glockensaal | 7,2 / 4,3 (d) | 4,2 / 4,4 | 4,3 / 4,4 | 26,1 / 13,4 (d, erzählt) | 14,5 / 16,0 | 60,2 / 56,9 (1,3 und 1,3) | 23–29 (29) |
| Glockensaal erzählt (`STORY=1`) | 7,3 / 4,3 (d) | – | 7,0 / 4,1 | – | – | – | 24–46 (66) |

Was die Zahlen sagen: In 2D bleibt jede Stelle bei vollen 60 Bildern (gut 1 ms je Bild). In 3D liegt jede Stelle vor und nach dem Feinschliff innerhalb von 0,4 Bildern gleichauf, mit denselben Zeichenaufrufen: Himmel je Zone, weiterer Dunst und das Abblenden kosten nichts Messbares. Langsamer als in der ersten Messung sind die Wolkenwege, der Hof und der Saal ohne Geschichte, aber nicht durch diesen Schritt: Die erste Messung der Wolkenwege stammt aus Schritt b, als nur sie gebaut waren; seit alle vier Zonen nebeneinander im Platz liegen, fallen Stücke der Nachbarzonen mit ins Bild (wie in Eisgrotte und Glutküche in Schritt e), und an diesem Tag lag mehr Last auf dem Container (die erzählte Saal-Stelle, gemessen in einem eigenen Lauf, liegt bei 7,0 wie in Schritt d). Mit „Feine Wände drinnen: aus“ liegt jede Stelle bei 12 bis 27 Bildern. Im Container ist das Wolkenschloss damit der langsamste Ort (Glutküche in Schritt e: fein 7,5 bis 16,9). Nichts an der Ansicht wird hier auf Verdacht geändert: Ob das Tablet mit feinen Wänden reicht, zeigt erst die Messung dort ([wolkenschloss-messen.md](wolkenschloss-messen.md)); reicht es nicht, ist der nächste Schritt, nur die Zone der Figur zu zeichnen (neutral, für alle Orte), danach für die Wolkenwege ein leichteres Muster als `schnee` (Schritt b).

### Vorab-Speicher und Bundle

- **Vorab-Speicher:** vorab gespeichert 2 405,2 KiB, ohne Three.js 1 870,8 KiB von 1 919,1 KiB Budget, nur 2,5 % Luft (auf dem Stand von Schritt d schon 1 869,4 KiB, 2,6 %). Nach der Regel (`PRECACHE_BUDGET` in scripts/verify-pwa.ts: angehoben erst unter 3 % Luft, dann auf gemessen + 10 %, nie auf Vorrat) steigt die Grenze auf 2 057,9 KiB. Das ganze Wolkenschloss ist darin: 48,3 KiB vorab (Paket 48,1 KiB und 3D-Teil 0,2 KiB).
- **Bundle-Gate:** „Welt-Paket Wolkenschloss“ 101,3 KB von 111,0 KB (8,7 % Luft), Grenze bleibt; die Hub-Seite rechnete mit 65 bis 100 KB. Der Kern wächst um 1,3 KiB (Abblenden je Ort, Bedingung der Tür).

### Wo der Plan offen war, nächstliegend gewählt

- **„Einmal auf der Sternwolke gewesen“ über die gefundenen Dinge:** Die Fahrt der Trage-Wölkchen merkt sich der Spielstand nicht (sie sind Spielgeräte), und ein neuer Eintrag im Spielstand der Wolkenwelt hätte erst ab dem Einschalten gezählt: Ein Kind, das längst oben war, müsste noch einmal hin. Glitzerbrunnen und Sternenteich stehen nur auf der Sternwolke, locken erst dort und sind gespeichert, sobald Jonas einen gefunden hat (`found`). Das zählt also auch rückwirkend und ändert am Spielstand nichts. Wer oben war und keinen der beiden angelaufen hat, zählt noch nicht; ob das im Spiel vorkommt, zeigt der Spieltest (f).
- **Das Steigen als ziehende Farben, nicht als Fahrt im Bild:** „Es steigt sanft, so geschmeidig wie die anderen Fahrten, dann Abblenden in Weiß-Rosa“. Die Tür ist ein Ereignis wie jede Tür (die Figur steht sofort drinnen); eine echte Fahrt nach oben bräuchte eine eigene Fahrt zwischen zwei Welten, die es für keine Tür gibt. Gewählt: ein Abblenden so lang wie der Flug am Schluss der Pyramide (1,4 s), in Weiß und Rosa, die Farben ziehen dabei langsam nach unten, wie Wolken beim Steigen; beim Hinaustreten auf das Wölkchen nach oben. Bei weniger Bewegung harter Schnitt wie überall.
- **Weiß-Rosa an allen Übergängen drinnen:** Treppe, Kuschelwand, Raus- und Mond-Knopf blenden im Wolkenschloss in denselben Farben ab, sonst stünde im hellsten Ort ein warmer Sandton dazwischen. Nur hinein und zu Fuß hinaus (mit dem Wölkchen) dauert es länger.
- **Himmel je Zone statt Helligkeit je Zone:** Garten, Eisgrotte und Glutküche werden Zone für Zone heller (`lift`). Das Wolkenschloss ist überall ganz hell; „Jede Zone liegt höher“ und „Morgenlicht“ zeigt darum der Himmel: unten Morgenrosa, oben klares Blau. Abends rosa-gold bleibt der Abend der Wolkenwelt draußen; drinnen gibt es kein Gold, das keine Aktion ist.
- **Die Kulisse des Schlosses bleibt, wie sie ist:** Schritt b und c nannten das Zusammenfassen der Kulisse und der Dinge am Tor für den Feinschliff, „mit der Zahl vom Tablet“. Diese Zahl gibt es noch nicht, und im Container kostet der Feinschliff nichts; am Tor (Gästezimmer) liegen die Aufrufe bei 61 bis 64, die Bilder dort gleichauf mit dem Hof. Gespart wird darum nicht auf Verdacht: Die Messung auf dem Tablet ([wolkenschloss-messen.md](wolkenschloss-messen.md)) entscheidet, und reicht es dort nicht, ist der nächste Schritt neutral für alle Orte (nur die Zone der Figur zeichnen).
- **Ein Landeton weniger:** `LANDUNG_HZ` hatte drei Töne für zwei Lücken; der dritte (H5) lag außerhalb der Pentatonik. Er fällt weg, die Liste prüft jetzt je Lücke genau einen Ton.
