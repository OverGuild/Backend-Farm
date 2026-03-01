import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ClassroomService } from '../classroom.service';

@Injectable()
export class LessonGenerationScheduler {
  private readonly logger = new Logger(LessonGenerationScheduler.name);

  constructor(private readonly classroomService: ClassroomService) {}

  @Cron('0 6 * * *') // Daily at 6 AM UTC
  async generateDailyLesson() {
    this.logger.log('Generating daily lesson...');
    await this.classroomService.generateLesson();
  }
}
