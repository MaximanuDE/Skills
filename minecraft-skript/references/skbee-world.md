# SkBee: Bounds, Tasks, Welten und mehr

## Bounds (Bereiche)

Ein Bound ist ein gespeicherter Quader mit ID, Besitzern, Mitgliedern und eigenen Werten.

```
create full bound with id "spawn" between {_a} and {_b}:
	set bound value "pvp" of event-bound to false

on bound enter with id "spawn":
	send action bar "<green>Spawn betreten" to player

on bound exit with id "spawn":
	send action bar "<red>Spawn verlassen" to player

on damage of a player:
	victim is within bound with id "spawn"
	cancel event
```

- `full` reicht über die ganze Welthöhe, `temporary` verschwindet beim Neustart.
- `all bounds at player`, `bound owners of {_b}`, `bound members of {_b}`, `bound value "k" of {_b}`.
- Eine ID gibt es pro Server einmal: vor dem Anlegen prüfen. `resize bound …`, `delete bound with id "spawn"`.
- Bounds schützen nichts von allein. Schutz schreibt man selbst in `on break`, `on place` und `on damage`.

## Tasks

Anders als bei `wait` läuft der Code unter dem Block sofort weiter:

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

- `async run 1 tick later:` nur zum Rechnen. Welt, Entities und Inventare dürfen async nicht angefasst werden.
- Zurück zum Hauptthread: innen `run 0 ticks later:`.
- Unter Folia den Kontext angeben: `run 1 second later for player:` oder `run 1 second later at {_loc}:`. `globally` nur für Aufgaben ohne Ort.

## Switch

```
switch type of event-block:
	case diamond ore, deepslate diamond ore:
		send "Diamant"
	case coal ore -> send "Kohle"
	default -> send "Etwas anderes"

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

`ray size` macht den Strahl dicker und das Treffen leichter. Vor Gebrauch jeweils `is set` prüfen.

## Welten

```
set {_w} to new world creator:
	key: "mypack:arena"
	world_type: flat
	environment: normal
	structures: false
	load_on_start: true
load world from world creator {_w}

set {_c} to a new world creator named "arena_2" to copy world "arena"
load world from world creator {_c}

unload world "arena_2" and don't save
delete world file for world "arena_2"
```

Vor dem Entladen alle Spieler hinausteleportieren. Welten zu laden hält den Server spürbar an, also nicht mitten im Spiel in einer Schleife.

### Eigener Generator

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

`chunk gen` arbeitet mit Koordinaten 0 bis 15 innerhalb des Chunks. Zugewiesen wird mit `set chunk generator of {_w} to chunk generator with id "void"`, bevor die Welt geladen wird.

## Strukturen

```
set {_s} to structure template with id "mypack:house"
fill structure template {_s} between {_a} and {_b}
save structure template {_s}
place structure template {_s} at location of player
if structure template "mypack:house" exists:
```

## Entities, Blöcke, Chunks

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

`make {_mob} damage player by 4` nennt den Verursacher, dadurch stimmen Todesmeldung und `attacker`.

## Gewichteter Zufall

```
set {_loot} to new weighted list
add 1 of diamond to {_loot} with weight 1
add 4 of coal to {_loot} with weight 20
give player random weighted element of {_loot}
```

## Händler

```
set {_m} to new merchant named "Händler"
set {_r} to merchant recipe with result diamond sword with max uses 10
set ingredients of merchant recipe {_r} to 5 of emerald
add {_r} to merchant recipes of {_m}
open merchant {_m} to player
```

## Serverwechsel mit Cookie

```
store cookie "ok" with key "mypack:from" on player
transfer player to server "lobby.example.net"

on connect:
	if player is transferred:
		retrieve cookie with key "mypack:from" from player:
			if transfer cookie is not "ok":
				kick player due to "<red>Ungültiger Wechsel"
```

Cookies liegen beim Client und lassen sich fälschen. Für echte Sicherheit einen zufälligen Einmalwert nutzen, den beide Server kennen.

## Nützliche Events

`on custom click`, `on server resources reload`, `on entity added to world`, `on entity change block`, `on entity pose change`, `on player attempt item pickup`, `on player pickup xp`, `on player item cooldown`, `on player shear block`, `on recipe discover`, `on crafter craft`, `on trade select`, `on advancement done`, `on world gamerule change`, `on block damage abort`, `on moisture change`, `on spawner spawn`, `on server tick start`, `every 2 seconds async:`.

## Tickrate

`set server tick rate to 10`, `set server frozen state to true`, `step game 10 ticks`, `request game to sprint 100 ticks`.
