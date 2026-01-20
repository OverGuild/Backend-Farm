import { IsString, IsOptional, IsJSON } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBadgeDto {
    @ApiProperty({ example: 'ambassador-2025' })
    @IsString()
    slug: string;

    @ApiProperty({ example: 'OverGuild Ambassador' })
    @IsString()
    name: string;

    @ApiProperty({ example: 'Awarded to official ambassadors' })
    @IsString()
    description: string;

    @ApiPropertyOptional({ example: 'https://example.com/badge.png' })
    @IsString()
    @IsOptional()
    imageUrl?: string;

    @ApiPropertyOptional({ example: { twitter: 'required' } })
    @IsOptional()
    requirements?: any;
}
