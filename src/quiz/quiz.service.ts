import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateQuizDto } from "./dto/create-quiz.dto";
import { SubmitAnswerDto } from "./dto/submit-answer.dto";
import { Prisma } from "@prisma/client";

@Injectable()
export class QuizService {
  private readonly logger = new Logger(QuizService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new quiz (Admin only)
   */
  async createQuiz(dto: CreateQuizDto) {
    // Check if slug already exists
    const existing = await this.prisma.quiz.findFirst({
      where: { slug: dto.slug },
    });

    if (existing) {
      throw new ConflictException(
        `Quiz with slug "${dto.slug}" already exists`,
      );
    }

    // Create quiz with questions
    const data: Prisma.QuizCreateInput = {
      slug: dto.slug,
      title: dto.title,
      description: dto.description,
      imageUrl: dto.imageUrl,
      category: dto.category || "GENERAL",
      difficulty: dto.difficulty || "EASY",
      timePerQuestion: dto.timePerQuestion || 60,
      rewardXp: dto.rewardXp || 10,
      rewardGold: dto.rewardGold || 0,
      rewardBadgeSlug: dto.rewardBadgeSlug,
      isActive: dto.isActive ?? true,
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
    };

    const quiz = await this.prisma.quiz.create({
      data,
      include: {
        questions: {
          orderBy: { orderIndex: "asc" },
        },
      },
    });

    this.logger.log(`Quiz created: ${quiz.id} (${quiz.slug})`);

    return {
      success: true,
      quiz: {
        id: quiz.id,
        slug: quiz.slug,
        title: quiz.title,
        description: quiz.description,
        category: quiz.category,
        difficulty: quiz.difficulty,
        timePerQuestion: quiz.timePerQuestion,
        rewardXp: quiz.rewardXp,
        rewardGold: quiz.rewardGold,
        rewardBadgeSlug: quiz.rewardBadgeSlug,
        questionCount: quiz.questions.length,
      },
    };
  }

  /**
   * Get all active quizzes (for users to browse)
   */
  async getActiveQuizzes(userId: string) {
    const quizzes = await this.prisma.quiz.findMany({
      where: { isActive: true },
      include: {
        _count: { select: { questions: true, attempts: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    // Get user's attempts to show completion status
    const userAttempts = await this.prisma.quizAttempt.findMany({
      where: { userId },
      select: { quizId: true, status: true, score: true, badgeEarned: true },
    });

    const attemptMap = new Map(userAttempts.map((a) => [a.quizId, a]));

    return {
      quizzes: quizzes.map((q) => {
        const attempt = attemptMap.get(q.id);
        const isCompleted = attempt?.status === "COMPLETED";

        return {
          id: q.id,
          slug: q.slug,
          title: q.title,
          description: q.description,
          imageUrl: q.imageUrl,
          category: q.category,
          difficulty: q.difficulty,
          questionCount: q._count.questions,
          totalAttempts: q._count.attempts,
          rewardXp: q.rewardXp,
          rewardGold: q.rewardGold,
          rewardBadgeSlug: q.rewardBadgeSlug,
          // User-specific status
          isCompleted,
          userStatus: attempt
            ? {
                completed: isCompleted,
                score: attempt.score,
                badgeEarned: attempt.badgeEarned,
              }
            : null,
        };
      }),
    };
  }

  /**
   * Get quiz by slug (for users to play)
   */
  async getQuizBySlug(slug: string, userId: string) {
    const quiz = await this.prisma.quiz.findFirst({
      where: { slug },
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
      },
    });

    if (!quiz) {
      throw new NotFoundException("Quiz not found");
    }

    if (!quiz.isActive) {
      throw new BadRequestException("Quiz is not active");
    }

    // Check if user already attempted
    const existingAttempt = await this.prisma.quizAttempt.findUnique({
      where: {
        userId_quizId: { userId, quizId: quiz.id },
      },
    });

    return {
      quiz: {
        id: quiz.id,
        slug: quiz.slug,
        title: quiz.title,
        description: quiz.description,
        imageUrl: quiz.imageUrl,
        category: quiz.category,
        difficulty: quiz.difficulty,
        timePerQuestion: quiz.timePerQuestion,
        rewardXp: quiz.rewardXp,
        rewardGold: quiz.rewardGold,
        rewardBadgeSlug: quiz.rewardBadgeSlug,
        questions: quiz.questions,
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
            badgeEarned: existingAttempt.badgeEarned,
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
      include: { questions: true },
    });

    if (!quiz) {
      throw new NotFoundException("Quiz not found");
    }

    if (!quiz.isActive) {
      throw new BadRequestException("Quiz is not active");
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
        slug: quiz.slug,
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
      throw new NotFoundException(
        "Quiz attempt not found. Start the quiz first.",
      );
    }

    if (attempt.status === "COMPLETED") {
      throw new BadRequestException("Quiz already submitted");
    }

    // Get quiz with questions
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: { questions: true },
    });

    if (!quiz) {
      throw new NotFoundException("Quiz not found");
    }

    // Check time limit (optional: total time = questions * timePerQuestion)
    const maxDuration = quiz.questions.length * quiz.timePerQuestion * 1000; // ms
    const elapsed = Date.now() - attempt.startedAt.getTime();

    if (elapsed > maxDuration + 30000) {
      // 30s grace period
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
    const totalQuestions = quiz.questions.length;
    const score = Math.round((correctCount / totalQuestions) * 100);
    const isPerfect = correctCount === totalQuestions;
    const isPassed = score >= 60;

    // Calculate rewards
    // Only award XP if passed (>= 60%)
    const xpEarned = isPassed
      ? Math.round((correctCount / totalQuestions) * quiz.rewardXp)
      : 0;

    // Only award Gold if perfect
    const goldEarned = isPerfect ? quiz.rewardGold : 0;

    // Badge award for perfect score
    let badgeEarned: string | null = null;
    if (isPerfect && quiz.rewardBadgeSlug) {
      // Check if badge exists
      const badge = await this.prisma.badge.findUnique({
        where: { slug: quiz.rewardBadgeSlug },
      });

      if (badge) {
        // Check if user already has this badge
        const existingBadge = await this.prisma.userBadge.findUnique({
          where: {
            userId_badgeId: { userId, badgeId: badge.id },
          },
        });

        if (!existingBadge) {
          // Award badge
          await this.prisma.userBadge.create({
            data: {
              userId,
              badgeId: badge.id,
              status: "CLAIMED",
              claimedAt: new Date(),
              proof: `Quiz: ${quiz.slug} - Perfect Score`,
            },
          });
          badgeEarned = quiz.rewardBadgeSlug;
          this.logger.log(
            `Badge "${quiz.rewardBadgeSlug}" awarded to user ${userId}`,
          );
        }
      }
    }

    // Update attempt
    await this.prisma.quizAttempt.update({
      where: { id: attempt.id },
      data: {
        score,
        correctAnswers: correctCount,
        xpEarned,
        goldEarned,
        badgeEarned,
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
      `Quiz completed: ${attempt.id} - Score: ${score}%, XP: ${xpEarned}, Gold: ${goldEarned}, Badge: ${badgeEarned || "none"}`,
    );

    return {
      success: true,
      result: {
        score,
        correctAnswers: correctCount,
        totalQuestions,
        xpEarned,
        goldEarned,
        badgeEarned,
        isPerfect,
        isPassed,
      },
      answers: answerResults,
      message: isPerfect
        ? `🎉 Perfect score! ${
            badgeEarned ? `You earned the "${badgeEarned}" badge!` : "Amazing!"
          }`
        : isPassed
          ? "🌟 Great job! You passed!"
          : "Keep learning and try again!",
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
            slug: true,
            title: true,
            category: true,
            difficulty: true,
          },
        },
      },
      orderBy: { startedAt: "desc" },
    });

    return {
      attempts: attempts.map((a) => ({
        id: a.id,
        quizId: a.quizId,
        quizSlug: a.quiz.slug,
        quizTitle: a.quiz.title,
        category: a.quiz.category,
        difficulty: a.quiz.difficulty,
        score: a.score,
        correctAnswers: a.correctAnswers,
        totalQuestions: a.totalQuestions,
        xpEarned: a.xpEarned,
        goldEarned: a.goldEarned,
        badgeEarned: a.badgeEarned,
        status: a.status,
        startedAt: a.startedAt,
        completedAt: a.completedAt,
      })),
      totalAttempts: attempts.length,
      completedCount: attempts.filter((a) => a.status === "COMPLETED").length,
      perfectCount: attempts.filter((a) => a.score === 100).length,
      averageScore:
        attempts.length > 0
          ? Math.round(
              attempts
                .filter((a) => a.status === "COMPLETED")
                .reduce((sum, a) => sum + a.score, 0) /
                Math.max(
                  attempts.filter((a) => a.status === "COMPLETED").length,
                  1,
                ),
            )
          : 0,
    };
  }

  /**
   * Get quiz leaderboard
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
        badgeEarned: a.badgeEarned,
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
        slug: q.slug,
        title: q.title,
        description: q.description,
        imageUrl: q.imageUrl,
        category: q.category,
        difficulty: q.difficulty,
        timePerQuestion: q.timePerQuestion,
        rewardXp: q.rewardXp,
        rewardGold: q.rewardGold,
        rewardBadgeSlug: q.rewardBadgeSlug,
        isActive: q.isActive,
        questionCount: q._count.questions,
        attemptCount: q._count.attempts,
        createdAt: q.createdAt,
      })),
    };
  }
}
