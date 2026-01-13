import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { CreateQuizDto } from "./dto/create-quiz.dto";
import { SubmitAnswerDto } from "./dto/submit-answer.dto";

@Injectable()
export class QuizService {
  private readonly logger = new Logger(QuizService.name);

  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Create a new quiz for an event (Admin only)
   */
  async createQuiz(dto: CreateQuizDto) {
    // Verify event exists
    const event = await this.prisma.event.findUnique({
      where: { id: dto.eventId },
    });

    if (!event) {
      throw new NotFoundException("Event not found");
    }

    // Create quiz with questions
    const quiz = await this.prisma.quiz.create({
      data: {
        eventId: dto.eventId,
        title: dto.title,
        description: dto.description,
        timePerQuestion: dto.timePerQuestion || 60,
        rewardXp: dto.rewardXp || 10,
        rewardGold: dto.rewardGold || 0,
        questions: {
          create: dto.questions.map((q, index) => ({
            question: q.question,
            optionA: q.optionA,
            optionB: q.optionB,
            optionC: q.optionC,
            optionD: q.optionD,
            correctAnswer: q.correctAnswer,
            orderIndex: index,
          })),
        },
      },
      include: {
        questions: {
          orderBy: { orderIndex: "asc" },
        },
        event: {
          select: {
            id: true,
            name: true,
            startTime: true,
            endTime: true,
          },
        },
      },
    });

    this.logger.log(`Quiz created: ${quiz.id} for event ${dto.eventId}`);

    return {
      success: true,
      quiz: {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        timePerQuestion: quiz.timePerQuestion,
        rewardXp: quiz.rewardXp,
        rewardGold: quiz.rewardGold,
        questionCount: quiz.questions.length,
        event: quiz.event,
      },
    };
  }

  /**
   * Get quiz for an event (for users to play)
   */
  async getQuizByEvent(eventId: string, userId: string) {
    const quiz = await this.prisma.quiz.findFirst({
      where: {
        eventId,
        isActive: true,
      },
      include: {
        questions: {
          orderBy: { orderIndex: "asc" },
          select: {
            id: true,
            question: true,
            optionA: true,
            optionB: true,
            optionC: true,
            optionD: true,
            orderIndex: true,
            // ❌ Do NOT include correctAnswer
          },
        },
        event: {
          select: {
            id: true,
            name: true,
            startTime: true,
            endTime: true,
          },
        },
      },
    });

    if (!quiz) {
      throw new NotFoundException("No quiz found for this event");
    }

    // Check if event is active
    const now = new Date();
    if (now < quiz.event.startTime || now > quiz.event.endTime) {
      throw new BadRequestException("Event is not active");
    }

    // Check if user already attempted
    const existingAttempt = await this.prisma.quizAttempt.findUnique({
      where: {
        userId_quizId: {
          userId,
          quizId: quiz.id,
        },
      },
    });

    return {
      quiz: {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        timePerQuestion: quiz.timePerQuestion,
        rewardXp: quiz.rewardXp,
        rewardGold: quiz.rewardGold,
        questions: quiz.questions,
        event: quiz.event,
      },
      hasAttempted: !!existingAttempt,
      attempt: existingAttempt
        ? {
            status: existingAttempt.status,
            score: existingAttempt.score,
            correctAnswers: existingAttempt.correctAnswers,
            totalQuestions: existingAttempt.totalQuestions,
            xpEarned: existingAttempt.xpEarned,
            goldEarned: existingAttempt.goldEarned,
          }
        : null,
    };
  }

  /**
   * Start a quiz attempt
   */
  async startQuiz(quizId: string, userId: string) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: true,
        event: true,
      },
    });

    if (!quiz) {
      throw new NotFoundException("Quiz not found");
    }

    if (!quiz.isActive) {
      throw new BadRequestException("Quiz is not active");
    }

    // Check if event is active
    const now = new Date();
    if (now < quiz.event.startTime || now > quiz.event.endTime) {
      throw new BadRequestException("Event is not active");
    }

    // Check if already attempted
    const existingAttempt = await this.prisma.quizAttempt.findUnique({
      where: {
        userId_quizId: { userId, quizId },
      },
    });

    if (existingAttempt) {
      throw new ConflictException("You have already attempted this quiz");
    }

    // Create attempt
    const attempt = await this.prisma.quizAttempt.create({
      data: {
        userId,
        quizId,
        totalQuestions: quiz.questions.length,
        status: "IN_PROGRESS",
      },
    });

    this.logger.log(`Quiz attempt started: ${attempt.id} by user ${userId}`);

    return {
      success: true,
      attemptId: attempt.id,
      quiz: {
        id: quiz.id,
        title: quiz.title,
        timePerQuestion: quiz.timePerQuestion,
        totalQuestions: quiz.questions.length,
      },
      message: "Quiz started! Good luck!",
    };
  }

  /**
   * Submit answers for a quiz
   */
  async submitQuiz(quizId: string, userId: string, answers: SubmitAnswerDto[]) {
    // Get attempt
    const attempt = await this.prisma.quizAttempt.findUnique({
      where: {
        userId_quizId: { userId, quizId },
      },
    });

    if (!attempt) {
      throw new NotFoundException("Quiz attempt not found. Start the quiz first.");
    }

    if (attempt.status === "COMPLETED") {
      throw new BadRequestException("Quiz already submitted");
    }

    // Get quiz with questions
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: true,
      },
    });

    if (!quiz) {
      throw new NotFoundException("Quiz not found");
    }

    // Check time limit (optional: total time = questions * timePerQuestion)
    const maxDuration = quiz.questions.length * quiz.timePerQuestion * 1000; // ms
    const elapsed = Date.now() - attempt.startedAt.getTime();
    
    if (elapsed > maxDuration + 30000) {
      // 30s grace period
      // Mark as expired
      await this.prisma.quizAttempt.update({
        where: { id: attempt.id },
        data: { status: "EXPIRED", completedAt: new Date() },
      });
      throw new BadRequestException("Time expired for this quiz");
    }

    // Grade answers
    let correctCount = 0;
    const answerResults: {
      questionId: string;
      userAnswer: string;
      correctAnswer: string;
      isCorrect: boolean;
    }[] = [];

    for (const question of quiz.questions) {
      const userAnswer = answers.find((a) => a.questionId === question.id);
      const isCorrect = userAnswer?.answer === question.correctAnswer;

      if (isCorrect) {
        correctCount++;
      }

      answerResults.push({
        questionId: question.id,
        userAnswer: userAnswer?.answer || "",
        correctAnswer: question.correctAnswer,
        isCorrect,
      });

      // Save answer to DB
      if (userAnswer) {
        await this.prisma.quizAnswer.upsert({
          where: {
            attemptId_questionId: {
              attemptId: attempt.id,
              questionId: question.id,
            },
          },
          update: {
            answer: userAnswer.answer,
            isCorrect,
          },
          create: {
            attemptId: attempt.id,
            questionId: question.id,
            answer: userAnswer.answer,
            isCorrect,
          },
        });
      }
    }

    // Calculate score (percentage)
    const score = Math.round((correctCount / quiz.questions.length) * 100);

    // Calculate rewards
    const xpEarned = Math.round((score / 100) * quiz.rewardXp);
    const goldEarned = score === 100 ? quiz.rewardGold : 0; // Gold only for perfect score

    // Update attempt
    const completedAttempt = await this.prisma.quizAttempt.update({
      where: { id: attempt.id },
      data: {
        score,
        correctAnswers: correctCount,
        xpEarned,
        goldEarned,
        status: "COMPLETED",
        completedAt: new Date(),
      },
    });

    // Award XP and Gold to user
    if (xpEarned > 0 || goldEarned > 0) {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          xp: { increment: xpEarned },
          balanceGold: { increment: goldEarned },
        },
      });
    }

    this.logger.log(
      `Quiz completed: ${attempt.id} - Score: ${score}%, XP: ${xpEarned}, Gold: ${goldEarned}`
    );

    return {
      success: true,
      result: {
        score,
        correctAnswers: correctCount,
        totalQuestions: quiz.questions.length,
        xpEarned,
        goldEarned,
        isPerfect: score === 100,
      },
      answers: answerResults,
      message:
        score === 100
          ? "🎉 Perfect score! Amazing!"
          : score >= 80
          ? "🌟 Great job!"
          : score >= 60
          ? "👍 Good effort!"
          : "Keep learning and try again next event!",
    };
  }

  /**
   * Get user's quiz history
   */
  async getQuizHistory(userId: string) {
    const attempts = await this.prisma.quizAttempt.findMany({
      where: { userId },
      include: {
        quiz: {
          select: {
            id: true,
            title: true,
            event: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { startedAt: "desc" },
    });

    return {
      attempts: attempts.map((a) => ({
        id: a.id,
        quizId: a.quizId,
        quizTitle: a.quiz.title,
        eventName: a.quiz.event.name,
        score: a.score,
        correctAnswers: a.correctAnswers,
        totalQuestions: a.totalQuestions,
        xpEarned: a.xpEarned,
        goldEarned: a.goldEarned,
        status: a.status,
        startedAt: a.startedAt,
        completedAt: a.completedAt,
      })),
      totalAttempts: attempts.length,
      averageScore:
        attempts.length > 0
          ? Math.round(
              attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length
            )
          : 0,
    };
  }

  /**
   * Get quiz leaderboard for an event
   */
  async getQuizLeaderboard(quizId: string, limit = 10) {
    const attempts = await this.prisma.quizAttempt.findMany({
      where: {
        quizId,
        status: "COMPLETED",
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
      },
      orderBy: [{ score: "desc" }, { completedAt: "asc" }],
      take: limit,
    });

    return {
      leaderboard: attempts.map((a, index) => ({
        rank: index + 1,
        userId: a.user.id,
        username: a.user.username || "Anonymous",
        avatar: a.user.avatar,
        score: a.score,
        correctAnswers: a.correctAnswers,
        totalQuestions: a.totalQuestions,
        completedAt: a.completedAt,
      })),
    };
  }

  /**
   * Get all quizzes (Admin)
   */
  async getAllQuizzes() {
    const quizzes = await this.prisma.quiz.findMany({
      include: {
        event: {
          select: {
            id: true,
            name: true,
            startTime: true,
            endTime: true,
          },
        },
        _count: {
          select: {
            questions: true,
            attempts: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return {
      quizzes: quizzes.map((q) => ({
        id: q.id,
        title: q.title,
        description: q.description,
        timePerQuestion: q.timePerQuestion,
        rewardXp: q.rewardXp,
        rewardGold: q.rewardGold,
        isActive: q.isActive,
        event: q.event,
        questionCount: q._count.questions,
        attemptCount: q._count.attempts,
        createdAt: q.createdAt,
      })),
    };
  }
}


