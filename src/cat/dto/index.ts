import { IsInt, IsOptional, IsString, Max, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class ClaimCatDto {
  @IsInt()
  @Min(1)
  @Max(7)
  catType: number;
}

class CatStatsDto {
  @IsOptional()
  @IsInt()
  speed?: number;

  @IsOptional()
  @IsInt()
  power?: number;

  @IsOptional()
  @IsInt()
  luck?: number;
}

export class UpdateCatDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  mood?: string;

  @IsOptional()
  lastFedAt?: Date;

  @IsOptional()
  @ValidateNested()
  @Type(() => CatStatsDto)
  stats?: CatStatsDto;
}
