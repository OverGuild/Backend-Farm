import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateGameDto {
    @ApiProperty({ example: 'Flappy Bird', description: 'Name of the game' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ example: 'A simple flying game', description: 'Description of the game', required: false })
    @IsString()
    @IsOptional()
    description?: string;
}
