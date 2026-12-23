# Workshop

Everything used to create and check the skills. Not needed for using them. The dot in the folder name keeps the copy command from the main README from picking this folder up.

| File | Purpose |
|---|---|
| `fetch-sources.sh` | downloads the official docs and source code to `sources/` and shows whether they changed since the skills were written |
| `extract-syntax.py` | lists patterns and examples from the SkBee source code |
| `check-syntax.py` | compares the Skript examples in the skill with all known patterns |
| `test-projects/` | the code examples from the skills as buildable projects |

## Checking Skript and SkBee

```bash
./fetch-sources.sh Skript SkBee
```

```bash
python3 check-syntax.py ../minecraft-skript/SKILL.md ../minecraft-skript/references/*.md | grep MISS
```

`MISS` means that no pattern matches. That is normal for entries (`inputs`, `actions`, `suggestions`), function calls and expressions that stand alone on a line. A match does not prove that the line works in the game.

```bash
python3 extract-syntax.py sources/SkBee/src/main/java/com/shanebeestudios/skbee/elements dialog
```

## Test projects

| Folder | Command | Needs |
|---|---|---|
| `rust` | `cargo check --bins` | Rust |
| `web` | `npm install`, then `npx tsc -p types` | Node |
| `web/nextjs` | `npx next build` (after `npm install` in `web`) | Node |
| `web/astro` | `API_KEY=x npx astro build` (after `npm install` in `web`) | Node |
| `bedrock` | `npm install`, then `npx tsc --ignoreConfig --noEmit --strict --module esnext --moduleResolution bundler --skipLibCheck main.ts` | Node |
| `paper`, `fabric`, `neoforge` | `gradle compileJava` | Java 25, Gradle 9 |

The projects are copies of the examples. When a skill changes, update the example here as well.

## Open points

- Skript, SkBee and Roblox have not been tested in the game, only compared with docs and source code.
- The NeoForge docs lag behind the code (`SERVER` and `COMMON` are now `SYNCED` and `LOCAL`, `SoundType` is now `BlockSoundSets`). Compile there, do not just read.
