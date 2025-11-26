import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaClient } from '@prisma/client';
import { ethers } from 'ethers';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  private nonces = new Map<string, { nonce: string; message: string; expiresAt: number }>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaClient,
  ) {}

  async getChallenge(walletAddress: string) {
    const nonce = ethers.hexlify(ethers.randomBytes(32));
    const timestamp = new Date().toISOString();
    const message = `Sign this message to login to OverGuild:\n\nNonce: ${nonce}\nTimestamp: ${timestamp}`;
    const expiresAt = Date.now() + 5 * 60 * 1000;

    this.nonces.set(walletAddress.toLowerCase(), { nonce, message, expiresAt });

    return { nonce, message };
  }

  async login(dto: LoginDto) {
    const { walletAddress, signature, nonce, username } = dto;
    const wallet = walletAddress.toLowerCase();

    const stored = this.nonces.get(wallet);
    if (!stored || stored.nonce !== nonce) {
      throw new UnauthorizedException('Invalid or expired nonce');
    }
    if (Date.now() > stored.expiresAt) {
      this.nonces.delete(wallet);
      throw new UnauthorizedException('Nonce expired');
    }

    let recovered: string;
    try {
      recovered = ethers.verifyMessage(stored.message, signature);
    } catch (e) {
      throw new UnauthorizedException('Invalid signature');
    }

    if (recovered.toLowerCase() !== wallet) {
      throw new UnauthorizedException('Signature does not match wallet');
    }

    this.nonces.delete(wallet);

    // Upsert với username nếu có
    const user = await this.prisma.user.upsert({
      where: { walletAddress: wallet },
      create: {
        walletAddress: wallet,
        username: username || null, // Nếu không có username, để null
      },
      update: {
        // Chỉ update username nếu user gửi lên VÀ DB chưa có
        ...(username && { username }),
      },
    });

    const payload = { sub: user.id, walletAddress: user.walletAddress };
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        walletAddress: user.walletAddress,
        username: user.username,
        xp: user.xp,
        reputationScore: user.reputationScore,
      },
    };
  }
}
