import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class ClaimCatDto {
  @ApiProperty({
    description: "The type ID of the Cyber Cat to claim (1 to 7)",
    example: 1,
    minimum: 1,
    maximum: 7,
  })
  @IsInt()
  @Min(1)
  @Max(7)
  catType: number;
}

class CatStatsDto {
  @ApiPropertyOptional({ description: "Speed stat of the cat", example: 5 })
  @IsOptional()
  @IsInt()
  speed?: number;

  @ApiPropertyOptional({ description: "Power stat of the cat", example: 3 })
  @IsOptional()
  @IsInt()
  power?: number;

  @ApiPropertyOptional({ description: "Luck stat of the cat", example: 7 })
  @IsOptional()
  @IsInt()
  luck?: number;
}

export class UpdateCatDto {
  @ApiPropertyOptional({
    description: "New name for the cat",
    example: "Whiskers",
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: "Current mood of the cat",
    example: "happy",
  })
  @IsOptional()
  @IsString()
  mood?: string;

  @ApiPropertyOptional({
    description: "The last time the cat was fed",
    example: "2026-03-04T12:00:00Z",
  })
  @IsOptional()
  lastFedAt?: Date;

  @ApiPropertyOptional({
    description: "Updated stats of the cat",
    type: CatStatsDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => CatStatsDto)
  stats?: CatStatsDto;
}
