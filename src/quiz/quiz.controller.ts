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
    summary: "[Admin] Create a new quiz for an event",
    description: "Create quiz with multiple choice questions",
  })
  @ApiResponse({ status: 201, description: "Quiz created successfully" })
  @ApiResponse({ status: 404, description: "Event not found" })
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

  @Get("event/:eventId")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "Get quiz for an event",
    description: "Returns quiz questions (without answers) and user's attempt status",
  })
  @ApiResponse({ status: 200, description: "Returns quiz data" })
  @ApiResponse({ status: 404, description: "No quiz found for this event" })
  async getQuizByEvent(
    @Param("eventId") eventId: string,
    @CurrentUser() user: any
  ) {
    return this.quizService.getQuizByEvent(eventId, user.sub);
  }

  @Post(":quizId/start")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "Start a quiz attempt",
    description: "Begin the quiz. Can only attempt once per event.",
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
    description: "Submit all answers and get results with rewards",
  })
  @ApiResponse({
    status: 200,
    description: "Quiz submitted and graded",
    schema: {
      example: {
        success: true,
        result: {
          score: 80,
          correctAnswers: 4,
          totalQuestions: 5,
          xpEarned: 8,
          goldEarned: 0,
          isPerfect: false,
        },
        message: "🌟 Great job!",
      },
    },
  })
  @ApiResponse({ status: 404, description: "Quiz attempt not found" })
  async submitQuiz(
    @Param("quizId") quizId: string,
    @CurrentUser() user: any,
    @Body() body: { answers: SubmitAnswerDto[] }
  ) {
    return this.quizService.submitQuiz(quizId, user.sub, body.answers);
  }

  @Get("history")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({ summary: "Get user's quiz history" })
  @ApiResponse({ status: 200, description: "Returns quiz attempt history" })
  async getQuizHistory(@CurrentUser() user: any) {
    return this.quizService.getQuizHistory(user.sub);
  }

  @Get(":quizId/leaderboard")
  @ApiOperation({ summary: "Get quiz leaderboard" })
  @ApiQuery({ name: "limit", required: false, example: 10 })
  @ApiResponse({ status: 200, description: "Returns top scores" })
  async getLeaderboard(
    @Param("quizId") quizId: string,
    @Query("limit") limit?: number
  ) {
    return this.quizService.getQuizLeaderboard(quizId, limit || 10);
  }
}


