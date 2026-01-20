
import { Module } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { PrismaClient } from '@prisma/client';

@Module({
    providers: [WalletService, PrismaClient],
    exports: [WalletService],
})
export class WalletModule { }
