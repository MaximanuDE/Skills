---
name: minecraft-datapacks
description: Create data packs and their accompanying resource packs for Minecraft Java, current as of 26.4. Load when working with pack.mcmeta, .mcfunction, commands, recipes, loot tables, advancements, predicates, tags, macros, scoreboards, storage, item_model or item components in commands.
---

# Data packs

As of: **Minecraft Java 26.4.1**. Reference: https://minecraft.wiki (check which version a page covers).

Formats change with almost every version. **Clarify the target version first**, then write.

## Pack formats

| Minecraft | Data pack | Resource pack |
|---|---|---|
| 26.4, 26.4.1 | 129 | 104 |
| 26.3 | 121 | 97.1 |
| 26.2 | 107.1 | 88 |
| 26.1 to 26.1.x | 101.1 | 84 |
| 1.21.11 | 94.1 | 75 |
| 1.21.9 to 1.21.10 | 88 | 69 |
| 1.21.7 to 1.21.8 | 81 | 64 |
| 1.21.6 | 80 | 63 |
| 1.21.5 | 71 | 55 |
| 1.21.4 | 61 | 46 |
| 1.21.2 to 1.21.3 | 57 | 42 |
| 1.21 to 1.21.1 | 48 | 34 |
| 1.20.5 to 1.20.6 | 41 | 32 |

`pack.mcmeta` from 1.21.9:

```json
{
  "pack": {
    "description": "My data pack",
    "min_format": 121,
    "max_format": 129
  }
}
```

Write a minor version as a list: `"min_format": [107, 1]`. `pack_format` and `supported_formats` are only needed in addition if versions before 1.21.9 are supported too.
Handle differences between versions with `overlays`:

```json
"overlays": {"entries": [{"directory": "v129", "min_format": 129, "max_format": 129}]}
```

## Folders

```
mypack/
├── pack.mcmeta
└── data/
    ├── minecraft/tags/function/load.json
    ├── minecraft/tags/function/tick.json
    └── mypack/
        ├── function/           .mcfunction
        ├── recipe/
        ├── loot_table/
        ├── advancement/
        ├── predicate/
        ├── item_modifier/
        ├── tags/block/  tags/item/  tags/entity_type/
        ├── dialog/  damage_type/  enchantment/
        └── worldgen/  dimension/
```

Since 1.21, all folders are named in the **singular** (`function`, not `functions`). Names: only lowercase letters, digits, `_`, `-`, `.`, `/`.

`load.json` and `tick.json`:

```json
{"values": ["mypack:load"]}
```

- `/reload` reloads functions, recipes, loot tables, advancements and tags.
- Registries such as `dialog`, `enchantment`, `damage_type`, `worldgen` and `dimension` require a world restart.

## Functions

```mcfunction
# mypack:load
scoreboard objectives add mp.kills playerKillCount
scoreboard objectives add mp.tmp dummy

# mypack:tick
execute as @a[scores={mp.kills=10..}] at @s run function mypack:reward
```

- One command per line, without `/`. Comments start with `#`. A `\` at the end of a line continues it.
- `execute as` changes the executor, `at @s` the position. You usually need both.
- Once `as` is set, use `@s` instead of `@a` again.
- `return run …`, `return 1` and `return fail` end the function early.

```mcfunction
execute unless entity @s[tag=mp.ready] run return fail
execute if score @s mp.kills matches 10.. run function mypack:win
execute store result score #count mp.tmp if entity @a
execute if predicate mypack:is_raining run say Rain
schedule function mypack:later 5s replace
```

Arithmetic: `scoreboard players operation @s mp.tmp += #bonus mp.tmp`. Store constants as fake players with `#`. 26.4 also has the `compute` command.

### Storage and macros

```mcfunction
data modify storage mypack:main player set value {name: "Alex", level: 3}
data get storage mypack:main player.level
function mypack:give with storage mypack:main player
```

`mypack:give`, macro lines start with `$`:

```mcfunction
$say $(name) is level $(level)
$scoreboard players set @s mp.tmp $(level)
```

Macro lines are parsed again for each set of values. Avoid them in `tick` with constantly changing values, and never insert unchecked player text.

## New and renamed commands

- New in recent versions: `rotate`, `dialog`, `waypoint`, `fetchprofile`, `stopwatch`, `version`, `swing`, `posteffect`, `compute`, `test`.
- Since 1.21.11, game rules are written with underscores: `keep_inventory`, `mob_griefing`, `advance_time`, `spawn_mobs`, `random_tick_speed`. Old names such as `keepInventory` fail.

## Items

Since 1.20.5, data is stored in components, no longer in `{…}`:

```mcfunction
give @s diamond_sword[custom_name={text:"Blade",color:"red",italic:false},lore=[{text:"Sharp"}],enchantments={sharpness:5},custom_data={mypack:{id:"blade"}},item_model="mypack:blade",unbreakable={}]

execute if items entity @s weapon.mainhand *[custom_data~{mypack:{id:"blade"}}] run say Custom item
clear @s *[custom_data~{mypack:{id:"blade"}}] 1
item modify entity @s weapon.mainhand mypack:add_damage
```

- `=` requires exactly this value, `~` checks whether it is contained. `!food` inside the brackets removes a component.
- Important components: `max_stack_size`, `max_damage`, `food` with `consumable`, `equippable`, `tool`, `weapon`, `use_cooldown`, `attribute_modifiers`, `tooltip_display`, `profile`, `dyed_color`.

### Custom appearance (resource pack)

`assets/mypack/items/blade.json`:

```json
{"model": {"type": "minecraft:model", "model": "mypack:item/blade"}}
```

Also add `assets/mypack/models/item/blade.json` with `parent` `minecraft:item/handheld` and the texture `assets/mypack/textures/item/blade.png`. This replaces the old way with `custom_model_data` and `overrides`. Conditional models: types `minecraft:condition`, `minecraft:select`, `minecraft:range_dispatch`.

## Text

Since 1.21.5, text is SNBT instead of JSON in quotation marks:

```mcfunction
tellraw @a [{text:"Click ",color:"gold"},{text:"here",click_event:{action:"run_command",command:"/trigger menu"},hover_event:{action:"show_text",value:"Opens the menu"}}]
title @a title {text:"Round 1",bold:true}
```

Up to 1.21.4 it was `clickEvent`, `hoverEvent` and `value` instead of `command`.
Players without permissions run functions via `trigger`: an objective of type `trigger`, enabled with `scoreboard players enable @a menu`.

## Recipe

```json
{
  "type": "minecraft:crafting_shaped",
  "category": "equipment",
  "pattern": [" d ", " d ", " s "],
  "key": {"d": "minecraft:diamond", "s": "#minecraft:planks"},
  "result": {
    "id": "minecraft:diamond_sword",
    "count": 1,
    "components": {"minecraft:item_model": "mypack:blade"}
  }
}
```

Since 1.21.2, ingredients are plain strings; since 1.20.5, the result uses `id` instead of `item`. Only the material counts as an ingredient: a recipe cannot require items with specific components.

## Loot table

Up to 26.3:

```json
{
  "type": "minecraft:block",
  "pools": [{
    "rolls": 1,
    "entries": [{
      "type": "minecraft:item",
      "name": "minecraft:diamond",
      "functions": [{"function": "minecraft:set_count", "count": {"min": 1, "max": 3}}]
    }],
    "conditions": [{"condition": "minecraft:survives_explosion"}]
  }]
}
```

**From 26.4** the fields are renamed: `conditions` (list) becomes `condition` (exactly one, an object with `type` or the ID of a predicate), `functions` becomes `modifier`, each with `type`:

```json
{
  "type": "minecraft:item",
  "name": "minecraft:diamond",
  "modifier": [{"type": "minecraft:set_count", "count": {"min": 1, "max": 3}}],
  "condition": {"type": "minecraft:random_chance", "chance": 0.5}
}
```

Combine multiple conditions with `minecraft:all_of` and `terms`. 26.4 also strictly checks whether a condition is possible at all in the given context.

## Advancement

```json
{
  "display": {
    "icon": {"id": "minecraft:diamond"},
    "title": "Rich",
    "description": "Find a diamond",
    "frame": "goal"
  },
  "criteria": {
    "got": {
      "trigger": "minecraft:inventory_changed",
      "conditions": {"items": [{"items": "minecraft:diamond"}]}
    }
  },
  "rewards": {"function": "mypack:reward"}
}
```

Without `display` it stays invisible and serves as an event trigger. To make it fire again, call `advancement revoke @s only mypack:event` in the function. This is cheaper than polling everything in `tick`.

## Performance

- Filter by type and distance first: `@e[type=marker,tag=mp.spawn,distance=..16]`.
- Do not work every tick if every 10 ticks is enough: use a function that calls itself with `schedule`.
- NBT checks (`nbt={…}`) are expensive. Prefer tags, scores, predicates or `if items`.
- Use `marker` and `interaction` instead of armor stands, `item_display` and `text_display` for displays.

## Debugging

- Run `/reload`, then read the server log. One faulty line discards the **entire** function.
- `/datapack list` shows whether the pack is loaded.
- Type `/function mypack:x`: if the suggestion is missing, the function was not loaded.
- Vanilla files as templates: https://github.com/misode/mcmeta, generators: https://misode.github.io
