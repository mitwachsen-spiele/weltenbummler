# Eisgrotte: Ansehen und Messen auf Jonas' Tablet

Anleitung für den Vater (#255 X3e, vor dem Spieltest f). Wie beim Garten oben ([garten-messen.md](garten-messen.md)) und der Pyramide ([pyramide-messen.md](pyramide-messen.md)): Im Container zeichnet nur Software-WebGL, die Zahlen von dort sagen über das Tablet wenig. Die echte Bildrate kommt vom Tablet.

**Wichtig:** Mit den Entwickler-Schaltern in der Adresse speichert das Spiel nichts. Jonas' Welt bleibt, wie sie ist, und die Eisgrotte bleibt für ihn aus (`EISGROTTE_LIVE`). Danach das Spiel einmal **ohne** Schalter neu öffnen. Das Freischalten wartet auf dich.

Dauer: etwa 20 Minuten, davon 10 bis 15 Minuten Spielen.

## 1. Öffnen

`https://weltenbummler.mitwachsen-spiele.de/?entwickler=eis&innen=1&wegweiser=1&messen=1`

Jonas wacht im Schneebett der Iglu-Bettkammer auf, gleich hinter dem Spalt. Ein Tipp auf einen Pfeil weckt ihn. Aus der Kammer geht es in den Raum am Spalt, von dort nach Norden in den Eisgang. Ohne `&messen=1` fehlt nur die Leiste zum Messen; ohne `&wegweiser=1` fehlt der Wegweiser an der Schmelzwand im Flockensaal.

Den Weg von draußen siehst du so auch: Raus-Knopf (gold), dann steht Jonas im Tal vor dem Spalt im Eisfall. Das Eisbärkind sitzt davor und winkt, der Spalt leuchtet türkis. Hineinlaufen, und er ist wieder drin.

## 2. Spielen lassen und messen

Unten links steht eine kleine dunkle Leiste mit „Messen (15 s)“ und „Ergebnis kopieren“. Je Stelle einmal **„Messen (15 s)“** tippen, während Jonas läuft und dreht:

| Zone | Stelle | Woran du sie erkennst |
| --- | --- | --- |
| 1 Eisgang | Raum am Spalt | gleich hinter dem Spalt, hell, links die Spiegel-Nische |
| 1 Eisgang | Eisgang am Fenster | schmaler Gang nach Norden, rechts das erste beschlagene Fenster |
| 1 Eisgang | Krümel-Kammer | runde Kammer, die Eiskrümel schlafen in den Ecken, links die Spiegelwand |
| 2 Klingende Halle | unter den Eiszapfen | große, helle Halle, sieben Zapfen hängen von oben, jeder klingt beim Daruntergehen |
| 3 Stiller Eissee | am Ufer | der zugefrorene See, unter dem Eis ziehen Fische |
| 4 Flockensaal | vor der großen Flocke | der hellste Raum, hinten die große Schneeflocke auf ihrem Sockel |

Die Zonen verbinden breite Eistreppen hinab (kurzes Abblenden). Die Leiste schreibt in 3D zu jeder Messung auch die **Zeichenaufrufe** je Bild dazu; sie helfen uns, falls es ruckelt.

Ruckelt es: im Menü der Eltern (Zahnrad) **„Feine Wände drinnen: aus“** und an derselben Stelle noch einmal messen. Dann **„Ergebnis kopieren“** und den Text an #255 schicken (klappt das Kopieren nicht, ein Bildschirmfoto der Leiste).

## 3. Worauf du achtest

- **Hinein und hinaus:** Findet Jonas den Spalt im Eisfall? Findet er den goldenen Raus-Knopf, wenn er hinaus will? Der Mond-Knopf (am Abend) bringt ihn ins Schneebett.
- **Jede Zone ihr Blau:** Der Eisgang ist etwas gedämpfter, die Halle hell, der See ruhiger, der Flockensaal am hellsten. Liest Jonas die fernen Wände, sieht er die große Flocke vom Eingang des Saals? Ist ihm etwas zu hell oder zu blass?
- **Fenster freipusten:** Zwei beschlagene Fenster je Zone, acht zusammen. Läuft er hinein, wird das Fenster frei, dahinter Eisblumen, der Schal des Pinguins, der alte Schlitten, der Silberfisch. Findet er die Fenster? Die acht kleinen Kristalle am Sockel der Flocke zeigen, wie viele schon frei sind. Merkt er das?
- **Die Flocke:** Sind alle Fenster frei und er steht im Saal, leuchtet die Flocke auf, ein Polarlicht zieht über den Saal. Freut ihn das?
- **Die Wesen:** Eiskrümel (rollen, öffnen die Augen, „flöck“), Silberfisch hinter seinem Fenster, Fische unter dem Eis („plopp“, wenn er darüber geht), Eiszapfen, die klingen. Folgt er ihnen, schaut er sie an? Nichts davon wird gesammelt.
- **Schmelzwand:** Im Flockensaal an der rechten Wand (von der Eistreppe aus gesehen), daneben der Wegweiser mit dem Bett. Hineinlaufen, sie schmilzt, und er schlüpft zurück in die Iglu-Bettkammer. Versteht er, wo er danach ist?
- **Eistreppen und enge Stellen:** Nach jeder Eistreppe und in schmalen Gängen steht die Kamera steiler, die Wände vorn werden durchsichtig. Stört ihn das?
- **Töne:** Alles soll leise sein und nur antworten, nichts piept von selbst. Die Schritte knirschen im Schnee. Was ist ihm zu laut oder zu viel?
- **Wohlbefinden:** Augen reiben, Schwindel, mag er nach ein paar Minuten nicht mehr?

## 4. Was wir mit den Zahlen machen

| Messwert | Gut | Was dann |
| --- | --- | --- |
| Bilder je Sekunde über der Schulter | ab etwa 30, gleichmäßig | sonst „Feine Wände drinnen: aus“ als Rückfall, notfalls die Ansicht von oben |
| Bildzeit 95 % | unter etwa 50 ms | sonst ruckelt das Drehen sichtbar |
| Raus-Knopf bis draußen | unter 1000 ms | sonst beheben wir das vor dem Freischalten |

Freigeschaltet wird erst, wenn du nach dem Spieltest „ja“ sagst (Schritt f). Dann wacht der Spalt nach einer Nacht Schlaf auf, sobald die Eis-Leiste voll ist (von jeder Art des Eises wohnt ein Tier zu Hause). Die Kette bleibt: eine Tür je Nacht, in der Reihe Pyramide, Garten oben, Riff, Eisgrotte; ein Ort, der aus ist, wird übersprungen. Ist der Garten oben an, wacht der Spalt erst, nachdem Jonas den Garten einmal betreten hat.
