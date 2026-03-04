import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ethers } from "ethers";
import {
  CYBERCAT_ENGINE_ABI,
  FRIEND_CARDS_ABI,
  ANYWHERE_DOOR_RECEIVER_ABI,
  REPUTATION_USC_ABI,
} from "./abis";
import { NETWORK_CONFIGS, NetworkName } from "./network-configs";

@Injectable()
export class ContractsClient {
  private readonly logger = new Logger(ContractsClient.name);
  private readonly engine: ethers.Contract | null = null;
  private readonly friendCards: ethers.Contract | null = null;
  private readonly anywhereDoorReceiver: ethers.Contract | null = null;
  private readonly reputationUSC: ethers.Contract | null = null;

  constructor(private readonly config: ConfigService) {
    const network = config.get<string>("BLOCKCHAIN_NETWORK") as
      | NetworkName
      | undefined;
    const privateKey = config.get<string>("BLOCKCHAIN_PRIVATE_KEY");

    if (!network || !privateKey || !NETWORK_CONFIGS[network]) {
      this.logger.warn(
        "Blockchain env vars not set — ContractsClient disabled",
      );
      return;
    }

    const { rpcUrl, contracts } = NETWORK_CONFIGS[network];
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const signer = new ethers.Wallet(privateKey, provider);
    this.engine = new ethers.Contract(
      contracts.cyberCatEngine,
      CYBERCAT_ENGINE_ABI,
      signer,
    );
    this.friendCards = new ethers.Contract(
      contracts.friendCards,
      FRIEND_CARDS_ABI,
      signer,
    );

    if (contracts.anywhereDoorReceiver) {
      this.anywhereDoorReceiver = new ethers.Contract(
        contracts.anywhereDoorReceiver,
        ANYWHERE_DOOR_RECEIVER_ABI,
        provider,
      );
    }

    const uscAddress = config.get<string>("USC_CONTRACT_ADDRESS");
    if (uscAddress) {
      this.reputationUSC = new ethers.Contract(
        uscAddress,
        REPUTATION_USC_ABI,
        provider,
      );
    }

    this.logger.log(
      `ContractsClient initialized on ${network} (chain ${NETWORK_CONFIGS[network].chainId})`,
    );
  }

  async recordQuestCompletion(
    userAddress: string,
    txHash: string,
  ): Promise<string | null> {
    if (!this.engine) return null;
    try {
      const tx = await this.engine.recordQuestCompletion(
        userAddress,
        ethers.id(txHash),
      );
      await tx.wait();
      this.logger.log(`recordQuestCompletion tx: ${tx.hash}`);
      return tx.hash;
    } catch (e) {
      this.logger.error(`recordQuestCompletion failed: ${e.message}`);
      return null;
    }
  }

  async mintFriendCard(
    addr1: string,
    addr2: string,
    cardId: number,
  ): Promise<string | null> {
    if (!this.friendCards) return null;
    try {
      const tx = await this.friendCards.mintFriendCard(addr1, addr2, cardId);
      await tx.wait();
      this.logger.log(`mintFriendCard tx: ${tx.hash}`);
      return tx.hash;
    } catch (e) {
      this.logger.error(`mintFriendCard failed: ${e.message}`);
      return null;
    }
  }

  async getLatestBridgeReport(userAddress: string) {
    if (!this.anywhereDoorReceiver) return null;
    try {
      const report =
        await this.anywhereDoorReceiver.getLatestReport(userAddress);
      return report;
    } catch (e) {
      this.logger.error(`getLatestBridgeReport failed: ${e.message}`);
      return null;
    }
  }

  async getCardBalances(walletAddress: string): Promise<number[]> {
    if (!this.friendCards) return Array(7).fill(0);
    try {
      const balances: bigint[] =
        await this.friendCards.getCardBalances(walletAddress);
      return balances.map(Number);
    } catch {
      return Array(7).fill(0);
    }
  }

  async getReputationScore(walletAddress: string): Promise<number> {
    if (!this.reputationUSC) return 0;
    try {
      const score: bigint = await this.reputationUSC.getScore(walletAddress);
      return Number(score);
    } catch {
      return 0;
    }
  }
}
