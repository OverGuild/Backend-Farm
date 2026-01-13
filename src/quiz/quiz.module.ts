import { Module } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { QuizController } from "./quiz.controller";
import { QuizService } from "./quiz.service";

@Module({
  controllers: [QuizController],
  providers: [
    QuizService,
    {
      provide: PrismaClient,
      useValue: new PrismaClient(),
    },
  ],
  exports: [QuizService],
})
export class QuizModule {}


