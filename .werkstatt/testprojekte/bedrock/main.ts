import {
  CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, Player, system, world,
} from "@minecraft/server";

system.beforeEvents.startup.subscribe((event) => {
  // Nur hier: Komponenten und Befehle anmelden. Die Welt existiert noch nicht.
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
      description: "Zeigt oder setzt Coins",
      permissionLevel: CommandPermissionLevel.Any,
      optionalParameters: [{ name: "amount", type: CustomCommandParamType.Integer }],
    },
    (origin, amount?: number) => {
      const player = origin.sourceEntity;
      if (!(player instanceof Player)) return { status: CustomCommandStatus.Failure, message: "Nur für Spieler" };
      system.run(() => {
        if (amount !== undefined) player.setDynamicProperty("mypack:coins", amount);
        player.sendMessage(`Coins: ${player.getDynamicProperty("mypack:coins") ?? 0}`);
      });
      return { status: CustomCommandStatus.Success };
    },
  );
});

world.afterEvents.worldLoad.subscribe(() => {
  world.sendMessage("Add-on geladen");
});

world.beforeEvents.playerBreakBlock.subscribe((event) => {
  if (event.block.typeId !== "minecraft:diamond_ore") return;
  event.cancel = true;
  const { player } = event;
  system.run(() => player.sendMessage("Hier nicht abbauen"));
});

import { ActionFormData, ModalFormData } from "@minecraft/server-ui";

export async function openMenu(player: Player) {
  const result = await new ActionFormData()
    .title("Menü").body("Was möchtest du?")
    .button("Teleport", "textures/items/ender_pearl")
    .button("Einstellungen")
    .show(player);
  if (result.canceled) return;
  if (result.selection === 1) await openSettings(player);
}

async function openSettings(player: Player) {
  const result = await new ModalFormData()
    .title("Einstellungen")
    .textField("Name", "Alex")
    .slider("Lautstärke", 0, 10, { defaultValue: 5, valueStep: 1 })
    .toggle("Musik", { defaultValue: true })
    .submitButton("Speichern")
    .show(player);
  if (result.canceled || !result.formValues) return;
  const [name, volume, music] = result.formValues;
}
