# Die Wald-Welt „Der Baumwald“: Plan

Im Repo seit Aufgabe 0 (Tracking #147). **Status: freigeschaltet (Aufgabe 12, 12.12.2026): `WALD_LIVE` ist an. Aufgaben 0–11 gebaut und gemergt (#148–#160). Davor die Rückmeldung des Vaters und seines Sohnes (#161, unten): B1 Riesenbaum neu (gebaut, kein Zoom, flach, breit und grün), B2 Lichterketten (gebaut, bunt rund um den Rand und unter den Ästen), B3 Seilzug und begehbare Krone (gebaut, ein Weidenkorb vor dem Stamm hinauf, oben auf 246 Feldern herumlaufen), B4 Äpfel (gebaut, zehn Nester mit roten und grünen Äpfeln oben auf der Krone, Futter wie Beeren); danach das Freischalten (Aufgabe 12, unten).** Die sechste Welt, vor der Wasserwelt, Wunsch meines Sohnes (er sagt „Baum-Wald“). Entwurf mit Skizzen im Hub-Artefakt, Seite „Wald-Welt öffnen: Specht, Riesenbaum und Eichelgondel“ (`waldwelt.html`). Am 11.12.2026 entschieden: Alle Fragen des Entwurfs gelten nach seiner Empfehlung. Wo der Entwurf von den Entscheidungen unten abweicht, gelten die Entscheidungen. Im Code heißt die Gegend `wald`, die Tor-Geschichte „Wald“ (`NAMES.wald`) bleibt wörtlich, in den neuen Texten heißt die Welt „Der Baumwald“, in Vorlesetexten „Wald“, „Riesenbaum“, „Specht“ und „Eichel-Gondel“.

## Kurz gesagt

*Rund um den Riesenbaum.* Hat das Kind jede Lava-Art getroffen und schläft in irgendeinem Bett, segelt nachts ein goldenes Eichenblatt auf die Bettdecke (stumm). Am Morgen steht neben dem Bett, in dem es aufwacht, der kleine grüne **Traktor mit Anhänger**, in jeder Welt, wie der Glutballon. Der alte Specht sitzt auf dem Kabinendach und klopft einmal „tock-tock-tock“, Glitzi setzt sich vorn auf die Bordwand, das Kind steigt in den Anhänger. Der Traktor fährt durch Gang und Tor hinaus (`wayOut`) und über den Weltpfad bis auf die Baumscheibe vor dem Spechtbaum, ohne Umsteigen. Der Specht klopft das Tor dreimal auf (die gebaute Klopf-Animation `KNOCK`), die drei Rindenbahnen gleiten in den Stamm, einmal singt ein Vogel, und der Traktor tuckert hinein bis zum Waldbett im hohlen Baumfuß.

Dahinter: ein runder Waldkessel mit dem Riesenbaum (seit #161 ein flaches, breites, grünes Blätterdach über dem Hügel; Wurzelbogen, Spechtlöcher) in der Mitte, Ringweg, Tannendickicht als Rand, Bach mit Rindenschiffchen und Biberteich im Osten, acht Tierarten, die **Eichelgondel** als Rundfahrt über die Wipfel und um die Riesenkrone, der Traktor als Pendel zwischen Lichtung und Waldbett. Alles ist ab dem ersten Besuch offen.

## Entscheidungen (11.12.2026, alle nach Empfehlung)

- **Reihenfolge (0):** Erst der Wald, dann die Wasserwelt. Der Otter rückt eins nach hinten; er kommt, wenn die Wald-Leiste voll ist (den Otter gibt es nur in der Doku).
- **Boot (1):** Kein Boot zum Mitfahren. Ein kurzer Bach mit **Rindenschiffchen**, die ohne Kind schwimmen; das Kind läuft nebenher. Das Boot bleibt der Wasserwelt.
- **Rundfahrt (2):** Eichelgondel, niedrig über den Wipfeln und um die Riesenkrone herum, als Schleife wie der Ballon auf fester Runde (seit #168 Aufgabe C2 an einem durchgehenden Seil mit Masten, keine Hängebrücken), drei Runden mit Zahlensteinen.
- **Weg zum Tor (3):** Der Traktor steht morgens am Bett, in jeder Welt, und fährt ohne Umsteigen bis auf die Baumscheibe. **Sonderfall Wolkenbett (3 b):** Über die Regenbogentreppe kommen keine Räder; Glitzi fliegt das Kind kurz zum Fuß der Treppe auf der Lichtung, dort wartet der Traktor.
- **Auslöser (4):** Jede Lava-Art getroffen (die Lavaschwimmer zählen auch vom Topfboot aus, `Vehicle.pass`), dann Schlaf in irgendeinem Bett. Zur Bettzeit kommt der Specht schlafend und klopft erst am nächsten Spieltag.
- **Tiere (5):** acht Arten zu je vier: Rehkitz, Specht (vier junge), Frischling, Biber, Eichelhäher, **Waldkauz-Küken** (braun, erlaubt trotz Schneeeule), Waschbär, Zapfling (Wesen aus dem Stoff der Welt). Der **alte Specht** ist Bote und zählt nie in der Leiste (wie Tok); er bekommt keinen Namen.
- **Rot (6):** Die kleine rote Kappe des Spechts bleibt die einzige rote Ausnahme. Kein Herbstrot in der Riesenkrone, kein Feuer; Beerenbüsche wie überall. **Seit 12.12.2026 (#161) gelockert:** Die bunten Lichterketten am Riesenbaum und die Äpfel auf der Krone dürfen rot sein (Aufgaben B2 und B4); sonst gilt die Regel weiter, die Krone selbst ist grün.
- **Name (7):** „Der Baumwald“.
- **Größe (8):** 3 400 bis 4 000 begehbare Felder, gemessen mit den Bäumen; kein Feld weiter als 80 Schritte vom Bett (sonst `ry 36`).
- **Lichtung (9):** Der Wald reicht nicht weiter in die Lichtung als heute (Herbstbäume und wehende Blätter Richtung Tor).
- **Traktor selbst fahren (10):** erst später, ab 5 Jahren; jetzt fährt er allein.
- **Glitzis Platz auf dem Traktor (11):** vorn auf der Bordwand des Anhängers, neben dem Kind.

### Feste Regeln für jede Aufgabe

- **Alles ab dem ersten Besuch:** keine gestuften Freigaben; Tiere, Orte, Gondel und Traktor sind sofort nutzbar.
- **Glitzi bleibt fester Begleiter:** Er führt zu allem Neuen (`Sight.by`, `torSight`) und hat in jedem Fahrzeug einen sichtbaren Platz: auf dem Traktor vorn auf der Bordwand, in der Eichelgondel oben auf dem Eichelhut (`perch`), wie auf dem Deckelknauf des Topfboots.
- **Fahrten geschmeidig:** Tempo wie Zug und Schlitten (`pace 0,8`), gemeinsame Glättung (`roundPath`, `RideRoute.ease`, `glide-clock`), keine feste Fahrtdauer (`ticks` fängt nur Ausreißer); je Fahrzeug ein Test, der Bilder abtastet (Glätte).
- **Ruhiger Klang:** wenige sanfte Töne aus der Pentatonik, nichts wiederholt sich im Takt; die vollständige Liste steht unten (Aufgabe 11, „Alle Töne der Wald-Welt“, mit dem Code abgeglichen durch einen Test); jede Aufgabe, die einen Ton bringt, trägt ihn dort ein. „Tock“ gehört dem Specht und seit #255 X6e den Lücken im Damm (Hub-Seite: „jede schließt sich mit ‚tock‘“), dort heller und je Lücke ein Ton höher.
- **Keine langen Wege bei Ereignissen:** Das Fahrzeug steht am Bett, niemand läuft über mehrere Welten.
- **Jeder Platz antwortet**, nichts tut weh oder jagt. **Kein Rot und kein Feuer** außer der Spechtkappe, seit #161 auch den Lichterketten am Riesenbaum und den Äpfeln (B2, B4); Feuer gibt es weiter nicht.
- **Eigene Grafik** im Stil der Blöcke 8 × 8, feine Modelle für Bäume, Tiere und Fahrzeuge, in 2D und 3D.
- **Spielstände dürfen verloren gehen** (keine Migration); die Figur wacht immer in einem Bett auf.

### Regel für die Freigabe

Alles entstand hinter `WALD_LIVE` (aus bis Aufgabe 11) und `?entwickler=wald`; mit Aufgabe 12 ist der Schalter an (unten, „Aufgabe 12: Freischalten“). Das Tor im Spechtbaum geht für das Kind erst auf, wenn die Welt spielbar ist. Solange der Schalter aus ist, ändert sich an der Welt des Kindes nichts (Abdruck-Test `mitwachsen-wald-live.test.ts`). Jede Aufgabe kommt als eigene Änderungsanfrage mit „Teil von #147“ auf einem Zweig `feat/147-wald-<n>`; Gate ist die Pipeline auf GitHub (Entscheidung des Vaters vom 05.12.2026, bestätigt am 11.12.2026), lokal nur die schnellen Prüfungen.

## Aufgaben

| Nr. | Aufgabe | Inhalt | Prüfung |
| --- | --- | --- | --- |
| 0 | Schalter, Messung, Budget | `WALD_LIVE` (aus) in `LIVE_IDS`, `liveOn`/`tryLive`, `?entwickler=wald`, `OPENING.wald`; Verschiebung durch `wald` vor `hoehle` über 900 Seeds gemessen; Planzahlen (gebaut, unten) | Abdruck-Test, Messbericht mit Satz zur Welt des Kindes |
| 1 | Gegend, Grundriss und Bäume (**gebaut**; Bett hinter dem Gang vom Vater entschieden: „So lassen“, unten) | `REGIONS.wald` (Kessel, `room`), Riesenbaum-Hügel, Ringweg, Bach mit Trittsteinen und Damm, Teich, Zuhause in `mitwachsen-homes.ts` (Bett ebenerdig im Baumfuß), Baumgruppen als Hüllen aus `TREE_HULL` | 900 Seeds mit Bäumen: begehbar 3 400–4 000, weitester Weg ≤ 80, Bett ≤ 20 hinter dem Gang, Umweg ≤ 1,5 × Luftlinie, Bach berührt weder Rand noch Mitte, Stufen ≤ 1; Wege zu Wolken- und Lava-Bett (unten, „Offen für Aufgabe 1“) |
| 2 | Rand (**gebaut**, unten) | Tannendickicht aus einfachen Quadern, flache Dachplatte, Nebel, Rand-Antwort in `mitwachsen-edge.ts`, Ringweg in eigener heller Farbe | Rand, Boden und Weg in 2D deutlich verschieden, nichts Fremdes sichtbar |
| 3 | Feine Bäume und Leistung (**gebaut**, unten) | Riesenbaum als feines Modell mit Hülle, höchstens etwa 110 feine Bäume, Instanzen, Kronen über Figur, Tieren und Gondel durchsichtig | Bildrate in 2D und 3D, Hüllen-Test, Figur und Tier unter jeder Krone sichtbar |
| 4 | Tiere (**gebaut**, unten) | `src/data/games/mitwachsen-wald.ts`, 8 Arten zu je 4, Lieblingsorte, Töne, Modelle unter `worlds/wald/`; der Eichelhäher füllt den Futtertrog | Dopplung gegen alle Arten-Listen, ein Ton je Treffen (Pentatonik) |
| 5 | Orte (**gebaut**, unten; dazu die Rückmeldung des Vaters zum Riesenbaum) | Wurzelbogen, Rindenschiffchen, Laubhaufen, Klanghölzer, Zahlenpfad 1–5, Beerenhecken, Biberteich; `SIGHT_OF`/`PACK_TYPES`; Wurzeln begehbar, Baum niedriger | kein stummer Platz; Wurzeln rundum begehbar; Wurzeln, Stamm und Krone im Bild der Kamera |
| 6 | Eichelgondel (**gebaut**, unten) | `RideId` `'krone'`, Schleife mit Flughöhe (`flightTop` + 2), `slow` an drei Höhepunkten, `perch` für Glitzi, Zahlensteine, Station am Boden; seit Aufgabe 5 liegt die Krone auf Höhe der Gondel (Hügel plus 2,4 bis 6,4 Blöcke): die Runde bleibt außerhalb ihrer Hülle (mindestens 6,5 Felder von der Mitte des Stamms) | `scripts/measure-ride.ts` (110–140 Felder, mindestens so schnell wie zu Fuß), Glätte, an jedem Höhepunkt in 2D und 3D sichtbar |
| 7 | Traktor (**gebaut**, unten) | `RideId` `'traktor'`: Pendel Lichtungshalt ↔ Waldbett auf dem Boden, Portalstein mit Strohballen, `RIDE_PRELOAD`, Glitzi auf der Bordwand, Specht auf dem Dach, Beerenkorb zum Futtertrog; in engen Kurven langsamer, hin wie zurück | Glätte wie Zug und Schlitten (Bild für Bild, Anhänger und Traktor), keine feste Dauer, Platz neben allen Plattformen und Fahrzeugen |
| 8 | Wetter, Abend, Gute Nacht (**gebaut**, unten) | `kindOf` für `wald` (Sonnenflecken, Blätterwind, Herbstregen), goldenes Abendlicht, Gute Nacht am Waldbett („hu-hu“ des Kauzes), Gondel zur Bettzeit | 10 Minuten Stillstand |
| 9 | Öffnung (**gebaut**, unten) | `OPENING.wald`, `waldWanted`/`spechtWanted`, Nachtblatt, Traktor am Bett (`seatAt`) über `wayOut`, Sonderfall Wolkenbett, „Noch nicht“ an der Baumscheibe (`lacks`), `opens: {key: 'specht', after: 'lava'}`, Ritual mit `KNOCK` bei 3,5 s, `torSight` | aus jedem Bett, Bettzeit (Specht schläft), offene Tore fragen nicht nach Wald-Arten |
| 10 | Texte (**gebaut**, unten) | Geschichte `wald-offen` mit Melodie und Klangstein an der Ankunft, alter Klangstein-Text unverändert, Satz „Gute Nacht, Riesenbaum.“ zum Vorlesen | Text-Test |
| 11 | Doku (**gebaut**, unten) | dieser Plan mit der vollständigen Liste der Töne, Spec, `docs/todo.md`, `lavawelt.md` (Otter nach dem Wald); die Hub-Einträge „reisewege“ und „rundfahrten“ liegen im Artefakt (Hauptsitzung) | Test: die Liste der Töne nennt jeden Ton des Codes |
| 12 | Freischalten (**gebaut**, unten) | `WALD_LIVE = true`; Abdrücke bewusst neu, Bahn-Tests erneut | alle Gates, Spieltest |

**Streichliste, wenn das Budget knapp wird:** zuerst der Zahlenpfad (die Lava-Welt hat schon einen), dann der Blätterwind, dann die Klanghölzer. Tiere, Gondel, Traktor und Bach bleiben.

## Aufgabe 0: Schalter, Messung, Budget (#147, 11.12.2026)

Stand vor Aufgabe 12 (Freischalten, 12.12.2026): Was hier über den Schalter steht, galt, solange `WALD_LIVE` aus war; seitdem ist er an.

### Schalter

- `src/data/games/mitwachsen-live.ts`: `LIVE_IDS` = `wolken`, `lava`, `wald`; `WALD_LIVE` war aus (bis Aufgabe 12, seitdem an). `liveOn('wald')` und `tryLive('wald')` wie bei den anderen Welten; `Region.live` nimmt `'wald'`, `roomOf` fragt `liveOn(r.live)`. Eine Gegend `wald` gibt es noch nicht (Aufgabe 1); eine Gegend hinter `WALD_LIVE` hätte ohne Schalter keinen Platz (Test mit Platzhalter).
- Entwickler-Schalter: `?entwickler=wald` schaltet `WALD_LIVE` nur für diese Seite an (`livesIn` in `mitwachsen-dev.ts`) und speichert nichts, auch ohne Paket. Bis Aufgabe 1 ändert das nichts an der Welt (Test).
- Das Tor im Spechtbaum bleibt `opens: 'never'`, auch mit Schalter, bis Aufgabe 9 den alten Specht als Schlüssel bringt (dann ein Getter hinter `liveOn('wald')`, `after: 'lava'`).

### Auslöser (nur die Liste)

- `OPENING` in `mitwachsen-guide.ts` bekommt `wald: ['wald']`: Für den alten Specht zählen Wolken- und Lava-Arten mit, nur die Wald-Welt nicht. Glitzi (`['wolken', 'lava', 'wald']`) und Pünktchen (`['lava', 'wald']`) fragen nie nach Wald-Arten, auch wenn ihre Arten ab Aufgabe 1 in `REGIONS` stehen. `waldWanted`/`spechtWanted` kommen mit Aufgabe 9.

### Gemessen: was eine Gegend `wald` vor `hoehle` verschiebt

Gemessen über die Seeds 1 bis 900 (Messung, nicht im Repo: je Seed die ganze Welt des Kindes mit Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken- und Lava-Welt, einmal wie heute und einmal mit einer Gegend `wald` vor `hoehle`, Platz `room` 38 × 40 mit Abstand 2 wie im Entwurf; verglichen wurden die Betten, die Gleisfelder rund um Höhlentor und Grotte und die Felder der Lichtung):

| Was | rückt | Anmerkung |
| --- | --- | --- |
| Grotte (Höhlenbett) | 145 von 900 Seeds (16,1 %) | im Median um 44 Felder, am weitesten in Seed 861 (256), 339 (242) und 94 (191); zum Vergleich: die Lava-Welt verschob 141, die Wolkenwelt 119 |
| Weg vom Gang zum Höhlenbett | in allen 145 länger | im Median 21 Schritte mehr (37 → 65); über 80 Schritte in 24 statt 8 dieser Seeds, am längsten Seed 339 (34 → 242), 861 (113 → 179), 94 (103 → 182), 571 (89 → 178) |
| Gleis der Höhlenbahn (Ausbau 2) | 142 von 900 Seeds | nur dort, wo die Grotte rückt (in 365, 394 und 695 rückt sie, das Gleis bleibt); im Median 21,5 Gleisfelder mehr, höchstens 204 |
| Felder der Lichtung (± 70 um die Mitte) | 96 von 900 Seeds | 90 durch das Gleis zum Höhlentor oder den Rand der gerückten Grotte; in 6 (424, 566, 677, 812, 821, 829) steht am Ende des Gangs hinter dem Tor im Spechtbaum eine Klippe statt der Landschaft, wie hinter jedem Tor, dessen Welt Platz, aber noch kein Paket hat (das liegt in jedem Seed so, nur meist weiter draußen; das Tor ist zu) |
| Wolkenwelt (Wolkenbett) | 9 von 900 Seeds (16, 82, 123, 176, 333, 510, 533, 741, 829) | Welten, die neben ihren Gang rücken (`aside`), halten Abstand zu allem, was nach ihnen in `REGIONS` kommt; der Weg vom Gang zum Wolkenbett wird dort 104 bis 187 Schritte lang (vorher 34 bis 69) |
| Lava-Welt (Kachelofen-Bett) | 8 von 900 Seeds (140, 155, 341, 588, 590, 666, 761, 877) | ebenso `aside`; der Weg vom Gang zum Bett wird 37 bis 169 Schritte lang (vorher 19 bis 64) |
| Eis-Welt, Lichtungsbett | 0 | |

Varianten: Mit `aside: 5` für den Wald selbst rückt die Grotte in 158 Seeds (Wolken und Lava wie oben), mit `ry 36` (Ausweg aus dem Entwurf) in 144, die Lava-Welt in 7 statt 8. Die Größe des Waldes ändert an der Verschiebung also wenig.

**Die Welt des Kindes:** Eine typische bestehende Welt ist nicht betroffen: In gut vier von fünf Welten (739 von 900 Seeds, auch in den Seeds 1 und 42 der Tests) bleiben Betten, Grotte, Gleis und Lichtung, wie sie sind, nur hinter dem geschlossenen Tor im Spechtbaum steht dann eine Klippe; in jeder sechsten Welt rücken Grotte und Gleis, in 17 von 900 die Wolken- oder die Lava-Welt. Ob Jonas' Welt dazugehört, zeigt ihr Welt-Code im Menü (7 Zeichen, der Seed in Basis 36): Mit ihm lässt sich das vor dem Spieltest genau prüfen.

Die Verschiebung kommt erst mit Aufgabe 1 (Gegend in `REGIONS`) und wirkt für das Kind erst mit dem Freischalten (Aufgabe 12; hinter `WALD_LIVE` fehlt der Platz in der Hüllenrechnung). Dann laufen die Tests der Bahn, der Wege und des Hau-rucks erneut, und die Abdrücke von `mitwachsen-wolken-live.test.ts`, `mitwachsen-lava-live.test.ts` und `mitwachsen-wald-live.test.ts` werden bewusst neu gesetzt. Spielstände dürfen verloren gehen; die Figur wacht immer in einem Bett auf.

**Offen für Aufgabe 1:** Die langen Wege in den 17 Seeds, in denen Wolken- oder Lava-Welt neben ihren Gang rücken (bis 187 Schritte vom Gang zum Bett), widersprechen „kein Feld weiter als 80 Schritte“ und „keine langen Wege“. Aufgabe 1 misst sie mit der echten Gegend erneut und hält sie kurz, etwa indem der Wald selbst neben seinen Gang rückt (`aside`) statt der früheren Welten oder sie ihn nur gerade hinter seinem Gang meiden. Ebenso die Grotte (über 80 Schritte in 24 statt 8 Seeds), wie schon bei der Lava-Welt (Seeds 186, 657, 418).

### Planzahlen (Budget)

Gemessen von der Pipeline auf `main` (a804d22, Job „Build und fertige Seite prüfen“ vom 11.12.2026; KB wie in der Ausgabe der Gates):

| Grenze | gemessen | Grenze | Luft |
| --- | --- | --- | --- |
| Kern (Spielseite, 3D erst bei Bedarf) | 228,9 KB | 249,9 KB | 8,4 % |
| Welt-Paket Lava (zum Vergleich, eine ganze Welt) | 134,3 KB | 134,8 KB | 0,4 % |
| Welt-Paket Fahrzeuge | 12,3 KB | 12,8 KB | 3,9 % |
| Vorab gespeichert ohne Three.js (`PRECACHE_BUDGET`) | 1 054,3 KiB | 1 099,2 KiB | 4,1 % |

Geplant, jeweils erst in der Aufgabe, die es braucht (Regel „Grenzen mit Luft statt Tretmühle“: angehoben wird erst unter 3 % Luft, dann auf gemessen + 10 %, mit dem Grund in der Commit-Nachricht):

- **Welt-Paket Wald** (`welt-wald` samt `welt-wald-3d`): neue Zeile in `scripts/verify-bundles.ts` mit Aufgabe 1, Startgrenze gemessen + 10 %. Erwartet 100–130 KB für die ganze Welt (Lava heute 134,3 KB); Bäume aus `mitwachsen-tree-look.ts` und `mitwachsen-gate-flora.ts` wiederverwenden, keine eigenen Texturen, sonst die Streichliste.
- **Vorab gespeichert:** Das Paket bringt etwa 100–120 KiB eigene Dateien (Lava heute 124,2 KiB samt 3D), am Ende also etwa 1 155–1 175 KiB. Das reißt die Grenze von 1 099,2 KiB sicher: anheben, sobald unter 3 % Luft bleiben (ab etwa 1 066 KiB, voraussichtlich mit Aufgabe 1 oder 2), auf gemessen + 10 %; am Ende erwartet um 1 270–1 300 KiB, in mehreren Schritten.
- **Kern:** dazu kommen `wald` in `REGIONS`/`HOMES`/`LOADERS`/`PackId`, Rand-Antwort, Licht, Auslöser, „Noch nicht“ und die Fahrarten von Traktor und Gondel, geschätzt 3–5 KB über die Aufgaben 1, 6, 7 und 9; bei 8,4 % Luft voraussichtlich ohne Anhebung.
- **Fahrzeuge:** Traktor (Pendel wie Zug, Schlitten, Ballon) und Eichelgondel (Schleife wie der Ballon auf fester Runde) brauchen in der Engine voraussichtlich nichts Neues; mit 3,9 % Luft kann eine kleine Erweiterung die Grenze der Fahrzeuge reißen, das misst Aufgabe 6.

Keine Grenze ändert sich in Aufgabe 0: Der Schalter und die Liste kosten im Kern nur wenige Bytes, das Paket kommt erst mit Aufgabe 1.

### Tests

`mitwachsen-wald-live.test.ts` (Schalter, Tor bleibt zu, Platzhalter-Gegend ohne Platz, `OPENING`, Abdrücke ohne Schalter: Seeds 1, 42, 48, 123 mit Eis-Welt und Grotte, 7 ohne Pakete, 1 mit Lava-Welt, dazu die ganze Welt des Kindes mit ganz gebautem Gleis in den Seeds 7 und 339 (Grotte und Gleis rücken mit dem Wald), 16 (Wolkenwelt rückt) und 588 (Lava-Welt rückt); der Blick hinein ändert bis Aufgabe 1 nichts), `mitwachsen-dev.test.ts` (`?entwickler=wald`), `mitwachsen-lava-live.test.ts` (`LIVE_IDS`).

## Aufgabe 1: Gegend, Grundriss und Bäume (#147, 11.12.2026)

Gebaut hinter `WALD_LIVE` (damals aus, Stand vor Aufgabe 12); zu sehen war sie mit `?entwickler=wald` (holt das Paket, die Figur wacht im Waldbett auf, gespeichert wird nichts). Das Tor im Spechtbaum bleibt zu.

### Gegend und Lage

- Gegend `wald` in `REGION_IDS`/`REGIONS` vor `hoehle`, `room` 38 × 39 mit Abstand 2 (`WALD_ROOM`: Fläche 35 × 36, Tannendickicht 3). Der Entwurf nannte 80 × 84 Felder samt Rand; gebaut ist sein Ausweg `ry 36`, sonst lägen die hinteren Ecken über 80 Schritte vom Bett.
- Lage wie Wolken- und Lava-Welt: gerade hinter dem Gang (`straightCentre`) oder, wäre der Weg dort länger als 4 Felder (`asideFrom: 4`) oder läge der Wald dort auf der Grotte (unten), neben dem Gang (`aside: 4`, `Gang.aside`).
- **Der Wald weicht selbst aus** (`Region.yields`, neu): Frühere Welten, die neben ihren Gang rücken, meiden sein Land nicht mehr (`takenAfter`), und spätere Welten werden für ihre Suche so reserviert, als gäbe es ihn nicht (`roomOf` ohne `moved`). Er selbst meidet deren Land und rückt neben seinen Gang. Gemessen über Seeds 1–900 mit der ganzen Welt des Kindes (alle Pakete, ganz gebautes Gleis): **Wolken- und Lava-Welt liegen in allen 900 Seeds genau dort, wo sie ohne den Wald liegen** (in Aufgabe 0 rückten sie in 17 Seeds, bis 187 Schritte vom Gang zum Bett). Damit ist der erste Teil von „Offen für Aufgabe 1“ gelöst.
- **Auch die Grotte bleibt, wo sie ohne den Wald liegt** (Prüfung vom 11.12.2026): Für den Wald liegen die späteren Welten genau, wie sie ohne ihn liegen (`takenAfter` mit dem Land der gerückten früheren Welten). Läge er gerade hinter seinem Gang auf dieser Grotte (samt Steg und Abstand, `plainFree`), rückt er neben den Gang, auch wenn der gerade Weg kurz wäre (`asideOf` mit `yields`, gesucht bis 120 Felder Steg); sein Steg hält dabei Abstand wie sein Land (`stegFree`). Liegt er so fern der Grotte (`yieldsClear`), sucht die Grotte ihren Platz, als gäbe es ihn nicht; so bleibt auch ihre Bucht gleich, die sich nach dem freien Platz ringsum richtet. Rückt er, gehört die Lage gerade hinter seinem Gang nicht mehr zu seinem Land (`landOf`). Gemessen über Seeds 1–900: Die Grotte rückt nur noch in **11 Seeds** statt 157 (861, 94, 571, 592, 310, 722, 178, 495, 450, 356, 777): Dort findet der Wald neben dem Gang keinen Platz. Über 80 Schritte vom Ende des Gangs liegt das Höhlenbett mit dem Wald nur, wo es schon ohne ihn darüber lag (861: 114 → 180, 94: 104 → 183, 571: 90 → 179, 592: 90 → 104, 310: 88 → 93, 722: 88 → 91); in den anderen fünf bleibt es unter 80 (bis 66). Entschieden vom Vater am 11.12.2026 („So lassen“, #147): Diese 11 Seeds bleiben, wie sie sind (`GROTTE_MOVES` in `mitwachsen-wald-lage.test.ts`).
- **Preis dafür:** Der Wald rückt jetzt in 508 statt 376 von 900 Seeds neben seinen Gang; das Waldbett liegt dann weiter hinter dem Gang (unten, „Bett hinter dem Gang“).

### Grundriss (`waldPlan`, unabhängig vom Seed)

Alle Lagen [quer, vom Riesenbaum weg], das Tor im Süden (`WALD` in `src/data/games/worlds/wald/mitwachsen-wald.ts`).

- **Fläche:** Ellipse 35 × 36 um den Riesenbaum, die beiden hinteren Ecken abgeschnitten (|quer| + Norden ≤ 44). Ringsum 3 Felder **Tannendickicht** (`dickicht`, fest, Gegend `border`; in Aufgabe 1 ein Platzhalter, seit Aufgabe 2 ausgebaut, unten).
- **Riesenbaum:** Stamm 6 × 6 (`riesenstamm`, fest, 5 Blöcke hohe Rinde; die Krone seit Aufgabe 3, unten) auf einem flachen **Hügel** (Halbmesser 10, eine Stufe). Vier kurze Wurzeln schräg (`wurzel`, fest), die große Wurzel nach Westen mit dem **Wurzelbogen** (`wurzelbogen`, drei Felder begehbar, darüber ein Bogen aus Rinde). **Station der Eichelgondel** am Südfuß (0, −8), 3 × 3 frei und eben auf dem Hügel.
- **Ringweg:** Halbmesser 20, drei Felder breit, Boden `path` (Laub und Sand wie der Waldweg vor dem Tor). Ein **Waldweg** führt von der Mündung an der Wiese des Betts vorbei an den Ring.
- **Waldbett im hohlen Baumfuß** (−3, −29), ebenerdig, so nah an der Mündung, wie der Kreis des Zuhauses (Halbmesser 6,5) in der Fläche bleibt. Die Höhlung liegt immer im Norden des Betts (`HOMES.wald` liegt im Raster der Karte); liegt der Wald im Süden seines Tors, wäre sie zwischen Mündung und Bett, und man ginge 4 Schritte um sie herum. Dann steht das Bett links gleich an der Mündung (`WALD.bedTurned`, (−6, −31), `bedSpot`): Die Rinde der Höhlung lehnt am Dickicht, rechts daneben kommt der Waldweg an, die Wiese bleibt auf dem Waldboden (nie auf Dickicht oder Waldweg). Ausstattung: Wiese (Halbmesser 6), Futtertrog und Wassertrog aus Holz wie auf der Lichtung, hinter dem Bett die Höhlung des Baums als Unterstand (`HOMES.wald`: 7 × 3 Felder `roof`, vorn offen), Rückwand und Seiten aus Rinde (`baumfuss`, Mitte der Rückwand `shelterStem`). Alles auf einem Boden; Baumhaus, Laterne und Blätterdecke zeichnet Aufgabe 3 (gebaut, unten).
- **Bach:** von der Quelle am **Moosfelsen** (23, 15) nach Süden bis in den **Biberteich** (Ellipse 4,2 × 3,6 um (25, −11)), etwa 22 Felder lang, eine Stufe tiefer, nie begehbar. Ganz im Osten außerhalb des Rings: Er berührt weder Rand (mindestens zwei Felder Boden) noch Mitte; um Quelle und Teich herum ist Boden. Hinüber über die **Trittsteine** (Reihe 5, `trittstein`) und den **Biberdamm** gleich vor dem Teich (Reihe −6, `biberdamm`, Äste).
- **Gegenden:** Blätterlichtung links (offen, ohne Baum), Eichenhain links hinten, Kauzbaum hinten (eine alte Eiche), Tannenecke rechts hinten (die größte Tanne in ihrer Mitte).
- **Bäume:** 94 feine Bäume (`tree`: Eiche, Birke, Tanne, Herbstbaum, nie der rote) in 28 Gruppen an den Orten (`WALD.groves`), fest gesetzt. Jeder steht auf Waldboden, mindestens zwei Felder vom Weg, alle acht Nachbarn frei (kein Durchgang zu, keine Sackgasse); keine Hülle (`TREE_HULL`) reicht über den Weg.

### Gemessen

| Prüfung (Entwurf) | gemessen |
| --- | --- |
| begehbar 3 400–4 000 Felder, mit den Bäumen | 3 522 |
| kein Feld weiter als 80 Schritte vom Bett | 77 (ganz hinten am Kauzbaum) |
| Bett hinter der Mündung | 8 Schritte im Grundriss (an der Mündung 9), 9 in der Welt, liegt die Höhlung zur Mündung hin 10 (vorher bis 13) |
| kein Feld weiter als 80 Schritte vom Bett an der Mündung (`bedTurned`) | 80 |
| Umweg ≤ 1,5 × Luftlinie (Schritte über Eck) | vom Bett zu jedem Feld außerhalb des Hügels höchstens 1,50 (gleich hinter dem Stamm), von Ort zu Ort höchstens 1,33 |
| Bach berührt weder Rand noch Mitte | ja; 101 Felder Wasser samt Trittsteinen und Damm |
| Stufen ≤ 1 | ja (Hügel eine Stufe, Wasser eine tiefer) |
| keine Sackgasse | ja |
| Bett ≤ 20 hinter dem Gang | nur gerade hinter dem Gang erfüllt (so entschieden vom Vater, 11.12.2026), in 425 von 900 Seeds; gerade hinter dem Gang (392 Seeds) 15–20, im Median 16, außer 10 Seeds weiter draußen (21–148); neben dem Gang (508 Seeds) 13–171, im Median 38, nur 43 davon höchstens 20 |

**Bett hinter dem Gang (entschieden vom Vater am 11.12.2026: „So lassen“, #147):** Liegt der Wald gerade hinter seinem Gang, hält er die 20 Schritte (Test). Liegt er daneben, ist es nicht zu schaffen: Der Weg folgt dem Steg geradeaus und quer bis vor die Mündung, er ist so lang wie die kürzeste Lage neben dem Gang plus etwa 12 Schritte, und die kürzeste Lage richtet sich nach dem, was schon dort liegt (Felsring, andere Gänge und Welten). Eine Mündung zur Seite statt nach vorn bringt nichts (gezählt über Eck gleich weit); kürzer ginge es nur mit einer Mündung an der vorderen Ecke und dem Bett dort, etwa 14 Schritte weniger, das hieße einen zweiten Grundriss. Dass die Grotte bleibt, wo sie ist (oben), schiebt den Wald öfter neben den Gang: ohne das läge das Bett in 532 statt 425 Seeds höchstens 20 Schritte hinter dem Gang (neben dem Gang in 376 Seeds, im Median 36; gemessen), dafür rückte die Grotte in 157 Seeds. Entschieden: Es bleibt so. Die 20 Schritte gelten nur, wo der Wald gerade hinter seinem Gang liegt; neben dem Gang ist der Weg länger (im Median 38, 13–171), und das ist angenommen, weil für das Kind vor allem die Öffnung zählt: Dort fährt der Traktor bis ans Waldbett (Aufgabe 9), und später pendelt er (Aufgabe 7). Die gemessenen Grenzen sind damit die angenommenen (`FAR`, `ASIDE` 80 in `mitwachsen-wald-weg.test.ts`); die Grotte rückt nur in den 11 Seeds aus `GROTTE_MOVES`, auch das bleibt so.

### Budget

Neues Welt-Paket Wald (`welt-wald` samt `welt-wald-3d`): gemessen 9,8 KB, Startgrenze 10,8 KB (gemessen + 10 %, neue Zeile in `scripts/verify-bundles.ts`). Vorab gespeichert ohne Three.js 1 065,3 KiB von 1 099,2 KiB (3,1 % Luft): nicht angehoben; das kommt voraussichtlich mit Aufgabe 2 oder 3.

### Tests

`worlds/wald/mitwachsen-wald-plan.test.ts` (Grundriss einmal, schnell: Platz, Größe, Wege, Umweg, Stufen, Riesenbaum, Station, Ringweg, Gegenden, Zuhause, Bach, Bäume und Hüllen), `worlds/wald/mitwachsen-wald.test.ts` (gebaute Welt, Seeds 1–20 im tiefen Lauf: Grundriss steht so, Wasser nie begehbar, alles erreichbar, Zuhause im Baumfuß, Waldweg mit Dickicht, Wohnplätze; Paket, Entwickler-Schalter, Dinge in 2D und 3D gleich, nie rot), `mitwachsen-wald-weg.test.ts` (Weg vom Gang zum Bett, im tiefen Lauf über alle Seeds 1–900, gebaut nur die Wald-Welt samt Waldweg, `kesselBuild`; an den üblichen Seeds derselbe Weg wie in der ganzen Welt), `mitwachsen-wald-lage.test.ts` (Wolken- und Lava-Welt liegen mit und ohne Wald gleich, dazu die 17 Seeds aus Aufgabe 0; die Grotte über alle Seeds 1–900, außer `GROTTE_MOVES`, dort ihr Weg vom Gang ins Bett), `worlds/wald/mitwachsen-wald.test.ts` auch: Farben der Karte (`mapColor`: Dickicht dunkelgrün, Riesenbaum, Wurzeln und Baumfuß in Rinde), `mitwachsen-welten-lage.test.ts` (mit dem Wald: keine zwei Welten teilen ein Feld, Seeds 1–900 im tiefen Lauf), `mitwachsen-wald-live.test.ts` (ohne Schalter derselbe Abdruck, auch mit dem Paket; mit Blick hinein baut es den Wald), Browser-Test „Spiel: Welt wald wird gezeichnet, ohne Fehler“ (2D und 3D).

## Aufgabe 2: Rand (#147, 11.12.2026)

Zweig `feat/147-wald-2` (auf Aufgabe 1 gestapelt, bis sie gemergt ist). Entwurf D „Rand: das Tannendickicht“ und „Ringweg“, Abschnitt H (Ton), Abschnitt I Zeile 2.

### Tannendickicht

- **Einfache Quader** statt feiner Bäume (`worlds/wald/mitwachsen-wald-rand-look.ts`, `thicketDeco`, in 2D und 3D dieselben; die 3D-Ansicht fasst sie je Stück in ein Gitter wie alle Dinge). Das Dickicht fragt die Welt nach seinen offenen Seiten (`openOf`: Felder daneben, auf denen man steht).
- **Tief im Dickicht** ein dunkler Block bis unter die **flache Dachplatte** (`ROOF_H` 2,2 plus `ROOF_D` 0,25 Blöcke über dem Boden, überall gleich hoch): ein Quader je Feld, von oben nur das dunkle Dach (`WALD_COLORS.roof`).
- **Vorderste Reihe** (eine Seite oder Ecke zur Welt): eine fast schwarze **Tanne in Stufen** (`WALD_COLORS.fir`, Muster `nadel`) auf dunklen Nadeln, je Feld fest etwas anders hoch und versetzt; ihre Spitze ragt knapp über die Platte (eine Reihe Tannenspitzen vor dem flachen Dach, höchstens 0,8 Blöcke darüber, nichts Hohes vor der Figur). An jeder offenen Seite ein helles **Moospolster** am Fuß (`mossSeam`), auf gut der Hälfte dieser Seiten ein **Nebelschleier** davor (helles Band auf halber Höhe, je Feld anders lang und hoch: Schwaden statt einer Linie).
- **3D:** die Luft der Wald-Welt (`WALD_AIR`: Himmel `#d4e9ea`, Nebel `#d6e3d2`), so verschwimmt das Dickicht nach hinten im Waldnebel statt im Blau der Lichtung.
- **Nichts Fremdes:** `wald` steht in `WALLED` (`mitwachsen-fog.ts`) wie die Lava-Welt: In der Wald-Welt deckt die Figur nur ihre Felder auf, Landschaft und Nachbarwelten hinter dem Dickicht bleiben im Nebel.
- **Gemessen** (Seed 1): 846 Felder Dickicht samt dem am Waldweg, 291 davon vorn zur Wald-Welt hin (auch schräg), 2 462 Quader (der Platzhalter hatte 3 je Feld, also 2 538). Vorn zählt nur, wer zu einem Feld der Wald-Welt zeigt, auf dem man steht (`openOf` fragt `realm`): Die äußere Reihe zur Landschaft draußen bleibt tiefes Dach ohne Tanne, Moos und Nebel (vorher 450 vorn und 3 339 Quader). Die Bildrate auf dem Gerät des Kindes misst Aufgabe 3 mit den feinen Bäumen.

### Ringweg

- Eigene helle Farbe aus **Laub und Sand** (`WALD_RING` im Kern, `mitwachsen-ground-2d.ts`; Seite `#9c7f52`, oben `#e8d6a2`): Die Felder des Rings tragen `Cell.trail` (`ringAt`), 2D-Ansicht, 3D-Ansicht (`ringOf`) und Karte zeichnen sie so; der Waldweg der Ankunft bleibt braun wie jeder Weg. Auf gut jedem dritten Feld liegt ein **Blatt** in Gold oder Ocker (`leafDot`, nie Rot), in 2D und 3D an derselben Stelle.
- **Deutlich verschieden in 2D** (relative Luminanz wie WCAG): Dachplatte, Tannen und Nadeln gegen Waldboden, Waldweg und Ringweg 3,27 bis 9,39 : 1 (verlangt 3 : 1); jedes Feld des Rands von oben zu mindestens 70 % dunkel, auch vorn mit allen Seiten offen. Der Ringweg ist heller als Waldboden und Waldweg (1,6 : 1, verlangt 1,5 : 1) und im Farbton weit weg (über 60 im RGB). Auf der Karte vier Farben. Im Browser gemessen: Tanne gegen Waldboden 2,6 : 1 in 2D und 7,0 : 1 in 3D (verlangt 2 : 1), Ringweg gegen Waldboden 205 und 129 auseinander (verlangt 40).

### Antwort am Rand

- Das Tannendickicht ist ein Rand der Art `wald` (`edgeOf` in `mitwachsen-edge.ts`). Läuft die Figur dagegen, bleibt sie stehen; es klingt der **gebaute weiche Rand-Ton** (G3 und D3, `sfx.edge`), höchstens alle 1,5 s, kein eigenes „dong“, nie ein Fehlerton. Oben am Dickicht fallen **zwei Blätter** (Gold und Moosgrün, `leafFall` in `mitwachsen-glyphs.ts`): langsam und gleichmäßig ohne Schwerkraft, sacht pendelnd, nach gut einer Sekunde verblasst; bei reduzierter Bewegung erscheinen sie still und verblassen.
- **Töne dieser Aufgabe:** kein neuer Ton; nur der gebaute Rand-Ton (Liste im Entwurf, Abschnitt H: „Rand (Tannendickicht): gebauter weicher Rand-Ton G3, höchstens alle 1,5 s“). Ein eigenes Rascheln gibt es nicht.

### Budget

Gemessen nach dem Build: Welt-Paket Wald 11,8 KB (12 122 Bytes) über der Grenze 10,8 KB, nach der Regel auf gemessen + 10 % = 13,0 KB. Vorab gespeichert ohne Three.js 1 069,4 KiB von 1 099,2 KiB (2,7 % Luft, unter 3 %), nach der Regel auf 1 176,3 KiB. Übrige Grenzen unverändert (Spiel 231,3 KB von 249,9 KB, 3D-Ansicht 99,3 KB von 105,1 KB, Fahrzeuge 12,3 KB von 12,8 KB).

### Tests

`worlds/wald/mitwachsen-wald-rand.test.ts` (Dickicht: tief ein Quader, flache Platte, Tannenspitzen knapp darüber, Moos an jeder offenen Seite, Nebel in Schwaden, alles im Feld, nichts leuchtet, nie rot; 2D-Kontraste von Rand, Waldboden, Waldweg und Ringweg; Karte; Ringweg mit Blättern in 2D und 3D; 3D-Teil und Luft; in der gebauten Welt Seed 1: offene Seiten, Moos, Zahl der Quader, nichts Fremdes aufgedeckt; Antwort am Rand im Spiel, höchstens alle 1,5 s; fallende Blätter), `mitwachsen-fog.test.ts` (`WALLED`), `worlds/wald/mitwachsen-wald.test.ts` (Karte: Rand wie die Dachplatte), Browser-Test „Spiel: Rand der Wald-Welt sichtbar und freundlich, ohne Fehler“ (2D und 3D: Tanne dunkler als der Waldboden, Ringweg heller, gegen das Dickicht bleibt die Figur stehen).

## Aufgabe 3: Feine Bäume und Leistung (#147, 11.12.2026)

Zweig `feat/147-wald-3` (auf `main` mit Aufgabe 2). Entwurf D „Bäume als Hauptdarsteller, aber nichts wird verdeckt“ und „Waldbett unter dem Baumhaus“, Abschnitt I Zeile 3.

### Riesenbaum

- **Krone als feines Modell** (`crownBoxes` in `worlds/wald/mitwachsen-wald-baum-look.ts`, Maße `WALD.tree.crown`): hoch und schmal, filigran aus **Büscheln** statt voller Platten. Ein goldener Kern als eine Säule auf dem Stamm (nicht zwei Kerne übereinander, siehe Leistung), unten vier Büschel an den Seiten und vier kleinere an den Ecken (Orange), darüber zwei Stufen nach oben schmaler (Gold, hell), die Spitze und sechs Lichtblätter vorn; vier Äste kommen aus den Seiten des Stamms. Zwischen den Büscheln fällt Licht auf Hügel und Stamm. 30 Quader, Teile stoßen aneinander (Test). Farben `WALD_COLORS.gold` und `.orange` (Bernstein): nur Gold und Orange, kein Herbstrot (Rot nie 60 über Grün).
- **Hülle** `RIESEN_HULL`: höchstens 6 Felder von der Mitte des Stamms, 5 bis 11,5 Blöcke über dem Hügel. Samt Stamm höher (11,5) als breit (10,8). **Seit Aufgabe 5 niedriger** (Rückmeldung des Vaters): Stamm 2,4, Krone 2,4 bis 6,4 Blöcke, vorn zurückgesetzt, Spechtlöcher alle vorn auf 0,8 Blöcken, Wurzeln begehbar (unten, Aufgabe 5). Die Hülle liegt ganz über dem Hügel, nie über Ringweg, Station der Eichelgondel (sie bleibt unter freiem Himmel) oder einem anderen Baum.
- **Spechtlöcher** (`HOLES`, `WALD.tree.holes` 4, auf `holeAt` 3,4 Blöcken): zwei vorn, je eins links und rechts am Stamm, dunkles Loch mit hellem Holzrand als Plättchen vor der Rinde. Die jungen Spechte setzt Aufgabe 4 hinein.
- Der **Stamm** über seiner dunklen Fuge ist wie das Laub `see`: Steht ein Körper dahinter, wird er durchsichtig (unten).

### Hohler Baum am Waldbett

- Auf den Wänden aus Rinde eine grüne **Krone** in zwei Stufen über der Höhlung, darin das **Baumhaus** aus Holz mit Dach aus Rinde und leuchtendem Fenster (`#fff2a8`), vorn über dem Bett an einer Schnur die kleine **Laterne** (`#fff2a8`) (`homeTreeBoxes`, Hülle `HOME_HULL`, alles über 1,5 Blöcken, über dem Kopf der Figur). Solange die Figur zu Hause ist, ist die Krone durchscheinend wie die Dächer der anderen Zuhause (`openRoof`), in 2D wie in 3D nur im Kreis des offenen Dachs (`roofAlpha` in `mitwachsen-crowns.ts`, in 3D `mwRoof`): Die Krone des Riesenbaums bleibt dabei ganz (Test).
- **Blätterdecke** auf dem Bett: Rahmen aus Rinde, Decke in Gold (`WALD_BED`, `bedFrame` in 2D und 3D; Betten anderer Welten bleiben, wie sie sind).

### Höchstens 110 feine Bäume

`WALD.fineMax` 110: 94 Bäume in Gruppen, der Riesenbaum und der hohle Baum am Bett, zusammen 96 (Test). Das Tannendickicht zählt nicht, es sind einfache Quader.

### Kronen über Figur, Tieren und Fahrzeugen durchsichtig

Nur in der Wald-Welt (`View2D.crowns`, `View3D.crowns` ihres Pakets); auf der Lichtung und in den anderen Welten bleibt alles, wie es war. Rein und für beide Ansichten: `src/scripts/games/mitwachsen-crowns.ts`.

- **2D:** Welche Körper Laub (`see`) verdeckt, rechnet `covers` im Bild: Laub, das nach einem Körper gezeichnet wird (eine Reihe weiter vorn) und im Bild über ihm liegt. Ein Baum, dessen Krone einen Körper verdeckt, wird Quader für Quader gezeichnet, sein Laub mit Deckkraft 0,4 (`CROWN_SEE`); Krone und Baumhaus werden als Ganzes durchscheinend. Was so unter Laub lag, kommt am Ende des Bilds noch einmal mit 0,6 obenauf (`CROWN_GHOST`; die Figur sonst wie überall mit 0,35): Mehrere Lagen durchscheinender Rinde und Krone ließen sonst zu wenig übrig. Gilt für die Figur, Tiere außerhalb des Nebels und Fahrzeuge am Boden (in der Luft zeichnet 2D sie ohnehin zuletzt).
- **3D:** Der Durchblick des Shaders (Bildpunkte im 2 × 2-Muster weglassen, nah an der Sichtlinie Kamera → Ziel) gilt außer für die Figur für bis zu vier Tiere und Fahrzeuge im Umkreis von 14 Feldern (`seeTargets`, Uniform `mwMore`, `mwMoreN`; ohne sie kostet es einen Vergleich je Bildpunkt). Gibt es dort mehr Körper, kommen zuerst die, vor denen Laub liegt: Die Sichtlinie der Kamera geht durch die Hülle einer Krone (`crossesCrown`, abgetastet alle 0,4 Blöcke; Bäume des Kerns `treeCrownAt` mit `TREE_HULL`, Riesenbaum samt Stamm und hohler Baum `View3D.canopy` = `waldCanopy`), je die nächsten; freie Plätze bekommen die nächsten übrigen. So bleibt ein Tier unter einer Krone sichtbar, auch wenn mit Aufgabe 4 (acht Arten, die jungen Spechte im Stamm, Glitzi, Fahrzeuge) meist mehr als vier Körper nah sind (Test an jedem Baum mit fünf freien Körpern näher an der Kamera). Bei Tieren beginnt er schon 0,35 Blöcke vor dem Ziel (`SEE.nearMore`; bei der Figur 0,8 wie bisher): Ein Tier steht auch dicht hinter einer Tanne, deren untere Zweige über sein Feld reichen.
- **Zwei Ebenen** (seit #168 Aufgabe C1, unten): Steht die Figur oben auf der Krone, bleibt die Krone unter ihr ganz, und wer oben steht, macht sie nie durchsichtig (`levelSeen`, `wideSeen`, `levelTargets`).
- **Große Dinge über mehrere Reihen** (`View2D.wide`): Krone und Baumhaus gehören je einem Feld (vorn links am Stamm, Mitte der Rückwand des Baumfußes, `waldAnchors`). 2D zeichnet sie als Ganzes und sortiert in der Reihe ihrer Vorderkante, auch wenn ihr Feld neben oder unter dem Bild liegt, als ein Bild aus dem Bild-Cache; 3D baut sie in das Stück ihres Felds. **Nebel:** In 2D erscheint ein großes Ding, sobald irgendein Feld unter ihm bekannt ist (`footprint`, nicht nur sein Anker): Kommt das Kind von Norden oder Osten, steht die Krone schon über ihm, wie in 3D, wo der Nebel sie je Bildpunkt über den bekannten Feldern zeigt. Als Wegmarke über dem Nebel (wie die `landmark`-Fahrzeuge) ist die Krone nicht gebaut: In 3D müsste sie dafür aus der Nebelmaske des Stücks heraus; ob man sie „aus jeder Ecke“ schon vor dem Entdecken sieht (Entwurf D), entscheidet der Vater (Offen).

### Instanzen und Leistung

- **Instanzen:** In 3D fasst jedes Stück alle feinen Dinge in wenige Gitter, ein Zeichenaufruf je Material (gemessen 72 bis 79 Aufrufe im dichtesten Baumstück); ein `InstancedMesh` je Baumart brächte keinen Aufruf weniger und ist darum nicht gebaut. In 2D ist jeder Baum ein Bild aus dem Bild-Cache, Krone und Baumhaus je eins.
- **Gemessen** (Messung nicht im Repo: Tablet-Fenster 1180 × 820 mit doppelter Pixeldichte, Chromium ohne Grafikkarte, also Software-WebGL in 3D, Seed 1, echte Uhr, je 6 s, Stand von Aufgabe 2, erster Stand dieser Aufgabe und Stand nach dem Review im selben Lauf nacheinander; mittlere Zeit je Bild):

| Ort | 2D vorher | 2D nachher | 3D vorher | 3D erster Stand | 3D nach dem Review |
| --- | --- | --- | --- | --- | --- |
| Figur gleich hinter dem Stamm, unter der Krone | 38,5–39,6 ms | 39,7–40,4 ms | 225–237 ms | 452–483 ms | 425–445 ms |
| dichtestes Baumstück (16 Bäume im Umkreis 6), stehen | 31,1–32,1 ms | 31,6–32,6 ms | 182–190 ms | 179–196 ms | 186–191 ms |
| dasselbe, gehen | 33,4–34,7 ms | 34,0–35,2 ms | 195–201 ms | 187–205 ms | 194–199 ms |
| am Waldbett | 29,0–30,0 ms | 29,8–30,5 ms | 87–92 ms | 102–110 ms | 103–109 ms |

  Rechenzeit in `render` (3D, ohne Rastern) 0,5 bis 0,9 ms vorher wie nachher; Dreiecke am Stamm 53 800 → 54 700, am Bett 64 300 → 64 800, Aufrufe am Bett 64 → 66.
- **Woran es liegt: Füllrate, nicht Dreiecke.** Hinter dem Stamm schaut die Kamera nah von oben durch die ganze Krone, die Büschel füllen fast das Bild, und jeder Bildpunkt wird für jede Lage übereinander (Stufen auf derselben Achse, Stamm, Hügel) einmal gerechnet. Der Shader des Laubs enthält `discard` (Durchblick), damit fällt der frühe Tiefentest weg. Genau das ist auf Tablets der schwache Teil. Versuche (nur 3D hinter dem Stamm, je ein Lauf, Streuung etwa ± 15 ms): ohne Krone 241 ms; Krone ohne Schatten 462 ms (Schatten sind es nicht); Quader in umgekehrter Reihenfolge 463–474 ms (keine Wirkung); **Halbmesser 5 statt 6: 438–473 ms, keine messbare Wirkung, darum nicht gebaut**; erste Stufe ganz ohne Kern, Seiten- und Eckbüschel 356 ms (die Krone verlöre ihre breite orange Basis, nicht gebaut); **ein Kern als Säule statt zwei Kerne übereinander: 425–445 ms, gebaut** (eine Lage weniger über dem Stamm, gut 8 %). Am Bett kostet der hohle Baum mit Baumhaus 10 bis 20 ms. Ein erster Stand (Krone aus vollen Platten, Schleife über die Ziele ohne `mwMoreN`, Krone in 2D Quader für Quader) lag in 2D hinter dem Stamm bei 50 ms und am Bett bei 33 bis 35 ms; darum Büschel, Bild-Cache und `mwMoreN`.
- **Vor Aufgabe 9 zu klären (blockierend, Vater):** Bildrate in 3D auf Jonas' Gerät hinter dem Stamm und am Waldbett. Bleibt sie dort spürbar zäh, gibt es als Nächstes nur noch Schritte, die man sieht: die erste Stufe schlanker (bis zu ein Viertel weniger Zeit im Container) oder die Krone ab einer Nähe zur Kamera ausblenden.

### Töne dieser Aufgabe

Keine.

### Budget

Gemessen nach dem Build: Welt-Paket Wald 15,6 KB (16 020 Bytes) über der Grenze 13,0 KB, nach der Regel auf gemessen + 10 % = 17,2 KB. Nach dem Review (Durchblick nach Verdeckung, `waldCanopy`) 16,3 KB, in der Grenze. Vorab gespeichert ohne Three.js 1 079,6 KiB von 1 176,3 KiB (nicht angehoben). Kern 235,6 KB von 249,9 KB, 3D-Ansicht 100,5 KB von 105,1 KB.

### Tests

`worlds/wald/mitwachsen-wald-baum.test.ts` (Krone in ihrer Hülle, hoch und schmal aus Büscheln mit Lücken, Teile stoßen aneinander, Gold und Orange, nie rot, alles `see`; Hülle über dem Hügel, weg von Ringweg, Station und Bäumen; höchstens 110 feine Bäume; in der gebauten Welt Seed 1: genau ein Feld mit Krone und eins mit Baumhaus, sortiert; vier Spechtlöcher als Plättchen außen am Stamm; hohler Baum mit Fenster und Laterne in seiner Hülle; 2D und 3D dieselben Quader, Blätterdecke; **„2D: unter und hinter jeder Krone verdeckt Festes einen Körper kaum, Laub darüber scheint durch“** und **„3D: die Kamera sieht durch jede Krone auf die Figur darunter und auf jedes Tier“** für alle 96 feinen Bäume, je an jedem Feld darunter und gleich dahinter, Figur und kleines Tier, Hoch- und Querformat; der Durchblick nachgerechnet in `seeCut`; beide Tests schlagen an, wenn der Stamm nicht durchsichtig wird), **„3D: ein Tier unter jeder Krone bekommt den Durchblick, auch wenn näher mehr als vier Körper frei stehen“** (an jedem Feld, vor dem Laub liegt: die Hülle `crossesCrown` sieht es, und `seeTargets` wählt das Tier vor fünf freien Körpern näher an der Kamera) und **„2D wie 3D: das offene Dach am Bett macht nur den hohlen Baum durchscheinend“**, `mitwachsen-crowns.test.ts` (Rechtecke wie die Projektion, wer unter Laub liegt, Körper eines Bilds, große Dinge im Bild auch mit nur einem bekannten Feld, das nicht der Anker ist, Dach am Zuhause nur im Kreis, Ziele mit verdeckten zuerst, Sichtlinie durch eine Krone, Bäume des Kerns, Durchblick in 3D), `mitwachsen-fine-3d.test.ts` (Shader mit `mwMore`/`mwMoreN`, dieselben Maße), Browser-Test „Spiel: Riesenbaum mit goldener Krone, die Figur hinter dem Stamm bleibt sichtbar, ohne Fehler“ (2D und 3D: die Krone golden; 3D: Am Punkt der Brust hängt das Bild davon ab, ob die Figur dort steht; 2D: die Krone ist im Bild, die Figur liegt unter Laub und kommt obenauf).

### Offen

- **Blockierend vor Aufgabe 9 (Vater):** Bildrate auf dem Gerät des Kindes in 2D und 3D (im Container 3D hinter dem Stamm knapp doppelt so lang, am Bett gut ein Zehntel bis ein Fünftel länger; Ursache Füllrate, siehe oben). Steht als offener Punkt in #147.
- Ob die Krone in 3D hinter dem Stamm zu viel vom Bild nimmt (die Kamera schaut dort von oben in die Büschel, um die Figur das Loch des Durchblicks): ansehen und entscheiden. Halbmesser 5 statt 6 macht es nicht schneller (gemessen).
- Krone als Wegmarke über dem Nebel (Entwurf D: „aus jeder Ecke zu sehen“, „schon am Bett sieht man den goldenen Riesenbaum“): gebaut ist, dass 2D und 3D sie über jedem bekannten Feld zeigen; über dem Nebel bräuchte 3D sie außerhalb der Nebelmaske. Der Vater entscheidet.
- Glitzi auf seinen Wegen in der Luft und die Gondel (Aufgabe 6) bekommen den Durchblick als Fahrzeug; geprüft wird er mit der Gondel an jedem Höhepunkt in Aufgabe 6.

## Aufgabe 4: Tiere (#147, 11.12.2026)

Zweig `feat/147-wald-4`, gestapelt auf Aufgabe 3. Alles hinter `WALD_LIVE`, zu sehen mit `?entwickler=wald`.

### Die acht Arten

- **Kern** (`WALD_SPECIES` in `src/data/games/mitwachsen-wald.ts`): Name, Ton, Gangart und Trick beim ersten Treffen, ohne Modell, je vier Tiere (`REGIONS.wald`), alle ab dem ersten Besuch. Rehkitz, Specht, Frischling, Biber, Eichelhäher, Waldkauz-Küken, Waschbär, Zapfling. Die jungen Spechte heißen im Code `jungspecht`: Der Schlüssel des Tors im Spechtbaum wird mit Aufgabe 9 der alte Specht (`specht`), er zählt nie in der Leiste.
- **Dopplung:** gegen alle Arten-Listen geprüft, die gebauten Welten samt Boten und die geplanten (Wasserwelt, Pilzwald), auch im Namen. Die drei Grenzfälle des Entwurfs bleiben, wie entschieden (Waldkauz-Küken neben der Schneeeule, Waschbär neben dem Bären, Biber neben dem geplanten Otter).
- **Modelle** (`src/data/games/worlds/wald/mitwachsen-wald-models.ts`, vom Paket eingetragen): Rehkitz hellbraun mit Tupfen zum Zählen und langen Beinen, Specht schwarz mit weißer Brust und Wangen und kleiner roter Kappe, Frischling rund mit drei Streifen und Rüsselscheibe in Pfirsich, Biber mit flachem Schwanz und Gitterrillen, Eichelhäher rosabraun mit blauem Flügelfeld und Bärtchen, Waldkauz-Küken ganz rund mit sehr großen Augen und ohne Federohren, Waschbär grau mit Maske und Ringelschwanz, Zapfling als Tannenzapfen in Stufen mit Moos als Hut. Fein mit Fell (Federn wie Fell) bzw. Holz; nichts leuchtet, kein Gold, kein Lila. **Rot nur die Kappe des Spechts** (Entscheidung 6).
- **Tricks beim ersten Treffen** (Entwurf A, „Tut beim Treffen“): hochspringen und ins Farn ducken (Rehkitz), einmal nicken (Specht), aus dem Laub wühlen (Frischling), mit dem Schwanz klatschen (Biber), hüpfen und das Flügelfeld zeigen (Eichelhäher), langsam die Augen öffnen (Waldkauz-Küken), Pfoten waschen (Waschbär), einkugeln und rollen (Zapfling). Keine Funken im Wald (`FIERY` nur für die Feuerwesen).

### Lieblingsorte

`WALD.animals`, das erste Tier jeder Art wohnt dort, die anderen drei verteilt der Seed: Rehkitz auf der Blätterlichtung, Frischling an ihrem Rand (dort kommt mit Aufgabe 5 der Laubhaufen hin), Biber an der neuen **Biberburg** (2 × 2 Felder Äste im Biberteich, fest), Eichelhäher im Eichenhain, Waldkauz-Küken am Fuß des Kauzbaums, Waschbär am neuen **hohlen Weidenstumpf** am Westufer gleich neben den Trittsteinen (fest), Zapfling in der Tannenecke unter der größten Tanne. Burg und Stumpf ändern die Zahl der Bäume nicht (96 feine). Beide zeichnet `mitwachsen-wald-look.ts` in 2D und 3D (`burgBoxes`: jedes der vier Felder ein Viertel eines runden Haufens aus Ästen in den Farben des Biberdamms, im Wasser stehend; `stumpBoxes`: Stumpf aus Rinde, oben hohl mit Moos am Rand, die dunkle Öffnung zum Bach). Ein Test prüft, dass jedes Ding im Grundriss, das nicht der Kern zeichnet, Quader in 2D und 3D hat („jedes Ding im Grundriss wird gezeichnet …“ in `worlds/wald/mitwachsen-wald.test.ts`).

### Die jungen Spechte im Riesenbaum

Das Feld vor jedem der vier Spechtlöcher ist ein Sitzplatz (`Cell.perch`) auf Höhe des Lochs, mit Blick vom Stamm weg (`Cell.perchDir`, neu; nur die Ansichten lesen ihn über `roostDir`). Dort schaut je ein junger Specht aus seinem Loch (`SPECHT_PEEK`, Kopf und Brust, 1,4-fach, damit man ihn im Loch sieht), bis das Kind ihn trifft: Hineinlaufen wie bei jedem Tier, dann kommt er herunter und folgt. Die beiden seitlichen Löcher sitzen seit Aufgabe 4 eine Reihe weiter außen (Reihe 1 bzw. 4 statt 2 bzw. 3): In der Mitte einer Fläche stößt in manchen Lagen des Tors die große Wurzel des Wurzelbogens an den Stamm, dort wäre kein Sitzplatz.

### Eicheln im Futtertrog

Wohnt ein Eichelhäher auf der Wiese am Waldbett, liegen fünf Eicheln im Futtertrog (ein Körper in 2D und 3D, stumm). Vereinfacht: Sie liegen dort, solange er dort wohnt; ein eigenes Bild, wie er sie morgens hineinlegt, gibt es nicht.

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Rehkitz beim Treffen | „fiep“ A4 (Sinus) | beim Hineinlaufen (gebaute Regel), Folgen und Wohnen stumm |
| Specht | „tock“ G3 (Dreieck, 0,07 s) | ebenso |
| Frischling | „grunz“ D4 (Dreieck) | ebenso |
| Biber | „platsch“ C4 (Sinus) | ebenso |
| Eichelhäher | E5, G5 (Sinus, leise) | ebenso |
| Waldkauz-Küken | „hu“ E4 (Sinus, 0,36 s) | ebenso |
| Waschbär | „tschirr“ D5 (Dreieck, leise) | ebenso |
| Zapfling | „klock“ C5 (Dreieck, 0,06 s) | ebenso |
| Begegnung einer ungetroffenen Art | dieselbe Stimme, Lautstärke 0,05 | höchstens einmal je Spieltag, wenn das Kind in Hörweite kommt (`Sight.once`) |

Alle aus der Pentatonik, ohne Gleiten, höchstens 0,4 s; nichts wiederholt sich im Takt. Eicheln, Sitzplätze, Burg und Stumpf sind stumm.

### Budget

Gemessen nach dem Build: Welt-Paket Wald 25,4 KB (26 022 Bytes) über der Grenze 17,2 KB, nach der Regel auf gemessen + 10 % = 27,9 KB. Vorab gespeichert ohne Three.js 1 090,6 KiB von 1 176,3 KiB (nicht angehoben), Kern 237,5 KB von 249,9 KB.

### Tests

`worlds/wald/mitwachsen-wald-tiere.test.ts` (Namen und Reihenfolge; Dopplung gegen alle Arten-Listen; Töne; Modelle fein mit Zusatzteilen in der Hülle, Farben, nur die Kappe rot, Aussehen je Art; der Specht im Loch; Seeds 1–20 im tiefen Lauf: alle 32 Tiere auf eigenen erreichbaren Feldern, die ersten an ihrem Ort, vier Sitzplätze vor den Löchern mit den vier Spechten; jedes Tier lässt sich treffen, singt einmal und folgt stumm; frei umher nie ins Wasser, die Spechte bleiben im Loch; Biberburg und Weidenstumpf; ohne Paket keine Wohnorte; Leiste, Begegnung, Glitzi führt hin, Ruf; Eicheln im Futtertrog), `mitwachsen-greet.test.ts` (Tricks der Wald-Welt, keine Funken), `worlds/wald/mitwachsen-wald.test.ts` (die Biberburg steht im Wasser), `mitwachsen-dev.test.ts` (Glitzi und Pünktchen zählen die Wald-Arten nicht), Browser-Test „Spiel: die acht Tierarten der Wald-Welt, Spechte im Riesenbaum, treffen und folgen, ohne Fehler“ (2D und 3D).

### Offen

- **Treffen aus der Eichelgondel** (`Vehicle.pass`, Entwurf A): kommt mit der Gondel in Aufgabe 6; die Strecke soll über Specht, Biber und Rehkitze führen.
- In 2D liegt der untere Rand der Riesenkrone vor den beiden vorderen Löchern: Der Specht im Loch kommt dort wie jeder Körper unter Laub mit 0,6 obenauf (Aufgabe 3). Mit Jonas schauen, ob er ihn findet.
- Die Eicheln liegen im Trog, solange ein Eichelhäher zu Hause wohnt, ohne Bild des Hineinlegens am Morgen.
- Lieblingsorte, die erst mit Aufgabe 5 ihr Ding bekommen (Farninsel für das Rehkitz, Laubhaufen für den Frischling): Die Plätze sind schon dort; Aufgabe 5 setzt die Dinge daneben.

## Aufgabe 5: Orte und Rückmeldung zum Riesenbaum (#147, 11.12.2026)

Zweig `feat/147-wald-5`, gestapelt auf Aufgabe 4. Alles hinter `WALD_LIVE`, zu sehen mit `?entwickler=wald`. Entwurf E „Orte, die antworten“, Abschnitt H (Töne), Abschnitt I Zeile 5.

### Rückmeldung des Vaters zum Riesenbaum (11.12.2026, nach dem Ausprobieren mit Aufgaben 0–3)

„Der Baum ist sehr groß, das ist schön, aber man kann nicht über die Wurzeln gehen und man sieht auch nichts vom Baum, weil der so hoch ist.“

- **Über die Wurzeln:** Alle Felder der Wurzeln sind jetzt flache, begehbare Stränge aus Rinde (`wurzel`, nicht fest, höchstens `ROOT_TOP` 0,3 Blöcke hoch, am Stamm etwas dicker, jeder Strang zeigt zum Stamm; Höhe des Felds wie der Hügel, also kein Höhenunterschied). Fest sind nur noch die beiden **Füße des Wurzelbogens** gleich neben dem Durchgang (`knee`, `kneeSpots`): Dort steigt die große Wurzel dick aus dem Boden bis an den Bogen (Unterkante 1,6 Blöcke, die Figur ist 1,5 hoch). Damit läuft man rund um den Stamm (jedes Feld am Stamm begehbar, auch über Eck, Stufen höchstens 1) und vom Fuß des Stamms zu jedem Feld des Hügels mit höchstens 8 Schritten Umweg; vorher führte der Weg hinaus bis an die Enden der schrägen Wurzeln, denn eine schräge Reihe fester Felder ist für Schritte in vier Richtungen eine Wand.
- **Den Baum sehen:** Die Kamera schaut in Ruhe 55° von oben aus Süden (Blickwinkel 34°, `CAM_REST`). Vor der Figur zeigt sie nur gut 6 Blöcke Höhe, 4 Felder weiter nur noch gut 3; die 2D-Ansicht zeigt im Tablet-Fenster etwa 10 Reihen nach vorn. Der alte Baum (Stamm 5 Blöcke, Krone bis 11,5 über dem Hügel) lief darum oben aus dem Bild: von vorn eine Wand aus Rinde, von hinten nur die Krone von oben. Jetzt: **Stamm 2,4 Blöcke** über dem Hügel, **Krone von 2,4 bis 6,4** (`WALD.tree.crown`, vorher 5 bis 11,5), dieselben Stufen aus Büscheln, aber niedriger (4 Blöcke statt 6,5), und **vorn zurückgesetzt**: Nichts ragt mehr als `FRONT` 0,3 über die Front des Stamms (vorn ein flaches Büschel vom Kern bis knapp über die Front, kein Ast vorn). Hinten und an den Seiten reicht die Krone weiter bis 5,4 Felder (Hülle `RIESEN_HULL` unverändert 6). Der Baum bleibt das Größte der Welt: 7,4 Blöcke über dem Waldboden (Bäume höchstens 3,15, der hohle Baum am Bett 6,2), zwölf Felder breit.
- **Spechtlöcher:** alle vier vorn am Stamm, je zwei an den Enden der Front (Spalten 0, 1, 4, 5, nie in der Mitte, wo die große Wurzel anstoßen kann), auf `holeAt` 0,8 statt 3,4 Blöcken. Seitlich saßen die jungen Spechte unter den Büscheln der niedrigen Krone, und 2D zeichnet eine Krone, unter der ein Körper liegt, ganz durchscheinend (Aufgabe 3): mit Spechten an den Seiten wäre die Krone in 2D immer blass gewesen. Vorn liegen sie in derselben Reihe wie die Krone und werden nach ihr gezeichnet.
- **Gemessen** (`mitwachsen-wald-blick.test.ts`, mit der Kamera des Spiels: 3D in Ruhe im Tablet-Fenster quer 1180 × 820 und hoch 820 × 1180 und im Fenster der Browser-Tests 960 × 540, 2D mit ihrem Zoom): Steht die Figur eine oder zwei Reihen vor der Front, sind in allen sechs Ansichten zugleich im Bild: mindestens eine Wurzel, die ganze Front des Stamms (Fuß und Oberkante an beiden Ecken) und die Front der Krone bis zur Oberkante ihres unteren Büschels und des Büschels der zweiten Stufe. Die Spitze der Krone liegt dabei in 3D quer über dem Bildrand (das lässt diese Kamera bei keinem Baum zu, der höher als etwa 3 Blöcke über der Mitte steht); man sieht die goldene Front, nicht das Dach. Mit der Krone von früher (ab 5 Blöcken) läge schon ihr unteres Büschel vorn über dem Bild (Test).
- **Seit #161 Aufgabe B1 wieder heraus** (Entscheidung des Vaters vom 12.12.2026: „Das Zoomen ist ein neues Element, das passt nicht“): kein Blickrahmen mehr, die Kamera verhält sich überall wie in den anderen Welten; der Baum ist stattdessen flach und breit (unten, #161). Die folgenden drei Punkte beschreiben den Stand von Aufgabe 5.
- **Blickrahmen vom Waldbett und vom Ringweg** (Prüfung vor dem Merge: Die Rückmeldung nennt genau diese Plätze): Vom Bett bis zur Front des Stamms sind es 26 Reihen, vom inneren Rand des Ringwegs 15; die Kamera zeigt in 3D quer 8 bis 9 Reihen nach vorn (hoch etwa 12), 2D etwa 10. Darum nimmt die Kamera in der Wald-Welt den Riesenbaum mit ins Bild, wie die Drehung auf der Torplatte die Torfront (`View2D.frame`, Kern `mitwachsen-frame.ts`, Wald `worlds/wald/mitwachsen-wald-blick.ts`): Wurzeln (die Enden der vorderen), die Front des Stamms an Fuß und Oberkante, die Krone an der Front, an den Seiten und an der Spitze, dazu die Figur samt Luft über dem Kopf. Sie rückt nur so weit zurück und zur Seite, wie es dafür nötig ist (3D: kleinster Abstand, gerechnet mit der echten Perspektive; 2D: kleinster Zoom), liegt alles schon im Bild, bleibt sie, wie sie ist; Rand im Bild oben und unten 8 % (Name, Leiste der Arten, Karte), seitlich 4 %. Ganz bis 24 Felder um die Mitte des Stamms (Hügel und Ringweg, bis 21,5), bis 30 weich ausgeblendet, und am Waldbett (ganz bis 5 Felder vom Bett, so weit wie die Wiese, bis 10 ausgeblendet; dazwischen reicht der Rahmen des Rings herein). Am Rand der Welt fern vom Bett gilt er nicht: Dort stand die Figur im ersten Bau (Rahmen bis 33 Felder um den Stamm) winzig am oberen Bildrand unter dem Namen, der Baum weit unten (gesehen im Bild am hinteren Dickicht, der Browser-Test „Rand der Wald-Welt“ traf dort den Namen statt der Tanne). Gefragt werden nur Abstände, so endet der Rahmen nie mit einem Sprung. Er hängt nur an der Lage der gleitenden Figur, nie an der Zeit, bewegt sich also nie von selbst (darum auch bei reduzierter Bewegung); nicht während einer Fahrt. Was er zeigt, liegt nicht im Nebel: Solange er gilt, holt jeder Schritt den Hügel aus dem Nebel (Halbmesser 11).
- **Gemessen** (Seeds 1–20, `mitwachsen-wald-blick.test.ts` mit der Kamera, wie das Spiel sie stellt): So weit rückt die Kamera zurück (3D Abstand × …, 2D Zoom ÷ …), jeweils Tablet quer / hoch / Fenster der Browser-Tests:

  | Wo | 3D | 2D |
  | --- | --- | --- |
  | Waldbett, Wald hinter dem Gang (Bett vor dem Baum) | 3,24 / 2,37 / 3,24 | 2,35 / 1,14 / 2,90 |
  | Waldbett, Wald neben dem Gang (Bett links oder rechts des Baums) | 2,54 / 3,69 / 2,10 | 2,05 / 2,05 / 2,05 |
  | Ringweg, am weitesten (16 Richtungen) | 2,56 / 2,82 / 2,56 | 1,83 / 1,57 / 2,26 |
  | vor dem Stamm (1 Reihe) | unter 1,25 | unter 1,25 |

  Vom Bett aus ist die Figur also in 3D quer etwa ein Drittel so groß wie sonst, die Welt wie ein Puppenhaus; je näher sie dem Baum kommt, desto näher rückt die Kamera wieder heran, auf dem Hügel ist sie wie immer. Ob das für Jonas zu klein ist, muss der Spieltest zeigen (Offen); die Grenze ist `FRAME_MAX` 4.
- **Bilder** (nicht im Repo, aus der Kamera des Spiels im Tablet-Fenster, angesehen): vorher von vorn eine Wand aus Rinde bis über den Bildrand, von hinten die Krone von oben; nachher von vorn die Wurzeln als schräge Stränge, der Stamm mit den vier Spechten und darüber die goldene Front der Krone, in 2D von der Seite die ganze Krone über dem Stamm.

### Die Orte

Regeln in `worlds/wald/mitwachsen-wald-orte.ts` (`orteBump` beim Hineinlaufen, `boatStep` je Schritt und Takt als `rules.herald`), Bild und Ton in `mitwachsen-wald-orte-look.ts` und `mitwachsen-wald-boot-look.ts` (Körper `RideBody`, in 2D und 3D dieselben; Dinge als Quader `orteDeco`), Lagen in `WALD.orte`. Solange ein Ort antwortet, antwortet er nicht noch einmal; gespeichert wird nichts. Alles vom ersten Besuch an.

| Ort | Lage | Was das Kind tut | Antwort | Ton |
| --- | --- | --- | --- | --- |
| **Wurzelbogen** (`wurzelbogen`, seit Aufgabe 1) | große Wurzel nach Westen | hindurchlaufen | 8 goldene Blätter rieseln aus der Krone, aus dem nächsten freien Spechtloch schaut kurz ein junger Specht; sitzen in allen Löchern Spechte (so beim ersten Besuch, jeder wartet dort, bis man ihn trifft), reckt sich der im nächsten Loch ein Stück heraus und sinkt zurück; der Bogen antwortet als Ganzes | stumm |
| **Rindenschiffchen** (`rindenstapel`, fest; `anleger`) | Stapel links neben dem ersten Wasser der Quelle [21, 13], Landeplatz am Westufer des Biberteichs [20, −11] | in den Stapel laufen | ein Schiffchen gleitet ins Wasser und schwimmt den Bach hinunter (`BOAT_SPEED` 2 Felder je Sekunde, die Figur läuft knapp 4), hüpft sacht über Trittsteine und Damm, wartet vor dem Landeplatz und wiegt sich; ist das Kind höchstens 2 Felder vom Landeplatz (`LAND_NEAR`), taucht der Biber hinter ihm auf und stupst es ans Ufer, dort liegt es 6 s; höchstens 3 zugleich, sonst wackelt nur der Stapel (Welle im Wasser); auf dem Landeplatz laufen Ringe übers Wasser | „plopp“ G4 (gleitet hinauf), leise G5, einmal je Schiffchen beim Anlanden; losschwimmen stumm |
| **Laubhaufen** (`laubhaufen`, begehbar) | zwei am Rand der Blätterlichtung beim Lieblingsort des Frischlings | hineinspringen | 10 Blätter in Gold, Ocker und Braun wirbeln im Kreis hoch und sinken langsam pendelnd zurück, der Haufen bleibt; steht ein Frischling höchstens 3 Felder davon (`ROOT_NEAR`), wühlt er bei jedem zweiten Sprung mit: auch um ihn wirbelt Laub (Entwurf E „manchmal“) | kurzes Rascheln: G5 E5 D5 C5, ganz leise, je Sprung |
| **Klanghölzer** (`klangpfosten` fest, `klangholz` begehbar, `note` 0 … 4) | zwischen Waldbett und Ringweg, Reihe −22, 7 Felder vom Bett | unter den fünf hängenden Hölzern durchlaufen | das Holz schwingt quer zur Reihe aus (`swingOf`, 1,4 s) | C4 D4 E4 G4 A4 (Dreieck, leise Oktave darüber), nur bei Berührung |
| **Zahlenpfad 1–5** (`waldzahl`, begehbar, `note` 1 … 5) | Westbogen des Ringwegs, von Süden nach Norden, je ein Feld Weg dazwischen | über die Baumscheiben laufen | Baumscheibe mit Ring und dunkler Ziffer, vorn so viele Eicheln; betreten schwebt die Ziffer groß über ihr, die Eicheln leuchten nacheinander golden auf | C5 D5 E5 G5 A5 (Sinus), je Scheibe |
| **Beerenhecken** (`bush`, gebaut) | vier Büsche im Eichenhain, je zwei nebeneinander | hineinlaufen | Beeren pflücken, sie wandern in den Futtertrog am Waldbett; das erste Pflücken in der Wald-Welt meldet die Hecken als gefunden (`waldbeeren`) | Pflück-Ton (gebaut) |
| **Biberteich** | Ufer, etwa am Landeplatz | ans Wasser laufen | Eimer schöpfen, in den Wassertrog; das erste Schöpfen in der Wald-Welt meldet den Teich als gefunden (`waldteich`) | gebaut |

- **Glitzi führt hin** (`ORTE_SIGHTS`, im Paket eingetragen): zu allen sieben Orten, Wurzelbogen, Stapel der Rindenschiffchen, Laubhaufen, das tiefste Klangholz, die Scheibe 1, der Busch der Beerenhecken, der dem Bett am nächsten ist, und der Landeplatz am Biberteich, je bis zum ersten Ereignis (`SIGHT_OF`: `wurzelbogen`, `schiffchen`, `laubhaufen`, `klangholz`, `waldzahl`, `waldbeeren`, `waldteich`); der Ruf ist der eigene Ton des Orts (der Stapel lockt mit dem „plopp“, Bogen, Hecken und Teich stumm). Hecke und Teich melden sich über ihre gebauten Handgriffe: Nach jedem Schritt prüft `fundStep` (Teil von `rules.herald`), ob in der Wald-Welt gepflückt oder geschöpft wurde, und meldet dann `waldbeeren` bzw. `waldteich` (nur für das Hinführen, Bild und Ton macht der Kern); Pflücken und Schöpfen auf der Lichtung zählen nicht.
- **Kein Rot, nichts leuchtet** außer den Eicheln des Zahlenpfads beim Betreten (Gold, kein Leuchten im Sinn von `glow`). Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Ort, kein Wiegen, kein Biber), die Töne bleiben; die Schiffchen schwimmen trotzdem (wie ein Fahrzeug).
- **Kulisse** (antwortet nicht selbst, mit Grund im Test „jedes Ding der Wald-Welt ist ein Ort, der antwortet, oder steht mit Grund in der Liste der Kulisse“): Stamm (die Spechte antworten beim Treffen), Wurzeln (Weg), Rinde des Baumfußes, Trittsteine und Damm (Wege), Biberburg und Weidenstumpf (Wohnorte, die Tiere antworten), Moosfelsen (daneben der Stapel), Dickicht (Rand-Antwort), Bäume, Pfosten der Klanghölzer, Bett und Tröge, Blumen, Pilze und Farn am Boden.
- **Fülle:** 20 neue Dinge an den Orten (1 Stapel, 1 Landeplatz, 2 Laubhaufen, 2 Pfosten, 5 Hölzer, 5 Scheiben, 4 Büsche), dazu die 3 Felder des Bogens, auf gut 3 500 begehbaren Feldern (gemessen 3 560 und 3 585). Der Entwurf nennt 8–10 Dinge je 100 Felder; mit den 32 Tieren und 94 feinen Bäumen sind es gut 4 je 100. Die Lücke ist zu groß für ein paar Dinge mehr an den Orten (für 8 je 100 fehlen etwa 130 Dinge); so viel ginge nur mit einer flachen Fülle am Boden wie in der Eis-Welt (Farn, Pilze, Laub, Eicheln, begehbar). Das ist nicht gebaut, weil die Bildrate in 3D der blockierende Punkt vor Aufgabe 9 ist; als Frage an den Vater in #147 gestellt (Empfehlung: die Fülle als eigener kleiner Schritt nach dem Spieltest auf Jonas' Gerät). Gebaut ist aus Entwurf E zusätzlich der mitwühlende Frischling am Laubhaufen.
- **Farninsel** für das Rehkitz (Entwurf D) ist nicht gebaut: Sie steht nicht in der Liste dieser Aufgabe (Offen).

### Gemessen, Bildrate

Wie in Aufgabe 3 (Messung nicht im Repo: Tablet-Fenster 1180 × 820 mit doppelter Pixeldichte, Chromium ohne Grafikkarte, also Software-WebGL in 3D, derselbe Seed, echte Uhr, je 6 s; Stand von Aufgabe 4 und dieser Stand im selben Lauf nacheinander; mittlere Zeit je Bild):

| Ort | 2D vorher | 2D nachher | 3D vorher | 3D nachher |
| --- | --- | --- | --- | --- |
| Figur gleich hinter dem Stamm, unter der Krone | 39,6 ms | 34,8 ms | 486 ms | 326 ms |
| dichtestes Baumstück, stehen | 31,8 ms | 31,2 ms | 202 ms | 194 ms |
| dasselbe, gehen | 34,1 ms | 33,7 ms | 202 ms | 202 ms |
| am Waldbett | 29,5 ms | 29,6 ms | 110 ms | 112 ms |

Hinter dem Stamm ein Drittel weniger Zeit je Bild in 3D: Die niedrige Krone füllt dort weniger vom Bild (Füllrate, Aufgabe 3). Dreiecke hinter dem Stamm 55 900 → 61 200 (die Wurzeln als Stränge), am Bett 65 100 → 65 900 (die Klanghölzer). Der blockierende Punkt vor Aufgabe 9 (Bildrate auf dem Gerät des Kindes) bleibt, ist aber kleiner geworden.

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Rindenschiffchen landet | „plopp“ G4 (Sinus, gleitet hinauf, 0,09 s), G5 leise | einmal je Schiffchen |
| Laubhaufen | G5 E5 D5 C5, Dreieck und Sinus, Lautstärke höchstens 0,014 | je Sprung |
| Klanghölzer | C4 D4 E4 G4 A4 (Dreieck, 0,35 s) | nur bei Berührung |
| Zahlenpfad | C5 D5 E5 G5 A5 (Sinus, 0,28 s) | je Scheibe |
| Wurzelbogen, losschwimmen, Stapel wackelt, Landeplatz | stumm | – |

Alle aus der Pentatonik, höchstens 0,4 s, Lautstärke höchstens 0,06, nur auf Hineinlaufen: 10 Minuten Stillstand am Waldbett ergeben kein Ereignis der Orte (Test).

### Budget

Gemessen nach dem Build: Welt-Paket Wald 41,9 KB (42 912 Bytes) über der Grenze 27,9 KB, nach der Regel auf gemessen + 10 % = 46,1 KB. Die Orte (Regeln, Aussehen von sechs Dingen, Schiffchen, Töne) kosten gut 16 KB. Vorab gespeichert ohne Three.js 1 106,9 KiB von 1 176,3 KiB (5,9 % Luft, nicht angehoben), Kern 237,9 KB von 249,9 KB. Die ESLint-Grenze von `larmic-mitwachsen.ts` steigt nach ihrer Regel (gemessen + 5 %) von 1 121 auf 1 188 Zeilen: Die neuen Ereignisse brauchen ihre Einträge in `PACK_TYPES` und `PACK_ONLY_TYPES`.

### Tests

`worlds/wald/mitwachsen-wald-orte.test.ts` (Grundriss: jeder Ort an seinem Platz, begehbar oder fest; Seeds 1–20 im tiefen Lauf: jeder Ort da und vom Bett erreichbar, der Bach führt vom Stapel zum Landeplatz; **kein stummer Platz**: jeder Ort antwortet beim Hineinlaufen, begehbare läuft die Figur hinein, ohne Anstoßen; Beerenhecken und Teich mit den gebauten Handgriffen; jedes Ding der Welt antwortet oder steht mit Grund in der Kulisse; einmal je Mal, der Bogen als Ganzes; jedes Holz und jede Scheibe mit ihrem Ton; Schiffchen: langsamer als die Figur, gleich weit je Bild abgetastet, sanfte Höhe, wartet, landet einmal mit „plopp“, höchstens drei, im Bild mit dem Biber; Körper in 2D und 3D, still bei reduzierter Bewegung; Dinge im Feld, nie rot; Töne; Hinführen), `worlds/wald/mitwachsen-wald-blick.test.ts` (der Riesenbaum aus der Kamera des Spiels samt Blickrahmen: vom Waldbett, vom Ringweg in acht Richtungen und vor dem Stamm sind Wurzeln, die Front des Stamms und die ganze Krone samt Spitze mit der Figur im Bild, 3D in drei Fenstern und 2D; ohne Rahmen wären sie es vom Bett und vom Ring nicht; Höhe begrenzt: vor dem Stamm rückt die Kamera höchstens ein Viertel zurück, mit höherer Spitze weiter; stetig, auch am Rand des Bereichs), `mitwachsen-frame.test.ts` (Blickrahmen: nur so weit wie nötig, mit der echten Kamera geprüft, weich mit `w`, nie über `FRAME_MAX`), Wurzelbogen beim ersten Besuch (alle Spechte zu Hause, einer reckt sich), Frischling am Laubhaufen, Beerenhecken und Biberteich gefunden (`mitwachsen-wald-orte.test.ts`), 2D-Krone neben dem Stamm (`mitwachsen-wald-baum.test.ts`), `worlds/wald/mitwachsen-wald-plan.test.ts` (Wurzeln begehbar, Füße des Bogens fest, rund um den Stamm begehbar ohne Umweg), `worlds/wald/mitwachsen-wald-baum.test.ts` (das Größte der Welt, aber niedrig; vorn zurückgesetzt; vier Löcher vorn), `mitwachsen-sight.test.ts` (das Paket der Wald-Welt in der Liste), Browser-Test „Spiel: Orte der Wald-Welt antworten, über die Wurzeln und unter dem Wurzelbogen hindurch, ohne Fehler“ (2D und 3D), angepasst: „Riesenbaum mit goldener Krone …“ (Punkt der Krone auf neuer Höhe, ohne Tiere) und „Rand der Wald-Welt …“ (Feld des Ringwegs ohne Ding und ohne Hohes davor).

### Offen

- ~~**Blickrahmen**~~ (seit #161 Aufgabe B1 heraus): Vom Bett aus rückte die Kamera in 3D quer gut dreimal so weit zurück wie sonst (Tabelle oben), die Figur wird klein. Mit Jonas ansehen; wird es zu klein, ginge ein kleinerer Ring oder ein Bett näher am Baum (beides ändert den Grundriss der Aufgabe 1) oder ein Rahmen, der vom Bett aus nur Stamm und Front der Krone zeigt.
- In 2D scheint seit dieser Prüfung nur das Büschel der Krone durch, das selbst einen Körper verdeckt (`wideAlphas` in `mitwachsen-crowns.ts`, wie 3D je Bildpunkt); vorher die ganze Krone. Steht die Figur neben dem Stamm auf dem Hügel, bleibt die Front der Krone ganz (Test). Ob das beim Laufen über den Hügel ruhig genug aussieht, mit Jonas ansehen.
- Bildrate: hinter dem Stamm in 3D ein Drittel schneller (oben, „Gemessen, Bildrate“); der blockierende Punkt vor Aufgabe 9 (Gerät des Kindes) bleibt. Die Messung am Waldbett ist von vor dem Blickrahmen: Seitdem zeigt die Kamera dort weit mehr Welt (in 3D quer gut dreimal so weit weg), am Bett also auf dem Gerät des Kindes neu messen. Schatten gibt es in 3D nur ±18 Felder um den Blickpunkt (Schattenkamera), am Rand des weiten Bilds fehlen sie.
- Farninsel für das Rehkitz (Entwurf D) ist nicht gebaut; die Fülle (8–10 Dinge je 100 Felder) ist eine Frage an den Vater in #147 (oben, „Fülle“).
- Treffen aus der Eichelgondel und ihre Runde außerhalb der niedrigen Krone: Aufgabe 6 (gebaut, unten).

## Aufgabe 6: Eichelgondel (#147, 11.12.2026)

Gebaut auf Zweig `feat/147-wald-6`, gestapelt auf Aufgabe 5. Regeln in `worlds/wald/mitwachsen-gondel.ts` (`krone` in `rules.more`, `gondelBump`, Hinführen), Station und Baumscheiben setzt der Bau (`mitwachsen-gondel-place.ts`), Bild und Ton in `mitwachsen-gondel-look.ts`, das Modell in `src/data/games/worlds/wald/mitwachsen-gondel-model.ts`, Lagen in `WALD.gondel`. Die Fahrregeln bringt wie immer das Paket der Fahrzeuge; an der Fahr-Engine ist nichts neu.

### Station und Baumscheiben

- **Station** (`gondelhalt`, flach, begehbar) mitten auf dem 3 × 3 freien Platz am Südfuß des Riesenbaums (`WALD.station`, auf dem Hügel, unter freiem Himmel, gut 26 Felder vom Bett): eine große runde Holzscheibe mit zwei Jahresringen und einer kleinen Eichel in der Mitte. Darauf steht die Gondel, vom ersten Besuch an (`RideSpec.always`), bis zur ersten Fahrt mit goldenem Rand am Hut. Einsteigen heißt hineinlaufen oder antippen.
- **Baumscheiben 1 bis 3** (`gondelzahl`, flach, begehbar, `note` 1 … 3) in der Reihe davor zur Ankunft hin, gezeichnet wie die Scheiben des Zahlenpfads (Ziffer und so viele Eicheln): Betreten wählt so viele Runden (`Rider.laps`, nicht gespeichert, Ereignis `gondelzahl`, C4 E4 G4 so oft wie die Zahl); auf der gewählten liegt eine kleine goldene Eichel. Nach den Runden hält die Gondel.
- Glitzi führt zur Station bis zur ersten Fahrt (`haltSight`) und zu den Baumscheiben, bis eine betreten ist (`STONES_SIGHT`, `wald:gondelzahlen`).

### Die Runde

Gebaut wie der Glutballon auf fester Runde: Wegpunkte (`WALD.gondel.loop`), zu Kreisbögen gerundet (`roundPath`, Halbmesser `BEND` 6), die Felder folgen dem Bogen (`cellsAlong`), sie fliegt (`air`), hebt sanft ab und setzt sanft auf (`ease` 8), fährt im Bild gleichmäßig (`seen`) mit `pace` 0,8 wie Schlitten und Zug und wird an jedem Höhepunkt weich langsamer (`slow`, 6 Felder davor und danach). Keine feste Dauer (`ticks` 20 bis 450 halten nur Ausreißer).

Von der Station nach rechts zum Biberdamm, den Bach hinauf, im Bogen hinter der Krone des Riesenbaums herum, über die Blätterlichtung und von links zurück auf die Station. Geschlossen, ohne Kreuzung, an der Station ohne Knick: Sie kommt auf derselben Geraden an, auf der sie losfährt (zwischen zwei Runden dreht sie nicht), und diese Gerade läuft quer zum Stamm in der Reihe der Station, so bleibt sie beim Ab- und Aufsetzen vor der Krone.

| Nr. | Höhepunkt | Bild | Ton | Wer antwortet |
| --- | --- | --- | --- | --- |
| 1 | Biberdamm | Ziffer 1 über der Gondel, zwei Ringe laufen übers Wasser, wo der Biber mit dem Schwanz klatscht | Klatschen G3 (kurz), dann E4 | Biber und Waschbär im Umkreis 8 hüpfen |
| 2 | Riesenkrone (hinter dem Stamm, im Bogen um die Krone) | Ziffer 2, sechs goldene Blätter rieseln neben der Gondel, ein junger Specht flattert aus dem Laub der Krone (Rand des Büschels zur Gondel hin, `crownPeek`) neben die Gondel, schaut zum Fenster hinein und flattert zurück | A4 | die jungen Spechte (Umkreis 16: sie sitzen vorn am Stamm) hüpfen, nicht im Bild; ihre Stimme gehört zum Specht neben der Gondel |
| 3 | Blätterlichtung | Ziffer 3, acht Blätter wirbeln über der Lichtung hoch | C5 | Rehkitz und Frischling im Umkreis 10 hüpfen |

**Der Specht an der Krone** (Prüfung nach dem Bau): Zuerst schaute ein junger Specht aus dem nächsten Spechtloch. Die Löcher sitzen alle vorn am Stamm (Aufgabe 4 und 5), die Gondel fährt am Höhepunkt 2 hinter ihm herum, gut 13 Felder weit weg, und die Kamera folgt ihr; geprüft auf den drei Fenstern war weder das Loch noch ein hüpfender Specht im Bild, in 2D und 3D. Die Runde liegt je nach Seed anders zum Bild (die Station liegt zur Ankunft hin, das Bild schaut immer von Süden): Ein Bogen, auf dem die Löcher in jeder Welt im Bild sind, existiert nicht, und in 2D steht die Gondel in der Luft schon oben im Bild, so ist auch die Krone nördlich von ihr dort nicht zu sehen. Darum flattert der Specht jetzt aus dem Laub zur Gondel und schaut neben ihr (`VISIT`: ein Feld quer zur Seite der Krone, auf Höhe des Fensters, über allen Reihen) zum Fenster hinein; dort ist er auf allen Fenstern in 2D und 3D im Bild (Seeds der Stichprobe). Die jungen Spechte in den Löchern antworten weiter (getroffen, Stimme), hüpfen aber nicht im Bild.

**Abweichung vom Entwurf:** Der Entwurf zählt die Krone zuerst (Krone, Damm, Lichtung). Die Station liegt zwischen Krone, Damm und Lichtung; jede Runde, die mit der Krone beginnt und dann zum Damm geht, kreuzt sich oder wendet an der Station (ein Sprung im Kurs zwischen zwei Runden). Darum liegt die Krone in der Mitte: 1 Damm, 2 Krone, 3 Lichtung. Über Tannenecke und Kauzbaum führt sie nicht, sonst wäre die Runde über 170 Felder lang.

### Höhe

Wie der Ballon, nur höher: Reisehöhe der Flüge über den Feldern der Runde (`flightTop`, zwei über dem Hügel) plus `LIFT` 2, also 6 Blöcke, in der Mitte der Runde ein flacher Bogen bis 7 (`flightZ`); von der Station in `RISE` 10 Feldern sanft hinauf und am Ende wieder hinab. So fährt sie knapp über den Wipfeln (die höchsten feinen Bäume enden bei 4,15) und neben der Krone (2,4 bis 6,4 über dem Hügel, also 4,4 bis 8,4). Sie hängt am Seil (bis #168 nur ein Stück Seil über ihr, das in der Luft leicht pendelte; seit Aufgabe C2 ein durchgehendes Seil mit Masten rund um die Runde, unten); höher als 1 über der Station zeichnet 2D sie nach allen Reihen (`aloft`), kein Baum verdeckt sie.

### Treffen aus der Gondel

Entwurf A: Ein Tier, das die Gondel überfliegt (`PASS` 1 Feld um das Feld unter ihr), ist getroffen, gleich gespeichert (`persist`); an jedem Höhepunkt antworten die Tiere dort (oben), getroffen oder nicht, und hüpfen. Nur das erste neu getroffene Tier eines Takts singt mit seiner Stimme und dem Klang des ersten Treffens (`first`), weitere im selben Takt bekommen still ein Herz (die vier jungen Spechte an der Krone klingen so nur einmal); schon getroffene hüpfen still. Gemessen auf der ersten Runde über Seeds 1–20: 6 bis 12 Tiere neu getroffen (Median 9), davon 2 bis 8 mit Stimme (mit `PASS` 2 waren es 10 bis 14, zu viel auf einmal).

### Bild

Eine große Eichel: hellbrauner Körper aus Holz (`#c99a62`) mit kleiner Spitze unten, rundum geschlossen bis zur Brust der Figur, darüber an jeder Seite ein großes Fenster mit gerundeten Ecken (man sieht das Kind von jeder Seite), obenauf der dunkle Eichelhut (`#6b4a2b`, Rinde) in drei Stufen mit zwei Reihen Schuppen und dem Stiel. Glitzi sitzt vorn oben auf dem Hut (`GONDEL_SPARE`, `RideSpec.perch`). Gold nur am Rand des Huts bis zur ersten Fahrt; kein Rot. Bei reduzierter Bewegung steht sie in festen Bildern (alle 8 Felder auf den Feldern), ohne Pendeln, Blätter und Spritzer; die Ziffer zeigt sie trotzdem.

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Einsteigen | leiser Holzklang C4 | einmal |
| Losfahren | Holzklang C4 (Signal C4 G4 C5) | Anfang der Fahrt |
| Höhepunkte | 1: Klatschen G3 und E4, 2: A4, 3: C5 (Sinus, leise, höchstens 0,45 s) | je Höhepunkt einmal je Runde |
| Ankommen | G4 C5 | Ende der Fahrt |
| Aussteigen | C5 G4 | einmal |
| Baumscheibe | C4 E4 G4 so oft wie die Zahl | je Betreten |
| Treffen aus der Gondel | Stimme der Art und Klang des ersten Treffens | höchstens einmal je Takt, nur beim ersten Treffen |
| unterwegs, zwischen den Runden | stumm | – |

### Gemessen

- **Länge** der Runde: 126 Felder (in jeder Lage gleich, der Grundriss hängt nicht vom Seed ab; Bogen im Bild 100,9 Felder). Plan: 110–140.
- **Dauer** einer Runde: 173 Takte, gut 17 s (Phase `go`, mit Ab- und Aufsetzen und drei langsamen Stellen), im Mittel 5,8 Felder je s längs des Bogens, schneller als die Figur zu Fuß (knapp 4); zwischen den Höhepunkten 6,6 bis 9 Felder je s wie Schlitten und Zug (Test Bild für Bild). Drei Runden gut 52 s.
- **Krone:** am nächsten 7,5 Felder von der Mitte des Stamms (an der Station; die Hülle reicht 6 Felder Schachbrett), sonst hinter dem Stamm gut 10.
- **Im Browser** (`KRONE=1 node scripts/measure-ride.ts` nach dem Build, 2 CPUs mit `taskset -c 0,1`, Software-WebGL 960 × 540, Seed 1): eine Fahrt samt Einsteigen, Ab- und Aufsetzen und Aussteigen 21,3 s, unterwegs 28,4 Bilder je s (Median 33,3 ms, 95 % höchstens 50 ms, 9 bis 20 Bilder über 50 ms, höchstens 66,7 ms), `render` im Mittel 0,75 ms, 35 Stücke nachgebaut, kein Bild mit Loch; die Figur sitzt auf 118 verschiedenen Feldern (schräg fährt sie je Takt bis zwei Felder, die Runde hat 126). Im Stand an der Station 21,1 Bilder je s (der Blickrahmen zeigt dort den ganzen Riesenbaum).

### Budget

Gemessen nach dem Build: Welt-Paket Wald 65,5 KB (67 023 Bytes) über der Grenze 46,1 KB, nach der Regel auf gemessen + 10 % = 72,0 KB. Davon gut 12 KB eigene Teile der Gondel (Regeln, Modell, Bild, Töne) und gut 10 KB gemeinsame Teile der Fahrten im Bild (`curve`, `flight`, `glide-clock`, `track`), die der Kern nicht lädt und das Paket erstmals braucht (der Traktor in Aufgabe 7 braucht sie auch). Welt-Paket Fahrzeuge unverändert 12,3 von 12,8 KB (an der Fahr-Engine ist nichts neu), Kern 239,7 von 249,9 KB, vorab gespeichert ohne Three.js 1 121,7 KiB von 1 176,3 KiB (4,6 % Luft, nicht angehoben).

### Tests

`worlds/wald/mitwachsen-gondel.test.ts`: Eintrag (Schleife, immer da, Glitzi, Tempo wie der Zug, Signal eindeutig, im Paket), Farben (kein Rot, kein Aktionsgold); Lage über die Seeds der Stichprobe (Station und Baumscheiben begehbar und vom Bett erreichbar, unter freiem Himmel; Runde 110–140 Felder, geschlossen, ohne Kreuzung, ohne Knick an der Station, Höhepunkte über Damm, Krone und Lichtung; im Bild außerhalb der Hülle der Krone, über jedem feinen Baum, nie unter der Station; Höhe `flightTop` + 2); vom ersten Besuch an (auf der Station mit Gold, Hinführen, Baumscheiben zu Fuß); fahren (einsteigen, eine Runde, aussteigen neben der Station auch bei Druck, erste Fahrt gemerkt; drei Runden am Stück; Treffen aus der Gondel samt Speichern, höchstens ein Klang je Takt, gezählt je Takt der Fahrt); Glitzi fährt mit (mit der Wolkenwelt gebaut: Er folgt, sie steigt ein, unterwegs je Takt `aboard` auf ihrem Feld und die Gondel mit Platz `spare`, im Bild auf dem Hut, danach wieder freier Begleiter); Bild (Figur, Glitzi auf dem Hut, Bügel und Klemme am Seil immer, kein Pendeln seit #168 Aufgabe C2, reduziert in festen Bildern auf dem Bogen; **Bild für Bild über zwei Runden**: je 50 ms höchstens 0,45 Felder, Kurs höchstens 0,1, kein Ruck, sanft hinauf und hinab, an den Höhepunkten langsamer; Bilder der Höhepunkte; der junge Specht an der Krone neben der Gondel im Bild (2D und 3D, drei Fenster, Seeds der Stichprobe); **an jedem Höhepunkt zu sehen** in 2D und 3D auf drei Fenstern, in 3D nimmt der Durchblick Laub davor weg; Station und Baumscheiben); Töne (Pentatonik, leise, nichts im Takt, nach einer Pause still). `mitwachsen-ride-height.test.ts`: die Gondel fliegt über der Oberfläche und schneidet nie hinein (Seeds der Stichprobe, mit dem Schalter gebaut). Browser-Test „Spiel: Eichelgondel fährt eine Runde über die Wipfel, ohne Fehler“ (2D und 3D). Messung: `KRONE=1 node scripts/measure-ride.ts`.

### Offen

- Gute Nacht: Die Gondel fährt zur Bettzeit noch zur Station zurück und hält dann (Entwurf E): gebaut mit Aufgabe 8 (unten). Ein eigenes „Gute Nacht“ hat sie nicht, ihre Station steht nicht in Sichtweite des Betts.
- Die Krone ist der zweite Höhepunkt statt des ersten (oben, „Abweichung vom Entwurf“); mit dem Vater ansehen.
- Im Fenster der Browser-Tests (960 × 540) steht die Gondel in 2D in der Luft im oberen Viertel des Bilds (die Kamera folgt in 2D nur der Lage, nicht der Höhe); auf dem Tablet in der Mitte der oberen Hälfte.

## Aufgabe 7: Traktor (#147, 12.12.2026)

Gebaut auf Zweig `feat/147-wald-7`, gestapelt auf Aufgabe 6. Halte, Strecke und Fahrzeug in `worlds/wald/mitwachsen-traktor.ts` (`traktor` als `rules.vehicle`, das Pendel der Welt wie der Glutballon), der Weg über die Felder, die Glättung und das Tempo in engen Kurven in `mitwachsen-traktor-weg.ts`, Bild und Ton in `mitwachsen-traktor-look.ts`, das Modell in `src/data/games/worlds/wald/mitwachsen-traktor-model.ts`. Alles hinter `WALD_LIVE`; ausprobieren mit `?entwickler=wald&tor=1` (das Tor im Spechtbaum ist dann offen, die Fahr-Engine kommt mit).

### Halte

- **Am Waldbett** (`home`): im Kreis der Portale ums Bett (8,5 bis 11,5 Felder, `HALT_RING`), außerhalb der Wiese, der Sitz nicht auf dem Waldweg (dort liefe das Kind vom Gang zum Bett hinein und stiege ein), ein Platz 3 × 3 befahrbar und zwei Felder Raum ringsum. Versucht werden die vier nächsten am Futtertrog und die vier mit dem kürzesten Weg; er nimmt den mit den weitesten Kurven. Bleibt jede Kurve enger als 1,5 Felder (am Trog liegt die Wiese oft dicht am Dickicht), versucht er auch Plätze mit weniger Raum. Darunter ein flacher Strohfleck.
- **Auf der Lichtung** (`out`): am Portalstein des Waldes nach der Regel der Stellplätze (wie der Glutballon: zuerst auf der Linie vom Portalstein zum Tor, „Stein, Fahrzeug und Pfad in einer Linie“, außerhalb des Kreises der Portalsteine), dazu weg vom Basaltkreis des Glutballons (ein Feld Abstand). Die Regel steht seit dieser Aufgabe in `mitwachsen-ride-stand.ts` (`portalStand`): Die Pakete importieren einander nicht, so rechnen Ballon und Traktor nach derselben Regel. Neben dem Sitz, quer zur Strecke, ein **Strohballen** (`RideRoute.shedOut`, fest wie eine Wand), darunter der Strohfleck: der „Hofplatz“.
- **Platz im Kreis der Portale** (Prüfung des Plans): Halt, Traktor und Ballen liegen über die Seeds der Stichprobe auf keiner Plattform und keinem Halt, Sitz oder Warteplatz eines anderen Fahrzeugs, die Strecke führt durch keinen fremden Halt (Test). Für einen Schuppen oder große Hofdeko ist neben Schlitten, Zug, Ballon und Glitzi kein Platz; es bleibt beim Strohballen (Entwurf B).

### Strecke

Auf dem Boden (nicht `air`): Er hält vor Tieren auf der Strecke, nach 1 s hüpfen sie beiseite (wie Schlitten und Zug), und umherlaufende Tiere meiden seine Strecke.

1. **Durchs Tor im Spechtbaum** (`lanesOf`): gerade neben der Baumscheibe vorbei (quer 2, wie Glutballon und Schlitten; über die Torplatte nie), vom Ende des Gangs bis zwei Reihen vor der Platte, auf der Seite, hinter der er auf der Lichtung weiter schwingt (vor manchem Tor liegen Felsen oder ein Teich).
2. **Wald und Lichtung**: günstigster Weg über befahrbare Felder (`treeFrom`, acht Nachbarn, schräg nur ohne Ecke; befahrbar: Lichtung, Gang, Wald-Welt, höchstens eine Stufe, keine Wiese, kein Portal, keine Torplatte, nichts darauf außer flacher Zierde, kein Klangstein samt Nachbarn), lieber auf Wegen (Weltpfad, Waldweg) und in der Mitte zwischen Hindernissen (`costOf`); an jedem Halt drei Felder gerade an und ab.
3. **Geschwungen** (`bendOf`): die Treppe der Felder zweimal mit dem gleitenden Mittel geglättet (Fenster 8 Felder), wo er dabei samt Breite nicht auf befahrbarem Boden bliebe, weich schmaler; Ecken gerundet (`roundPath`, Halbmesser 4), die Felder längs des Bogens (`cellsAlong`).
4. **Tempo** wie Schlitten und Zug (`pace` 0,8), sanft an- und abfahren (`ease` 8), keine feste Dauer (`ticks` 20 bis 450 halten nur Ausreißer). In engen Kurven fährt er langsamer, damit er sich je Bild höchstens um 0,085 dreht (Anhänger und Traktor): weich langsamer an jeder engen Stelle samt dem Stück, auf dem der Traktor vor dem Anhänger dreht (`RideRoute.slow`), dazu die Stelle im Bild dort gestreckt (`RideRoute.seen`, `paced`). Neu in der Fahr-Engine: `RideRoute.both`, dann gelten `seen` und `slow` auch heim am selben Ort (der Glutballon und das Topfboot lesen sie weiter wie bisher).

### Bild

Zwei Körper, gleich in 2D und 3D: der **Traktor** in Grasgrün (`#5fae3a`) mit großen dunklen Hinterrädern, runden Kotflügeln, Motorhaube mit Grill und zwei Lampen, kurzem Auspuff (stumm, kein Rauch), offener Kabine mit hellem Dach, darauf der **alte Specht** (das Modell der jungen Spechte, etwas größer; seine kleine rote Kappe bleibt das einzige Rot am Traktor, Rot sonst im Wald nur an den Lichterketten und Äpfeln, #161) und hinten am Dach der **Wimpel „Blatt“**; dahinter der **Anhänger** aus Holz mit niedriger Bordwand: die Figur sitzt gut sichtbar darin, **Glitzi vorn auf der Bordwand** neben ihr (`TRAKTOR_PERCH`), hinten der Korb mit Heidelbeeren (blau, kein Rot), vorn die Deichsel. Der Traktor fährt 1,05 Felder vor dem Anhänger auf dem Bogen, der Anhänger schaut immer zu ihm: In der Kurve läuft er hinterher. Am Halt steht der Traktor in der Richtung der nächsten Fahrt; nach dem Ankommen schwenkt er in 1,2 s um den Anhänger herum dorthin (wendet, statt zu springen). Gold oben auf der Bordwand bis zur ersten Fahrt. Bei reduzierter Bewegung in Sprüngen von 4 Feldern auf den Feldern, ohne Wenden.

**Beerenkorb zum Futtertrog** (Entwurf B, „seine sichtbare Aufgabe“): Steigt das Kind am Waldbett aus, kippt der Korb, fünf Beeren fliegen nacheinander im Bogen in den Futtertrog (je weiter der Halt, desto länger und höher); seit der ersten Fahrt liegt dort ein Häufchen Heidelbeeren. Bei reduzierter Bewegung fliegt nichts, die Beeren liegen gleich im Trog.

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Einsteigen | leises „Tut“ A3 und ein Herz | einmal |
| Anfahren | weiches Brummen D3 → A3 (0,6 s, darunter D2) | Anfang jeder Fahrt, nie im Takt |
| Ankommen | A3, D3 | Ende jeder Fahrt |
| Aussteigen | still, ein Herz | einmal |
| Anstoßen, vor einem Tier warten, gegen den Traktor laufen | leises „Tut“ A3 | gedrosselt wie bei allen Fahrzeugen |
| Gute Nacht (im Lichtungsbett, Traktor in Sichtweite) | D2 ganz leise, zweimal | einmal |
| unterwegs, Winken, Beeren | stumm | – |

### Gemessen

Seeds 1–100, mit allen Paketen, Messung nicht im Repo:

- **Länge**: 91 bis 284 Felder (Median 130), längs des Bogens 74 bis 257 (Median 105).
- **Dauer** von Halt zu Halt (Phase `go`): 11,8 bis 40,1 s (Median 20,5 s), im Mittel 2,9 bis 6,7 Felder je s längs des Bogens (Median 5,5; der Glutballon 5,9 bis 7,3). Auf geraden Stücken 8 Felder je s wie Schlitten und Zug (Test Bild für Bild: 6,6 bis 9). Langsamer in engen Kurven auf 0 bis 55 % der Felder (Median 19 %). Seed 1: 136 Felder, 25,4 s; Seed 42: 91 Felder, 11,8 s.
- **Kurven**: engster Halbmesser im Median 2,8 Felder; unter 1 Feld in 5 von 100 Seeds (8, 37, 48, 59, 81: Felsen oder Bäume dicht vor dem Tor bzw. die Wiese dicht am Dickicht), dort fährt er am langsamsten.
- **Halte**: am Waldbett 9,1 bis 10,8 Felder vom Bett, 5 bis 14 Felder vom Futtertrog (Median 12: so weit fliegen die Beeren); auf der Lichtung 3 bis 11,4 Felder vom Portalstein (Median 3,2).
- **Rechenzeit** der Strecke (je Welt einmal, beim ersten Blick auf das Fahrzeug): 82 bis 460 ms in Node im Container (Median 122 ms).
- **Nach dem Review** (294b8d7, Seeds 1–100; die Zahlen oben sind der erste Stand): Halte und Warteplätze auf der Lichtung meiden jedes andere Fahrzeug (der Teil des Schlittens auf der Lichtung liegt dafür gemeinsam in `mitwachsen-ride-sled.ts`); die Glättung wird in Schritten von 0,25 statt 1 schmaler, die Deichsel bleibt in Kurven genau lang (`leadAt`), Strecken mit viel vollem Tempo gehen vor; der Traktor schwenkt auf der Seite weg vom Strohballen (mindestens 0,8 Felder Abstand in jedem Bild). Kurven enger als 1 Feld nur noch in **2 von 100** Seeds (37: eine Treppe enger Lücken auf der Lichtung, 48: dicht vor dem Tor). Der Halt am Waldbett liegt im Median **5 Felder vom Futtertrog**, in 99 Seeds höchstens 8 (Seed 48: 12). Rechenzeit der Strecke im Median **0,32 s**, 90 % bis 0,42 s, höchstens 2,4 s (Seed 48).

### Budget

Gemessen nach dem Build: Welt-Paket Wald 86,1 KB (88 198 Bytes) über der Grenze 72,0 KB, nach der Regel auf gemessen + 10 % = 94,7 KB (gut 20 KB eigene Teile des Traktors). Nach dem Review 93,1 KB (mit dem Teil des Schlittens auf der Lichtung), Grenze unverändert. Welt-Paket Fahrzeuge 12,4 von 12,8 KB, vorab gespeichert ohne Three.js 1 140,7 KiB von 1 176,3 KiB (3,0 % Luft, nicht angehoben).

### Tests

`worlds/wald/mitwachsen-traktor.test.ts`: Eintrag (Pendel, immer da, Glitzi, Tempo wie der Zug, keine feste Dauer, Signal eindeutig, im Paket mit Hinführen), Farben; Halte und Strecke über die Seeds der Stichprobe und die Regressions-Seeds (im tiefen Lauf 1–20: am Waldbett im Kreis der Portale, auf der Lichtung am Portalstein, Strohballen fest, Schritt für Schritt befahrbar, über keine Torplatte und keine Wiese, durch das Tor im Spechtbaum; Platz neben allen Plattformen und allen anderen Fahrzeugen, auch dem Glutballon; Warteplätze); nur mit offenem Tor; fahren (an beiden Halten vom ersten Besuch an, Traktor und Ballen fest, hin und zurück, erste Fahrt gemerkt, aussteigen in den ersten 2 s, Vorladen am Halt); **Bild für Bild** hin und zurück über die Seeds: je 50 ms höchstens 0,45 Felder (Anhänger und Traktor, auch am Halt und beim Wenden), Kurs höchstens 0,1, kein Ruck, Reisetempo 6,6 bis 9 Felder je s, sanft an- und abfahren; Bild (Strohflecken, Ballen, Gold bis zur ersten Fahrt, Specht auf dem Dach, fein, kein Rot außer der Kappe; Figur, Glitzi vorn auf der Bordwand, reduziert auf den Feldern; Beeren in den Trog); Töne (nur Einsteigen, Anfahren, Ankommen klingen, unterwegs still, Pentatonik, leise; Gute Nacht). `mitwachsen-dev.test.ts`: `?entwickler=wald&tor=1`. Browser-Test „Spiel: Traktor fährt vom Waldbett auf die Lichtung, ohne Fehler“ (2D und 3D).

### Offen

- Festfahrt (erste Heimfahrt mit Herbstblättern, die eigenen Rehkitze laufen mit, Entwurf B „Heimweg“): kommt mit der Öffnung (Aufgabe 9) oder danach; der Wimpel „Blatt“ ist schon von Anfang an da.
- Morgens am Bett, die Fahrt über `wayOut` bis auf die Baumscheibe und der Specht, der vom Dach ins Spechtloch fliegt: Aufgabe 9.
- Seit dem Review bleibt nur in 2 von 100 Seeds (37, 48) eine Kurve enger als 1 Feld (oben); dort fährt er sehr langsam, die Drehung je Bild kann über 0,1 gehen. Mit dem Vater ansehen, ob das stört.
- Die Beeren fliegen seit dem Review im Median 5 Felder weit in den Trog, in Seed 48 12 Felder (enges Tor); dem Vater vorlegen.
- Die Rechenzeit der Strecke (Median 0,32 s, bis 2,4 s in Node) auf Jonas' Gerät messen, wenn das Tor offen ist.
- Glutballon und Topfboot lesen `seen` heim weiter ab dem Start (ihr Bild ist darauf abgestimmt); richtig wäre wie beim Traktor (`RideRoute.both`).

## Aufgabe 8: Wetter, Abend, Gute Nacht (#147, 12.12.2026)

Gebaut auf Zweig `feat/147-wald-8`, gestapelt auf Aufgabe 7. Die Wetterreihe steht im Kern (`mitwachsen-weather.ts`), wo und wann im Paket in `worlds/wald/mitwachsen-wald-wetter.ts`, Bild und Ton in `mitwachsen-wald-wetter-look.ts`, gleich in 2D und 3D (Körper am Haken `View2D.bodies`). Alles hinter `WALD_LIVE`; ausprobieren mit `?entwickler=wald`.

### Wetter

Eigene Reihe `wald` (Salz 67), je Abschnitt von 5 Minuten, weich über 20 s überblendet, jeder Tag beginnt mit Sonnenflecken:

| Wetter | Anteil | Bild | Ton |
| --- | --- | --- | --- |
| **Sonnenflecken** (`sun`, der Normalzustand) | 50 % | blasse, warme Lichtflecken auf jedem sechsten freien Feld Waldboden bis 7 Felder um die Figur (höchstens 14, durchscheinend); jeder wandert langsam eine kleine Runde (24 s, höchstens 0,35 Felder). Im Wind und im Regen blassen sie aus, nachts keine | stumm |
| **Blätterwind** (`leaves`) | 25 % | bis zu 12 Blätter in Gold, Bernstein und Grün lösen sich aus Kronenhöhe, wehen gut drei Felder mit dem Wind und sinken pendelnd; der Laubhaufen bekommt obenauf bis zu drei neue Lagen; die Bäume wiegen sich stärker (`windAt`) | stumm |
| **Herbstregen** (`drizzle`) | 25 % | bis zu 22 Tropfen fallen senkrecht aus den Kronen auf freien Waldboden, das Licht ist nur leicht gedämpft (kein grauer Himmel); danach glänzen 1,5 Minuten Pfützen (hellblau mit Glanzstreifen, auf jedem dreizehnten freien Feld) | stumm |

Kein Gewitter, kein Nebel, keine Leuchtpilze, keine Glühwürmchen; die Tiere suchen keinen Schutz. Bei reduzierter Bewegung und „Kamera bewegen: aus“ keine Teilchen: keine Blätter und Tropfen, die Sonnenflecken stehen still, Laubhaufen und Pfützen bleiben.

### Abend

Ab 20 Minuten wird das Licht golden (der Abend des Kerns). Dazu im Wald:

- Die Sonnenflecken werden golden (`#f0cc5a`) und lang quer im Bild: Das Licht fällt schräg durch die Kronen.
- Fenster und Laterne am Baumhaus leuchten warm mit Halo, sobald es abendlich genug ist (`RideAt.lit`) und die ganze Nacht, bis zur guten Nacht.
- Die jungen Spechte ducken sich in ihre Löcher (ab dem warmen Licht, nachts und im Schlaf; `View2D.away`, `duckedAt`).
- Das Rehkitz legt sich ins Farn: neu im Kern `Species.lies`, dann zeigt `curledOf` ab dem Abend der Szene sein liegendes Modell (`REH_LIES`: Beine untergeschlagen, Kopf oben, Augen offen), in 2D und 3D, solange sein Körper auf seinem Feld ruht (`atRest`: kein Hüpfer, kein Gleiten, kein Trick); folgt es der Figur, steht es. Am Abend für die Regeln (`State.late`, ab 25 min) läuft es nicht mehr umher und bleibt liegen (`liesStill` über `staysPut` in `tick`); davor, im ersten goldenen Licht, steht es zu jedem Schritt kurz auf.

**Abweichung vom Entwurf:** „Das Waldkauz-Küken öffnet die Augen“ ist nicht gebaut; das Küken schaut am Tag schon mit großen Augen (Modell aus Aufgabe 4), ein Modell mit geschlossenen Augen am Tag hätte das erste Treffen verändert. Es legt sich als Einziges nicht schlafen (`curls` nur für das Rehkitz).

### Gute Nacht am Waldbett

Ein Geräusch, ein Bild (der Satz „Gute Nacht, Riesenbaum.“ kam mit den Texten, Aufgabe 10, unten):

- **Geräusch:** nach dem Schlaflied einmal das leise „hu-hu“ des Waldkauzes, E4 dann C4 (`HUHU`, `View2D.goodNight` über `waldNight`). Es läuft unter der Kennung des Traktors, der am Waldbett steht (`GoodNight.id`): Sein „Licht aus“ ist das Licht im Baumhaus. Am Lichtungsbett sagt weiter der Traktor in Sichtweite gute Nacht (Aufgabe 7).
- **Bild:** Nach dem Ruf werden Fenster und Laterne dunkel (`#5e5038`, kein Halo). Nach dem Ruf, wenn das Licht aus ist, und einer kleinen Pause (0,3 s) löst sich ein einzelnes goldenes Blatt (`LEAF_FALL.from` aus dem Plan der guten Nacht, `bedtime`: 3,28 s nach dem Einschlafen) von der Krone des hohlen Baums, segelt in 3,2 s pendelnd auf die Bettdecke und bleibt dort, bis die Figur aufwacht. Bei reduzierter Bewegung liegt es gleich da.
- Danach klingt nichts mehr.

### Gondel zur Bettzeit

Entwurf E „Ins Bett“: Wird es unterwegs Bettzeit (`State.late`, neu lesbar als `Rider.late`), fährt die Eichelgondel nur die laufende Runde zu Ende und hält an der Station (`krone.pass` streicht die übrigen Runden); wer zur Bettzeit einsteigt, fährt eine Runde, auch wenn eine Baumscheibe mehr wählte. An der Fahr-Engine ist nichts neu.

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Gute Nacht im Waldbett | „hu-hu“ des Waldkauzes E4 C4 (Sinus, 0,035 und 0,03, gleitet ganz leicht abwärts) | einmal |
| Sonnenflecken, Blätterwind, Herbstregen, Pfützen, Laubhaufen, Licht im Baumhaus, das Blatt der guten Nacht | stumm | – |

### Gemessen

- **Zehn Minuten Stillstand am Waldbett** (Seed 1, beim ersten Besuch, über zwei Wetter-Abschnitte): kein Ruf, nichts klingt von selbst, kein Takt; hin und her höchstens zwei Rufe je Ding, kein Takt, und Glitzi führt (`mitwachsen-ruhe.test.ts`).
- **Anteile** über Seeds 1–30, je 4 Tage zu 20 Abschnitten: Sonnenflecken über 42 %, Blätterwind und Herbstregen je über 18 % (Test).
- **Bilder** (Seed 1, 2D und 3D, im Container): Sonnenflecken, Blätter, Tropfen und Pfützen und die goldenen Flecken am Abend sind am Waldbett zu sehen; die Blätter sind klein (0,22 × 0,16 Felder) und fallen eher als Punkte auf.

### Budget

Gemessen nach dem Build: Welt-Paket Wald 98,7 KB (101 029 Bytes) über der Grenze 94,7 KB, nach der Regel auf gemessen + 10 % = 108,5 KB (gut 5 KB eigene Teile: Sonnenflecken, Blätter, Tropfen, Pfützen, Laubhaufen, Licht im Baumhaus, Blatt und Ruf der guten Nacht). Kern 240,9 von 249,9 KB. Vorab gespeichert ohne Three.js 1 150,5 KiB von 1 176,3 KiB: 2,2 % Luft, unter 3 %, darum nach der Regel auf gemessen + 10 % = 1 265,6 KiB (`PRECACHE_BUDGET`).

### Tests

`worlds/wald/mitwachsen-wald-wetter.test.ts`: Wetterreihe (Anteile, jeder Tag mit Sonnenflecken, die anderen Gegenden unverändert, weich, Pfützen 1,5 Minuten nach dem Regen, kein Schutz, mehr Wind im Blätterwind); Bild über die Seeds der Stichprobe (Sonnenflecken nur auf freiem Waldboden um die Figur, durchscheinend, höchstens 14; wandern je Bild fast nicht, in 12 s ein Stück, reduziert still; am Abend golden und lang, nachts keine; Blätterwind mit Blättern und wachsendem Laubhaufen, reduziert und `calm` ohne Blätter; Herbstregen mit Tropfen auf freiem Waldboden, danach Pfützen, reduziert ohne Tropfen; außerhalb des Walds nichts; kein Rot, kein Aktionsgold); Abend (Licht im Baumhaus mit Halo, Spechte im Loch über `away`, das Rehkitz liegt, folgt es, steht es; liegt nie, während es zum nächsten Feld hüpft, und bleibt am Abend der Regeln auf seinem Feld); Gute Nacht (einmal „hu-hu“ E4 C4, leise, Pentatonik, Kennung des Traktors; danach Licht aus; das Blatt löst sich erst, wenn der letzte Ton des Rufs verklungen und das Licht aus ist, segelt auf die Decke und bleibt, reduziert gleich da); Gondel zur Bettzeit (drei Runden gewählt, unterwegs Bettzeit: eine Runde; zur Bettzeit eingestiegen: eine Runde). `mitwachsen-ruhe.test.ts`: zehn Minuten am Waldbett, stehend und hin und her. Browser-Test „Spiel: Wetter und Abend in der Wald-Welt, ohne Fehler“ (2D und 3D: Tropfen, Blätter, Sonnenflecken, am Abend golden und Licht im Baumhaus, reduziert keine Tropfen).

### Offen

- Waldkauz-Küken öffnet am Abend die Augen: nicht gebaut (oben, „Abweichung vom Entwurf“); mit dem Vater ansehen, ob es fehlt.
- Das Rehkitz liegt auf dem Waldboden, ein Farn darunter ist nicht gezeichnet.
- Gute Nacht am Waldbett mit Jonas ansehen: ob das „hu-hu“ leise genug ist und ob er das Blatt auf der Decke sieht (in 3D hängt die Kamera am Bett weit zurück, Aufgabe 5).
- Der Traktor am Waldbett sagt keinen eigenen Ton zur guten Nacht (nur ein Geräusch, Entwurf E „ein Geräusch“); sein „Licht aus“ ist das Licht im Baumhaus.

## Aufgabe 9: Öffnung (#147, 12.12.2026)

Gebaut auf Zweig `feat/147-wald-9`, gestapelt auf Aufgabe 8. Alles hinter `WALD_LIVE`; ausprobieren mit `?entwickler=wald&specht=1` (der Specht ist fällig, die Figur wacht im Lichtungsbett auf; `&bett=eis|hoehle|lava|wolken` für die anderen Betten, `&abend=1` für die Bettzeit). Ohne Schalter bleibt die Welt des Kindes Feld für Feld gleich (Abdruck-Test aus Aufgabe 0 grün).

Die offene Frage der Bildrate in 3D auf Jonas' Gerät (Aufgabe 3, im Issue „blockierend vor Aufgabe 9“) ist damit nicht beantwortet: Sie bleibt beim Vater, das Freischalten (Aufgabe 12) wartet darauf.

### Schlüssel und Auslöser

- **Schlüssel:** `GATES.wald.opens` ist ein Getter wie beim Lavator: mit Schalter `{ key: 'specht', after: 'lava' }`, ohne `'never'`. Der alte Specht ist eine eigene Art (`specht` in `WALD_BEINGS`, `src/data/games/mitwachsen-wald.ts`), nie in der Leiste (keine Art in `REGIONS`), sein Modell sind die jungen Spechte (etwas größer), sein Umriss steht in „Noch nicht“.
- **Auslöser** (Entwurf B, Empfehlung): Jede Art der erreichten Welten ist getroffen, Wolken- und Lava-Welt eingeschlossen (`OPENING.wald`, „getroffen“ wie die Leiste; die Lavaschwimmer zählen auch vom Topfboot aus). Dann holt das Spiel das Paket der Wald-Welt schon vor ihrem Tor (`waldWanted` in `mitwachsen-pack.ts`, `TRIGGERS` in `mitwachsen-packs.ts`), und beim nächsten Einschlafen in irgendeinem Bett wird der Specht fällig (`spechtWanted`, `worlds/wald/mitwachsen-specht.ts`).
- **Offene Tore fragen nie nach Wald-Arten:** Glitzi (`OPENING.wolken`), Pünktchen (`OPENING.lava`) und der Specht selbst (`OPENING.wald`) überspringen die Wald-Welt, auch wenn ihr Tor offen ist (Test über jede fehlende Art).
- **Spielstand:** `packs.wald.specht` (`faellig`, `offen`; `schlaeft` zur Bettzeit) und `packs.wald.bett` (das Bett, an dem morgens der Traktor wartet). Er liegt im Kern (`mitwachsen-specht-save.ts`), weil auch die Wolkenwelt ihn liest (Glitzis kurzer Flug, unten); kein neues Format.

### Nacht und Morgen, von jedem Bett aus

| Schritt | Was passiert | Ton |
| --- | --- | --- |
| Nacht | Ein goldenes Eichenblatt (`#e8b84a`) löst sich 1 s nach dem Einschlafen über dem Bett und segelt in 3,2 s pendelnd auf die Decke; dort liegt es bis zum Aufwachen. Bei reduzierter Bewegung liegt es gleich da | stumm |
| Morgen | Der Traktor steht neben genau dem Bett, in dem das Kind einschlief (`seatAt` in `worlds/wald/mitwachsen-traktor-tor.ts`: das freie Feld am nächsten bei „rechts daneben, ein Feld nach vorn“, höchstens 7 Felder vom Bett, ein Platz 3 × 3, wo er fährt, nie auf Glitzis Kissen, ohne Strohfleck). Auf dem Kabinendach klopft der Specht einmal „tock-tock-tock“. Glitzi führt hin (`torSight`, Vorrang) | G3 A3 C4, einmal |
| Einsteigen | Das Kind läuft in den Anhänger; Glitzi setzt sich vorn auf die Bordwand (sein Platz `perch`, wie im Pendel) | Tut, Brummen beim Anfahren (gebaut) |
| Fahrt | Auf dem Boden aus der Welt des Betts durch Gang und Tür ihres Tors hinaus (wie der Glutballon, `wayOut`; hier über die günstigsten Felder, `treeFrom`), quer über die Lichtung und gerade auf die Baumscheibe; davor wird er weich langsamer und hält mit dem Anhänger auf ihr | stumm |
| Ritual, danach | Unten, „Das Ritual“. Danach fährt er weich wieder an, durch den Stamm und den Waldweg bis an seinen Halt am Waldbett; die Figur steigt aus, die Wald-Welt ist offen (`offen`), er pendelt ab jetzt | zwei Töne beim Ankommen (gebaut) |

- **Weg** (`torRoad`): wo das Pendel fährt (Lichtung, Gang, Wald-Welt), dazu die Welt des Betts mit ihrem offenen Tor; nie auf eine andere Torplatte, kein Unterstand, kein Halt einer Bahn; Wiese, Gleis, fremde Strecken, Plattformrand und Schilf nur mit Aufpreis, wo es sein muss (in Seed 19 schließen Plattform und Torplatte die Bucht des Eistors fast). Das gerade Stück über die Baumscheibe beginnt bis zu 6 Reihen vor ihr (liegt dort ein Teich vor dem Tor, näher) und reicht 3 Reihen hinter die Tür; dort glättet `bendOf` kaum (`pin`), so fährt der Anhänger genau darüber.
- **Glätte und Tempo** wie das Pendel: geglättet und gerundet (`bendOf`, `paced`, `sharpAt`), `pace` 0,8 wie Schlitten und Zug, keine feste Dauer. Neu in der Fahr-Engine: Ein Halt unterwegs ist für Strecken mit `ease` sanft (`holdRamp` in `src/lib/games/hold-ramp.ts`: über 8 Felder davor bis `CRAWL` langsamer, danach ebenso weich an, `Ride.held`); der Zug ohne `ease` hält wie bisher.
- **Sonderfall Wolkenbett** (Entscheidung J 3 b): Über die Treppe der Wolkenwelt fährt kein Rad. Liegt Glitzi am Wolkenbett und wartet der Specht (`spechtWaits`), fliegt er das Kind vom Kissen durch Gang und Tür nur bis zum Fuß der Treppe auf der Lichtung (`footRoute` in `worlds/wolken/mitwachsen-flight.ts`, das Ende von `wayOut`) und steht dort als Begleiter neben ihm; der Traktor wartet 4 Reihen weiter auf der Lichtung (`footSeat`, mindestens 3 Felder von Glitzis Landeplatz) und fährt wie oben. Sein Morgen-„tock-tock-tock“ klopft der Specht erst, wenn Glitzi das Kind dort absetzt (einmal je Landung), nicht beim Aufwachen in der Wolkenwelt: Klopfen gibt es nur, wo das Kind den Traktor sieht. Schläft der Specht seit dem Abend (`schlaeft`, „ins Bett“-Zeit oder Abend vor dem Einsteigen), wartet er nicht (`spechtWaits` ist dann falsch): Glitzi fliegt wie sonst heim ans Bett der Lichtung, kein Flug an den schlafenden Traktor fern jedem Bett; am nächsten Spieltag wieder zum Fuß der Treppe.
- **Bettzeit** (die gebaute Boten-Regel): Schläft das Kind zur „ins Bett“-Zeit ein, kommt der Specht schlafend (`schlaeft`, geduckt auf dem Dach, `SPECHT_NAP`); der Traktor schläft mit (`Vehicle.asleep`: Anstoßen zeigt nur „Zzz“, still, niemand steigt ein), Glitzi lockt nicht. Am nächsten echten Spieltag wacht er auf (`dawnWald`). Wird es Abend, bevor das Kind einsteigt, steckt er ebenso den Kopf ins Gefieder. Schläft das Kind vor der Fahrt in einem anderen Bett, wartet der Traktor morgens dort.
- **Nach dem Laden mitten in der Fahrt** (das Ritual ist nicht gespeichert): Ist das Tor noch zu, wartet der Traktor wieder am Bett; ging es schon auf, ist der Specht `offen`, und der Traktor pendelt.

### Das Ritual am Spechtbaum

`worlds/wald/mitwachsen-ritual.ts` (`rules.ritual`), Muster der Glutkaskade, Zustand in `State.heave` mit dem Tor `wald` (nicht gespeichert):

| Schritt | Bild | Zeit | Ton |
| --- | --- | --- | --- |
| Ankommen | Der Anhänger steht auf der Baumscheibe, das Kind sitzt darin. Im Vorspiel dreht die Kamera zur Front (`leadTicks`), der Specht fliegt im Bogen vom Kabinendach ins Spechtloch (`spechtFlight`) und bleibt danach im Nest (das Dach ist leer, `SPECHT_FLY`) | Vorspiel | hohler Ton der Baumscheibe (gebaut; im Fahrzeug klingt die Platte sonst nicht, darum spielt ihn das Ritual) |
| Drei Klopfer | Im Bild des Torhauses klopft der Specht, ein grünes Licht läuft über die Tür, je eine Rindenbahn gleitet in den Stamm (`waldAjar` führt `KNOCK` = 0,1, 0,4, 0,7 des Öffnens) | Takt 4, 14, 25 von 35 (3,5 s) | „tock“ G3, A3, C4 |
| Offen | Das Tor ist offen (Ereignis `gate`, gleich gespeichert), ein paar Blätter in Grün und Gold, ein Herz | 3,5 s | Vogellied E5 G5 A5 G5 E5, einmal |
| Hinein | Noch 3 s (`HEAVE_END`), dann fährt der Traktor weiter | – | – |

Jede Taste lässt die Figur im Anhänger hüpfen, nie ein Fehlerton. Zu Fuß auf der Baumscheibe geht das Tor nie auf.

### „Noch nicht“ an der Baumscheibe

`lacks` (`worlds/wald/mitwachsen-specht-look.ts`): die erste noch nicht getroffene Art (alle erreichten Welten samt Wolken und Lava), sonst der Umriss des alten Spechts (er kommt mit dem Traktor). Nicht, solange das Kind im Traktor sitzt oder das Ritual läuft; mit offenem Tor oder ohne Schalter nichts davon. Kein Zähler, kein Rot.

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Morgen: der Specht auf dem Dach | „tock-tock-tock“ G3 A3 C4 (Dreieck, 0,12) | einmal je Morgen |
| Ritual: Halt auf der Baumscheibe | ihr hohler Ton (gebaut, `plateTones`) | einmal |
| Ritual: drei Klopfer | „tock“ G3, A3, C4 | je Klopfer einmal |
| Ritual: offen | Vogellied E5 G5 A5 G5 E5 (Sinus, 0,04) | einmal |
| Nachtblatt, Flug ins Spechtloch, Einnicken, der schlafende Traktor („Zzz“) | stumm | – |

### Gemessen

- **Strecken** über Seeds 1–100, von jedem der fünf Betten (500 Fahrten): alle da. Länge in Feldern (min / Median / max): Lichtung 115 / 164 / 311, Schneebett 172 / 289 / 370, Grottenbett 190 / 306 / 535, Kachelofen-Bett 139 / 269 / 419, Wolkenbett (ab dem Fuß der Treppe) 114 / 208 / 362. Bei 8 Feldern je Sekunde sind das gut 14 s bis 67 s Fahrt, dazu das Ritual (Vorspiel, 3,5 s, 3 s). Die Grotte ist die längste: Ihr Gang darf um eine Ecke.
- **Glätte** (Seeds 7, 42, 2026 von Lichtung, Grotte und Lava-Welt): je Bild höchstens ein knappes halbes Feld, Kurs je Bild unter 0,1, kein Ruck; vor dem Halt auf der Baumscheibe und beim Wiederanfahren unter 0,4 des Reisetempos.

### Budget

Gemessen nach dem Build: Welt-Paket Wald 110,2 KB (112 876 Bytes) über der Grenze 108,5 KB, nach der Regel auf gemessen + 10 % = 121,3 KB (gut 11 KB eigene Teile: Specht, Fahrt von jedem Bett mit eigener Wegsuche, Halt auf der Baumscheibe, Ritual, Nachtblatt, Flug, Töne). Lava-Welt 134,7 von 134,8 KB (unverändert; darum teilt sie die Regel der Plätze neben dem Bett nicht, `mitwachsen-bedside.ts`), Wolkenwelt 91,9 von 96,8 KB, Fahrzeuge 12,6 von 12,8 KB, Kern 241,1 von 249,9 KB. Vorab gespeichert ohne Three.js 1 161,9 KiB von 1 265,6 KiB. ESLint-Grenze der Fahr-Engine nach der Regel: gemessen 423 Zeilen, Grenze 465.

### Tests

`mitwachsen-specht.test.ts` (im Kern, weil es Wald-Welt und Glitzi zusammen prüft): Schlüssel nur mit Schalter, Auslöser (getroffen genügt, samt Wolken und Lava, ohne Wald-Arten, Tor zu), offene Tore fragen nie nach Wald-Arten, Spielstand; je Bett fällig beim Einschlafen, Nachtblatt stumm auf der Decke (reduziert gleich da), morgens „tock-tock-tock“ und der Traktor neben genau diesem Bett (Wolkenbett: am Fuß der Treppe), Glitzi führt hin; Glitzis Kissen wie in der Wolkenwelt; neues Bett vor der Fahrt; Bettzeit (Specht schläft, Traktor schnarcht still, am nächsten Spieltag wach); Abend vor dem Einsteigen; ohne Schalter nichts; an jedem Bett Platz für den Traktor und eine Strecke, dazu Glitzis Flug zum Fuß (je Seed, im tiefen Lauf Seeds 1–100, sonst die üblichen Seeds); Wolkenbett zur „ins Bett“-Zeit und am Abend vor dem Einsteigen (Glitzi fliegt heim, am nächsten Spieltag zum Fuß); das Klopfen am Wolkenbett erst beim Absetzen am Fuß; Strecken von jedem Bett (Seeds 7, 42, 2026: auf dem Boden, über keine fremde Torplatte, Halt auf der Baumscheibe, durch die Tür bis ans Waldbett, nur die Welt des Betts, Lichtung und Wald); Glitzis Flug zum Fuß der Treppe; **Ablauf aus jedem Bett** bis ans Waldbett (Glitzi auf der Bordwand, Halt auf der Baumscheibe, Flug ins Loch, drei Klopfer, offen, ein Vogellied, niemand steigt um, `offen`, Pendel); Töne; „Noch nicht“; zu Fuß geht das Tor nie auf; Laden mitten in der Fahrt; Bild für Bild (Seeds 7, 42, 2026). `src/lib/games/hold-ramp.test.ts`, `mitwachsen-dev.test.ts` (`&specht=1`), `mitwachsen-wald-live.test.ts` (Schlüssel mit Schalter). Browser-Test „Spiel: Traktor fährt vom Bett über die Baumscheibe ins Waldbett, ohne Fehler“ (2D und 3D).

### Offen

- Bildrate in 3D auf Jonas' Gerät (Aufgabe 3) bleibt beim Vater. Seine Rückmeldung zum Riesenbaum (sehr groß und schön, aber über die Wurzeln kommt man nicht, und vom Baum sieht man nichts, weil er so hoch ist) ist mit Aufgabe 5 umgesetzt: Wurzeln begehbar, Baum niedriger und vorn zurückgesetzt, Blickrahmen vom Bett und vom Ringweg (oben, Aufgabe 5).
- Aus der Grotte dauert die Fahrt bis gut eine Minute (bis 535 Felder): mit Jonas ansehen, ob ihm das zu lang ist.
- Festfahrt des Traktors (Herbstblätter, Rehkitze laufen mit) ist nicht Teil dieser Aufgabe (offen aus Aufgabe 7).
- Die Geschichte `wald-offen` und ihr Klangstein kamen mit Aufgabe 10 (unten).

## Aufgabe 10: Texte (#147, 12.12.2026)

Gebaut auf Zweig `feat/147-wald-10`, gestapelt auf Aufgabe 9. Alles hinter `WALD_LIVE`; ausprobieren mit `?entwickler=wald` (der Klangstein an der Ankunft) oder `?entwickler=wald&specht=1` (nach dem Ritual erzählt der Stein vor dem Tor die zweite Fassung). Ohne Schalter bleibt die Welt des Kindes Feld für Feld gleich (Abdruck-Test aus Aufgabe 0 grün): Das Tor im Spechtbaum geht dort nie auf, sein Stein erzählt weiter nur die erste Fassung, und die Wald-Welt wird nicht gebaut.

### Die Geschichte am offenen Spechtbaum

- **Text** (`wald-offen`, Titel „Am offenen Spechtbaum“, in `src/data/games/mitwachsen-story-texts.ts` und wortgleich in `docs/games/mitwachsen.md`, Abschnitt „Klangsteine und Geschichten“), wortgleich aus dem Entwurf, Abschnitt C:

  > Das Tor im Spechtbaum ist offen. Der Specht hat es aufgeklopft: tock, tock, tock. Dahinter steht ein Riesenbaum, so hoch wie ein Haus mit vielen Stockwerken. Rund um ihn wohnen das Reh, der Frischling, der Biber und noch mehr Waldtiere. Und über den Bäumen schwebt eine kleine Eichel-Gondel.

- **Melodie** (`mitwachsen-stories.ts`): dieselbe wie die erste Fassung (`WALD_MELODY`: dreimal klopft der Specht tief G3, dann singt ein Vogel E5 G5 A5 G5 E5; Dreieck, unter 5 s, Pentatonik). Kein neuer Ton.
- **Der alte Text bleibt wortgleich** („Tor zum Wald“, mit Reh und Specht); ein Test hält ihn fest. Anders als bei Eis, Höhle und Lava beginnt die zweite Fassung nicht mit dem ersten Satz der ersten: Der Entwurf gibt den Text so vor, und er ist entschieden.
- **Wer sie erzählt** (`told`, `openStory`): Ist das Tor im Spechtbaum offen, erzählt der Stein davor auf der Lichtung die zweite Fassung, sonst die erste. In der Wald-Welt steht ein eigener **Klangstein an der Ankunft** (`WALD.gateStone` (14, −29), Art `klangstein` im Grundriss, fest, in Höhe des Bodens, zu Fuß erreichbar, fern vom Zuhause): rechts vorn, acht Felder neben dem Waldweg. Näher am Weg (der Entwurf hatte (7, −32)) wich der Traktor dem Stein aus und fuhr aus dem Kachelofen-Bett zu langsam (Seed 2026: Reisetempo 5,8 statt mindestens 6,6 Felder je Sekunde); er hält drei Felder Abstand zu allem Festen. Glitzi führt zu ihm wie zu jedem noch nicht gehörten Stein (gebaut).
- **Zum Vorlesen** (Platz für die Stimme des Vaters, `WALD_LINES`/`WALD_VOICES` in `src/data/games/worlds/wald/mitwachsen-wald-saetze.ts`, noch ohne Aufnahme, nicht im Spiel geladen): zur guten Nacht am Waldbett nach dem „hu-hu“ des Kauzes „Gute Nacht, Riesenbaum.“ (Entwurf E, „ein Satz“). Weitere Sätze nennt der Entwurf nicht.

### Töne dieser Aufgabe

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Hineinlaufen in den Klangstein an der Ankunft oder vor dem offenen Tor | Melodie der Wald-Geschichte (gebaut, dieselbe wie am geschlossenen Tor) | einmal je Hineinlaufen, noch einmal hält an |

### Tests

`mitwachsen-stories.test.ts` („die Wald-Geschichte hat zwei Fassungen“: erste wortgleich, zweite wortgleich aus dem Entwurf, gleiche Melodie, die genannten Tiere wohnen im Baumwald, nichts, was weh tut; Doku wortgleich), `mitwachsen.test.ts` (`told` und `openStory` für das Tor im Spechtbaum), `worlds/wald/mitwachsen-wald.test.ts` („Klangstein des Tors rechts vorn an der Ankunft“ je Seed: fest, in Höhe des Bodens, erreichbar, fern vom Zuhause, nicht am Wasser, nur einer), `worlds/wald/mitwachsen-wald-orte.test.ts` (er antwortet beim Hineinlaufen mit `wald-offen`, je Seed; steht in der Liste „kein stummer Platz“), `src/data/games/worlds/wald/mitwachsen-wald-saetze.test.ts` (der Satz wortgleich hier). Die Glätte des Traktors aus jedem Bett (`mitwachsen-specht.test.ts`) bleibt grün.

### Offen

- Text und Satz einsprechen (`voice` in `STORIES`, `WALD_VOICES`); der Text kommt aus dem entschiedenen Entwurf, vorgelesen hat ihn Jonas noch nicht.

## Aufgabe 11: Doku (#147, 12.12.2026)

Zweig `feat/147-wald-11`, gestapelt auf Aufgabe 10. Nur Doku und ein Test, der sie mit dem Code abgleicht; am Spiel ändert sich nichts (Abdruck-Test aus Aufgabe 0 grün). Angeglichen: dieser Plan (Stand, Tabelle der Aufgaben, Zahlen aus dem Review von Aufgabe 7, Rückmeldung zum Riesenbaum als erledigt, die vollständige Liste der Töne, offene Punkte vor dem Freischalten), der Spec-Abschnitt „Die Wald-Welt“ (Zeilen „Töne der Wald-Welt“ und „Otter nach dem Wald“), `docs/todo.md` (Aufgaben 0–11 gemergt, Otter), `lavawelt.md` Aufgabe 0 und Abschluss (Otter nach dem Wald), `mitwachsen.md` (Wasserwelt als siebte Welt).

### Der Baumwald auf einen Blick (was in den Aufgaben 0–10 gebaut ist)

| Bereich | Was das Kind erlebt | Aufgabe |
| --- | --- | --- |
| Öffnung | Hat es jede Art aller erreichten Welten getroffen (Wolken und Lava eingeschlossen) und schläft in irgendeinem Bett, segelt nachts ein goldenes Eichenblatt auf die Decke. Morgens steht neben genau diesem Bett der grüne Traktor mit dem alten Specht auf dem Dach (am Wolkenbett fliegt Glitzi es erst zum Fuß der Regenbogentreppe). Es steigt in den Anhänger, Glitzi setzt sich vorn auf die Bordwand, der Traktor fährt ohne Umsteigen bis auf die Baumscheibe, der Specht klopft das Tor dreimal auf, ein Vogel singt, und der Traktor fährt durch den Stamm bis ans Waldbett. Zur Bettzeit schlafen Specht und Traktor bis zum nächsten Spieltag. Vorher zeigt „Noch nicht“ an der Baumscheibe die fehlende Art | 9 |
| Grundriss | Runder Waldkessel (gut 3 500 begehbare Felder: im Grundriss 3 522 in Aufgabe 1, 3 527 seit Aufgabe 5 mit begehbaren Wurzeln, in der Welt mit den Orten gemessen 3 560 und 3 585; kein Feld weiter als 80 Schritte vom Bett, gemessen seit Aufgabe 5 höchstens 75, beim gedrehten Bett 80) mit dem Riesenbaum auf einem Hügel, Ringweg aus Laub und Sand, Bach mit Trittsteinen und Biberdamm, Biberteich, Blätterlichtung, Eichenhain, Kauzbaum, Tannenecke; Waldbett im hohlen Baumfuß mit Baumhaus, Laterne und Blätterdecke; ringsum Tannendickicht, das freundlich antwortet | 1, 2, 3 |
| Riesenbaum | Goldene Krone aus Büscheln (2,4 bis 6,4 Blöcke über dem Hügel, vorn zurückgesetzt), vier Spechtlöcher vorn, begehbare Wurzeln und der Wurzelbogen; vom Bett und vom Ringweg nimmt die Kamera den ganzen Baum mit ins Bild; Laub und Stamm werden über Figur, Tieren und Fahrzeugen durchsichtig | 3, 5 |
| Tiere | acht Arten zu je vier (Rehkitz, Specht, Frischling, Biber, Eichelhäher, Waldkauz-Küken, Waschbär, Zapfling), je ein Ruf und ein Trick beim ersten Treffen, Lieblingsorte (Biberburg, Weidenstumpf, Spechtlöcher), Eicheln im Futtertrog | 4 |
| Orte | Wurzelbogen, Rindenschiffchen mit dem Biber am Landeplatz, Laubhaufen, Klanghölzer, Zahlenpfad 1–5, Beerenhecken, Biberteich, Klangstein an der Ankunft; jeder Ort antwortet, Glitzi führt hin | 5, 10 |
| Eichelgondel | Rundfahrt über die Wipfel und hinter der Krone herum (126 Felder, gut 17 s je Runde), Baumscheiben 1–3 wählen die Runden, Glitzi oben auf dem Eichelhut, Tiere unten sind im Vorbeifahren getroffen | 6 |
| Traktor | Pendel zwischen Waldbett und Lichtung, der Specht auf dem Dach, Glitzi auf der Bordwand, Beeren fliegen in den Futtertrog | 7 |
| Wetter und Abend | Sonnenflecken, Blätterwind, Herbstregen mit Pfützen; am Abend goldene Flecken, Licht im Baumhaus, die Spechte ducken sich, das Rehkitz legt sich hin; zur guten Nacht einmal „hu-hu“, das Licht geht aus, ein Blatt segelt auf die Decke | 8 |
| Texte | Geschichte „Am offenen Spechtbaum“ (`wald-offen`) am Stein vor dem offenen Tor und an der Ankunft, der alte Text bleibt; „Gute Nacht, Riesenbaum.“ zum Vorlesen (noch ohne Aufnahme) | 10 |

**Ausprobieren** (alles nur für diese Seite, gespeichert wird nichts): `?entwickler=wald` (die Figur wacht im Waldbett auf), `&tor=1` (das Tor im Spechtbaum ist offen, der Traktor pendelt), `&specht=1` (der Specht ist fällig, Aufwachen im Lichtungsbett), dazu `&bett=eis|hoehle|lava|wolken` (ein anderes Bett) und `&abend=1` (Bettzeit).

### Alle Töne der Wald-Welt

Die vollständige Liste, abgeglichen mit dem Code (Test `worlds/wald/mitwachsen-wald-toene.test.ts`): Jedes Ereignis, das es gibt (alle Arten von `PackEvent`, `RideEvent` und `HeraldEvent`, der Typprüfer verlangt sie vollständig), läuft durch die Ton-Haken des Wald-Bilds (`score`, `rideFx`, `heraldFx`); klingt es, muss es hier in seiner Zeile mit seinen Noten stehen. Die gute Nacht und die Höhepunkte der Gondel prüft der Test über ihre Noten, die gebauten Töne des Kerns stehen nur mit Namen da. Alle aus der Pentatonik, kurz und leise; nichts kehrt von selbst in festem Abstand wieder (`mitwachsen-ruhe.test.ts`: zehn Minuten Stillstand am Waldbett ergeben keinen Ruf). „Tock“ gehört nur dem Specht. Neue Töne gegenüber dem Entwurf (Abschnitt H) gibt es nicht; der Entwurf nennt sie nur gröber.

| Wann | Ton | Wie oft | Aufgabe |
| --- | --- | --- | --- |
| Rehkitz beim ersten Treffen | „fiep“ A4 (Sinus) | einmal je Tier; Folgen und Wohnen stumm | 4 |
| Specht (die jungen) beim ersten Treffen | „tock“ G3 (Dreieck, 0,07 s) | ebenso | 4 |
| Frischling beim ersten Treffen | „grunz“ D4 (Dreieck) | ebenso | 4 |
| Biber beim ersten Treffen | „platsch“ C4 (Sinus) | ebenso | 4 |
| Eichelhäher beim ersten Treffen | E5, G5 (Sinus, leise) | ebenso | 4 |
| Waldkauz-Küken beim ersten Treffen | „hu“ E4 (Sinus, 0,36 s) | ebenso | 4 |
| Waschbär beim ersten Treffen | „tschirr“ D5 (Dreieck, leise) | ebenso | 4 |
| Zapfling beim ersten Treffen | „klock“ C5 (Dreieck, 0,06 s) | ebenso | 4 |
| Klang des ersten Treffens | C5 E5 G5 C6 nach der Stimme (gebaut, `Sfx.friend`; aus der Gondel dasselbe als `FRIEND`) | einmal je Tier; aus der Gondel höchstens einmal je Takt | 4, 6 |
| Begegnung einer ungetroffenen Art | die Stimme der Art, Lautstärke 0,05 | höchstens einmal je Spieltag in Hörweite (`Sight.once`) | 4 |
| Rindenschiffchen landet | „plopp“ G4 (gleitet hinauf), G5 leise | einmal je Schiffchen; losschwimmen, Stapel wackelt, Landeplatz stumm | 5 |
| Laubhaufen | Rascheln G5 E5 D5 C5, Lautstärke höchstens 0,014 | je Sprung | 5 |
| Klanghölzer | C4 D4 E4 G4 A4 (Dreieck), leise die Oktave darüber C5 D5 E5 G5 A5 | nur bei Berührung | 5 |
| Zahlenpfad | C5 D5 E5 G5 A5 (Sinus) | je Scheibe | 5 |
| Beerenhecken, Biberteich | Pflück- und Schöpf-Ton des Kerns (gebaut) | je Handgriff | 5 |
| Damm: Stöcke nehmen | Rascheln E5 D5 C5, Lautstärke höchstens 0,012 | je Bündel vom Haufen (nur mit `BIBERBAU_LIVE`) | X6e |
| Damm: Lücke zu | „tock“ C4 D4 E4 G4 (Dreieck, 0,09 s, je Lücke einen Ton höher), ganz leise die Oktave C5 D5 E5 G5 | je Lücke einmal | X6e |
| Damm: zu | nach dem letzten „tock“ weich C5 (Sinus) | einmal, mit der vierten Lücke | X6e |
| Klangstein an der Ankunft und vor dem offenen Tor | Melodie der Wald-Geschichte: dreimal G3, dann E5 G5 A5 G5 E5 (gebaut, dieselbe wie am geschlossenen Tor) | je Hineinlaufen, noch einmal hält an | 10 |
| Eichelgondel: Einsteigen | leiser Holzklang C4, die Oktave C5 ganz leise | einmal | 6 |
| Eichelgondel: Losfahren | Holzklang C4 (Oktave C5 ganz leise), Signal C4 G4 C5 | Anfang der Fahrt | 6 |
| Eichelgondel: Höhepunkt 1 | Klatschen G3 (kurz), dann E4 | einmal je Runde | 6 |
| Eichelgondel: Höhepunkt 2 | A4 | einmal je Runde | 6 |
| Eichelgondel: Höhepunkt 3 | C5 | einmal je Runde | 6 |
| Eichelgondel: Ankommen | G4 C5 | Ende der Fahrt | 6 |
| Eichelgondel: Aussteigen | C5 G4 | einmal | 6 |
| Eichelgondel: Winken (Pfeil während der Fahrt) | kurzes G4 (Sinus, leise); darf sie bimmeln, Holzklang G4 mit der Oktave G5 ganz leise | je Druck, das Bimmeln gedrosselt wie bei allen Fahrzeugen | 6 |
| Eichelgondel: Anstoßen, vor einem Tier halten | leiser Holzklang C4, Oktave C5 ganz leise | gedrosselt wie bei allen Fahrzeugen | 6 |
| Eichelgondel: ein Tier hüpft vom Weg | kurzes G4 (Sinus, leise) | je Tier | 6 |
| Eichelgondel: schläft, solange ihr Paket lädt | Schnarchen C4 (gleitet leicht hinab, ganz leise) und „Zzz“ | nur nah am Halt und nur, bis das Paket da ist (Regel der Fahr-Engine für alle Fahrzeuge) | 6 |
| Baumscheiben der Gondel | C4 E4 G4, so oft wie die Zahl | je Betreten | 6 |
| Traktor: Einsteigen | leises „Tut“ A3 und ein Herz | einmal | 7 |
| Traktor: Anfahren | weiches Brummen D3 → A3 (0,6 s), darunter D2 → A2 ganz leise | Anfang jeder Fahrt, nie im Takt | 7 |
| Traktor: Ankommen | A3, D3 | Ende jeder Fahrt | 7 |
| Traktor: Anstoßen, vor einem Tier warten, dagegenlaufen, gleich wieder aussteigen | leises „Tut“ A3 | gedrosselt wie bei allen Fahrzeugen | 7 |
| Traktor: Gute Nacht im Lichtungsbett (in Sichtweite) | D2 ganz leise, zweimal | einmal | 7 |
| Seilzug: Einsteigen | leises G4 (Dreieck) und ein Herz | einmal | B3 |
| Seilzug: Anziehen | Signal G4 D5 G5 (Dreieck, leise) | Anfang jeder Fahrt, hinauf wie hinunter | B3 |
| Seilzug: Absetzen | „Plopp“ D5, G4 (Sinus) | Ende jeder Fahrt | B3 |
| Seilzug: Aussteigen | G5, D5 und ein Herz | einmal | B3 |
| Seilzug: Winken (Pfeil während der Fahrt) | kurzes D5 (leise); darf er bimmeln, das Signal G4 D5 G5 leiser | je Druck, das Bimmeln gedrosselt wie bei allen Fahrzeugen | B3 |
| Seilzug: Anstoßen | das Signal G4 D5 G5, leise | gedrosselt wie bei allen Fahrzeugen | B3 |
| Seilzug: holt das Kind ab (fährt leer zur anderen Ebene) | leises Gleiten G4 hinauf | je Abholen | B3 |
| Oben auf der Krone: Schritte, Rand | Schritt-Ton und weicher Anstoß-Ton des Kerns (gebaut) | je Schritt bzw. am Rand je Druck | B3 |
| Äpfel oben auf der Krone sammeln | Pflück-Ton des Kerns (gebaut, wie an den Beerenhecken), statt des Schritt-Tons | je volles Nest einmal; ein leeres Nest gibt den Schritt-Ton | B4 |
| Äpfel in den Futtertrog | Futter-Ton des Kerns (gebaut, wie mit Beeren) | je Füttern | B4 |
| Baumrutsche: Losrutschen | ein weicher, gleitender Ton A5 hinab zu A4 (Sinus, leise, 0,9 s) | einmal je Fahrt; Einsteigen, Ankommen, Aussteigen und Anstoßen (auch unten an Startbrett und Rinne) sind still (Hüpfer, Herz, ein paar Blätter aus dem Laubkissen, auch wenn man unten darauf tritt) | C4 |
| Seilzug: schläft, solange sein Paket lädt | Schnarchen G3 (ganz leise) und „Zzz“ | nur nah am Halt und nur, bis das Paket da ist (Regel der Fahr-Engine für alle Fahrzeuge) | B3 |
| Morgen: der alte Specht auf dem Dach | „tock-tock-tock“ G3 A3 C4 (Dreieck) | einmal je Morgen; am Wolkenbett erst beim Absetzen am Fuß der Treppe | 9 |
| Ritual: Halt auf der Baumscheibe | ihr hohler Ton F#4 (gebaut, `plateTones`) | einmal | 9 |
| Ritual: drei Klopfer | „tock“ G3, A3, C4 | je Klopfer einmal | 9 |
| Ritual: offen | Vogellied E5 G5 A5 G5 E5 (Sinus) | einmal | 9 |
| „Noch nicht“ an der Baumscheibe | „hm-hm?“ in der Tonart der Baumscheibe (gebaut, `notYet`) | je Versuch, nie ein Fehlerton | 9 |
| Glitzis Flug vom Wolkenbett zum Fuß der Treppe | die gebauten Töne seines Flugs | wie jeder Flug | 9 |
| Rand: Tannendickicht | gebauter weicher Rand-Ton G3 und D3 | höchstens alle 1,5 s | 2 |
| Gute Nacht im Waldbett | „hu-hu“ des Waldkauzes E4 C4 (Sinus, ganz leise) | einmal, danach alles still | 8 |
| Hinführen (Glitzi oder der Funkelfreund) | der Ruf des Ziels, leiser: Tiere ihre Stimme, Orte ihr Ton, Klangstein die ersten drei Töne, Halte der Anstoß-Ton | gebaute Regel: höchstens zweimal je Ding und Spieltag, mindestens 30 s auseinander, nur wenn das Kind läuft | 4, 5, 6, 7, 9 |
| Immer stumm | Bach, Wind, Sonnenflecken, Blätterwind, Herbstregen, Pfützen, Laubhaufen wächst, Wurzelbogen, Lichterketten am Riesenbaum (#161 B2), Rindenschiffchen beim Schwimmen, Eicheln, Biberburg, Weidenstumpf, Licht im Baumhaus, das Blatt der guten Nacht, das Nachtblatt, der Flug des Spechts ins Loch, Einnicken, der schlafende Traktor („Zzz“), Gondel, Traktor, Seilzug und Baumrutsche unterwegs, Einsteigen, Ankommen und Aussteigen der Baumrutsche (#168 C4), das Laubkissen, Äpfel wachsen nach (#161 B4), Beeren in den Trog, Winken aus dem Traktor, ein schon getroffenes Tier antwortet der Gondel, am Damm das Wasser durch die Lücken, das steigende Wasser, die Seerosen und die Biberfamilie am Abend (#255 X6e) | – | alle |

### Der Otter nach dem Wald

Entscheidung 0: Erst der Wald, dann die Wasserwelt. Die Wasserwelt mit dem Otter ist damit die siebte Welt und die nächste nach dem Baumwald. (Seit 20.12.2026, #217: Die Wüste kommt als siebte Welt dazwischen, der Otter danach als achte; das Innere der Pyramide ist eine Gegend in der Wüste hinter eigenem Schalter. Siehe [wuestenwelt.md](wuestenwelt.md), „Reihenfolge: Wüste, Otter, Pyramide innen“.) Der Otter kommt, wenn die Wald-Leiste voll ist (alle acht Arten getroffen; Entwurf, Frage 0 a). Wie er dann kommt (Bote am Bett, Fahrzeug), plant die Wasserwelt. Einen Auslöser im Code gibt es noch nicht, auch keinen Schalter `WASSER_LIVE`; das plant die Wasserwelt selbst. Das Merkmal „heimgeflogen“ aus der Lava-Welt (`docs/todo.md`, „der Glutballon hat das Kind einmal heimgeflogen“) wird damit nicht mehr gebraucht (Entwurf B, „Auslöser“): Seine Bedingung hängt jetzt am Wald, nicht am Glutballon. `OPENING.wald` ist so gebaut, dass der alte Specht nie nach Wald-Arten fragt; der Otter bekäme später eine eigene Liste, in der die Wald-Welt mitzählt.

### Offen vor dem Freischalten (Aufgabe 12)

Gesammelt aus den Aufgaben oben; Einzelheiten dort. Was mit dem Freischalten erledigt ist und was bleibt, steht unten unter „Aufgabe 12: Freischalten“.

- **Beim Vater, blockierend:** Bildrate in 3D auf Jonas' Gerät hinter dem Stamm, unter dem neuen Blätterdach und am Waldbett (Aufgabe 3; seit #161 Aufgabe B1 ohne Blickrahmen, mit dem flachen, breiten Baum neu messen).
- **Welt des Kindes:** Mit dem Freischalten rückt in gut jeder sechsten Welt die Grotte samt Gleis (Aufgabe 0) und nur noch in 11 Seeds (`GROTTE_MOVES`, Aufgabe 1), Wolken- und Lava-Welt nie. Den Welt-Code von Jonas' Welt (Menü) vorher prüfen; dann die Abdrücke von `mitwachsen-wolken-live.test.ts`, `mitwachsen-lava-live.test.ts` und `mitwachsen-wald-live.test.ts` bewusst neu setzen und die Tests der Bahn, der Wege und des Hau-rucks erneut laufen lassen.
- **Budget** (Stand #161 Aufgabe B4): Welt-Paket Wald 120,3 von 121,3 KB (im Plan 100–130 KB; 0,8 % Luft: die nächste Änderung am Paket hebt nach der Regel an), Kern 242,7 von 249,9 KB, Fahrzeuge 13,9 von 15,0 KB (mit der Ebene über den Feldern nach der Regel angehoben), vorab gespeichert ohne Three.js 1 174,9 von 1 265,6 KiB.
- **Mit Jonas ansehen** (Spieltest): der neue flache, grüne Baum und die Figur darunter (#161 Aufgabe B1), der Seilzug (Tempo 1,8 s) und das Laufen oben auf der Krone (#161 Aufgabe B3), ob er die Äpfel oben findet und gern zum Trog trägt (#161 Aufgabe B4), Fahrt aus der Grotte bis gut eine Minute (Aufgabe 9), die Spechte unter dem Kronenrand in 2D (Aufgabe 4), ob er das Blatt auf der Decke sieht und ob das „hu-hu“ leise genug ist (Aufgabe 8), die Krone als zweiter Höhepunkt der Gondel (Aufgabe 6).
- **Dem Vater vorlegen:** Krone als Wegmarke über dem Nebel (Aufgabe 3), Fülle am Boden (8–10 Dinge je 100 Felder, gebaut gut 4; Frage in #147) und Farninsel (Aufgabe 5), leises Rascheln am Rand (Aufgabe 2), Waldkauz-Küken öffnet am Abend die Augen und Farn unter dem liegenden Rehkitz (Aufgabe 8), enge Kurven des Traktors in Seed 37 und 48 und der Halt 12 Felder vom Trog in Seed 48 (Aufgabe 7).
- **Nicht gebaut, später:** Festfahrt des Traktors (Herbstblätter, die Rehkitze laufen mit; Aufgabe 7), Text und Satz einsprechen (Aufgabe 10), Traktor selbst fahren (Entscheidung 10: ab 5 Jahren).
- **Hub-Artefakt:** Die Einträge „reisewege“ und „rundfahrten“ (Traktor und Eichelgondel in den Reihen der Fahrzeuge, Wasserwelt als siebte Welt) gleicht die Hauptsitzung im Artefakt „larmic.de und Mitwachsen“ an; sie liegen nicht im Repo.

### Töne dieser Aufgabe

Keine.

### Tests

`worlds/wald/mitwachsen-wald-toene.test.ts` (neu): Die Liste „Alle Töne der Wald-Welt“ nennt jeden Ton, den die Wald-Welt spielt, mit seinen Noten (aus den Frequenzen gerechnet). Jedes Ereignis jeder Art (`PackEvent`, `RideEvent`, `HeraldEvent`, vollständig vom Typprüfer verlangt, mit jeder Zahl, jedem Schiffchen, jeder Stimme, mit und ohne Bimmeln und erstes Treffen) läuft durch `score`, `rideFx` und `heraldFx` des Wald-Bilds; klingt es, muss es einer Zeile zugeordnet sein, die seine Noten nennt, und wer klingt, steht fest (Orte: `gondelzahl`, `klangholz`, `laubhaufen`, `meet`, `schiffchen`, `waldzahl`; Specht: `tap`, `arrive`, `song`). Dabei kamen vier Töne der Gondel ans Licht, die vorher fehlten (Winken, Anstoßen, ein Tier hüpft, Schnarchen, solange ihr Paket lädt), und die Noten des Baumscheiben-Halts (F#4) und der Oktave der Klanghölzer. Dazu einzeln: die Rufe der acht Arten aus `WALD_SPECIES`, die Orte (`orteScore`), die Melodie des Klangsteins (`STORIES['wald-offen']`), die Eichelgondel (Signal, Höhepunkte `markScore`, Baumscheiben `stoneScore`, `FRIEND`), der Traktor (Signal, `BRUMM`, `ANKUNFT`, `TRAKTOR_NIGHT`), der Specht (`MORNING`, `KNOCKS`, `SONG`) und das „hu-hu“ (`HUHU`); was stumm ist (Wurzelbogen, Losschwimmen), steht unter „Immer stumm“ bzw. bei seinem Ort.

## #161: Rückmeldung nach dem Ausprobieren (12.12.2026)

Der Vater und sein Sohn haben die Wald-Welt mit `?entwickler=wald` ausprobiert (Stand nach #160). Entscheidungen im Issue #161: **kein Zoomen**; der **Riesenbaum flacher, aber breiter**, die Figur und die Tiere unter der Krone sichtbar wie bei den kleinen Bäumen; **schön grün** statt gelb-orange; **bunte Lichterketten** am Baum, auch Rot (die Regel „nur die Kappe des Spechts ist rot“ gilt für Lichter und Äpfel nicht mehr); ein **Seilzug** mit Korb am Stamm hinauf auf die flache Krone, oben herumlaufen, Glitzi sichtbar im Korb; **Äpfel** (rot und grün) oben auf der Krone als Futter für die Tiere. Vier Aufgaben, je eine Änderungsanfrage auf `feat/161-baum-<n>`; das Freischalten (#147, Aufgabe 12) wartet, bis #161 fertig ist.

| Nr. | Aufgabe | Stand |
| --- | --- | --- |
| B1 | Riesenbaum neu: kein Zoom, flach und breit, grün, Figur und Tiere unter der Krone sichtbar | **gebaut** (unten) |
| B2 | Bunte Lichterketten am Riesenbaum | **gebaut** (unten) |
| B3 | Seilzug und begehbare Krone | **gebaut** (unten) |
| B4 | Äpfel auf der Krone als Futter für die Tiere | **gebaut** (unten) |

### Aufgabe B1: Riesenbaum neu (12.12.2026)

Zweig `feat/161-baum-1`.

- **Kein Zoom:** Der Blickrahmen aus Aufgabe 5 ist ganz heraus: `mitwachsen-frame.ts`, `worlds/wald/mitwachsen-wald-blick.ts` samt Tests, der Haken `View2D.frame`, `Scene.view` und `Scene.frame3d`, das Rücken der 3D-Kamera und das Aufdecken des Nebels um den Baum. Die Kamera folgt der Figur wie in jeder anderen Welt (2D: Mitte und Zoom der Ansicht wie überall, 3D: `camPose` wie überall). Geprüft im Browser (`e2e/smoke.spec.ts`, Riesenbaum): Ein Block Höhe an der Figur ist am Waldbett, vor dem Baum und unter der Krone gleich groß im Bild (2D und 3D, höchstens 2 % Abweichung).
- **Flach und breit** (`crownBoxes` in `worlds/wald/mitwachsen-wald-baum-look.ts`, Maße `WALD.tree.crown`): ein Blätterdach wie ein Schirm über dem Hügel. Es deckt jedes Feld, dessen Mitte höchstens `r` 9,6 Felder von der Mitte des Stamms liegt (`underCrown`, `crownCells`): **20 Felder breit, 16 tief, 248 Felder**, bis an den Rand des Hügels (Radius 10; vorher 12 Felder breit, vorn nur 0,3 über den Stamm; im ersten Stand von B1 `r` 8,6 mit 18 × 15 Feldern, nach der Durchsicht bis an den Hügelrand vergrößert). Zum Tor hin bleibt es ab `cut` 6 Feldern frei: Dort stehen die Station der Eichelgondel und ihre Baumscheiben unter freiem Himmel, und ihre Gerade beim Ab- und Aufsetzen (Reihe der Station) bleibt frei; je nach Lage des Tors liegt diese Seite im Bild vorn, hinten, links oder rechts. Unterseite auf `base` 2,5 Blöcken über dem Hügel (Figur und Tiere laufen darunter, Fransen am Rand bis 2,2), **Oberseite ganz eben auf `top` 3,6 Blöcken** (vorher bis 6,4; im ersten Stand von B1 2,6 bis 3,8), darauf niedrige Blätterbüschel (`TUFT` 0,25) und Lichtflecken, damit es von oben wie Laub aussieht und nicht wie Wiese. Drei Äste aus den Seiten und der Rückseite des Stamms tragen es (vorn keiner, dort sitzen die Spechte). Es bleibt das Größte der Welt: mehr als viermal die Fläche des hohlen Baums am Bett, mit der Unterseite höher als jeder feine Baum (3,5 über dem Waldboden gegen höchstens 3,15). Ganz über dem Hügel (Radius 10), nie über Ringweg, Station oder einem anderen Baum (Test über den Plan).
- **Aus Kacheln:** Das Dach besteht aus Kacheln von 2 × 2 Feldern (am Rand einzelne Felder), je eine dunkle Unterseite und darüber die Seite bis zur Oberseite; 251 Quader samt Büscheln und Ästen. So wird in 2D nur die Kachel durchscheinend, die einen Körper verdeckt (`wideAlphas`, wie die Büschel der kleinen Bäume), in 3D lässt der Durchblick des Shaders das Laub vor Figur und Tieren weg (wie bei den kleinen Bäumen; Hülle für den Durchblick `waldCanopy` folgt der neuen Form).
- **Grün:** `WALD_COLORS.crown` (drei Töne für oben, gewürfelt je Kachel), `crownSide`, `crownUnder` (Unterseite, Fransen), `crownLight` (Lichtflecken), satter und kühler als der helle Waldboden; Farbton aller Laubfarben 90°–150° (Test), nichts gelb-orange. Gold und Orange bleiben für fallende Blätter (Blätterwind, Nachtblatt); die Blätter, die an der Riesenkrone neben der Gondel rieseln, sind jetzt grün.
- **Sonnenflecken nicht mehr als Körper unter Laub:** Unter dem breiten Dach machten die Sonnenflecken (Aufgabe 8) in 2D fast alle Kacheln durchscheinend, und in 3D belegten sie die Plätze des Durchblicks für Tiere. Was selbst durchscheint (`RideBody.sheer`), zählt jetzt weder in `seenOf` (2D) noch in `seeTargets` (3D).
- **Eichelgondel:** Runde, Station und Höhepunkte bleiben, wie sie waren. Die Runde läuft hinter dem Baum mindestens 9,98 Felder von der Mitte des Stamms (Seeds 1, 2, 3, 7, 42), dicht am Rand des Dachs vorbei (die Ecken seiner äußersten Felder reichen bis 10,05), in 6 bis 7 Blöcken Höhe, knapp über der Oberseite (5,6, Büschel bis 5,85; Test „die Runde nie im Dach, solange sie auf seiner Höhe ist“): Am zweiten Höhepunkt fährt sie dicht an der grünen Krone vorbei. Der junge Specht flattert vom Rand des Dachs zur Gondel (`crownPeek`: auf der Linie von der Mitte zur Gondel, an der Oberseite). Test der Runde jetzt gegen die Form des Dachs statt gegen ein Quadrat.
- **Wurzeln und Wurzelbogen** bleiben, wie sie seit Aufgabe 5 sind (begehbar), jetzt unter dem Dach.
- **Bilder** (nicht im Repo, aus der Kamera des Spiels im Tablet-Fenster 1180 × 820, 2D und 3D, angesehen): unter und neben dem Dach ein großes grünes Blätterdach mit dunklem Rand, die Figur und die vier jungen Spechte scheinen durch; in 3D ein flaches grünes Dach über dem Hügel mit Büscheln, der Durchblick um die Figur zeigt Stamm und Äste darunter.
- **Nebel wie ein Wahrzeichen** (Durchsicht von B1): Mit dem Blickrahmen fiel auch das Aufdecken des Nebels um den Baum weg; dann zeigte 2D das ganze Dach, sobald irgendein Feld darunter bekannt war, auch über Feldern im Nebel (dort ist sonst nichts gezeichnet), während 3D den Nebel je Bildpunkt über das Dach legt. Jetzt kommt das Dach mit seinem ersten bekannten Feld ganz aus dem Nebel (`View2D.landmarks`, `waldLandmarks`, `revealWhole` in mitwachsen-fog.ts), in 2D und 3D zugleich; das ist Nebel, kein Zoom. 2D fragt dazu je Quader, ob ein Feld darunter bekannt ist (`known` in mitwachsen-crowns.ts), nicht mehr im Rechteck um das runde Dach. Test: Teil des Dachs erkundet, dann ganz; ein Eckfeld des Rechtecks neben dem Dach zeigt nichts.
- **Kein Zoom, auch in 2D geprüft:** Der Renderer merkt sich die Kamera des letzten Bilds (`Renderer.eye`); der Test im Browser verlangt in 2D an Bett, Front und unter der Krone den Zoom aller Welten (`size.zoom`, nur aus der Breite) und die Mitte auf der Figur, in 3D misst er wie bisher die echte Kamera (`r3d.project`).
- **Sichtbar in der normalen Kamera** (gemessen in `mitwachsen-wald-sicht.test.ts`, Seeds 1, 2, 3, 7, 42, je das Minimum; Felder von der Mitte des Stamms, bis zu denen mindestens ein Zehntel des Dachs im Bild liegt; Süden heißt: Die Figur steht im Bild unter dem Baum, zum Tor hin endet das Dach schon bei 6):

  | Fenster | 2D Süd / Nord / Ost / West | 3D Süd / Nord / Ost / West |
  | --- | --- | --- |
  | Tablet quer 1180 × 820 | 8 / 18 / 15 / 13 | 7 / 11 / 11 / 10 |
  | Handy hoch 390 × 844 | 18 / 25 / 12 / 11 | 12 / 14 / 10 / 9 |
  | Rechner 1440 × 900 | 7 / 17 / 15 / 13 | 7 / 11 / 11 / 10 |

  Unter der Krone (bis 3 Felder von der Mitte) liegt in jedem Fenster mindestens ein Drittel des Dachs im Bild. Der Ringweg liegt 18,5 bis 21,5 Felder von der Mitte, das Waldbett 28 bis 32: **Vom Ringweg sieht man das Dach in 2D nur von Norden (und auf dem Handy auch von Süden), in 3D von nirgends, vom Waldbett gar nicht.** Dazu der Nebel: Die Figur deckt 7 Felder um sich auf, das Dach kommt also erst aus dem Nebel, wenn sie höchstens etwa 7 Felder vor seinem Rand steht (gut 16 von der Mitte). Größer geht es nicht ohne den Grundriss zu ändern (der Hügel hat Radius 10, dahinter fährt die Gondel bei 9,98), höher hülfe 2D nicht (das Dach rückte im Bild nur weiter nach oben). Die Aufgabe verlangt „lesbar vom Bett und vom Ringweg“; das ist ohne Zoom nicht erreichbar, darum die **Frage an den Vater** (in #161 gestellt, unten unter „Offen“).


#### Plan für B3: die ebene Oberseite (gebaut, Aufgabe B3 unten)

- **Wo:** `crownDeck(world)` gibt die Höhe der Oberseite (`z` = Höhe des Hügels + 3,6, in allen Seeds 5,6) und die 248 Felder darunter (Ecken, Reihe für Reihe). Jedes dieser Felder trägt Laub genau bis zur Oberseite (Test „ganz eben oben“), darüber nur die niedrigen Büschel (`TUFT` 0,25) und Lichtflecken (0,02), über die man läuft. Station, Baumscheiben und Gerade der Gondel liegen nie darunter.
- **Wie die Welt Höhen kennt:** Jedes Feld hat genau eine Höhe (`Cell.h`), `standHeight` und `canStep` (mitwachsen-world.ts) erlauben eine Stufe hinauf und jede hinunter. Erhöhter, begehbarer Boden ist sonst ein Feld mit größerer Höhe (der Hügel des Riesenbaums: eine Stufe, die Terrassen des Kochtopfbergs in der Lava-Welt). Unter dem Dach bleibt der Hügel begehbar; die Oberseite kann darum keine Höhe der Felder sein, sondern ist eine **eigene Ebene darüber**, wie die Höhe der Gondel, die die Regeln nicht kennen (`RideRoute.air`: die Figur steht in den Regeln auf dem Feld darunter, die Höhe kennt nur das Bild). B3 braucht also einen Zustand „oben auf der Krone“ (Seilzug hinauf setzt ihn, Seilzug hinunter löscht ihn), in dem die Figur nur die Felder von `crownDeck` betritt, auf der Höhe `z` gezeichnet wird und Wurzeln, Stamm und Tiere darunter nicht stören. Der Rand des Dachs ist dann der Rand der Welt dort oben (wie das Dickicht: freundlich stehen bleiben).
- **2D:** Das Dach zeichnet 2D in der Reihe seiner Vorderkante (`View2D.wide`); eine Figur oben muss danach gezeichnet werden (sonst läge sie unter dem Dach) und darf es nicht durchscheinend machen.

#### Tests

`worlds/wald/mitwachsen-wald-baum.test.ts` (Hülle; flach und breit: mindestens 18 Felder breit, 14 tief, höchstens 1,5 Blöcke dick, Oberseite unter 4 Blöcken, viel breiter als hoch, Unterseite über dem Kopf; das Größte der Welt; ganz eben oben; rund und zum Tor hin frei in allen vier Lagen; Teile stecken nicht ineinander; nur Grün, Farbton 90°–150°; Kacheln höchstens 2 × 2, weniger als 320 Quader; über dem Hügel, nie über Weg, Station oder Baum; in der gebauten Welt: Oberseite `crownDeck`, Station und Baumscheiben frei, `crownPeek` am Rand; Nebel: das Dach als Ganzes ab seinem ersten bekannten Feld, 2D nie über Nebel, ein Eckfeld daneben zeigt nichts; 2D unter dem Dach scheint nur das Laub über der Figur durch, weniger als ein Viertel; 2D und 3D: unter und hinter jeder Krone, auch unter dem ganzen Dach, verdeckt kaum Festes einen Körper, die Kamera sieht durch jede Krone auf Figur und Tier), `worlds/wald/mitwachsen-gondel.test.ts` (Station und Baumscheiben nicht unter dem Dach; die Runde nie im Dach, solange sie auf seiner Höhe ist; der Specht vom Rand des Dachs), `worlds/wald/mitwachsen-wald-sicht.test.ts` (Riesenbaum in der normalen Kamera: bis zu den gemessenen Abständen ein Zehntel des Dachs im Bild, unter der Krone ein Drittel, Tablet, Handy, Rechner, 2D und 3D), `mitwachsen-fog.test.ts` (`revealWhole`), `mitwachsen-crowns.test.ts` (`seenOf` ohne `sheer`, `known` je Quader), `e2e/smoke.spec.ts` (Riesenbaum: grün oben auf dem Dach, kein Zoom am Bett, vor dem Baum und unter der Krone, in 2D aus der Kamera des letzten Bilds, die Figur hinter dem Stamm bleibt sichtbar, 2D und 3D).

#### Budget

Kleiner als vorher: Blickrahmen und Rahmen-Rechnung sind aus dem Kern und dem Welt-Paket heraus; das Dach ist Code, keine Daten. Keine Grenze angehoben.

#### Töne dieser Aufgabe

Keine.

#### Offen

- **Frage an den Vater (in #161 gestellt):** Ohne Zoom sieht man den Riesenbaum vom Waldbett gar nicht und vom Ringweg in 3D nicht (Tabelle oben); er kommt ins Bild, wenn man auf dem Hügel oder knapp davor steht. Reicht das so? Ohne Zoom gingen sonst nur Änderungen am Grundriss: ein kleinerer Ring oder ein Bett näher am Baum (beides ändert Aufgabe 1, auch die Wege der Tiere und des Traktors).
- Mit Jonas ansehen: der flache, grüne Baum, ob die Kacheln über der Figur in 2D beim Laufen ruhig genug wirken.
- Bildrate in 3D auf Jonas' Gerät unter dem neuen Dach (der Durchblick schneidet jetzt durch eine Lage Laub statt durch mehrere Stufen; die Füllrate von oben ist eine große Fläche statt vieler Büschel).

### Aufgabe B2: Bunte Lichterketten am Riesenbaum (12.12.2026)

Zweig `feat/161-baum-2` (auf B1 gestapelt).

- **Wo** (`worlds/wald/mitwachsen-wald-licht-look.ts`, `lightBoxes`; mit dem Dach zusammen in `riesenBoxes` in `mitwachsen-wald-baum-look.ts`, also im großen Ding der Krone, `waldWide`): eine Kette **rund um den Rand des Blätterdachs**, oben an seiner Kante: ganz außen ein dunkles Kabel (`WALD_COLORS.lightCord`, 0,03 dick, an den Ecken gekürzt, so stoßen die Stücke aneinander), innen daneben in der Mitte jeder Kante eines Randfelds eine Birne (0,16 × 0,16 × 0,18). Bei 248 Feldern sind das **72 Birnen am Rand**. Dazu unter jedem der **drei Äste** eine kurze Kette (Kabel an der Unterseite, drei Birnen darunter, die unterste 1,79 Blöcke über dem Hügel, über dem Kopf der Figur). Alles liegt in den Feldern unter der Krone (kommt also mit dem Dach aus dem Nebel und bleibt in seiner Hülle), oben höchstens 0,2 von der Kante (dort beginnen die Büschel auf den Kacheln) und höchstens 0,18 über der Oberseite (für das Laufen oben in B3); Birnen und Kabel stoßen an das Laub, statt hineinzustecken (2D malt Quader nacheinander).
- **Bunt, auch Rot** (`WALD_COLORS.lights`): Rot `#ff5a5a`, Zitronengelb `#fff06a` (nicht das Aktionsgold), Hellgrün `#8dff7a` (heller als jedes Laub), Blau `#5aa8ff`, Rosa `#ff8fd0`, Violett `#b88cff`, reihum um die Mitte des Stamms (nach dem Winkel der Kante), so haben Nachbarn nie dieselbe Farbe; jeder Ast fängt mit einer anderen an. Die Regel „nur die Kappe des Spechts ist rot“ gilt für die Lichter nicht mehr (Entscheidung 6 oben, gelockert am 12.12.2026); das Dach selbst bleibt grün (Test „schön grün“ unverändert).
- **Leuchten:** Die Birnen leuchten aus sich selbst (Art `'glow'`): in 3D im Leuchtmaterial (`MeshBasicMaterial`, das das Abendlicht nicht dunkler macht; seine Farbe setzt nur das Polarlicht im Schneebett, dort ist der Wald nie im Bild), in 2D scharf, ohne Schattierung (`drawLater` in mitwachsen-fine-2d.ts, auch im großen Ding der Krone, einzeln und im Bild des Caches). Jede zweite Birne am Rand (jede Runde der sechs Farben die anderen, so leuchtet jede Farbe) trägt den **weichen Schein** (`halo`): **36 Leuchten**. Die Birnen unter den Ästen leuchten ohne Schein: Sie hängen unter dem Dach, und der Durchgang der Leuchten malt über das fertige Bild, ohne das Dach davor zu kennen (`standing` in mitwachsen-halo.ts); ihr Schein läge sonst als bunter Fleck auf dem Laub. Der Schein ist tagsüber leise und wird zum Abend und in der Nacht kräftiger (`haloAlpha` in mitwachsen-halo.ts: 0,3 am Tag, 0,55 in der Nacht). Höchstens 40, weil der Durchgang der Leuchten höchstens 64 zugleich zeigt (`HALO_LIMIT`): Laterne und Fenster am Baumhaus, Glitzi und die leuchtenden Eicheln behalten ihre.
- **Nichts blinkt:** Die Quader hängen von keiner Zeit ab und werden einmal gebaut (2D: mit dem Dach ein Bild im Cache, 3D: im Stück seines Felds). Es gibt keinen Takt und auch kein Schimmern; darum muss bei reduzierter Bewegung nichts anhalten. Die Lichter sind stumm.
- **Bilder** (nicht im Repo, Tablet-Fenster aus der Kamera des Spiels, angesehen): in 3D eine bunte Kette entlang der ganzen Dachkante, vor dem Baum und unter dem Dach (die Birnen bleiben im Durchblick um die Figur sichtbar, sie sind Lichter); in 2D farbige Punkte an der vorderen und den seitlichen Kanten, mit leisem Schein.

#### Gemessen, Bildrate

Wie in Aufgabe 3 (Messung nicht im Repo: Tablet-Fenster 1180 × 820 mit doppelter Pixeldichte, Chromium ohne Grafikkarte, also Software-WebGL in 3D, derselbe Seed, echte Uhr, je 6 s; derselbe Stand einmal ohne und einmal mit den Ketten gebaut, zwei Durchgänge in umgekehrter Reihenfolge; mittlere Zeit je Bild, ohne → mit):

| Ort | 2D | 3D |
| --- | --- | --- |
| vor dem Baum (Dach im Bild, 2D aus dem Cache) | 33,7 / 34,0 → 34,3 / 34,5 ms | 106,5 / 111,1 → 109,1 / 108,5 ms |
| unter dem Dach, vorn (2D malt die Quader einzeln) | 57,2 / 58,1 → 57,9 / 58,3 ms | 301,7 / 314,0 → 314,0 / 312,3 ms |
| dasselbe, gehen | 52,2 / 53,2 → 52,8 / 53,1 ms | 293,3 / 297,5 → 298,3 / 296,7 ms |

In 2D höchstens 0,7 ms mehr je Bild (gut 1 %), in 3D im Rauschen zwischen den Durchgängen; in 3D 2 300 Dreiecke mehr (vor dem Baum 59 600 → 61 900). Kein Instanzieren nötig: Die 156 Quader der Ketten gehen in die Geometrie des Stücks (3D) bzw. in das Bild des Dachs (2D) ein. Bundle: Welt-Paket Wald 112,4 KB von 121,3 KB (keine Grenze angehoben).

#### Töne dieser Aufgabe

Keine (die Lichter sind stumm, in der Liste unter „Immer stumm“).

#### Tests

`worlds/wald/mitwachsen-wald-licht.test.ts` (neu): sechs Farben reihum (Rot, Gelb, Grün, Blau, Rosa, Violett, je nach Farbton), hell und satt, nie das Aktionsgold, Rot dabei, das Grün heller als das Laub, das Kabel dunkel; an jeder Kante eines Randfelds eine Birne, Nachbarn verschieden, je Ast drei; der Schein bei jeder zweiten am Rand (genau die Hälfte), keiner unter den Ästen, jede Farbe dabei, höchstens 40, kompakt; in allen vier Lagen des Tors in den Feldern unter der Krone, im Streifen an der Kante, niedrig, unter den Ästen über dem Kopf; nichts steckt im Laub oder ineinander; weniger als 200 Quader; nichts hängt von der Zeit ab, je Welt einmal gebaut; der Schein abends und nachts kräftiger; in der gebauten Welt 2D und 3D dieselben Quader, 2D meldet den Schein jeder leuchtenden Birne beim Zeichnen und zeichnet die Birnen im großen Ding scharf (`drawLater`, ohne Maler), dabei meldet es ihren Schein weiter, 3D baut sie ins Leuchtmaterial und meldet ihren Schein. `worlds/wald/mitwachsen-wald-baum.test.ts`: das große Ding ist jetzt Dach samt Ketten (`riesenBoxes`); die Tests „Figur und Tier unter jeder Krone sichtbar“ (2D und 3D) laufen mit den Ketten. Browser-Test `e2e/smoke.spec.ts` „Spiel: bunte Lichterketten am Riesenbaum, auch Rot, in 2D und 3D“: alle sechs Farben im Bild der Krone, und dort, wo die vorderste rote Birne im Bild liegt, ist es rot (2D und 3D).

#### Offen

- Mit Jonas ansehen: Sind die Birnen in 2D groß genug (dort nur etwa 7 Bildpunkte, das Dach ist von vorn flach), leuchten sie am Abend schön genug? Größer ginge nur mit Platz auf der Oberseite (die Büschel beginnen 0,2 vom Rand) oder mit Ketten an den Seiten, die in 2D aber nur vorn zu sehen sind.
- Ein ganz langsames Schimmern ist nicht gebaut (die Aufgabe erlaubt höchstens eins); ruhiger geht es nicht.

### Aufgabe B3: Seilzug und begehbare Krone (12.12.2026)

Zweig `feat/161-baum-3` (auf B2 gestapelt). Wunsch des Sohnes: „auf den Baum gezogen werden und oben drauf herumlaufen“.

- **Wo** (`worlds/wald/mitwachsen-seilzug.ts`, `shaftOf` in `mitwachsen-wald-baum-look.ts`): vor der Mitte der Vorderseite des Stamms (vorn im Bild; dort sitzen die Spechte nur an den Enden, Spalten 0, 1, 4, 5, und kein Ast trägt), in einer der beiden mittleren Spalten, deren Boden frei ist (in einer Lage des Tors liegt in der einen die große Wurzel des Wurzelbogens). Das Feld ist zugleich der Halt unten und der Halt oben, 3,6 Blöcke höher. Darüber hat das Blätterdach ein **Loch** (ein Feld; die Kachel daneben zerfällt in einzelne Felder), und oben auf der Krone steht auf dem Feld dahinter (über dem Stamm) ein **Galgen**: Pfosten aus Rinde, Arm aus Holz, die Rolle mitten über dem Loch (`gallowsBoxes`, mit dem Dach im großen Ding `riesenBoxes`, 2D und 3D dieselben Quader). Kein Ding der Welt, keine Zelle ändert sich: Der Ort folgt aus dem Riesenbaum. Gemessen in allen vier Lagen des Tors (Seeds 1–20): immer frei, unter der Krone, auf dem Hügel, zu Fuß erreichbar, nie ein Sitzplatz der Spechte.
- **Die begehbare Krone** (`crownWalk`): alle Felder unter dem Dach (`crownCells`, 248) außer dem Loch und dem Pfosten, also **246 Felder** auf der ebenen Oberseite (`WALD.tree.crown.top`, Höhe 5,6). Jedes ist von den Feldern am Loch zu erreichen (Test). Am Rand bleibt die Figur stehen und stößt sanft an (`bump`, wie an jeder Wand), nichts fällt; in das Loch läuft sie nur, wenn der Korb darin steht (dann steigt sie ein).
- **Eine Ebene über den Feldern** (Fahr-Engine, `RideRoute.deck`, `State.deck`; Plan in B1): Die Welt kennt je Feld nur eine Höhe, und unter dem Dach bleibt der Hügel begehbar. Oben ist darum eine eigene Ebene, die nur die Fahr-Engine kennt: Am Halt oben steigt die Figur auf die Ebene aus (`State.deck` mit Fahrzeug und Höhe, nie gespeichert), dort gehört jeder Pfeil der Fahr-Engine (`deckMove`): Schritte nur über die Felder der Ebene, in den Korb hinein steigt sie ein. Tiere, Klangsteine, Handgriffe und Betten darunter zählen oben nicht; die Aktionstaste ruft nur (kein Singen, kein Schlafen); Tiere darunter bleiben nicht stehen, um zu ihr hinaufzuschauen. Folgende Tiere warten unten am Stamm (Warteplätze `footSeats`) und reihen sich erst unten wieder ein. Mit der Abfahrt nach unten ist sie nicht mehr oben; in den ersten 2 s oben wieder aussteigen führt zurück auf die Krone. Schlafen gehen löscht die Ebene; fehlt die Fahr-Engine (nie im Spiel), steht die Figur wieder am Boden. Ein Halt antwortet nur auf der Ebene, auf der die Figur ist; der Korb (ein Spielgerät, `ferry`) kommt von selbst zu ihrer Ebene, sobald sie höchstens 4 Felder vom Loch steht (oben wie unten), im Bild fährt er dabei leer hinauf bzw. hinunter, genau wie mit dem Kind.
- **Fahrt** (`RIDES` `'seilzug'`, `FerrySpec`, `perch`): einsteigen durch Hineinlaufen oder Antippen, 2 s zum Wieder-Aussteigen, dann zieht er sanft hinauf; oben steigt die Figur auf das Feld vor dem Loch aus (vom Stamm weg, sonst zur Seite, `topExits`), unten ebenso vom Stamm weg. Gemeinsame Glättung wie Hebekran und Gondel: Die Strecke ist das Feld des Lochs, neunmal (die Höhe kennt nur das Bild, `liftOf`), gezählt wird die Höhe als sichtbarer Weg (`RideRoute.seen`, gleichmäßig 0 bis 3,6), sanft anziehen und absetzen über die ganze kurze Strecke (`ease` 4 von 8 Schritten), zwischen den Takten nach der glatten Uhr; keine feste Dauer (`ticks` 5 bis 60 halten nur Ausreißer). **Tempo `pace` 0,5 statt 0,8 wie der Zug** (nachgemessen): Auf 3,6 Blöcken wäre er mit 0,8 in 1,3 s oben und ruckte beim Anziehen (0,145 Blöcke Unterschied von einem Bild zu 50 ms zum nächsten; Hebekran und Gondel halten 0,08 ein). Mit 0,5 bleibt er unter dieser Grenze (0,071) und so schnell, wie es auf der kurzen Höhe ohne Ruck geht.
- **Glitzi** sitzt unterwegs vorn rechts auf dem Korbrand (`aboard`, Platz `SEILZUG_SPARE`); oben fliegt er neben dem Kind über der Krone (`aloft` auf ihrem Feld, im Bild auf Höhe der Krone, `overhead` in worlds/wolken/mitwachsen-drache.ts), statt unten zu landen; unten landet er wie nach jeder Fahrt.
- **Bild** (Modell `src/data/games/worlds/wald/mitwachsen-seilzug-model.ts`, Körper `worlds/wald/mitwachsen-seilzug-look.ts`): runder Weidenkorb mit zwei dunkleren Flechtbändern und Kissen, Bügel aus Holz, das Seil vom Bügel in die Rolle (in Stufen von 0,25, das Stück zu viel steckt in der Rolle); das Kind steht darin; Gold nur am Korbrand bis zur ersten Fahrt; Weide, Holz und Rinde, kein Rot, keine Spitzen. Ist der Rand über der Krone, zeichnet 2D den Korb nach allen Reihen (`aloft`), darunter scheint das Laub über ihm durch wie über der Figur. **Die Figur oben:** 2D zeichnet sie auf der Oberseite des Dachs nach der Krone und allem darunter (in der Reihe der Vorderkante der Krone), was oben vor ihr steht (Pfosten des Galgens, Birnen am Rand), danach noch einmal, so wie 3D es zeigt (`deckOrder`); was weiter vorn höher ragt als die Krone, deckt sie; Laub macht 2D für sie nicht durchscheinend (`seenOf`), 3D stellt sie auf die Höhe der Krone (die Kamera folgt ihr wie immer). Die **2D-Kamera hebt sich mit ihr** über den Boden, oben auf der Krone und im Korb (`RideBody.rise`), sonst stünde sie am oberen Rand des Bilds; so bleibt sie in der Mitte wie in 3D, ohne Zoom. Bei reduzierter Bewegung springt der Korb in festen Bildern (alle 4 Schritte).
- **Bilder** (nicht im Repo, aus der Kamera des Spiels, 2D 1280 × 720 und 3D 960 × 540, angesehen): unten der Korb mit goldenem Rand vor dem Stamm, das Seil steigt durch das Loch zur Rolle; unterwegs das Kind im Korb im Loch des Dachs; oben das Kind auf der grünen Krone zwischen Büscheln, hinter ihm der Korb im Loch und der Galgen, die Lichterketten am Rand.

#### Gemessen

Fahrt (Seeds 1–20, die Höhe ist überall gleich): **18 Takte, 1,8 s** hinauf wie hinunter, oben höchstens **5,1 Blöcke je s** (Schlitten 6,6 bis 9, Zug 8, Glitzerblase 3), am Anfang und am Ende weniger als die Hälfte davon; das leere Herbeifahren ebenso. Bundle: Fahr-Engine 13,6 KB (13 947 Bytes; vorher 12,6 KB) über ihrer Grenze von 12,8 KB, darum nach der Regel gemessen + 10 %: **15,0 KB**; Welt-Paket Wald 118,5 von 121,3 KB, Kern 240,9 von 249,9 KB, vorab gespeichert ohne Three.js 1 171,0 von 1 265,6 KiB. Die Grenzen von ESLint bleiben (Code aufgeteilt statt angehoben).

#### Töne dieser Aufgabe

In der Liste oben („Alle Töne der Wald-Welt“, Zeilen „Seilzug: …“ und „Oben auf der Krone“): das Signal G4 D5 G5 beim Anziehen (je Fahrt einmal), G4 beim Einsteigen, „Plopp“ D5 G4 beim Absetzen, G5 D5 beim Aussteigen, ein leises Gleiten, wenn er das Kind abholt; unterwegs still. Oben die Schritte und der Rand mit den gebauten Tönen des Kerns.

#### Budget

Fahr-Engine angehoben (oben, nach der Regel). Welt-Paket Wald ohne neue Grenze.

#### Tests

`worlds/wald/mitwachsen-seilzug.test.ts` (neu): Eintrag (Spielgerät, Glitzi sitzt mit, Tempo zwischen Glitzerblase und Zug, Signal eindeutig und pentatonisch, im Paket), Farben; Lage in allen vier Lagen des Tors (vor der Mitte der Vorderseite, Boden frei, unter der Krone, zu Fuß erreichbar, Pfosten über dem Stamm, Warteplätze); die begehbare Krone (alle Felder außer Loch und Pfosten, jedes erreichbar, drei Felder zum Aussteigen); Strecke; vom ersten Besuch an (goldener Rand, lockt bis zur ersten Fahrt); fahren (Seeds 1–8: hinauf, an den weitesten Rand, zurück, hinunter, auch bei Druck; am Rand von jedem Randfeld jeder Schritt hinaus ein Anstoßen; Tiere darunter stören nicht, die Aktionstaste ruft nur; oben gleich wieder aussteigen; der Korb kommt zur Ebene der Figur, ein Halt auf der anderen Ebene antwortet nicht; Antippen unten und oben, ein anderes Fahrzeug oben antippen tut nichts; folgende Tiere warten unten, oben kein Bett); Glitzi (auf dem Korbrand, oben fliegt er neben ihr, im Bild über der Krone); Bild für Bild (hinauf und hinunter abgetastet alle 25 ms: kein Sprung, kein Ruck über der Grenze von Hebekran und Gondel, Tempo, sanft an und ab, stufenlos; ebenso das leere Herbeifahren, auch wenn sie sofort einsteigen will: bis er angekommen ist, stößt sie ihn nur an; reduziert in festen Bildern); Bild (Kind und Glitzi im Korb, das Seil endet in der Rolle, der Korb oben nach allen Reihen; Loch und Galgen in 2D und 3D; die Figur oben nicht unter Laub; oben in 2D wie in 3D: hinter dem Galgen deckt sein Pfosten sie, an der Vorderkante die Birnen, `deckOrder`); Töne. Angepasst: Listen der Fahrzeuge und Plätze für Glitzi (`fahrt/mitwachsen-ride.test.ts`, `grube/mitwachsen-funkel.test.ts`, `lava/mitwachsen-ballon.test.ts`, `wald/mitwachsen-traktor.test.ts`), das große Ding der Krone mit Loch und Galgen (`mitwachsen-wald-baum.test.ts`, `mitwachsen-wald-licht.test.ts`), die Töne (`mitwachsen-wald-toene.test.ts`). Browser-Test `e2e/smoke.spec.ts` „Spiel: Seilzug hinauf auf die Krone, oben laufen, wieder hinunter“ (2D und 3D): Korb unten mit goldenem Rand, hinauf bis auf die Krone, oben ausgestiegen und auf ihrer Höhe gezeichnet, dort zu sehen (am Punkt ihrer Brust ändert sich das Bild, wenn sie ein Feld weiter steht; in 2D nicht unter Laub), bis an den Rand und dort oben stehen geblieben, zurück in den Korb, hinunter, unten auf festem Boden neben dem Korb.

#### Offen

- Mit Jonas ansehen: Ist der Seilzug schnell genug (1,8 s)? Schneller ginge nur mit mehr Ruck beim Anziehen (mit `pace` 0,8 wie der Zug: 1,3 s). Findet er oben den Weg zurück zum Korb (der Galgen steht als Zeichen daneben)?
- Die Schritte oben klingen wie auf dem Boden darunter (Gras), nicht nach Laub.
- B4 (Äpfel oben auf der Krone) baut auf der Ebene auf: sammeln oben über `deckMove` (gebaut, Aufgabe B4 unten: `Vehicle.tread`).

### Aufgabe B4: Äpfel auf der Krone als Futter (12.12.2026)

Zweig `feat/161-baum-4` (auf B3 gestapelt). Wunsch des Sohnes: „vielleicht kann man da äpfel sammeln für die tiere?“

- **Wo** (`worlds/wald/mitwachsen-wald-aepfel.ts`, `appleNests`): **zehn Apfelnester** oben auf der begehbaren Krone, je Welt einmal aus dem Riesenbaum gerechnet (kein Ding der Welt, keine Zelle ändert sich): nur auf Feldern mindestens 2 vom Loch des Seilzugs (dort steigt man aus und ein, dort steht der Galgen), nur über Feldern ohne Ding (kein Busch oder Trog darunter; leere Nester stehen seit C3 in `packs.wald.aepfel`, nicht in `picked`), je mindestens 3 Felder auseinander, über die ganze Krone verteilt, abwechselnd mehr rote und mehr grüne. Das **erste liegt einen Schritt geradeaus vor dem Feld zum Aussteigen**: Wer oben aussteigt, steht gleich vor Äpfeln.
- **Sammeln** (Handgriff der Ebene, `Vehicle.tread`, vom Seilzug `pickApples`; die Fahr-Engine ruft ihn bei jedem Schritt oben, `deckMove`): Geht die Figur auf ein volles Nest, kommen die Äpfel in den **Korb auf dem Rücken**, dasselbe Tragen wie Beeren (`basket`, dazu `State.apples`: Im Korb liegen Äpfel, nie gespeichert). Der Pflück-Ton des Kerns klingt statt des Schritts, die Figur hüpft, rote und grüne Funken (`APPLE_SPARKS`). **Anders als am Busch bleibt sie nicht stehen:** Die Äpfel liegen flach im Laub, sie geht darüber; so bleibt jedes Feld der Krone begehbar (B3). Der Korb trägt eine Sorte: Beeren oder Pilze nehmen den Äpfeln den Platz und umgekehrt, das Netz mit Fischen trägt sie daneben. Die Beerenhecken zählen Äpfel nicht als gefunden (`fundStep`).
- **Nachwachsen:** Bis #168 nach `REGROW` Takten (30 s) wie ein Busch, seit Aufgabe C3 (unten) langsam: 4 Minuten Spielzeit am Tag je Nest, eins nach dem anderen, stumm.
- **Füttern:** Unten in den Futtertrog wie Beeren (`BOWLS.trough`: Futter `berries`): Äpfel samt Korb hinein, alle Tiere der Wiese am Waldbett freuen sich (Ereignis `feed` mit `apple`: rote und grüne Funken statt der Beeren). Kein neuer Trog, kein neuer Weg: derselbe Handgriff wie mit den Beeren der Beerenhecken.
- **Vom ersten Besuch an** da, wie der Seilzug. Glitzi führt nicht eigens zu den Äpfeln: Sein Halt-Hinführen bringt das Kind zum Korb (bis zur ersten Fahrt), und oben liegt das erste Nest gleich vor dem Ausstieg; Hinführen kennt nur den Boden, nicht die Ebene darüber.
- **Bild** (Modell `src/data/games/worlds/wald/mitwachsen-apfel-model.ts`, Körper `worlds/wald/mitwachsen-wald-aepfel-look.ts`, 2D und 3D dieselben Körper): ein kleines Nest aus dunklem Laub (0,68 breit, 0,28 hoch, etwas über den Büscheln der Krone mit 0,25) mit zwei Zweiglein, darauf drei Äpfel mit Stiel nebeneinander, außen zwei in der Farbe des Nests, in der Mitte einer in der anderen, einer mit Blatt; leer nur das Nest. Die Äpfel liegen quer zum Blick und mit ihrer Mitte vor der Mitte des Nests: 2D ordnet die Teile eines Modells nach ihrer Mitte (`drawModel`), sonst verschwänden zwei unter der Oberseite des Nests. Die Körper liegen oben auf der Ebene (`RideBody.deck`): 2D zeichnet sie in der Reihe der Krone wie die Figur dort oben, was vor ihr liegt, erst nach ihr (`ridesByRow` in `mitwachsen-crowns.ts`); Laub wird für sie nicht durchscheinend (`seenOf`), in 3D zählen sie nicht für den Durchblick. Der Korb der Figur zeigt Äpfel (`APPLE_BASKET_PARTS`, im Kern: `src/data/games/mitwachsen-apfel.ts`, dort auch die Farben, eine Quelle). Nichts leuchtet, kein Gold (die Äpfel sind keine Aktion). **Rot** dürfen seit #161 die Äpfel sein (wie die Lichterketten); Nest und Zweige nie.
- **Bilder** (nicht im Repo, aus der Kamera des Spiels, 2D 1280 × 720 und 3D 960 × 540, angesehen): oben auf der grünen Krone die Nester mit je drei Äpfeln (rot, grün, rot bzw. grün, rot, grün), das erste vor dem Korb; nach dem Sammeln nur das Nest.

#### Gemessen

Seeds 1–40 (alle vier Lagen des Tors): immer 10 Nester, das erste einen Schritt vom Ausstieg, das weiteste 10 bis 14 Felder (Schachbrett) vom Ausstieg. Im Browser-Test im Fenster von 31 × 31 Bildpunkten um das erste Nest 243 rote Bildpunkte in 2D, 259 in 3D, nach dem Sammeln 0. Bundle: Welt-Paket Wald 120,3 von 121,3 KB (vorher 118,5), Kern 242,7 von 249,9 KB (Korb mit Äpfeln, Reihen der Körper oben), Fahrzeuge 13,9 von 15,0 KB (Haken `tread`), vorab gespeichert ohne Three.js 1 174,9 von 1 265,6 KiB. Keine Grenze angehoben, auch nicht bei ESLint (die Reihen der Fahrzeuge in 2D stehen jetzt in `mitwachsen-crowns.ts`).

#### Töne dieser Aufgabe

In der Liste oben („Alle Töne der Wald-Welt“, Zeilen „Äpfel …“): beim Sammeln der Pflück-Ton des Kerns statt des Schritts (ein Ton je Schritt, nie beides), beim Füttern der Futter-Ton des Kerns wie mit Beeren; das Nachwachsen ist stumm. Kein neuer Ton.

#### Budget

Keine Grenze angehoben.

#### Tests

`worlds/wald/mitwachsen-wald-aepfel.test.ts` (neu): die Nester (zehn, auf der Krone, frei um das Loch, über Feldern ohne Ding, drei auseinander, rot und grün im Wechsel, das erste einen Schritt geradeaus vor dem Ausstieg, auch weit vom Loch, je Welt einmal und gleich; in allen vier Lagen des Tors; ohne Wald keine); sammeln (vom ersten Besuch an hinauf und auf das erste Nest: Äpfel im Korb, sie steht auf dem Nest, bleibt oben, nur der Pflück-Ton, die Beerenhecken zählen es nicht; leer gibt es nur den Schritt); alle zehn erreichbar und gesammelt, jeder Schritt oben klingt genau einmal (kein stummer Platz); nachwachsen nach `REGROW` Takten, stumm, dann wieder sammeln; füttern (mit dem Korb hinunter, in den Futtertrog am Waldbett: `feed` mit `apple`, das Tier der Wiese freut sich, der Korb ist leer); eine Sorte im Korb; der Korb der Figur und die Funken; Bild (zehn Körper oben auf der Krone, voll mit beiden Farben, nach dem Sammeln leer, nur in der Wald-Welt, 2D und 3D dieselben; Nest nie rot, kein Gold, nichts leuchtet, höher als die Büschel, Äpfel ohne Überlappung und vor der Mitte des Nests; Reihen in 2D und kein Durchblick). Browser-Test `e2e/smoke.spec.ts` „Spiel: Äpfel oben auf der Krone sammeln und unten in den Futtertrog bringen“ (2D und 3D): zehn Nester schon beim ersten Besuch oben auf der Krone, hinauf, das erste vor dem Ausstieg mit roten Äpfeln im Bild, ein Schritt darauf legt sie in den Korb (oben, auf dem Nest), das Nest leer und im Bild kein Rot mehr, unten in den Futtertrog, der Korb leer.

#### Offen

- Mit Jonas ansehen: Findet er die Äpfel oben (das erste liegt gleich vor dem Ausstieg)? Trägt er sie gern hinunter bis zum Trog am Waldbett (vom Baum ein Stück zu laufen; oder fährt er mit dem Traktor)? Sind die Äpfel in 2D groß genug (je etwa 0,2 Felder)?
- Ein eigener Trog am Fuß des Riesenbaums ist nicht gebaut (die Aufgabe will den Trog wie bei den Beeren).

## Aufgabe 12: Freischalten (#147, 12.12.2026)

Zweig `feat/147-wald-12`, auf main nach #161 (B1–B4 gemergt, #162–#165). `WALD_LIVE` ist an (`src/data/games/mitwachsen-live.ts`). Für das Kind heißt das: Hat es nach der Lava-Welt jede Art getroffen (samt Wolken- und Lava-Arten, `OPENING.wald`), holt das Spiel das Paket der Wald-Welt schon vor ihrem Tor (`waldWanted`), und beim nächsten Einschlafen in irgendeinem Bett wird der alte Specht fällig (gespeichert samt Bett); am Morgen wartet der Traktor mit ihm auf dem Dach an diesem Bett, und von da an läuft alles wie in den Aufgaben 7 und 9 gebaut (am Wolkenbett fliegt Glitzi das Kind zuerst zum Fuß der Regenbogentreppe). Riesenbaum, Lichterketten, Seilzug und Äpfel aus #161 sind vom ersten Besuch an da. `?entwickler=wald` bleibt für den Blick in die Welt.

- **Abdruck:** Die Welt des Kindes ändert sich bewusst. Die Abdrücke in `mitwachsen-wald-live.test.ts`, `mitwachsen-lava-live.test.ts` und `mitwachsen-wolken-live.test.ts` sind neu gesetzt (Seed 1: c8ee5092, 42: 9dce873a, 48: c5d34875, 123: d50e5d77, 7 ohne Pakete: bc7d6284; vorher 2e381fc0, 13fdbe93, 2b12b6c4, f32cc31d, 7eec5614), der Abdruck nimmt das Waldbett mit (`printOf`). Die ganze Welt des Kindes mit allen Paketen und ganz gebautem Gleis ist in den Seeds 7, 16, 339, 588 und neu 861 festgehalten, dazu die Welt mit dem Paket der Wald-Welt (Seeds 7, 861 und 1). Ohne ihr Paket steht hinter dem Tor im Spechtbaum eine Klippe (hinter dem geschlossenen Tor nie zu erreichen).
- **Gemessen über Seeds 1 bis 900** (je Seed einmal mit und einmal ohne die Wald-Welt, mit Eis-Welt, Grotte, ganz gebautem Gleis, Wolken- und Lava-Welt; Messung nicht im Repo):

| Was | Ergebnis |
| --- | --- |
| Grotte (Höhlenbett) | rückt genau in den 11 Seeds aus `GROTTE_MOVES` (vom Vater am 11.12.2026 angenommen): 94 von -66,-127 nach -10,-262, 571 nach 0,-258, 861 von 103,-87 nach 8,-248; 178, 310, 356, 450, 495, 592, 722, 777 rücken neben ihren Gang |
| Wolken-, Lava- und Eis-Welt | bleiben in allen Seeds (`Region.yields`, Aufgabe 1) |
| Weg vom Felsring bis an die Klippen der Grotte | über 100 Felder neu in 94 (150, vorher 71), 571 (146, vorher 57) und 861 (147, vorher 81); gerade dahinter, also ganz kurz, liegt sie bei 509 von 900 Seeds (vorher 514) |
| Linie der Höhlenbahn bis Bahnhof Fledermaus (wie `rideTicks`) | länger als 20 s neu in 94 (255 Felder, 29 s, vorher 172 in 20 s), 571 (261, 29,7 s, vorher 176) und 861 (254, 28,9 s, vorher 192 in 21,9 s), je knapp 10 % über `TRAIN.pace`; in 94 und 571 erreicht man die Mündung des Gangs vom Höhlenbett nur über das Gleis; länger, aber in 20 s: 178 (169 Felder, 5,6 % über dem Tempo), 592 (175, 9,4 %); die übrigen sechs Seeds 1 bis 19 Felder länger, im Tempo; bis zum Prellbock in allen 11 gleich |
| Glitzis Flug als Begleiter aus der Grotte bis aufs Kissen am Wolkenbett | länger als 30 s neu in 94 (427 Felder, 32,4 s), 571 (416, 31,6 s), 861 (418, 31,7 s); sein erster Flug aus der Grotte bleibt unter 30 s |
| Pünktchens Ballon vom Grottenbett zum Vorfeld | 94 mit 336 Feldern in 42 s (vorher 257 in 32,1 s), 571 mit 364 in 45 s (vorher 279 in 34,9 s), 861 mit 330 in 41,3 s (vorher 264 in 33 s), 178 31,8 s (vorher 29,8 s); samt Abheben und Landen gezählt: Die Takte ohne sie (367, 392 und 386) bleiben unter der Obergrenze des Ballons (450), im Reiseflug 8 Felder je s, keine feste Dauer (`mitwachsen-puenktchen.test.ts`) |

- **Tests, die genau diese Seeds zulassen** (wie bei der Lava-Welt): `FAR_OUT` in `worlds/hoehle/mitwachsen-grotte.test.ts`, `worlds/hoehle/mitwachsen-heave.test.ts` und `worlds/bahn/mitwachsen-line.test.ts` mit 94, 571 und 861, `TWO_CORNERS` mit 94 und 571 (die Mündung des Gangs erreicht man vom Höhlenbett dort nur über das Gleis, wie in 221, 186 und 657; Line- und Hau-ruck-Test), `LONGER` (Fahrt bis Bahnhof Fledermaus je Seed bis zur gemessenen Dauer) und `LONG_BUDDY` (Glitzis Flug aus der Grotte, gemessen plus ein Takt, `worlds/wolken/mitwachsen-flight.test.ts`); Pünktchens Ballon fliegt in 94, 571, 861 und 178 mit (`mitwachsen-puenktchen.test.ts`, nie an der Obergrenze, Tempo wie der Glutballon). Der Vergleich mit und ohne die Wald-Welt (`mitwachsen-wald-lage.test.ts`, im tiefen Lauf Seeds 1–900) baut die Welt ohne sie mit `withoutLive('wald', …)` (nur für Tests, `mitwachsen-live.ts`): `tryLive('wald', false)` nimmt seit dem Freischalten nur noch den Blick hinein zurück.
- **Alte Spielstände:** keine Migration, kein neues Format; wer im alten Höhlenbett gespeichert war, wacht in einem Bett auf und kann aufstehen („alte Spielstände nach der Freischaltung der Wald-Welt“, Seeds 861, 94 und 777). Ein Kind, das nach der Lava-Welt schon jede Art getroffen hat, bekommt den Specht beim nächsten Einschlafen.
- **Budget** (gemessen auf diesem Zweig, nach #161 B4): Welt-Paket Wald 120,3 KB von 121,3 KB, Kern 242,8 KB von 249,9 KB, Fahrzeuge 13,9 KB von 15,0 KB, Bahn 58,0 KB von 60,8 KB, Lava 134,7 KB von 134,8 KB, vorab gespeichert ohne Three.js 1 175,0 KiB von 1 265,6 KiB: Das Freischalten ändert keine Größe, keine Grenze geändert.
- **Tests:** `mitwachsen-wald-live.test.ts` (Schalter an, `withoutLive`, Abdruck neu, alte Spielstände), `mitwachsen-lava-live.test.ts` und `mitwachsen-wolken-live.test.ts` (Abdrücke neu), Schlüssel des Tors im Spechtbaum in `mitwachsen.test.ts`, `mitwachsen-guide.test.ts`, `mitwachsen-state.test.ts` (drei Tore gehen nie auf: Sand, Wasser, Pilze), `mitwachsen-world.test.ts` (Klippe der Wald-Welt hinter dem Tor), `mitwachsen-specht.test.ts` (vor der Lava-Welt kommt er nie; „Freigeschaltet: das Tor im Spechtbaum geht für das Kind auf und bleibt gespeichert“: ohne Blick hinein vom fälligen Specht über Speichern, Neuladen, Traktor und Ritual bis ans Waldbett, dann gespeichert und neu geladen weiter offen), die Durchgänge in `worlds/eis/mitwachsen-kessel.test.ts`, `mitwachsen-ride-height.test.ts` (Gondel ohne Schalter), `mitwachsen-wald-lage.test.ts`; Browser-Test „Spiel: Wald-Welt für das Kind – nach der Lava-Welt kommt der alte Specht beim Einschlafen, gespeichert, ohne Fehler“ (ohne Entwickler-Schalter, fester Seed 1: das Paket ist vor dem Tor da, der Specht wird beim Einschlafen im Lichtungsbett fällig, nach dem Neuladen wartet der Traktor in der Lichtung; die Fahrt danach prüft der Test mit `?entwickler=wald&specht=1`, ohne Schalter samt Speichern der Vitest oben).
- **Offen:** die Bildrate in 3D auf Jonas' Gerät unter dem flachen Blätterdach und am Waldbett (beim Vater, war als blockierend vor dem Freischalten genannt; der Vater hat das Freischalten an #161 gebunden); den Welt-Code von Jonas' Welt prüfen, ob sie zu den 11 Seeds gehört, in denen die Grotte rückt; ob Fahrt und Flüge aus der weiten Grotte länger als 20 bzw. 30 s dauern dürfen (wie bei der Lava-Welt beim Vater); der Spieltest mit Jonas (oben); die Hub-Einträge „reisewege“ und „rundfahrten“ (Hauptsitzung).

## #168: Rückmeldung nach dem Freischalten (13.12.2026)

Nach dem Spielen der freigeschalteten Wald-Welt (Issue #168, Aufgaben C1–C5, je eine PR auf `feat/168-c-<n>`).

### Aufgabe C1: Krone: Höhencheck beim Durchsichtigwerden (13.12.2026)

Zweig `feat/168-c-1`. Rückmeldung des Vaters: „wenn man auf dem baum ist, erscheint er trotzdem an manchen stellen durchsichtig. das verwirrt oben. vielleicht benötigen wir einen höhencheck? wir haben ja jetzt zwei ebenen“. Ursache: Die Krone wurde über jedem Tier darunter durchsichtig (2D: Kacheln mit Deckkraft 0,4 und das Tier als Geist obenauf, auch über dem Stamm; 3D: Löcher im Muster um die Sichtlinie auf bis zu vier Tiere unter dem Dach), auch wenn die Figur oben stand. Durchsichtig wird jetzt nur, was zwischen Kamera und einem Körper auf der *niedrigeren* Ebene liegt, solange die Figur selbst unten ist.

- **Die Ebene** (`Deck`: Höhe und Felder) meldet das Paket der Welt (`View2D.deck`, `View3D.deck` = `crownDeck`, je Welt dasselbe Objekt). Rein und für beide Ansichten in `src/scripts/games/mitwachsen-crowns.ts` (`DECK_LEVEL`, `onDeck`, `nearDeck`).
- **Wer oben steht, macht die Krone nie durchsichtig** (`onDeck`: auf ihrer Höhe, bis 0,3 darunter, über einem ihrer Felder oder eins daneben): der Korb des Seilzugs oben im Loch, Glitzi über der Figur, in 2D (`levelSeen` in `seenOf`) und 3D (`levelTargets`). In 3D gilt das, solange die Figur unten ist, nur bis `standTop` (0,4 über der Ebene, `standsOn`): Was höher fliegt, die Gondel auf ihrer Runde knapp neben der Krone und Glitzi in der Luft, erreicht mit dem Durchblick das Laub der Ebene nicht (der Shader lässt erst ab 0,7 unter seinem Ziel weg, das 0,6 über dem Fuß liegt) und behält ihn hinter und neben der Krone.
- **Steht die Figur oben, bleibt die Krone unter ihr ganz.** 2D: Das große Ding, dessen Oberseite ihre Ebene ist, scheint über niemandem durch (`wideSeen`, `wideAlphas` mit `up`), und wer darunter oder bis zwei Felder daneben steht, kommt nicht als Geist obenauf (`ghostless`, sonst machte ihn der Stamm zum Geist über der Krone, `CROWN_GHOST`); für kleine Bäume und andere Dinge zählt er weiter, so scheint ein kleiner Baum gleich neben der Krone über einem Tier dahinter durch wie in 3D. 3D: Kein Tier und kein Fahrzeug ist Ziel des Durchblicks, dessen Sichtlinie bis 0,35 vor dem Ziel unter der Oberseite (samt Büscheln, 0,3) über der Krone oder bis zwei Felder daneben verläuft (`deckCovers`, so weit reicht der Durchblick um die Sichtlinie). Das ist der eine Unterschied der Ansichten: Reicht der Durchblick auf ein Tier hinter einem kleinen Baum neben der Krone an sie, bleibt der Baum in 3D ganz (der Durchblick ist ein Zylinder um die Sichtlinie und spart die Krone nicht aus), in 2D scheint er Kachel für Kachel durch. `deckCovers` läuft oben je Bild für jeden Körper: Die Felder der Ebene liegen je Abstand einmal als Raster vor (`nearDeck` ohne Zeichenketten), und Sichtlinien ganz über der Ebene oder neben ihrem Rahmen fallen vor dem Abtasten heraus. Der Durchblick vor der Figur selbst macht oben kein Loch in Büschel und Lichtflecken (geprüft, nichts geändert).
- **Unten wie bisher:** Die Krone scheint über Figur, Tieren und Fahrzeugen darunter durch; kleine Bäume, das offene Dach am Bett, Sonnenflecken und Apfelnester unverändert; die Gondel in der Luft zeichnet 2D ohnehin zuletzt, in 3D bleibt sie auf ihrer ganzen Runde Ziel des Durchblicks (geprüft an ihren echten Runden).
- **Bilder** (nicht im Repo, aus der Kamera des Spiels, 2D 1280 × 720 und 3D 960 × 540, sechs Tiere unter der Krone, angesehen): vorher oben in 2D die halbe Krone blass mit Geistern darauf, in 3D gemusterte Löcher über den Tieren; jetzt oben die ganze Krone grün und dicht, unten scheint sie über der Figur und den Tieren durch wie vorher.

#### Gemessen

An der echten Krone (Seeds 1, 2, 9, 42; Test `mitwachsen-wald-hoehe.test.ts`): Von 370 Körpern am Boden unter der Krone und bis zwei Felder daneben machen unten in 2D je Seed 249 bis 258 Kacheln der Krone durchscheinend (jeder für sich), oben keiner. Ohne Höhencheck machten 232 bis 246 von 248 Körpern oben auf der Krone sie in 2D durchscheinend. 3D in 286 Lagen der Figur oben (jedes siebte Feld, Quer- und Hochformat): 54 054 Tiere unter dem Dach (über alle Lagen gezählt), keins bleibt Ziel des Durchblicks; von denen weiter weg bleiben 4 706 Ziel, und keins macht an einem der Punkte des Laubs der Krone (Oberseite und Vorderseite jedes Quaders) ein Loch. Der Durchblick vor der Figur oben trifft an 782 316 geprüften Punkten der Büschel und Lichtflecken keinen. Im Browser-Test: oben am Punkt der Brust eines Tiers unter der Krone mit und ohne Tier dasselbe Bild (ohne Höhencheck 50 auseinander), unten wie vorher deutlich anders.

#### Töne dieser Aufgabe

Keine.

#### Budget

Keine Grenze angehoben (gemessen auf diesem Zweig: Kern 243,8 KB von 249,9 KB, vorher 242,8 KB; 3D-Ansicht 100,5 KB von 105,1 KB; Welt-Paket Wald 120,4 KB von 121,3 KB).

#### Tests

`mitwachsen-crowns.test.ts` (Block „Höhencheck: zwei Ebenen“: Felder, oben, daneben, darunter, `standsOn`; Raster gegen jedes Feld; 2D `levelSeen`, `seenOf`, `ghostless`, `wideSeen`, `wideAlphas` mit `up`; 3D `deckCovers` samt schnellem Ausschluss gegen das Abtasten, `levelTargets`), `worlds/wald/mitwachsen-wald-hoehe.test.ts` (neu, an der echten Krone in 2D und 3D, beide Ebenen; die Gondel auf ihren echten Runden und Glitzi in der Luft bleiben unten Ziele; ein kleiner Baum neben der Krone scheint mit der Figur oben über einem Tier dahinter in 2D und 3D durch), Browser-Test „Spiel: oben auf der Krone wird sie nicht durchsichtig, auch nicht über einem Tier darunter, ohne Fehler“ (2D und 3D, unten und oben).

#### Offen

- Die Fragezeichen über Tieren, die die Figur noch nicht getroffen hat, schweben auch über Tieren unter der Krone, wenn die Figur oben steht (Hinweis, wo jemand wartet; kein Durchscheinen). Mit Jonas ansehen, ob das oben verwirrt.

### Aufgabe C2: Seil und Masten der Eichelgondel (13.12.2026)

Zweig `feat/168-c-2` (gestapelt auf C1). Rückmeldung des Vaters: „ist das eine Seilbahn, die um den Baum geht? da fehlt das Seil rundherum. das fliegt jetzt einfach. ist verwirrend für Kinder“. Die Gondel hatte nur unterwegs ein kurzes Stück Seil über sich, das mit ihr flog.

- **Ein durchgehendes Seil** (`mitwachsen-gondel-seil-look.ts`) läuft die ganze Runde entlang, genau über der Gondel: über jedem Punkt ihres Bogens (`kroneBend`) in ihrer Höhe (`heightAt`) plus `ROPE.z` (2,26, dort greift ihr Bügel). So senkt es sich mit ihr zur Station (4,3 Blöcke) und steigt mit ihr über die Wipfel (bis 9,3); die Runde ist geschlossen. Gebaut je Welt einmal aus dünnen, achsgleichen Quadern (`THICK` 0,06) im Raster eines Achtels (`GRID`, ein Texel der Blöcke 8 × 8): Je Schritt in einer Achse ein Stück, Ecke an Ecke, ohne Lücke (`ropeAt`, `ropeBoxes`).
- **Die Gondel hängt in jedem Bild daran:** Vom Stiel geht ein Bügel hinauf zu einer Klemme (`ROPE.clamp` 0,2, Rinde) um das Seil, immer, auch auf der Station. Darum pendelt und neigt sie sich nicht mehr (sonst rutschte die Klemme in 2D vom Seil, 2D kennt keine Neigung); bei reduzierter Bewegung steht sie in festen Bildern alle 8 Felder an derselben Stelle ihres Bogens (vorher auf den Feldern daneben).
- **Sieben Masten** (`WALD.gondel.masts`, Deko `gondelmast`, fest wie ein Baumstamm, gesetzt von `placeGondel` nur auf freiem Boden, nie auf dem Ringweg): einer gleich neben der Station (neben der dritten Baumscheibe), je einer auf den beiden Geraden der Station, am Bach, hinter der Krone, an der Blätterlichtung und im Westen; nie mehr als 30 Felder Runde ohne Halt. Ein Mast: ein Stein, darauf ein Pfosten aus Rinde bis über das Seil, oben ein Arm aus Holz bis über das Seil und darunter eine kleine Rolle, durch die es läuft. Der Pfosten steht 0,9 bis 1,3 Felder neben dem Seil: Die Gondel (halbe Breite 0,48) streift ihn nie. Auf der Karte in Rinde.
- **Wege bleiben frei:** Kein Mast steht unter der Runde, auf dem Ringweg, auf Station, Baumscheiben oder Warteplätzen, unter der Krone (mindestens zwei Felder Abstand) oder am Seilzug (mindestens drei); vom Bett aus erreicht man jedes andere begehbare Feld wie vorher. Das Seil läuft nie über die begehbare Krone: Dafür liegt der hintere Wegpunkt der Runde ein Feld weiter nördlich (`[-8, 10]` statt `[-8, 9]`; vorher streifte das Seil gut ein Feld lang ein Randfeld der Krone, jetzt bleibt es ein halbes Feld daneben). Die Rutsche (C4) muss Seil und Masten ebenso meiden.
- **Bild:** 2D zeichnet das Seil in Stücken je Reihe und je 8 Spalten als große Dinge (`View2D.wide`, aus dem Bild-Cache, `SEIL_WIDE`): So liegt jedes Stück in seiner Reihe (vor dem, was weiter hinten steht), und aus dem Nebel kommt es mit den Feldern darunter. Die Masten sind Dinge ihres Felds (`mastDeco`). 3D hängt jedes Stück an den Mast oder die Station, deren Stelle auf der Runde am nächsten liegt (`ropeAtAnchor`, `seilDeco3d`), und baut es im Stück dieses Felds, nie je Bild. Farben wie die Gondel (dunkles Seil, Holz, Rinde, Stein), kein Rot, kein Gold.
- **Die Welt des Kindes ändert sich bewusst** (sieben feste Felder): Die Abdrücke der Wald-Welt in `mitwachsen-wald-live.test.ts` sind neu gesetzt (Seed 7 ganze Welt `71bf916f`, 861 `8dff69dd`, 1 `689d1c45`). Alte Spielstände laden ohne Migration.

#### Gemessen

Seeds 1–20 (die Runde ist in jeder Welt gleich): Runde 121 Felder, Bogen 102,8 Felder (vorher 102,3); Seil 541 bis 545 Quader in 44 bis 78 Stücken für 2D; jeder Punkt der Runde (je 1/20 Feld) liegt höchstens 0,06 neben dem Seil; die Klemme umschließt das Seil in jedem Bild zweier Runden (je Takt vier Zwischenbilder, mit und ohne reduzierte Bewegung, Seeds 1, 7, 42). Seil höchstens 9,3 Blöcke hoch, Masten 2,7 (an der Station) bis 8,3 Blöcke über ihrem Boden. Das Seil hält mindestens ein halbes Feld Abstand zur Krone und mehr als vier Felder zum Seilzug.

#### Töne dieser Aufgabe

Keine.

#### Budget

Welt-Paket Wald gemessen 123,6 KB (126 559 Bytes) über der Grenze von 121,3 KB (gut 3 KB eigene Teile: Seil im Raster, Masten, Stücke je Reihe und je Mast), darum nach der Regel gemessen + 10 %: 136,0 KB (`scripts/verify-bundles.ts`). Kern und 3D-Ansicht unverändert (3D-Ansicht 100,5 KB von 105,1 KB), vorab Gespeichertes ohne Three.js 1 180,2 KiB von 1 265,6 KiB.

#### Tests

`worlds/wald/mitwachsen-gondel-seil.test.ts` (neu: das Seil deckt die Runde, geschlossen, wenige Quader, dünn, eine einzige Kette ohne Lücke; nie über der Krone, weit weg vom Seilzug; die Gondel hängt in jedem Bild am Seil, auch auf der Station; alle Masten fest neben der Runde, nicht auf Wegen, Station, Baumscheiben, Warteplätzen, Krone oder Seilzug, Abstand zur Gondel, Rolle um das Seil; Masten über die Runde verteilt; 2D Stücke je Reihe, zusammen genau das Seil, im Nebel nichts; 3D jedes Stück an genau einem Halt; Farben), `worlds/wald/mitwachsen-gondel.test.ts` (Bügel und Klemme immer, kein Pendeln, reduziert auf dem Bogen), `worlds/wald/mitwachsen-wald.test.ts` (Masten fest, jedes andere begehbare Feld vom Bett erreichbar), `worlds/wald/mitwachsen-wald-orte.test.ts` (Mast als Kulisse), `worlds/wald/mitwachsen-wald-baum.test.ts`, `mitwachsen-wald-live.test.ts` (Abdrücke); Browser-Test „Spiel: Eichelgondel fährt eine Runde über die Wipfel, ohne Fehler“ (sieben feste Masten, Masten samt Seil aus dem 3D-Teil).

#### Offen

- Mit Jonas ansehen, ob er das Seil in 2D gut sieht (0,06 dick, knapp 4 Pixel bei voller Größe) und ob die Masten hinter der Krone und am Bach stören.
- Die Rutsche (C4) und das Aussteigen per Tippen (C5) müssen die Masten meiden (feste Felder) und dürfen das Seil nicht kreuzen bzw. die Gondel nur an freien Feldern absetzen; beim Aussteigen unterwegs hängt die leere Gondel weiter am Seil.

### Aufgabe C3: Äpfel wachsen langsam nach (13.12.2026)

Zweig `feat/168-c-3` (gestapelt auf C2). Rückmeldung des Vaters: „die äpfel wachsen zu schnell. wenn man alles eingesammelt hat, gibt es da schon neue“. Vorher wuchs jedes leere Nest nach 30 s wieder voll (`picked` wie ein Busch, auch nachts); wer zehn Nester abläuft, fand am ersten schon wieder Äpfel.

- **Langsam:** Ein gepflücktes Nest wächst erst nach `APPLE_REGROW` = 2400 Takten wieder voll (Takte der Regeln zu 100 ms: **4 Minuten Spielzeit**). Gewählt so, dass alle zehn Nester abgeerntet erst nach 40 Minuten wieder voll sind: eine Spielrunde lang bleibt die Krone leerer, ein einzelnes Nest kommt aber noch in derselben Runde wieder.
- **Eins nach dem anderen:** Die leeren Nester stehen in einer Schlange in der Reihenfolge des Pflückens, nur das vorderste wächst; ist es voll, beginnt das nächste bei 0. Ein Nest, das wieder voll war und erneut gepflückt wird, stellt sich hinten an.
- **Nur am Tag:** Gezählt werden nur wache Takte (`growApples` nach `if (s.sleeping) return` im Takt des Kerns); nachts wartet das Nest, morgens wächst es weiter. Fahren, Laufen, Stehen und Spielen in einer anderen Welt zählen gleich. Busch, Fischkiste und Pilzbeet bleiben bei 30 s, auch nachts.
- **Gespeichert** (`src/scripts/games/mitwachsen-apfel-zeit.ts`, Kern, weil der Takt dort läuft; die Wald-Welt schreibt beim Pflücken): `packs.wald.aepfel` mit `leer` (Felder "x,y" in der Reihenfolge der Schlange) und `wuchs` (Takte, die das vorderste schon gewachsen ist). Gezählte Takte statt eines Takts des Spiels, weil der Takt nach jedem Laden bei 0 beginnt: So übersteht der Stand das Neuladen (gespeichert wie jeder Paketzustand, spätestens alle 10 s und beim Verlassen der Seite). Kein neues Format (`VERSION` bleibt): Alte Stände ohne Eintrag haben alle Nester voll, kaputte Einträge und doppelte Felder fallen weg, `wuchs` bleibt zwischen 0 und 2399. Ohne leere Nester fasst ein Takt die Pakete nicht an. Die Nester stehen nicht mehr in `picked` (dort nur noch Busch, Kiste, Beet, Tröge und Schalen), `Rider.picked` fällt weg.
- **Bild** unverändert: leer bis zum Nachwachsen (`hasApples` liest jetzt die Schlange), 2D und 3D dieselben Körper.

#### Gemessen

Einheitstests: ein Nest genau am Takt 2400 voll, nicht früher; drei Nester (das erste schon 1000 Takte gewachsen) an den Takten 1400, 3800 und 6200; an der echten Krone (Seed 1) zwei gepflückte Nester nacheinander, 2400 Schlaftakte ohne Wachsen, nach Speichern und Neuladen (Takt 0) wächst das zweite genau dort weiter, wo es stand. Im Browser nach 40 s Spielzeit (früher wäre es nach 30 s voll) das gepflückte Nest im Bild noch leer.

#### Töne dieser Aufgabe

Keine (das Nachwachsen bleibt stumm).

#### Budget

Keine Grenze angehoben (gemessen auf diesem Zweig: Kern 245,4 KB von 249,9 KB, 3D-Ansicht 100,5 KB von 105,1 KB, Welt-Paket Wald 123,8 KB von 136,0 KB).

#### Tests

`mitwachsen-apfel-zeit.test.ts` (neu: 4 Minuten, ein Nest, drei nacheinander, wieder gepflückt, kein Anfassen ohne leere Nester, Eintrag lesen samt Kaputtem und JSON), `worlds/wald/mitwachsen-wald-aepfel.test.ts` (Nachwachsen nach `APPLE_REGROW`, eins nach dem anderen an der echten Krone, nachts nicht, Neuladen), Browser-Test „Spiel: Äpfel oben auf der Krone sammeln und unten in den Futtertrog bringen“ (nach 40 s noch leer, Schlange im Zustand).

#### Offen

- Mit Jonas ansehen, ob 4 Minuten passen (eher kürzer, wenn er oben enttäuscht leere Nester findet; eher länger, wenn er nur noch Äpfel sammelt).
- Nachts wächst nichts nach. Sollen morgens alle Nester wieder voll sein (wie Blumen und Pilze an einem neuen Tag)? Bisher bewusst nicht, sonst wäre Schlafen der schnelle Weg zu neuen Äpfeln.

### Aufgabe C4: Rutsche vom Baum (13.12.2026)

Zweig `feat/168-c-4` (gestapelt auf C3). Rückmeldung des Vaters: „es fehlt noch eine rutsche. vielleicht auch am baum als zweite möglichkeit, runterzukommen“. Bisher kam man von der Krone nur mit dem Seilzug wieder hinunter.

- **Die Baumrutsche** (`worlds/wald/mitwachsen-rutsche.ts`, `RIDES` `'baumrutsche'`, nur bergab wie Rodelreifen und Obsidianrutsche: `slide`, `perch`): eine hölzerne Rinne gerade vom Rand der Krone nach außen, rechts des Riesenbaums zwischen Hügel und Ringweg (`WALD.rutsche`: Grundriss `[10, 0]` bis `[17, 0]`, 8 Felder; seit #175 Aufgabe D5 ein weiter Bogen zur Seite über die Wegpunkte `via` bis `to` `[17, 2]`, 10 Felder, ohne feste Dauer, gemessen 3,9 s). Dort steht keine Baumgruppe, und Gondel, Seil, Masten und Seilzug sind weit weg (in jeder Lage des Tors: Seilzug mindestens 5 Felder, Runde der Gondel und Masten mindestens 3). Liegt der Wald im Norden oder Süden seines Tors, geht sie nach rechts (Osten), sonst nach vorn (Süden im Bild); nie nach hinten.
- **Oben:** Das Startbrett (`baumrutsche` mit `note` 0, fest) liegt gleich vor einem Randfeld der Krone (in jeder Lage des Tors liegt das Feld eins weiter innen unter der Krone, `rimOf`), auf der Höhe der Krone; darauf die Moosmatte, bis zur ersten Fahrt mit goldenem Rand. Ein Schritt vom Randfeld auf das Brett oder Antippen der Matte (bis 4 Felder weit) setzt das Kind darauf, ein gehaltener Pfeil stupst nur an. In den ersten 2 s steigt ein Pfeil zurück auf die Krone wieder aus. Jeder andere Schritt oben gehört weiter dem Seilzug (am Rand entlang gehen, am Rand anstoßen, Äpfel).
- **Fahr-Engine:** Ein Fahrzeug nur bergab darf seinen Halt oben auf der Ebene eines anderen haben (`RideRoute.atop`: die Ebene des Seilzugs). Oben antwortet nur ein Schritt auf seinen Sitz oder ein Antippen genau dieses Fahrzeugs (`atopMove`), sonst geht es beim Fahrzeug der Ebene weiter; mit der Abfahrt ist die Figur nicht mehr oben; unten steigt niemand ein (in seine Felder läuft niemand), aber er antwortet sanft: Antippen genau dieses Fahrzeugs und Hineinlaufen in seinen Halt stupsen an (`nudge`, `offLevel`). Felder, die nicht sein Halt sind, beantwortet das Fahrzeug zu Fuß selbst (`Vehicle.foot`): gegen die Rinne `nudge`, auf das Laubkissen ein paar Blätter (`arrive`, die Figur geht weiter). Sein Halt lockt nur, solange die Figur oben auf dieser Ebene ist (`haltSight`), unten lockt der Korb des Seilzugs. Die Rutsche steht darum im Paket vor dem Seilzug (`rules.more`).
- **Hinab:** geschwungen (`slideZ`): oben fast eben, in der Mitte am steilsten (höchstens 45°), unten flach auslaufend bis auf das Laubkissen (`rutschkissen`, begehbar, 0,14 hoch) zwei Felder vor dem Ringweg; dort steigt das Kind gerade weiter vom Baum weg aus, die Matte liegt wieder oben. Gemeinsame Glättung wie Seilzug und Gondel: Tempo längs der Rinne samt Höhe (`RideRoute.seen`), sanft an- und auslaufen über die halbe Bahn (`EASE` 3,5), `pace` 0,5 wie der Seilzug, keine feste Dauer. Glitzi sitzt rechts neben dem Kind auf der Matte (`MATT_SPARE`) und landet unten wieder neben ihm; Glitzi führt bis zur ersten Fahrt zur Matte, aber nur oben auf der Krone (`haltSight`; unten führt er zum Korb des Seilzugs, sonst lockte er zu einem Brett, an dem niemand einsteigt).
- **Bild** (`mitwachsen-rutsche-look.ts`, Modell `src/data/games/worlds/wald/mitwachsen-rutsche-model.ts`): ein Ding je Feld der Bahn, in 2D und 3D dieselben Quader (`rutscheDeco`): das Startbrett mit niedrigen Wangen und zwei Pfosten aus Rinde, die Rinne in 8 Stufen je Feld (Boden aus hellem Holz, zwei dunklere Wangen) genau auf der Kurve der Fahrt im Raster eines Sechzehntels, darunter je Feld ein Pfosten, solange die Rinne hoch genug ist; das Laubkissen grün mit ein paar goldenen Blättern. Jedes Stück bleibt in seinem Feld, so malt 2D die Rutsche Reihe für Reihe richtig. Was tiefer als die Krone liegt, ist `see` (scheint durch, wo es Figur oder Tiere verdeckt), oben an der Krone nicht. Die Matte gleitet mit Kind und Glitzi nach der glatten Uhr, Höhe aus derselben Kurve (sie liegt immer auf der Rinne), oben an der Krone in 2D nach allen Reihen (`aloft`), die 2D-Kamera senkt sich mit ihr (`rise`); bei reduzierter Bewegung in festen Bildern alle 2 Felder. Auf der Karte in Rinde. Kein Rot, kein Aktionsgold.
- **Die Welt des Kindes ändert sich bewusst** (sieben feste Felder und ein Kissen): Die Abdrücke der Wald-Welt in `mitwachsen-wald-live.test.ts` sind neu gesetzt (Seed 7 ganze Welt `15525f70`, 861 `7d54a2b2`, 1 `25430ef1`). Vom Bett erreicht man jedes andere begehbare Feld wie vorher. Alte Spielstände laden ohne Migration.

#### Gemessen

Seeds 1–20 (die Bahn ist in jeder Welt gleich; Stand vor #175 Aufgabe D5, seitdem 10 Felder im Bogen, 3,9 s): 8 Felder, 4,46 Blöcke hinab (von der Krone auf 3,6 über dem Hügel bis auf das Kissen), Rinne samt Höhe 8,49 Felder, am steilsten 0,95 (unter 45°). Hinab 41 Takte (4,1 s) mit Glättung, schnellstens 5,0 Felder je s längs der Rinne (Seilzug 5,1, Schlitten 6,6 bis 9, Zug 8), je Bild von 50 ms höchstens 0,036 Felder mehr oder weniger als im Bild davor (Grenze 0,08). Die Matte liegt in jedem Bild genau auf der Kurve, die Stufen der Rinne höchstens ein halbes Raster daneben. Quader: Startbrett 5, je Feld der Rinne 24 und ein Pfosten (das letzte ohne, dort liegt sie fast auf), Kissen 5, zusammen 159.

#### Töne dieser Aufgabe

Ein einziger: beim Losrutschen ein weicher, gleitender Ton A5 hinab zu A4 (Sinus, leise, 0,9 s), Zeile „Baumrutsche: Losrutschen“ in der Liste oben. Einsteigen, Ankommen, Aussteigen und Anstoßen sind still (Hüpfer, Herz, ein paar Blätter aus dem Laubkissen); unten antwortet sie ebenso still (Antippen und gegen Startbrett oder Rinne: Hüpfer und Herz; auf das Kissen treten: Blätter); unterwegs nichts, auch nicht bei Druck. Das Signal in `RIDES` (A5 E5 A4) ist eigen, gespielt wird davon nur dieser Ton.

#### Budget

Keine Grenze angehoben (gemessen auf diesem Zweig): Welt-Paket Wald 130,3 KB von 136,0 KB (auf C3 123,8 KB), Fahr-Engine 14,2 KB von 15,0 KB, Kern 245,6 KB von 249,9 KB, 3D-Ansicht 100,5 KB von 105,1 KB; Welt-Paket Lava 134,7 KB von 134,8 KB (der Eintrag in `RIDES` steht in jedem Paket mit Fahrzeugen; knapp, beim nächsten Eintrag nach der Regel messen). Vorab Gespeichertes ohne Three.js 1 188,2 KiB von 1 265,6 KiB.

#### Tests

`worlds/wald/mitwachsen-rutsche.test.ts` (neu: Eintrag, Farben, Lage in allen vier Lagen des Tors samt Abständen zu Seilzug, Gondel und Masten und Kissen nah am Ringweg, Form der Rinne, fahren vom Rand und ganz vom Boden mit dem Seilzug, in den ersten 2 s zurück, Antippen, oben gehört alles andere dem Seilzug, unten eine sanfte Antwort ohne Fahrt (Hüpfer, Herz, Blätter aus dem Kissen), Glitzi lockt nur oben, Glitzi auf der Matte, Bild für Bild alle 25 ms, reduziert, Matte mit und ohne Gold, 2D gleich 3D je Feld, Töne), `worlds/wald/mitwachsen-seilzug.test.ts` (am Rand: jeder Schritt hinaus außer auf das Startbrett), `worlds/wald/mitwachsen-wald.test.ts` (Rutsche fest, jedes andere begehbare Feld vom Bett erreichbar), `worlds/wald/mitwachsen-wald-orte.test.ts` (Rutsche und Kissen als Kulisse), `worlds/wald/mitwachsen-wald-toene.test.ts`, `mitwachsen-wald-live.test.ts` (Abdrücke), Listen der Fahrzeuge in `mitwachsen-ride.test.ts`, `mitwachsen-traktor.test.ts`, `mitwachsen-ballon.test.ts`, `mitwachsen-funkel.test.ts`; Browser-Test „Spiel: mit dem Seilzug hinauf, die Baumrutsche hinab, ohne Fehler“ (2D und 3D).

#### Offen

- Mit Jonas ansehen, ob ihm die Rutsche schnell genug ist (gut 4 s, sanft an- und auslaufend wie der Seilzug; schneller ruckte sie über die gemeinsame Grenze) und ob er das Startbrett oben findet (Glitzi führt oben hin; unten führt er zum Korb des Seilzugs).
- Das Laubkissen wirbelt beim Hineinlaufen still ein paar Blätter auf (Review, „jeder Ort, der nach Spiel aussieht, antwortet“); ein eigenes Rascheln wie am Laubhaufen der Blätterlichtung hat es nicht. Mit Jonas ansehen, ob das reicht.
- Eine echte Wendel um den Stamm wäre hübscher, liefe aber unter der Krone (unter 2,5 Blöcken Platz) oder über Station und Seil der Gondel; darum die gerade, geschwungene Rinne nach außen.

### Aufgabe C5: Aussteigen aus Rundfahrten per Antippen (13.12.2026)

Zweig `feat/168-c-5` (gestapelt auf C4). Wunsch des Sohnes: aus einer Rundfahrt aussteigen, ohne die ganze Runde zu fahren. Entschieden im Issue: „Tippt man auf das Fahrzeug, hält es am nächsten freien Platz am Boden (fliegende landen sanft), Figur und Glitzi steigen aus, das Fahrzeug fährt leer weiter seine Runde. Fahrten zwischen Welten (Zug, Traktor, Ballon) halten weiter nur an ihren Halten.“ Allgemein in der Fahr-Engine, Regeln im Abschnitt „Aussteigen aus Rundfahrten per Antippen“ der Spezifikation (docs/specs/mitwachsen.md).

- **Für welche Fahrten:** die fünf Rundfahrten (`RideRoute.loop`): Eichelgondel (Wald), Glitzerblase (Wolken), Grubenbähnchen Funkel (Grotte), Schneeraupe (Eis), Topfboot (Lava). Unverändert bleiben die Fahrten zwischen den Welten (Schlitten, Höhlenbahn, Glitzis Flüge, Glutballon, Traktor), die vier Rutschen (Rodelreifen, Regenbogenrutsche, Obsidianrutsche, Baumrutsche: nur bergab, 4 bis 7 s) und die Spielgeräte zwischen zwei Halten (Trage-Wölkchen, Hebekran, Seilzug: kurz, über Himmel, Hang oder senkrecht am Stamm, ohne Boden dazwischen). Dort winkt ein Antippen wie bisher.
- **Regeln** (`worlds/fahrt/mitwachsen-ride-off.ts`, gemeinsame Stücke der Engine in `mitwachsen-ride-core.ts`): Antippen unterwegs sucht den nächsten Halt zum Aussteigen (`Ride.off`): das erste Feld der laufenden Runde nach dem Bremsweg (`BRAKE` 24 Takte des Tempos, bei 8 Feldern je s gut 19 Felder, gebremst über die zweite Hälfte, 3 s; bis #187 E1 18 Takte, über alle gebremst, 4,5 s), mit einem freien, begehbaren Platz daneben, von dem man zu Fuß zum Halt zurückkommt (nie Gleis oder Piste, keine Insel). Sanft gebremst wie der Traktor auf der Baumscheibe (`holdRamp`), dort steigen Figur und Glitzi aus (wartete Glitzi am Halt, wie bei Funkels Tunnel, fliegt er nach), die Fahrt zählt als gefahren. Das Fahrzeug fährt leer seine Runde zu Ende (`Rider.empty`, nicht gespeichert), wartet am Boden vor Figur und Tieren und steht danach wieder an seinem Halt; unterwegs nimmt es niemanden mit, Antippen stupst es nur an. Weitere gewählte Runden fallen weg. Erst nach der Abfahrt: Vorher winkt Antippen nur wie bisher (Durchsicht: sonst stiege ein Kind, das doppelt tippt, gleich nach dem Einsteigen wieder aus).
- **Eichelgondel:** landet nur auf festem Boden ohne Wasser und ohne Ding darauf oder daneben, ohne Baum im Umkreis von zwei Feldern und nie unter der Krone des Riesenbaums (`landable`, `Vehicle.offAt`). Im Bild sinkt sie über den Bremsweg an einem dünnen Seil unter ihrer Klemme hinab (die Klemme bleibt oben am Seil der Runde, `mitwachsen-gondel-drop-look.ts`), steht unten auf dem Boden und steigt leer wieder hinauf. Nie auf ein Tier: Steht beim Antippen eins auf dem Feld, landet sie später; solange sie sinkt, steht und aufsteigt, betritt kein Tier das Feld (`landing`), und eins, das vorher hinkam, hüpft beiseite (`clearLanding`).
- **Glitzerblase:** Ihre Runde liegt ganz über dem Himmel, 3 bis 9 Felder neben den Wolken. Sie darf darum bis 5 Felder neben der Runde absetzen (`Vehicle.offReach`) und schwebt dazu im Bild hinüber und hinab bis knapp über den Platz, danach zurück auf ihre Runde.
- **Funkel, Schneeraupe, Topfboot:** halten am Boden bzw. auf dem See, die Figur steigt auf ein Nachbarfeld (Bahnsteig, Schnee, Ufer); Funkel fährt leer mit Licht weiter. Im Glitzergang (Tunnel) gibt es keinen Platz, Funkel hält erst dahinter.
- **Tastatur:** ein Pfeil, während der Rundfahrt 1 s ohne Absetzen gehalten (`HOLD_OFF`, `heldOff`), wirkt wie Antippen; ein neuer Druck oder ein anderer Pfeil fängt neu an, kurze Drücke winken wie bisher. Keine eigene Taste (seit 3 Jahren keine Aktionstaste).

#### Gemessen

Antippen bei 10 % bis 80 % der Runde (Seeds 1, 7, 42), Felder bis zum Halt und Zeit bis zum Aussteigen (samt 1 s am Halt): Eichelgondel 17 bis 47 Felder, 4,9 bis 9,1 s (bei 80 % kein Platz mehr, sie fährt die Runde zu Ende); Glitzerblase 7 bis 14 Felder, 6,3 bis 10,7 s; Funkel 15 Felder und 5,6 s, im Glitzergang bis 88 Felder und 14,6 s; Schneeraupe 16 bis 17 Felder, 5,6 s; Topfboot 20 bis 29 Felder, 8,2 bis 9,6 s (seine Runde hat nur 44 Felder, ab 60 % fährt es sie zu Ende). Bild für Bild (je 50 ms) höchstens 0,08 Felder mehr oder weniger als im Bild davor; die Gondel in der Höhe höchstens 0,22 Blöcke je Bild und 0,05 Unterschied.

#### Töne dieser Aufgabe

Keine neuen: Antippen ist das Winken des Fahrzeugs mit Bimmeln, am Halt unterwegs klingen sein Ankommen und Aussteigen wie am Halt; leer antwortet es auf Antippen mit seinem Anstoß-Ton und fährt still (keine Höhepunkte, nichts im Takt).

#### Budget

Nach der Regel (gemessen + 10 %) angehoben: Fahr-Engine 18,5 KB (vorher 14,2 KB) über der Grenze von 15,0 KB, neu 20,4 KB; Welt-Paket Lava 135,1 KB (vorher 134,7 KB, war schon knapp) über 134,8 KB, neu 148,6 KB. Unverändert: Welt-Paket Wald 132,0 KB von 136,0 KB, Wolken 92,6 von 96,8 KB, Eis 95,3 von 100,9 KB, Grubenbahn 28,5 von 28,6 KB (knapp), Kern 245,6 von 249,9 KB, 3D-Ansicht 100,5 von 105,1 KB; vorab Gespeichertes ohne Three.js 1 194,2 KiB von 1 265,6 KiB.

#### Tests

`worlds/fahrt/mitwachsen-ride-off.test.ts` (neu, an einer Schleife aus dem Test: am Boden halten, aussteigen, leer zu Ende, wieder einsteigen; vor der Abfahrt steigt Antippen nie aus (Doppeltippen); Tastatur, 1 s gehalten; im Flug nie auf ein Tier; anderes Fahrzeug, Bote und Ankommen nur Winken; leer wartet es vor Figur und Tier, Stupsen; nachts gleich am Halt; besetzter Platz; Glitzi; im Flug auf das Feld darunter, `offDip`; `offAt` nirgends; ein Pendel winkt nur). `src/scripts/games/mitwachsen-ride-off.test.ts` (neu, je Rundfahrt mit den Paketen wie im Spiel: Platz begehbar, zu Fuß zurück zum Halt, nie auf der Strecke, gespeichert nur die Position, leer nur vorwärts bis zum Halt, wieder einsteigen, Bild für Bild ohne Ruck; Glitzi je Rundfahrt; die Gondel landet nur frei von Bäumen, Bild für Bild samt Höhe und Klemme am Seil). Browser-Test „Spiel: aus Eichelgondel und Funkel per Antippen aussteigen, ohne Fehler“ (2D und 3D, unterwegs ein echter Druck auf die gezeichnete Stelle des fahrenden Fahrzeugs).

#### Offen

- Mit Jonas ansehen, ob er das Antippen findet und ob die Wege bis zum Halt passen (bis gut 9 s, in Funkels Glitzergang bis knapp 15 s). Die Gondel braucht freien Boden ohne Baum in der Nähe; im dichten Wald fährt sie darum manchmal ein Stück weiter.
- Mit der Tastatur steigt man mit einem 1 s gehaltenen Pfeil aus (Durchsicht); passt das für Jonas, oder hält er Pfeile während der Fahrt oft lange?
- Rutschen und Spielgeräte (Seilzug, Hebekran, Trage-Wölkchen) halten weiter nur an ihren Halten; soll man auch dort unterwegs aussteigen können?
- Folgende Tiere (nicht Glitzi) warten weiter am Halt, bis das Kind wieder dort ist.


## #175: Alle Fahrzeuge so natürlich wie der Traktor

Wunsch des Vaters vom 13.12.2026 (Issue #175): Jedes Fahrzeug, Flugzeug und Reittier fährt so natürlich wie der Traktor, sichtbare Spuren liegen auf demselben Bogen, ein Guard prüft alle, auch künftige. Aufgaben D1 bis D7, je eine PR auf `feat/175-d-<n>`.

### Aufgabe D1: Gemeinsames Bogen-Modul und Guard (13.12.2026)

Zweig `feat/175-d-1`. Regeln im Abschnitt „Fahren auf dem Bogen“ der Spezifikation (docs/specs/mitwachsen.md).

- **Modul** `src/lib/games/bend.ts` (rein, generisch, aus `worlds/wald/mitwachsen-traktor-weg.ts` gezogen): Wegsuche über acht Nachbarn (`treeFrom`, Kosten und Schritte vom Aufrufer), Glätten mit schmaler werdendem Fenster und Ecken als Bögen (`smoothLine`, `bendLine` über `roundPath`), Tempo in Kurven (`sharpAt`, `paced`, `TURN`, `tightest`), Anhänger an der Deichsel (`hitchAt`, `leadAt`, `pointAt`), Eintrag je Strecke (`rememberBend`, `bendFor`, `arcOfBend`, `liftBend`) und die Messung (`motionOf`). Der Traktor behält nur seine Welt (befahrbar, Kosten, Fehlerstellen) und die Deichsel `HITCH`.
- **Umgestellt:** Traktor (Pendel und Fahrt der Öffnung, Bild des Gespanns), Glutballon (Pendel, Öffnung, Festfahrt), Topfboot, Hebekran (Bild längs seiner sichtbaren Länge, `Bend.arcOf`), Eichelgondel, Seilzug (senkrecht, `liftBend`). Vier eigene Ablagen für Bögen sind einer gewichen; nur Bögen aus `roundPath` werden angenommen (`isRound` in curve.ts).
- **Haken-Schutz:** Die Messung des Guards fand an der Fahrt der Öffnung vom Lavabett (Seed 42) einen Haken gleich am Start: Der Kurs drehte sich auf 0,05 Feldern um 1,51 (Halbmesser 0,03), je Bild 0,38. `bendLine` behandelt jetzt jede Stelle enger als `KINK` 0,3 Felder wie eine unpassende Stelle, das Fenster wird dort schmaler, bis der Bogen rund ist.
- **Guard** `src/scripts/games/mitwachsen-bogen-guard.test.ts`: jede `RideId` und jede weitere Fahrt der Figur (`JOURNEYS`: Öffnung von Traktor und Glutballon, Festfahrten, Glitzis Flüge), Bild für Bild wie die Fahr-Engine, dazu die Spur (Seil der Gondel, Seil des Seilzugs) und die Quellen (jede Datei, die eine Strecke baut, trägt sie ein). Ausnahmen (`EXCEPTIONS`, je mit der Aufgabe, die sie streicht): Schlitten, Rodelreifen, Schneeraupe (D4), Höhlenbahn (D2), Grubenbahn (D3), Regenbogen-, Obsidian- und Baumrutsche (D5), Glitzerblase, Glitzi samt erstem Flug, Flug von Bett zu Bett, Flug zum Fuß der Treppe und Festflug, Trage-Wölkchen (D6).

#### Gemessen

- Ohne sichtbare Änderung: Abdruck aller Strecken (Felder, Halte, Warteplätze, Strohballen, `seen`, `slow`, `ease`, Proben des Bogens je 0,25 Felder, Tafel und Bildstellen des Krans) über 46 Seeds (1–40, 42, 221, 233, 287, 2026, 123456), 1058 Strecken samt allen Fahrten der Öffnung und der Festfahrt: vor und nach dem Umbau Byte für Byte gleich. Mit dem Haken-Schutz ändern sich nur die Fahrten der Öffnung vom Lavabett in Seed 36 und 42 (beide gibt es weiter).
- Bild für Bild (50 ms, Seeds 1–20 und Regressions-Seeds), größte Drehung je Bild und engster Bogen: Traktor 0,094 (Halbmesser 1,02), Topfboot 0,091 (4,06), Glutballon 0,085 (6,0), Eichelgondel 0,073 (5,69), Hebekran 0,054 (6,71), Seilzug 0 (senkrecht); Fahrt der Öffnung des Traktors 0,259 (0,35), Glutballon bei der Öffnung 0,169 (2,22) und bei der Festfahrt 0,155 (0,90). Weg je Bild höchstens 0,57 Felder (Glutballon), nie zurück, kein Haken mehr.
- Guard: im normalen Lauf 18 s (10 Seeds), im tiefen 38 s (23 Seeds); nach der Durchsicht (Glitzi von jedem Bett, auch gerade über die Felsen, Seilzug in der Höhe gemessen) 16 s und 35 s.
- **Bauzeit** der Strecken des Traktors beim Laden der Welt (Pendel und Fahrten der Öffnung von allen fünf Betten, frische Welt, je drei Läufe, Container, in ms). Der Haken-Schutz tastete in jeder Runde von `bendLine` den ganzen Bogen alle 0,05 Felder ab, und `curve.at` suchte das Stück von hinten: Das kostete bis zu 37 % mehr. Seitdem sucht `curve.at` das Stück halbiert (gleiches Ergebnis), und `kinksOf` tastet nur, wenn `roundPath` einen Kreisbogen enger als 0,3 Felder gelegt hat (`radiusOf`; enger kann es sonst nirgends drehen). Abdruck aller Strecken über die 46 Seeds danach Byte für Byte gleich (1058 Strecken).

  | Seed | vor dem Haken-Schutz | mit Haken-Schutz | jetzt |
  | --- | --- | --- | --- |
  | 1 | 1 150 | 1 580 | 1 240 |
  | 7 | 800 | 855 | 775 |
  | 42 | 810 | 870 | 775 |
  | 233 | 1 545 | 2 065 | 1 320 |
  | 2026 | 815 | 875 | 775 |

  Seed 1 bleibt etwas über dem Stand davor: Dort findet der Haken-Schutz in 216 von 884 Runden einen Haken, und jede Runde mehr kostet; das Abtasten selbst nur noch 35 ms statt 140 ms.

#### Töne dieser Aufgabe

Keine: nur Bewegung und Prüfung.

#### Budget

Keine Grenze angehoben; das Bogen-Modul liegt in den Paketen von Wald und Lava, die den Bogen schon hatten (die Pipeline misst).

#### Tests

`src/lib/games/bend.test.ts` (neu: Wegsuche um eine Mauer ohne Ecke, Glätten, schmaler an unpassenden Stellen, `pin`, Kehre ohne Haken, Tempo in Kurven, Deichsel gleich lang, Eintrag nur aus `roundPath`, Messung erkennt einen rechten Winkel). `src/scripts/games/mitwachsen-bogen-guard.test.ts` (neu, siehe oben, mit Selbsttest: eine Strecke ohne Eintrag, ein eingetragener rechter Winkel und eine Ausnahme, die schon auf dem Bogen fährt, lassen ihn anschlagen). Die Tests von Traktor, Glutballon, Topfboot, Hebekran, Gondel, Seil und Seilzug laufen unverändert.

#### Offen

- `KNOWN_TURN`: Die Fahrt der Öffnung des Traktors dreht in engen Gängen (Grotte, Seed 233) je Bild bis 0,26, weil `paced` höchstens auf halbes Tempo bremst (`GAIT`); der Glutballon hat bei Öffnung und Festfahrt noch kein Langsamer in Kurven (D6). Beides nachbessern und die Einträge streichen (spätestens D7).
- Die Ausnahmen D2 bis D6 stellen ihre Fahrten um und streichen ihre Zeilen in `EXCEPTIONS` und `EXCEPTION_FILES`; D7 leert beide.

### Aufgabe D2: Zug Lichtung–Höhle in Bögen mit gebogenem Gleis (14.12.2026)

Zweig `feat/175-d-2` (auf `feat/175-d-1`). Regeln in der Spezifikation, Abschnitte „Tok und die Bahn“ (Trasse, Bild, Fahren) und „Fahren auf dem Bogen“.

- **Gleis auf dem Bogen** (`worlds/bahn/mitwachsen-rail-bend.ts`, `mitwachsen-rail-ground.ts`): Die rechtwinklige Trasse wird mit `bendLine` zum geschwungenen Gleis (auch schräg). Gerade bleiben das Gleis an beiden Bahnsteigen, Bucht mit Einschnitt und Tunnelportal, Tür und Gang bis zur ersten Ecke (`capsOf` im Bogen-Modul, Fenster 0, je ein Feld weiter). Die Felder unter dem Bogen sind die Gleisfelder für die Regeln (Tiere meiden sie, Tunnel dunkel, Bahnhöfe, Dämme), Höhen aus der Trasse, Rampen höchstens eine Stufe je 3 Felder. Überstehende Schwellen brauchen freien Boden daneben (abgesenkt, um eine Stufe aufgeschüttet oder Damm; in der Grotte höchstens eine Stufe, das Stück folgt dem Boden).
- **Platz für Bögen:** Die Trassen-Suche zahlt neben gesperrten Feldern mehr (`LINE.room`). Zuerst Plätze für Bahnhof Bär, deren ganzer Bogen mindestens 0,9 Felder weit ist (`LINE.bend`), mit Geraden nach dem Bahnsteig; sonst wie bisher. In der Grotte gerade Einfahrt vor dem Bahnsteig.
- **Feines Gleis:** je Feld die Mittellinie (`Rail.spots`, je ein Achtel Feld) und die Quader (`Rail.fine`): zwei Schienen und Schwellen im Raster eines Achtels (seit #188 Aufgabe F2 glatte Bänder ohne Raster, unten), in 2D und 3D dieselben (3D in der Geometrie des Stücks, flacher als `TINY`, also ohne Schatten; Schienen und Schwellen je 0,045 hoch statt 0,07/0,06).
- **Zug:** Bogen aus den Punkten der Mittellinie (`lineBend`), eingetragen mit `rememberBend`, langsamer in Bögen enger als 2 Felder (`sharpAt` mit eigener Grenze, `paced` mit der Deichsel 1,7 bis zur Lok), sanftes An- und Abfahren über 5 Felder, ohne feste Dauer (`ticks` 20–450). Wagen und Lok in festen Abständen längs des Bogens, 2D-Blickrichtung mit Hysterese. Guard: `hoehle` nicht mehr in `EXCEPTIONS`/`EXCEPTION_FILES`, die gezeichnete Mittellinie liegt auf dem gefahrenen Bogen.
- **Welten rücken:** Gleisfelder, in manchen Seeds Bahnhof Bär an einem anderen Platz, Felder neben dem Gleis abgesenkt oder aufgeschüttet; Betten bleiben. Abdrücke in `mitwachsen-wald-live.test.ts` neu gesetzt (mit den alten Werten im Kommentar). Der Bogen kreuzt den Gang an der Mündung oft schräg (Seeds 2, 12, 18, 30): Der Weg zu Fuß darf über das begehbare Gleis führen (`TWO_CORNERS` entfällt).

#### Gemessen

- Guard, tiefer Lauf (23 Seeds): größte Drehung je Bild 0,101 (Grenze 0,12), Weg je Bild höchstens 0,42 Felder, engster Bogen 0,914 Felder.
- Fahrdauer (nur Regeln, Stichprobe und Regressions-Seeds 1, 2, 7, 11, 12, 18, 42, 221, 233, 287, 2026, 123456): erste Fahrt bis zum Prellbock 18–26 s (vorher 15 s), ganze Linie bis Bahnhof Fledermaus 31–58 s (vorher 15–28 s). Auf Geraden 8 Felder je s, in jedem Bogen langsamer wie der Traktor.
- Bildzeit (`NATURAL=1 node scripts/measure-ride.ts`, Seed 1, 2 CPUs, 960 × 540, Software-WebGL): 3D im Stand 26,4 statt 26,3 Bilder je s; unterwegs 25,0 statt 26,5–26,8 Bilder je s (Median 33,4 ms wie vorher, 95 % unter 66,6 statt 50,1 ms; die Fahrt ist länger und führt über andere Stücke), `render` 0,75 statt 0,82 ms, Bau eines Stücks 1,4–1,5 ms wie vorher, kein Loch. Mit Schatten unter Schienen und Schwellen waren es 24,0–24,3, darum flacher. 2D (`TWO_D=1`): 60 Bilder je s vorher wie nachher.
- Quader des Gleises je Feld: im Mittel 5,7–10,2 (höchstens 28, schräg), vorher 4–6; je Seed 820–1 628, davon 75–281 über den Rand ihres Felds.
- Bauzeit einer Welt mit Gleis (Ausbau 1, Container, bester von drei Läufen, ms; ohne Bahn 310–490): Seed 1 455 (vorher 557), 7 500 (430), 11 631 (426), 42 370 (372), 221 623 (626), 233 412 (420), 2026 482 (405). Ein erster Stand rechnete den Abstand je Feld 25-mal und brauchte in Seed 11 1 270 ms; jetzt je Feld einmal.
- Bildzeit gleich gegen gleich (Durchsicht, 14.12.2026): dieselbe Strecke (Seed 1, Bahnhof Bär bis Prellbock), dasselbe Tempo (`SPEEDS=0,8`), vorher (Stand nach D1) und nachher, je zwei Läufe, 2 CPUs, 960 × 540, Software-WebGL. Im Stand an Bahnhof Bär (das neue Gleis im Bild): 26,2 statt 26,2–26,4 Bilder je s, 95 % unter 50,1 ms wie vorher, Dreiecke je Bild 100 297 statt 101 269 (die flacheren Schienen ohne Schatten sind nicht teurer). Unterwegs: Zeit im Spiel je Bild gleich (Rückrufe von `requestAnimationFrame`: Median 0,4 ms, 95 % unter 2,0 statt 2,3 ms), `render` 0,76–0,84 statt 0,95 ms, Bau eines Stücks 1,4–1,5 ms wie vorher, 30 Stücke wie vorher, kein Loch; 24,4–24,8 statt 26,1–26,5 Bilder je s, 95 % unter 66,6 statt 50,1–66,6 ms. Der Unterschied kommt aus der Fahrt: Sie dauert 21,3–21,8 statt 14,1–14,6 s, weil der Zug in den Bögen am Bahnhof langsamer fährt, und verweilt länger, wo viel im Bild ist (im Mittel 87 114 statt 81 006 Dreiecke und 99 statt 91 Aufrufe je Bild bei gleichem Höchstwert 100 124 statt 101 096). Das Raster der Software-WebGL rundet auf ganze Bilder (16,7 ms), so springt das 95-%-Maß von 50 auf 66,6 ms. Die Quader des Gleises zusammenzulegen bringt darum nichts. 2D: 59,9 Bilder je s im Stand und unterwegs, vorher wie nachher.

#### Durchsicht: jeder Seed behält sein Gleis (14.12.2026)

- Gemessen über Seeds 1–900, vorher (`c495428`) und nachher, je mit allen Paketen wie im Spiel und mit Grotte und Bahn allein (wie die Tests), Ausbau 2: Vorher wie nachher haben dieselben 888 Seeds eine Linie, jede mit dem Teil durch die Grotte bis Bahnhof Fledermaus. Ohne Gleis waren schon vorher 12 Seeds (33, 360, 365, 367, 394, 446, 483, 518, 695, 771, 822, 898: kein Platz für Bahnhof Bär, offene Frage an den Vater in `docs/todo.md`). Nur Seed 589 verlor sein Gleis: Sein Bogen berührte sich selbst. Neu ist darum ein letzter Durchgang (`tidy`, auf der Lichtung und in der Grotte): Berührt sich der Bogen, wird er dort schmaler bis auf die Treppe, statt nicht zu passen. Er läuft nur, wenn alle anderen scheitern, alle übrigen Welten bleiben also, wie sie waren. Seed 589 hat damit wieder sein Gleis (engster Bogen 0,35 Felder).
- Weiter Bogen (mindestens `LINE.bend` 0,9 Felder) in 845 Seeds. In 43 Seeds passt die Trasse nur mit engem Bogen (0,34–0,35 Felder), in 36 davon auf der Lichtung (25, 35, 39, 48, 68, 71, 100, 161, 187, 192, 215, 230, 239, 250, 295, 322, 391, 415, 451, 454, 553, 589, 616, 639, 645, 654, 662, 666, 673, 719, 768, 812, 838, 842, 853, 892), in 7 nur in der Grotte (63, 312, 470, 488, 566, 739, 829). Dort dreht der Zug je Bild bis 0,22–0,28 statt höchstens 0,10 (Guard-Grenze 0,12; der Guard prüft nur Seeds 1–20 und die Regressions-Seeds, die alle weit sind). Ein tieferes Langsamer nur an diesen Stellen (ausprobiert, je Stelle nach ihrem Halbmesser) brachte 0,13–0,16, machte die Fahrten dort aber 10–25 s länger, darum nicht übernommen. Seit #197 H2 (unten, Aufgabe H2) sind alle 43 ab 2,79 Felder weit.
- Test: `worlds/bahn/mitwachsen-line-seeds-1.test.ts` bis `-3` über Seeds 1–900, reihum auf die drei Dateien verteilt, in Abschnitten zu 30 (tiefer Lauf, im Container mit einem Worker zusammen 346 s, je Datei 116 s in einem eigenen Teil des tiefen Laufs: am Stück in einer Datei riss sie auf dem Runner die 8 min von Teil 6; sonst Seeds 1, 33, 589 und die Regressions-Seeds): jede Welt mit Linie bis zum Prellbock und bis Bahnhof Fledermaus, außer den 12 ohne Gleis, kein Bogen enger als 0,3 Felder.
- Regeln und Bild auf demselben Bogen: Die Regeln fuhren auf einem eigenen, rückwärts neu gerundeten Bogen (`back`), das Bild zeichnet auf `curve`. Jetzt ist `back` genau `curve` vom anderen Ende her (`reversePath` in `src/lib/games/curve.ts`, nicht neu gerundet). Geprüft in `mitwachsen-train.test.ts` (die eingetragene Strecke fährt auf `back`) und in `bendFaults` je Seed (Punkt für Punkt höchstens 0,001 Felder auseinander).
- Gerade in der Grotte: `bendFaults` prüft jetzt auch die Tür und den Gang bis vor seine erste Ecke und das Gleis am Bahnsteig von Bahnhof Fledermaus (genau durch die Mitten), und dass jedes Feld dieses Gleises den Bahnsteig neben sich hat.
- Browser-Test des Zugs: Drehung je Probe (0,2 s, vier Bilder) höchstens viermal `MAX_TURN` (0,48), nur gezählt, wo er fährt; in 3D hat jeder Wagen unterwegs einen stufenlosen Kurs. Gemessen in 2D und 3D 0,324 je Probe, 97 Proben.
- Fahrdauer: Mit weniger Bremsen in Bögen (Grenze je Bild 0,11 statt 0,085) wären die Fahrten nur 10–17 % kürzer, der Zug drehte sich je Bild aber bis 0,126 (über der Guard-Grenze); mit `TRAIN_WIDE` 1,5 oder weicherem Anfahren noch weniger. Frage an den Vater in #175 (14.12.2026); er hat **A, so lassen** gewählt (14.12.2026, D2 gemergt als #182), die Guard-Grenze bleibt 0,12.

#### Töne dieser Aufgabe

Keine neuen; Pfiff, „Uh-uh“, Ding-Dong wie bisher, unterwegs still.

#### Budget

Welt-Paket Bahn 73,4 KB (vorher 58,3) über der Grenze 60,8 KB: das Bogen-Modul beim Legen, das feine Gleis, der Bogen des Zugs; neue Grenze gemessen + 10 % = 80,7 KB. Grubenbahn 29 302 Bytes, 16 Bytes über 28,6 KB (`spreadArcs` aus `cellsAlong` gelöst), neue Grenze 31,5 KB. Vorab-Speicher 1 205 von 1 266 KiB.

#### Tests

`worlds/bahn/mitwachsen-rail-bend.test.ts` (neu), `mitwachsen-line.test.ts` („auf dem Bogen“ statt „rechtwinklig“, Tempo längs des Bogens statt 15–20 s, Mündung über das Gleis erreichbar), `mitwachsen-train.test.ts`, `mitwachsen-station-look.test.ts`, `mitwachsen-build2.test.ts`, `fahrt/mitwachsen-ride.test.ts` (`rideTicks` mit einem Tempo wie Funkel), `hoehle/mitwachsen-heave.test.ts`, `src/lib/games/bend.test.ts` (`capsOf`, `cap`, `sharpAt` mit Grenze), `curve.test.ts` (`spreadArcs`), Guard. Browser-Test „Spiel: Zug per Entwickler-Schalter: einsteigen, erste Fahrt …“ (2D und 3D): ganze Fahrt alle 0,2 s abgetastet, der Wagen liegt auf der Mittellinie, kein Sprung. Alle Browser-Tests zu Zug, Bahn, Gleis und Tok laufen lokal grün (29). Seit der Durchsicht dazu `mitwachsen-line-seeds.test.ts` (Seeds 1–900), `curve.test.ts` (`reversePath`) und die Prüfungen oben.

#### Offen

- Entschieden (#175, 14.12.2026): Fahrten dauern etwa doppelt so lange, weil der Zug in Bögen bremst. Der Vater hat **A, so lassen** gewählt; B (weniger bremsen, Guard-Grenze 0,13) und C (auf Geraden schneller) entfallen.
- Die 43 Seeds mit engem Bogen (0,35 Felder): Dort dreht der Zug je Bild stärker als der Guard erlaubt (Durchsicht oben).
- `KNOWN_TURN` und D3 bis D7 wie nach D1.

### Aufgabe D3: Grubenbahn im Glitzergang in Bögen (14.12.2026)

Zweig `feat/175-d-3` (auf `feat/175-d-2`, wird auf `main` umgesetzt, sobald D2 gemergt ist). Regeln in der Spezifikation, Abschnitte „Die Grubenbahn Funkel“ (Gegraben, Strecke, Eigenes Gleisbild, Klingeltore, Glitzergang), „Grotte vorbereiten“ (Platz neben dem offenen Gleis) und „Fahren auf dem Bogen“.

- **Feines Gleis geteilt** (`src/lib/games/rail-fine.ts`): Das Raster aus Schienen und Schwellen der Höhlenbahn (D2) liegt jetzt im gemeinsamen Unterbau, die Spur als Parameter (Pakete importieren einander nicht). Neu: eine geschlossene Runde (kein halbes Feld über die Enden, Schwellen gleichmäßig über die ganze Runde) und `clip` (eine Schwelle über einem Feld, das frei bleiben muss, endet dort kürzer). Das Gleis der Höhlenbahn bleibt Byte für Byte gleich.
- **Gleis im Bogen** (`worlds/grube/mitwachsen-grube-bend.ts`, `layGrube` in `mitwachsen-funkel.ts`): Die geplante Runde der Grotte (rechtwinklig, `Lane.at`) wird mit `bendLine` geglättet und gerundet, geschlossen am Sitz. Das gerade Stück am Halt bleibt genau auf seinen Feldern (`capsOf`, ohne je zwei Felder an seinen Enden; Fenster dahinter je Punkt eins breiter), so schließt sich die Runde ohne Knick. Frei für den Bogen sind nur Felder der Schleife, die nach dem Graben Boden sind, und nur gleich hoch; Schienen ragen nie über ein Feld, das nicht frei ist. Wo es nicht passt, wird das Fenster schmaler und zuletzt der Bogen enger, nie enger als 0,3 Felder (im engen Gang: kleinerer Halbmesser, wo es eng ist). Notfall genau auf der Treppe (`stairLoop`), gibt es in keiner Welt. Je Feld unter dem Bogen `Cell.ride`, `Lane.bent` (Platz ab dem Sitz), `Lane.spots` (Mittellinie), `Lane.fine` (schmale Spur: Schienen in Spalte 2 und 5, kurze Schwellen).
- **Klingeltore** an der Schranke: Die Enden des Gangs und die Pfosten daneben (Nachbarn neben offenem Gleis) sind die Schranke zwischen Grotte und Gang. Der Bogen darf hindurch; wo er sie quert, wird das Feld Klingeltor (fest für Füße), sonst bleibt es Fels. **Je Ende ein Feld** (Review): Quert der Bogen an einem Ende zwei Felder der Schranke, ist das für `bendLine` eine schlechte Stelle (`LoopGround.gate`), das Fenster wird dort schmaler. Vorher querte er in 26 von 300 Seeds an einem Ende auch einen Pfosten; das zweite Feld war fest, sah aber aus wie Grottenboden (das Tor stand nur auf dem ersten). Jetzt in 20 dieser Seeds ein Feld; in 6 (82, 142, 173, 195, 221, 284) ginge es nur mit Bögen von 0,51–0,73 Feldern (Drehung je Bild bis 0,16, über der Grenze des Guards), dort bleibt der weite Bogen (`GATE_TIGHT` 0,75) und auf jedem der beiden Felder steht ein eigenes Tor mit Scheibe (`Gang.bodies`), das beim Anstoßen für sich wackelt. Die Regel verschiebt den Bogen auch in anderen Seeds leicht (Zwischenstände von `bendLine` querten zwei Felder), engster Bogen und Drehung bleiben gleich. Zu Fuß kommt man so weiter nie in den Gang (Test „Gang nur für Züge“ über die Seeds). Erster Versuch mit festem Tor in der Mitte des Endfelds: Am Eingang liegt das Tor meist in einer Ecke, der Pfosten innen erlaubte höchstens Bögen von etwa 0,85 Feldern und zwang mit dem weichen Schmalerwerden den ganzen Gang dahinter auf die Treppe (in 8 von 40 Seeds Bögen unter 0,75, Drehung je Bild bis 0,2).
- **Platz neben dem offenen Gleis** (`worlds/hoehle/mitwachsen-lane.ts`): Die Grotte markiert ihn jetzt (`Cell.lane` mit `part` `room`); er war schon frei und eben, jetzt ist er auch kein Wohnplatz (vorher lagen Wohnplätze dort, das Gleis im Bogen hätte sie eingeschlossen). Abdrücke der Welten in `mitwachsen-wolken-live.test.ts`, `mitwachsen-lava-live.test.ts` und `mitwachsen-wald-live.test.ts` neu gesetzt (alte Werte im Kommentar). Betten, Halte, Bahnsteig, Klangstein und Zahlensteine bleiben, wo sie waren.
- **Funkel** auf dem gemeinsamen Bogen-Modul: Bogen aus den Punkten der Mittellinie (`spotsCurve`), eingetragen mit `rememberBend`, Tempo je Feld aus dem Bogen (`paced`, `sharpAt` mit Deichsel eine Wagenlänge und Grenze 2 Felder, die engen Stellen verdichtet, `dense`), sanft an und ab über 5 Felder am Halt (auch zwischen zwei Runden), ohne feste Dauer (`ticks` 20–450 wie der Zug). Lok, Sitzwagen und hinterer Wagen genau auf dem Bogen, je eine Wagenlänge auseinander, 2D-Blickrichtung mit Hysterese, stufenloser Kurs in 3D. Halt, Klingeltore (Scheibe, Röhren, Töne beim Durchfahren), Lichter auf dem Dach, Zahlensteine, Wasserfall und Wandkristalle wie bisher; Kristalle und Wasserfall suchen ihr Feld an der Wand auch schräg daneben oder zwei Felder weit.
- **Guard:** `grube` nicht mehr in `EXCEPTIONS`/`EXCEPTION_FILES`, die gezeichnete Mittellinie liegt auf dem gefahrenen Bogen (`TRACKS.grube`).

#### Gemessen

- Seeds 1–300 (Grotte und Grubenbahn, gegraben): jede Welt hat ihre Runde; engster Bogen 0,762 Felder (nach dem Review 0,761), Drehung je Bild höchstens 0,107 (nach dem Review 0,108; Guard-Grenze 0,12), Weg je Bild höchstens 0,43 Felder. Zwei Felder Tor an einem Ende: vor dem Review 26 Seeds, danach 6, dort mit zwei Toren im Bild (oben, Klingeltore). Wandkristalle je Gang 18 bis 21 (vorher 20 bis 22, gezählt in Seeds 1–40), Wasserfall immer.
- Fahrdauer einer Runde (nur Regeln, Seeds 1–300): 34,4–37,4 s, im Mittel 35,7 s (nach dem Review gezählt mit den Takten wie `lapFrames` im Test: 34,5–38,5 s, im Mittel 36,0 s) (vorher 15–20 s, gemessen im Browser 23 s samt Ein- und Aussteigen, jetzt 38,7 s). Der Bogen ist 132–136 Felder lang (131,6–135,8) (bei 8 Feldern je s gut 17 s); die Runde hat viele enge Bögen (Ecken am Halt, Umkehr, Eingang des Gangs, die Wellen der Wand im Gang), dort fährt Funkel so langsam wie der Traktor. Dieselbe Frage wie bei D2, entschieden wie dort: A, so lassen (#175, 14.12.2026).
- Bildzeit (`GRUBE=1 node scripts/measure-ride.ts`, neu; Seed 1, 2 CPUs, 960 × 540, Software-WebGL), vorher (Stand D2) und nachher, je zwei Runden: 3D im Stand 31,2 statt 32,8 Bilder je s, unterwegs 30,1 statt 31,0–31,5 (Median 33,3 ms und 95 % unter 33,4–33,5 ms wie vorher), `render` 0,73 statt 0,90–1,00 ms, Bau eines Stücks 1,6–1,7 ms wie vorher, 55 Stücke wie vorher, kein Loch. 2D 60 Bilder je s vorher wie nachher.
- Quader des Gleises je Feld im Mittel 10,8 (höchstens 28), vorher 4–6.
- Bauzeit einer Welt mit Grotte und gegrabenem Gang (Seeds 1–10, Container): 214 statt 198 ms (ohne Graben 192 ms).

#### Töne dieser Aufgabe

Keine neuen; Signal, Röhren der Klingeltore, Tuten mit Echo, Zahlensteine wie bisher, unterwegs still.

#### Budget

Welt-Paket Grubenbahn 42,1 KB (43 061 Bytes) über der Grenze 31,5 KB: das Bogen-Modul (bend.ts), das feine Gleis (rail-fine.ts) und das Legen; neue Grenze gemessen + 10 % = 46,3 KB. Vorab-Speicher ohne Three.js 1 210,3 von 1 265,6 KiB, keine Grenze geändert.

#### Tests

`worlds/grube/mitwachsen-grube-bend.test.ts` und `src/lib/games/rail-fine.test.ts` (neu), `mitwachsen-funkel.test.ts` (Strecke auf dem Bogen, Tore an der Schranke, Dauer wie die Fahr-Engine, neu: „fährt im Bogen so natürlich wie der Traktor“ Bild für Bild über die Seeds), `mitwachsen-gang.test.ts` (neu nach dem Review: „jedes Klingeltor hat ein Tor im Bild …“ über Seeds 1–20 im tiefen Lauf, die 6 Seeds mit zwei Toren und 3, die vorher zwei hatten), `mitwachsen-funkel-look.test.ts` (Wagen auf dem Bogen, nah am gezeichneten Gleis), `mitwachsen-dig.test.ts` (nach dem Review: das gelegte Gleis gleich dem gegrabenen, Seed 1 und 5 weitere), `mitwachsen-grube-fine.test.ts`, `fahrt/mitwachsen-ride.test.ts` (Funkel ohne feste Dauer), Abdrücke, Guard. Browser-Test „Spiel: Grubenbähnchen Funkel per Entwickler-Schalter: eine ganze Runde …“ (2D und 3D): ganze Runde alle 0,2 s abgetastet, der Sitzwagen liegt auf der Mittellinie, kein Sprung, ohne Ruck; die übrigen Browser-Tests von Funkel und Glitzergang mit Platz für die längere Runde, alle grün, dazu die der Höhle.

#### Offen

- Fahrdauer entschieden wie bei D2 (#175, 14.12.2026, **A, so lassen**): Eine Runde dauert etwa 34–38 s statt 15–20 s (drei Runden über die Zahlensteine etwa 2 Minuten), Guard-Grenze 0,12. Die für die längere Runde angehobenen Grenzen der Browser-Tests (Schleifen 60 → 100, 30 → 60, 60 → 120) bleiben, weil sie an der gemessenen Runde hängen.
- Erledigt nach dem Review: Das Gleis, das der Maulwurf beim Graben hinter sich liegen lässt, liegt schon fein im Bogen, genau wie danach (`plannedBent`: `layGrube` auf einer Kopie der Felder, als wäre gegraben; über 30 Seeds mit allen Paketen gleich dem gegrabenen Gleis, einmal je Welt 23 ms im Mittel, höchstens 29 ms, gerechnet während der Maulwurf klopft). Zum Augenblick `pop` fällt nur das Erdbett weg, im Gang kommt das Gleis dazu; `railShape` (rechtwinklige Stücke) ist entfernt.
- In 6 von 300 Seeds stehen an einem Ende zwei Tore hintereinander (je mit eigenem Tor im Bild); am Gerät ansehen, ob das gut aussieht.
- `KNOWN_TURN` und D4 bis D7 wie nach D2.

### Aufgabe D4: Schlitten, Schneeraupe und Rodelreifen in Bögen (14.12.2026)

Zweig `feat/175-d-4` (auf `main` nach D3, #183). Regeln in der Spezifikation, Abschnitt „Fahren auf dem Bogen“, Unterabschnitt „Schlitten, Schneeraupe und Rodelreifen auf dem Bogen“, dazu „Der Schlitten“, „Der Rodelberg“, „Die Schneeraupe“.

- **Gemeinsamer Unterbau** (alles in `src/lib/games/`, rein und generisch): `bend-stair.ts` legt eine Treppe auf den Bogen (`bendLine` mit festen Punkten, freien Feldern und Schritten vom Aufrufer; als Runde mit Überhang `period`, jede schlechte Stelle und jeder Haken in jeder Runde) und rechnet das Tempo je Feld (`paceOf`: `paced`, `sharpAt`, verdichtet, an sehr engen Stellen je Stelle tiefer langsamer `RideRoute.slow.low` bis 0,15, nah an den Halten nur, was dem sanften Anfahren fehlt; `paced` nimmt jetzt den Weg je Bild des Fahrzeugs). `bend-pose.ts`: Lage im Bild genau auf dem Bogen (`poseOnBend`), Höhe über Stufen (`heightUnder`, nie unter das Feld darunter). `band-fine.ts`: feine Spuren als Streifen längs des Bogens im Raster von einem Achtel Feld. `dip` in `ramp.ts` kennt je Stelle eine eigene Tiefe; `DrawRails` bekommt die Welt.
- **Schlitten:** auf der Lichtung Wegsuche über die acht Nachbarn mit etwas Aufpreis neben Hindernissen (lieber in der Mitte), die ganze Treppe auf dem Bogen, gerade nur durch die Tür. Seine Felder unter dem Bogen kennt auch der Traktor (`sledOnLichtung`). Rentier eine Deichsel voraus, am Halt schon so, wie sie losfahren. Kufenspur als feine Marken längs des Bogens. Tempo 8 Felder je s, ohne feste Dauer. Kein Wohnplatz mehr bis ein Feld neben Strecke und Platz.
- **Schneeraupe:** Runde mit 30 Feldern Überhang auf dem Bogen, daraus genau eine Runde, die sich ohne Knick schließt; Halt auf dem Feld unter dem Bogen, höchstens eins neben dem Halt der Runde. Piste als feine Quader längs des Bogens (`DrawRails`, 2D und 3D) statt Kacheln je Feld. Kein Wohnplatz mehr bis zwei Felder neben der Runde. Tempo 8 Felder je s längs des Bogens.
- **Rodelreifen:** Die Bahn am Rodelberg ist jetzt ein weiter Schwung (drei Felder hinab, schräg nach Südosten, Auslauf): In den drei engen Kehren der alten Bahn kroch der Reifen auf dem Bogen (gemessen 10–15 s für 22 Felder, Drehung je Bild bis 0,116). Berg, Treppe, Fußabdruck und Auslauf bleiben, wo sie waren. Eisrinne mit zwei Wällen aus Schnee längs des Bogens.
- **Guard:** `schlitten`, `raupe`, `rodel` nicht mehr in `EXCEPTIONS`/`EXCEPTION_FILES`; ihre Spuren liegen auf dem gefahrenen Bogen (`TRACKS`: Kufen, Piste, Rinne); ein Fahrzeug nur bergab wird nur hinab gemessen.
- **Abdrücke** der Welten des Kindes bewusst neu gesetzt (Wohnplätze neben Schneespur und Runde, Bahn am Rodelberg), alte Werte im Kommentar.

#### Gemessen

- Guard über Seeds 1–20 und die Regressions-Seeds (tiefer Lauf): Schlitten Drehung je Bild höchstens 0,094, engster Bogen 0,49 Felder; Schneeraupe 0,095 und 0,42; Rodelreifen 0,090 und 1,58 (Guard-Grenze 0,12, Bogen 0,3).
- Fahrdauer (Regeln, Seeds 1–20): Schlitten 15–34 s (vorher 15–20 s, feste Dauer), Schneeraupe 29–52 s (vorher 25–38 s), Rodelreifen 3,5–6,3 s (vorher 4–6 s). Schlitten und Raupe bremsen in engen Bögen wie Zug und Funkel (Entscheidung A des Vaters zu D2).
- Rechenzeit je Welt (Container, erster Aufruf): Strecke des Schlittens 70–80 ms (davon 50–65 ms die Suche auf der Lichtung wie bisher), Runde der Raupe 25–55 ms, ihre Piste 40–50 ms, Bahn und Rinne unter 10 ms.
- Quader der Piste je Runde etwa 1 000 (mit Kettenspuren waren es 4 000, im Bild in 3D spürbar, darum ohne), der Rinne etwa 140, Marken der Kufen 470–850.
- Bildzeit (`RAUPE=1 node scripts/measure-ride.ts`, neu; Seed 1, 2 CPUs, 960 × 540, Software-WebGL im Container), vorher (Stand D3: Runde als Treppe, Piste als Kachel je Feld) und nachher, je zwei Läufe: 3D im Stand neben dem Halt 37,6 statt 41,7–42,4 Bilder je s (Median 33,3 statt 16,7 ms), eine Runde 35,1 statt 37,4–37,7 Bilder je s (Median 33,3 ms und 95 % unter 33,4 ms wie vorher), `render` 0,77–0,83 statt 0,83–0,84 ms, Bau eines Stücks 1,1 statt 1,0 ms, kein Loch. Mit Kettenspuren in der Piste (4 000 Quader) waren es 35,2–35,5 im Stand und 33,7–33,8 unterwegs, darum ohne. 2D 60 Bilder je s vorher wie nachher.

#### Töne dieser Aufgabe

Keine neuen; Schellen, Signale und Freude der drei Fahrzeuge wie bisher, unterwegs still.

#### Budget

Welt-Paket Eis 111,8 KB (114 461 Bytes) über der Grenze 100,9 KB: das Bogen-Modul samt Unterbau (bend.ts, curve.ts, bend-stair.ts, bend-pose.ts, band-fine.ts), die Runde mit Überhang, Piste und Rinne; neue Grenze gemessen + 10 % = 123,0 KB. Welt-Paket Wald 137,2 KB (140 517 Bytes) über der Grenze 136,0 KB: Der Traktor kennt die Strecke des Schlittens auf der Lichtung (`sledLane` mit bend-stair.ts); neue Grenze gemessen + 10 % = 150,9 KB. Vorab-Speicher ohne Three.js 1 219,5 von 1 265,6 KiB, keine Grenze geändert.

#### Tests

`src/lib/games/band-fine.test.ts`, `bend-pose.test.ts`, `bend-stair.test.ts` (neu), `ramp.test.ts` (`dip` mit `low`); `mitwachsen-sled-route.test.ts`, `mitwachsen-sled.test.ts`, `mitwachsen-sled-look.test.ts`, `mitwachsen-cat.test.ts`, `mitwachsen-tube.test.ts` (Strecken auf dem Bogen, Dauer ohne feste Zeit, Bild auf dem Bogen, Spuren), `mitwachsen-ride-height.test.ts` (Höhe über Stufen), `mitwachsen-ride-off.test.ts` (Ruck im Bild auf dem Bogen-Modul), `fahrt/mitwachsen-ride.test.ts`, `mitwachsen-ride-save.test.ts`, Abdrücke, Guard. Browser-Tests (2D und 3D, je 0,2 s abgetastet, `sampleRide`): „Spiel: Schlitten bringt heim …“ (die ganze Festfahrt), „Spiel: Schneeraupe: …“ (eine ganze Runde), „Spiel: Rodelberg: …“ (die ganze Abfahrt): kein Sprung, in 3D stufenloser Kurs, je Probe höchstens viermal `MAX_TURN`.

#### Offen

- Fahrdauer: Schlitten und Raupe brauchen in engen Bögen länger (oben); wie bei Zug und Funkel entschieden (A, so lassen), hier nicht neu gefragt.
- Der Rodelberg hat statt drei Kehren einen weiten Schwung (die Kehren ließen sich nicht natürlich fahren); am Gerät ansehen, ob das Kind die Kehren vermisst.
- Die Schneeraupe hält auf dem Feld unter dem Bogen, das bis ein Feld neben dem gebauten Halt der Runde liegen kann; Schild und Warteplätze folgen ihm.
- Kettenspuren in der Piste weggelassen (zu viele Quader für 3D), wie vorher nicht gebaut.
- D5 bis D7 wie nach D3; `KNOWN_TURN` unverändert.

### Aufgabe D5: Rutschen mit gebogener Rinne (14.12.2026)

Zweig `feat/175-d-5` (gestapelt auf `feat/175-d-4`). Regeln in der Spezifikation, Abschnitt „Fahren auf dem Bogen“, Unterabschnitt „Rutschen auf dem Bogen“, dazu die Spielorte der Wolkenwelt (Regenbogenrutsche), der Lava-Welt (Obsidianrutsche) und die Baumrutsche der Wald-Welt.

- **Gemeinsamer Unterbau** (`src/lib/games/`): `downhillStair` in `bend-stair.ts` legt eine Bahn nur bergab auf den Bogen (neben der Treppe nur auf gleicher Höhe, unter dem Bogen nie bergauf, höchstens eine Stufe); sie hängt nur an den Höhen, darum legt der Bau die Bahn auf dieselben Felder, auf denen später die Strecke fährt. `bandTexels` kennt `rise` (Höhe je Stelle längs des Bogens, die Probe nächst der Mitte eines Texels gilt): eine feine Spur, die in die Höhe läuft.
- **Regenbogenrutsche:** die Dreiviertel-Spirale um den Gipfel auf dem Bogen, Regenbogenboden auf den Feldern unter ihm (die alte Treppe daneben ist wieder Wolke), darauf eine Rinne aus fünf Bändern des Regenbogens zwischen zwei Wällen aus Wolke (Haken `rails`, nach dem Schleier der Brücken). Das Polster gleitet auf dem Bogen, Höhe aus dem Boden (`heightUnder`).
- **Obsidianrutsche:** die Bahn vom Terrassenrand ins Dampftal auf dem Bogen, Obsidian auf den Feldern unter ihm, darauf eine Rinne aus Obsidian mit Glanzstreifen in Vanille und einem Rand aus grauen Basaltkieseln (Haken `decos`). Die Matte gleitet auf dem Bogen.
- **Baumrutsche:** statt gerade jetzt im weiten Bogen zur Seite (Wegpunkte `[10,0]`, `[13,0]`, `[15,1]`, `[17,2]`, die ersten zwei Felder fest, damit Startbrett und Randfeld der Krone in einer Linie liegen); Startbrett, Rinne und Laubkissen auf den Feldern unter dem Bogen. Die Rinne ist ein feines Modell längs des Bogens, jeder Texel auf der Höhe der Kurve an seiner Stelle (`slideZAt`), je Feld ein Pfosten unter dem Bogen. Die Matte gleitet genau auf dem Bogen, unterwegs mit stufenlosem Kurs.
- **Tempo:** Regenbogen- und Obsidianrutsche mit `paceOf` (Deichsel 0,3, Grenze 1,8, weich langsamer nur über 2 Felder, sonst kröche das Polster fast den ganzen Weg: mit 5 Feldern waren es 10 s), sanft an und ab über 2 Felder; `ticks` 20 bis 450 statt fester Dauer. Die Baumrutsche zählt wie bisher die Rinne samt Höhe als Weg, jetzt längs des Bogens.
- **Guard:** `rutsche`, `obsidian`, `baumrutsche` und ihre Dateien nicht mehr in `EXCEPTIONS`/`EXCEPTION_FILES`; ihre Rinnen liegen auf dem gefahrenen Bogen (`TRACKS`).
- **Abdrücke** der Welten mit Wolken-, Lava- oder Wald-Welt bewusst neu gesetzt (Felder der drei Rutschen), alte Werte im Kommentar.

#### Gemessen

- Über Seeds 1–20 (die Bahnen sind in jeder Welt gleich): Regenbogenrutsche 21 Felder unter dem Bogen (vorher 25 der Treppe), engster Bogen 0,91 Felder am Ostrand des Bergs, 8,1 s hinab (vorher etwa 6,5 s), Drehung je Bild höchstens 0,078; Obsidianrutsche 29 Felder (vorher 31), 2,5, 5,6 s (vorher etwa 7 s), 0,087; Baumrutsche 10 Felder (vorher 8), 3,74, 3,9 s (vorher 4,1 s), 0,047. Guard-Grenze 0,12, Bogen 0,3.
- Quader der Rinnen (Seed 1): Obsidian 584 (vorher 58 Platten), Regenbogen 430 (vorher keine, nur Boden), Baumrutsche 278 (vorher etwa 160); die Baumrutsche wird je Welt einmal in 34 ms gebaut. Die Rinnen sind feste Dinge der Stücke wie die Eisrinne am Rodelberg; eine Bildzeit habe ich für D5 nicht neu gemessen (offen).

#### Töne dieser Aufgabe

Keine neuen; jede Rutsche klingt wie bisher (Regenbogen G6 → E6 → C6, Obsidian E6 → D6 → A5, Baumrutsche ein gleitender Ton A5 hinab zu A4 beim Losrutschen), unterwegs still.

#### Budget

Welt-Paket Wolken 106,0 KB (108 499 Bytes) über der Grenze 96,8 KB: Das Paket trägt jetzt das gemeinsame Bogen-Modul für die Regenbogenrutsche (bend.ts, curve.ts, bend-stair.ts, bend-pose.ts, band-fine.ts); neue Grenze gemessen + 10 % = 116,6 KB. Lava 144,9 von 148,6 KB, Wald 140,9 von 150,9 KB, unverändert. Vorab-Speicher ohne Three.js 1 222,2 von 1 265,6 KiB.

#### Tests

`bend-stair.test.ts` („downhillStair …“), `band-fine.test.ts` („rise …“); `mitwachsen-lava-spielorte.test.ts`, `wolken/mitwachsen-spielorte.test.ts`, `wald/mitwachsen-rutsche.test.ts` (Bahn auf dem Bogen, Felder unter ihm, Rinne längs des Bogens, Matte und Polster auf dem Bogen, Dauer ohne feste Zeit), `mitwachsen-bruecken.test.ts` (Haken `rails` mit Schleier und Rinne), Abdrücke, Guard. Browser-Tests (2D und 3D): „Spiel: Obsidianrutsche gleitet auf ihrem Bogen hinab …“ (neu, je 0,2 s abgetastet mit `sampleRide`), „Spiel: Trampolin federt …“ (die Regenbogenrutsche je 0,2 s abgetastet), „Spiel: mit dem Seilzug hinauf, die Baumrutsche hinab …“ (seitlich gebogen, in 3D Kurs je Bild höchstens `MAX_TURN`).

#### Offen

- Die Regenbogenrutsche dauert 8,1 s statt 6,5 s, weil das Polster im engen Bogen am Ostrand des Bergs bremst (der Berg ist dort schmal, ein weiterer Bogen passt nicht); wie bei Zug und Funkel (A, so lassen) nicht neu gefragt.
- Die Baumrutsche schwingt jetzt zur Seite statt gerade hinab; am Gerät ansehen.
- Bildzeit in 3D mit den neuen Rinnen nicht gemessen (die Rinnen sind feste Quader der Stücke, Größenordnung wie die Eisrinne aus D4).
- D6 und D7 wie nach D4; `KNOWN_TURN` unverändert.

### Aufgabe D6: Flüge, Wolkenwelt und Reittiere (14.12.2026)

Zweig `feat/175-d-6` (gestapelt auf `feat/175-d-5`). Regeln in der Spezifikation, Abschnitt „Fahren auf dem Bogen“, Unterabschnitt „Flüge und Wolkenwelt auf dem Bogen“, dazu „Glitzi fliegt“, Trage-Wölkchen und Glitzerblase der Wolkenwelt.

- **Gemeinsamer Unterbau** (`src/lib/games/bend.ts`): `flyLine` macht aus der Treppe durch die Wegpunkte eines Flugs eine geschwungene Linie (`bendLine`), Tempo je Feld aus dem Bogen (`paced`, eng ist, was bei vollem Tempo mehr als `TURN` je Bild dreht), auf Wunsch mit senkrechtem Aufstieg am Anfang (`hover`); `lowsAt` bremst an einer sehr engen Stelle (einer Kehre im Gang) tiefer als das gewöhnliche Langsamer, nie unter `LOWEST` 0,08.
- **Glitzi:** alle Flüge (erster Flug von jedem Bett, von Bett zu Bett, gerade über die Felsen, zum Fuß der Treppe, Festfahrt) auf dem Bogen, nie über eine Torplatte und nie über Fels, den die Treppe nicht quert (`airFaults`: Er bleibt im Gang). Sanft an und ab (`EASE` 3). Die Schleife der Festfahrt ist jetzt ein Kreis, tangential hinein und hinaus (`loopWay`), statt einer Raute. Tempo `pace` 1,01 längs des Bogens (höchstens gut 11 Felder je s im Bild; vorher 1,2 in Schritten des Rasters, gerade bis 13,2, schräg gut 9): Mit 1,2 flog er bis 0,67 Felder je Bild, der Guard erlaubt 0,6. 1,01 ist das größte Tempo mit Rand: Gemessen fliegt er je Bild bis 0,586 × `pace` Felder (`LONG` und das Tempo je Feld aus dem Bogen), mit 1,08 bis 0,633, mit 1,02 bis 0,5997, mit 1,01 bis 0,590.
- **Gerade über die Felsen** (#52): Ob er gerade fliegt (`clear`), prüft jetzt die Felder unter genau dem Bogen, den er fliegt, bis in die Öffnung des Wolkentors (`legOf` mit `route` und `end`, `inMouth`), dazu wie bisher die Treppe bis zur Tür. Vorher prüfte es nur die Treppe; der Bogen verließ sie vor der Tür um 1 bis 4 Felder (Seeds 1–120, etwa 104 eis, 90 und 111 hoehle), und über ungeprüftem Nebel hätte der gerade Flug Nebel gelichtet. Die Strecken des Flugs teilen Flug und gerader Weg in `worlds/wolken/mitwachsen-air-route.ts` (ohne Zyklus). Dreht der Bogen an der Tür schärfer, als das Bild erlaubt (Kehre, weil das Bett jenseits des Tors liegt; im tiefen Lauf Seed 4 und 5 eis, Kurs sprang um 19° und 24° je Viertelfeld), fliegt er nicht gerade, sondern durch die Tür seiner Welt (`kinked`, dieselbe Grenze `SWING / 4` wie `mitwachsen-glide.test.ts`).
- **Glitzerblase:** über die Felder ihrer Schleife mit schmalem Fenster (`LANE_WIN` 3), nie über die Zahlensteine; Strecke für die Regeln sind die Felder unter dem Bogen und die ganze Schleife. Der Regenbogenring steht am nächsten Feld der Fahrt.
- **Trage-Wölkchen:** gerade auf dem Bogen, sanft an und ab (`EASE` 2), heim wie hin dasselbe Tempo je Feld (`both`).
- **Bild:** `glide` liest den Bogen der Strecke (Lage, Kurs, Neigung, 2D-Blickrichtung) statt des Flug-Mittels aus #65; Höhe wie bisher.
- **Glutballon:** in engen Kurven langsamer wie der Traktor (`paced`, `lowsAt`, als Pendel `both`), damit verschwinden `ballon-tor` und `ballon-fest` aus `KNOWN_TURN`; der Korb steigt am Halt etwas flacher über eine Stufe (`SLOW` 0,4).
- **Reittiere:** Es gibt keine (keine `RideId` und keine Fahrt mit einem Tier unter der Figur); kommt eins, fängt der Guard es wie jede neue Fahrt.
- **Guard:** `EXCEPTIONS` und `EXCEPTION_FILES` leer, `KNOWN_TURN` nur noch `traktor-tor`; Glitzis gewöhnliche Strecken sind seine Flüge von Bett zu Bett (`ORDINARY`).
- **Welten:** Lage der Welten unverändert (Abdrücke gleich); es ändern sich nur die Felder der Flüge (`path`, `on`).

#### Gemessen

- Guard-Seeds (1, 7, 42 und die Regressions-Seeds; tief 1–20), je Bild höchstens: Glitzi 0,099 Drehung und 0,590 Felder Weg (`pace` 1,01), engster Bogen 0,77 Felder (eine Kehre gerade aus dem Gletschertal, Seed 221); Glitzerblase 0,038 und 0,155; Trage-Wölkchen 0,007 und 0,233; Glutballon 0,091 (vorher bis 0,169) und 0,434. Grenzen 0,12 und 0,6.
- Dauer der Flüge über Seeds 1–900, wie die Fahr-Engine fliegt (`emptyTicks`): erster Flug von der Lichtung höchstens 18,3 s, aus dem Gletschertal 22,5 s, von Bett zu Bett Lichtung ↔ Wolkenbett höchstens 21,6 s, Gletschertal → Wolkenbett 28,2 s, Festfahrt 29,4 s, zum Fuß der Treppe 20,1 s (kurze Flüge dauern weiter mindestens 15 s, dazu sanft an und ab; gemessen mit `pace` 1,0, mit 1,01 gut 1 % kürzer). Über 30 s nur aus der Grotte, neu gemessen mit `pace` 1,01: die bekannten Seeds (`LONG_BUDDY`, höchstens 37,4 s in Seed 80, vor D6 35,7 s; 418 jetzt 32,2 s statt 39 s) und neu 715 (31,5 s); 836 (mit `pace` 1,0 30,2 s) bleibt mit 29,8 s darunter.
- Glutballon von Halt zu Halt samt Abheben, Landen und Langsamer in Kurven über Seeds 1–300 und die Regressions-Seeds 6,03 bis 7,13 Felder des Bogens je s, im Mittel 6,42 (`seen` endet bei der Länge des Bogens): Die Grenze im Test bleibt 5,8.
- Glitzerblase: 53 Felder längs des Bogens, eine Runde 22,6 s (vorher 22,7 s). Trage-Wölkchen 18 und 25 Felder unter dem Bogen, 5,4 und 5,0 s samt sanftem An- und Abschweben (vorher 4 bis 5 s).
- Glutballon, Höhe des Korbs je Bild über Stufen am Halt: höchstens 0,53 Blöcke (vorher 0,60, Test 0,64).

#### Töne dieser Aufgabe

Keine neuen; Glitzi (Signal A5 → E6 → G6, Flügel-Fwupp), die Glitzerblase (G5 → C6 → E6) und die Trage-Wölkchen (E5 → A5, D5 → G5) klingen wie bisher, nichts wiederholt sich im Takt.

#### Budget

Kein Budget neu gesetzt (die Welt-Pakete Wolken und Lava trugen das Bogen-Modul schon; Bundles und Vorab-Speicher misst die Pipeline).

#### Tests

`bend.test.ts` („Flüge auf dem Bogen: flyLine, lowsAt“), `mitwachsen-flight.test.ts` (Strecken auf dem Bogen durch den Gang, Dauer wie die Fahr-Engine fliegt, `LONG_BUDDY` neu gemessen, Schleife als Kreis, „Schleife der Festfahrt“, „auf dem Bogen (#175 D6): jedes Feld, über das er gerade bis zur Tür fliegt, ist im geprüften Stück“), `mitwachsen-glide.test.ts` (Bild auf dem Bogen), `mitwachsen-blase.test.ts` (Grunddauer und Dauer samt Kurven 20–30 s), `mitwachsen-ballon.test.ts` (Tempo aus `paced`, Langsamer in Kurven, Höhe am Halt), Guard ohne Ausnahmen. Die Tests der Welt-Pakete nehmen `rideTicks` und `emptyTicks` aus `test-worlds.ts` (ein Paket importiert die Fahr-Engine nicht). Browser-Tests (2D und 3D, je 0,2 s abgetastet mit `sampleRide`): „Spiel: Glitzi fliegt vom Bett zum Wolkentor …“, „Spiel: Glitzerblase fliegt eine Runde …“, „Spiel: Trage-Wölkchen trägt die Figur …“.

#### Offen

- Glitzi fliegt jetzt höchstens gut 11 statt bis 13,2 Felder je s; die längsten Flüge aus der Grotte dauern bis 37,4 s, ein Seed mehr liegt knapp über 30 s (715). Ob länger als 30 s und das ruhigere Tempo so bleiben dürfen, fragt der Zweig den Vater in #175 (offen in #189).
- Die Trage-Wölkchen brauchen mit dem sanften An- und Abschweben bis eine halbe Sekunde länger (5,0 und 5,4 s); am Gerät ansehen.
- D7: Guard ohne Ausnahmeliste (`EXCEPTIONS`, `EXCEPTION_FILES` entfernen), `KNOWN_TURN` (`traktor-tor`) nachbessern, Doku und Abschluss.

### Aufgabe D7: Guard ohne Ausnahmen, Doku und Abschluss (14.12.2026)

Zweig `feat/175-d-7` (nach dem Merge von D6 auf `main` umgesetzt). Regeln in der Spezifikation, Abschnitt „Fahren auf dem Bogen“ (Modul, Guard), dazu „Glatt fahren“ und „Glitzi fliegt“ (was dort von früher steht).

- **Guard ohne Ausnahmen** (`mitwachsen-bogen-guard.test.ts`): Die Ausnahmeliste (`EXCEPTIONS`), die Liste der Dateien (`EXCEPTION_FILES`) und die eigenen Grenzen (`KNOWN_TURN`) sind entfernt; jede Fahrt muss `MAX_TURN` 0,12 einhalten, jede Datei, die eine Strecke baut, ruft `rememberBend`. Die gewöhnlichen Fahrten kommen aus `RIDES` (`rideJourneys`), eine neue `RideId` ist ohne Zutun dabei. Neuer Test „eine erfundene neue RideId ohne Bogen lässt den Guard scheitern“: ein Fahrzeug `dummy` mit einer Strecke, die nicht eingetragen ist (wie eine, die Feld für Feld führe), ohne Strecke, mit Feldern neben der Strecke; ein Bogen, der nicht aus `roundPath` kommt, wird gar nicht angenommen; mit eingetragener Strecke ist dieselbe `RideId` in Ordnung.
- **Fahrt der Öffnung des Traktors** (`traktor-tor`, der letzte Eintrag in `KNOWN_TURN`, 0,259 je Bild aus der Grotte in Seed 233): Ihre engsten Bögen (0,35 bis 1 Feld, am Grottenbett und auf dem Waldweg) fährt sie jetzt so langsam, dass sie sich je Bild höchstens um `TURN` 0,085 dreht. Neu im Bogen-Modul `settleSlow` (`src/lib/games/bend-settle.ts`): tastet die Fahrt Bild für Bild ab wie die Fahr-Engine (ihr Tempo auf dieser Strecke aus `speedFrom` in `src/lib/games/ramp.ts`, derselben Rechnung wie `speedOf`: Restlänge durch die Dauer aus `rideTicks` mit `LONG`, beide jetzt in ramp.ts statt einer Kopie `pace` × 1,1; sanft an und ab, `seen`, `dip`), und wo sie sich je Bild mehr als `TURN` dreht, wird es an der nächsten engen Stelle je Runde um 0,8 langsamer, nie unter `LOWEST` 0,08; liegt keine enge Stelle höchstens ein Feld weit (oder die nächste ist schon bei `LOWEST` und mehr als ein halbes Feld weit), kommt dort eine neue dazu, nichts wird übergangen; zwischen zwei engen Stellen aus `sharpAt` kommt eine in der Mitte dazu, damit das Tempo zwischen ihnen nicht steigt. So langsam wie nötig, nicht langsamer: `lowsAt` (geschätzt über `SPAN`, mit angenommenem Langsamer `GAIT`) senkte die Drehung nur auf 0,212, eine genauere Schätzung (Krümmung über ein Zehntel Feld, wirkliches Tempo aus `seen`) bremste fast jede Stelle bis `LOWEST` (Seed 233 vom Grottenbett 161 s). `lowsAt` bleibt für Glutballon und Flüge (sie halten die Grenze damit).
- **Ecken nur dort eng, wo es klemmt** (Durchsicht D7): Mit `settleSlow` allein kroch die Fahrt vom Grottenbett in Seed 233 110 s statt 64,5 s, denn `bendLine` rundete, sobald das Fenster am engen Gang des Grottenbetts nicht schmaler werden konnte, die Ecken der ganzen Strecke mit `LAST_BEND` 0,35. Auf dem Waldweg (schräg, Felder als Treppe) wurde daraus ein Zickzack mit Bögen von 0,35 bis 0,7 Feldern, das er nur mit `LOWEST` fahren konnte. Jetzt rundet `bendLine` mit `local` (der Traktor, `bendOf` in `mitwachsen-traktor-weg.ts`) nur je `EASE_WIN` Punkte um die Stellen eng, an denen es noch klemmt, anderswo bleibt `BEND`; `roundPath` nimmt dafür den Halbmesser auch je Wegpunkt. Am Grottenbett (ein Feld breiter Gang mit Ecken) bleibt es eng, der Waldweg ist wieder ein weiter Schwung. Zug, Grubenbahn und die Bahnen aus Treppen rufen `bendLine` ohne `local`, bei ihnen ändert sich nichts.
- **Totes Glätten entfernt:** `src/lib/games/track.ts` geht nur noch linear von Feld zu Feld (`rollAt` ohne `RAIL`, `SOFT`, Mittel und Kurs aus der Sehne); genutzt bei reduzierter Bewegung des Glutballons und als Ersatz ohne Bogen, den es nicht gibt (das Bild bleibt so nie leer). `src/lib/games/flight.ts` ohne das Flug-Mittel (`smoothAt`, `courseAt`, `courses`); `yawAt` und `bankAt` bleiben und sind jetzt an Proben des Kurses längs eines Bogens aus `roundPath` getestet. Die Grenze `SWING` bleibt in flight.ts als eine Quelle für den geraden Flug am Wolkentor (`kinked` in `mitwachsen-flight-way.ts`) und den Test `mitwachsen-glide.test.ts`, die sie beide importieren.
- **Messskript:** `FLY=1 node scripts/measure-ride.ts` misst Glitzis ersten Flug aus der Grotte zum Wolkentor (`&drache=1&bett=hoehle`); mit `&tor=1` liegt Glitzi seit #33 als schlafender Begleiter am Bett, nicht als Tier, das Skript wartete vergeblich.
- **Welten:** Lagen unverändert. Die Strecken des Traktors (Pendel und Fahrten der Öffnung) liegen dort anders, wo `bendLine` früher überall eng rundete: weiter geschwungen, auf denselben befahrbaren Feldern (`faults` prüft wie bisher). Gespeichert wird keine Strecke, alte Spielstände laden unverändert.
- **Messskript:** `RIDE=ballon`, `RIDE=blase` und `RIDE=schlitten` (`scripts/measure-board.ts`) messen den Glutballon (Lava-Welt), die Glitzerblase (Wolkenwelt) und den Schlitten (Eis) wie die übrigen Fahrten: einsteigen, bis zum Aussteigen fahren, dazu ein Lauf im Stand.

#### Gemessen

- Guard (Seeds 1–20 im tiefen Lauf, 1, 7, 42 und die Regressions-Seeds): alle Fahrten je Bild höchstens 0,12; die Fahrt der Öffnung des Traktors jetzt höchstens `TURN` 0,085 (vorher 0,259).
- Dauer der Fahrten der Öffnung (`emptyTicks`, je Bett Lichtung, Gletschertal, Grotte, Dampftal, Wolkenbett) über Seeds 1–20 und die Regressions-Seeds, gegen dieselbe Strecke mit dem gewöhnlichen Langsamer (`SLOW` an jeder engen Stelle, wie vor D7): zusammen 2,3 % länger (40 850 → 41 788 Takte), jede höchstens 10,6 % länger, nur Seed 233 vom Grottenbett 59,2 → 73,2 s (23,6 %, der enge Gang am Bett). Gegen den Stand vor D7 (64,5 s) sind das 13,5 % mehr; ein erster Stand von D7 mit überall engen Ecken brauchte dort 110,3 s. Test `mitwachsen-tor-dauer.test.ts`: jede Fahrt höchstens 1,25-mal so lang und keine länger als 80 s. `settleSlow` braucht je Fahrt 0,1 bis 0,3 ms, für Seed 233 vom Grottenbett 4,7 ms (einmal je Welt, beim Bau der Strecke).
- Bildzeit je Welt (`node scripts/measure-ride.ts` nach dem Build, Seed 1, 2 CPUs mit `taskset -c 0,1`, 960 × 540, Software-WebGL im Container; je ein Lauf im Stand und zwei Fahrten):

| Fahrt (Welt) | 3D im Stand | 3D unterwegs | Median / 95 % (ms) | 2D unterwegs |
| --- | --- | --- | --- | --- |
| Zug Bahnhof Bär → Prellbock, eigenes Tempo (`NATURAL=1`, Lichtung und Grotte) | 25,9 Bilder je s | 24,6 | 33,4 / 66,6 | 60,0 (16,7 / 16,7) |
| Glitzi Grotte → Wolkentor (`FLY=1`) | 43,0 | 31,0–31,2 | 33,3 / 50,0 | – (das Skript misst den Flug nur in 3D) |
| Funkel, eine Runde (`GRUBE=1`, Glitzergang) | 30,6 | 29,8–29,9 | 33,3 / 33,5–49,9 | 59,9–60,0 (16,7 / 16,8) |
| Schneeraupe, eine Runde (`RAUPE=1`, Gletschertal) | 37,7 | 35,1 | 33,3 / 33,4 | 59,9–60,0 (16,7 / 16,8) |
| Eichelgondel, eine Runde (`KRONE=1`, Wald-Welt, 117 Felder, 25,5–25,8 s) | 21,0 | 18,5 | 50,0 / 66,7 | – (nur 3D) |
| Glutballon Bucht → Lichtung (`RIDE=ballon`, Lava-Welt, 18,8 s) | 39,6 | 28,4 | 33,3 / 50,0 | – (nur 3D gemessen) |
| Glitzerblase, eine Runde (`RIDE=blase`, Wolkenwelt, 25,4 s) | 41,4 | 45,7 | 16,7 / 33,4 | – (nur 3D gemessen) |
| Schlitten vom Schneebett (`RIDE=schlitten`, Gletschertal, 28,2–30,1 s) | 39,7 | 32,2–32,4 | 33,3 / 33,4–49,9 | – (nur 3D gemessen) |

  Zug, Funkel und Schneeraupe wie nach D2 bis D4 (24,6–25,0; 29,8–30,1; 35,1). Die Wald-Welt ist in 3D die schwerste: schon im Stand 21 Bilder je s. Gleich gegen gleich vor #175 (Stand nach #168 C5, `da5f902`, dasselbe Skript): im Stand 21,0, unterwegs 18,6–18,8 Bilder je s, Median 50 ms; #175 hat die Wald-Welt also nicht langsamer gemacht. Glutballon, Glitzerblase und Schlitten gleich gegen gleich vor #175 (`da5f902`, dasselbe Skript, gebaut in eigenem Arbeitsbaum): Glutballon im Stand 39,4, unterwegs 28,1 Bilder je s (Median 33,3, 95 % 50,1 ms; 27–30 Bilder über 50 ms, jetzt 20); Glitzerblase 41,4 und 47,2–47,3 (16,7 / 33,4 ms); Schlitten 35,8 und 32,1–32,3 (33,3 / 33,4 ms). Das Bogen-Modul (`poseOnBend`, `hitchAt`, feine Spuren) kostet also nicht spürbar: Ballon und Schlitten gleich, die Blase 1,5 Bilder je s weniger bei gleichem Median. Der Schlitten hat einmal je Fahrt ein langes Bild (533–567 ms vor #175, jetzt 633–667 ms; render bis 77 ms), beim Wechsel zwischen Schneewiese und Gletschertal; das gab es vor #175 schon. Bei Aufgabe 6 (#147, vor Riesenbaum, Lichterkette, Äpfeln, Seil und Masten aus #161 und #168) fuhr die Gondel noch mit 28,4 Bilder je s.

#### Töne dieser Aufgabe

Keine neuen, keine geändert.

#### Budget

Kein Budget neu gesetzt (Code fällt weg; Bundles und Vorab-Speicher misst die Pipeline).

#### Tests

`mitwachsen-bogen-guard.test.ts` (ohne Ausnahmen, „eine erfundene neue RideId ohne Bogen lässt den Guard scheitern“, „jede Datei, die eine Strecke baut, trägt sie im Bogen-Modul ein (ohne Ausnahme)“), `bend.test.ts` („Tempo an den engsten Bögen: settleSlow (#175 D7)“, dazu „zu starke Drehung mehr als ein Feld von jeder engen Stelle: dort kommt eine neue dazu“), `curve.test.ts` („roundPath: Halbmesser je Wegpunkt“), `mitwachsen-tor-dauer.test.ts` (neu: Dauer der Fahrten der Öffnung, höchstens 1,25-mal so lang wie mit dem gewöhnlichen Langsamer, keine über 80 s), `track.test.ts` („Feld für Feld im Bild“), `flight.test.ts` („Flugstrecke: Kurs und Neigung aus dem Bogen“), `mitwachsen-glide.test.ts`; die Tests der Öffnung (`mitwachsen-specht-strecke-*.test.ts`, `mitwachsen-specht.test.ts`) unverändert grün.

#### Offen

Alle offenen Punkte aus D2 bis D7 stehen gesammelt in #189 (beim Schließen von #175 dort hin verschoben), darunter die Frage an den Vater aus D6 (Glitzis Tempo, Flüge über 30 s):

- Die Fahrt der Öffnung vom Grottenbett in Seed 233 dauert 73,2 s (vor D7 64,5 s); am Gerät ansehen.
- Wald-Welt in 3D mit Software-WebGL 18,5 statt 28,4 Bilder je s (seit #161/#168, nicht durch #175): am Gerät ansehen, ob es ruckelt; sonst die Krone und die Lichterkette zusammenfassen.

## #187: Wünsche des Vaters vom 14.12.2026

### Aufgabe E1: Zug fährt zügig in den Bahnhof ein (14.12.2026)

Wunsch: Seit der Zug auf dem Bogen-Modul fährt (#182, #175 D2), wurde er beim Einfahren in einen Bahnhof (Bahnhof Bär, Prellbock, Bahnhof Fledermaus, hin und zurück) sehr langsam, „es fühlt sich an wie eine Minute“. Soll: so kurz und sanft wie der Traktor am Ziel, höchstens wenige Sekunden; Bogen und Entscheidung „A, so lassen“ (Kurven wie der Traktor, Guard-Grenze 0,12) bleiben.

Ursache: Am Ende einer Fahrt wurden drei Bremsen malgenommen. Vor dem Bahnsteig liegt fast immer eine enge Kurve (das feste gerade Stück des Bahnsteigs, `capsOf`, schließt mit einem Bogen von gut einem Feld Halbmesser an das Gleis an). Dort fährt der Zug zu Recht langsam, aber (1) das weiche Langsamer an engen Stellen (`dip`, `SLOW_WIDTH` 5 Felder, dazu die Deichsel `TRAIN_HITCH` vor und hinter dem Sitz) und (2) die Streckung im Bild aus `paced` (`PACE_REACH` 6 Felder Höchstwert, dann 6 Felder Mittel) reichten von dieser Kurve bis über das Ende der Strecke hinaus, wo nichts sie wieder löst; (3) darauf bremste das sanfte Ankommen (`ramp`, `TRAIN_EASE` 5 Felder) noch einmal bis auf `CRAWL` 0,15 dieses schon langsamen Tempos. Am Ende fuhr der Zug so mit etwa 3 bis 5 % seines Tempos, das letzte Feld dauerte bis 2,7 s. Vor #182 fuhr er mit festem Tempo und stand ohne Bremsen. `holdRamp` (Halt unterwegs) war nicht beteiligt, malte aber genauso mal.

Lösung im gemeinsamen Modul, für alle Fahrten: Sanft ankommen und langsamer an engen Stellen zählen nicht doppelt, es gilt das Langsamere.

- `brake` in `src/lib/games/ramp.ts` (das Kleinere von beiden); die Fahr-Engine (`stepAt`, mit `holdRamp` als Halt unterwegs) und `settleSlow` rechnen damit.
- `paced` bekommt das `ease` der Fahrt (dazu `lead` für Glitzis senkrechten Aufstieg in `flyLine`): Nah an Start und Ziel ist das Tempo im Bild das Langsamere von sanftem Ankommen und weich gestreckter Kurve (`max(1, own, soft · arrive)`); je Feld bleibt es so langsam, wie die Kurve mit der Engine zusammen verlangt (`own`, mit dem größten `ramp` von einem Feld davor bis ans Ende des Felds danach: Die Engine nimmt `ramp` am Anfang eines Takts, und am Halt fällt `ramp` auf einem Feld schnell, die Mitte des Felds allein ließ die Schneeraupe in Seed 11 auf ihrem letzten Feld 0,136 je Bild drehen).
- Zug, Funkel, Traktor (Pendel und Fahrt der Öffnung), Glutballon, Glitzis Flüge und Fähre geben ihr `ease` weiter; `paceOf` (Schlitten, Schneeraupe, Rodelreifen, Rutschen) teilte seine engen Stellen schon seit D4 durch `ramp` (`low / ramp`), das macht jetzt `brake` für alle.
- Nichts davon ist eine Zahl für den Zug allein; Bogen, `TURN`, `MAX_TURN` 0,12 und die Kurven bleiben.

Guard (Durchsicht): Die Einfahrt allein (`arrive`) zählt nicht, was der Zug in der engen Kurve direkt vor dem Bahnsteig noch langsam fährt, und der Guard fuhr bisher nie einen Halt unterwegs. Dazu:

- `Motion.settle`, die ganze Einfahrt: dieselben langsamen Bilder vom Ende her, Kurven mitgezählt (vom Bremsen bis zum Stillstand). Höchstens 60 Bilder wie die Einfahrt, außer wo enge Bögen direkt vor dem Halt es verlangen (`SETTLE` je Fahrt, gemessen + 10 %). Der Zug kommt auf höchstens 20 Bilder: Durch die Kurve vor dem Bahnsteig fährt er nie langsamer als halb so schnell wie gewöhnlich; seine letzten 6 Felder (16–35 Takte, Tabelle unten) sind zum größten Teil schneller.
- Halte unterwegs, gefahren wie die Engine (`holdRamp`, `go` und `coast`): der Traktor auf der Baumscheibe (Fahrt der Öffnung, `holdOf`) und das Aussteigen per Antippen (`Ride.off`) aus jeder Rundfahrt (Funkel, Schneeraupe, Glitzerblase, Topfboot, Eichelgondel) an einem Drittel, der Hälfte und zwei Dritteln der Runde; `motionOf` misst mit `upto` die Einfahrt bis zu einem Bild unterwegs.
- Gefunden und behoben: (1) Der Halt unterwegs wurde in der Engine mit dem im Bild gestreckten Feld einer Kurve (`gait` unter 1) malgenommen; jetzt gilt das Langsamere (`stepAt`, ohne Halt unverändert). (2) Aussteigen per Antippen bremste über `BRAKE` 18 Takte seines Tempos; weich bis `CRAWL` dauert das 2,5-mal so lange, 4,5 s statt der gemeinten knapp 3 s, davon 3,2 s langsamer als halbes Tempo (Schneeraupe bis 110 Bilder, mit (1) noch 77). Jetzt bremst es über 12 Takte (`offEase`), 3 s; damit die Gondel am Seil so sanft sinkt wie bisher (über 12 Takte sänke sie je Bild bis 0,32 statt 0,21 Blöcke, Grenze 0,22), sinkt sie weiter über alle `BRAKE` Felder, und der Halt liegt dafür 24 statt 18 Takte voraus: erst 1,2 s weiter, dann 3 s bremsen, vom Antippen bis zum Stehen 4,2 statt 4,5 s.
- Offen: Auf die Baumscheibe kommt der Traktor durch den engen Gang im Stamm, an dessen Bögen er `SLOW` 0,4 fährt (`settleSlow` beginnt dort und wird nur langsamer), auch wo er sich je Bild weniger als `ARRIVE_TURN` dreht. Diese Einfahrt bis 76 Bilder (Seed 16; vorher bis 86) hält eine eigene Grenze `MAX_HOLD` 84 (gemessen + 10 %); mit runden Wegen (#188) sollte sie unter 60 fallen.

`Motion.arrive` (in `motionOf`) zählt die Bilder am Ende einer Fahrt, in denen sie im Bild (Weg und Höhe) langsamer als halb so schnell wie gewöhnlich (Median aller Bilder) vorankommt, ohne dass ein Bogen das verlangt (Drehung je Bild unter `ARRIVE_TURN` = `TURN / 2`: Langsam in einer engen Kurve oder in der Schleife einer Festfahrt regelt `TURN`). `mitwachsen-bogen-guard.test.ts` begrenzt das für jede Fahrt auf `MAX_ARRIVE` 60 Bilder (3 s) und zeigt, dass er bei einer Fahrt anschlägt, die lange in den Halt kriecht.

#### Gemessen

Einfahrt (`Motion.arrive`, Bilder zu 50 ms) über Seeds 1–20 und die Regressions-Seeds, größter Wert (Median), mit dem Guard (`D1_REPORT`), Stand `origin/main` (`26d4727`) gegen E1:

| Fahrt | vor E1 | nach E1 |
| --- | --- | --- |
| Zug zum Prellbock bzw. Bahnhof Fledermaus | 106 (38) | 20 (10) |
| Zug zum Bahnhof Bär | 48 (30) | 18 (10) |
| Grubenbahn Funkel | 34 (32) | 12 (10) |
| Traktor hin / zurück | 98 (28) / 44 (26) | 36 (26) / 30 (24) |
| Traktor, Fahrt der Öffnung | 36 (24) | 34 (22) |
| Traktor, Fahrt der Öffnung, auf die Baumscheibe (Halt unterwegs) | – (bis 86) | 76 (24), ganze Einfahrt 158 (26) |
| Aussteigen per Antippen: Funkel / Schneeraupe / Glitzerblase / Topfboot / Eichelgondel | – (mit `BRAKE` 18: 48 / 110 / 58 / 12 / 42) | 16 / 44 / 40 / 22 / 30 |
| Glutballon, Festfahrt (nach der Schleife) | 294 (246) | 6 (5) |
| Glutballon, Fahrt der Öffnung | 110 (40) | 52 (40) |
| Glutballon, Pendel | 46 (34) | 46 (34) |
| Schneeraupe | 80 (14) | 22 (10) |
| Schlitten heim / hin | 68 (12) / 14 (8) | 32 (12) / 10 (8) |
| alle übrigen (Festfahrt des Glutballons heim, Glitzi, Eichelgondel, Rutschen …) | höchstens 42 | höchstens 42 |

Ganze Einfahrt (`Motion.settle`, Kurven mitgezählt) nach E1, größter Wert (Median): Zug 20 (10), Funkel 12 (10), Schlitten heim 122 (10, über mehrere enge Bögen zum Schneebett, Seed 1, 17), Schneeraupe 90 (12), Traktor 36 (26), Fahrt der Öffnung des Traktors 34 (22) am Waldbett, Glutballon, Fahrt der Öffnung 60 (40), Festfahrt 144 (134, die Spirale auf den Halt), Aussteigen aus der Schneeraupe 80 (34); alle übrigen höchstens 46.

Die Drehung je Bild bleibt, wie sie war (höchstens 0,107, Guard 0,12). Der Glutballon landet über `EASE` 10 Felder (Aufgabe 19, „Ballon geschmeidig“), daher seine gut 2 s.

Zug Lichtung–Höhle einzeln (Takte zu 100 ms, je Seed 1, 2, 3, 7, 11, 42, 287, Ausbau 1 bis zum Prellbock und Ausbau 2 bis Bahnhof Fledermaus, hin und zurück; vor #182 = `bf0823f`):

| | vor #182 | vor E1 | nach E1 |
| --- | --- | --- | --- |
| ganze Fahrt | 150–200 | 182–399 | 169–348 |
| letzte 6 Felder (ein Zug lang) | 7–12 | 16–71 | 16–35 |
| letztes Feld | 1–2 (stand ohne Bremsen) | 7–27 | 6–7 |

Fahrt der Öffnung des Traktors vom Grottenbett in Seed 233: 73,2 → 67,0 s; ihr Verhältnis zum gewöhnlichen Langsamer steigt von 1,236 auf 1,264, weil die gewöhnliche Fahrt mehr gewann (59,2 → 53,0 s; der enge Gang liegt gleich am Bett, dort holt `settleSlow` das Langsamer nun selbst): `LONGER` in `mitwachsen-tor-dauer.test.ts` 1,25 → 1,28. Die Restfahrt nach dem Hau-ruck (Bau 2, vom Prellbock bis Bahnhof Fledermaus) dauert 11,8 statt 15,3 s; der Test verlangte noch 15–20 s aus der Zeit der festen Dauer und hielt nur wegen des langen Einkriechens, jetzt „nie schneller als `rideTicks` aus der sichtbaren Restlänge, höchstens 20 s“.

#### Töne dieser Aufgabe

Keine neuen, keine geändert.

#### Budget

Kein Budget neu gesetzt (wenige Zeilen in Fahr-Engine und Bogen-Modul; Bundles und Vorab-Speicher misst die Pipeline).

#### Tests

`ramp.test.ts` („brake: sanft ankommen und Langsamer an engen Stellen zählen nicht doppelt“), `bend.test.ts` („paced mit ease: nach einer engen Kurve kurz vor dem Ziel nicht bis an den Halt gestreckt“, „Einfahrt (#187 E1) …“), `bend-stair.test.ts` (die engen Stellen bleiben, im Bild weniger gestreckt), `mitwachsen-bogen-guard.test.ts` (Einfahrt und ganze Einfahrt jeder Fahrt, Halte unterwegs, „der Guard schlägt an: …, Kriechen in den Halt, auch unterwegs“), `mitwachsen-funkel.test.ts` (Runde wie die Engine mit `brake`), `mitwachsen-build2.test.ts` (Restfahrt), `mitwachsen-tor-dauer.test.ts` (`LONGER`), `mitwachsen-ballon.test.ts` (`paced` mit `EASE`, Takte wie die Engine mit `brake`).

#### Offen

- Am Gerät ansehen: Der Zug bremst weiter für die enge Kurve vor dem Bahnsteig (sie ist gut ein Feld eng); er kriecht danach aber nicht mehr. Runde Gleise mit mindestens etwa 3 Feldern Halbmesser kommen mit #188, dann fällt auch dieses Bremsen weitgehend weg.
- Der Schlitten kommt in manchen Seeds über mehrere enge Bögen zum Schneebett (Seed 1, 17: langsam, weil die Kurven es verlangen, nicht wegen des Ankommens); auch das wird mit #188 runder.

### Aufgabe E2: Portale abbauen, wenn die Figur in die Nähe kommt (14.12.2026)

Wunsch: Jonas nutzt die Portale nicht mehr, er reist mit den Fahrzeugen. Ist eine Welt offen und mit ihrem Fahrzeug verbunden, werden ihre Portal-Plattformen vor den Augen des Kindes abgebaut, sobald es in die Nähe kommt; ein Tier der Welt trägt die Steine weg und winkt, Wiese mit Blumen in den Farben der Welt bleibt, gespeichert. Felsentore und Torplatten bleiben, ebenso die Plattformen von Welten, die noch zu sind. Regeln und Tests: Spec, Regel 9a, „Abbau“.

- **Regeln** (`src/scripts/games/mitwachsen-abbau.ts`, im Zustand nach dem Erwachen der Portale): `platformsToRaze` und `razePortals`. Welche Plattformen zu einer Welt gehören: das Portal ihres Tors auf der Lichtung (beide Plattformen) und das Gegenstück in der Welt (`WAY_BACK` in `src/data/games/mitwachsen-abbau.ts`: `eiskessel`, `wolkenhimmel`). Abgebaut wird, wenn die wache Figur zu Fuß höchstens 6 Felder (Chebyshev zur Mitte) nah ist und die Mitte erkundet ist; eine zur Zeit, die nächste frühestens nach 40 Takten (4 s). Gespeichert in `razed` (`"Portal:Seite"`, `Progress`, `SavedWorld`, `migrate` verwirft Unbekanntes), ein Portal mit abgebauter Plattform erwacht und reist nicht mehr (`whole` in `mitwachsen-travel.ts`).
- **Weg ohne Portal** (`Vehicle.links`, `linkedBy` in `mitwachsen-rider.ts`): Jedes Pendel zur Lichtung sagt selbst, wann es seine Welt verbindet, weil nur sein Paket seinen Spielstand kennt (`mitwachsen-ride-save.ts` ist nur für Pakete): Schlitten ab `fest`, Zug ab Ausbau 2 mit offenem Höhlentor (`farOf`), Glitzi als Begleiter mit offenem Wolkentor, Glutballon mit offenem Lavator, Traktor mit offenem Tor nach der Fahrt der Öffnung. Fehlt das Paket, gilt die Welt als nicht verbunden: Die Plattformen bleiben (nie ohne Weg nach Hause).
- **Bild** (`src/scripts/games/mitwachsen-abbau-look.ts`, 2D in `mitwachsen-platform-2d.ts`, 3D in `mitwachsen-platform-3d.ts`): `RazeLook` merkt sich, wann eine Plattform neu abgebaut wurde (nach dem Laden ohne Szene), `razeFrame` sagt, wie weit sie geschrumpft und die Blumen gewachsen sind, `carrierAt` zeichnet das Tier (`CARRIER`) als Körper wie die der Fahrzeuge: 0,8 s kommen, bis 2,2 s Steine aufnehmen (sie stapeln sich auf dem Kopf, drei Stück in den Farben der Plattform), bis 3,2 s wegtragen, bis 3,8 s zur Figur gedreht zweimal hüpfen, dann in drei Stufen klein. Die Plattform zieht sich zur Mitte zusammen (ausprobiert war zuerst ein Einsinken Lage um Lage: von oben sah die flache Platte dabei ganz aus, Bilder im Ordner `e2-shots` neben den Arbeitskopien, nicht im Repo). Das Tier kommt quer zum Blick der Figur von der Seite, wo es stehen kann (`comeFrom`; nicht auf Halten, Strecken, Platten, nicht im Nebel; zuerst kam es von hinten und verschwand am Felsrand im Nebel). Blumen: `meadowVoxels`, sechs je Stelle, Stängel mit Blatt und Blüte aus vier Blättern, zwei Farben je Welt (`MEADOW_FLOWERS`, kein Gold, im Wald kein Rot). Bei reduzierter Bewegung kein Tier, die Plattform blendet in 0,8 s aus (3D mit eigenen durchsichtigen Materialien, solange es dauert). Karte: abgebaute Plattformen fehlen (`standing`).
- **Wolkenwelt:** Glitzi ist der Begleiter und fliegt ohnehin neben der Figur; ein zweiter Glitzi, der Steine trägt, wäre verwirrend. Darum trägt dort ein Wolkenalpaka.

#### Töne dieser Aufgabe

Nur einer: beim Beginn eines Abbaus ein sanfter, fallender Zweiklang C5 → G4 (Sinus, 0,035 und 0,03 laut, so leise wie das Freuen des Funkelfreunds; `RAZE_SCORE`). Kein Dauerton, nichts im Takt; das Tragen und Winken ist still. Mehrere Plattformen nah beieinander klingen nie zugleich (eine zur Zeit, je 4 s).

#### Gemessen

- Szene 4 s (`RAZE_MS`), reduziert 0,8 s; ein Abbau nach dem anderen frühestens alle 4 s.
- Lichtung, Seeds 1–20: Vom nächsten Platz zum Aufwachen am Lichtungsbett liegt die nächste Plattform im Kreis 5 bis 7 Felder weit (meist 6). Gehört sie zu einer verbundenen Welt, wird sie also oft gleich am Morgen abgebaut, die übrigen, wenn das Kind an ihnen vorbeigeht. Schneebett: das Eis-Portal 8 bis 9 Felder vom Aufwachen, Wolkenbett: 8.
- Kern der Spielseite 251,4 KB über der Grenze 249,9 KB (Regeln, Blumen und das tragende Tier stehen im Kern, weil auch 2D sie zeichnet): nach der Regel auf gemessen + 10 % = 276,5 KB. Vorab gespeichert ohne Three.js 1 232,1 KiB von 1 265,6 KiB (2,7 % Luft, unter 3 %): nach der Regel auf 1 355,3 KiB. ESLint-Grenzen nach der Regel (gemessen + 5 %): `mitwachsen-state.ts` 566 Zeilen (Grenze 595), `mitwachsen-render.ts` 952 (1000), `larmic-mitwachsen.ts` Verzweigungen 33 (35).

#### Tests

`mitwachsen-abbau.test.ts` (welche Plattform zu welcher Welt gehört; nur nah, offen, verbunden, erkundet; Welten zu und Welten, die nie aufgehen, behalten ihre; das Gegenstück in der Eis-Welt; der stille See bleibt; nie zweimal, die nächste zuerst, eine zur Zeit; nicht im Schlaf, im Fahrzeug, auf der Krone; abgebaut reist und erwacht nichts; im Spiel über `step` mit einem Fahrzeug, das verbindet bzw. nicht, und ohne Paket; alte Spielstände ohne `razed`, Unbekanntes fällt weg, Speichern und Laden; `Vehicle.links` von Schlitten, Zug, Glutballon, Traktor und Glitzi, Rundfahrten und Spielgeräte ohne; Blumen; Schrumpfen und Wachsen nur vorwärts, reduziert ausblenden; das Tier kommt, trägt, winkt, ist weg; keine Szene nach dem Laden; von welcher Seite es kommt), angepasst `mitwachsen-save.test.ts`. Browser-Test „Spiel: Portal-Plattform einer verbundenen Welt wird abgebaut, der Pinguin trägt die Steine weg, gespeichert“ (`e2e/smoke.spec.ts`, 2D und 3D).

#### Offen

- Am Gerät ansehen: Ist die Szene gut zu sehen (das Kind läuft weiter, die Figur hält nicht an), und mag Jonas, dass am Morgen oft gleich eine Plattform am Bett abgebaut wird?
- Das tragende Tier ist nur Bild. Steht das echte Tier (etwa der Pinguin auf der Schneewiese) in der Nähe, sieht man es kurz doppelt.
- Vorschläge von Claude, die der Vater ändern kann: Abstand 6 Felder, das Tier je Welt, die Blumen, der stille See der Grotte bleibt.

## #188: Spuren wirklich rund statt abgerundeter Ecken

### Aufgabe F1: Spuren zuerst, die Welt passt sich an (14.12.2026)

Wunsch: Jede sichtbare Spur hat einen Mindesthalbmesser von etwa 3 Feldern (in engen Gängen begründet weniger, nie unter 2); passt das nicht, rückt die Welt.

**Stand: F1 Teil 1.** Rund sind die Rutschen, der Rodelreifen, die Baumrutsche und das Seil der Eichelgondel; die Schneeraupe ist runder, aber noch nicht überall über 2. Höhlenbahn, Grubenbahn, Schlitten und der Rest der Schneeraupe sind noch nicht rund (unten „Offen“); F1 bleibt auf #188 offen, bis sie es sind. Konstanten dafür im Bogen-Modul: `ROUND` 3 und `ROUND_NARROW` 2 (`src/lib/games/bend.ts`). Gemessen wird der engste Halbmesser mit `tightest` (über je 0,4 Felder), über Seeds 1–20 und 21–80 (ganze Welten mit allen Paketen, Gleis gebaut, Gang gegraben).

- **Rutschen nur bergab** (`downhillStair` in `src/lib/games/bend-stair.ts`): Neben der Treppe darf der Bogen nun auf Felder, die höchstens `RING_STEP` (eine) Stufe anders hoch sind als das nächste Feld der Treppe; unter dem Bogen weiter nie bergauf und höchstens eine Stufe hinab. Bis dahin nur genau gleich hoch: Der Bogen folgte dem Ring des Bergs und wurde an dessen Ecken eng. Die Regenbogenrutsche bekommt neue Wegpunkte (`WOLKEN.slide`): ein weiter Bogen vom Osthang um die Seite zum Tor auf den Westhang und hinab zum Südfuß nahe Brücke D.
- **Rodelreifen** (`tubeBend`, `buildHill`, `buildKessel`): Ebenso eine Stufe Unterschied neben der Bahn; keine Fülle im Schnee mehr auf Rodelberg und Auslauf (sie lag neben der Bahn und machte den Bogen eng); der Einschnitt des Auslaufs ist so breit wie der Auslauf (die Felder daneben liegen nie höher als die Bahn in ihrer Reihe).
- **Schneeraupe** (`buildLoop`, `catBend`, `pisteOf`): Tannen weichen bis zwei Felder neben der Runde (`BAND`, nur wo danach keine Stufe über eins frei läge; Eisblöcke bleiben, sie sind auch Stufen von Eisbergen), Fülle im Schnee und Zahlen-Fähnchen bleiben drei Felder weg; die Piste zeichnen weiter die Felder der Runde, auch über den Rand bis drei Felder weit (`bandTexels`): Nur auf Feldern mit Strecke fragen 2D und 3D nach Gleis (`railed`), und die Mitte des Bogens liegt höchstens 2,5 Felder neben der Runde (gemessen über Seeds 1–20; ein erster Versuch hängte die Piste an die Felder unter dem Bogen, dort zeichnete sie niemand, nur 31–46 % des Bogens hatten Piste); der Bogen darf bis 2,2 Felder am Halt der Runde vorbei und bis zwei Felder daneben halten (vorher 0,9 und eins: Lag der Halt in einer Ecke, musste der Bogen eng durch sie). Wohnplätze bleiben zwei Felder weg wie bisher (drei verdrängten den Lemming von seinem Lieblingsort).

#### Gemessen (engster Halbmesser je Spur, Felder; vorher → nachher)

| Spur | Seeds 1–20 | Seeds 21–80 (Median) | unter 3 (21–80) |
| --- | --- | --- | --- |
| Regenbogenrutsche | 0,91 → 3,57 | 0,91 → 3,57 | 60 → 0 von 60 |
| Obsidianrutsche | 2,50 → 4,17 | 2,50 → 4,17 | 60 → 0 von 60 |
| Rodelreifen | 1,58 → 2,88 (Seed 1, Hangkante, wo der Talboden höher liegt) | 3,08 → 13,41 | 10 → 1 von 60 (Seed 34: 2,88, dieselbe Hangkante wie Seed 1; über `ROUND_NARROW`, der Test verlangt über 2,8) |
| Schneeraupe | 0,42 → 1,31 (Seed 6) | 1,07 → 2,44, am engsten 0,31 (Seed 49), 0,69 (33), 0,71 (55), 0,94 (45) | 58 → 36 von 59 (Seed 60 ohne Runde) |
| Baumrutsche | 3,74 (unverändert) | 3,74 | 0 |
| Eichelgondel (Seil) | 5,69 (unverändert) | 5,69 | 0 |
| Seilzug | senkrecht, kein Bogen | – | – |
| Schlitten (Schneespur) | 0,49 (unverändert) | 1,30 | 48 von 60 |
| Höhlenbahn (Gleis) | 0,94 (unverändert) | 0,98 | 59 von 59 |
| Grubenbahn (Gleis) | 0,78 (unverändert) | 0,96 | 60 von 60 |

Die Fahrten selbst: Guard „Fahren auf dem Bogen“ grün (Drehung je Bild, Einfahrt), im Browser 2D und 3D die Obsidianrutsche, Trampolin samt Regenbogenrutsche, Schneeraupe und Rodelberg (`e2e/smoke.spec.ts`).

#### Töne

Keine neuen: F1 legt nur Spuren und Gelände anders.

#### Tests

`bend-stair.test.ts` („downhillStair … höchstens eine Stufe anders“), `mitwachsen-spielorte.test.ts` und `mitwachsen-lava-spielorte.test.ts` (Rutschen mindestens `ROUND`), `mitwachsen-tube.test.ts` (Rodelbahn etwa `ROUND`), `mitwachsen-cat.test.ts` (die gezeichnete Piste, nur von Feldern mit `railed`, deckt den ganzen Bogen in 2D und 3D; der Bogen der Runde über die Stichproben nirgends enger als `ROUND_NARROW`, gemessen ab 2,08), `mitwachsen-loop.test.ts` (Tannen bis `BAND` neben der Runde weichen, außer steil oder wo nichts weichen darf; Eis, Kristall und Schneehaufen bleiben; keine Stufe über eins), `mitwachsen-sled-route.test.ts` (Schneespur über die Stichproben nicht enger als gemessen, 0,9). Der Guard prüft die Spur von Schneeraupe, Rodelreifen und Regenbogenrutsche nur aus Quadern, die die Ansichten auch zeichnen (`railed`). Neu gemessen im Guard (+ 10 %): ganze Einfahrt beim Aussteigen aus der Schneeraupe 96 Bilder in Seed 6 hinter ihrem engsten Bogen (vorher 80), Grenze 106 statt 88. Neu gesetzt mit Begründung: Abdrücke der Welten des Kindes (`mitwachsen-wolken-live`, `-lava-live`, `-wald-live`, alte Werte im Kommentar), Dichte im Gletschertal und Fülle im Schnee (weniger Fülle und Tannen neben Rodelbahn und Runde, gemessen), Tannen, die weichen (bis 39 statt 8).

#### Alte Spielstände

Die Welt entsteht aus dem Seed; ein alter Stand lädt und sieht Rutschen, Rodelberg und die Umgebung der Runde neu gelegt. Nichts davon ist gespeichert (Fahrten merken nur `offen`/`bereit`), es gibt keine Übergabe.

#### Offen (für F1 noch nicht rund)

- **Höhlenbahn:** Die engsten Bögen (etwa ein Feld) liegen fast immer zwischen zwei festen Stücken: Bahnsteig und Einfahrt in die Bucht (Vorlauf, Tunnelportal) oder Gang und Bahnsteig in der Grotte; dazwischen bleiben ein bis drei Felder. Dort wird das Fenster des gleitenden Mittels fast 0 (`capsOf`), die Ecke zu einer kleinen Fase mit Bögen von etwa einem Feld. Versucht und verworfen: (a) Durchgänge der Suche nach Bahnhof Bär mit `ROUND` und `ROUND_NARROW` vor `LINE.bend` (kein Platz unter den `LINE.tries` passte, die Welt lud doppelt so lange); (b) Ecken als Kreisbögen durch die Ecken der Treppe (`roundPath` durch die Ecken, feste Grenzen als Wegpunkte): einige Seeds bis 2,9, aber Rampen zu dicht an der Naht Lichtung–Grotte und eine Einfahrt heim bis 6 s (Guard). Nötig ist, dass die Trasse feste Stücke etwa vier Felder gerade verlässt (Bahnsteig und Vorlauf dürfen sich dafür drehen oder verschieben) und die Linie aus Geraden und Bögen gelegt wird, die Rampen über die Naht hinweg zählt.
- **Grubenbahn:** Die Runde im Glitzergang biegt rechtwinklig in einem Gang von einem Feld Breite; Fels liegt direkt an der Ecke. Nötig: Der Gang weicht an jeder Ecke (ein Viertelkreis Fels wird Boden), dann der Bogen wie bei der Höhlenbahn.
- **Schlitten:** Enge Bögen am Halt im Kessel (der Weg biegt kurz vor dem Halt als Haken ein, der Halt liegt nah an der Plattform des Portals) und auf der Lichtung vor der Bucht (Busch oder Fels gleich hinter der Tür, ein Feld Versatz). Die Lichtung bleibt mit und ohne Paket gleich (`sledLane`), dort darf die Welt nicht rücken, ohne diese Regel zu ändern; eine gerade Einfahrt in den Halt zu bevorzugen (versucht) half nicht.
- **Schneeraupe:** In 36 von 59 Seeds (21–80) noch unter 3: am schmalen fernen Ende der Ellipse und wo die Runde Seen, Rodelberg oder Kristallen ausweicht (der günstigste Weg umfährt sie rechtwinklig). Eine runde Linie zuerst durch die Punkte der Ellipse (versucht) traf in jedem Seed auf Felder, über die die Runde nicht darf; ein Abstand im Weg machte sie zackiger.

### Aufgabe F2: Feinteile wirklich glatt (14.12.2026)

Wunsch: Schienen als durchgehende glatte Bänder, Schwellen, Seil, Rinnen und Spurränder genau auf dem Bogen, ohne das Raster von einem Achtel Feld, in 2D und 3D; Leistung halten.

#### Was gebaut ist

- **Glatte Bänder** (`src/lib/games/ribbon.ts`, rein und generisch): Ein Streifen quer zur Mittellinie (`Strip`) wird je Feld zu einem Band aus Paaren von Ecken links und rechts mit Höhe (`Sheet`, `stripSheets`). Zwischen zwei Proben des Bogens (je ein Achtel Feld längs, das ist kein Raster: Die Proben liegen genau auf dem Bogen, die Sehne weicht bei Halbmesser 2 um 0,001 Felder ab) liegt ein Viereck; über Feldern eines Zeichners auf derselben Höhe in einer Reihe bleibt es ganz und das Band läuft weiter. Sonst wird es dort geteilt, wo die Mitte des Streifens die Kante eines Felds quert, und zuletzt genau an den Kanten der Felder (ein breiter Streifen über zwei Feldern wird zu zwei Bändern nebeneinander; über einem Nachbarn anderer Höhe auf dessen Höhe; über einem Feld, auf dem nichts liegen darf, endet es genau an der Kante). Ganze Stücke nie über zwei Reihen: 2D zeichnet je Reihe, sonst deckte die Piste die Schneeraupe. Bänder werden vereinfacht (`simplify`: auf Geraden zwei Paare, im Bogen so viele, dass nichts mehr als 0,003 Felder abweicht). Schwellen sind gedrehte Rechtecke (`rectSheets`).
- **Gleis** (`railSheets` in `rail-fine.ts`): Höhlenbahn und Grubenbahn, Schienen je ein Achtel Feld breit genau bei der Spur, Schwellen quer; `Rail.fine` und `Lane.fine` tragen die Stücke (mit der Welt gebaut, nie gespeichert). Die Regeln tasten die Felder unter dem Gleis weiter im Raster ab (`railMarks`): Welt und Seeds bleiben, die Abdrücke der Welten des Kindes ändern sich nur um `fine` (ohne es gleich: Abdrücke mit `printOf(…, { fine: false })`, gemessen auf dem Stand vor F2, in `mitwachsen-wald-live.test.ts` für Seeds 7, 16, 339, 588, 861 und die Wald-Welt festgehalten). Schwellen der Höhlenbahn enden genau an der Kante eines festen Felds neben der Linie (Lampe der Grotte, Fels; vorher ragten sie in Seed 7, 339 und 588 um 0,001 bis 0,018 Felder darüber); dieselben Seeds prüfen, dass keine Ecke einer Schiene oder Schwelle über einem festen oder anders hohen Feld neben der Linie liegt. Das Gleis, das der Maulwurf hinter sich lässt, sind dieselben Stücke als Teile eines Modells.
- **Spuren** (`bandSheets` in `band-fine.ts`): Rodelbahn, Piste der Schneeraupe, Kufenspur des Schlittens, Regenbogen- und Obsidianrutsche, Rinne der Baumrutsche (jede Ecke genau auf der Höhe der Fahrt, `slideZAt`, statt im Raster von einem Sechzehntel).
- **Seil der Eichelgondel:** je Feld der Runde ein Band genau längs des Seils, auch geneigt (wo es zur Station sinkt, etwas dicker, damit es quer gleich dick bleibt); vorher 541–545 Quader als Treppe, jetzt etwa eins je Feld. Das Seil des Seilzugs hängt senkrecht und war schon genau.
- **Zeichnen:** Ein Quader (`Box`, Modell-`Part`) trägt sein Band hinter dem umschließenden Quader (`mitwachsen-sheet.ts`), so bleiben Reihe, Reihenfolge und Schatten wie bisher. 2D (`ribbon` in `front.ts`): Seiten zur Kamera etwas dunkler, die Oberseite als ein Vieleck mit hellem Hauch; mit Maler liegt das Muster (Holz, Metall, Obsidian, Stein, Wolke) über Seiten und Oberseite, in der Welt verankert (`FinePainter.cover`, eine Kachel `SKIN_PERIOD` Felder groß ab Feld 0, 0), so laufen die Stücke eines Bands ohne Fuge ineinander, wie in 3D; ohne Verlauf (ein Verlauf je Stück zeigte die Kanten zwischen den Stücken), ein Hauch Strich in der Farbe der Oberseite deckt die Fugen der Kantenglättung. Anfang und Ende eines Stücks bekommen nur dann eine Seite, wenn sie echt sind (`Sheet.caps`: Schwellen, an den Kanten der Felder geschnittene Stücke, Anfang und Ende eines offenen Gleises), sonst grenzt dort das nächste Stück an (eine Seite zeigte eine Fuge quer über das Band); so zeigt eine Schwelle auf einem Gleis von Nord nach Süd ihre lange Kante vorn. Die Kufenspur bekommt ihren weichen Saum als halb durchsichtigen Rand (`ribbonFringe`). 3D (`Geo.ribbon`): oben je Stück ein Viereck (auch geneigt), ringsum Wände, in der Geometrie des Stücks mit allem anderen (wie bisher zusammengefasst, kein eigenes Mesh); oben ohne Verlauf vorn/hinten; in einem Modell mit dessen Größe (`scale`, Muster gleich dicht wie in 2D). Die Kufenspur in 3D je Stück eine weiche Fläche (`markQuads`).

#### Messung (Seed 1, 2 CPUs, Software-WebGL, `scripts/measure-ride.ts`)

| Fahrt | vorher (F1) | nachher (F2) |
| --- | --- | --- |
| Zug, eigenes Tempo, 3D | 25,2 / 25,3 Bilder je s, `render` 0,71 / 0,73 ms, Bauen 1,3 / 1,4 ms je Stück | 25,1 / 25,4, 0,83 / 0,76 ms, 1,4 / 1,5 ms |
| Grubenbahn, eine Runde, 3D | 30,1 / 30,1, 0,76 / 0,74 ms, 1,6 / 1,7 ms | 30,0 / 30,1, 0,81 / 0,80 ms, 1,8 / 1,7 ms |
| Schneeraupe, eine Runde, 3D | 41,0 / 40,9, 0,67 / 0,69 ms, 1,0 ms | 40,3 / 40,0, 0,74 / 0,71 ms, 1,2 / 1,1 ms |
| Eichelgondel, eine Runde, 3D | 18,6 / 18,6, 0,97 / 0,98 ms, 1,6 ms | 19,0 / 19,1, 1,02 / 0,99 ms, 1,7 / 1,5 ms |
| Zug, Grubenbahn, Schneeraupe in 2D | 60 Bilder je s | 60 Bilder je s |

Im Rahmen des Rauschens gleich; keine Löcher. Die Eichelgondel in 2D misst das Skript nicht (es braucht die 3D-Ansicht).

Nach der Nacharbeit (Muster in 2D, echte Enden; gleiche Messung, 15.12.2026): Zug in 2D 59,9 / 60 Bilder je s (p95 16,8 ms), Grubenbahn in 2D 60 / 60 (p95 16,8 ms), Zug in 3D 25,1 / 25,5 Bilder je s, `render` 0,84 / 0,77 ms, Bauen 1,6 / 1,5 ms je Stück, keine Löcher: im Rahmen des Rauschens wie vorher.

#### Töne

Keine.

#### Tests

`ribbon.test.ts` (Proben, Bänder genau im Abstand ihres Streifens und nicht im Raster, glatt im Bogen, `clip`, `height`, `rise`, Rechtecke über den Rand und je Reihe, Vereinfachen), `rail-fine.test.ts` und `mitwachsen-rail-bend.test.ts` (`railSheets`: Schienen genau bei der Spur, Schwellen quer, Runde, `clip`, Höhe eines Nachbarn), `band-fine.test.ts`, `mitwachsen-grube-bend.test.ts` (im engen Gang höchstens die halbe Breite einer Schiene über die Ecke eines Nachbarn, Schwellen nie), `mitwachsen-gondel-seil.test.ts` (jeder Punkt der Runde liegt genau auf einem Band), `mitwachsen-rutsche.test.ts` (Ecken der Rinne genau auf der Kurve, Boden lückenlos), Guard `TRACKS` (ein Punkt auf einem Band ist auf der Spur). Dazu (Nacharbeit nach dem Review): `front.test.ts` („glatte Bänder von vorn“: Oberseite, Seite vorn, lange Kante einer Schwelle von Nord nach Süd, Muster mit Maler, Saum, Band im Modell in jeder Richtung), `mitwachsen-fine-2d.test.ts` (Muster in der Welt verankert, auch spät gezeichnet), `mitwachsen-geo.test.ts` (`Geo.ribbon` gerade und im Bogen: oben nach oben, Seiten nach außen, gewickelt von außen; Band im Modell in 2D und 3D an denselben Stellen in jeder Richtung und Größe), `view-3d-sled.test.ts` (`markQuads` gewickelt wie `softCorners`), `ribbon.test.ts` (echte Enden). Neu gesetzt mit Begründung: Abdrücke in `mitwachsen-wald-live.test.ts` (nur `fine`, ohne es gleich wie vor F2). Die feinen Stücke gehen auf ein Millionstel Feld gerundet in den Abdruck ein (`finePrint` in `test-worlds.ts`): Ihre Ecken kommen aus `Math.sin`, `Math.cos` und Schnitten mit Feldkanten, deren letzte Stelle auf x86 (Pipeline) und ARM (Container) abweicht; ungerundet schlugen Seed 861 und die Wald-Welt in der Pipeline fehl.

#### Alte Spielstände

Nichts davon ist gespeichert; ein alter Stand lädt und sieht die Feinteile glatt.

#### Offen

- Am Gerät ansehen: In 2D tragen die glatten Feinteile ihr Muster ohne Verlauf (in der Welt verankert), in 3D Muster und Verlauf.
- Im engen Notbogen (nur im Test, in keiner Welt: geprüft für die Seeds der Abdrücke) ragt der Rand einer Schiene bis zur halben Breite einer Schiene über die Ecke eines Nachbarn; die Regeln prüfen ihre Mittellinie.
- F3 (Guard für Mindesthalbmesser und „nicht im Raster“): Aufgabe F3, unten.

### Aufgabe F3: Guard für runde Spuren und Abschluss (15.12.2026)

Wunsch: Ein Guard prüft für jede sichtbare Spur, heutige und neue, den Mindesthalbmesser und dass ihre Feinteile nicht ins Raster gesetzt werden.

#### Was gebaut ist

Der Guard „Fahren auf dem Bogen“ (`src/scripts/games/mitwachsen-bogen-guard.test.ts`) prüft seit F3 zu jeder Fahrt mit sichtbarer Spur (`TRACKED`) in ganzen Welten mit allen Paketen drei Dinge mehr:

- **Mindesthalbmesser:** Der gefahrene Bogen, auf dem die Spur liegt (das prüft `TRACKS` schon seit D1), ist nirgends enger als `ROUND` 3 Felder (`tightest` über je 0,4 Felder). Mit Begründung `ROUND_NARROW` 2 (`NARROW`): nur der Rodelreifen (2,88 an der Hangkante in Seed 1 und 34, wo der Talboden höher liegt als der Auslauf). Was aus F1 noch nicht rund ist, steht in `NOT_ROUND_YET` mit dem Gemessenen − 10 % als Grenze, damit es nicht enger wird. Das ist keine Abnahme: Der Vater verlangt „nie unter 2“, diese Spuren sind offen in #197. Wird eine dieser Spuren weiter, muss die Grenze mit: Im tiefen Lauf (über dessen Seeds die Grenzen gemessen sind; im gewöhnlichen fehlen die engsten Seeds) scheitert der Guard, sobald das neue Gemessene − 10 % mehr als 0,05 über der Grenze liegt, und nennt die neue Grenze; so bleibt jede Verbesserung. Wird eine dieser Spuren in allen Seeds des Laufs rund (über `ROUND_NARROW`, aus `NARROW` über `ROUND`), scheitert der Guard, bis sie dort heraus ist. So werden die Listen nur kürzer. Eine neue Spur steht in keiner Liste: Sie hält `ROUND` oder der Guard scheitert.
- **Nicht im Raster:** Die gezeichneten Feinteile je Spur (`PARTS`: Schienen und Schwellen aus `Rail.fine` und `Lane.fine`, Kufenspur `spurOf`, Piste `pisteOf`, Rinnen `rinneOf`, `obsidianRinne`, `slideRinne`, `rutscheBoxes`, Seil `ropeBoxes`), als Ecken in Feldern des Bogens. In Bögen (Halbmesser an der nächsten Probe des Bogens unter `CURVED` 12 Felder, bis 3 Felder weit) liegen höchstens `MAX_GRID` 2 % der Ecken mit beiden Koordinaten auf einem Sechzehntel Feld. Ecken auf der Kante eines Felds zählen nicht: Dort schneidet `stripSheets` mit Absicht, eine Koordinate liegt dann ohnehin im Raster. Im Raster gesetzte Stücke (wie `railTexels`, `bandTexels` bis F2) liegen ganz darin. Eine Spur auf einem Bogen in der Ebene muss Feinteile haben (sonst prüfte die Regel nichts); nur das Seil des Seilzugs hängt senkrecht (`Bend.lift`).
- **Jede künftige Spur:** Jede Quelldatei unter `src/scripts/games`, `src/data/games` und `src/lib/games` (`TRACK_DIRS`), die Feinteile baut (`stripSheets`, `rectSheets`, `bandSheets`, `railSheets`, `sheetBox`) oder einen Bogen bzw. eine Strecke kennt (`rememberBend`, `bendFor`, `RideRoute`) und Quader oder glatte Stücke zum Zeichnen zurückgibt (auch auf die alte Art als einzelne Quader), nennt ihre Spur (`TRACK_FILES`), und jede genannte Spur steht in `TRACKED` mit `TRACKS` (Spur auf dem Bogen) und `PARTS` (Feinteile). Ausgenommen sind nur die Bausteine selbst (`mitwachsen-sheet.ts`, `band-fine.ts`, `rail-fine.ts`, `ribbon.ts`) und begründet Dateien, die eine Strecke kennen und Quader zeichnen, aber keine Spur (`NO_TRACK`: Eichelgondel mit Station, Glitzerblase, Topfboot; sie dürfen keine Feinteile bauen). Keine Datei in `TRACK_FILES` setzt etwas ins Raster (`SNAPS`: `Math.round(… * 8) / 8` und Verwandte, `railTexels`, `bandTexels`; Kommentare zählen nicht). `SPOT_STEP` 1/8 in `mitwachsen-rail-bend.ts` und `mitwachsen-grube-bend.ts` bleibt: Es ist der Abstand der Proben längs des Bogens (`along`), kein Raster, die Punkte liegen genau auf dem Bogen. Eine neue Datei, die eine Spur zeichnet, lässt den Guard scheitern, bis ihre Spur eingetragen und damit geprüft ist; eine neue `RideId` ist seit D7 ohnehin dabei.

#### Gemessen (Seeds 1–20 und Regressions-Seeds, tiefer Lauf)

| Spur | engster Halbmesser (Felder) | Grenze | Ecken in Bögen im Raster |
| --- | --- | --- | --- |
| Regenbogenrutsche | 3,57 | `ROUND` 3 | 0 von mindestens 724 |
| Obsidianrutsche | 4,17 | `ROUND` 3 | 0 von mindestens 881 |
| Baumrutsche | 3,74 | `ROUND` 3 | 0 von mindestens 313 |
| Seil der Eichelgondel | 5,69 | `ROUND` 3 | 0 von mindestens 404 |
| Rodelreifen | 2,88 (Seed 1) | `ROUND_NARROW` 2 | 0 (in manchen Seeds kein Bogen unter 12) |
| Schneeraupe | 1,00 (Seed 233), 1,31 (Seed 6) | 0,9 (noch nicht rund) | 0 von mindestens 1 194 |
| Höhlenbahn | 0,94 | 0,84 (noch nicht rund) | 0 von mindestens 1 119 |
| Grubenbahn | 0,78 (Seed 3) | 0,7 (noch nicht rund) | 0 von mindestens 1 546 |
| Schlitten | 0,49 (Seed 8) | 0,44 (noch nicht rund) | 0 von mindestens 313 |
| Seilzug | senkrecht, kein Bogen | – | keine Feinteile auf einem Bogen |

Vor der Regel für die Kanten der Felder lagen bis 7,2 % der Ecken (Piste der Schneeraupe) im Raster, alle auf Kanten; mit ihr keine. Gemessen mit einem zeitweiligen Messhaken im Guard, der danach wieder entfernt wurde (der Guard schreibt keine Dateien). Der Guard braucht im gewöhnlichen Lauf 21,9 statt 20,4 s (zehn Seeds), im tiefen Lauf 56 s.

#### Töne

Keine.

#### Tests

Guard (`mitwachsen-bogen-guard.test.ts`): „jede sichtbare Spur ist rund eingetragen, auch jede künftige: Feinteile, Mindesthalbmesser, Quelldateien“, „jede Fahrt fährt auf dem Bogen und natürlich“ (je Seed, jetzt auch Halbmesser und Raster der Spur), „eine erfundene Spur, eng oder mit Feinteilen im Raster, lässt den Guard scheitern“ (die Regenbogenrutsche glatt in Ordnung; dieselben Feinteile ins Raster eines Achtels gesetzt, Quader je Achtel Feld längs des Bogens wie bis F2, ohne Feinteile, eine neue Fahrt mit rechtem Winkel und eine Grenze über dem Gemessenen scheitern), „eine Quelle, die eine Spur zeichnet, ohne sie einzutragen, oder sie ins Raster setzt, lässt den Guard scheitern“ (erfundene Quellen: Quader je Achtel Feld auf dem Bogen unter `src/data`, Feinteile ohne Eintrag unter `src/lib`, eingetragen und im Raster, `railTexels` zurück in `mitwachsen-rail-bend.ts`), „eine Spur, die rund geworden ist, steht nicht mehr bei den Ausnahmen“ (im tiefen Lauf auch: Grenze nachziehen, wenn sie weiter geworden ist). Von Hand geprüft: Eine runde Spur in `NOT_ROUND_YET` (das Seil der Eichelgondel), der Rodelreifen ohne `NARROW` und im tiefen Lauf die Grenze der Höhlenbahn auf 0,7 statt 0,84 („Grenze 0.7 auf 0.84 anheben“) lassen den Guard scheitern.

#### Alte Spielstände

Nur Tests; am Spiel ändert sich nichts.

#### Offen

- F1 ist für Höhlenbahn, Grubenbahn, Schlitten und Schneeraupe nicht erfüllt (Aufgabe F1, „Offen“), weiter in **#197**: Der Wunsch „nie unter 2“ gilt für sie nicht als erledigt. Ihre Grenzen in `NOT_ROUND_YET` halten nur fest, dass sie nicht enger werden und jede Verbesserung bleibt. Wird eine rund, verlangt der Guard, sie zu streichen.
- Der Guard misst Seeds 1–20 und die Regressions-Seeds; in Seeds darüber gibt es engere Stellen (Schneeraupe ab 0,31 in Seed 49, Gleis der Höhlenbahn 0,34 in 43 von 888 Seeds, Aufgabe D2), ebenfalls in #197.

## #68: Flackernder Browser-Test „Glitzi liegt am Bett“

### Aufgabe G1: Ursache finden und beheben (15.12.2026)

Wunsch: Der Browser-Test „Spiel: Glitzi liegt am Bett und wacht auf“ (3D) war einmal im lokalen gates:ci rot (PR #66, 30.11.2026, die Fehlerdateien sind verloren). Ursache finden (unter Last, Seed-Abhängigkeit), beheben statt Frist anheben oder Test streichen.

#### Ursache

Der Test startet mit `?entwickler=wolken&drache=1&bett=eis`. Beim Öffnen einer Welt wartet der Start höchstens `PACK_WAIT_MS` (4 s) auf die Welt-Pakete (`Packs.wait`), danach geht es ohne sie los. Kam das Paket der Eis-Welt auf einem ausgelasteten Rechner später, überging der Start still `&bett=eis` (`openWorld` setzt die Figur nur ins Bett, wenn das Paket da ist): Die Figur wachte auf der Lichtung auf, Glitzi lag dort, der Test scheiterte. Nachgestellt, indem das Paket über 4 s im Netz gehalten wird: rot auf dem heutigen Stand und auf dem Stand des ersten Fehlers (`03cc30d`); Grotte, Wolkenwelt, Fahr-Engine, Three.js oder die 3D-Datei verzögert ändern nichts (nur `settled` kommt später). Gemessen ohne künstliche Verzögerung, 2 CPUs mit zwei Dauerschleifen daneben: Die Pakete sind nach 60–110 ms da, `ready` nach 0,7–1,3 s, also weit unter der Frist; darum war der Fehler so selten.

Nicht die Ursache:

- **Seeds:** Der Ablauf des Tests als Regeln nachgespielt (Figur am Eisbett, aufwachen, fünf Takte, Glitzi liegt höchstens 4 Felder vom Bett in der Eis-Welt, Nachbarfeld wie im Test, hineinlaufen, Stufe `bereit`) ist für die Seeds 1–300 grün (mit #81 schon 1000 Seeds für den Start).
- **Pipeline:** In 294 Läufen von „Build und Deploy“ auf GitHub war der Test nie rot und nie wackelig (keine Warnung „Wackeliger Test“ aus `scripts/flaky-summary.ts`).

Die Meldung von damals („30 s auf die Spielfläche gewartet“) ließ sich nicht nachstellen: Damals waren Testfrist und `SETTLE_MS` gleich lang (30 s), wo die Zeit ablief, sagte also nichts über die Ursache. Die gefundene Ursache ist ein echtes Rennen, das diesen Test wackeln lässt, aber sie scheitert schnell an der Lage von Figur und Glitzi, nicht mit 30 s Warten: **Der gemeldete Hänger ist damit nicht erklärt und nicht behoben**, er bleibt offen in #199. Kommt so ein Hänger wieder, schreibt seit #81 jeder rote Spiel-Test den Block `DIAGNOSE` ins Log (Seed, Pakete, offene Anfragen), ein roter Lauf von `gates:ci` legt seine Fehlerdateien unter `.ci-fails/<Zeit>/` ab.

#### Was gebaut ist

- `Packs.wait` nimmt `Infinity` als Frist: dann ohne Zeitgrenze, bis jedes nötige Paket da ist oder scheiterte (ein gescheitertes erfüllt `want` wie bisher, es hängt also nichts). `setTimeout` kennt kein Unendlich (es feuerte sofort), darum ohne Rennen gegen eine Uhr.
- `openWorld` (`larmic-mitwachsen.ts`) wartet mit dem Entwickler-Schalter ohne Frist. Das Kind wartet wie bisher höchstens `PACK_WAIT_MS`; am Spiel des Kindes ändert sich nichts. Preis: Hängt mit dem Entwickler-Schalter ein Paket im Netz (ohne zu scheitern), wartet der Start ohne Grenze, ein Browser-Test liefe dann in seine Frist; `DIAGNOSE` zeigt dann die offene Anfrage des Pakets. Lieber das als still etwas anderes zeigen, als der Schalter verspricht.
- Der Test aus dem Issue bleibt unverändert, mit derselben Frist.

#### Gemessen (2 CPUs, `taskset`, zwei Dauerschleifen `yes` auf denselben Kernen, `CI=1`, ohne Wiederholung)

| Lauf | Ergebnis |
| --- | --- |
| „Glitzi liegt am Bett“ in 3D, 160 Mal | 160 grün |
| „Glitzi liegt am Bett“ in 2D, 60 Mal | 60 grün |
| neuer Test „Entwickler-Schalter wartet auf seine Pakete …“ (2D), 60 Mal | 60 grün |
| Probe: „Glitzi liegt am Bett“ in 3D, Paket der Eis-Welt 5 s verzögert, 20 Mal | 20 grün (`ready` nach 6,4 s), vorher bei 6 s rot |
| neuer Test gegen den Bau ohne Behebung | rot (Figur und Glitzi auf der Lichtung) |

#### Töne

Keine.

#### Tests

- `mitwachsen-packs.test.ts`: „ohne Frist (Infinity, Entwickler-Schalter): wartet über PACK_WAIT_MS hinaus, bis das Paket da ist“, „ohne Frist hängt nichts, wenn das Paket scheitert“ (ohne die Behebung rot).
- Browser-Test „Spiel: Entwickler-Schalter wartet auf seine Pakete, auch länger als die Frist des Starts, ohne Fehler“ (2D): Die Frist läuft sofort ab (der erste `setTimeout` mit `PACK_WAIT_MS`, bevor das Spiel `ready` ist, feuert gleich; andere Uhren mit 4 s wie `ARMED_MS` oder `RAZE_MS` bleiben unverändert), das Paket der Eis-Welt hängt im Netz, bis der Test es freigibt; die Figur wacht trotzdem am Eisbett auf, Glitzi liegt daneben. Ohne Uhrzeit und ohne Zahl von Bildern.

#### Alte Spielstände

Nicht betroffen: Nur der Start mit Entwickler-Schalter wartet anders, und der speichert nichts.

#### Offen

- #199: Die Meldung „30 s auf die Spielfläche“ vom 30.11.2026 ist nicht nachgestellt und nicht erklärt; die gefundene Ursache scheitert schnell an der Lage von Figur und Glitzi. #68 wird mit diesem Punkt als offen geschlossen. Kommt ein Hänger wieder, zeigt `DIAGNOSE` Seed, Pakete und offene Anfragen (bei `gates:ci` dazu `.ci-fails/<Zeit>/`).
- #199: Andere Browser-Tests wackeln in der Pipeline (84 Warnungen „Wackeliger Test“ in den 294 Läufen, am häufigsten „die acht Feuerwesen der Lava-Welt“, „Seilzug hinauf auf die Krone“, „Traktor fährt vom Bett über die Baumscheibe ins Waldbett“, „Rand der Wald-Welt“, „Glitzi fliegt aus der Grotte bis zum Wolkenbett“; Liste mit Läufen im Issue); nicht Teil von #68.

## #197: Runde Spuren, Rest aus #188 F1

### Aufgabe H1: Schneespur und Schneeraupe rund (15.12.2026)

Wunsch (#197): Schneespur des Schlittens und Piste der Schneeraupe mit Mindesthalbmesser etwa 3 Feldern, in engen Gängen begründet weniger, nie unter 2, über alle Seeds; die Welt rückt.

**Stand: Schneespur und Piste der Schneeraupe rund** (nach der Prüfung, siehe „Nach der Prüfung“). Gemessen wird der engste Halbmesser (`tightest`) über Seeds 1–300, ganze Welten mit allen Paketen (Gleis gebaut, Gang gegraben).

#### Was gebaut ist (Schneespur)

- **Halt im Kessel** (`sledGround`, `mitwachsen-sled-ground.ts`): Die Strecke läuft `APPROACH` = 5 Felder gerade auf den Halt zu (vorher eins: Sie bog als Haken kurz vor dem Halt ein, häufigste Ursache) und nie dicht davor gegen die Richtung des Halts (`against`: eine Kehre). Gibt es nah an der Plattform keinen solchen Halt, darf er bis `YARD_NEAR.wide` = 12 Felder weg (vorher 9), dann kürzer bis auf ein Feld wie bisher; zuletzt mit Kehre, so gibt es eine Strecke, wo es vorher eine gab. Halte gegen ihre Richtung kosten mehr (`AGAINST`).
- **Gang und Kessel:** hinter der Mündung `MOUTH_RUN` = 4 Felder gerade weiter (vorher versetzte sie sich gleich hinter dem Gang um ein Feld, die Wände ließen den Bogen nicht ausholen); Aufpreis je verbotenem Feld bis zwei Felder um ein Feld (`crowdOf`), so bleibt sie in der Mitte freier Flächen; Tannen, Eisblöcke und Schneewehen weichen bis `SLED_BAND` = 2 Felder neben ihr (`clearBand`, nicht wo eine Stufe über eins entstünde), Fülle und Fähnchen bleiben drei Felder weg, Wohnplätze zwei (vorher eins).
- **Vor dem Eistor** (`clearSledLane` in `mitwachsen-apron.ts`, Kern): ein freier Platz 9 Reihen tief, quer 5 Felder zu beiden Seiten der Mitte, auf der Seite der Strecke 7 (Gras, eben, ohne Teich, Busch, Baum, Fels oder Zierde; Fels des Rands nur in der Breite der Bucht). Vorher lag oft gleich hinter der Tür ein Teich oder Busch, die Strecke wich auf ein, zwei Reihen aus (Halbmesser bis 0,5). Mit und ohne Paket der Eis-Welt gleich: Die Lichtung bleibt dieselbe, die Regel „auf der Lichtung nie im Feld“ gilt weiter.
- **Lichtung** (`mitwachsen-ride-sled.ts`): Die geraden Reihen enden `TURN_ROOM` = 3 Reihen vor dem, was sie versperrt; der Weg über die acht Nachbarn zahlt auch für Hindernisse zwei Felder weit (`cramped`, `CLEAR_FAR`); wo es hilft, läuft er die letzten `ARRIVE` = 3 Felder gerade auf den Halt (`arriveWay` mit `arriveStraight` aus dem neuen `src/lib/games/bend-arrive.ts`); der Bogen darf mit Aufpreis über Ecken, die die Treppe selbst schneidet (`cornersOf`; vorher scheiterte in Seed 154 dort der ganze Bogen und lag mit Ecken von 0,35 auf der Treppe). Bleibt der Bogen enger als `ROUND`, versucht `widest` kürzere gerade Reihen (je 2 weniger) mit und ohne geraden Anlauf, der weiteste zählt; nach `TRIES` Bögen genügt `ROUND_NARROW` (zuerst 6, nach der Prüfung 3, siehe unten).

#### Gemessen (engster Halbmesser der Schneespur, Seeds 1–300, Felder)

| | vorher | nachher |
| --- | --- | --- |
| am engsten | 0,39 (Seeds 154, 137, 283: 0,41) | 2,06 (Seed 253) |
| unter 2 | 217 von 300 | 0 |
| unter 3 | 240 von 300 | 13 von 300, alle auf der Lichtung gleich hinter dem Eistor (Weg zwischen Teich, Hügel und Felsring; im Kessel überall ab 3) |
| Median | – | 4,00 (10 % unter 3,36) |
| Stichproben (nur Eis-Welt) | 0,97 bis 1,73 | 2,75 (Seed 1) bis 8,43 |

Der Guard führt den Schlitten nicht mehr in `NOT_ROUND_YET`, sondern in `NARROW` (begründet `ROUND_NARROW`: Seed 1 hat 2,75 an dieser Stelle).

#### Töne

Keine neuen: H1 legt nur Strecke und Gelände anders.

#### Nebenbefunde (rot nach der Änderung der Lichtung, nur weil sich die Zufallsfolge verschob)

- **Freund im Takt** (`mitwachsen-ruhe.test.ts`, Waldbett, hin und her): Der Freund kam nach jedem aufgegebenen Versuch 513, 519 und 516 Takte später wieder, ein Takt nach der Regel „nichts im Takt“. Ursache: Die Streuung der Ruhe (`REST_SPREAD`) ist je Takt gewürfelt, drei fast gleiche hintereinander sind selten, aber möglich. Jetzt liegt sie nie näher als `REST_APART` = 15 Takte an der letzten (`Lure.rested`, nicht gespeichert).
- **Ara bleibt vor seinem Platz** (`mitwachsen-regen.test.ts`): Nach dem Sonnenregen pendelte ein Ara 7 Felder vor seinem Platz zwischen zwei Feldern vor einer Wand aus wartenden Tieren (feste Reihenfolge gleich naher Richtungen). Jetzt wechselt die Reihenfolge fest aus Takt und Feld (`toward`, ohne Zufallszahl), und wer an seinen Platz läuft, tauscht mit einem Tier, das schon nah an seinem eigenen steht (`passBy`, `makeWay`, wie im Iglu).

#### Tests

`bend-arrive.test.ts` (gerader Anlauf: aus der Richtung des Wegs, schräg nur über freie Ecken, leer ohne passenden Anlauf), `mitwachsen-sled-route.test.ts` („die Schneespur ist rund, nirgends enger als ROUND_NARROW“, Platz bis `YARD_NEAR.wide`), `mitwachsen-sight.test.ts` („die Ruhe nach einem Versuch ist nie fast so lang wie die letzte“), `mitwachsen-meadow-pass.test.ts` (`passBy`, `makeWay`), Guard (`NARROW.schlitten`). Neu gesetzt mit Begründung: Abdrücke der Welten des Kindes (alte Werte im Kommentar), Dichte im Gletschertal (ab 0,0788 statt 0,08, weniger Dinge neben der Strecke), zwei Tests der Ansicht (Lage am Halt auf neun Stellen, Eisfleck mit reduzierter Bewegung: Der erste Eisfleck in Seed 1 blitzt schon bei 0 ms).

#### Alte Spielstände

Kessel und Lichtung entstehen aus dem Seed; ein alter Stand lädt und sieht die Strecke, den Platz vor dem Eistor und die Umgebung neu gelegt. Nichts davon ist gespeichert, es gibt keine Übergabe. Gespeicherte Schneemänner bleiben (die Strecke wird weiter ganz zuletzt gebaut).

#### Nach der Prüfung (15.12.2026)

Die Prüfung verlangte die ganze Aufgabe: auch die Piste der Schneeraupe rund. Umgesetzt, dazu die übrigen Punkte.

**Schneeraupe rund** (`mitwachsen-loop-round.ts`, `mitwachsen-loop-level.ts`): Die Haken kamen fast nie vom Gelände allein, sondern von der Runde selbst: von Punkt zu Punkt der Ellipse auf dem günstigsten Weg, Punkte bis zehn Felder gerückt, dazwischen rechtwinklige Treppen und Kehren (Seed 49: eine Haarnadel mitten auf freiem Schnee). Jetzt:

- **Linie um die Ellipse** (`roundLoop`): je Winkel (180 Stellen) ein Vielfaches der Ellipse von 0,25 bis 1,9, wo das Feld erlaubt ist und die Strecke zur nächsten Stelle frei (`cellsOn`); die Wahl mit den kleinsten Sprüngen am nächsten an der Ellipse rundum (`steadiest`, kürzester Weg, je Stelle höchstens vier Stufen von 0,03), dann 60 Mal gemittelt über 13 Stellen, je Stelle nur, wo sie frei bleibt. So weicht sie Seen, Eisberg und Rodelberg in weiten Bögen aus.
- **Abstand in Stufen** (`apartOf`): zuerst zwei Felder zu dem, was nie weicht, und zu Rodelberg, Strecke des Schlittens, anderen Spuren und der Rutschspur, dann weniger, zuletzt wie bisher; je über sechs Ellipsen (`SHAPES`: länger, breiter oder näher am Bett), weil in wenigen Tälern quer über allen Weiten der ersten etwas liegt (Seed 108: Auslauf des Rodelbergs vor dem nahen Ende).
- **Halt** auf einem geraden Stück am nahen Ende (auf einer schrägen Treppe lagen die Felder daneben unter dem Bogen, kein Warteplatz direkt daneben), höchstens `HALT_FAR` = 36 Felder vom Bett (bis dahin 34; Seed 108 braucht 34,2).
- **Sonst wie bisher** von Punkt zu Punkt, danach wie ein Gummiband geglättet (`smoothLoop`, abwechselnd zum Mittel und zurück, nach Taubin); über Seeds 1–300 braucht das kein Tal mehr für einen Bogen unter 2.
- **Schnee daneben eben** (`levelBeside`): auf und bis drei Felder neben der Runde höchstens Stufe 2, was daneben zu hoch läge, sinkt mit, nie unter Felder, die bleiben (Seen, Eisblöcke, Rodelberg, Strecke, Wiese, der Schnee rings um Kristalle und Schneehaufen); Tannen sinken mit; entstünde eine neue Stufe über eins, bleibt alles. Ohne das Ebnen blieben 21 statt 7 Täler unter 3 (4 unter 2): Die Runde stieg auf einen Hügel drei Stufen hoch gleich neben einem See auf 1.

Versucht und verworfen: der Halt bis 18° neben dem nahen Ende (kein Gewinn, bis 2,9 s Laden); ohne Abstand zu Spuren (Seed 82: Bogen über die Bahn des Rodelreifens).

| engster Halbmesser der Piste, Seeds 1–300, alle Pakete | vorher | nachher |
| --- | --- | --- |
| Täler mit Runde | 289 | 298 (ohne: 218, 264) |
| am engsten | 0,31 (Seeds 49, 249) | 2,18 (Seed 35) |
| unter 2 | 69 | 0 |
| unter 3 | 154 | 7 (35, 82, 106, 152, 225, 233, 236) |
| Median | – | 5,55 |

Die sieben unter 3 liegen zwischen zwei Dingen, die bleiben: Auslauf des Rodelbergs oder ein Hang, der nicht sinkt (35, 106, 225, 233), Rand der Wiese am Bett (152, 236), ein Kristall (82). Der Guard führt die Raupe nicht mehr in `NOT_ROUND_YET`, sondern in `NARROW` (Regressions-Seed 233 hat 2,74).

**Schlitten:** Der Bogen darf mit Aufpreis nur noch über Ecken, die die Treppe mit einem schrägen Schritt selbst schneidet, nie über einen Warteplatz der Weltgrenze (vorher jedes Feld direkt neben der Treppe: Er hätte über einen Warteplatz, eine Plattform oder einen Klangstein streichen können). Neuer Test: außerhalb der Bucht nie näher als ein halbes Feld an Plattform oder Klangstein, nie über einen Warteplatz (in der Bucht darf die Strecke wie bisher dicht heran; Seed 232 strich dort über einen, das war schon vorher erlaubt). `NARROW` gilt weiter für die ganze Spur, aber der Test „die Schneespur ist rund“ prüft je Abschnitt: Kessel und Gang ab `ROUND`, Lichtung ab `ROUND_NARROW`. Die Lichtung weiter zu räumen (Teich aus dem Weg) ist nicht gemacht: Die 18 Seeds unter 3 biegen zwischen Teich, Hügel und Felsring ab, der freie Platz vor dem Tor reicht schon 9 Reihen tief.

**Laden** (Seeds 1–300, alle Pakete, im Container; Welt bauen, dann die Strecken von Schlitten und Schneeraupe, ms):

| | vor H1 (main) | H1 mit 6 Bögen | nach der Prüfung |
| --- | --- | --- | --- |
| Welt, Median / Höchstwert | 629 / 1670 | 653 / 1611 | 651 / 1606 |
| Strecken, Median / p90 / Höchstwert | 171 / 194 / 264 | 350 / 658 / 2058 | 357 / 636 / 1262 |
| zusammen, Median / Höchstwert | 798 / 1838 | 1089 / 3039 | 1090 / 2251 |

Fast alles davon ist der Schlitten (`widest`, je Bogen 0,2 bis 0,3 s); die Runde der Raupe kostet 10 bis 40 ms. Darum `TRIES` 3 statt 6 (dieselbe Treppe nur einmal): Höchstwert der Strecken 1,26 statt 2,06 s, unter 3 dafür 18 statt 13 Seeds, am engsten weiter 2,06. Mehr spart nur ein schnellerer Bogen (offen).

**Pipeline zu langsam (18.12.2026):** Teil 2 der Unit-Tests mit Abdeckung lief zweimal in seine Frist von 9 Minuten (Testdateien zusammen 1352 statt 1174 s, `wald/mitwachsen-traktor.test.ts` 207 → 300 s). Das Profil zeigt: Nicht die Bögen kosten, sondern die Wegsuchen davor. `widest` sucht je Länge der geraden Reihen mehrere Wege (`arriveWay` mit `arriveStraight`, `lichtungWay`), und jede rechnete Kosten (`cramped`, 24 Nachbarn je Feld) und Schritte (`both`, zweimal `canStep`) neu, obwohl sie nur an der Welt hängen; dazu suchten sie Wege der nächsten Länge, auch wenn der Bogen schon reichte. Jetzt teilen alle Suchen einer Strecke einen Merker (`rememberGrid` im neuen `src/lib/games/grid-memo.ts`, Schlüssel als Zahl `cellId`), derselbe Weg wird nur einmal gesucht, und reicht der Bogen, sucht `widest` nicht weiter. Die Runde der Raupe kostete je Tal etwa 65 ms statt 10 bis 40 (gemessen, oben zu niedrig angegeben): Merker unter Zahlen statt "x,y", Abstand je Feld einmal gezählt (`gapOf`, für alle Stufen von `apartOf`), Stellen je Wahl einmal gerechnet und `cellsOn` ohne Listen je Schritt. Alles nur schneller, nicht anders: Strecke, Treppe und Bogen des Schlittens und die Runde der Raupe sind über Seeds 1–150 (Eis-Welt) und 151–300 (alle Pakete) Feld für Feld gleich wie vorher. Gemessen im Container (s für alle Seeds zusammen):

| | vorher | nachher | main (vor H1) |
| --- | --- | --- | --- |
| Strecke des Schlittens, Seeds 1–150, Eis-Welt | 55,3 | 19,1 | etwa 18 |
| Strecke des Schlittens, Seeds 151–300, alle Pakete | 57,3 | 21,5 | |
| Runde der Raupe, Seeds 1–40 | 4,5 | 2,3 | etwa 1,3 |
| `wald/mitwachsen-traktor.test.ts` (ohne Abdeckung) | 47,5 | 31,7 | 35,4 |

Keine Frist angehoben, kein Test gekürzt, an den Teilen der Pipeline nichts verschoben.

**Tests nach der Prüfung:** `mitwachsen-loop-round.test.ts` (runde Linie, See, Stufen, `steadiest`, `closeLine`, `levelBeside`, „die Runde der Schneeraupe ist rund“), `mitwachsen-apron-sled.test.ts` (`clearSledLane` auf einer erfundenen Karte: Platz eben, Tor, Turm, Felsring außerhalb der Bucht und alles daneben bleiben; gespiegelt; Lichtung mit und ohne Paket der Eis-Welt gleich), `mitwachsen-sled-route.test.ts` (je Abschnitt rund; fern von Plattformen, Klangsteinen, Warteplätzen). Die Rundheits-Tests laufen im tiefen Lauf über Seeds 1–40, nicht 1–300 wie gemessen: Eine Welt mit Strecke kostet gut 0,5 s, 300 Seeds je Spur sprengten die Frist von test:deep (lag schon bei 146 von 150 s); dafür laufen die engsten gemessenen Seeds in jedem Lauf mit (Schlitten 253, 232, 156, 168; Raupe 35, 152, 233, 225, 106, 236, 82). Neu gesetzt mit Begründung: Abdrücke der Welten des Kindes (alte Werte im Kommentar), Halt bis 36 Felder vom Bett, Dichte im Gletschertal ab 0,08 (gemessen ab 0,0805 im tiefen Lauf; die erste Fassung setzte 0,075 unter die gemessenen 0,0788, ohne Regel).

Töne: keine neuen. Alte Spielstände: Tal, Runde und Gelände entstehen aus dem Seed; ein alter Stand lädt und sieht die Runde neu gelegt, nichts davon ist gespeichert.

### Aufgabe H2: Gleis der Höhlenbahn rund (18.12.2026)

Wunsch (#197): Gleis der Höhlenbahn mit Mindesthalbmesser etwa 3 Feldern, begründet weniger, nie unter 2, über alle Seeds (auch die 43 von 888 mit 0,34 aus Aufgabe D2); Bahnsteige, Bucht mit Einschnitt und Tunnelportal, Tür und Gang dürfen rücken oder sich drehen.

**Stand: rund** in allen 888 Welten mit Gleis über Seeds 1–900 (engster Halbmesser 2,42, vorher 0,34). Zweig `feat/197-h-2`, auf `main` nach H1 (#201).

#### Was gebaut ist

- **Ecken als Viertelkreise** (`cornerLine`, neues Modul `src/lib/games/bend-corner.ts`): Die Treppe der Trassen-Suche wird nicht mehr über viele Felder geglättet (`bendLine`), sondern jede Ecke wird ein Kreisbogen, die Geraden dazwischen bleiben gerade. Jede Ecke so weit, wie die Geraden zu ihren Nachbarn es zulassen (bis zur nächsten Ecke die halbe Gerade, `CORNER_RADII` 6 bis 2,25), wo Felder unter Bogen oder Schwellen nicht frei sind, Schritt für Schritt enger (je Durchgang höchstens ein Schritt je Ecke; vorher übersprang die erste Fassung 3, wenn zwei Stellen klemmten). Nie über die nächste Stufe hinaus (`levelRoom` in `mitwachsen-rail-bend.ts`, ein halbes Feld Abstand `LEVEL_GAP`: Sonst lag eine Rampe schräg unter dem Zug, in Seed 1 fuhr der Wagen 0,16 Felder unter dem Boden). Genau gerade bleiben das Gleis an beiden Bahnsteigen, die feste Strecke vor der Tür (Bucht, Einschnitt, Portal und die drei Felder davor) und Tür und Gang; in der Grotte auch das Feld vor dem Bahnsteig. Biegt eine Trasse auf einem dieser Felder ab (etwa am letzten Feld des Gangs), gilt sie nicht (`cornerLine` liefert nichts statt eines Knicks), die nächste wird versucht.
- **Trasse mit Platz für den Bogen** (`TraceRules.round`, `mitwachsen-trace.ts`): An jeder Ecke sind die drei Felder innen frei und so hoch wie das Gleis (`INNER`; ein Viertelkreis von 2 bis 3 Feldern läuft samt Schwellen nur über sie und die Treppe, nachgerechnet im Test); keine Stufe in einer Ecke, keine in den drei Feldern danach, vier ebene Felder davor (`LEVEL`). Zuerst mit 5 Feldern Gerade zwischen zwei Ecken (die Ecken 6 auseinander: zwei Bögen von 3), sonst mit 4 wie bisher. Vom Bahnsteig erst 3 Felder gerade, auf die feste Strecke vor der Tür mindestens 3 Felder gerade zu (`Leg.arrive`).
- **Fußweg um die Ausfahrt** (`exitOf` in `mitwachsen-line.ts`): Der Fußweg vom Bett zur Torplatte meidet auch die Felder vor dem Ende des Gleises an Bahnhof Bär (4 geradeaus, 2 zu beiden Seiten). Vorher führte er oft dicht um das Ende des Bahnsteigs, das Gleis musste gleich dort rechtwinklig abbiegen; das war die häufigste Ursache der 0,34.
- **Platz vor der Bucht** (`approachOf`): Neben den 6 Feldern, auf denen das Gleis in die Spur der Bucht einbiegt, weichen Bäume, Büsche und Felsen (3 Felder zu beiden Seiten; nie Tor, Turm, Tafel, Plattform, Torplatte, Klangstein, Hecke des Rands). Seed 794 hatte dort einen Busch, der Bogen der letzten Ecke passte nicht.
- **Grotte** (Paket der Höhlenwelt): Bahnhof Fledermaus und Toks Platz liegen ein Feld weiter außen und ein Feld weiter hinten (`GROTTE.station` `side` 5 → 6, `out` 10 → 11; `GROTTE.shed` `side` 9 → 10, `out` 11 → 12; der Siebenschläfer zieht mit, [9, 13] → [10, 14]). So liegt die Spur hinter dem Bahnsteig 6 Felder neben der Spur u +2 aus dem Gang, das Gleis schwingt in zwei Bögen von je 3 Feldern hinüber, 2 Felder an der letzten Kristall-Lampe vorbei; die Spur, die die Grotte für das Gleis frei hält (`corridorAt`), umfasst diesen Schwung (`swingOff`, 1,5 Felder zu beiden Seiten der Mittellinie). Vom Höhlenbett bleibt der Bahnhof 12 bis 16 Schritte. In der Grotte sucht die Trasse zuerst rund mit 3, dann 2 Feldern gerader Einfahrt vor dem Bahnsteig.
- **Bahnhof Bär bleibt 12 bis 16 Schritte vom Bett** (`raisedSteps`): Nach dem runden Legen zählt das Paket die Schritte noch einmal, mit dem Bahnsteig eine Stufe über dem Gleis wie gebaut; ein Einschnitt mit seinem Rand rückte in Seed 3 so dicht an den Bahnhof, dass es 17 wurden. Dann gilt der Platz nicht, alles kommt zurück, der nächste wird versucht (über Seeds 1–900 in Seed 3 und 306).
- **Alles Bisherige bleibt dahinter:** Passt rund nichts, legt das Paket wie vorher (weiter Bogen, dann enger, zuletzt `tidy`), so verliert keine Welt ihr Gleis. Über Seeds 1–900 und 42 feste Seeds aus dem ganzen 32-Bit-Bereich, den das Spiel vergibt (`wideSeeds` in `test-worlds.ts`), braucht das keine Welt; die Seed-Tests prüfen es (`lastLay`: ob das zuletzt gelegte Gleis rund liegt). Der alte Weg bleibt nur, damit eine Welt, die doch einmal hindurchfällt, ihr Gleis behält.
- Ausgelagert: Raster der Suche (`gridAround`, `joined`) nach `mitwachsen-line-grid.ts` (ESLint: höchstens 400 Zeilen je Datei).

#### Gemessen (Seeds 1–900, Grotte und Bahn ganz gebaut, im Container)

| | vorher (`feat/197-h-1`) | nachher |
| --- | --- | --- |
| Welten mit Gleis | 888 (ohne: 33, 360, 365, 367, 394, 446, 483, 518, 695, 771, 822, 898) | dieselben 888 |
| engster Halbmesser | 0,34 (Seed 35) | 2,42 (Seed 94), 2,43 (Seed 571) |
| unter 2 | 888 von 888 | 0 |
| unter 2,7 | 888 | 2 (94, 571) |
| Median | 0,98 | 2,86 |
| Lichtung: am engsten / Median | 0,34 / 1,01 | 2,81 / 2,87 |
| Grotte: am engsten / Median | 0,35 / 0,99 | 2,42 / 2,88 |
| Felder bis zum Prellbock / in der Grotte (Median) | 89 / 52 | 90 / 54 (je Welt −26 bis +28, im Mittel +0,8 bzw. +1,3) |
| 42 Seeds aus dem 32-Bit-Bereich (`wideSeeds`) | – | alle mit Gleis, alle rund gelegt, engster 2,81 |
| Welt bauen, Median / p90 / Höchstwert (ms) | 325 / 524 / 3055 | 323 / 412 / 2644 |

Ein Viertelkreis von 3 Feldern misst `tightest` (je 0,4 Felder aus den Punkten der Mittellinie je Achtel Feld) mit 2,79 bis 2,9; darum liegen fast alle Welten knapp unter `ROUND` 3. In Seed 94 und 571 liegen in der Grotte zwei Ecken nur 5 Felder auseinander (Bögen von 2,5). Die 43 Seeds mit 0,34 aus D2 sind alle ab 2,79. Die Zeiten liefen neben einem anderen Agenten im Container; vorher und nachher gleich gegen gleich nur ungefähr (die Suche ist eher schneller: Rund passt meist beim ersten Platz, vorher folgten oft weitere Versuche).

Der Guard führt das Gleis nicht mehr in `NOT_ROUND_YET` (Grenze 0,84), sondern in `NARROW` (begründet `ROUND_NARROW`): Viertelkreise von 3 Feldern, die `tightest` mit 2,79 bis 2,9 misst, und in der Grotte Bögen von 2,5, wo zwei Ecken 5 Felder auseinander liegen (Seeds 94, 571). Damit das Gleis nicht unbemerkt Richtung 2 rutscht, verlangen die Seed-Tests mindestens 2,18 (2,42 − 10 %).

#### Fahren

Der Bogen ist im Mittel kaum länger, der Zug bremst seltener (keine Ecken unter 2 mehr). Die Prüfung „nie schneller als das Tempo“ (`pace` in `mitwachsen-line.test.ts`) verglich die Summe von `seen` mit dem ganzen Bogen; die Strecke beginnt und endet aber `SEAT` Felder vor den Enden des Gleises, bis dahin glich das Bremsen in den engen Ecken den Rest aus. Jetzt je Feld gegen das Stück des Bogens unter der Strecke (Seeds 186, 571, 2026 scheiterten nur daran). Glitzi und die Regeln der Fahrten (#175, #187: Entscheidung A, Guard 0,12, Einfahrt) bleiben; der Guard prüft die Fahrt weiter Bild für Bild.

#### Töne

Keine neuen: H2 legt nur Gleis, Grotte und Gelände anders.

#### Tests

`bend-corner.test.ts` (Wegpunkte, weite Bögen, zwei Bögen von 3 bei 6 Feldern Abstand, je Durchgang ein Schritt, nie unter dem letzten, keine Linie mit einer Ecke auf einem festen Feld, `cap`), `mitwachsen-trace.test.ts` (Viertelkreis von 2 bis 3 nur über Treppe und `INNER`, keine Ecke neben einem zu Feld innen, Ecken 6 auseinander, ebene Felder um die Ecken, `Leg.arrive`), `mitwachsen-line-seeds-1` bis `-3` (über Seeds 1–900 und 42 `wideSeeds` im tiefen Lauf kein Bogen unter 2,18, vorher 0,3, und jedes Gleis rund gelegt; Seeds 94 und 571 in jedem Lauf), `mitwachsen-grotte.test.ts` (die frei gehaltene Spur umfasst beide Bögen, die letzte Lampe bleibt draußen), Guard (`NARROW.hoehle`). Neu gesetzt mit Begründung: Abdrücke der Welten des Kindes in `mitwachsen-wald-live`, `-lava-live`, `-wolken-live` (alte Werte im Kommentar), die Prüfung des Tempos (oben), Seed 17 in `STONE_ASIDE` (`mitwachsen-line.test.ts`: Bahnhof Bär liegt für das runde Gleis anders, am Kopf liegen Gleis, Plattform und Hügel, der Klangstein steht am nächsten Feld, das passt, neben der Mitte; die Regel in `bearStone` gilt weiter).

#### Alte Spielstände

Gleis, Bahnhof Bär, Bahnhof Fledermaus, Toks Platz und die Felder ringsum entstehen aus Seed und Ausbau; ein alter Stand lädt und sieht das Gleis rund gelegt, Bahnhof Fledermaus ein Feld weiter. Gespeichert ist davon nichts (Tok und die Fahrt nur als Stufe), es gibt keine Übergabe.

### Aufgabe H3: Gleis der Grubenbahn rund (18.12.2026)

Wunsch (#197): Gleis der Grubenbahn mit Mindesthalbmesser etwa 3 Feldern, begründet weniger, nie unter 2, über alle Seeds; der Glitzergang wird dort breiter, wo das Gleis abbiegt; Klingeltore, Halt und Lichter arbeiten weiter (dazu, wenn es sich ergibt, die 6 von 300 Seeds mit zwei Klingeltoren an einem Ende). Danach steht keine Spur mehr in `NOT_ROUND_YET`.

**Stand: rund** in allen 900 Welten über Seeds 1–900 (engster Halbmesser 2,37, vorher unter 1 in fast jeder Welt) und in den 42 `wideSeeds`; je Ende genau ein Klingeltor in jeder Welt. Zweig `feat/197-h-3`, auf `main` nach H2 (#206).

#### Was gebaut ist

- **Schräge Geraden und Bögen** (`slantLine`, neues Modul `src/lib/games/bend-slant.ts`): Die Runde folgt der gewellten Wand der Grotte; ihre Treppe hat neben den wenigen echten Ecken viele Stufen von einem Feld. `cornerLine` (H2) machte aus jeder Stufe eine Ecke, `bendLine` glättet über viele Felder und zieht Kehren zusammen, die schmaler sind als sein Fenster (die Kehre von 4,5 Feldern am hinteren Ende wurde ein Bogen von 0,5, ohne Hindernis). Jetzt werden die Stufen schräge Geraden (Wegpunkte nach Douglas-Peucker, höchstens `SLANT_TOL` 0,75 Felder neben den Mitten der Felder), jeder Wegpunkt wird so weit gerundet, wie die Geraden zu den Nachbarn es zulassen (`roundPath` teilt sie; `laidRadii` rechnet nach, wie eng er wirklich wird). Liegen zwei Knicke zu nah beieinander (eine Stufe zurück), fällt einer weg, wenn die Linie dann höchstens `DROP_TOL` 1,5 Felder neben den Feldern bleibt. Wo Felder unter Bogen oder Schwellen nicht passen, wird der nächste Bogen Schritt für Schritt enger (`SLANT_RADII` 8 bis 2). Versucht wird erst mit 3 Feldern als Untergrenze, dann 2,5, zuletzt 2 (`SLANT_FLOORS`). Feste Stücke bleiben genau auf ihren Feldern.
- **Plan der Schleife** (`worlds/hoehle/mitwachsen-lane.ts`, Paket der Höhle): Der offene Hinweg liegt 7,5 statt 6 Felder innerhalb des Rands (`GROTTE.grube.leg`; 6 Felder vom Gang wie die Kehre breit sein muss, `TURN_WIDTH`, und weit genug vom Zaun, dass das Gleis schräg über die Stufen laufen kann). Die letzten 8 Reihen vor der Kehre laufen gerade (`LEG_STRAIGHT`, so weit innen wie die engste davon und mindestens 6 Felder vom Gang). Der Gang beginnt 4 Felder vor der Kehre auf diesem geraden Stück (`GATE_BACK`): Das Klingeltor am Eingang steht auf einer Geraden, die Kehre liegt im Gang. Die Grotte plant den Bogen, wie das Paket der Grubenbahn ihn legt (`PLAN_LAY`: derselbe Sitz, dieselben festen Felder des Halts, gerade durch die Tore; der Guard prüft, dass die Zahlen zu `SEAT` und `HALT_EASE` passen), und hält um ihn Platz: auf der offenen Strecke alle Felder bis 1,5 Felder von ihm (`reach`, als `room` markiert), im Gang alle bis 1,3 Felder als Nachbarn des Gangs (`PLAN_REACH`). So ist der **Glitzergang dort breiter, wo das Gleis abbiegt**, und der Zaun steht gleich neben seinen Nachbarn (wo der Gang gerade läuft wie bisher zwei Felder vom Gang).
- **Gleis** (`layBent` in `worlds/grube/mitwachsen-funkel.ts`, `bendLoop` in `mitwachsen-grube-bend.ts`): `slantLine` zuerst, mit allen Prüfungen wie bisher (Felder frei und gleich hoch, Schienen nie über Zaun, Fels oder Pfosten, je Ende nur ein Feld der Schranke); das Glätten von D3 bleibt dahinter, gebraucht in keiner Welt über Seeds 1–900. Am Halt stehen Lok, Sitz und hinterer Wagen weiter auf festen Feldern; der Bogen darf je drei Felder vor den Enden des Halts beginnen (`HALT_EASE` 2 → 3), so passt die Ecke am Ende des Halts als Bogen von 3 Feldern. Das Gleis läuft genau durch die Mitte jedes Klingeltors und der Felder davor und danach (`pinned`): Es quert die Schranke gerade, je Ende genau ein Feld, Schienen und Schwellen bleiben von den Pfosten weg. `GATE_TIGHT` ist jetzt `ROUND_NARROW` (greift in keiner Welt).
- **Pilzgarten** (`scatter` in `mitwachsen-grotte.ts`): Die Deko-Pilze am Rand des Pilzgartens stehen nie auf der Schleife; liegt die Schleife gespiegelt (u−), reicht der Hinweg in einigen Seeds bis an diesen Rand.
- **Wasserfall, Wandkristalle, Lichter:** wie bisher aus dem Gang (`gangOf`); der Gang ist länger (Kehre und die 4 Felder davor), im Mittel mit etwas mehr Wandkristallen (Tabelle unten).

#### Gemessen (Grotte und Grubenbahn, Gang gegraben, im Container; vorher über Seeds 1–300, nachher über 1–900)

| | vorher (`main` nach H2) | nachher |
| --- | --- | --- |
| engster Halbmesser | 0,78 (Seeds 3, 136, 141, 194, 230, 251) | 2,37 (Seed 213) |
| unter 1 | 297 von 300 | 0 |
| unter 2 | 300 von 300 | 0 von 900 |
| unter 2,5 | 300 von 300 | 4 von 900 (213, 313, 887, 892) |
| Median | 0,96 | 2,85 |
| 42 Seeds aus dem 32-Bit-Bereich (`wideSeeds`) | – | ab 2,52 |
| zwei Klingeltore an einem Ende | 6 von 300 (82, 142, 173, 195, 221, 284) | 0 von 900 |
| eine Runde (Seeds 1–30, Takte zu 100 ms) | 310–336 (31–34 s) | 228–266 (23–27 s) |
| Drehung je Bild (Seeds 1–30, Guard 0,12) | höchstens 0,107 | höchstens 0,095 |
| Welt bauen, Seeds 1–300, Median / p90 (ms) | 219 / 305 | 207 / 286 |
| Glitzergang zwischen den Toren / Wandkristalle (Seeds 1–40, im Mittel) | 75 Felder / 19,2 | 86 Felder / 20,1 (weniger in 4 von 40, mindestens 17) |

Wo die 0,78 bis 1 lagen: am Ende des Halts (der feste Teil reichte bis zwei Felder vor die Ecke), in der Kehre am hinteren Ende (4,5 Felder breit) und wo der Gang die Wand verlässt und zum Halt läuft; dazu überall Haken, wo Stufen der Wand neben dem Zaun lagen. Ein Viertelkreis von 3 Feldern misst `tightest` mit 2,79 bis 2,9; darum liegen fast alle knapp unter `ROUND`. Unter 2,5 nur, wo die Kehre am schmalen Ende der Grotte schräg zur Wand liegt oder zwei Ecken am Ende des Gangs nah beieinander. Die Welt baut sich gleich schnell (Seed 861 braucht wie vorher gut 2 s, das liegt nicht an der Grubenbahn).

Der Guard führt die Grubenbahn in `NARROW` (begründet `ROUND_NARROW`, Viertelkreise von 3 Feldern), die Liste `NOT_ROUND_YET` gibt es nicht mehr: Alle vier Spuren aus #197 sind rund, keine Spur darf unter `ROUND_NARROW`. Damit das Gleis nicht unbemerkt enger wird, verlangt `mitwachsen-grube-round.test.ts` mindestens 2,13 (2,37 − 10 %).

#### Fahren

Funkel fährt weiter auf dem gemeinsamen Bogen-Modul, ohne feste Dauer, oben so schnell wie Zug und Schlitten (8 Felder je s, je Bild höchstens 0,43 Felder wie vorher). Weil es die engen Ecken nicht mehr gibt, bremst es kaum noch: Eine Runde dauert etwa 24 s statt 32 s. Die Regeln der Fahrten (#175, #187: Entscheidung A, Guard 0,12, Einfahrt) bleiben; der Guard und `mitwachsen-funkel.test.ts` prüfen die Fahrt Bild für Bild.

#### Töne

Keine neuen: H3 legt nur Gleis und Grotte anders. Die Töne der Tore beim Durchfahren hängen am Fortschritt der Fahrt und kommen wie vorher je Tor einmal.

#### Tests

`bend-slant.test.ts` (Wegpunkte einer Schräge, feste Stücke, `laidRadii` wie `roundPath`, Stufen ohne Haken, eine Stufe zurück fällt weg, Kehre 6 breit zwei Bögen von 3, 4 breit von 2, 2 breit keine Linie, fest bleibt fest, Schritt für Schritt enger, Anfang und Ende), `mitwachsen-lane.test.ts` (Hinweg 7,5, Zaun neben den Nachbarn und nie auf dem Platz des Gleises, Kehre mindestens 6 breit, Tor am Eingang auf dem geraden Hinweg, der geplante Bogen nie unter 2,5 und ganz auf dem, was frei bleibt; mit dem echten Rand der Grotte über Seeds 1–900 und `wideSeeds`, beide Seiten, im tiefen Lauf nie unter 2: gemessen ab 2,49, nur Seed 334 auf der Seite, die das Spiel dort nicht nimmt, 2,00), `mitwachsen-grube-round.test.ts` (kein Bogen unter 2,13, je Ende genau ein Klingeltor, gerade durch seine Mitte; in jedem Lauf die engsten Seeds 213, 892, 887, 313, im tiefen Lauf Seeds 1–60), Guard (`NARROW.grube`, ohne `NOT_ROUND_YET`, Plan und Paket mit denselben Zahlen). Neu gesetzt mit Begründung: Abdrücke der Welten des Kindes in `mitwachsen-wald-live`, `-lava-live`, `-wolken-live` und eine Kachel der Grotte in `mitwachsen-terrain-hash` (alte Werte im Kommentar), der Test der Klingeltore in `mitwachsen-gang.test.ts` (keine Welt mehr mit zwei Toren an einem Ende), das mitwachsende Gleis in `mitwachsen-dig.test.ts` (ein Stück liegt bis zu zwei Felder neben seinem Feld der geplanten Treppe, das Gleis läuft schräg und in Bögen).

#### Alte Spielstände

Gleis, Gang, Zaun und die Felder ringsum entstehen aus Seed und Stufe der Grubenbahn; ein alter Stand lädt und sieht das Gleis rund, den Gang an der Kehre breiter und vor dem Graben dort mehr Fels. Gespeichert ist davon nichts (Funkel nur als Stufe, Runden nicht), es gibt keine Übergabe. Weil der Hinweg weiter innen liegt, rücken in manchen Grotten Dinge und Wohnplätze ein wenig (Wohnorte neu gewürfelt, gespeicherte Tiere bleiben, wo sie sind).

#### Offen

- Am Gerät ansehen: das Gleis in 2D und 3D an der Kehre und am breiteren Gang (glimmen die Wandkristalle dort, wo der Gang breiter ist, noch nah genug am Gleis?), der Gang vor dem Graben (mehr Fels an der Kehre).

## #199: Wackelige Browser-Tests aus der Pipeline

### Aufgabe I1: Ursachen finden und beheben (19.12.2026)

Wunsch (#199): Für die wackeligen Browser-Tests aus `scripts/flaky-summary.ts` (84 Meldungen in 294 Läufen vom 5. bis 15.12.2026, am häufigsten Feuerwesen, Seilzug, Traktor ins Waldbett, Rand der Wald-Welt, Glitzi aus der Grotte) je Test die Ursache finden und beheben, im Spiel oder im Test; keine längere Frist, kein gestrichener Test, keine Wiederholung als Behebung.

**Stand:** Alle fünf häufigen und die seltene „Gute Nacht, Bahn“ hatten eine Ursache am Seed, keine an der Last: Jeder Spiel-Test öffnet eine Welt mit zufälligem Seed (32 Bit), und in manchen Welten traf seine Annahme nicht zu. Die Seeds stehen im Block `DIAGNOSE` der roten Läufe; mit ihnen ließ sich jeder Fehler lokal nachstellen (`MW_SEED=<seed>`, unten). Zweig `feat/199-i-1`, auf `feat/197-h-3`.

#### Vorgehen

- Die Logs der Browser-Jobs aller 46 Läufe aus dem Issue über die GitHub-API geholt, je Fehler Zeile, Meldung und Seed aus `DIAGNOSE`.
- Je Test mit den Seeds der roten Läufe nachgestellt: rot mit jedem dieser Seeds, auch wiederholt, grün mit Seed 1. Damit war jeder Fehler eine feste Eigenschaft der Welt, nicht der Zeit; die Test-Uhr (#77) und das Warten auf Pakete (#68) hielten.
- Nach der Behebung jeder Test mit `--repeat-each` und zufälligen Seeds, 2 Worker, 2D und 3D (Tabelle unten).

#### Ursachen und Behebung

| Test (`e2e/smoke.spec.ts`) | Ursache (Seed) | Behebung |
| --- | --- | --- |
| „die acht Feuerwesen der Lava-Welt …“ | Der Test suchte die Glutpfütze an ihrer Größe (höchstens 4 Lava in 5 × 5) im Quadrat 17 × 17 um das Bett und lief in etwa jeder zehnten Welt zuerst an einen einzelnen Zipfel Lava am Rand des Quadrats (1137465666: Zipfel bei Bett + (−7, −7)) | Test: die Felder der Pfütze aus `LAVA.yard.puddle`, wie die Regel (`puddleIn`) |
| „Seilzug hinauf auf die Krone …“ | Seit der Baumrutsche (#168 C4) liegt ihr Startbrett vor dem Randfeld rechts des Stamms; je nach Lage des Riesenbaums nach Süden. Der Test lief stets nach Süden und saß dort auf der Matte statt am Rand (1073509166) | Test: läuft in die erste Richtung (Süden, Westen, Osten) ohne Feld der Rutsche |
| „Traktor fährt vom Bett über die Baumscheibe ins Waldbett“ | **Im Spiel:** In 15 von 600 gestreuten Welten fand der Traktor keine Strecke, kein Pendel und keine Fahrt der Öffnung, die Wald-Welt ging dort nie auf (unten). Dazu im Test: kein freier Platz neben dem Anhänger, wenn dort Blumen oder Pilze standen (2756371828) | Spiel: Hofplatz vor dem Tor im Spechtbaum, nächste Halte, zur Not über Schilf, andere Richtung am Höhlenbett; Test: flache Zierde zählt als frei (auch „Traktor fährt vom Waldbett auf die Lichtung“) |
| „Rand der Wald-Welt sichtbar und freundlich“ | Farben aus 3 × 3 Bildpunkten: Boden und Weg tragen eine Körnung aus Blöcken, die Probe traf je nach Lage einen dunklen oder hellen Block (am selben Boden bis Faktor 2, 4173643826); oder ein Tier stand auf dem Weg (2997750276); der Weg wurde mit dem Boden am Dickicht verglichen, der anderswo in anderem Licht lag (3705412249). Vor der Behebung lokal 19 von 100 rot | Test: ohne Tiere; Boden und Weg über ein Quadrat von 0,4 Feldern gemittelt (die Tanne weiter 3 × 3); der Weg gegen den Boden hinter ihm, ohne Sonnenfleck |
| „Glitzi fliegt aus der Grotte bis zum Wolkenbett“ | Posen nur je 2 s: Flog er lange fast längs einer Achse, lag keine schräg zwischen den Feldern; und die Grenze von 32 s: Flüge über 260 Felder dauern 36 s (2839841109, Glitzis Tempo ist Frage in #189) | Test: jedes Bild zählt (`rideFrames`, in 3D nur jedes 20. an WebGL); Grenze aus der Luftlinie der Betten (ein Feld je 0,2 s, dazu 20 s), sie fängt nur einen Flug, der nicht ankommt |
| „Gute Nacht, Bahn per Entwickler-Schalter …“ (selten) | In etwa 1 von 75 Welten hat Bahnhof Bär keinen Platz, dort gibt es keinen Zug (2502938831; bekannt, Entscheidung des Vaters offen in `docs/todo.md`) | Test: feste Welt (Seed 1), wie „Gleis der Höhlenbahn per Entwickler-Schalter“ |

`openGame` (e2e/helpers.ts) nimmt einen festen Seed (`seed`), und `MW_SEED=<seed>` setzt ihn für jeden Test ohne eigenen: So stellt man einen roten Lauf mit dem Seed aus `DIAGNOSE` nach.

#### Traktor in jeder Welt (Spiel)

Gezählt über 600 gestreute Seeds (`wideSeeds`, alle Pakete samt Wolken-, Lava- und Wald-Welt, wie der Entwickler-Schalter): Pendel (`traktorRoute`) und Fahrt der Öffnung von jedem Bett (`torRoute`).

| | `main` (4639df8) | nachher |
| --- | --- | --- |
| ohne Pendel (keine Öffnung, kein Pendel) | 12 von 600 | 0 von 1200 |
| ohne Fahrt der Öffnung von jedem Bett | 15 von 600 | 1 von 1200 (3714646503, nur vom Höhlenbett) |

Die Ursachen, je eine Welt davon in `worlds/wald/mitwachsen-traktor-seeds.test.ts`:

- **Teich, Baum, Hügel oder Fels vor dem Tor im Spechtbaum** (die meisten): Die Bucht vor einem Tor ist neben der Platte nur bis zu deren Reihe frei. Lag in Reihe 3 neben der Platte ein Teich, ging seine Spur durchs Tor nicht (1401181143); lag ein Teich vor der Bucht, war der Platz vor dem Tor eine Insel (3428989595); gleich hinter der Spur ein Haken im Bogen (2275400533); Fels des Rands im Platz, der Weg zur Baumscheibe führte nur durch den Gang (895800839). **Hofplatz** (`clearTraktorLane` in `mitwachsen-apron.ts`, wie die Gasse des Schlittens vor dem Eistor): 8 Reihen tief und quer bis 4 Felder zu beiden Seiten der Mitte werden Teich, Hindernis, hohe Zierde, Hügel und Fels des Rands ebenes Gras der Lichtung; Blumen, Farn, Pilze und ebenes Gras bleiben.
- **Halt auf der Lichtung eingeschlossen** (204429183, zwischen Portal, Teich und See; er hätte vor dem Halt wenden müssen): `build` versucht die nächsten Plätze nach derselben Regel (`stopTries`, bis 6). `traktorStop` ist der Halt der Strecke.
- **Hinaus nur durchs Schilf** (3698163125): zur Not darf das Pendel über Schilf wie die Fahrt der Öffnung (`reedRoad`).
- **Sackgasse am Höhlenbett** (691371656): Das gerade Stück am Platz neben dem Bett führte in einen engen Gang; zurück ging es nur über das Stück selbst. Die Fahrt der Öffnung versucht die anderen Richtungen (`stubsOf`).

Jeder dieser Wege greift nur, wo der erste Versuch scheitert: Welten, in denen der Traktor schon fuhr, behalten Halt und Strecke, bis auf den Hofplatz (der ändert die Lichtung vor dem Tor in jeder Welt; die Abdrücke in `mitwachsen-wald-live`, `-lava-live`, `-wolken-live` sind darum bewusst neu gesetzt, je mit Grund und altem Wert). In Seed 1 laufen die Tiere der Lichtung damit anders; im Test „Mit dem Ballon zum Tor“ sitzt nach dem Bett eis eine Schildkröte auf dem letzten Feld vor der Torplatte neben der Figur (ein Tier bleibt stehen und schaut die Figur an, solange sie daneben steht), Pünktchen wartet auf der freien Platte davor. Das löst sich im Spiel von selbst: Steigt die Figur auf die Torplatte, setzt er sich auf das nächste freie Feld der Reihe (`sit` in `mitwachsen-glut.ts`), die Kaskade erkaltet, das Tor geht auf. Der Test lässt die Tiere darum im Spiel und prüft genau das (Pünktchen auf Feld 0 oder auf der nächsten freien Platte davor, dann das Tor offen; dass der Fall vorkommt, prüft er mit).

#### Gemessen (lokal, 2 Worker, zufällige Seeds je Lauf)

| Test | vorher | nachher |
| --- | --- | --- |
| Feuerwesen | rot mit jedem der 7 geprüften Seeds aus der Pipeline | 100 von 100 (2D), 10 von 10 (3D) |
| Seilzug | rot mit jedem der 7 geprüften Seeds aus der Pipeline | 60 von 60 (2D), 10 von 10 (3D) |
| Traktor vom Bett / vom Waldbett | rot mit allen 7 geprüften Seeds aus der Pipeline (vom Bett) | je 50 von 50 (2D), 10 von 10 (3D, vom Bett) |
| Rand der Wald-Welt | 19 von 100 rot (2D) | 100 von 100 (2D), 10 von 10 (3D) |
| Glitzi aus der Grotte | 2839841109 rot | 60 von 60 (2D), 10 von 10 (3D) |
| Gute Nacht, Bahn | 2502938831 rot | 10 von 10 |

Seltene aus dem Issue, mit zufälligen Seeds wiederholt und grün: „Orte der Wald-Welt antworten“, „Schlitten – ein gehaltener Pfeil …“, „Krustensaum der Lava-Welt“, „Block-Lava“, „Welt wolken wird gezeichnet“, „Glitzerblase fliegt eine Runde“, „Wolkenhaufen …“, „Brückenschalter …“ (je 15 bis 20), „Drehung zur Torfront (3D)“ (10, dazu Seed 1392806833 aus der Pipeline), „neu laden von Hand“ (`pwa-update`, 10), „Funkel durch den Glitzergang“ (4; rot war er am 13.12. mit 30 s Testfrist, als eine Runde noch 34 bis 38 s dauerte, heute 3,5 s je Test). Die roten Seeds von „Orte der Wald-Welt“ (4085335521) und „Schlitten“ (414663519) sind heute grün: Die Welten haben sich seitdem verändert (#188, #197).

Laufzeit: Der Grotten-Flug spielt jetzt jedes Bild ab; in 3D gleich schnell wie vorher (Seed 1: 4,9 s vorher, 4,8 s nachher), weil nur jedes 20. Bild an WebGL geht. `mitwachsen-traktor-seeds.test.ts` braucht 14 s (7 ganze Welten).

#### Töne, Fahrten, alte Spielstände

Keine neuen Töne. Die Regeln der Fahrten (#175, #187: Entscheidung A, Guard 0,12, Einfahrt) bleiben; neue oder geänderte Strecken des Traktors laufen über dasselbe Bogen-Modul und dieselbe Glättung. Der Guard (`mitwachsen-bogen-guard.test.ts`) fährt sie in jeder der sieben Welten aus `TRAKTOR_SEEDS` (test-worlds.ts, dieselben wie in `mitwachsen-traktor-seeds.test.ts`) Bild für Bild ab: Pendel hin und heim, Fahrt der Öffnung von jedem Bett samt Halt auf der Baumscheibe, mit denselben Grenzen wie in jeder anderen Welt (Halbmesser, Drehung und Sprung je Bild, Einfahrt). Das fand einen Fehler: Das Pendel über Schilf (3698163125) hat auf der Lichtung eine Treppe enger Bögen (Halbmesser um 0,4) und drehte sich dort je Bild bis 0,26, mehr als doppelt so viel wie erlaubt; `paced` und das gewöhnliche Langsamer (`SLOW`) reichen dort nicht. Jetzt stimmt das Pendel, wo es sich hin oder heim je Bild mehr als `TURN` drehen würde, das Tempo an den engen Stellen Bild für Bild nach wie die Fahrt der Öffnung (`settleBoth` in `src/lib/games/bend-settle.ts`, `settleSlow` für beide Richtungen); wo es schon sanft genug fährt (jede Welt der Guard-Seeds), bleibt alles, wie es war. Der Hofplatz hat einen eigenen Test (`mitwachsen-apron-traktor.test.ts`: was frei wird und was bleibt, die Lichtung mit und ohne Paket der Wald-Welt gleich, der Felsring um den Platz bleibt zu).

Grotten-Flug: Der Test zählt jedes Bild in der Luft und verlangt, dass mindestens 10 % davon schräg zwischen den Feldern liegen (`OFF_GRID`), nicht nur ein einzelnes Bild. Gemessen über 203 Welten (Seeds 1–40, 160 gestreute, die Seeds aus #72 und #199) mindestens 20 % (3894350619), in fast allen über die Hälfte. Spielstände laden wie vorher: Der Hofplatz entsteht aus dem Seed, gespeichert ist davon nichts; in einer Welt, in der der Traktor fehlte, steht er jetzt an seinen Halten.

#### Offen

- Seed 3714646503 (1 von 1200): keine Fahrt der Öffnung vom Höhlenbett. Vor dem Höhlentor liegt neben der Platte in Reihe 3 ein Teich (wie früher vor dem Tor im Spechtbaum), und über eine fremde Torplatte fährt er nie. Von jedem anderen Bett geht es; schläft das Kind dort im Höhlenbett ein, kommt morgens kein Traktor. Vorschlag: die Bucht vor jedem Tor neben der Platte bis Reihe 3 frei halten (ändert die Lichtung vor allen Toren) oder die eigene Torplatte der Welt des Betts befahrbar machen; nicht Teil der wackeligen Tests.
- In etwa 1 von 75 Welten keine Höhlenbahn (Bahnhof Bär ohne Platz), bekannt, wartet auf den Vater.
- Der Hänger „30 s auf die Spielfläche“ aus #68 kam in diesen Läufen nicht vor und ist weiter nicht nachgestellt.

## #210: Zug fährt Stück für Stück ein, Schatten passen nicht

### Aufgabe J1: Zug fährt gleichmäßig in den Bahnhof ein (19.12.2026)

Beobachtung des Vaters (#210, live nach #191, #206, #209): Der Zug von der Lichtung in die Höhle wird am Ende langsam und fährt Stück für Stück in Bahnhof Fledermaus ein, obwohl #191 (#187 E1) das beheben sollte und der Guard die Einfahrt (`Motion.arrive`) grün meldete. Zweig `feat/210-j-1`.

#### Nachgestellt im echten Spiel

Playwright gegen den Build, **in Echtzeit** (keine Test-Uhr: `setInterval` und `requestAnimationFrame` der Seite, 60 Hz), `?entwickler=bahn` (Ausbau 2), je Bild die Lage des mittleren Wagens, wie die Seite ihn zeichnet (`rides`), dazu Phase und Fortschritt der Fahrt. 2D und 3D (Software-WebGL), Hinweg in Bahnhof Fledermaus und Rückweg in Bahnhof Bär, Seeds 1–9; mit `&fest=1` (volle Höhlen-Leiste) Seeds 1–3; ein Lauf in 3D mit vierfach gedrosselter CPU (wie ein Tablet).

| Lauf (vor J1) | Halte vor einem Tier | Stillstand mitten in der Fahrt | unter halbem Tempo am Ende |
| --- | --- | --- | --- |
| Seed 1, 2D, hin | 1 (Pos. 104 von 137) | 0,98 s | 0,90 s |
| Seed 5, 2D, hin | 1 (Pos. 92 von 125) | 0,98 s | 1,00 s |
| Seed 5, 3D, hin | 1 (Pos. 92 von 125) | 0,98 s | 1,02 s |
| Seeds 2, 3, 4, 6, 7, 8, 9 hin; 1, 5, 7 zurück; 1–3 mit `&fest=1` | 0 | 0 | 0,9–1,5 s |

Am Halt: aus vollem Tempo (8 Felder je s) in einem bis zwei Bildern auf 0, 1 s stehen (`SHOO`), dann in zwei Bildern wieder auf 7,8 Felder je s. Das Tier war jedes Mal ein wildes Tier, das im Gang (Gegend `wild`, gut 30 Felder vor Bahnhof Fledermaus) auf einem Feld des Gleises erschienen war (`wildAnimals` legt sie nur nach Gegend und Höhe); mit mehreren Tieren am Gleis ist das Stück für Stück. Die Einfahrt selbst (ohne Tier) rollte in allen Läufen in 0,9–1,5 s aus.

Ein Ruck, den kein Modell sah: Das Bild glitt von Stand zu Stand geradlinig (`shownPos`), also je Takt mit festem Tempo, das sich an jedem Takt sprunghaft änderte. Beim sanften Ankommen fällt das Tempo je Takt um bis zu fast die Hälfte (`ramp` an den letzten Feldern): Das Bild bremste in Stufen. Gemessen im Guard je Bild (60 je s), größte Änderung des Wegs je Bild von Bild zu Bild: Zug 0,023, Schlitten 0,049, Glitzi 0,066 Felder.

Der Guard sah beides nicht: `framesOf` rechnet die Engine ohne Tiere nach und liest das Modell, nicht das Bild.

#### Ohne Tier: der Zug kroch am Ende, und ein Paket hielt das Bild an (zweite Runde nach dem Review)

Das Review fragte zu Recht: Die Halte vor Tieren gab es nur in 2 von 13 Einfahrten, der Vater sieht es „immer“. Darum die Einfahrten ohne Tier noch einmal in echter Zeit, je Bild Weg, Abstand der Bilder (`performance.now`) und lange Aufgaben (`PerformanceObserver` „longtask“), auf den letzten 30 Feldern vor Bahnhof Fledermaus und Bahnhof Bär, in 2D, 3D und 3D mit vierfach gedrosselter CPU; dazu ein CPU-Profil (`Profiler` über CDP) der Fahrt in Seed 2.

- **Kriechen am Ende, in jeder Einfahrt:** Das sanfte Ankommen (`ramp`) sank über die letzten 5 Felder wie `smoothstep` über den Weg. Nah am Ziel ist `smoothstep` flach: Das Tempo blieb lange fast bei `CRAWL` (1,2 Felder je s). Gemessen über alle 19 Läufe ohne Tier (Seeds 1–9 hin, 1, 2, 3, 5, 7 zurück, 2D, 3D, gedrosselt): 0,88–1,48 s langsamer als halb so schnell wie gewöhnlich, davon 0,63–0,89 s unter 2 Feldern je s; das letzte Feld allein 0,8 s, die letzten 5 Felder 1,6–2,0 s. Lange Bilder gab es dabei nicht (auf den letzten 30 Feldern höchstens 25 ms in 2D, 58 ms in 3D, 45 ms gedrosselt). Das ist das langsame Einfahren, das der Guard mit 60 Bildern (3 s) erlaubte.
- **Ein Paket mitten in der Fahrt:** In Seed 2 stand das Bild auf der Lichtung (Pos. 25 von 174) 650 ms still (3D 780 ms, gedrosselt 2,9 s). Das Profil zeigt: Das Paket der Eis-Welt kam an und wurde gleich eingebaut (`arrive` → `world.attach`, 464 von 500 ms), danach baute das erste Bild die Körper neu. Die Test-Uhr wartet vor jedem Takt auf Pakete (`clock.idle`) und konnte das nie sehen.

Behoben:

- **Gleichmäßig bremsen** (`RideRoute.even`, `arriveRamp` in src/lib/games/ramp.ts, auch vor dem Prellbock in `holdRamp` und in `paced`): Der Zug bremst über die letzten `ease` Felder wie mit fester Bremse, Tempo² sinkt mit dem Weg gleichmäßig bis `CRAWL`; je Takt fällt das Tempo gleich stark (0,078 des vollen Tempos), ohne Ruck und ohne Kriechen. Angefahren wird wie bisher. Nur der Zug: Global in `ramp` brachen 22 Tests anderer Fahrten, die ihr sanftes Landen und Aufsetzen festhalten (Glutballon landet mit Sprung in der Höhe 0,83 statt unter 0,64, Kran, Topfboot, Seilzug, Rutsche); dort wäre es eine sichtbare Änderung ohne Auftrag.
- **Kein Einbau mitten in der Fahrt** (`Packs.hold`, `riding`, `release` in mitwachsen-packs.ts, für jede Fahrt): Ein Paket, das ankommt, während die Figur fährt (Phasen `go`, `stop`, `arrive`), wartet, bis sie ausgestiegen ist. In `arrive` auch, denn das Bild rollt dann noch einen halben Takt nach: Erst nur `go`/`stop` verschob das lange Bild genau ans Ende der Einfahrt (655 ms bei Pos. 174, das Bild stand kurz vor dem Halt). Vor der Abfahrt (`seated`) nicht, dort schläft ein Fahrzeug vielleicht gerade bis zu diesem Paket.

#### Tiere am Gleis (erste Runde)

- **Tiere voraus hüpfen früh beiseite** (`clearAhead` in worlds/fahrt/mitwachsen-ride.ts, für alle Fahrzeuge): Jedes Tier auf der Strecke bis so weit, wie das Fahrzeug zum sanften Bremsen braucht (`lookOf`: die Felder, die frei sein müssen, dazu sein `ease` und ein Takt), hüpft gleich beiseite; das Fahrzeug fährt ohne Halt weiter. Nur eines, das nicht beiseite kann, lässt es sanft davor bremsen (`holdRamp` bis vor das Tier, `wallOf`), mit freundlichem Tuten halten und nach `SHOO` sanft wieder anfahren (`Ride.held`, über sein `ease`, sonst `STOP_EASE` 3 Felder). Nie hindurch. Ein Tier, das früh nicht beiseite konnte, sucht erst nach `SHOO` Takten wieder einen Platz (`stuck`, nicht gespeichert), sonst liefe die Suche (`freeNear`, bis 600 Felder) in jedem Takt. Früh beiseite zeigt nur das Bild, ohne Ton, bei jedem Fahrzeug (`RideEvent.early`, `heard` in mitwachsen-ride-view.ts; die Spielseite spielt nur, was `heard` sagt): Gondel, Topfboot, Kran und Spielorte tönen sonst beim Hüpfen, das hätte je Tier am Gleis geklungen.
- **Das Bild rollt auf einem glatten Bogen durch die Takte** (`shownPos` in src/lib/games/glide-clock.ts): Um die Mitte eines Takts (Bruchteil der glatten Uhr −0,5 … 0,5, `SMOOTH`) liegt der Fortschritt im Bild auf dem quadratischen B-Spline durch die Stände der letzten drei Takte. Er läuft durch die Mitten zwischen den Ständen, genau dort, wo die Uhr einen halben Takt hinterher steht (`BEHIND`), also ohne Versatz: Das Tempo im Bild ändert sich gleichmäßig, nie rückwärts, bei gleichem Tempo ist es die gerade Linie wie bisher. Weiter weg von der Mitte (ein später Takt) geradlinig mit derselben Steigung, also ohne Knick. Nur mit `frac` (ohne glatte Uhr) bleibt es wie bisher. Gemessen ist das ein kleiner Gewinn (Ruck ohne Tier im Guard 0,023 → 0,020); das Kriechen am Ende behob es nicht.

Der Halt unterwegs am Prellbock (Bau 2, nur bei der Fahrt mit Tok) bremst über das `ease` des Zugs (`TRAIN_EASE` 5; `stopEase` nimmt für den Zug also dasselbe wie vorher `easeOf`, `STOP_EASE` gilt nur für Fahrzeuge ohne `ease`), seit der zweiten Runde gleichmäßig wie am Bahnhof (`even`; Test „am Prellbock: Tok hüpft heran …“: höchstens 6 Takte langsamer als halb so schnell, gemessen 5, vorher 13). Der Zug schläft nur vor der Abfahrt am Halt, solange Engine oder Grotte fehlen (`dozes`), nie mitten in der Fahrt.

#### Guard und Browser-Test

- Guard `mitwachsen-bogen-guard.test.ts`, „jede Fahrt im Bild ohne Stillstand und Ruck, auch mit Tieren auf der Strecke (#210 J1)“: jede Fahrt in `JOURNEYS`, jede Strecke in jede Richtung, mit der echten Fahr-Engine (`rideRules` auf genau dieser Strecke), ohne und mit je einem Tier auf der Strecke (zwei Felder vor dem Ziel, auf halbem Weg; nicht bei Flügen), gelesen wie die Spielseite zeichnet (glatte Uhr, `ridePos`, 60 Bilder je s, jeder dritte Takt ein Bild zu spät; `pictureOf`). Rot bei einem Halt vor einem Tier, das beiseite kann, Stillstand mitten in der Fahrt (über 2 Bilder), Ruck über `MAX_JERK` 0,022 (gemessen 0,0200 über Seeds 1–20 und die Regressions-Seeds, + 10 %) und zu langer Einfahrt im Bild (dieselben Grenzen wie am Modell). Seeds 1, 7, 42, 287 (gut 2 s je Seed). Mit dem Stand vor J1 rot: Zug mit Tier vor dem Ziel 0,108; Schlitten 0,1075. Ohne Tier misst er den Ruck, nicht das Kriechen: Das fängt der Browser-Test (unten) und für den Zug `ramp.test.ts` („arriveRamp“: wie die Engine fährt, vorher 11 Takte langsamer als halb so schnell, jetzt höchstens 4).
- Browser-Test „Spiel: Zug rollt im Bild gleichmäßig in Bahnhof Fledermaus und Bahnhof Bär ein, ein Tier am Gleis hüpft vorher beiseite, ohne Fehler“ (2D und 3D, Seed 1, Test-Uhr): je ein Tier auf dem Gleis am Bahnsteig des Ziels, die Fahrt bis gut 30 Felder davor im Zeitraffer, dann 60 Bilder je s (`smoothFrames` in e2e/helpers.ts, jeder dritte Takt ein Bild zu spät), Lage des mittleren Wagens, wie die Seite ihn zeichnet. Verlangt: das Tier hüpft beiseite, kein Halt, höchstens 2 stehende Bilder, keine neu gebaute Welt, Ruck unter 0,022, höchstens 19 Bilder langsamer als halb so schnell wie gewöhnlich (gemessen 13 und 17 Bilder, + 10 %; die Grenze war 180 Bilder, mit dem Kriechen gemessen 45 und 54).
- Browser-Test „Spiel: Zug im echten Bild ohne Test-Uhr, ohne langes Bild und ohne Kriechen am Ende, hin und zurück“ (nur 2D, Seed 2, `liveFrames`): Takt und Bild der Seite wie beim Kind, mit Laden und Einbauen der Pakete. Verlangt: keine neu gebaute Welt in der Fahrt, kein Bild und kein Stillstand über 400 ms, unter 0,7 s langsamer als halb so schnell. Gemessen hin 17 ms, 0,30 s, zurück 17 ms, 0,23 s. Gegen den Stand ohne `Packs.hold` und ohne `even` geprüft: rot (Welt in der Fahrt neu gebaut, 683 ms ein Bild, 1,03 s langsam). Nur 2D: Software-WebGL der Pipeline braucht je Bild bis 150 ms.
- Nur der Zug hat diese Browser-Tests. Schlitten, Traktor, Gondel, Seilzug, Fähre, Glutballon, Glitzis Flüge und Grubenbahn prüft für J1 nur der Guard (`pictureOf` rechnet das Bild der Seite nach, zeichnet es aber nicht) und ihre eigenen Browser-Tests (Drehkran, Glutballon u. a.). Das Einbauen nach der Fahrt (`Packs.hold`) gilt für jede Fahrt.

#### Gemessen (echte Zeit, ohne Test-Uhr)

| | vor J1 | nach J1 |
| --- | --- | --- |
| Einfahrten mit Halt vor einem Tier (2D und 3D) | 2 von 13 (Seeds 1 und 5 hin, je 0,98 s Stillstand) | 0 (dieselben Seeds: die Tiere hüpfen beiseite) |
| langsamer als halb so schnell am Ende, ohne Tier | 0,88–1,48 s (19 Läufe) | 0,18–0,46 s (15 Läufe: Seeds 1, 2, 3, 5, 6 hin, 1, 7 zurück; 2D, 3D, gedrosselt) |
| davon unter 2 Feldern je s | 0,63–0,89 s | 0,09–0,18 s |
| letzte 5 Felder | 1,6–2,0 s | 1,1–1,5 s |
| längstes Bild in der Fahrt, Seed 2 hin (2D / 3D / 3D gedrosselt) | 650 / 780 / 2900 ms | 25 / 97 / 114 ms |
| längstes Bild in der Fahrt, übrige Läufe 2D / 3D / 3D gedrosselt | bis 39 / 101 / – ms | bis 39 / 100 / 148 ms |
| Browser-Test mit Test-Uhr, Seed 1: langsam am Ende Fledermaus / Bär | 45 / 54 Bilder | 13 / 17 Bilder |
| Guard, größter Ruck im Bild über alle Fahrten | 0,108 (mit Tier), 0,066 (ohne) | 0,0200 |

In 3D bleiben Bilder von 60–150 ms um Pos. 45–100 (Gang, Wechsel der Gegend), auch gedrosselt nicht länger; das ist das Zeichnen mit Software-WebGL (lange Aufgaben 50–110 ms), keine Fahrt-Regel. Das Einbauen eines Pakets selbst dauert weiter so lange (2D 460 ms, gedrosselt 2,6 s), jetzt aber erst nach dem Aussteigen, wenn nichts fährt; schneller einbauen gehört zur Bildzeit (J2). Der Ruck je Bild lässt sich in Echtzeit nicht sauber messen (der Beobachter läuft mal vor, mal nach dem Bild der Seite, die Abstände der Bilder schwanken 10–25 ms); dafür zählt die Test-Uhr.

#### Töne

Keine neuen. Hüpft ein Tier früh beiseite, zeigt das Bild den Hüpfer ohne Ton, bei jedem Fahrzeug (`heard`); das freundliche Tuten (`stop`) bleibt für das Tier, das nicht beiseite kann. Nichts wiederholt sich im Takt.

#### Alte Spielstände

Unverändert: `Ride.held`, die Stände fürs Bild, `stuck` und die wartenden Pakete werden nicht gespeichert. Ein Paket, das wartet, zählt bis zum Einbauen nicht als geladen, wie ein Paket, das noch lädt.

#### Offen

- Gleichmäßig bremsen nur beim Zug. Die anderen Fahrten kriechen am Ende weiter wie `smoothstep` (dieselbe Form, je nach `ease` und Tempo); umstellen hieße ihre Tests zum sanften Landen und Aufsetzen neu zu fassen (Glutballon, Kran, Topfboot, Seilzug, Rutsche). Folgeaufgabe in #210.
- Ein Browser-Test je Fahrt (wie der des Zugs) fehlt; heute deckt die übrigen Fahrten nur der Guard.
- Glitzis senkrechter Aufstieg (`hover`) geht ohne Übergang in den Flug über; der Guard misst ihn nicht als Ruck (kein Weg auf dem Bogen). Nicht gedeckt, Folgeaufgabe in #210.
- Am Gerät ansehen: In seinem Spielstand ließ es sich nicht nachstellen (kein Zugriff). Nachgestellt und behoben sind das Kriechen am Ende (in jeder Einfahrt), das lange Bild durch ein Paket mitten in der Fahrt und die Halte vor Tieren.

### Aufgabe J2: Schatten passen (19.12.2026)

Beobachtung des Vaters (#210): In 3D passen die Schatten oft nicht zu den Dingen, die sie werfen, deutlich beim Glutballon. Gewünscht: alle Schatten durchgehen (Fahrzeuge, Figur, Glitzi im Flug, Tiere, Bäume, Riesenbaum), echte und gemalte passend machen; ein Ding in der Höhe wirft den Schatten versetzt in Sonnenrichtung, kleiner und weicher, nicht unter sich.

#### Nachgestellt im echten Spiel

Playwright gegen den Build, 3D (Software-WebGL), mit Test-Uhr: `?entwickler=lava,fahrt` (Glutballon von der Bucht auf die Lichtung, Bilder beim Abheben, im Steigen, hoch über der Lichtung, bei der Landung), `?entwickler=wald,fahrt` (vor dem Seilzug unter der Krone des Riesenbaums, im Seilzug, Eichelgondel auf ihrer Runde), dazu Lichtung, Wald-Welt und Wolkenwelt am Bett. Gefunden:

1. **Echte Schatten hohl oder gestreift.** Der Ballon warf hoch in der Luft ein Gitter aus Streifen, die Gondel einen hohlen Rahmen, Bäume nur ihre Umrisse; unter der Krone des Riesenbaums lag kaum Schatten. Ursache: Three.js zeichnet in die Schattenkarte nur die Rückseiten der Flächen (`shadowSide` folgt `side`), und die feinen Modelle sind nicht geschlossen (verdeckte Flächen fehlen). Mit beiden Seiten (`DoubleSide`) ist jeder Schatten voll. Lage und Richtung stimmten schon: Versatz in Sonnenrichtung (Sonne links oben vorn, `SUN_OFFSET` −9, 22, 7, gut 0,5 Felder je Ebene Höhe), Schattenkamera ±18 Felder um den Blickpunkt, auch im Hochformat (Kamera 1,8-mal so weit) über das ganze Bild.
2. **Ein Ding hoch in der Luft warf einen harten, vollen Schatten**, mehrere Felder entfernt und so groß wie das Ding (physikalisch richtig, aber schwer zuzuordnen). Gewünscht ist kleiner und weicher.
3. Unauffällig: Schattenkarte und Bias passen (keine Streifen auf Wänden, auch nicht mit beiden Seiten); Flecken unter Figur und Tieren liegen unter ihnen.

Bildschirmfotos vorher und nachher: Zweig `bilder/210-j-2` (`ballon-steigen.png`, `ballon-hoch.png`, `wald-gondel1.png`, `wald-riesenbaum.png`, `vorher-baeume.png`, `nachher-baeume.png`; nach dem Review neu: `ballon-flug-gras.png`, `ballon-flug-krone.png`, `ballon-flug-tor.png`, `ballon-hoch.png`, `wald-gondel1.png`, `wald-riesenbaum.png`, nur nachher `glitzi-flug.png`, `wald-seilzug.png`).

Review (19.12.2026): Auf den ersten Bildern nach der Änderung war der gemalte Schatten kaum oder gar nicht zu sehen. Im Spiel gemessen (Körper ausgeblendet, einmal mit und einmal ohne gemalte Schatten gezeichnet, Helligkeit in der Mitte des Schattens): Auf Basalt machte er die Stelle um bis zu 41 % **heller**, auf Gras nur 4 bis 17 % dunkler. Ursache war die Farbe (roh statt linear, siehe unten), nicht die Lage. Danach auf dem ganzen Flug des Ballons 17 bis 49 % dunkler, die Gondel 21 bis 37 %, Glitzi im Flug 43 %. Im Bild `ballon-hoch.png` liegt der Schatten (richtig) hinter dem Steinblock, von der Kamera aus zum Teil verdeckt: Die Sonne steht vorn links, Schatten fallen nach hinten rechts.

#### Umgesetzt

| Was | Wie |
| --- | --- |
| Echte Schatten voll | `shadowSide = DoubleSide` für feine Dinge (`fineSolid`, `fineCanopy`: Bäume, Riesenbaum, Dinge der Pakete), Wesen und Fahrzeuge (`entity`, `sheer`, `dark`) und Torhäuser (`gateSolid`, `canopy`); das Gelände bleibt beim Standard (`mitwachsen-3d.ts`) |
| Ding in der Luft | `RideBody.aloft` (alles, was ein Paket so meldet: Glutballon, Eichelgondel, Glitzi im Flug, Seilzug über der Krone u. a.): gemalter Schatten in einem zweiten Netz mit weicherem Verlauf (`airDisc`, `airFall`: voll bis 35 % des Radius, dann smoothstep). Lage: Der Sonnenstrahl durch die Mitte seiner Höhe wird in Viertel-Ebenen abgetastet (`castSpot`), bis er den Boden trifft (`groundUnder`: Oberfläche, darauf die Oberseite dessen, was dort steht, darüber die Ebene der Welt) oder Laub einer Krone (`leavesAt`); an einer Wand liegt er auf ihrer Kante (halbiert auf ein Hundertstel Ebene genau, `wallEdge`). Größe 1,4- bis 1,05-mal die halbe Breite des Modells, Deckkraft 0,6 bis 0,45, je höher, desto kleiner und blasser (bis 8 Ebenen, `airRadius`, `airTone`). Ohne: kleine Dinge (halbe Breite unter 0,18: Funken der Glitzerspur höchstens 0,06; Glitzis Flugmodell 0,7), über dem Himmel (Wolkenwelt), über unerkundetem Boden (dann der echte) |
| Übergang am Boden | kein Wechsel in einem Bild (Review): Von `AIR_FROM` = 0,3 bis `AIR_SOLO` = 1 Ebene über dem, was senkrecht unter dem Ding liegt, blendet der gemalte Schatten stufenlos ein (`airFade`, smoothstep), der echte bleibt so lange (samt Fleck); erst ab `AIR_SOLO`, wenn der gemalte voll da ist, ist der echte aus. Eine Deckkraft nur für den echten Schatten gibt es in Three.js nicht |
| Dinge auf einem Feld zählen als Boden | Beim Bau eines Stücks merkt es sich je Feld die Grundflächen und Oberkanten der Quader der Dinge (`ThingTops` in `mitwachsen-fine-chunk-3d.ts`, über `fineThing`/`fineBoxes`: Blöcke, Steine, Büsche, Beete, Betten, Tröge, Stämme, Laub, Dinge der Pakete wie Riesenstamm und Baumfuß; ohne Schmales unter 0,18 Feldern wie Pfosten, Masten und Seile, ohne Gräser), dazu die Torhäuser (`standing`). Nur was nicht höher als der Fuß des Dings ist, zählt (der Arm eines Masts über der Gondel nicht). So liegt der gemalte Schatten oben auf ihnen statt verdeckt darunter |
| Farbe linear | Die Farbe der gemalten Schatten (#1d2838 wie in 2D) stand roh in den Farben je Ecke; Three.js rechnet sie linear und gibt sRGB aus, im Bild kam ein helles Blaugrau (#5e6e80) heraus: auf Basalt heller als der Boden, auf Gras kaum dunkler. Jetzt linear eingetragen (`SHADE`); das betrifft auch den Fleck unter Figur, Tieren und Fahrzeugen, der jetzt so dunkel ist wie in 2D |
| Figur, Tiere, Fahrzeuge empfangen Schatten | `receiveShadow` an allen Körpern (mit dem bisherigen `normalBias`): Unter einer Krone sind sie im Schatten wie der Boden. Im Spiel nachgesehen (Figur unter dem Riesenbaum, Figur in der Sonne, Igel, Glitzi): keine Streifen |
| Fleck unter Körpern | rückt beim Hüpfen um die Sprunghöhe in Sonnenrichtung (`contactSpots`), sonst wie bisher genau darunter |
| Sonne | Versatz je Ebene `sunSlope` aus der Richtung der Sonne in jedem Bild (dreht mit der Kamera vor einem Tor) |
| 2D | unverändert: 2D hat keine Sonne, Dinge in der Luft (`foot: 0`) bleiben ohne Fleck |

#### Gemessen

Bildzeit (Zeichnen samt Schattenkarte, `renderer.render` bis zum Abschluss, erzwungen mit `readPixels`, Median aus 15 Bildern, zwei Runden im Wechsel auf derselben Seite, nur die Schattenseite umgeschaltet; Software-WebGL im Container, auf einer echten GPU kleiner):

| Szene | vorher | nachher |
| --- | --- | --- |
| Wald-Welt am Bett, Tablet quer 1180 × 820 | 37,3 / 38,6 ms | 39,6 / 39,5 ms (+4 %) |
| Lava-Welt in der Bucht, 1180 × 820 | 21,5 / 21,4 ms | 22,1 / 21,7 ms (+2 %) |
| Wald-Welt am Bett, Tablet hoch 820 × 1180 | 41,9 / 41,8 ms | 43,8 / 44,4 ms (+5 %) |

Der gemalte Schatten kostet je Ding in der Luft einen Strahl mit höchstens einigen Dutzend Proben je Bild: im Spiel gemessen 0,015 ms je Aufruf (samt Oberseiten der Dinge, 2000 Aufrufe). Ganzes Bild im Flug des Ballons (`frame` samt Zeichnen, Median aus 15, Software-WebGL): 31 ms quer 1180 × 820 und 30 bis 31 ms hoch 820 × 1180, mit und ohne Schattenempfang der Körper gleich (unter 1 ms).

Browser-Test „Glutballon fliegt geschmeidig …“ (@3d): Hoch in der Luft wirft der Ballon keinen echten Schatten, der gemalte liegt auf dem Sonnenstrahl durch die Mitte seiner Höhe (quer höchstens 0,05 Felder), mindestens 0,75 Felder von unter ihm weg, kleiner als beim Abheben, Deckkraft 0,4 bis 0,6; Modelle werfen aus beiden Seiten. Neu nach dem Review: Er ist im Bild zu sehen (ohne Körper mit und ohne gemalte Schatten gezeichnet, in mindestens 60 % von bis zu sechs Bildern im Flug mehr als 12 % dunkler; ein Baum vor ihm darf ihn von der Kamera aus verdecken). Unit-Tests: Deckkraft stufenlos über die Höhe ab dem Boden, der echte Schatten erst aus, wenn der gemalte voll ist; Schatten oben auf einem Block statt darunter; Oberseiten der Dinge je Stück; Farbe wie in 2D.

#### Töne

Keine.

#### Alte Spielstände

Unverändert: nur Bild, nichts wird gespeichert.

#### Durchgesehen nach dem Review

- Glitzi im Flug (`glitzi:flug`, Lichtung mit `?entwickler=wolken&tor=1`): halbe Breite des Flugmodells 0,7 (mit den Flügeln), weit über `AIR_MIN`; in 1,3 bis 1,5 Ebenen Höhe wirft er nur den gemalten Schatten, rechts hinter ihm auf dem Gras, 43 % dunkler (`glitzi-flug.png`).
- Seilzug (`?entwickler=wald,fahrt`): Er ist erst `aloft`, wenn sein Rand über der Krone ist, und steht dann auf ihr (weniger als `AIR_FROM` über der Ebene): Er wirft durchgehend seinen echten Schatten, beim Steigen an Stamm und Krone, oben auf die Krone (`wald-seilzug.png`). Der Stamm des Riesenbaums zählt als Ding (`riesenstamm` aus dem Paket, in `ThingTops`).
- Eichelgondel: gemalter Schatten auf dem Gras, 21 bis 37 % dunkler, Ziffer und Specht darauf mit eigenen kleinen Schatten.

#### Offen

- Am Gerät ansehen (Tablet): Schatten von Bäumen, Ballon, Gondel und Glitzi, Figur unter Kronen, Bildzeit auf einer echten GPU.
- Durchscheinende Dachplatten (`sheer`) werfen weiter einen vollen echten Schatten.
- Ein gemalter Schatten hinter einem hohen Ding kann von der Kamera aus verdeckt sein (richtig: die Sonne steht vorn, Schatten fallen nach hinten).

## #239: Browser-Test „Rand der Wald-Welt“ findet keinen Ringweg (26.12.2026)

Der Browser-Test „Spiel: Rand der Wald-Welt sichtbar und freundlich, ohne Fehler“ fand mit Seed 2979050358 in 2D und 3D kein Feld des Ringwegs zum Messen. Im Spiel ändert sich nichts.

#### Ursache

Gesucht wird ein Feld des Ringwegs (3 × 3 Weg ohne Ding, vier Reihen davor frei, Waldboden zwei bis vier Reihen dahinter), auf dem und auf dessen Boden daneben kein Sonnenfleck liegt (#199: Seed 3705412249). Die Regel dafür war strenger als das Bild: Jedes Feld, auf dem ein Fleck liegen kann (jedes sechste), schloss den Weg bis zwei Felder daneben aus. In Seed 2979050358 fielen so alle 31 Felder heraus.

Ein Fleck steht aber wie jeder Körper in der Mitte seines Felds (`drawRide` und 3D rücken um ein halbes Feld) und reicht samt Runde (`drift` bis 0,9 × 0,35 Felder quer, das 0,6-Fache längs) und Größe (am goldenen Abend bis 0,43 Felder quer) höchstens 0,75 Felder quer und 0,48 längs von ihr weg. Gemessen wird ein Quadrat mit halber Kante 0,2 Felder quer um die Mitte des Felds; längs ist es im Bild gleich hoch, das sind 0,29 Felder in 2D (eine Reihe 49 Bildpunkte, ein Feld 71 breit) und 0,26 in 3D (34,5 und 44,8). Ein Fleck aus einem Nachbarfeld erreicht es also nie, solange die Felder gleich hoch liegen.

#### Behebung

- `fleckOn` (mitwachsen-wald-wetter.ts): der Fleck eines Felds (Schlüssel, Größe, Runde), dieselbe Rechnung wie `flecksNear`.
- `fleckReach` und `fleckNear` (mitwachsen-wald-wetter-look.ts): wie weit sein Licht reicht, aus den Teilen des Modells (`fleckParts`, Tag und Abend); und ob ein Fleck je in ein Rechteck um die Mitte eines Felds leuchten kann. Einer aus einer anderen Reihe auf anderer Höhe zählt, sobald er quer hinreicht (im Bild steht er höher oder tiefer).
- Der Browser-Test misst nur, wo `fleckNear` mit halber Kante 0,25 quer und 0,35 längs nein sagt (je 0,05 Rand für das Runden auf Bildpunkte), am Weg und am Boden daneben wie am Rand. Fristen, Seeds und Prüfungen bleiben, wie sie waren.
- Die Suche der Messstellen steht an einer Stelle, `randSpots` in `worlds/wald/test-wald-rand.ts` (nur für Tests, dependency-cruiser `no-test-in-production`): Der Browser-Test holt die Felder um die Figur aus der Seite (`gridOf`) und sucht dort, der Regressionsfall in `mitwachsen-wald-wetter.test.ts` mit derselben Funktion um das Bett. So laufen die beiden nicht auseinander.
- Nach der Durchsicht: Der Boden neben dem Weg zählt nur, wenn nichts Hohes ihn verdeckt oder beschattet. In seiner Reihe, den Reihen bis zum Weg und den zwei Reihen hinter ihm, je ein Feld daneben, steht kein Ding und nichts Festes, und er liegt nicht bis zwei Reihen am Waldbett. Mit Seed 2979050358 wählte die Suche sonst den Boden (81, 92) direkt hinter dem Klangholz-Tor (Reihe 93): Im Quadrat der Messung lagen in 2D der Rand von Schild und Buchstaben, in 3D der Schatten des Balkens (Boden daneben in 3D [94, 164, 65], in 2D [126, 165, 89]). Jetzt misst sie am Weg (86, 95) mit dem Boden (86, 93), daneben 2D [131, 193, 100], 3D [104, 180, 71], wie auf freiem Waldboden anderer Seeds.

#### Tests

`worlds/wald/mitwachsen-wald-wetter.test.ts`, Block „Wohin ein Sonnenfleck leuchtet“: über die Stichprobe der Seeds jeder Fleck in 48 Lagen seiner Runde, am Tag und am Abend, wo sein Modell das Rechteck eines Felds trifft, sagt `fleckNear` ja (mit breiterem Rechteck und nur dem eigenen Feld gefragt wird der Test rot); die Reichweite bleibt unter dem Rand eines Nachbarfelds; Seed 2979050358 als Regressionsfall mit `randSpots`, derselben Suche wie im Browser-Test: nach der alten Regel kein Feld des Ringwegs, jetzt mehr als fünf, das erste (86, 95) mit dem Boden (86, 93), nicht mehr der Boden hinter dem Klangholz-Tor, und auf keinem gewählten Feld kann ein Fleck leuchten.

Im Browser (Build, Playwright, 2D und 3D): Seed 2979050358 grün, dazu die Seeds aus #199 (3705412249, 1009375069, 4173643826, 2997750276), 1 und 42, und viermal ein zufälliger Seed. Bild am Ringweg mit Seed 2979050358 angesehen: 14 Flecken im Bild, jeder in seinem Feld. Die erste Fassung maß den Boden direkt hinter dem Klangholz-Tor, dort lagen Schild und Schatten des Balkens im Quadrat (bei der Durchsicht gefunden). Nach der Korrektur, wieder in 2D und 3D angesehen und vergrößert: Beide Quadrate liegen nur auf Waldboden und Weg, kein Fleck, kein Schatten, kein Ding darin. Dazu grün mit den Seeds aus #199, 1, 42 und viermal zufällig; der Boden daneben misst überall ähnlich (2D Rot 123 bis 131, 3D 97 bis 104).
