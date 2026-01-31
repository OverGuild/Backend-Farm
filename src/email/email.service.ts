import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

export interface WaitlistEmailPayload {
  email: string;
  name?: string;
  source?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly resend: Resend | null;
  private readonly fromEmail: string | null;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    const from = this.configService.get<string>('RESEND_FROM_EMAIL');

    if (!apiKey || !from) {
      this.logger.warn(
        '[EmailService] RESEND_API_KEY hoặc RESEND_FROM_EMAIL chưa được cấu hình – sẽ không gửi email thực tế.',
      );
      this.resend = null;
      this.fromEmail = null;
      return;
    }

    this.resend = new Resend(apiKey);
    this.fromEmail = from;
  }

  /**
   * Gửi email generic – dùng lại cho nhiều use case nếu cần.
   */
  async sendEmail(options: {
    to: string;
    subject: string;
    html: string;
  }): Promise<void> {
    if (!this.resend || !this.fromEmail) {
      this.logger.warn(
        `[EmailService] Bỏ qua gửi email tới ${options.to} vì thiếu cấu hình Resend.`,
      );
      return;
    }

    try {
      await this.resend.emails.send({
        from: this.fromEmail,
        to: options.to,
        subject: options.subject,
        html: options.html,
      });
    } catch (error) {
      this.logger.error(
        `Gửi email tới ${options.to} thất bại: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Email cho user khi join waitlist.
   */
  async sendWaitlistWelcomeEmail(payload: WaitlistEmailPayload): Promise<void> {
    const { email, name, source } = payload;
    const displayName = name || 'bạn';

    const subject = 'Chào mừng bạn vào waitlist!';

    const html = `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #111827;">
        <h2 style="margin-bottom: 8px;">Chào ${displayName} 👋</h2>
        <p>Cảm ơn bạn đã đăng ký waitlist cho dự án của chúng tôi.</p>

        ${
          source
            ? `<p><strong>Nguồn:</strong> ${source}</p>`
            : ''
        }

        <p>Chúng tôi sẽ thông báo cho bạn ngay khi có các cập nhật quan trọng, beta test hoặc ưu đãi sớm.</p>

        <p style="margin-top: 24px;">Cheers,<br/>Đội ngũ phát triển</p>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject,
      html,
    });
  }
}

