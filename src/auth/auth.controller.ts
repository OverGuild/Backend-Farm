import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Step 1: Client gọi endpoint này để lấy nonce
   * GET /auth/challenge?walletAddress=0x...
   */
  @Get('challenge')
  getChallenge(@Query('walletAddress') walletAddress: string) {
    return this.authService.getChallenge(walletAddress);
  }

  /**
   * Step 2: Client sign message với nonce, gửi lên để verify
   * POST /auth/login
   */
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
