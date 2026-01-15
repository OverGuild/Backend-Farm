import { Module } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { QuizController } from "./quiz.controller";
import { QuizService } from "./quiz.service";
import { QuizGateway } from "./quiz.gateway";
import { AuthModule } from "../auth/auth.module";

@Module({
  imports: [AuthModule],
  controllers: [QuizController],
  providers: [
    QuizService,
    QuizGateway,
    {
      provide: PrismaClient,
      useValue: new PrismaClient(),
    },
  ],
  exports: [QuizService],
})
export class QuizModule { }


