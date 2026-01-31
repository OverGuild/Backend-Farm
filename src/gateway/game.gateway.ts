import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    MessageBody,
    ConnectedSocket,
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { OnEvent } from '@nestjs/event-emitter';
import { PlantService } from '../plant/plant.service';
import { ShopService } from '../shop/shop.service';
import { StreakService } from '../streak/streak.service';
import { EventService } from '../event/event.service';
import { GameService } from '../game/game.service';

@WebSocketGateway({
    namespace: '/game',
    cors: {
        origin: true,
        credentials: true,
    },
})
export class GameGateway
    implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer() server: Server;
    private readonly logger = new Logger(GameGateway.name);

    constructor(
        private readonly jwtService: JwtService,
        private readonly plantService: PlantService,
        private readonly shopService: ShopService,
        private readonly streakService: StreakService,
        private readonly eventService: EventService,
        private readonly gameService: GameService,
    ) { }

    afterInit(server: Server) {
        this.logger.log('Game WebSocket Gateway initialized');
    }

    async handleConnection(client: Socket) {
        try {
            // 1. Extract token from handshake query or auth headers
            const token =
                client.handshake.auth?.token || client.handshake.query?.token;

            if (!token) {
                this.logger.warn(`Client ${client.id} tried to connect without token`);
                client.disconnect();
                return;
            }

            // 2. Verify token
            const payload = await this.jwtService.verifyAsync(token);

            // 3. Store user info in socket instance
            client.data.user = payload;

            // 4. Join a room specific to this user (e.g., "user:123")
            // This allows us to target specific users for updates
            const userRoom = `user:${payload.sub}`;
            await client.join(userRoom);

            this.logger.log(
                `Client connected: ${client.id} (User: ${payload.sub}) joined room ${userRoom}`
            );
        } catch (error) {
            this.logger.error(`Connection unauthorized: ${error.message}`);
            client.disconnect();
        }
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Client disconnected: ${client.id}`);
    }

    // ============================================
    // Event Listeners (from Internal Services)
    // ============================================

    @OnEvent('inventory.updated')
    handleInventoryUpdate(payload: { userId: string; items: any[] }) {
        this.server
            .to(`user:${payload.userId}`)
            .emit('inventory_update', payload.items);
    }

    @OnEvent('plant.updated')
    handlePlantUpdate(payload: { userId: string; plant: any }) {
        this.server
            .to(`user:${payload.userId}`)
            .emit('plant_update', {
                landId: payload.plant.landId,
                plant: payload.plant
            });
    }

    @OnEvent('land.updated')
    handleLandUpdate(payload: { userId: string; land?: any; lands?: any[] }) {
        const lands = payload.lands || (payload.land ? [payload.land] : []);
        this.server
            .to(`user:${payload.userId}`)
            .emit('land_update', lands);
    }

    @OnEvent('currency.updated')
    handleCurrencyUpdate(payload: { userId: string; gold: number; gem: number }) {
        this.server
            .to(`user:${payload.userId}`)
            .emit('currency_update', { gold: payload.gold, gem: payload.gem });
    }

    // ============================================
    // Client Actions
    // ============================================

    @SubscribeMessage('claim_water')
    async handleClaimWater(@ConnectedSocket() client: Socket) {
        try {
            const userId = client.data.user.sub;
            this.logger.log(`User ${userId} claiming water...`);
            const result = await this.shopService.claimFreeWater(userId);
            this.logger.log(`User ${userId} claimed water successfully`);
            client.emit('action_success', { action: 'claim_water', data: result });
        } catch (error) {
            this.logger.error(`Claim water failed for ${client.data.user.sub}: ${error.message}`);
            client.emit('action_error', { action: 'claim_water', message: error.message });
        }
    }

    @SubscribeMessage('harvest_plant')
    async handleHarvestPlant(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { plantId: string }
    ) {
        try {
            const userId = client.data.user.sub;
            if (!data?.plantId) throw new Error('Plant ID is required');

            const result = await this.plantService.harvestPlant(data.plantId, userId);
            client.emit('action_success', { action: 'harvest_plant', data: result });
        } catch (error) {
            client.emit('action_error', { action: 'harvest_plant', message: error.message });
        }
    }

    @SubscribeMessage('water_plant')
    async handleWaterPlant(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { plantId: string }
    ) {
        try {
            const userId = client.data.user.sub;
            if (!data?.plantId) throw new Error('Plant ID is required');

            const result = await this.plantService.waterPlant(data.plantId, userId);
            client.emit('action_success', { action: 'water_plant', data: result });
        } catch (error) {
            client.emit('action_error', { action: 'water_plant', message: error.message });
        }
    }

    @SubscribeMessage('plant_seed')
    async handlePlantSeed(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { landId: string; seedType: string }
    ) {
        try {
            const userId = client.data.user.sub;
            if (!data?.landId || !data?.seedType) throw new Error('Land ID and Seed Type are required');

            const result = await this.plantService.plantSeed(userId, data.landId, data.seedType);
            client.emit('action_success', { action: 'plant_seed', data: result });
        } catch (error) {
            client.emit('action_error', { action: 'plant_seed', message: error.message });
        }
    }

    @SubscribeMessage('buy_land')
    async handleBuyLand(@ConnectedSocket() client: Socket) {
        try {
            const userId = client.data.user.sub;
            // Updated to use ShopService (Gem based) logic
            await this.shopService.purchaseNextLandSlot(userId);
            client.emit('action_success', { action: 'buy_land', message: 'Land purchased successfully' });
        } catch (error) {
            client.emit('action_error', { action: 'buy_land', message: error.message });
        }
    }

    @SubscribeMessage('daily_checkin')
    async handleDailyCheckin(@ConnectedSocket() client: Socket) {
        try {
            const userId = client.data.user.sub;
            const result = await this.streakService.performCheckin(userId);
            client.emit('action_success', { action: 'daily_checkin', data: result });
        } catch (error) {
            client.emit('action_error', { action: 'daily_checkin', message: error.message });
        }
    }

    @SubscribeMessage('event_checkin')
    async handleEventCheckin(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { eventId: string; verificationCode?: string }
    ) {
        try {
            const userId = client.data.user.sub;
            if (!data?.eventId) throw new Error('Event ID is required');

            const result = await this.eventService.checkIn(userId, data);
            client.emit('action_success', { action: 'event_checkin', data: result });
        } catch (error) {
            client.emit('action_error', { action: 'event_checkin', message: error.message });
        }
    }

    @SubscribeMessage('claim_gift')
    async handleClaimGift(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { code: string }
    ) {
        try {
            const userId = client.data.user.sub;
            if (!data?.code) throw new Error('Gift code is required');

            const result = await this.eventService.offlineCheckIn(userId, { code: data.code });
            client.emit('action_success', { action: 'claim_gift', data: result });
        } catch (error) {
            client.emit('action_error', { action: 'claim_gift', message: error.message });
        }
    }

    @SubscribeMessage('buy_shop_item')
    async handleBuyShopItem(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { shopType: 'GOLD' | 'GEM'; itemKey: string }
    ) {
        try {
            const userId = client.data.user.sub;
            if (!data.itemKey) throw new Error('Item Key is required');

            let result;
            // Assuming we need to cast to any or import the types if strictly typed, but simpler to use string for now or import if available
            // imports were in original file: import { GoldShopItemKey, GemShopItemKey } from '../shop/shop.constants';
            if (data.shopType === 'GOLD') {
                result = await this.shopService.purchaseGoldShopItem(userId, { itemKey: data.itemKey as any });
            } else if (data.shopType === 'GEM') {
                result = await this.shopService.purchaseGemShopItem(userId, { itemKey: data.itemKey as any });
            } else {
                throw new Error('Invalid shop type');
            }

            client.emit('action_success', { action: 'buy_shop_item', data: result });
        } catch (error) {
            client.emit('action_error', { action: 'buy_shop_item', message: error.message });
        }
    }

    // ============================================
    // Gaming Actions
    // ============================================

    @SubscribeMessage('save_score')
    async handleSaveScore(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { gameId: string; score: number; metadata?: any }
    ) {
        try {
            const userId = client.data.user.sub;
            if (!data?.gameId || data.score === undefined) throw new Error('Game ID and Score are required');

            const result = await this.gameService.saveScore(userId, {
                gameId: data.gameId,
                score: data.score,
                metadata: data.metadata,
            });
            client.emit('action_success', { action: 'save_score', data: result });
        } catch (error) {
            client.emit('action_error', { action: 'save_score', message: error.message });
        }
    }

    @SubscribeMessage('get_leaderboard')
    async handleGetLeaderboard(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { gameId: string; limit?: number }
    ) {
        try {
            if (!data?.gameId) throw new Error('Game ID is required');

            const result = await this.gameService.getLeaderboard(data.gameId, data.limit || 10);
            client.emit('action_success', { action: 'get_leaderboard', data: { gameId: data.gameId, leaderboard: result } });
        } catch (error) {
            client.emit('action_error', { action: 'get_leaderboard', message: error.message });
        }
    }

    @SubscribeMessage('get_user_rank')
    async handleGetUserRank(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { gameId: string }
    ) {
        try {
            const userId = client.data.user.sub;
            if (!data?.gameId) throw new Error('Game ID is required');

            const result = await this.gameService.getUserRank(userId, data.gameId);
            client.emit('action_success', { action: 'get_user_rank', data: result });
        } catch (error) {
            client.emit('action_error', { action: 'get_user_rank', message: error.message });
        }
    }
}
