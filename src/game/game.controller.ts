import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Request,
  Query,
} from "@nestjs/common";
import { ApiTags, ApiOperation } from "@nestjs/swagger";
import { Public } from "../auth/decorators/public.decorator";
import { GameService } from "./game.service";
import { SaveScoreDto } from "./dto/save-score.dto";
import { CreateGameDto } from "./dto/create-game.dto";

@ApiTags("Game")
@Controller("game")
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: "Get list of available games" })
  async getAllGames() {
    return this.gameService.getGames();
  }

  @Post()

  @ApiOperation({ summary: "Create a new game" })
  async createGame(@Request() req, @Body() dto: CreateGameDto) {
    return this.gameService.createGame(req.user.sub, dto);
  }

  @Post("score")

  @ApiOperation({ summary: "Save user score (only updates if higher)" })
  async saveScore(@Request() req, @Body() dto: SaveScoreDto) {
    return this.gameService.saveScore(req.user.sub, dto);
  }

  @Public()
  @Get("leaderboard/:gameId")
  @ApiOperation({ summary: "Get leaderboard for a game" })
  async getLeaderboard(
    @Param("gameId") gameId: string,
    @Query("limit") limit: number = 10,
  ) {
    return this.gameService.getLeaderboard(gameId, Number(limit) || 10);
  }

  @Get("rank/:gameId")

  @ApiOperation({ summary: "Get current user rank" })
  async getUserRank(@Request() req, @Param("gameId") gameId: string) {
    return this.gameService.getUserRank(req.user.sub, gameId);
  }
}
