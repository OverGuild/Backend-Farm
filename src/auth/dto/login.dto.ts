import { IsEthereumAddress, IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class LoginDto {
  @IsEthereumAddress()
  walletAddress: string;

  @IsString()
  @IsNotEmpty()
  signature: string;

  @IsString()
  @IsNotEmpty()
  nonce: string;

  @IsString()
  @IsOptional()
  username?: string;

  @IsString()
  @IsOptional()
  @IsIn(['sui', 'ethereum', 'polygon', 'bsc', 'arbitrum', 'optimism'])
  network?: string; // Default: 'sui'

  @IsString()
  @IsOptional()
  avatar?: string; // Avatar URL
}
