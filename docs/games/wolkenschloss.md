# Wolkenschloss

Der Geheimort der Wolkenwelt, X5 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“. Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Das Wolkenschloss“ (Skizzen 6a und 6b). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234), der Garten oben ([garten-oben.md](garten-oben.md), X1), die Eisgrotte ([eisgrotte.md](eisgrotte.md), X3) und die Glutküche ([glutkueche.md](glutkueche.md), X4).

**Status:** Schritt a gebaut (Pläne mit Prüfungen), Schritt b gebaut (Gegend, Aufzug-Wölkchen am Rand der Kuschelwolke, die Wolkenwege mit Aussehen, Regeln, Sprung, Pendel-Wölkchen und dem Aufzug-Wölkchen an der Tür, erste Messung), alles hinter dem eigenen Schalter `WOLKENSCHLOSS_LIVE` (aus): Für Jonas ändert sich nichts. Ansehen mit `?entwickler=wolken&innen=1`. Es folgen c (Zonen 2 und 3), d (Zone 4 mit der Geschichte), e (Feinschliff mit zweiter Messung) und f (Spieltest, beim Vater).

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
