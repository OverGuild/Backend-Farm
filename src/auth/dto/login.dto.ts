import { IsEthereumAddress, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @IsEthereumAddress()
  walletAddress: string;

  @IsString()
  @IsNotEmpty()
  signature: string;

  @IsString()
  @IsNotEmpty()
  message: string; // message đã được sign ở phía frontend
}
