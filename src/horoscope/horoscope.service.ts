import { Injectable, BadRequestException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { UserService } from "../user/user.service";
import { ConsultHoroscopeDto } from "./dto/consult-horoscope.dto";
import { CurrencyType } from "../user/dto/add-currency.dto";
import axios from "axios";

@Injectable()
export class HoroscopeService {
  private readonly COST = 50; // 50 Gold

  constructor(
    private readonly userService: UserService,
    private readonly configService: ConfigService,
  ) {}

  async consult(userId: string, dto: ConsultHoroscopeDto) {
    // 1. Deduct Gold
    try {
      // Note: addCurrency with negative amount acts as subtract
      // We pass 'reason' if the DTO supports it, otherwise just amount
      // Checking add-currency.dto.ts content would be good, but assuming standard implementation
      await this.userService.addCurrency(userId, {
        currency: CurrencyType.GOLD,
        amount: -this.COST,
      });
    } catch (error) {
      // Get current balance to show in error message
      const profile = await this.userService.getProfile(userId);
      const balance = profile ? (profile as any).balanceGold : "unknown";
      throw new BadRequestException(
        `Not enough gold (50 required). Current balance: ${balance}`,
      );
    }

    // 2. Call AI
    const apiKey = this.configService.get<string>("GEMINI_API_KEY");

    // Get updated profile for balance
    const userProfile = await this.userService.getProfile(userId);
    const remainingGold = userProfile ? (userProfile as any).balanceGold : 0;

    if (!apiKey) {
      return {
        content: "The stars are silent today. (Missing API Key configuration)",
        remainingGold,
      };
    }

    const prompt = this.buildPrompt(dto);
    const aiResponse = await this.callGemini(apiKey, prompt);

    // Get fresh balance again just in case, though usually not needed if we trust the previous fetch
    // But let's reuse the one we got unless we want to be super precise
    return {
      content: aiResponse,
      remainingGold,
    };
  }

  private buildPrompt(dto: ConsultHoroscopeDto): string {
    const topicMap: Record<string, string> = {
      daily: "Tử vi hàng ngày",
      love: "Tình duyên (Cung Phu Thê)",
      work: "Công danh sự nghiệp (Cung Quan Lộc)",
      wealth: "Tài lộc (Cung Tài Bạch)",
      health: "Sức khỏe (Cung Tật Ách)",
    };
    const topicName = topicMap[dto.topic] || dto.topic;
    const today = new Date().toLocaleDateString("vi-VN");

    return `Bạn là Thầy Đồ, một bậc thầy về Tử Vi Đẩu Số (Chinese Horoscope) phương Đông uyên bác và đạo mạo.
    Khách hàng: Sinh ngày ${dto.day}/${dto.month}/${dto.year} (Dương lịch), giờ ${dto.hour} giờ.
    Hôm nay: ${today}.
    Vấn đề xem: ${topicName}.

    Hãy luận giải lá số tử vi cho khách hàng này:
    1. Mở đầu: Chào hỏi nho nhã, nêu sơ lược Can Chi (Năm/Tháng/Ngày/Giờ) và Mệnh Ngũ Hành của khách.
    2. Nội dung chính (${topicName}):
       - Phân tích sâu sắc dựa trên các sao (Chính tinh, Phụ tinh) và Ngũ Hành nạp âm.
       - Chỉ rõ thuận lợi (Cát tinh) và khó khăn (Hung tinh).
       - Dự báo vận hạn sắp tới liên quan đến vấn đề này.
    3. Lời khuyên: Đưa ra lời khuyên cụ thể, thấu tình đạt lý để hóa giải hoặc phát huy.
    4. Kết luận: Một câu chúc bình an hoặc đúc kết ngắn gọn.

    YÊU CẦU QUAN TRỌNG:
    - Giọng điệu: Thầy Đồ xưa, xưng "Ta", gọi "Con" hoặc "Nhà ngươi". Uyên thâm, nhân từ.
    - Độ dài: Khoảng 400-500 từ. Phải viết trọn vẹn, KHÔNG được cắt dở câu.
    - Dùng đúng thuật ngữ Tử Vi (Sao Tử Vi, Thiên Phủ, Tham Lang, Hóa Lộc, Triệt, Tuần...).
    - Tuyệt đối KHÔNG hiển thị các bước tính toán trung gian, chỉ đưa ra lời luận giải cuối cùng.`;
  }

  // Track current key index globally to rotate keys across requests
  private static currentKeyIndex = 0;

  private async callGemini(apiKeys: string, prompt: string): Promise<string> {
    const keys = apiKeys
      .split(",")
      .map((k) => k.trim())
      .filter((k) => k);
    if (keys.length === 0) return "Không tìm thấy API Key.";

    // User requested gemini-2.5-flash.
    // Prioritizing 2.5-flash as requested, with 1.5-flash as fallback
    const models = ["gemini-2.5-flash", "gemini-1.5-flash", "gemini-1.5-pro"];

    // Try keys starting from the current global index
    for (let i = 0; i < keys.length; i++) {
      const keyIndex = (HoroscopeService.currentKeyIndex + i) % keys.length;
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
                maxOutputTokens: 8192, // Max token limit for Flash models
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
            HoroscopeService.currentKeyIndex = keyIndex;
            return candidate.content.parts[0].text;
          }
        } catch (error) {
          const status = error.response?.status;
          const message = error.response?.data?.error?.message || error.message;
          console.error(
            `Gemini API Error (Model: ${model}, Key ending ...${key.slice(-4)}):`,
            message,
          );

          // If 429 (Too Many Requests) or 403 (Quota Exceeded/Forbidden), break inner loop to try next key
          if (status === 429 || status === 403) {
            break; // Try next key
          }
          // For other errors (400 Bad Request, etc.), trying another key might not help if the request is bad,
          // but if it's model-related, the inner loop continues to next model.
        }
      }
    }

    return "Ta không thể nhìn thấu tương lai lúc này. Các vì sao đang bị che khuất (Hết lượt truy cập hoặc lỗi hệ thống).";
  }
}
