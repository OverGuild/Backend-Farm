import { IsString, IsNotEmpty, IsOptional } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class AskDefiMasterDto {
  @ApiProperty({
    example: "What is stablecoin looping?",
    description: "The DeFi question to ask the master",
  })
  @IsString()
  @IsNotEmpty()
  question: string;

  @ApiProperty({
    example: "looping",
    description:
      "Optional topic hint (stablecoin, yield, portfolio, looping, perp, general)",
    required: false,
  })
  @IsString()
  @IsOptional()
  topic?: string;
}
