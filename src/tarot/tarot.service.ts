import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserService } from '../user/user.service';
import { DrawTarotDto, TarotTopic, TarotSpread } from './dto/draw-tarot.dto';
import { CurrencyType } from '../user/dto/add-currency.dto';
import axios from 'axios';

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
      const balance = profile ? (profile as any).balanceGold : 'unknown';
      throw new BadRequestException(`Không đủ vàng (cần ${cost}). Số dư hiện tại: ${balance}`);
    }

    // 2. Call Perplexity AI
    const apiKey = this.configService.get<string>('PERPLEXITY_API_KEY');
    const userProfile = await this.userService.getProfile(userId);
    const remainingGold = userProfile ? (userProfile as any).balanceGold : 0;

    if (!apiKey) {
      return {
        interpretation: null,
        error: 'Các lá bài đang im lặng. (Thiếu cấu hình API Key)',
        remainingGold,
      };
    }

    const prompt = this.buildPrompt(dto);
    const interpretation = await this.callPerplexity(apiKey, prompt, dto);

    return {
      interpretation,
      remainingGold,
    };
  }

  private buildPrompt(dto: DrawTarotDto): string {
    const topicMap: Record<string, string> = {
      [TarotTopic.LOVE]: 'Tình yêu',
      [TarotTopic.CAREER]: 'Sự nghiệp',
      [TarotTopic.FINANCE]: 'Tài chính',
      [TarotTopic.HEALTH]: 'Sức khỏe',
      [TarotTopic.FAMILY]: 'Gia đình',
      [TarotTopic.GENERAL]: 'Tổng quát',
    };

    const spreadMap: Record<string, string> = {
      [TarotSpread.SINGLE]: 'Một Lá',
      [TarotSpread.THREE_CARD]: 'Ba Lá (Quá khứ - Hiện tại - Tương lai)',
      [TarotSpread.FIVE_CARD]: 'Năm Lá',
      [TarotSpread.CELTIC_CROSS]: 'Celtic Cross (10 lá)',
    };

    const cardsDescription = dto.drawnCards
      .map((card, index) => {
        const orientation = card.orientation === 'upright' ? 'xuôi' : 'ngược';
        return `${index + 1}. ${card.cardName} (${orientation}) - Vị trí: ${card.positionName}\n   Ý nghĩa cơ bản: ${card.meaning}`;
      })
      .join('\n');

    const cardJsonTemplate = dto.drawnCards
      .map((card) => `{"cardId": "${card.cardId}", "interpretation": "..."}`)
      .join(',\n        ');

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
        'https://api.perplexity.ai/chat/completions',
        {
          model: 'sonar',
          messages: [
            { role: 'system', content: this.systemPrompt },
            { role: 'user', content: prompt },
          ],
          temperature: 0.7,
          max_tokens: 2000,
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      let content = response.data?.choices?.[0]?.message?.content?.trim();
      if (!content) return null;

      // Clean markdown code blocks
      if (content.startsWith('```json')) content = content.slice(7);
      if (content.startsWith('```')) content = content.slice(3);
      if (content.endsWith('```')) content = content.slice(0, -3);

      // Remove citations [1], [2], etc.
      content = content.replace(/\[\d+\]/g, '');

      return JSON.parse(content.trim()) as TarotInterpretation;
    } catch (error) {
      console.error('Perplexity API Error:', error.response?.data || error.message);
      return null;
    }
  }
}
