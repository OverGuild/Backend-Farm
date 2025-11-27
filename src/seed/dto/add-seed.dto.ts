import { IsEnum, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { SeedType, SeedRarity } from '@prisma/client';

export class AddSeedDto {
  @ApiProperty({ enum: SeedType, example: SeedType.SOCIAL })
  @IsEnum(SeedType)
  type: SeedType;

  @ApiProperty({ enum: SeedRarity, example: SeedRarity.COMMON, required: false })
  @IsEnum(SeedRarity)
  @IsOptional()
  rarity?: SeedRarity;
}