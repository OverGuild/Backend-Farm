import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { ContractsClient } from "../blockchain/contracts.client";
import { NETWORK_CONFIGS, NetworkName } from "../blockchain/network-configs";
import { ConfigService } from "@nestjs/config";
import { ClaimCatDto, UpdateCatDto } from "./dto";

@Injectable()
export class CatService {
  private readonly contractAddress: string;
  private readonly chainId: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly contractsClient: ContractsClient,
    private readonly config: ConfigService,
  ) {
    const network = config.get<string>("BLOCKCHAIN_NETWORK") as
      | NetworkName
      | undefined;
    const cfg = network ? NETWORK_CONFIGS[network] : null;
    this.contractAddress = cfg?.contracts.friendCards ?? "";
    this.chainId = cfg?.chainId ?? 0;
  }

  async claim(userId: string, dto: ClaimCatDto) {
    const existing = await this.prisma.cyberCat.findUnique({
      where: { userId },
    });
    if (existing) throw new ConflictException("CyberCat already claimed");

    const cat = await this.prisma.cyberCat.create({
      data: { userId, catType: dto.catType, skills: [], equippedItems: [] },
    });

    return {
      cat,
      contractAddress: this.contractAddress,
      chainId: this.chainId,
    };
  }

  async get(userId: string, walletAddressEvm: string | null) {
    const cat = await this.prisma.cyberCat.findUnique({ where: { userId } });
    if (!cat)
      throw new NotFoundException("No CyberCat found — claim one first");

    const balances = walletAddressEvm
      ? await this.contractsClient.getCardBalances(walletAddressEvm)
      : Array(7).fill(0);

    return {
      cat,
      onChain: {
        catType: balances.findIndex((b) => b > 0) + 1 || 0,
        balances,
      },
    };
  }

  async update(userId: string, dto: UpdateCatDto) {
    const cat = await this.prisma.cyberCat.findUnique({ where: { userId } });
    if (!cat) throw new NotFoundException("No CyberCat found");

    return this.prisma.cyberCat.update({
      where: { userId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.mood !== undefined && { mood: dto.mood }),
        ...(dto.lastFedAt !== undefined && {
          lastFedAt: new Date(dto.lastFedAt),
        }),
        ...(dto.stats !== undefined && { stats: dto.stats as object }),
      },
    });
  }
}
