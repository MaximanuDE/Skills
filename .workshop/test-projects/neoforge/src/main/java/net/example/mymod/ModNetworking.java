package net.example.mymod;
import net.minecraft.core.*;import net.minecraft.core.registries.*;import net.minecraft.resources.*;import net.minecraft.world.item.*;import net.minecraft.world.level.block.*;import net.minecraft.world.level.block.state.BlockBehaviour;import net.minecraft.server.level.*;import net.minecraft.network.codec.*;import net.minecraft.network.*;import net.minecraft.network.chat.Component;import net.minecraft.network.protocol.common.custom.CustomPacketPayload;import net.minecraft.commands.*;import net.minecraft.world.*;import net.minecraft.world.damagesource.DamageSource;import java.util.function.*;import org.slf4j.*;
import net.neoforged.api.distmarker.Dist;import net.neoforged.bus.api.*;import net.neoforged.fml.*;import net.neoforged.fml.common.*;import net.neoforged.fml.config.ModConfig;import net.neoforged.neoforge.common.*;import net.neoforged.neoforge.client.gui.*;import net.neoforged.neoforge.event.*;import net.neoforged.neoforge.registries.*;import net.neoforged.neoforge.attachment.AttachmentType;import net.neoforged.neoforge.network.event.*;import net.neoforged.neoforge.network.*;import com.mojang.serialization.Codec;
final class ModNetworking{static void register(RegisterPayloadHandlersEvent event) {
    event.registrar("1").playToServer(UseRubyPayload.TYPE, UseRubyPayload.CODEC, (payload, context) -> {
        if (!(context.player() instanceof ServerPlayer player)) return;
        if (payload.pos().distToCenterSqr(player.position()) > 64) return;
        // run the action
    });
}
}