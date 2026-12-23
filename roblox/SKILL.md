---
name: roblox
description: Develop Roblox games with Luau, as of late 2026. Load for Roblox Studio, Luau code, RemoteEvents, DataStores, ModuleScripts, RunContext, TweenService, Humanoid, GUIs, Rojo, Wally, anti-exploit, matchmaking or monetization.
---

# Roblox and Luau

Docs: https://create.roblox.com/docs, language: https://luau.org

## Principles

1. **The server decides.** The client belongs to the player and can fake anything.
2. **`task` instead of the old globals:** `task.wait`, `task.spawn`, `task.delay`, `task.defer`. `wait`, `spawn` and `delay` are deprecated.
3. **Turn on types:** `--!strict` on the first line.
4. **Few scripts, many modules:** one entry point for the server, one for the client.

## Structure

| Location | Contents | Visible to |
|---|---|---|
| `ServerScriptService` | server script and server modules | server |
| `ServerStorage` | templates, maps | server |
| `ReplicatedStorage` | shared modules, remotes, client script with `RunContext = Client` | both |
| `StarterGui` | user interfaces, copied into `PlayerGui` | client |
| `StarterPlayerScripts` | alternative for client scripts | client |
| `Workspace` | visible world | both |

An attacker can read everything in `ReplicatedStorage`. Secrets belong in `ServerStorage` or `ServerScriptService`.

```luau
--!strict
-- ServerScriptService/Main (Script)
local services = script.Parent.Services
local modules = {}

for _, module in services:GetChildren() do
	if module:IsA("ModuleScript") then
		table.insert(modules, require(module) :: any)
	end
end

for _, module in modules do
	if module.start then
		task.spawn(module.start)
	end
end
```

## Luau

```luau
--!strict
export type Item = {
	id: string,
	price: number,
	tags: { string }?,
}

type Result<T> = { ok: true, value: T } | { ok: false, error: string }

local function find(items: { Item }, id: string): Item?
	for _, item in items do -- pairs/ipairs are unnecessary
		if item.id == id then
			return item
		end
	end
	return nil
end

local function describe(item: Item): string
	local label = if item.price > 100 then "expensive" else "cheap"
	return `{item.id} costs {item.price} ({label})`
end

local total = 0
total += 5
```

- New in the language: `const NAME = 5` for immutable bindings, `if local x = f() then`, `export function` in modules, read-only fields `{ read name: string }`. `const` is described in the Roblox docs. For the others, quickly test in Studio whether they are enabled yet.
- Tables: `table.clone` (shallow), `table.freeze`, `table.find`, `table.insert`, `#list`. A list has no gaps.
- Catch errors: `local ok, result = pcall(function() return risky() end)`.
- `==` compares tables by identity, not by content.

### Classes

```luau
local Counter = {}
Counter.__index = Counter

export type Counter = setmetatable<{ value: number }, typeof(Counter)>

function Counter.new(start: number): Counter
	return setmetatable({ value = start }, Counter)
end

function Counter.add(self: Counter, amount: number)
	self.value += amount
end

return Counter
```

## Client and server

```luau
-- Server
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local buyItem = ReplicatedStorage.Remotes.BuyItem :: RemoteEvent
local lastCall: { [Player]: number } = {}

buyItem.OnServerEvent:Connect(function(player: Player, itemId: unknown)
	if typeof(itemId) ~= "string" then return end

	local now = os.clock()
	if now - (lastCall[player] or 0) < 0.2 then return end
	lastCall[player] = now

	local item = Shop.items[itemId]
	if not item then return end
	if not Wallet.trySpend(player, item.price) then return end
	Inventory.add(player, item.id)
end)

game:GetService("Players").PlayerRemoving:Connect(function(player)
	lastCall[player] = nil
end)
```

Every remote checks: **type, range, ownership, distance, frequency**. The client sends intentions ("buy X"), never results ("I have 500 coins").

- Check numbers for NaN: `n ~= n`. NaN slips through `<` and `>`.
- `RemoteFunction` only from client to server. `InvokeClient` can leave the server waiting forever.
- `UnreliableRemoteEvent` for frequent, expendable data such as effects.
- `Instance` arguments can be `nil` or unrelated objects.
- Parts whose **network owner** is the client can be moved freely by it. Keep important parts on the server with `part:SetNetworkOwner(nil)`.
- New: `Workspace.AuthorityMode = Server` lets the server determine movement and physics, the client only predicts. Simulation code then runs in `RunService:BindToSimulation`. The mode switches other settings too (streaming, deferred signals, fixed simulation), so decide at the start of the project.

With **deferred signals**, handlers only run at the end of the current phase. Do not rely on a handler being finished right after `:Fire()`.

## Saving data

```luau
--!strict
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local store = DataStoreService:GetDataStore("PlayerData_v1")

type Data = { coins: number }
local sessions: { [Player]: Data } = {}

local function retry<T>(fn: () -> T): (boolean, T | string)
	local lastError = ""
	for attempt = 1, 5 do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		lastError = tostring(result)
		task.wait(2 ^ attempt * (0.5 + math.random() / 2))
	end
	return false, lastError
end

local function load(player: Player)
	local ok, result = retry(function()
		return store:GetAsync(`player_{player.UserId}`)
	end)
	if not ok then
		player:Kick("Your data could not be loaded. Please try again later.")
		return
	end
	sessions[player] = (result or { coins = 0 }) :: Data
end

local function save(player: Player)
	local data = sessions[player]
	if not data then return end
	retry(function()
		return store:UpdateAsync(`player_{player.UserId}`, function()
			return data
		end)
	end)
end

Players.PlayerAdded:Connect(load)
for _, player in Players:GetPlayers() do
	task.spawn(load, player)
end

Players.PlayerRemoving:Connect(function(player)
	save(player)
	sessions[player] = nil
end)

game:BindToClose(function()
	local open = 0
	for player in sessions do
		open += 1
		task.spawn(function()
			save(player)
			open -= 1
		end)
	end
	while open > 0 do
		task.wait()
	end
end)
```

- **If loading fails, never continue with default values**: otherwise saving overwrites the real data.
- Two servers can briefly have the same player at the same time. For serious games use a library with session locking, e.g. ProfileStore.
- Also save every few minutes, staggered per player.
- Use `UserId` as the key, never the name. Store a version number alongside the data for changes to its structure.

| Limit | Value |
|---|---|
| Name, key, scope | 50 characters each |
| Value per key | 4,194,304 characters |
| Reads per minute (whole game) | 300 + 40 per player |
| Writes per minute (whole game) | 300 + 20 per player |
| Throughput per key | 25 MB read, 4 MB write per minute |
| Storage | 500 MB + 1 MB per player who has ever joined |

`UpdateAsync` counts as a read **and** a write. Short-lived data such as queues belongs in `MemoryStoreService`, messages between servers in `MessagingService`. Leaderboards: `GetOrderedDataStore`, integers only.

## Sales

- Developer products are granted **only** in `MarketplaceService.ProcessReceipt`. Save the purchase with its `PurchaseId` and return `PurchaseGranted` only after saving succeeds, otherwise `NotProcessedYet`.
- `ProcessReceipt` may only be set in one place.
- Game passes: `UserOwnsGamePassAsync` on the server, in `pcall`.

## World, movement, UI

```luau
local TweenService = game:GetService("TweenService")
TweenService:Create(door, TweenInfo.new(0.5, Enum.EasingStyle.Quad), { CFrame = door.CFrame * CFrame.new(0, 8, 0) }):Play()

local params = RaycastParams.new()
params.FilterType = Enum.RaycastFilterType.Exclude
params.FilterDescendantsInstances = { character }
local hit = workspace:Raycast(origin, direction.Unit * 100, params)
```

- Move whole models with `model:PivotTo(cframe)`.
- `workspace:GetPartBoundsInBox` and `Raycast` are more reliable than `Touched`. With `Touched`, find the player via `Players:GetPlayerFromCharacter(hit.Parent)` and add a cooldown.
- Input: Input Action System (`InputAction`, `InputBinding`) for keyboard, gamepad and touch at once.
- With **StreamingEnabled**, distant parts are missing on the client. On the client, use `WaitForChild` with a timeout or `CollectionService` tags instead of assuming fixed paths.
- UI sizes with `Scale` and `UIAspectRatioConstraint`, `UIListLayout` for arranging. Test on phone sizes.
- Always filter player text with `TextService:FilterStringAsync` before others see it. This is mandatory.

## Performance and cleanup

- Release connections: `connection:Disconnect()` or remove the object with `:Destroy()`. Clear per-player tables in `PlayerRemoving`.
- No `while true do task.wait() end` for something that an event or `GetPropertyChangedSignal` reports.
- Set all properties first, `Parent` last.
- Measure with the MicroProfiler (Ctrl+F6) before optimizing. For heavy computation: `--!native` or Parallel Luau with Actors.

## Developing outside Studio

| Tool | Purpose |
|---|---|
| Rojo 7.7 | sync files with Studio, `rojo serve` |
| Rokit | tool versions per project |
| Wally | packages |
| StyLua, Selene | formatting, linting |
| Lune, Lute | run Luau outside Roblox |

`default.project.json`:

```json
{
  "name": "MyGame",
  "tree": {
    "$className": "DataModel",
    "ServerScriptService": {"Server": {"$path": "src/server"}},
    "ReplicatedStorage": {"Shared": {"$path": "src/shared"}},
    "StarterPlayer": {"StarterPlayerScripts": {"Client": {"$path": "src/client"}}}
  }
}
```

File names: `x.server.luau` becomes a Script, `x.client.luau` a LocalScript, `x.luau` a ModuleScript, `init.luau` turns the folder itself into a module.
