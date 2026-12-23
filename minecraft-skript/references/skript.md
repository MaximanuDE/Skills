# Skript 2.17: Syntax in Detail

## Commands

Since 2.17, Skript uses Minecraft's Brigadier system. The client checks and colors arguments live.

```
command /home:
	aliases: /h
	description: Manages your homes
	permission: homes.use
	executable by: players

	subcommand set <name: text>:
		trigger:
			set {homes::%uuid of player%::%{_name}%} to location of player
			send "<green>Home %{_name}% set"

	subcommand <name: text>:
		suggestions:
			set suggestions for the text argument to indices of {homes::%uuid of player%::*}
		trigger:
			if {homes::%uuid of player%::%{_name}%} is not set:
				fail the command execution with the error message "This home does not exist."
			teleport player to {homes::%uuid of player%::%{_name}%}
```

| Building block | Meaning |
|---|---|
| `<text>`, `<player>`, `<integer>` | Required argument, accessed with `arg-1`, `text argument`, `player argument` |
| `[<text>]` | optional, check with `arg-1 is set` before use |
| `<name: text>` | named, available as `{_name}` |
| `<x: number between 1 and 10>` | range, also `above 5` and `below 5`, only for single numbers |
| `<players>` | plural, accessed as a list |
| `[<integer = 1>]` | optional with a default value |
| `(add\|remove)` | choice, accessed with `the choice argument` or `choice arg-1` |

- Entries: `aliases`, `description`, `usage`, `prefix`, `permission`, `executable by` (`players`, `operators`, `console`, `blocks`), `cooldown`, `cooldown message`, `cooldown bypass`, `cooldown storage`, `suggestions`, `trigger`, `subcommand …`, `subcommands …` (group without its own `trigger`).
- `aliases`, `description` and `prefix` only exist on the main command. A subcommand may not allow more senders than its parent command.
- **`permission message` is deprecated:** the client is no longer shown commands it has no permission for.
- These texts are written **without quotation marks**: `cooldown message: Wait another %remaining time%.`
- `sender` is whoever sends the command, `executor` is whoever it runs as (`/execute as`).
- Suggestions per argument: `set arg-1's suggestions to "a" and "b"`, `add "c" to the suggestions for the text argument`. Use `current input` and arguments that are already set to make them context-dependent. `disable filtering for the text argument's suggestions` shows them unfiltered.
- Minecraft only allows unquoted text with `A-Z 0-9 _ - . +`. Umlauts and similar characters need `"…"` in the input or `enable lenient text arguments: true` in `config.sk`.

Running commands: `make player execute command "/spawn"`, `execute console command "/say hi"`.

## Events

```
on right click on a chest:
on break of diamond ore:
on damage of a player:
	attacker is a player
	set damage to damage * 0.5
on death of a zombie:
	clear drops
	add 1 diamond to drops
on inventory click:
on region enter:            # only with a region plugin
every 5 minutes:
at 18:00:                   # Minecraft time in all worlds
on load:
on unload:
on any chat with priority lowest:   # cancelled events too
```

Values: `player`, `event-block`, `event-entity`, `event-item`, `attacker`, `victim`, `clicked block`, `event-location`. `past event-block` and `future event-block` return the state before and after, provided the event knows it.

## Conditions

```
if all:
	player is sneaking
	player's tool is a diamond sword
then:
	send "Ready"
else if any:
	player is op
	player has permission "x.y"
then:
	send "Allowed anyway"
else:
	send "No"

chance of 25%
set {_x} to {_a} ? "Default"                       # default if not set
set {_y} to "yes" if player is op, else "no"
```

## Lists and loops

```
add player to {queue::*}
remove player from {queue::*}
if {queue::*} contains player:
size of {queue::*}
first 3 elements of {top::*}
random element of {queue::*}
indices of {coins::*}
sort {_n::*} in descending order
set {_top::*} to sorted indices of {coins::*} in descending order

for {_i}, {_uuid} in {_top::*}:
	{_i} parsed as integer <= 10
	send "%{_i}%. %{coins::%{_uuid}%}%"

loop 5 times:
	send "%loop-number%"
```

Without a loop, with `input` for the respective element:

```
set {_staff::*} to all players where [player input has permission "staff"]
transform {_n::*} using input * 2
set {_names::*} to {_players::*} transformed using ["%input%"]
set {_sum} to {_n::*} reduced with [reduced value + input]
filter {_n::*} to match any:
	input < 5
	input > 10
all players except player
recursive {data::*}
```

## Functions

```
function heal(p: player, amount: number = 10):
	heal {_p} by {_amount} / 2

local function apple(n: integer) :: item:
	return {_n} of apple
```

- `local` limits the function to the file. Lists work with the plural: `function total(n: numbers) :: number:`, inside it `{_n::*}`.
- No `wait` before a `return`: the caller does not wait.

## Text

- Since 2.15, Skript understands MiniMessage: `<red>`, `<#ff8800>`, `<bold>`, `<gradient:red:gold>…</gradient>`, `<rainbow>`, `<reset>`. Old codes (`&c`) still work; use tags in new code.
- Only **safe** tags (colors, styles) work automatically. Click and hover tags need `formatted`:

```
send formatted "<click:run_command:'/spawn'><hover:show_text:'Go to spawn'>[Spawn]" to player
```

- Never output text from players with `formatted`. `uncolored {_s}` and `unformatted {_s}` remove tags, `raw "…"` outputs them unchanged.

```
send title "<gold>Level up" with subtitle "Level %{_lvl}%" to player for 3 seconds with fade in 5 ticks and fade out 5 ticks
send action bar "<yellow>%health of player% HP" to player
replace all "a" with "b" in {_s}
set {_s} to "Hello [name]" where "[name]" is replaced with "%player%"
set {_parts::*} to split {_s} at ","
set {_s} to join {_parts::*} with ", "
uppercase {_s}
length of {_s}
```

## GUI

```
command /menu:
	executable by: players
	trigger:
		set {_gui} to a new chest inventory with 3 rows named "<dark_gray>Menu"
		set slot 13 of {_gui} to diamond named "<aqua>Reward" with lore "<gray>Click me"
		set {-menu::%uuid of player%} to {_gui}
		open {_gui} to player

on inventory click:
	event-inventory is {-menu::%uuid of player%}
	cancel event
	if index of event-slot is 13:
		give player 1 diamond
		close player's inventory

on inventory close:
	delete {-menu::%uuid of player%}
```

Identify GUIs by the inventory object, not by the title: a player can imitate the title with an anvil. Slots count from 0.

## Items

```
set {_i} to diamond sword of sharpness 5 and unbreaking 3 named "<red>Blade" with lore "Line 1" and "Line 2"
set {_i} to {_i} with item flags hide enchants and hide attributes
set {_i} to {_i} with model "mypack:blade"
set custom model data of {_i} to 3
set {_i} to unbreakable {_i}
set persistent data tag "mypack:id" of {_i} to "blade"
if persistent data tag "mypack:id" of player's tool is "blade":
```

Identify custom items by persistent data, never by name or lore.
`skull of player` returns a head.

## Entities, displays, particles

```
spawn a zombie at location of player:
	set max health of entity to 40
	set health of entity to 40
	set display name of entity to "<red>Boss"

spawn a text display at location of player:
	set text of entity to "<yellow>Welcome"
	set billboard of entity to center
	set display scale of entity to vector(2, 2, 2)

apply speed 2 to player for 30 seconds
apply (potion effect of slowness 3 for 10 seconds) to player
draw 20 red dust particles at player
draw 5 flame particles with an offset of vector(0.5, 0.5, 0.5) at player
play sound "entity.player.levelup" at volume 1 at pitch 1.2 to player
push player upwards at speed 1
```

Health values are halved in Skript: `health of player` 10 means the full 20 HP.

## Boss bar

```
set {_bar} to a new keyed red boss bar with key "mypack:event" titled "<red>Dragon"
set progress of {_bar} to 50%
add player to viewers of {_bar}
wait 10 seconds
remove player from viewers of {_bar}

set title of boss bar with key "mypack:event" to "Phase 2"
```

## Damage source

```
damage player by 5 using a custom damage source:
	set the damage type to magic
	set the causing entity to {_attacker}
```

## Experiments

Enable per file at the very top:

| Line | Purpose | Status |
|---|---|---|
| `using type hints` | Type errors for local variables already at load time | experimental |
| `using error catching` | `catch runtime errors:` and `last caught runtime errors` | experimental |
| `using queues` | `a queue of …`, take elements out with `first element of` | experimental |
| `using reflection` | Scripts and functions as objects, `run {_f} with arguments …` | stable |
| `using equippable components` | Skript's own equippable syntax | experimental |

`for` loops and damage sources are regular syntax and need no `using`.

## Performance

- Keep global values that change constantly (cooldowns, positions) as `{-…}`: those are not saved.
- `loop all blocks in radius 20` covers more than 30,000 blocks. Keep the radius small or spread the work over ticks.
- Avoid `every tick`. An event or `every 5 ticks` is usually enough.
- Cooldown by date instead of countdown: `set {-cd::%uuid of player%} to now`, later `difference between {-cd::%uuid of player%} and now < 5 seconds`.

## Event overview

| Area | Events (after `on`) |
|---|---|
| Player | `connect`, `join`, `first join`, `quit`, `kick`, `respawn`, `chat`, `command "/x"`, `jump`, `toggle sneak`, `toggle sprint`, `toggle flight`, `gamemode change`, `world change`, `level change`, `tool change`, `swap hand items`, `consume`, `resource pack response` |
| Blocks | `break of …`, `place of …`, `click on …`, `block damage`, `physics`, `grow of …`, `burn`, `ignition`, `fade`, `form`, `spread`, `redstone`, `piston extend`, `pressure plate`, `sign change`, `harvest of …` |
| Items | `drop of …`, `pickup of …`, `craft of …`, `preparing craft of …`, `enchant`, `anvil prepare`, `item damage`, `item mend`, `smelt of …`, `brewing complete` |
| Inventory | `inventory open`, `inventory close`, `inventory click`, `inventory drag`, `inventory item move`, `inventory slot change` |
| Entities | `spawn of …`, `death of …`, `damage of … by …`, `heal of …`, `target`, `tame`, `breed`, `transform`, `shoot`, `projectile hit`, `teleport`, `mount`, `dismount`, `leash`, `entity potion effect` |
| World and server | `load`, `unload`, `server start`, `server list ping`, `weather change`, `chunk load`, `chunk generate`, `world load`, `portal`, `explode`, `lightning strike`, `loot generate` |
| Time | `every 10 seconds`, `at 6:00`, `at 20:15 in real time` (all three without `on`) |

`on join` fires when the player is already in the world. Use `on connect` to reject players.

## Built-in functions

- Math: `round`, `floor`, `ceil`, `abs`, `mod`, `sqrt`, `root`, `log`, `ln`, `exp`, `min`, `max`, `sum`, `mean`, `median`, `product`, `clamp(x, min, max)`, `sin`, `cos`, `tan`, `atan2`, `isNaN`
- Constructors: `location(x, y, z, world, yaw, pitch)`, `vector(x, y, z)`, `world("name")`, `player("name")`, `offlineplayer("name")`, `entity(uuid)`, `uuid("…")`, `date(2026, 1, 31)`, `rgb(r, g, b)`, `quaternion(…)`, `axisAngle(…)`
- Text: `concat(…)`, `formatNumber(1234.5)`, `toBase(255, 16)`, `fromBase("ff", 16)`

Trigonometric functions use degrees. Random values: `a random integer between 1 and 6`, `a random number between 0 and 1`.
