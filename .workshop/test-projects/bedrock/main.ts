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

world.beforeEvents.playerBreakBlock.subscribe((event) => {
  if (event.block.typeId !== "minecraft:diamond_ore") return;
  event.cancel = true;
  const { player } = event;
  system.run(() => player.sendMessage("No mining here"));
});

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
