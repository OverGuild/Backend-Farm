import { Module } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { JwtModule } from '@nestjs/jwt';
import { PlantController } from './plant.controller';
import { PlantService } from './plant.service';
import { SeedModule } from '../seed/seed.module';

@Module({
  imports: [JwtModule, SeedModule],
  controllers: [PlantController],
  providers: [
    PlantService,
    { provide: PrismaClient, useValue: new PrismaClient() },
  ],
  exports: [PlantService],
})
export class PlantModule {}