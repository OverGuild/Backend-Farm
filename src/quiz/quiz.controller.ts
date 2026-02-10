import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { QuizService } from "./quiz.service";
import { CreateQuizDto } from "./dto/create-quiz.dto";
import { SubmitAnswerDto } from "./dto/submit-answer.dto";

@ApiTags("Quiz")
@Controller("quiz")
export class QuizController {
  constructor(private readonly quizService: QuizService) {}

  // ==================== ADMIN ENDPOINTS ====================

  @Post("admin/create")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "[Admin] Create a new quiz",
    description:
      "Create quiz with multiple choice questions. Optionally assign a badge for perfect score.",
  })
  @ApiResponse({ status: 201, description: "Quiz created successfully" })
  @ApiResponse({ status: 409, description: "Quiz slug already exists" })
  async createQuiz(@Body() dto: CreateQuizDto) {
    return this.quizService.createQuiz(dto);
  }

  @Get("admin/all")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({ summary: "[Admin] Get all quizzes" })
  @ApiResponse({ status: 200, description: "Returns all quizzes" })
  async getAllQuizzes() {
    return this.quizService.getAllQuizzes();
  }

  // ==================== USER ENDPOINTS ====================

  @Get("list")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "Get all active quizzes",
    description: "Returns list of quizzes with user's completion status",
  })
  @ApiResponse({ status: 200, description: "Returns active quizzes" })
  async getActiveQuizzes(@CurrentUser() user: any) {
    return this.quizService.getActiveQuizzes(user.sub);
  }

  @Get("slug/:slug")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "Get quiz by slug",
    description:
      "Returns quiz questions (without correct answers) and user's attempt status",
  })
  @ApiParam({ name: "slug", example: "cardano-basics" })
  @ApiResponse({ status: 200, description: "Returns quiz data" })
  @ApiResponse({ status: 404, description: "Quiz not found" })
  async getQuizBySlug(@Param("slug") slug: string, @CurrentUser() user: any) {
    return this.quizService.getQuizBySlug(slug, user.sub);
  }

  @Post(":quizId/start")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "Start a quiz attempt",
    description: "Begin the quiz. Can only attempt once per quiz.",
  })
  @ApiResponse({ status: 201, description: "Quiz started" })
  @ApiResponse({ status: 409, description: "Already attempted this quiz" })
  async startQuiz(@Param("quizId") quizId: string, @CurrentUser() user: any) {
    return this.quizService.startQuiz(quizId, user.sub);
  }

  @Post(":quizId/submit")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "Submit quiz answers",
    description:
      "Submit all answers and get results with rewards. Perfect score (5/5) earns badge!",
  })
  @ApiResponse({
    status: 200,
    description: "Quiz submitted and graded",
    schema: {
      example: {
        success: true,
        result: {
          score: 100,
          correctAnswers: 5,
          totalQuestions: 5,
          xpEarned: 20,
          goldEarned: 100,
          badgeEarned: "cardano-master",
          isPerfect: true,
        },
        message: '🎉 Perfect score! You earned the "cardano-master" badge!',
      },
    },
  })
  @ApiResponse({ status: 404, description: "Quiz attempt not found" })
  async submitQuiz(
    @Param("quizId") quizId: string,
    @CurrentUser() user: any,
    @Body() body: { answers: SubmitAnswerDto[] },
  ) {
    return this.quizService.submitQuiz(quizId, user.sub, body.answers);
  }

  @Get("history")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({ summary: "Get user's quiz history" })
  @ApiResponse({
    status: 200,
    description: "Returns quiz attempt history with stats",
    schema: {
      example: {
        attempts: [
          {
            id: "uuid",
            quizSlug: "cardano-basics",
            quizTitle: "Cardano Blockchain Quiz",
            score: 100,
            correctAnswers: 5,
            totalQuestions: 5,
            xpEarned: 20,
            goldEarned: 100,
            badgeEarned: "cardano-master",
            status: "COMPLETED",
            completedAt: "2025-01-16T10:00:00Z",
          },
        ],
        totalAttempts: 1,
        completedCount: 1,
        perfectCount: 1,
        averageScore: 100,
      },
    },
  })
  async getQuizHistory(@CurrentUser() user: any) {
    return this.quizService.getQuizHistory(user.sub);
  }

  @Get(":quizId/leaderboard")
  @ApiOperation({ summary: "Get quiz leaderboard" })
  @ApiQuery({ name: "limit", required: false, example: 10 })
  @ApiResponse({ status: 200, description: "Returns top scores" })
  async getLeaderboard(
    @Param("quizId") quizId: string,
    @Query("limit") limit?: number,
  ) {
    return this.quizService.getQuizLeaderboard(quizId, limit || 10);
  }
}
