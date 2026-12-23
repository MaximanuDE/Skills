package net.example.mymod;
import net.minecraft.core.*;import net.minecraft.core.registries.*;import net.minecraft.resources.*;import net.minecraft.world.item.*;import net.minecraft.world.level.block.*;import net.minecraft.world.level.block.state.BlockBehaviour;import net.minecraft.server.level.*;import net.minecraft.network.codec.*;import net.minecraft.network.*;import net.minecraft.network.chat.Component;import net.minecraft.network.protocol.common.custom.CustomPacketPayload;import net.minecraft.commands.*;import net.minecraft.world.*;import net.minecraft.world.damagesource.DamageSource;import java.util.function.*;import org.slf4j.*;
import net.fabricmc.api.*;import net.fabricmc.fabric.api.creativetab.v1.*;import net.fabricmc.fabric.api.networking.v1.*;import net.fabricmc.fabric.api.command.v2.*;import net.fabricmc.fabric.api.event.player.*;import net.fabricmc.fabric.api.event.lifecycle.v1.*;import org.spongepowered.asm.mixin.*;import org.spongepowered.asm.mixin.injection.*;import org.spongepowered.asm.mixin.injection.callback.*;
public final class ModBlocks{public static final Block RUBY_BLOCK = register("ruby_block", Block::new,
    BlockBehaviour.Properties.of().strength(5f, 6f).requiresCorrectToolForDrops().sound(net.minecraft.world.level.block.sounds.BlockSoundSets.METAL));

private static Block register(String name, Function<BlockBehaviour.Properties, Block> factory, BlockBehaviour.Properties properties) {
    ResourceKey<Block> blockKey = ResourceKey.create(Registries.BLOCK, MyMod.id(name));
    Block block = Registry.register(BuiltInRegistries.BLOCK, blockKey, factory.apply(properties.setId(blockKey)));

    ResourceKey<Item> itemKey = ResourceKey.create(Registries.ITEM, MyMod.id(name));
    Registry.register(BuiltInRegistries.ITEM, itemKey,
        new BlockItem(block, new Item.Properties().useBlockDescriptionPrefix().setId(itemKey)));
    return block;
}
static void initialize(){}}