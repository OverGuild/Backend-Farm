import { Injectable } from "@nestjs/common";
import { ContractsClient } from "../blockchain/contracts.client";

const CARD_NAMES: Record<number, string> = {
  1: "ORIGIN_CAT",
  2: "MYSTIC_CAT",
  3: "SCHOLAR_CAT",
  4: "TIME_CAT",
  5: "NINJA_CAT",
  6: "SCOUT_CAT",
  7: "BUILDER_CAT",
};

@Injectable()
export class FriendCardsService {
  constructor(private readonly contractsClient: ContractsClient) {}

  async getBalances(address: string) {
    const balances = await this.contractsClient.getCardBalances(address);
    const cards = balances.map((balance, i) => ({
      id: i + 1,
      name: CARD_NAMES[i + 1],
      balance,
    }));
    return { address, balances, cards };
  }
}
