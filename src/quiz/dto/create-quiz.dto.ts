import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  Min,
  IsBoolean,
  IsArray,
  ValidateNested,
  IsIn,
} from "class-validator";
import { Type } from "class-transformer";

export class CreateQuestionDto {
  @ApiProperty({ example: "What is the native token of Sui blockchain?" })
  @IsString()
  @IsNotEmpty()
  question: string;

  @ApiProperty({ example: "SUI" })
  @IsString()
  @IsNotEmpty()
  optionA: string;

  @ApiProperty({ example: "ETH" })
  @IsString()
  @IsNotEmpty()
  optionB: string;

  @ApiProperty({ example: "BTC" })
  @IsString()
  @IsNotEmpty()
  optionC: string;

  @ApiProperty({ example: "SOL" })
  @IsString()
  @IsNotEmpty()
  optionD: string;

  @ApiProperty({ example: "A", enum: ["A", "B", "C", "D"] })
  @IsString()
  @IsIn(["A", "B", "C", "D"])
  correctAnswer: string;
}

export class CreateQuizDto {
  @ApiProperty({ example: "event-uuid-here" })
  @IsString()
  @IsNotEmpty()
  eventId: string;

  @ApiProperty({ example: "Sui Blockchain Quiz" })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({ example: "Test your knowledge about Sui!" })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 60, description: "Seconds per question" })
  @IsInt()
  @Min(10)
  @IsOptional()
  timePerQuestion?: number;

  @ApiPropertyOptional({ example: 10, description: "XP reward for completion" })
  @IsInt()
  @Min(0)
  @IsOptional()
  rewardXp?: number;

  @ApiPropertyOptional({ example: 50, description: "Gold reward for perfect score" })
  @IsInt()
  @Min(0)
  @IsOptional()
  rewardGold?: number;

  @ApiProperty({ type: [CreateQuestionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateQuestionDto)
  questions: CreateQuestionDto[];
}

