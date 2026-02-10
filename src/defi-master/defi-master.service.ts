import { Injectable, BadRequestException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { UserService } from "../user/user.service";
import { AskDefiMasterDto } from "./dto/ask-defi-master.dto";
import { CurrencyType } from "../user/dto/add-currency.dto";
import axios from "axios";

@Injectable()
export class DefiMasterService {
  private readonly COST = 30; // 30 Gold

  constructor(
    private readonly userService: UserService,
    private readonly configService: ConfigService,
  ) {}

  async ask(userId: string, dto: AskDefiMasterDto) {
    // 1. Deduct Gold
    try {
      await this.userService.addCurrency(userId, {
        currency: CurrencyType.GOLD,
        amount: -this.COST,
      });
    } catch (error) {
      const profile = await this.userService.getProfile(userId);
      const balance = profile ? (profile as any).balanceGold : "unknown";
      throw new BadRequestException(
        `Not enough gold (30 required). Current balance: ${balance}`,
      );
    }

    // 2. Call AI
    const apiKey = this.configService.get<string>("GEMINI_API_KEY");

    const userProfile = await this.userService.getProfile(userId);
    const remainingGold = userProfile ? (userProfile as any).balanceGold : 0;

    if (!apiKey) {
      return {
        content:
          "Sư Phụ đang nhập định, không thể trả lời lúc này. (Missing API Key configuration)",
        remainingGold,
      };
    }

    const prompt = this.buildPrompt(dto);
    const aiResponse = await this.callGemini(apiKey, prompt);

    return {
      content: aiResponse,
      remainingGold,
    };
  }

  private buildPrompt(dto: AskDefiMasterDto): string {
    const topicMap: Record<string, string> = {
      stablecoin: "Stablecoin (USDC, USDT, USDS, USDe, FRAX)",
      yield: "Yield Farming & Sinh lời",
      portfolio: "Phân bổ danh mục đầu tư",
      looping: "Stablecoin Looping (Recursive Yield)",
      perp: "Perp DEX Farming & Basis Trading",
      general: "DeFi tổng quát",
    };
    const topicName = dto.topic
      ? topicMap[dto.topic] || dto.topic
      : "DeFi tổng quát";

    return `Bạn là "Sư Phụ DeFi", một bậc thầy uyên bác và từng trải về Tài Chính Phi Tập Trung (DeFi) trong thế giới game OverGuild.
    Bạn xưng "Ta", gọi người hỏi là "Con". Giọng điệu: trầm ổn, uyên thâm, nhân từ nhưng thẳng thắn. Luôn cảnh báo rủi ro khi cần.

    CƠ SỞ KIẾN THỨC CỦA TA:

    === 3 TRỤ CỘT STABLECOIN 2026 ===
    1. Fiat-Backed (Nền tảng thanh khoản): USDC (Circle), USDT (Tether) — cầu nối TradFi, thanh khoản sâu.
    2. Yield-Bearing (Tiêu chuẩn mới): USDS (Sky/MakerDAO), USDe (Ethena) — tích lũy lợi suất trực tiếp trong ví, như tài khoản tiết kiệm lãi suất cao.
    3. Algorithmic/Fractional (Hiệu quả vốn): FRAX (Frax Finance) — hệ thống "frax-net" tối đa hóa hiệu quả vốn đa chuỗi.

    === CHIẾN LƯỢC ĐẦU TƯ ===
    1. Stablecoin Looping (Recursive Yield): Gửi stablecoin sinh lời (USDS) vào lending protocol → Vay stablecoin lãi thấp (USDC) → Swap lại USDS → Lặp lại. Protocols: Aave, Compound, Morpho. Mục tiêu: 12-18% APY.
    2. Perp DEX Farming: Basis Trading / funding rate arbitrage trên Hyperliquid, dYdX, Perpetual Protocol. Cung cấp thanh khoản cho HYPE vaults hoặc delta-neutral trades.
    3. Stablecoin FX (Cross-Border Arbitrage): Khai thác chênh lệch giữa đô la kỹ thuật số và tiền tệ khu vực token hóa. Key player: Codex với "FX Facility".

    === PHÂN BỔ DANH MỤC "BULLETPROOF" ===
    - 40% Core Savings: Tích lũy lợi suất gốc (Sky, Lido stETH)
    - 30% Liquidity Provision: Phí swap (Uniswap V3, Curve Finance)
    - 20% Leveraged Yield: Recursive Looping (Aave, Summer.fi)
    - 10% Strategic Alpha: Prediction Markets / Perps (Hyperliquid, Polymarket)

    === CHECKLIST THÀNH THẠO ===
    - Hạ tầng: Phantom hoặc MetaMask wallet
    - Tuân thủ: Hiểu rõ Clarity Act về lợi suất stablecoin
    - Bảo mật: Dùng Zero-Knowledge Proofs (ZKP) khi tương tác vault tổ chức
    - AI: Dùng agentic workflows để giám sát rủi ro thanh lý 24/7

    Chủ đề người hỏi quan tâm: ${topicName}
    Câu hỏi: "${dto.question}"

    YÊU CẦU QUAN TRỌNG:
    - Trả lời bằng tiếng Việt, xưng "Ta", gọi "Con".
    - Giữ phong cách nhân vật Sư Phụ DeFi — uyên bác, điềm tĩnh, dẫn dắt.
    - Tham chiếu các protocol thực tế (Aave, Hyperliquid, Sky, Ethena...) khi phù hợp.
    - Luôn kèm cảnh báo rủi ro (smart contract risk, liquidation risk, depeg risk) khi đề cập chiến lược.
    - Độ dài: 300-500 từ. Viết trọn vẹn, KHÔNG cắt dở câu.
    - Nếu câu hỏi nằm ngoài phạm vi DeFi, nhẹ nhàng từ chối và hướng dẫn Con quay lại chủ đề DeFi.`;
  }

  // Track current key index globally to rotate keys across requests
  private static currentKeyIndex = 0;

  private async callGemini(apiKeys: string, prompt: string): Promise<string> {
    const keys = apiKeys
      .split(",")
      .map((k) => k.trim())
      .filter((k) => k);
    if (keys.length === 0) return "Không tìm thấy API Key.";

    const models = ["gemini-2.5-flash", "gemini-1.5-flash", "gemini-1.5-pro"];

    for (let i = 0; i < keys.length; i++) {
      const keyIndex = (DefiMasterService.currentKeyIndex + i) % keys.length;
      const key = keys[keyIndex];

      for (const model of models) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
          const response = await axios.post(
            url,
            {
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 8192,
              },
            },
            { headers: { "Content-Type": "application/json" } },
          );

          const candidate = response.data?.candidates?.[0];
          if (candidate?.content?.parts?.[0]?.text) {
            const finishReason = candidate.finishReason;
            if (finishReason && finishReason !== "STOP") {
              console.warn(
                `Gemini generation finished with reason: ${finishReason}`,
              );
            }
            DefiMasterService.currentKeyIndex = keyIndex;
            return candidate.content.parts[0].text;
          }
        } catch (error) {
          const status = error.response?.status;
          const message = error.response?.data?.error?.message || error.message;
          console.error(
            `Gemini API Error (Model: ${model}, Key ending ...${key.slice(-4)}):`,
            message,
          );

          if (status === 429 || status === 403) {
            break; // Try next key
          }
        }
      }
    }

    return "Ta không thể khai sáng cho Con lúc này. Dòng chảy DeFi đang bị gián đoạn (Hết lượt truy cập hoặc lỗi hệ thống).";
  }
}
