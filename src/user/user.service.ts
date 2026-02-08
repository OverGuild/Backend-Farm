import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Inject,
} from "@nestjs/common";
import { UserRepository } from "./user.repository";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { AddCurrencyDto, CurrencyType } from "./dto/add-currency.dto";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { WalletService } from "../wallet/wallet.service";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import type { Cache } from "cache-manager";

@Injectable()
export class UserService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly eventEmitter: EventEmitter2,
    private readonly walletService: WalletService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async getProfile(userId: string) {
    const cacheKey = `user_profile:${userId}`;
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      return cached;
    }

    const user = await this.userRepo.findProfile(userId);

    if (user) {
      await this.cacheManager.set(cacheKey, user, 60000); // 60s
    }

    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const updated = await this.userRepo.update(userId, dto, {
      id: true,
      walletAddress: true,
      network: true,
      username: true,
      avatar: true,
      characterType: true,
      bio: true,
      twitter: true,
      github: true,
      discord: true,
      xp: true,
      reputationScore: true,
      balanceGold: true,
      balanceGem: true,
      createdAt: true,
      updatedAt: true,
    });

    await this.invalidateProfileCache(userId);
    return updated;
  }

  /**
   * Add or subtract currency from user balance
   * Positive amount = add, Negative amount = subtract
   */
  async addCurrency(userId: string, dto: AddCurrencyDto) {
    // Map currency type to field name
    const fieldMap: Record<CurrencyType, string> = {
      [CurrencyType.GOLD]: "balanceGold",
      [CurrencyType.GEM]: "balanceGem",
    };

    const field = fieldMap[dto.currency];

    // Get current balance
    const user = await this.userRepo.findById(userId, { [field]: true });

    if (!user) {
      throw new BadRequestException("User not found");
    }

    const currentBalance = (user as any)[field] || 0;
    const newBalance = currentBalance + dto.amount;

    // Prevent negative balance
    if (newBalance < 0) {
      throw new BadRequestException(
        `Insufficient ${dto.currency}. Current: ${currentBalance}, Requested: ${dto.amount}`,
      );
    }

    // Update balance
    const updated = await this.userRepo.update(
      userId,
      { [field]: newBalance },
      {
        id: true,
        balanceGold: true,
        balanceGem: true,
      },
    );

    this.eventEmitter.emit("currency.updated", {
      userId,
      gold: updated.balanceGold,
      gem: updated.balanceGem,
    });

    return {
      success: true,
      currency: dto.currency,
      previousBalance: currentBalance,
      amount: dto.amount,
      newBalance: newBalance,
      balances: {
        gold: updated.balanceGold,
        gem: updated.balanceGem,
      },
    };
  }

  // Helper to invalidate cache from other services if needed
  async invalidateProfileCache(userId: string) {
    await this.cacheManager.del(`user_profile:${userId}`);
  }

  async getPrivateKey(userId: string, network: string): Promise<string> {
    const mnemonic = await this.userRepo.findMnemonic(userId);

    if (!mnemonic) {
      throw new NotFoundException("User wallet not found or not initialized");
    }

    const decryptedMnemonic = this.walletService.decrypt(mnemonic);
    // Cast network string to valid set if needed, or rely on service validation
    // Accepted networks: 'EVM', 'SUI', 'APTOS', 'CARDANO'
    const validNetworks = ["EVM", "SUI", "APTOS", "CARDANO"];
    const net = network.toUpperCase();
    if (!validNetworks.includes(net)) {
      throw new BadRequestException(
        `Invalid network. Supported: ${validNetworks.join(", ")}`,
      );
    }

    return this.walletService.getPrivateKey(decryptedMnemonic, net as any);
  }

  @OnEvent("currency.updated")
  async handleCurrencyUpdate(payload: { userId: string }) {
    await this.invalidateProfileCache(payload.userId);
  }

  @OnEvent("land.updated")
  async handleLandUpdate(payload: { userId: string }) {
    await this.invalidateProfileCache(payload.userId);
  }
}
