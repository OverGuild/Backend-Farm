import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

export class JoinWaitlistDto {
  @ApiProperty({
    description: 'Email người dùng muốn đăng ký waitlist',
    example: 'user@example.com',
  })
  @IsEmail()
  @MaxLength(255)
  email: string;

  @ApiPropertyOptional({
    description: 'Tên hiển thị (tuỳ chọn)',
    example: 'Nguyễn Văn A',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({
    description: 'Nguồn / chiến dịch (vd: landing-page, twitter, discord)',
    example: 'landing-page',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  source?: string;
}

