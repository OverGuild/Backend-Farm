import { IsString, IsOptional, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpsertContentDto {
    @ApiPropertyOptional({
        description: 'Identifier for the AI agent pushing the content',
    })
    @IsOptional()
    @IsString()
    agentId?: string;

    @ApiPropertyOptional({
        description: 'Title of the content block',
    })
    @IsOptional()
    @IsString()
    title?: string;

    @ApiPropertyOptional({
        description: 'Category for filtering content',
    })
    @IsOptional()
    @IsString()
    category?: string;

    @ApiProperty({
        description: 'The main markdown content body',
    })
    @IsNotEmpty()
    @IsString()
    content: string;

    @ApiPropertyOptional({
        description: 'A unique reference string to allow upserting (updating) an existing document',
    })
    @IsOptional()
    @IsString()
    reference?: string;
}
