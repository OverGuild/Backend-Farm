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
  Matches,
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
  @ApiProperty({
    example: "cardano-basics",
    description: "Unique slug for the quiz",
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z0-9-]+$/, {
    message: "Slug must be lowercase letters, numbers, and hyphens only",
  })
  slug: string;

  @ApiProperty({ example: "Cardano Blockchain Quiz" })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({ example: "Test your knowledge about Cardano!" })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: "https://example.com/quiz-image.png" })
  @IsString()
  @IsOptional()
  imageUrl?: string;

  @ApiPropertyOptional({
    example: "BLOCKCHAIN",
    enum: ["GENERAL", "BLOCKCHAIN", "DEFI", "NFT", "GAMING"],
    description: "Quiz category",
  })
  @IsString()
  @IsIn(["GENERAL", "BLOCKCHAIN", "DEFI", "NFT", "GAMING"])
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    example: "MEDIUM",
    enum: ["EASY", "MEDIUM", "HARD"],
    description: "Quiz difficulty",
  })
  @IsString()
  @IsIn(["EASY", "MEDIUM", "HARD"])
  @IsOptional()
  difficulty?: string;

  @ApiPropertyOptional({ example: 60, description: "Seconds per question" })
  @IsInt()
  @Min(10)
  @IsOptional()
  timePerQuestion?: number;

  @ApiPropertyOptional({
    example: 10,
    description: "XP reward per correct answer",
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  rewardXp?: number;

  @ApiPropertyOptional({
    example: 100,
    description: "Gold reward for perfect score",
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  rewardGold?: number;

  @ApiPropertyOptional({
    example: "cardano-master",
    description: "Badge slug awarded for perfect score (5/5)",
  })
  @IsString()
  @IsOptional()
  rewardBadgeSlug?: string;

  @ApiPropertyOptional({ example: true, description: "Is quiz active?" })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({ type: [CreateQuestionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateQuestionDto)
  questions: CreateQuestionDto[];
}
