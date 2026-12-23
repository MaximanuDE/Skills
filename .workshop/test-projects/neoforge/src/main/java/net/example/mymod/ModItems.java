package net.example.mymod;
import net.minecraft.core.*;import net.minecraft.core.registries.*;import net.minecraft.resources.*;import net.minecraft.world.item.*;import net.minecraft.world.level.block.*;import net.minecraft.world.level.block.state.BlockBehaviour;import net.minecraft.server.level.*;import net.minecraft.network.codec.*;import net.minecraft.network.*;import net.minecraft.network.chat.Component;import net.minecraft.network.protocol.common.custom.CustomPacketPayload;import net.minecraft.commands.*;import net.minecraft.world.*;import net.minecraft.world.damagesource.DamageSource;import java.util.function.*;import org.slf4j.*;
import net.neoforged.api.distmarker.Dist;import net.neoforged.bus.api.*;import net.neoforged.fml.*;import net.neoforged.fml.common.*;import net.neoforged.fml.config.ModConfig;import net.neoforged.neoforge.common.*;import net.neoforged.neoforge.client.gui.*;import net.neoforged.neoforge.event.*;import net.neoforged.neoforge.registries.*;import net.neoforged.neoforge.attachment.AttachmentType;import net.neoforged.neoforge.network.event.*;import net.neoforged.neoforge.network.*;import com.mojang.serialization.Codec;
class WandItem extends Item{WandItem(Properties p){super(p);}}
public final class ModItems {
    public static final DeferredRegister.Items ITEMS = DeferredRegister.createItems(MyMod.MODID);
    public static final DeferredItem<Item> RUBY = ITEMS.registerSimpleItem("ruby", p -> p.stacksTo(16));
    public static final DeferredItem<BlockItem> RUBY_BLOCK = ITEMS.registerSimpleBlockItem("ruby_block", ModBlocks.RUBY_BLOCK);
    public static final DeferredItem<WandItem> WAND = ITEMS.registerItem("wand", WandItem::new, p -> p.durability(200));
}
