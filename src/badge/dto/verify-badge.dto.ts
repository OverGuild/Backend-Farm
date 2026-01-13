import { IsString, IsBoolean, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyBadgeDto {
    @ApiProperty({ description: 'The ID of the user to verify' })
    @IsUUID()
    userId: string;

    @ApiProperty({ description: 'The ID of the badge to verify' })
    @IsUUID()
    badgeId: string;

    @ApiProperty({ description: 'Whether the proof is valid (true/false)' })
    @IsBoolean()
    isValid: boolean;
}
