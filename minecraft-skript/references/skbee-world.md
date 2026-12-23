# SkBee: Bounds, Tasks, Worlds and More

## Bounds (regions)

A bound is a saved cuboid with an ID, owners, members and custom values.

```
create full bound with id "spawn" between {_a} and {_b}:
	set bound value "pvp" of event-bound to false

on bound enter with id "spawn":
	send action bar "<green>Entered spawn" to player

on bound exit with id "spawn":
	send action bar "<red>Left spawn" to player

on damage of a player:
	victim is within bound with id "spawn"
	cancel event
```

- `full` spans the entire world height, `temporary` disappears on restart.
- `all bounds at player`, `bound owners of {_b}`, `bound members of {_b}`, `bound value "k" of {_b}`.
- An ID exists only once per server: check before creating. `resize bound …`, `delete bound with id "spawn"`.
- Bounds do not protect anything by themselves. Write the protection yourself in `on break`, `on place` and `on damage`.

## Tasks

Unlike with `wait`, the code below the block continues immediately:

```
on explode:
	loop exploded blocks:
		set {_loc} to location of loop-block
		set {_data} to block data of loop-block
		run 2 seconds later:
			set block at {_loc} to {_data}

run 0 ticks later repeating every 1 second and store id in {_id}:
	add 1 to {_n}
	if {_n} > 10:
		stop task with id {_id}

while event-entity is valid repeating every 1 second:
	set target of event-entity to nearest player in radius 15 around event-entity
```

- `async run 1 tick later:` only for computation. Worlds, entities and inventories must not be touched async.
- Back to the main thread: `run 0 ticks later:` inside it.
- On Folia, specify the context: `run 1 second later for player:` or `run 1 second later at {_loc}:`. `globally` only for tasks without a location.

## Switch

```
switch type of event-block:
	case diamond ore, deepslate diamond ore:
		send "Diamond"
	case coal ore -> send "Coal"
	default -> send "Something else"

function roman(i: number) :: string:
	return switch return {_i}:
		case 1 -> "I"
		case 2 -> "II"
		default -> "?"
```

## Raytrace

```
set {_ray} to ray trace from player with max distance 30 with ray size 0.2 while ignoring passable blocks
set {_hit} to hit entity of {_ray}
set {_block} to hit block of {_ray}
set {_loc} to hit location of {_ray}
set {_face} to hit blockface of {_ray}
```

`ray size` makes the ray thicker and hitting easier. Check each value with `is set` before use.

## Worlds

```
set {_w} to new world creator:
	key: "mypack:arena"
	world_type: flat
	environment: normal
	structures: false
	load_on_start: true
load world from world creator {_w}

set {_world} to world of player
set {_c} to a new world creator with key "mypack:arena_2" to copy {_world}
load world from world creator {_c}

unload world {_world} and don't save
set {_key} to namespaced key from "mypack:arena_2"
delete world file for world with key {_key}
```

`copy` takes over seed and settings, `clone` also the built blocks. Always address custom worlds by key. Since Minecraft 26.1, `world creator named "…"` triggers a warning and deleting by name is an error.

Teleport all players out before unloading. Loading worlds noticeably freezes the server, so do not do it in a loop in the middle of the game.

### Custom generator

```
register chunk generator with id "void":
	vanilla decor: false
	vanilla caves: false
	vanilla structures: false
	vanilla mobs: false
	chunk gen:
		if chunkdata chunk x = 0:
			if chunkdata chunk z = 0:
				set chunkdata blocks within vector(0, 64, 0) and vector(15, 64, 15) to stone[]
	biome gen:
		set chunkdata biome to plains
```

`chunk gen` works with coordinates 0 to 15 within the chunk. Assign it with `set chunk generator of {_w} to chunk generator with id "void"` before the world is loaded.

## Structures

```
set {_s} to structure template with id "mypack:house"
fill structure template {_s} between {_a} and {_b}
save structure template {_s}
place structure template {_s} at location of player
if structure template "mypack:house" exists:
```

## Entities, blocks, chunks

```
mc spawn "minecraft:breeze" at player:
	set gravity of entity to false

make target entity start using item in main hand slot
make {_mob} damage player by 4
play hurt animation on player
make player see hand slot of target entity as diamond sword
make all mobs disappear from player
break {_blocks::*} with effects and with xp using player's tool
async load chunk at 10, 10 in world "world" with ticket
give or drop {_items::*} to player
```

`make {_mob} damage player by 4` names the source of the damage, so the death message and `attacker` are correct.

## Weighted random

```
set {_loot} to new weighted list
add 1 of diamond to {_loot} with weight 1
add 4 of coal to {_loot} with weight 20
give player random weighted element of {_loot}
```

## Merchants

```
set {_m} to new merchant named "Merchant"
set {_r} to merchant recipe with result diamond sword with max uses 10
set ingredients of merchant recipe {_r} to 5 of emerald
add {_r} to merchant recipes of {_m}
open merchant {_m} to player
```

## Server transfer with a cookie

```
store cookie "ok" with key "mypack:from" on player
transfer player to server "lobby.example.net"

on connect:
	if player is transferred:
		retrieve cookie with key "mypack:from" from player:
			if transfer cookie is not "ok":
				kick player due to "<red>Invalid transfer"
```

Cookies are stored on the client and can be forged. For real security, use a random one-time value that both servers know.

## Useful events

`on custom click`, `on server resources reload`, `on entity added to world`, `on entity change block`, `on entity pose change`, `on player attempt item pickup`, `on player pickup xp`, `on player item cooldown`, `on player shear block`, `on recipe discover`, `on crafter craft`, `on trade select`, `on advancement done`, `on world gamerule change`, `on block damage abort`, `on moisture change`, `on spawner spawn`, `on server tick start`, `every 2 seconds async:`.

## Tick rate

`set server tick rate to 10`, `set server frozen state to true`, `step game 10 ticks`, `request game to sprint 100 ticks`.
