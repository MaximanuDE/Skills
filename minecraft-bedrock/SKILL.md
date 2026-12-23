---
name: minecraft-bedrock
description: Develop add-ons for Minecraft Bedrock Edition, current as of 1.26.70 and Script API 2.12. Load when working with behavior packs, resource packs, manifest.json with format_version, @minecraft/server, @minecraft/server-ui, custom items, blocks and entities as JSON, custom components, Molang or .mcaddon.
---

# Bedrock add-ons

As of: **Bedrock 1.26.70**, `@minecraft/server` **2.12.0**, `@minecraft/server-ui` **2.4.0**. Docs: https://learn.microsoft.com/minecraft/creator/

Bedrock is not Java: data pack formats, Java commands and Bukkit do not apply here. Script API 2.x is stable and needs **no** experimental toggle; only versions with `-beta` require "Beta APIs".

## Structure

```
behavior_pack/                resource_pack/
├── manifest.json             ├── manifest.json
├── pack_icon.png             ├── blocks.json
├── scripts/main.js           ├── textures/item_texture.json
├── items/*.json              ├── textures/terrain_texture.json
├── blocks/*.json             ├── textures/items/*.png
├── entities/*.json           ├── entity/*.json
├── recipes/*.json            ├── models/entity/*.geo.json
├── loot_tables/              ├── animations/
├── spawn_rules/              ├── render_controllers/
└── functions/*.mcfunction    └── texts/en_US.lang
```

For development, place them in `com.mojang/development_behavior_packs` and `development_resource_packs`. Both folders zipped together with the extension `.mcaddon` make the file for distribution.

`behavior_pack/manifest.json`:

```json
{
  "format_version": 2,
  "header": {
    "name": "My add-on",
    "description": "Example",
    "uuid": "00000000-0000-4000-8000-000000000001",
    "version": [1, 0, 0],
    "min_engine_version": [1, 26, 70]
  },
  "modules": [
    {"type": "data", "uuid": "00000000-0000-4000-8000-000000000002", "version": [1, 0, 0]},
    {"type": "script", "language": "javascript", "entry": "scripts/main.js", "uuid": "00000000-0000-4000-8000-000000000003", "version": [1, 0, 0]}
  ],
  "dependencies": [
    {"module_name": "@minecraft/server", "version": "2.12.0"},
    {"module_name": "@minecraft/server-ui", "version": "2.4.0"},
    {"uuid": "00000000-0000-4000-8000-000000000011", "version": [1, 0, 0]}
  ]
}
```

Generate every UUID anew and never use one twice. The last dependency refers to the header UUID of the resource pack, whose module has the type `resources`.

## TypeScript

```bash
npm i -D typescript @minecraft/server@2.12.0 @minecraft/server-ui@2.4.0
```

The packages contain only types. Their version must match the manifest. Compile or bundle to JavaScript; the entry point remains `scripts/main.js`.

## Script API

### Startup order

```ts
import {
  CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, Player, system, world,
} from "@minecraft/server";

system.beforeEvents.startup.subscribe((event) => {
  // Only here: register components and commands. The world does not exist yet.
  event.itemComponentRegistry.registerCustomComponent("mypack:heal", {
    onConsume(use, { params }) {
      const { amount } = params as { amount: number };
      const health = use.source.getComponent("minecraft:health");
      health?.setCurrentValue(Math.min(health.effectiveMax, health.currentValue + amount));
    },
  });

  event.customCommandRegistry.registerCommand(
    {
      name: "mypack:coins",
      description: "Shows or sets coins",
      permissionLevel: CommandPermissionLevel.Any,
      optionalParameters: [{ name: "amount", type: CustomCommandParamType.Integer }],
    },
    (origin, amount?: number) => {
      const player = origin.sourceEntity;
      if (!(player instanceof Player)) return { status: CustomCommandStatus.Failure, message: "Players only" };
      system.run(() => {
        if (amount !== undefined) player.setDynamicProperty("mypack:coins", amount);
        player.sendMessage(`Coins: ${player.getDynamicProperty("mypack:coins") ?? 0}`);
      });
      return { status: CustomCommandStatus.Success };
    },
  );
});

world.afterEvents.worldLoad.subscribe(() => {
  world.sendMessage("Add-on loaded");
});
```

Since 2.0, the script runs **before** the world loads. At the top level you may subscribe to events, but not use `world.getDimension(…)`, `getAllPlayers()` or dynamic properties.

### Before and after

- `world.beforeEvents.*` can cancel with `event.cancel = true`, but is read-only. Wrap changes to the world in `system.run(() => …)`. The same applies in command callbacks.
- `world.afterEvents.*` may change anything, but can no longer prevent anything.

```ts
world.beforeEvents.playerBreakBlock.subscribe((event) => {
  if (event.block.typeId !== "minecraft:diamond_ore") return;
  event.cancel = true;
  const { player } = event;
  system.run(() => player.sendMessage("No mining here"));
});
```

### Time

`system.runTimeout(fn, 20)`, `system.runInterval(fn, 20)`, `system.clearRun(id)`, `await system.waitTicks(20)`. 20 ticks are one second. Spread long work across ticks as a generator with `system.runJob`, otherwise the watchdog aborts it.

### Saving data

`setDynamicProperty` on `world`, players, entities and non-stackable items. Values: number, boolean, string, vector. Store objects as a JSON string. Give keys your own prefix.

### Common mistakes

- `entity.isValid` is a property, not a method. Check it before access after any delay.
- `runCommandAsync` no longer exists, `runCommand` runs immediately. The matching API method is usually better.
- `applyKnockback({ x, z }, verticalStrength)` takes a vector.
- `getBlock()` returns `undefined` if the chunk is not loaded.
- No `fetch`, no file access, no Node.js. HTTP only via `@minecraft/server-net` on the Dedicated Server.
- `itemStack` is a copy: write it back with `container.setItem(slot, item)` after changes.

### User interfaces

```ts
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";

export async function openMenu(player: Player) {
  const result = await new ActionFormData()
    .title("Menu").body("What would you like to do?")
    .button("Teleport", "textures/items/ender_pearl")
    .button("Settings")
    .show(player);
  if (result.canceled) return;
  if (result.selection === 1) await openSettings(player);
}

async function openSettings(player: Player) {
  const result = await new ModalFormData()
    .title("Settings")
    .textField("Name", "Alex")
    .slider("Volume", 0, 10, { defaultValue: 5, valueStep: 1 })
    .toggle("Music", { defaultValue: true })
    .submitButton("Save")
    .show(player);
  if (result.canceled || !result.formValues) return;
  const [name, volume, music] = result.formValues;
}
```

- If a chat is still open, `show` ends with `cancelationReason` `UserBusy`. Wait briefly and try again.
- `CustomForm` and `MessageBox` can change their contents live: pass values as `ObservableString`, `ObservableNumber` or `ObservableBoolean`.

## Items

```json
{
  "format_version": "1.26.50",
  "minecraft:item": {
    "description": {"identifier": "mypack:apple_pie", "menu_category": {"category": "nature"}},
    "components": {
      "minecraft:icon": "mypack_apple_pie",
      "minecraft:display_name": {"value": "item.mypack:apple_pie"},
      "minecraft:max_stack_size": 16,
      "minecraft:food": {"nutrition": 6, "saturation_modifier": 0.6, "can_always_eat": true},
      "minecraft:use_modifiers": {"use_duration": 1.6, "movement_modifier": 0.35},
      "minecraft:use_animation": "eat",
      "mypack:heal": {"amount": 4}
    }
  }
}
```

- Custom components go directly under `components`; their values arrive in the second parameter as `params`. The old `minecraft:custom_components` block is deprecated.
- Image in `textures/item_texture.json`: `{"resource_pack_name": "mypack", "texture_name": "atlas.items", "texture_data": {"mypack_apple_pie": {"textures": "textures/items/apple_pie"}}}`.
- Name in `texts/en_US.lang`: `item.mypack:apple_pie=Apple Pie`.

## Blocks

```json
{
  "format_version": "1.26.50",
  "minecraft:block": {
    "description": {
      "identifier": "mypack:lamp",
      "menu_category": {"category": "construction"},
      "states": {"mypack:lit": [false, true]}
    },
    "components": {
      "minecraft:destructible_by_mining": {"seconds_to_destroy": 1.5},
      "minecraft:geometry": "minecraft:geometry.full_block",
      "minecraft:material_instances": {"*": {"texture": "mypack_lamp"}},
      "mypack:toggle": {}
    },
    "permutations": [
      {"condition": "q.block_state('mypack:lit') == true", "components": {"minecraft:light_emission": 15}}
    ]
  }
}
```

In the script: `block.setPermutation(block.permutation.withState("mypack:lit", true))`. Callbacks for blocks: `onPlace`, `onPlayerInteract`, `onPlayerBreak`, `onStepOn`, `onTick` (with `minecraft:tick`), `onRandomTick`, `beforeOnPlayerPlace`, `onRedstoneUpdate`.

## Entities

- Behavior goes in the behavior pack (`minecraft:entity`): `description`, `component_groups`, `components`, `events`. Appearance goes in the resource pack (`minecraft:client_entity`).
- Switch `component_groups` on and off with events (`add`, `remove`), in scripts with `entity.triggerEvent("mypack:rage")`.
- AI consists of `minecraft:behavior.*`. The lower `priority` wins.
- From `format_version` 1.26.50, the game validates entities strictly: unknown fields are errors instead of silent warnings.

## Debugging

- Turn on the content log in the settings under "Creator". It shows JSON and script errors.
- `/reload` reloads scripts and functions. New items, blocks and entities require a world restart.
- When distributing, increase `version` in the manifest, otherwise devices keep the old version.
- Templates from Mojang: https://github.com/Mojang/bedrock-samples
