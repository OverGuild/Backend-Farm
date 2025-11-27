import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaClient } from '@prisma/client';
import { ethers } from 'ethers';
import { LoginDto } from './dto/login.dto';
import { SeedService } from '../seed/seed.service';

@Injectable()
export class AuthService {
  private nonces = new Map<string, { nonce: string; message: string; expiresAt: number }>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaClient,
    private readonly seedService: SeedService,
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
    const { walletAddress, signature, nonce, username, network, avatar } = dto;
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

    // Upsert User và tự động tạo Garden nếu là lần đầu
    const user = await this.prisma.user.upsert({
      where: { walletAddress: wallet },
      create: {
        walletAddress: wallet,
        network: network || 'sui',
        username: username || null,
        avatar: avatar || null,
        lands: {
          create: {
            plotIndex: 0,
            soilQuality: { fertility: 50, hydration: 50 },
            plant: {
              create: {
                type: 'SOCIAL',
                stage: 'SEED',
                lastInteractedAt: new Date(),
                plantedAt: new Date(),
                growthPoints: 0,
                stageThresholds: { SEED: 0, SPROUT: 100, BLOOM: 250, FRUIT: 500 },
              },
            },
          },
        },
      },
      update: {
        ...(username && { username }),
        ...(avatar && { avatar }),
        ...(network && { network }),
      },
      include: {
        plants: true, // Include plants trong response
      },
    });

    // Give starter seed to new users
    if (user.lands.length === 1) {
      await this.seedService.addSeed(user.id, 'SOCIAL' as any, 'COMMON' as any);
    }

    const payload = { sub: user.id, walletAddress: user.walletAddress };
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        walletAddress: user.walletAddress,
        network: user.network,
        username: user.username,
        avatar: user.avatar,
        xp: user.xp,
        reputationScore: user.reputationScore,
        plantsCount: user.plants.length,
      },
      isNewUser: user.plants.length === 1, // Nếu chỉ có 1 plot = new user
    };
  }
}
