import { Injectable, BadRequestException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { UserService } from "../user/user.service";
import { DrawTarotDto, TarotTopic, TarotSpread } from "./dto/draw-tarot.dto";
import { CurrencyType } from "../user/dto/add-currency.dto";
import axios from "axios";

export interface TarotInterpretation {
  cardInterpretations: Array<{ cardId: string; interpretation: string }>;
  overallReading: string;
  advice: string;
}

@Injectable()
export class TarotService {
  private readonly SPREAD_COSTS: Record<TarotSpread, number> = {
    [TarotSpread.SINGLE]: 20,
    [TarotSpread.THREE_CARD]: 40,
    [TarotSpread.FIVE_CARD]: 60,
    [TarotSpread.CELTIC_CROSS]: 100,
  };

  private readonly systemPrompt = `Bạn là một chuyên gia Tarot giàu kinh nghiệm với hơn 20 năm hành nghề. Bạn giải nghĩa bài Tarot một cách sâu sắc, tâm linh nhưng vẫn thực tế.

Quy tắc:
- LUÔN trả lời bằng tiếng Việt
- Giải thích chi tiết từng lá bài theo vị trí và hướng (xuôi/ngược)
- Kết nối các lá bài với nhau để tạo câu chuyện mạch lạc
- Đưa ra lời khuyên cụ thể, thực tế và tích cực
- Có thể dùng **in đậm** để nhấn mạnh điểm quan trọng
- CHỈ trả về JSON hợp lệ, không có text thừa`;

  constructor(
    private readonly userService: UserService,
    private readonly configService: ConfigService,
  ) {}

  private static currentKeyIndex = 0;

  async interpret(userId: string, dto: DrawTarotDto) {
    const cost = this.SPREAD_COSTS[dto.spread] || 20;

    // 1. Deduct Gold
    try {
      await this.userService.addCurrency(userId, {
        currency: CurrencyType.GOLD,
        amount: -cost,
      });
    } catch (error) {
      const profile = await this.userService.getProfile(userId);
      const balance = profile ? (profile as any).balanceGold : "unknown";
      throw new BadRequestException(
        `Không đủ vàng (cần ${cost}). Số dư hiện tại: ${balance}`,
      );
    }

    // 2. Try Perplexity first if key exists
    const perplexityKey = this.configService.get<string>("PERPLEXITY_API_KEY");
    const geminiKeys = this.configService.get<string>("GEMINI_API_KEY");

    const userProfile = await this.userService.getProfile(userId);
    const remainingGold = userProfile ? (userProfile as any).balanceGold : 0;

    const prompt = this.buildPrompt(dto);
    let interpretation: TarotInterpretation | null = null;

    if (perplexityKey) {
      interpretation = await this.callPerplexity(perplexityKey, prompt, dto);
    }

    // 3. Fallback to Gemini if Perplexity failed or key is missing
    if (!interpretation && geminiKeys) {
      interpretation = await this.callGemini(geminiKeys, prompt);
    }

    if (!interpretation) {
      return {
        interpretation: null,
        error:
          "Các lá bài đang im lặng. (Thiếu cấu hình API Key hoặc lỗi hệ thống)",
        remainingGold,
      };
    }

    return {
      interpretation,
      remainingGold,
    };
  }

  private buildPrompt(dto: DrawTarotDto): string {
    const topicMap: Record<string, string> = {
      [TarotTopic.LOVE]: "Tình yêu",
      [TarotTopic.CAREER]: "Sự nghiệp",
      [TarotTopic.FINANCE]: "Tài chính",
      [TarotTopic.HEALTH]: "Sức khỏe",
      [TarotTopic.FAMILY]: "Gia đình",
      [TarotTopic.GENERAL]: "Tổng quát",
    };

    const spreadMap: Record<string, string> = {
      [TarotSpread.SINGLE]: "Một Lá",
      [TarotSpread.THREE_CARD]: "Ba Lá (Quá khứ - Hiện tại - Tương lai)",
      [TarotSpread.FIVE_CARD]: "Năm Lá",
      [TarotSpread.CELTIC_CROSS]: "Celtic Cross (10 lá)",
    };

    const cardsDescription = dto.drawnCards
      .map((card, index) => {
        const orientation = card.orientation === "upright" ? "xuôi" : "ngược";
        return `${index + 1}. ${card.cardName} (${orientation}) - Vị trí: ${card.positionName}\n   Ý nghĩa cơ bản: ${card.meaning}`;
      })
      .join("\n");

    const cardJsonTemplate = dto.drawnCards
      .map((card) => `{"cardId": "${card.cardId}", "interpretation": "..."}`)
      .join(",\n        ");

    return `Hãy giải bài Tarot sau đây một cách chi tiết và sâu sắc.

📌 CÂU HỎI: "${dto.question}"
📌 CHỦ ĐỀ: ${topicMap[dto.topic || TarotTopic.GENERAL]}
📌 KIỂU TRẢI BÀI: ${spreadMap[dto.spread] || dto.spread}

🎴 CÁC LÁ BÀI ĐÃ RÚT:
${cardsDescription}

Hãy phân tích:
1. Giải nghĩa chi tiết từng lá bài theo vị trí và hướng của nó
2. Kết nối các lá bài để đưa ra cái nhìn tổng quan
3. Đưa ra lời khuyên cụ thể và thực tế

Trả về JSON theo format sau (CHỈ JSON, không có text khác):
{
    "cardInterpretations": [
        ${cardJsonTemplate}
    ],
    "overallReading": "...",
    "advice": "..."
}`;
  }

  private async callPerplexity(
    apiKey: string,
    prompt: string,
    dto: DrawTarotDto,
  ): Promise<TarotInterpretation | null> {
    try {
      const response = await axios.post(
        "https://api.perplexity.ai/chat/completions",
        {
          model: "sonar",
          messages: [
            { role: "system", content: this.systemPrompt },
            { role: "user", content: prompt },
          ],
          temperature: 0.7,
          max_tokens: 2000,
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
        },
      );

      let content = response.data?.choices?.[0]?.message?.content?.trim();
      if (!content) return null;

      // Clean markdown code blocks
      if (content.startsWith("```json")) content = content.slice(7);
      if (content.startsWith("```")) content = content.slice(3);
      if (content.endsWith("```")) content = content.slice(0, -3);

      // Remove citations [1], [2], etc.
      content = content.replace(/\[\d+\]/g, "");

      return JSON.parse(content.trim()) as TarotInterpretation;
    } catch (error) {
      console.error(
        "Perplexity API Error:",
        error.response?.data || error.message,
      );
      return null;
    }
  }

  private async callGemini(
    apiKeys: string,
    prompt: string,
  ): Promise<TarotInterpretation | null> {
    const keys = apiKeys
      .split(",")
      .map((k) => k.trim())
      .filter((k) => k);
    if (keys.length === 0) return null;

    const models = ["gemini-2.5-flash", "gemini-1.5-flash", "gemini-1.5-pro"];

    for (let i = 0; i < keys.length; i++) {
      const keyIndex = (TarotService.currentKeyIndex + i) % keys.length;
      const key = keys[keyIndex];

      for (const model of models) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
          const response = await axios.post(
            url,
            {
              contents: [
                {
                  role: "user",
                  parts: [{ text: this.systemPrompt + "\n\n" + prompt }],
                },
              ],
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 8192,
                responseMimeType: "application/json",
              },
            },
            { headers: { "Content-Type": "application/json" } },
          );

          const candidate = response.data?.candidates?.[0];
          if (candidate?.content?.parts?.[0]?.text) {
            TarotService.currentKeyIndex = keyIndex;
            let content = candidate.content.parts[0].text.trim();
            // Clean markdown code blocks if present
            if (content.startsWith("```json")) content = content.slice(7);
            if (content.startsWith("```")) content = content.slice(3);
            if (content.endsWith("```")) content = content.slice(0, -3);
            return JSON.parse(content) as TarotInterpretation;
          }
        } catch (error) {
          const status = error.response?.status;
          // If 429 (Too Many Requests) or 403 (Quota Exceeded), break inner loop to try next key
          if (status === 429 || status === 403) {
            break;
          }
          console.error(
            `Gemini API Error (${model}):`,
            error.response?.data?.error?.message || error.message,
          );
        }
      }
    }
    return null;
  }
}
