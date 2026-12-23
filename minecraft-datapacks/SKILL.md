---
name: minecraft-datapacks
description: Datapacks und zugehörige Resource Packs für Minecraft Java erstellen, Stand 26.4. Laden bei pack.mcmeta, .mcfunction, Commands, Rezepten, Loot-Tables, Advancements, Prädikaten, Tags, Macros, Scoreboards, storage, item_model oder Item-Komponenten im Befehl.
---

# Datapacks

Stand: **Minecraft Java 26.4.1**. Nachschlagen: https://minecraft.wiki (dort auf die Version achten).

Formate ändern sich mit fast jeder Version. **Zuerst die Zielversion klären**, dann schreiben.

## Pack-Formate

| Minecraft | Datapack | Resource Pack |
|---|---|---|
| 26.4, 26.4.1 | 129 | 104 |
| 26.3 | 121 | 97.1 |
| 26.2 | 107.1 | 88 |
| 26.1 bis 26.1.x | 101.1 | 84 |
| 1.21.11 | 94.1 | 75 |
| 1.21.9 bis 1.21.10 | 88 | 69 |
| 1.21.7 bis 1.21.8 | 81 | 64 |
| 1.21.6 | 80 | 63 |
| 1.21.5 | 71 | 55 |
| 1.21.4 | 61 | 46 |
| 1.21.2 bis 1.21.3 | 57 | 42 |
| 1.21 bis 1.21.1 | 48 | 34 |
| 1.20.5 bis 1.20.6 | 41 | 32 |

`pack.mcmeta` ab 1.21.9:

```json
{
  "pack": {
    "description": "Mein Datapack",
    "min_format": 121,
    "max_format": 129
  }
}
```

Eine Unterversion schreibt man als Liste: `"min_format": [107, 1]`. `pack_format` und `supported_formats` braucht es nur zusätzlich, wenn auch Versionen vor 1.21.9 unterstützt werden.
Unterschiede zwischen Versionen löst man mit `overlays`:

```json
"overlays": {"entries": [{"directory": "v129", "min_format": 129, "max_format": 129}]}
```

## Ordner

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

Seit 1.21 heißen alle Ordner in der **Einzahl** (`function`, nicht `functions`). Namen: nur Kleinbuchstaben, Ziffern, `_`, `-`, `.`, `/`.

`load.json` und `tick.json`:

```json
{"values": ["mypack:load"]}
```

- `/reload` lädt Funktionen, Rezepte, Loot-Tables, Advancements und Tags neu.
- Registries wie `dialog`, `enchantment`, `damage_type`, `worldgen` und `dimension` brauchen einen Neustart der Welt.

## Funktionen

```mcfunction
# mypack:load
scoreboard objectives add mp.kills playerKillCount
scoreboard objectives add mp.tmp dummy

# mypack:tick
execute as @a[scores={mp.kills=10..}] at @s run function mypack:reward
```

- Ein Befehl pro Zeile, ohne `/`. Kommentare beginnen mit `#`. Ein `\` am Zeilenende setzt fort.
- `execute as` ändert den Ausführenden, `at @s` die Position. Meist braucht man beides.
- Auf `@s` statt noch einmal auf `@a` zugreifen, sobald `as` gesetzt ist.
- `return run …`, `return 1` und `return fail` beenden die Funktion vorzeitig.

```mcfunction
execute unless entity @s[tag=mp.ready] run return fail
execute if score @s mp.kills matches 10.. run function mypack:win
execute store result score #count mp.tmp if entity @a
execute if predicate mypack:is_raining run say Regen
schedule function mypack:later 5s replace
```

Rechnen: `scoreboard players operation @s mp.tmp += #bonus mp.tmp`. Feste Zahlen als erfundene Spieler mit `#` speichern. 26.4 hat außerdem den Befehl `compute`.

### Speicher und Macros

```mcfunction
data modify storage mypack:main player set value {name: "Alex", level: 3}
data get storage mypack:main player.level
function mypack:give with storage mypack:main player
```

`mypack:give`, Zeilen mit Macro beginnen mit `$`:

```mcfunction
$say $(name) hat Level $(level)
$scoreboard players set @s mp.tmp $(level)
```

Macro-Zeilen werden je Wertesatz neu eingelesen. In `tick` mit ständig wechselnden Werten vermeiden, und nie ungeprüften Spielertext einsetzen.

## Neue und umbenannte Befehle

- Neu in den letzten Versionen: `rotate`, `dialog`, `waypoint`, `fetchprofile`, `stopwatch`, `version`, `swing`, `posteffect`, `compute`, `test`.
- Spielregeln heißen seit 1.21.11 mit Unterstrich: `keep_inventory`, `mob_griefing`, `advance_time`, `spawn_mobs`, `random_tick_speed`. Alte Namen wie `keepInventory` schlagen fehl.

## Items

Seit 1.20.5 stehen Daten in Komponenten, nicht mehr in `{…}`:

```mcfunction
give @s diamond_sword[custom_name={text:"Klinge",color:"red",italic:false},lore=[{text:"Scharf"}],enchantments={sharpness:5},custom_data={mypack:{id:"blade"}},item_model="mypack:blade",unbreakable={}]

execute if items entity @s weapon.mainhand *[custom_data~{mypack:{id:"blade"}}] run say Eigenes Item
clear @s *[custom_data~{mypack:{id:"blade"}}] 1
item modify entity @s weapon.mainhand mypack:add_damage
```

- `=` verlangt genau diesen Wert, `~` prüft auf Enthaltensein. `!food` in der Klammer entfernt eine Komponente.
- Wichtige Komponenten: `max_stack_size`, `max_damage`, `food` mit `consumable`, `equippable`, `tool`, `weapon`, `use_cooldown`, `attribute_modifiers`, `tooltip_display`, `profile`, `dyed_color`.

### Eigenes Aussehen (Resource Pack)

`assets/mypack/items/blade.json`:

```json
{"model": {"type": "minecraft:model", "model": "mypack:item/blade"}}
```

Dazu `assets/mypack/models/item/blade.json` mit `parent` `minecraft:item/handheld` und die Textur `assets/mypack/textures/item/blade.png`. Das ersetzt den alten Weg mit `custom_model_data` und `overrides`. Bedingte Modelle: Typen `minecraft:condition`, `minecraft:select`, `minecraft:range_dispatch`.

## Text

Seit 1.21.5 sind Texte SNBT statt JSON in Anführungszeichen:

```mcfunction
tellraw @a [{text:"Klick ",color:"gold"},{text:"hier",click_event:{action:"run_command",command:"/trigger menu"},hover_event:{action:"show_text",value:"Öffnet das Menü"}}]
title @a title {text:"Runde 1",bold:true}
```

Bis 1.21.4 hieß es `clickEvent`, `hoverEvent` und `value` statt `command`.
Spieler ohne Rechte lösen Funktionen über `trigger` aus: Objective vom Typ `trigger`, mit `scoreboard players enable @a menu` freischalten.

## Rezept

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

Zutaten sind seit 1.21.2 einfache Texte, das Ergebnis nutzt seit 1.20.5 `id` statt `item`. Als Zutat zählt nur das Material: Items mit bestimmten Komponenten kann ein Rezept nicht verlangen.

## Loot-Table

Bis 26.3:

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

**Ab 26.4** sind die Felder umbenannt: `conditions` (Liste) wird zu `condition` (genau eine, Objekt mit `type` oder ID eines Prädikats), `functions` wird zu `modifier`, jeweils mit `type`:

```json
{
  "type": "minecraft:item",
  "name": "minecraft:diamond",
  "modifier": [{"type": "minecraft:set_count", "count": {"min": 1, "max": 3}}],
  "condition": {"type": "minecraft:random_chance", "chance": 0.5}
}
```

Mehrere Bedingungen verbindet `minecraft:all_of` mit `terms`. 26.4 prüft außerdem streng, ob eine Bedingung im jeweiligen Kontext überhaupt möglich ist.

## Advancement

```json
{
  "display": {
    "icon": {"id": "minecraft:diamond"},
    "title": "Reich",
    "description": "Finde einen Diamanten",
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

Ohne `display` bleibt es unsichtbar und dient als Event-Auslöser. Damit es wieder feuert, in der Funktion `advancement revoke @s only mypack:event` aufrufen. Das ist sparsamer, als in `tick` alles abzufragen.

## Leistung

- Zuerst nach Typ und Entfernung filtern: `@e[type=marker,tag=mp.spawn,distance=..16]`.
- Nicht jeden Tick arbeiten, wenn alle 10 Ticks reichen: Funktion, die sich mit `schedule` selbst aufruft.
- NBT-Abfragen (`nbt={…}`) sind teuer. Lieber Tags, Scores, Prädikate oder `if items`.
- `marker` und `interaction` statt Rüstungsständer nutzen, `item_display` und `text_display` für Anzeigen.

## Fehler suchen

- `/reload` und dann das Server-Log lesen. Eine fehlerhafte Zeile verwirft die **ganze** Funktion.
- `/datapack list` zeigt, ob das Pack geladen ist.
- `/function mypack:x` in der Eingabe: Fehlt der Vorschlag, wurde sie nicht geladen.
- Vanilla-Dateien als Vorlage: https://github.com/misode/mcmeta, Generatoren: https://misode.github.io
