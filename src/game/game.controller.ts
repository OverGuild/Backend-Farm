import { Controller, Post, Body, Get, Param, UseGuards, Request, Query } from '@nestjs/common';
import { GameService } from './game.service';
import { SaveScoreDto } from './dto/save-score.dto';
import { CreateGameDto } from './dto/create-game.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Game')
@Controller('game')
export class GameController {
    constructor(private readonly gameService: GameService) { }

    @Get()
    @ApiOperation({ summary: 'Get list of available games' })
    async getAllGames() {
        return this.gameService.getGames();
    }

    @Post()
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Create a new game' })
    async createGame(@Request() req, @Body() dto: CreateGameDto) {
        return this.gameService.createGame(req.user.sub, dto);
    }

    @Post('score')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Save user score (only updates if higher)' })
    async saveScore(@Request() req, @Body() dto: SaveScoreDto) {
        return this.gameService.saveScore(req.user.sub, dto);
    }

    @Get('leaderboard/:gameId')
    @ApiOperation({ summary: 'Get leaderboard for a game' })
    async getLeaderboard(
        @Param('gameId') gameId: string,
        @Query('limit') limit: number = 10,
    ) {
        return this.gameService.getLeaderboard(gameId, Number(limit) || 10);
    }

    @Get('rank/:gameId')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Get current user rank' })
    async getUserRank(@Request() req, @Param('gameId') gameId: string) {
        return this.gameService.getUserRank(req.user.sub, gameId);
    }
}
