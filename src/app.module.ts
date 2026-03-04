import { Module } from "@nestjs/common";
import { CacheModule } from "@nestjs/cache-manager";
import { PrismaModule } from "./prisma/prisma.module";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { ScheduleModule } from "@nestjs/schedule";
import { BullModule } from "@nestjs/bull";
import { EventEmitterModule } from "@nestjs/event-emitter";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { SupabaseModule } from "./supabase/supabase.module";
import { LandModule } from "./land/land.module";
import { AuthModule } from "./auth/auth.module";
import { UserModule } from "./user/user.module";
import { SeedModule } from "./seed/seed.module";
import { PlantModule } from "./plant/plant.module";
import { EventModule } from "./event/event.module";
import { MissionModule } from "./mission/mission.module";
import { FertilizerModule } from "./fertilizer/fertilizer.module";
import { SoulboundTokenModule } from "./soulbound-token/soulbound-token.module";
import { ProgressionModule } from "./progression/progression.module";
import { InventoryModule } from "./inventory/inventory.module";
import { PhygitalModule } from "./phygital/phygital.module";
import { ShopModule } from "./shop/shop.module";
import { StreakModule } from "./streak/streak.module";
import { FriendModule } from "./friend/friend.module";
import { ChatModule } from "./chat/chat.module";
import { TradeModule } from "./trade/trade.module";
import { QuizModule } from "./quiz/quiz.module";
import { SocketModule } from "./gateway/socket.module";
import { LobbyModule } from "./lobby/lobby.module";
import { RedemptionModule } from "./redemption/redemption.module";
import { GameModule } from "./game/game.module";
import { BadgeModule } from "./badge/badge.module";
import { EmailModule } from "./email/email.module";
import { WaitlistModule } from "./waitlist/waitlist.module";
import { HoroscopeModule } from "./horoscope/horoscope.module";
import { TarotModule } from "./tarot/tarot.module";
import { DefiMasterModule } from "./defi-master/defi-master.module";
import { BlockchainModule } from "./blockchain/blockchain.module";
import { ClassroomModule } from "./classroom/classroom.module";
import { AnywhereDoorModule } from "./anywhere-door/anywhere-door.module";
import { AgentModule } from "./agent/agent.module";
import { CatModule } from "./cat/cat.module";
import { FriendCardsModule } from "./friend-cards/friend-cards.module";
import * as Joi from "joi";

@Module({
  imports: [
    BadgeModule,
    EmailModule,
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string()
          .valid("development", "production", "test", "provision")
          .default("development"),
        PORT: Joi.number().default(3000),
        DATABASE_URL: Joi.string().required(),
        DIRECT_URL: Joi.string().required(),
        JWT_SECRET: Joi.string().required(),
        SUPABASE_URL: Joi.string().required(),
        SUPABASE_SERVICE_ROLE_KEY: Joi.string().required(),
        REDIS_HOST: Joi.string().default("localhost"),
        REDIS_PORT: Joi.number().default(6379),
        PERPLEXITY_API_KEY: Joi.string().optional(),
        GEMINI_API_KEY: Joi.string().optional(),
        BLOCKCHAIN_NETWORK: Joi.string()
          .valid("arbitrum-sepolia", "creditcoin-testnet")
          .optional(),
        BLOCKCHAIN_PRIVATE_KEY: Joi.string().optional(),
        CRE_WORKFLOW_ENDPOINT: Joi.string().optional(),
      }),
    }),
    // Conditionally load ScheduleModule (Cron)
    ...(process.env.ENABLE_CRON === "true" ? [ScheduleModule.forRoot()] : []),
    EventEmitterModule.forRoot(),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        redis: {
          host: configService.get("REDIS_HOST", "localhost"),
          port: configService.get("REDIS_PORT", 6379),
          password: configService.get("REDIS_PASSWORD"),
          maxRetriesPerRequest: null,
        },
      }),
      inject: [ConfigService],
    }),
    SupabaseModule,
    AgentModule,
    AuthModule,
    UserModule,
    LandModule,
    SeedModule,
    PlantModule,
    EventModule,
    MissionModule,
    FertilizerModule,
    SoulboundTokenModule,
    ProgressionModule,
    InventoryModule,
    PhygitalModule,
    ShopModule,
    StreakModule,
    FriendModule,
    ChatModule,
    TradeModule,
    QuizModule,
    SocketModule,
    LobbyModule,
    LobbyModule,
    RedemptionModule,
    GameModule,
    WaitlistModule,
    HoroscopeModule,
    TarotModule,
    DefiMasterModule,
    BlockchainModule,
    ClassroomModule,
    AnywhereDoorModule,
    CatModule,
    FriendCardsModule,
    CacheModule.registerAsync({
      isGlobal: true,
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        store: require("cache-manager-redis-store"),
        host: configService.get("REDIS_HOST", "localhost"),
        port: configService.get("REDIS_PORT", 6379),
        auth_pass: configService.get("REDIS_PASSWORD"),
        ttl: 60, // Default TTL 60 seconds
      }),
      inject: [ConfigService],
    }),
    PrismaModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
