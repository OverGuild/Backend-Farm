import { ApiProperty } from "@nestjs/swagger";
import { IsString, IsNotEmpty, IsIn } from "class-validator";

export class SubmitAnswerDto {
  @ApiProperty({ example: "question-uuid-here" })
  @IsString()
  @IsNotEmpty()
  questionId: string;

  @ApiProperty({ example: "A", enum: ["A", "B", "C", "D"] })
  @IsString()
  @IsIn(["A", "B", "C", "D"])
  answer: string;
}

export class SubmitQuizDto {
  @ApiProperty({ type: [SubmitAnswerDto] })
  answers: SubmitAnswerDto[];
}


