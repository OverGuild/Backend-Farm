import { Module } from '@nestjs/common';
import { GameGateway } from './game.gateway';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PlantModule } from '../plant/plant.module';
import { ShopModule } from '../shop/shop.module';
import { StreakModule } from '../streak/streak.module';
import { EventModule } from '../event/event.module';
import { GameModule } from '../game/game.module';

@Module({
    imports: [
        JwtModule.registerAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: async (configService: ConfigService) => ({
                secret: configService.get<string>('JWT_SECRET'),
                signOptions: { expiresIn: '7d' }, // Default, can be overridden
            }),
        }),
        PlantModule,
        ShopModule,
        StreakModule,
        EventModule,
        GameModule,
    ],
    providers: [GameGateway],
    exports: [GameGateway],
})
export class SocketModule { }
