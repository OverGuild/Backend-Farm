import { Module } from '@nestjs/common';
import { ClassroomController } from './classroom.controller';
import { ClassroomService } from './classroom.service';
import { BlockchainModule } from '../blockchain/blockchain.module';
import { LessonGenerationScheduler } from './schedulers/lesson-generation.scheduler';

const schedulerProviders = process.env.ENABLE_CRON === 'true'
  ? [LessonGenerationScheduler]
  : [];

@Module({
  imports: [BlockchainModule],
  controllers: [ClassroomController],
  providers: [ClassroomService, ...schedulerProviders],
})
export class ClassroomModule {}
