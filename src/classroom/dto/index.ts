export class ChatDto {
  messages: { role: 'user' | 'assistant'; content: string }[];
}

export class CompleteQuestDto {
  questId: string;
  transactionHash: string;
}

export class CreateAdminConfigDto {
  weekNumber: number;
  activeTopic: string;
  topicDescription: string;
  questType: string;
  questParams: Record<string, any>;
  xpReward: number;
}
