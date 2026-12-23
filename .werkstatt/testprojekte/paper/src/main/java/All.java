import com.mojang.brigadier.Command;import com.mojang.brigadier.arguments.*;import com.mojang.brigadier.tree.*;import io.papermc.paper.command.brigadier.*;import io.papermc.paper.command.brigadier.argument.resolvers.selector.*;import io.papermc.paper.plugin.lifecycle.event.types.LifecycleEvents;import io.papermc.paper.event.player.AsyncChatEvent;import io.papermc.paper.chat.ChatRenderer;import io.papermc.paper.datacomponent.DataComponentTypes;import io.papermc.paper.datacomponent.item.*;import net.kyori.adventure.key.Key;import net.kyori.adventure.text.*;import net.kyori.adventure.text.format.*;import net.kyori.adventure.text.minimessage.*;import net.kyori.adventure.text.minimessage.tag.resolver.Placeholder;import net.kyori.adventure.title.Title;import org.bukkit.*;import org.bukkit.entity.Player;import org.bukkit.event.*;import org.bukkit.event.block.*;import org.bukkit.event.inventory.*;import org.bukkit.inventory.*;import org.bukkit.persistence.*;import org.bukkit.plugin.Plugin;import org.bukkit.plugin.java.JavaPlugin;import java.util.*;
final class HomesPlugin extends JavaPlugin {
    @Override
    public void onEnable() {
        saveDefaultConfig();
        var homes = new HomeService(this);
        getServer().getPluginManager().registerEvents(new HomeListener(), this);
        getLifecycleManager().registerEventHandler(LifecycleEvents.COMMANDS,
            event -> event.registrar().register(HomeCommand.create(homes), "Teleportiert zum Home", List.of("h")));
    }

    @Override
    public void onDisable() {
        // offene Daten sichern, Verbindungen schließen
    }
}
final class HomeCommand {
    static LiteralCommandNode<CommandSourceStack> create(HomeService homes) {
        return Commands.literal("home")
            .requires(source -> source.getSender().hasPermission("homes.use"))
            .then(Commands.literal("set")
                .then(Commands.argument("name", StringArgumentType.word())
                    .executes(ctx -> {
                        if (!(ctx.getSource().getExecutor() instanceof Player player)) return 0;
                        homes.set(player, StringArgumentType.getString(ctx, "name"));
                        player.sendRichMessage("<green>Home gespeichert");
                        return Command.SINGLE_SUCCESS;
                    })))
            .then(Commands.argument("name", StringArgumentType.word())
                .suggests((ctx, builder) -> {
                    if (ctx.getSource().getExecutor() instanceof Player player) {
                        homes.names(player).stream()
                            .filter(n -> n.startsWith(builder.getRemainingLowerCase()))
                            .forEach(builder::suggest);
                    }
                    return builder.buildFuture();
                })
                .executes(ctx -> { /* teleportieren */ return Command.SINGLE_SUCCESS; }))
            .build();
    }
}
final class HomeListener implements Listener {
    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onBreak(BlockBreakEvent event) {
        if (!event.getPlayer().hasPermission("build")) event.setCancelled(true);
    }
}
final class ShopMenu implements InventoryHolder {
    private final Inventory inventory;

    ShopMenu(Plugin plugin) {
        inventory = plugin.getServer().createInventory(this, 27, Component.text("Shop"));
        inventory.setItem(13, ItemStack.of(Material.EMERALD));
    }

    @Override public Inventory getInventory() { return inventory; }
}

class HomeService{HomeService(Plugin p){} void set(Player p,String n){} List<String> names(Player p){return List.of();}}
class X extends JavaPlugin{ boolean done(){return true;} void apply(UUID i,Object d){} static class DB{Object load(UUID i){return i;}} DB database=new DB();
static final NamespacedKey ID = new NamespacedKey("homes", "item_id");
void r(com.mojang.brigadier.context.CommandContext<CommandSourceStack> ctx)throws Exception{var targets = ctx.getArgument("targets", PlayerSelectorArgumentResolver.class).resolve(ctx.getSource());
}
void a(Player player){player.sendMessage(Component.text("Hallo ", NamedTextColor.GREEN).append(player.displayName()));
player.sendRichMessage("<gold>Willkommen <name>", Placeholder.component("name", player.displayName()));
player.showTitle(Title.title(Component.text("Los!"), Component.empty()));
player.sendActionBar(MiniMessage.miniMessage().deserialize("<gradient:red:gold>Combo"));

ItemStack item = ItemStack.of(Material.DIAMOND_SWORD);
item.setData(DataComponentTypes.ITEM_NAME, Component.text("Klinge", NamedTextColor.RED));
item.setData(DataComponentTypes.LORE, ItemLore.lore(List.of(Component.text("Scharf"))));
item.setData(DataComponentTypes.ITEM_MODEL, Key.key("homes", "blade"));
item.setData(DataComponentTypes.MAX_STACK_SIZE, 1);
item.unsetData(DataComponentTypes.TOOL);
item.editPersistentDataContainer(pdc -> pdc.set(ID, PersistentDataType.STRING, "blade"));

boolean isBlade = "blade".equals(item.getPersistentDataContainer().get(ID, PersistentDataType.STRING));
var scheduler = getServer().getScheduler();
scheduler.runTaskLater(this, () -> player.sendMessage(Component.text("Hi")), 20);
scheduler.runTaskTimer(this, task -> { if (done()) task.cancel(); }, 0, 20);

UUID id = player.getUniqueId();
scheduler.runTaskAsynchronously(this, () -> {
    var data = database.load(id);                       // Datei, Datenbank, HTTP
    scheduler.runTask(this, () -> apply(id, data));     // Welt, Spieler, Inventar
});
}
@EventHandler
public void onChat(AsyncChatEvent event) {
    event.renderer(ChatRenderer.viewerUnaware((source, name, message) ->
        Component.textOfChildren(name, Component.text(": ", NamedTextColor.GRAY), message)));
}
@EventHandler
public void onClick(InventoryClickEvent event) {
    if (!(event.getInventory().getHolder(false) instanceof ShopMenu)) return;
    event.setCancelled(true);
    if (event.getRawSlot() == 13) { /* kaufen */ }
}

void m(Player player){MenuType.ANVIL.builder().title(Component.text("x")).build(player).open();}}