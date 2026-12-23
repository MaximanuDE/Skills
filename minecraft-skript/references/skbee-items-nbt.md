# SkBee: NBT, Item-Komponenten, Attribute, Rezepte

## NBT

### Welche Quelle?

| Ausdruck | Inhalt |
|---|---|
| `nbt of X` | NBT von Item, Entity oder Block |
| `full nbt of {_item}` | ganzes Item samt `id`, `count` und `components` |
| `custom nbt of X` | nur eigene Daten. Beim Item ist das die Komponente `minecraft:custom_data` |
| `vanilla nbt of X` | nur Minecraft-Daten |
| `nbt copy of X` | Kopie, Änderungen wirken nicht auf das Original |
| `nbt from "{a:1b}"` | aus Text |
| `nbt of file "plugins/x/data.nbt"` | aus Datei, speichern mit `save nbt file of {_n}` |

Seit Minecraft 1.20.5 ist Item-NBT in **Komponenten** gegliedert. Alte Pfade wie `display;Name` oder `Enchantments` gibt es nicht mehr.

### Lesen, schreiben, löschen

Pfade trennt `;`. Der Typ gehört immer dazu:

```
set {_n} to custom nbt of player's tool
set int tag "stats;level" of {_n} to 3
set string tag "id" of {_n} to "blade"
set {_lvl} to int tag "stats;level" of {_n}
delete tag "stats" of {_n}

if custom nbt of player's tool has tag "id":
	send "Eigenes Item"
```

Typen: `byte`, `short`, `int`, `long`, `float`, `double`, `string`, `boolean`, `compound`, `uuid`, `byte array`, `int array` sowie die Listen `int list`, `long list`, `float list`, `double list`, `string list` und `compound list`.

- Texte im SNBT brauchen verdoppelte Anführungszeichen: `nbt from "{id:""blade""}"`.
- Bei Entities und Blöcken wirken Änderungen sofort. Zum Ändern eines Items den Abschnitt nutzen:

```
modify custom nbt of player's tool:
	set int tag "kills" of nbt to (int tag "kills" of nbt) + 1

set {_n} to blank nbt compound:
	set string tag "owner" of nbt to "%uuid of player%"

spawn sheep at player with nbt nbt from "{NoAI:1b}"
give player diamond sword with custom nbt nbt from "{id:""blade""}"
send pretty nbt of player's tool
```

Für einfache eigene Werte reicht Skripts `persistent data tag`. NBT braucht man für Vanilla-Daten, verschachtelte Strukturen und Dateien.

## Item-Komponenten

Muster: Item in Variable, Komponente anwenden, Item geben. Alle Einträge sind freiwillig, wenn nicht anders vermerkt.

```
set {_i} to 1 of golden carrot
apply food component to {_i}:
	nutrition: 6
	saturation: 8
	can_always_eat: true
apply consumable component to {_i}:
	animation: "drink"
	consume_seconds: 1.5 seconds
	on_consume_effects:
		apply -> potion effect of speed 2 for 10 seconds with probability 0.5
		apply -> clear all effects
apply use cooldown component to {_i}:
	seconds: 10 seconds
	group: "mypack:drinks"
give player {_i}
```

| Komponente (`apply … component to`) | Wichtige Einträge |
|---|---|
| `food` | `nutrition`, `saturation`, `can_always_eat`. Essbar nur zusammen mit `consumable` |
| `consumable` | `animation`, `consume_seconds`, `sound`, `has_consume_particles`, `on_consume_effects:` |
| `equippable` | `slot` (nötig, z. B. `head_slot`), `asset_id`, `allowed_entities`, `dispensable`, `swappable`, `damage_on_hurt` |
| `tool` | `default_mining_speed`, `damage_per_block`, `rules:` |
| `weapon` | `item_damage`, `disable_blocking` |
| `use cooldown` | `seconds`, `group` |
| `tooltip display` | `hide_tooltip`, `hidden_components` |
| `custom model data` | `floats`, `flags`, `strings`, `colors` |
| `profile` | `name`, `texture-value` |
| weitere Abschnitte | `attack range`, `blocks attacks`, `death protection`, `fireworks`, `instrument`, `jukebox playable`, `kinetic weapon`, `piercing weapon`, `potion contents`, `swing animation`, `use effects` |

```
apply tool component to {_i}:
	default_mining_speed: 1.5
	damage_per_block: 1
	rules:
		apply tool rule:
			blocks: minecraft block tag "minecraft:mineable/pickaxe"
			speed: 8
			correct_for_drops: true

apply equippable component to {_i}:
	slot: head_slot
	asset_id: "mypack:crown"
```

Einfache Werte ohne Abschnitt:

```
set item model of {_i} to "mypack:crown"
set max stack size component of {_i} to 16
set glint override of {_i} to true
set dyed color of {_i} to rgb(255, 120, 0)
set tooltip style of {_i} to "mypack:epic"
set enchantable component of {_i} to 15
clear food component of {_i}
reset food component of {_i}
if {_i} has item component minecraft:glider:
```

- `clear` entfernt die Komponente ganz, auch die vom Material mitgebrachte. `reset` stellt den Standard des Materials her.
- Wo ein Item platziert werden oder abbauen darf (Abenteuermodus): `apply can break adventure predicate to {_i}:` mit `blocks:`.

## Attribute

```
apply attribute modifier to {_i}:
	attribute: attack damage
	id: "mypack:blade_damage"
	slot: mainhand_slot_group
	amount: 6
	operation: add_number

apply transient attribute modifier to player:
	attribute: scale
	id: "mypack:big"
	amount: 1
	operation: add_number

remove attribute modifier with key "mypack:big" from player
```

- Die `id` ist eindeutig: dieselbe erneut zu verwenden ersetzt oder scheitert, statt zu addieren.
- `transient` gilt nur bis zum Neuladen des Spielers und wird nicht gespeichert.
- Eigene Modifikatoren am Item ersetzen die Standardwerte des Materials.

## Rezepte

```
on load:
	register shaped recipe:
		id: "mypack:blade"
		result: diamond sword named "<red>Klinge"
		shape: " d ", " d ", " s "
		group: "blades"
		category: "equipment"
		ingredients:
			set ingredient of "d" to diamond block
			set ingredient of "s" to stick

	register shapeless recipe:
		id: "mypack:string"
		result: 4 of string
		ingredients:
			add material choice of minecraft item tag "minecraft:wool" to ingredients

	register new furnace recipe:
		id: "mypack:glass"
		result: glass
		input: gravel
		cooktime: 10 seconds
		experience: 1
```

- Weitere: `register new smoking|blasting|campfire recipe:`, `register brewing recipe:` (`id`, `result`, `ingredient`, `input`), Schmiede- und Transmute-Rezepte sowie einzeilig `register new stone cutting recipe for diamond using diamond ore with id "mypack:x"`.
- Ein Leerzeichen in `shape` ist ein leeres Feld. Jede Zeile gleich lang, höchstens 3 × 3.
- Ein **exaktes** Item als Zutat (mit Namen und Daten) wird als Item gesetzt, ein beliebiges des Materials mit `material choice of …`.
- Rezepte gehen bei `/minecraft:reload` verloren. Deshalb in eine Funktion legen und sie in `on load` und `on server resources reload` aufrufen.

```
remove minecraft recipe "minecraft:diamond_sword"
discover recipe "mypack:blade" for player
set {_all::*} to all recipes of iron ingot
set {_in::*} to ingredients of recipe "minecraft:diamond_sword"

on recipe discover:
	if event-string is "minecraft:diamond_block":
		cancel event
```
