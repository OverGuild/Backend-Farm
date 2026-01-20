import { Module } from "@nestjs/common";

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
  ],
  exports: [QuizService],
})
export class QuizModule { }


