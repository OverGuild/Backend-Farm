import {
  IsString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsEnum,
} from "class-validator";
import { Type } from "class-transformer";

export enum TarotTopic {
  LOVE = "love",
  CAREER = "career",
  FINANCE = "finance",
  HEALTH = "health",
  FAMILY = "family",
  GENERAL = "general",
}

export enum TarotSpread {
  SINGLE = "single",
  THREE_CARD = "three-card",
  FIVE_CARD = "five-card",
  CELTIC_CROSS = "celtic-cross",
}

export enum CardOrientation {
  UPRIGHT = "upright",
  REVERSED = "reversed",
}

export class DrawnCardDto {
  @IsString()
  cardId: string;

  @IsString()
  cardName: string;

  @IsEnum(CardOrientation)
  orientation: CardOrientation;

  @IsString()
  positionName: string;

  @IsString()
  meaning: string;
}

export class DrawTarotDto {
  @IsString()
  question: string;

  @IsOptional()
  @IsEnum(TarotTopic)
  topic?: TarotTopic;

  @IsEnum(TarotSpread)
  spread: TarotSpread;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DrawnCardDto)
  drawnCards: DrawnCardDto[];
}
