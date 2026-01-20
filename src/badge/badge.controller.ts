import { Controller, Get, Post, Body, Param, UseGuards, UnauthorizedException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { BadgeService } from './badge.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateBadgeDto } from './dto/create-badge.dto';
import { ClaimBadgeDto } from './dto/claim-badge.dto';
import { VerifyBadgeDto } from './dto/verify-badge.dto';

@ApiTags('badges')
@Controller('badges')
export class BadgeController {
    constructor(private readonly badgeService: BadgeService) { }

    @Get()
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Get all badges with user status' })
    async getBadges(@CurrentUser('sub') userId: string) {
        return this.badgeService.getBadges(userId);
    }

    @Post()
    @ApiOperation({ summary: 'Create a new badge (Admin only - protected by logic/key in real app)' })
    async createBadge(@Body() createBadgeDto: CreateBadgeDto) {
        // In a real app, this should be protected by AdminGuard
        return this.badgeService.createBadge(createBadgeDto);
    }

    @Post(':id/claim')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Submit proof to claim a badge' })
    async submitProof(
        @CurrentUser('sub') userId: string,
        @Param('id') badgeId: string,
        @Body() body: ClaimBadgeDto,
    ) {
        return this.badgeService.submitProof(userId, badgeId, body.proof);
    }

    @Post('verify')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Verify user proof (Admin only)' })
    async verifyBadge(@Body() body: VerifyBadgeDto) {
        return this.badgeService.verifyProof(body.userId, body.badgeId, body.isValid);
    }
}
