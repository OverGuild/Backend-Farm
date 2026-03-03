import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsString,
  ValidateNested,
} from 'class-validator';

class ChatMessage {
  @IsIn(['user', 'assistant'])
  role: 'user' | 'assistant';

  @IsString()
  @IsNotEmpty()
  content: string;
}

export class ChatDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChatMessage)
  messages: ChatMessage[];
}

export class CompleteQuestDto {
  @IsString()
  questId: string;

  @IsString()
  transactionHash: string;
}

export class CreateAdminConfigDto {
  @IsNumber()
  weekNumber: number;

  @IsString()
  activeTopic: string;

  @IsString()
  topicDescription: string;

  @IsString()
  questType: string;

  @IsObject()
  questParams: Record<string, any>;

  @IsNumber()
  xpReward: number;
}
