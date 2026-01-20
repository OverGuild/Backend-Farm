import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ClaimBadgeDto {
    @ApiProperty({
        description: 'Proof of completion (URL or Transaction Hash)',
        example: 'https://twitter.com/user/status/123456789'
    })
    @IsString()
    @IsNotEmpty()
    proof: string;
}
