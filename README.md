# Bilder zu #352 F4: Rutschen glatt (Branch `feat/352-rutschen-glatt`)

`vorher/`: `main` vor #352 F4. `nachher/`: Stand nach der Rückschau (Commit bd7ede80). Je Rutsche ein Bild mitten in
der Fahrt, 2D und 3D. `vergleich/`: vergrößerte Ausschnitte 2D, links vorher, Mitte erste Fassung (db98c751, Kamm aus
Streifen unter der Rinne), rechts jetzt (je Feld ein Keil, unten eben auf dem Boden).

Gemessen im echten Spiel, Bild für Bild (requestAnimationFrame, je 1/60 s normiert; 3D mit SwiftShader, vorher und
nachher abwechselnd in derselben Sitzung):

| Rutsche | 2D max\|dz\| vorher → nachher | 2D max\|d²z\| vorher → nachher | 3D max\|dz\| vorher → nachher | 3D max\|d²z\| vorher → nachher | 2D Bilder/s vorher → nachher | 3D Bilder/s vorher → nachher |
| --- | --- | --- | --- | --- | --- | --- |
| Rodelreifen (Eis) | 0,384 → 0,081 | 0,244 → 0,008 | 0,369 → 0,091 | 0,275 → 0,020 | 60,1 → 60,1 | 36,0 → 35,0 |
| Regenbogenrutsche (Wolken) | 0,335 → 0,037 | 0,173 → 0,013 | 0,289 → 0,043 | 0,272 → 0,016 | 60,1 → 60,1 | 35,1 → 33,8 |
| Obsidianrutsche (Lava) | 0,389 → 0,040 | 0,237 → 0,008 | 0,297 → 0,041 | 0,289 → 0,010 | 60,1 → 60,1 | 31,5 → 30,4 |
| Baumrutsche (Wald) | 0,057 → 0,059 | 0,006 → 0,005 | 0,056 → 0,058 | 0,009 → 0,007 | 60,2 → 59,9 | 18,2 → 18,1 |
| Dünenrutsche (Wüste) | 0,039 → 0,042 | 0,018 → 0,018 | 0,038 → 0,042 | 0,022 → 0,025 | 60,3 → 60,3 | 27,5 → 27,4 |
| Muschelrutsche (Wasser) | 0,014 → 0,014 | 0,003 → 0,002 | 0,014 → 0,014 | 0,002 → 0,002 | 60,1 → 60,1 | 19,0 → 18,9 |
| Hutrutsche (Pilzwald) | 0,038 → 0,038 | 0,004 → 0,006 | 0,038 → 0,037 | 0,005 → 0,003 | 60,2 → 60,2 | 26,1 → 26,1 |

Vorher fuhr die Regenbogenrutsche 6 Bilder bergauf, nachher keine Rutsche. Anfang und Ende liegen wie vorher.

Bildrate 3D offen gesagt: Die erste Fassung kostete auf den drei Rutschen über Stufen etwa 10 % der Bilder (Rodel
269 → 242, Regenbogen 270 → 241, Obsidian 261 → 233 Bilder je Fahrt). Nach dem Umbau des Keils (je Feld ein Stück,
ohne Oberseite in 3D) sind es 3 bis 5 % (258 → 249, 266 → 253, 259 → 251). Der Rest kommt daher, dass Rampe und Keil
neue sichtbare Flächen sind (ohne Keil fehlten beim Rodel noch etwa 4 %, ohne seinen Schatten änderte sich nichts).
SwiftShader rechnet auf dem Prozessor; 2D und die übrigen Rutschen sind unverändert.
