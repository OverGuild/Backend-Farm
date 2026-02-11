import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { Public } from "../auth/decorators/public.decorator";
import { WaitlistService } from "./waitlist.service";
import { JoinWaitlistDto } from "./dto/join-waitlist.dto";

@Public()
@ApiTags("waitlist")
@Controller("waitlist")
export class WaitlistController {
  constructor(private readonly waitlistService: WaitlistService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Đăng ký waitlist",
    description:
      'Nhận email người dùng vào danh sách chờ và (nếu cấu hình Resend) gửi email chào mừng tự động. Nếu không gửi name, tự động set "Player {số thứ tự}".',
  })
  @ApiResponse({
    status: 200,
    description: "Đăng ký thành công, trả về thông tin subscriber cơ bản.",
  })
  async join(@Body() dto: JoinWaitlistDto) {
    return this.waitlistService.joinWaitlist(dto);
  }

  @Get("stats")
  @ApiOperation({
    summary: "Lấy thống kê waitlist",
    description: "Trả về tổng số người đã đăng ký waitlist.",
  })
  @ApiResponse({
    status: 200,
    description: "Thống kê waitlist",
    schema: {
      type: "object",
      properties: {
        total: { type: "number", example: 42 },
      },
    },
  })
  async getStats() {
    return this.waitlistService.getWaitlistStats();
  }
}
