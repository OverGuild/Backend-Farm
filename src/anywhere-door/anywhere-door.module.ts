import { Module } from '@nestjs/common';
import { BlockchainModule } from '../blockchain/blockchain.module';
import { AnywhereDoorService } from './anywhere-door.service';
import { AnywhereDoorController } from './anywhere-door.controller';

@Module({
    imports: [BlockchainModule],
    controllers: [AnywhereDoorController],
    providers: [AnywhereDoorService],
})
export class AnywhereDoorModule { }
