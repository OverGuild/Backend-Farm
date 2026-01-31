import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { JoinWaitlistDto } from './dto/join-waitlist.dto';

@Injectable()
export class WaitlistService {
  private readonly logger = new Logger(WaitlistService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  async joinWaitlist(dto: JoinWaitlistDto) {
    const email = dto.email.toLowerCase().trim();

    const subscriber = await this.prisma.waitlistSubscriber.upsert({
      where: { email },
      update: {
        name: dto.name ?? undefined,
        source: dto.source ?? undefined,
      },
      create: {
        email,
        name: dto.name,
        source: dto.source,
      },
    });

    // Gửi email chào mừng (không để fail email làm hỏng flow API)
    try {
      await this.emailService.sendWaitlistWelcomeEmail({
        email,
        name: dto.name,
        source: dto.source,
      });
    } catch (error) {
      this.logger.error(
        `Không thể gửi email waitlist tới ${email}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    return {
      id: subscriber.id,
      email: subscriber.email,
      name: subscriber.name,
      source: subscriber.source,
      status: subscriber.status,
      createdAt: subscriber.createdAt,
    };
  }
}

