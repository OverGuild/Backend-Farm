import { IsString, IsNotEmpty, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for triggering a cross-chain bridge via CRE workflow.
 */
export class TriggerBridgeDto {
    @ApiProperty({ example: '421614', description: 'Source chain ID' })
    @IsString()
    @IsNotEmpty()
    sourceChain: string;

    @ApiProperty({ example: '84532', description: 'Destination chain ID' })
    @IsString()
    @IsNotEmpty()
    destChain: string;

    @ApiProperty({
        example: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
        description: 'Token contract address',
    })
    @IsString()
    @Matches(/^0x[a-fA-F0-9]{40}$/, { message: 'Invalid token address' })
    token: string;

    @ApiProperty({
        example: '100000000000000000',
        description: 'Amount in wei',
    })
    @IsString()
    @IsNotEmpty()
    amount: string;

    @ApiProperty({
        example: '0x1234567890abcdef1234567890abcdef12345678',
        description: 'User wallet address',
    })
    @IsString()
    @Matches(/^0x[a-fA-F0-9]{40}$/, { message: 'Invalid user address' })
    userAddress: string;
}
