import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { WaitlistService } from './waitlist.service';
import { JoinWaitlistDto } from './dto/join-waitlist.dto';

@ApiTags('waitlist')
@Controller('waitlist')
export class WaitlistController {
  constructor(private readonly waitlistService: WaitlistService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Đăng ký waitlist',
    description:
      'Nhận email người dùng vào danh sách chờ và (nếu cấu hình Resend) gửi email chào mừng tự động.',
  })
  @ApiResponse({
    status: 200,
    description: 'Đăng ký thành công, trả về thông tin subscriber cơ bản.',
  })
  async join(@Body() dto: JoinWaitlistDto) {
    return this.waitlistService.joinWaitlist(dto);
  }
}

