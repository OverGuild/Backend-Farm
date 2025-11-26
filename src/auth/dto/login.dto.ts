import { IsEthereumAddress, IsNotEmpty, IsOptional, IsString } from 'class-validator';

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
  username?: string; // Optional: User có thể đặt username lúc login
}
