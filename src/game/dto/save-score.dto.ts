import { IsString, IsInt, IsOptional, Min, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SaveScoreDto {
    @ApiProperty({ example: 'flappy-bird', description: 'Unique identifier for the game' })
    @IsString()
    gameId: string;

    @ApiProperty({ example: 1500, description: 'Score achieved in the game' })
    @IsInt()
    @Min(0)
    score: number;

    @ApiProperty({ example: { level: 5, time: 120 }, description: 'Additional metadata' })
    @IsOptional()
    @IsObject()
    metadata?: Record<string, any>;
}
