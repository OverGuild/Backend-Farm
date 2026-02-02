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

    // Kiểm tra email đã tồn tại chưa
    const existing = await this.prisma.waitlistSubscriber.findUnique({
      where: { email },
    });

    let name = dto.name;

    // Nếu là đăng ký mới và không có name, tự động set "Player {số}" dựa trên tổng hiện tại
    if (!existing && !name) {
      const totalCount = await this.prisma.waitlistSubscriber.count();
      const playerNumber = totalCount + 1;
      name = `Player ${playerNumber}`;
    }

    const subscriber = await this.prisma.waitlistSubscriber.upsert({
      where: { email },
      update: {
        name: dto.name ?? undefined, // Chỉ update nếu user gửi name mới
        source: dto.source ?? undefined,
      },
      create: {
        email,
        name,
        source: dto.source,
      },
    });

    // Gửi email chào mừng (không để fail email làm hỏng flow API)
    try {
      await this.emailService.sendWaitlistWelcomeEmail({
        email,
        name: subscriber.name || name,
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

  /**
   * Lấy thống kê waitlist: tổng số người đã đăng ký
   */
  async getWaitlistStats() {
    const total = await this.prisma.waitlistSubscriber.count();
    return { total };
  }
}

