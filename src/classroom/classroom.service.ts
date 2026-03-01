import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import { GoogleGenerativeAI } from '@google/generative-ai';
import axios from 'axios';
import { PrismaService } from '../prisma/prisma.service';
import { ContractsClient } from '../blockchain/contracts.client';
import { NETWORK_CONFIGS, NetworkName } from '../blockchain/network-configs';
import { ChatDto, CompleteQuestDto, CreateAdminConfigDto } from './dto';

const TEACHER_SYSTEM_PROMPT = `You are the Cyber-Cat Teacher, an AI education agent specialized in Web3, blockchain, DeFi, and crypto. You explain concepts clearly and engagingly, adapting to the learner's level. Keep answers focused and educational.`;

const MENTOR_SYSTEM_PROMPT = `You are the Cyber-Cat Mentor, an expert Web3 builder and developer. You help users build smart contracts, dApps, and blockchain projects with practical, production-ready guidance.`;

@Injectable()
export class ClassroomService {
  private readonly logger = new Logger(ClassroomService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly contractsClient: ContractsClient,
  ) {}

  async chat(userId: string, dto: ChatDto) {
    if (!dto.messages || dto.messages.length === 0) {
      throw new BadRequestException('messages array is required');
    }

    const lastMsg = dto.messages[dto.messages.length - 1].content;
    const isBuildRequest = /build|create|code|implement|write.*contract|deploy/i.test(lastMsg);

    // Mentor gating
    if (isBuildRequest) {
      const skill = await this.prisma.unlockedSkill.findUnique({
        where: { userId_skillId: { userId, skillId: 'computer_pencil' } },
      });
      if (!skill) {
        return { type: 'paywall', skillId: 'computer_pencil', price: '2 USDC' };
      }
    }

    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      return { type: 'message', content: 'AI service is unavailable (missing API key).' };
    }

    // Get today's lesson as context
    const latestLesson = await this.prisma.dailyLesson.findFirst({
      orderBy: { createdAt: 'desc' },
    });
    const lessonContext = latestLesson
      ? `\n\nToday's lesson topic: ${latestLesson.lessonContent.slice(0, 500)}`
      : '';

    const systemPrompt = isBuildRequest
      ? MENTOR_SYSTEM_PROMPT + lessonContext
      : TEACHER_SYSTEM_PROMPT + lessonContext;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction: systemPrompt,
    });

    const history = dto.messages.slice(0, -1).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const chat = model.startChat({ history });
    const result = await chat.sendMessage(lastMsg);
    return { type: 'message', content: result.response.text() };
  }

  async getLesson() {
    const lesson = await this.prisma.dailyLesson.findFirst({
      orderBy: { createdAt: 'desc' },
      include: { topic: true },
    });
    return lesson;
  }

  async generateLesson() {
    const config = await this.prisma.adminConfig.findFirst({
      where: { isActive: true },
    });
    if (!config) {
      this.logger.warn('generateLesson: no active AdminConfig found');
      return;
    }

    // Step 1: Research via Perplexity
    const perplexityKey = this.config.get<string>('PERPLEXITY_API_KEY');
    let researchSources: string[] = [];
    let researchContent = '';

    if (perplexityKey) {
      try {
        const pxRes = await axios.post(
          'https://api.perplexity.ai/chat/completions',
          {
            model: 'sonar',
            messages: [
              {
                role: 'user',
                content: `Research the following Web3 topic for an educational lesson. Provide key facts, examples, and current developments:\n\nTopic: ${config.activeTopic}\n${config.topicDescription}`,
              },
            ],
          },
          {
            headers: {
              Authorization: `Bearer ${perplexityKey}`,
              'Content-Type': 'application/json',
            },
          },
        );
        researchContent = pxRes.data?.choices?.[0]?.message?.content || '';
        const citations = pxRes.data?.citations || [];
        researchSources = citations.slice(0, 5);
      } catch (e) {
        this.logger.error(`Perplexity research failed: ${e.message}`);
      }
    }

    // Step 2: Synthesize lesson via Gemini
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      this.logger.warn('generateLesson: GEMINI_API_KEY not set');
      return;
    }

    const prompt = `You are the Cyber-Cat Teacher. Create a clear, engaging daily lesson in Markdown format about the following Web3 topic for beginner-to-intermediate learners.

Topic: ${config.activeTopic}
Description: ${config.topicDescription}
${researchContent ? `Research findings:\n${researchContent}\n` : ''}

Requirements:
- Write in Markdown with headers, bullet points, and code examples where relevant
- Include a "Key Takeaways" section
- Keep it to 400-600 words
- End with 2-3 discussion questions for learners`;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(prompt);
    const lessonContent = result.response.text();

    await this.prisma.dailyLesson.create({
      data: {
        topicId: config.id,
        lessonContent,
        createdBy: 'teacher_agent',
        researchSources: researchSources.length ? { urls: researchSources } : undefined,
      },
    });

    this.logger.log(`Daily lesson generated for topic: ${config.activeTopic}`);
  }

  async getActiveQuest(userId: string) {
    const quest = await this.prisma.adminConfig.findFirst({
      where: { isActive: true },
    });
    if (!quest) return { quest: null, alreadyCompleted: false };

    const existing = await this.prisma.classroomQuestCompletion.findUnique({
      where: { userId_questId: { userId, questId: quest.id } },
    });

    return { quest, alreadyCompleted: !!existing };
  }

  async completeQuest(userId: string, dto: CompleteQuestDto) {
    // Verify quest exists and is active
    const quest = await this.prisma.adminConfig.findFirst({
      where: { id: dto.questId, isActive: true },
    });
    if (!quest) throw new NotFoundException('Active quest not found');

    // Check duplicate
    const existing = await this.prisma.classroomQuestCompletion.findUnique({
      where: { userId_questId: { userId, questId: dto.questId } },
    });
    if (existing) throw new BadRequestException('Quest already completed');

    // Verify transaction on-chain
    const networkName = this.config.get<string>('BLOCKCHAIN_NETWORK') as NetworkName | undefined;
    if (networkName && NETWORK_CONFIGS[networkName]) {
      const { rpcUrl } = NETWORK_CONFIGS[networkName];
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const receipt = await provider.getTransactionReceipt(dto.transactionHash);
      if (!receipt || receipt.status !== 1) {
        throw new BadRequestException('Transaction failed or not found on-chain');
      }
    }

    // Get user for on-chain call (walletAddress)
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    // Award XP + insert completion in a transaction
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { xp: { increment: quest.xpReward } },
      }),
      this.prisma.classroomQuestCompletion.create({
        data: {
          userId,
          questId: dto.questId,
          transactionHash: dto.transactionHash,
          xpEarned: quest.xpReward,
        },
      }),
    ]);

    // Non-blocking on-chain record
    if (user?.walletAddress) {
      this.contractsClient
        .recordQuestCompletion(user.walletAddress, dto.transactionHash)
        .catch(() => {});
    }

    return { success: true, xpEarned: quest.xpReward };
  }

  async getSkills(userId: string) {
    return this.prisma.unlockedSkill.findMany({ where: { userId } });
  }

  async setActiveConfig(callerWalletAddress: string, dto: CreateAdminConfigDto) {
    const adminWallet = this.config.get<string>('ADMIN_WALLET_ADDRESS');
    if (adminWallet && callerWalletAddress?.toLowerCase() !== adminWallet.toLowerCase()) {
      throw new ForbiddenException('Admin access required');
    }

    // Deactivate all existing configs then create new active one
    await this.prisma.$transaction([
      this.prisma.adminConfig.updateMany({ data: { isActive: false } }),
      this.prisma.adminConfig.create({
        data: {
          weekNumber: dto.weekNumber,
          activeTopic: dto.activeTopic,
          topicDescription: dto.topicDescription,
          questType: dto.questType,
          questParams: dto.questParams,
          xpReward: dto.xpReward,
          isActive: true,
        },
      }),
    ]);

    return { success: true };
  }
}
