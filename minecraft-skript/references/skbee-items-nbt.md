# SkBee: NBT, Item Components, Attributes, Recipes

## NBT

### Which source?

| Expression | Contents |
|---|---|
| `nbt of X` | NBT of an item, entity or block |
| `full nbt of {_item}` | whole item including `id`, `count` and `components` |
| `custom nbt of X` | only custom data. On items this is the `minecraft:custom_data` component |
| `vanilla nbt of X` | only Minecraft data |
| `nbt copy of X` | copy, changes do not affect the original |
| `nbt from "{a:1b}"` | from text |
| `nbt of file "plugins/x/data.nbt"` | from a file, save with `save nbt file of {_n}` |

Since Minecraft 1.20.5, item NBT is organized into **components**. Old paths such as `display;Name` or `Enchantments` no longer exist.

### Reading, writing, deleting

Paths are separated by `;`. The type is always required:

```
set {_n} to custom nbt of player's tool
set int tag "stats;level" of {_n} to 3
set string tag "id" of {_n} to "blade"
set {_lvl} to int tag "stats;level" of {_n}
delete tag "stats" of {_n}

if custom nbt of player's tool has tag "id":
	send "Custom item"
```

Types: `byte`, `short`, `int`, `long`, `float`, `double`, `string`, `boolean`, `compound`, `uuid`, `byte array`, `int array` as well as the lists `int list`, `long list`, `float list`, `double list`, `string list` and `compound list`.

- Strings in SNBT need doubled quotation marks: `nbt from "{id:""blade""}"`.
- For entities and blocks, changes take effect immediately. To change an item, use the section:

```
modify custom nbt of player's tool:
	set int tag "kills" of nbt to (int tag "kills" of nbt) + 1

set {_n} to blank nbt compound:
	set string tag "owner" of nbt to "%uuid of player%"

spawn sheep at player with nbt nbt from "{NoAI:1b}"
give player diamond sword with custom nbt nbt from "{id:""blade""}"
send pretty nbt of player's tool
```

For simple custom values, Skript's `persistent data tag` is enough. NBT is needed for vanilla data, nested structures and files.

## Item components

Pattern: put the item in a variable, apply the component, give the item. All entries are optional unless noted otherwise.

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

| Component (`apply … component to`) | Important entries |
|---|---|
| `food` | `nutrition`, `saturation`, `can_always_eat`. Only edible together with `consumable` |
| `consumable` | `animation`, `consume_seconds`, `sound`, `has_consume_particles`, `on_consume_effects:` |
| `equippable` | `slot` (required, e.g. `head_slot`), `asset_id`, `allowed_entities`, `dispensable`, `swappable`, `damage_on_hurt` |
| `tool` | `default_mining_speed`, `damage_per_block`, `rules:` |
| `weapon` | `item_damage`, `disable_blocking` |
| `use cooldown` | `seconds`, `group` |
| `tooltip display` | `hide_tooltip`, `hidden_components` |
| `custom model data` | `floats`, `flags`, `strings`, `colors` |
| `profile` | `name`, `texture-value` |
| other sections | `attack range`, `blocks attacks`, `death protection`, `fireworks`, `instrument`, `jukebox playable`, `kinetic weapon`, `piercing weapon`, `potion contents`, `swing animation`, `use effects` |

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

Simple values without a section:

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

- `clear` removes the component entirely, including one that comes with the material. `reset` restores the material's default.
- Where an item may be placed or what it may break (adventure mode): `apply can break adventure predicate to {_i}:` with `blocks:`.

## Attributes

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

- The `id` is unique: reusing the same one replaces or fails instead of adding up.
- `transient` only lasts until the player is reloaded and is not saved.
- Custom modifiers on an item replace the material's default values.

## Recipes

```
on load:
	register shaped recipe:
		id: "mypack:blade"
		result: diamond sword named "<red>Blade"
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

- Others: `register new smoking|blasting|campfire recipe:`, `register brewing recipe:` (`id`, `result`, `ingredient`, `input`), smithing and transmute recipes, and as a single line `register new stone cutting recipe for diamond using diamond ore with id "mypack:x"`.
- A space in `shape` is an empty slot. Every row must be the same length, at most 3 × 3.
- An **exact** item as an ingredient (with name and data) is set as an item, any item of the material with `material choice of …`.
- Recipes are lost on `/minecraft:reload`. So put them in a function and call it in `on load` and `on server resources reload`.

```
remove minecraft recipe "minecraft:diamond_sword"
discover recipe "mypack:blade" for player
set {_all::*} to all recipes of iron ingot
set {_in::*} to ingredients of recipe "minecraft:diamond_sword"

on recipe discover:
	if event-string is "minecraft:diamond_block":
		cancel event
```
