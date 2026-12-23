---
name: minecraft-skript
description: Skript (SkriptLang) and the SkBee addon for Minecraft Paper servers, as of Skript 2.17 and SkBee 3.26. Load whenever a .sk file is written, changed or fixed, or when the topic is Skript events, commands with subcommands and suggestions, variables, functions, GUIs, NBT, item components, text components, dialogs, fastboards, bounds, recipes or other SkBee syntax.
---

# Skript + SkBee

As of: **Skript 2.17.2**, **SkBee 3.26.0**, Minecraft 26.x (Paper), Java 25.

Training knowledge about Skript is usually outdated or mixed with syntax from other addons (SkQuery, Skellett, skript-gui, SkRayFall). Therefore:

1. **Do not invent syntax.** Skript reads like English but only accepts registered patterns. If a line appears neither here nor in the references, look it up in the docs (see below).
2. **Skript itself first, then SkBee.** Much of what used to require an addon now works in Skript alone (table below).
3. **Name the required addons.** If a script uses SkBee syntax, say so in a comment on the first line.
4. Ask for the server and Skript version if it is unclear and the syntax depends on it.

## References

| File | Contents |
|---|---|
| [references/skript.md](references/skript.md) | Commands, subcommands, suggestions, lists, loops, functions, text, GUIs, items, boss bars, particles, displays, experiments |
| [references/skbee-items-nbt.md](references/skbee-items-nbt.md) | NBT, item components, attributes, recipes |
| [references/skbee-ui.md](references/skbee-ui.md) | Text components, click/hover, dialogs, fastboard, teams and objectives |
| [references/skbee-world.md](references/skbee-world.md) | Bounds, tasks, switch, raytrace, worlds, structures, chunks, events |

## Basic skeleton

```
# Requires: Skript 2.17+
options:
	prefix: <gray>[<gold>Shop<gray>]

variables:
	{coins::%uuid of player%} = 0

function addCoins(p: offline player, amount: integer) :: integer:
	add {_amount} to {coins::%uuid of {_p}%}
	return {coins::%uuid of {_p}%}

command /coins [<player>]:
	description: Shows the balance
	usage: /coins [player]
	permission: shop.coins
	executable by: players
	trigger:
		set {_target} to arg-1 ? player
		send "{@prefix} <white>%{_target}% has %{coins::%uuid of {_target}%}% coins"

on join:
	set join message to "<green>+ <white>%player%"
```

## The most commonly broken rules

- **Indentation:** only tabs *or* only spaces per file, every level the same width. Every section header ends with `:`.
- **Structure:** Only structures belong at the top level (`on …:`, `command …:`, `function …:`, `options:`, `variables:`, `aliases:`, `every …:`, `using …`). Effects go inside them, never next to them.
- **Variables:**
  - `{_local}` only exists in the current trigger. `{global}` survives restarts.
  - `{list::*}` is the whole list, `{list::%key%}` a single entry. A single `:` has no effect.
  - Always store player data under `%uuid of player%`, never under `%player%`: the name can change.
  - Use `{-name}` for temporary global values. They are never written to disk and are gone after a restart.
- **Expressions in text** go between `%…%`. A literal percent sign is `%%`, a quotation mark `""`.
- **`wait`** only pauses the running trigger. Afterwards the event is over: `cancel event` and changes to event values must come **before** the `wait`. After waiting, check whether the player is still online.
- **Conditions** on their own line (`player has permission "x"`) leave the current section when they are false: at the top level the trigger ends, in a loop the next element follows, in an `if` execution continues after it. `if …:` only controls its own block.
- **Comparisons:** `is`, `is not`, `is set`, `>`, `>=`, `is between 1 and 5`. `=` works too.
- **`loop all players:`** and then `loop-player` or `loop-value`. When nested, `loop-value-1`, `loop-value-2` or better `for {_p} in all players:`.
- **Loops over time:** `every 1 second:` runs globally. `while` loops that repeat per player need a `wait` and an exit condition such as `player is online`.
- **Exiting:** `stop` ends the trigger, `exit loop` only the loop, `continue` skips to the next iteration, `return` returns the function value.

## What Skript can now do itself

| Task | Skript syntax | Since |
|---|---|---|
| Data on items, entities, blocks | `set persistent data tag "ns:key" of {_item} to 5` | 2.15 |
| Action bar, titles to any recipients | `send action bar "…" to player` | 2.15 |
| MiniMessage text (`<gradient:…>`, `<rainbow>`) | directly in the text | 2.15 |
| Boss bars | `set {_bar} to a red boss bar with title "…"` | 2.16 |
| Delayed section | `wait 3 seconds:` with a block below it | 2.16 |
| Leashes, skull textures, tab priority | see docs | 2.16 |
| Subcommands, suggestions, choice arguments | see reference | 2.17 |
| Item model | `set item model of {_item} to "ns:id"` | 2.17 |
| `for` loops without an experiment | `for {_i}, {_v} in {list::*}:` | 2.14 |
| Potion effects as objects, particles with data | see reference | 2.14 |

SkBee is still needed for NBT, most item components, dialogs, fastboards, bounds, custom recipes, world creation, raytracing and teams.

### Deprecated in Skript, do not use

| Deprecated | Instead |
|---|---|
| `x-position of`, `x-loc of` | `x of`, `x-coordinate of` |
| `no damage ticks of` | `invulnerability time of` (a time span) |
| `entity size of` | `size of` |
| `book title of` | `title of` |
| `permission message:` in commands | leave it out |
| all region syntax (`on region enter`, `region at`, `can build`) | the addon `skript-worldguard`, or SkBee bounds |

## Setting up SkBee

- Only runs on Paper (or forks) and supports the latest three major versions of Skript and of Minecraft.
- Element groups can be disabled individually in `plugins/SkBee/config.yml`. If valid SkBee syntax is not recognized, check there first.
- Deprecated: `… property of …` (properties), `scoreboard of player` for lines (now `fastboard`), `structure "x"` (now `structure template`), bound coordinates (now bound locations).

## Working and debugging

- Scripts live in `plugins/Skript/scripts/`. Files whose name starts with `-` are disabled.
- `/sk reload <file>` reloads one file, `/sk reload scripts` all of them. `/sk info` shows versions and addons.
- `auto reload` as the top line reloads the file on every save (development only).
- `Can't understand this condition/effect`: the syntax is wrong, or an addon is missing or too old.
- `can't be … in this event`: the event value does not exist there.
- Conditional loading when an addon may be missing: `parse if plugin "SkBee" is enabled:`.
- To narrow a problem down, use `broadcast "%{_x}%"`. `<none>` means: not set.

## Looking things up

- Skript docs: https://docs.skriptlang.org (machine-readable: `/docs.json`)
- SkBee wiki: https://github.com/ShaneBeee/SkBee/wiki
- All addons, searchable: https://skripthub.net/docs/ (mind the version info)
