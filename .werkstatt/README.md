# Werkstatt

Alles, womit die Skills entstanden und geprüft wurden. Zum Benutzen der Skills nicht nötig. Der Punkt im Namen sorgt dafür, dass der Kopierbefehl aus der Haupt-README diesen Ordner auslässt.

| Datei | Zweck |
|---|---|
| `quellen-holen.sh` | lädt die offiziellen Dokus und Quelltexte nach `quellen/` und zeigt, ob sie sich seit dem Stand der Skills geändert haben |
| `syntax-auslesen.py` | listet Muster und Beispiele aus dem Quellcode von SkBee auf |
| `syntax-pruefen.py` | vergleicht die Skript-Beispiele im Skill mit allen bekannten Mustern |
| `testprojekte/` | die Codebeispiele aus den Skills als baubare Projekte |

## Skript und SkBee prüfen

```bash
./quellen-holen.sh Skript SkBee
```

```bash
python3 syntax-pruefen.py ../minecraft-skript/SKILL.md ../minecraft-skript/references/*.md | grep MISS
```

`MISS` heißt: kein Muster passt. Normal ist das bei Einträgen (`inputs`, `actions`, `suggestions`), bei Funktionsaufrufen und bei Ausdrücken, die allein in einer Zeile stehen. Ein Treffer beweist noch nicht, dass die Zeile im Spiel läuft.

```bash
python3 syntax-auslesen.py quellen/SkBee/src/main/java/com/shanebeestudios/skbee/elements dialog
```

## Testprojekte

| Ordner | Befehl | Braucht |
|---|---|---|
| `rust` | `cargo check --bins` | Rust |
| `web` | `npm install`, dann `npx tsc -p typen` | Node |
| `web/nextjs` | `npx next build` (nach `npm install` in `web`) | Node |
| `web/astro` | `API_KEY=x npx astro build` (nach `npm install` in `web`) | Node |
| `bedrock` | `npm install`, dann `npx tsc --ignoreConfig --noEmit --strict --module esnext --moduleResolution bundler --skipLibCheck main.ts` | Node |
| `paper`, `fabric`, `neoforge` | `gradle compileJava` | Java 25, Gradle 9 |

Die Projekte sind Kopien der Beispiele. Wird ein Skill geändert, das Beispiel hier ebenfalls anpassen.

## Offen

- Skript, SkBee und Roblox sind nicht im Spiel getestet, nur mit Doku und Quellcode verglichen.
- Beim Aktualisieren fiel auf, dass die NeoForge-Doku hinterherhinkt (`SERVER` und `COMMON` heißen `SYNCED` und `LOCAL`, `SoundType` heißt `BlockSoundSets`). Dort zusätzlich kompilieren, nicht nur lesen.
