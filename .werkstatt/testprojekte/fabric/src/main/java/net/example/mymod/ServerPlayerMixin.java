package net.example.mymod;
import net.minecraft.core.*;import net.minecraft.core.registries.*;import net.minecraft.resources.*;import net.minecraft.world.item.*;import net.minecraft.world.level.block.*;import net.minecraft.world.level.block.state.BlockBehaviour;import net.minecraft.server.level.*;import net.minecraft.network.codec.*;import net.minecraft.network.*;import net.minecraft.network.chat.Component;import net.minecraft.network.protocol.common.custom.CustomPacketPayload;import net.minecraft.commands.*;import net.minecraft.world.*;import net.minecraft.world.damagesource.DamageSource;import java.util.function.*;import org.slf4j.*;
import net.fabricmc.api.*;import net.fabricmc.fabric.api.creativetab.v1.*;import net.fabricmc.fabric.api.networking.v1.*;import net.fabricmc.fabric.api.command.v2.*;import net.fabricmc.fabric.api.event.player.*;import net.fabricmc.fabric.api.event.lifecycle.v1.*;import org.spongepowered.asm.mixin.*;import org.spongepowered.asm.mixin.injection.*;import org.spongepowered.asm.mixin.injection.callback.*;
@Mixin(ServerPlayer.class)
public abstract class ServerPlayerMixin {
    @Inject(method = "die", at = @At("HEAD"))
    private void mymod$onDeath(DamageSource source, CallbackInfo ci) {
        MyMod.LOGGER.info("{} gestorben", ((ServerPlayer) (Object) this).getScoreboardName());
    }
}
