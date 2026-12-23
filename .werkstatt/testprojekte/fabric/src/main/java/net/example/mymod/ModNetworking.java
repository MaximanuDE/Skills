package net.example.mymod;
import net.minecraft.core.*;import net.minecraft.core.registries.*;import net.minecraft.resources.*;import net.minecraft.world.item.*;import net.minecraft.world.level.block.*;import net.minecraft.world.level.block.state.BlockBehaviour;import net.minecraft.server.level.*;import net.minecraft.network.codec.*;import net.minecraft.network.*;import net.minecraft.network.chat.Component;import net.minecraft.network.protocol.common.custom.CustomPacketPayload;import net.minecraft.commands.*;import net.minecraft.world.*;import net.minecraft.world.damagesource.DamageSource;import java.util.function.*;import org.slf4j.*;
import net.fabricmc.api.*;import net.fabricmc.fabric.api.creativetab.v1.*;import net.fabricmc.fabric.api.networking.v1.*;import net.fabricmc.fabric.api.command.v2.*;import net.fabricmc.fabric.api.event.player.*;import net.fabricmc.fabric.api.event.lifecycle.v1.*;import org.spongepowered.asm.mixin.*;import org.spongepowered.asm.mixin.injection.*;import org.spongepowered.asm.mixin.injection.callback.*;
final class ModNetworking{static void initialize(){
PayloadTypeRegistry.serverboundPlay().register(UseRubyPayload.TYPE, UseRubyPayload.CODEC);
ServerPlayNetworking.registerGlobalReceiver(UseRubyPayload.TYPE, (payload, context) -> {
    ServerPlayer player = context.player();
    if (payload.power() < 0 || payload.power() > 10) return;
    if (payload.pos().distToCenterSqr(player.position()) > 64) return;
    // ausführen
});

AttackBlockCallback.EVENT.register((player, level, hand, pos, direction) -> {
    if (level.isClientSide() || player.isSpectator()) return InteractionResult.PASS;
    return InteractionResult.PASS; // SUCCESS bricht ab und zeigt die Bewegung, FAIL bricht ab
});

ServerTickEvents.END_SERVER_TICK.register(server -> { });

CommandRegistrationCallback.EVENT.register((dispatcher, buildContext, selection) ->
    dispatcher.register(Commands.literal("ruby").executes(ctx -> {
        ctx.getSource().sendSuccess(() -> Component.literal("Rubin!"), false);
        return 1;
    })));
}}