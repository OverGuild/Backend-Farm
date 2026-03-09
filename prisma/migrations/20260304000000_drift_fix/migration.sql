-- DropIndex
DROP INDEX IF EXISTS "user_badges_status_idx";

-- CreateTable
CREATE TABLE "redemption_logs" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "redemption_code_id" TEXT NOT NULL,
    "redeemed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reward" JSONB NOT NULL,

    CONSTRAINT "redemption_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "games" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "description" TEXT,
    "developer_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_scores" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "game_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "waitlist_subscribers" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "email" TEXT NOT NULL,
    "name" TEXT,
    "source" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "waitlist_subscribers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agent_contents" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "agent_id" TEXT,
    "title" TEXT,
    "content" TEXT NOT NULL,
    "category" TEXT,
    "reference" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_contents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cyber_cats" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "cat_type" INTEGER NOT NULL,
    "name" TEXT,
    "level" INTEGER NOT NULL DEFAULT 1,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "mood" TEXT NOT NULL DEFAULT 'happy',
    "skills" TEXT[],
    "last_fed_at" TIMESTAMP(3),
    "equipped_items" TEXT[],
    "stats" JSONB NOT NULL DEFAULT '{"speed":1,"power":1,"luck":1}',
    "claimed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cyber_cats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_configs" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "week_number" INTEGER NOT NULL,
    "active_topic" TEXT NOT NULL,
    "topic_description" TEXT NOT NULL,
    "quest_type" TEXT NOT NULL,
    "quest_params" JSONB NOT NULL,
    "difficulty_level" INTEGER NOT NULL DEFAULT 1,
    "xp_reward" INTEGER NOT NULL DEFAULT 100,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_lessons" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "topic_id" TEXT NOT NULL,
    "lesson_content" TEXT NOT NULL,
    "created_by" TEXT NOT NULL DEFAULT 'teacher_agent',
    "research_sources" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_lessons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "unlocked_skills" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "skill_id" TEXT NOT NULL,
    "purchased_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "transaction_hash" TEXT,

    CONSTRAINT "unlocked_skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "classroom_quest_completions" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "quest_id" TEXT NOT NULL,
    "transaction_hash" TEXT NOT NULL,
    "completion_proof" JSONB,
    "xp_earned" INTEGER NOT NULL,
    "completed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "classroom_quest_completions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "redemption_logs_user_id_idx" ON "redemption_logs"("user_id");

-- CreateIndex
CREATE INDEX "redemption_logs_redemption_code_id_idx" ON "redemption_logs"("redemption_code_id");

-- CreateIndex
CREATE UNIQUE INDEX "redemption_logs_user_id_redemption_code_id_key" ON "redemption_logs"("user_id", "redemption_code_id");

-- CreateIndex
CREATE INDEX "game_scores_game_id_score_idx" ON "game_scores"("game_id", "score" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "game_scores_user_id_game_id_key" ON "game_scores"("user_id", "game_id");

-- CreateIndex
CREATE UNIQUE INDEX "waitlist_subscribers_email_key" ON "waitlist_subscribers"("email");

-- CreateIndex
CREATE UNIQUE INDEX "agent_contents_reference_key" ON "agent_contents"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "cyber_cats_user_id_key" ON "cyber_cats"("user_id");

-- CreateIndex
CREATE INDEX "daily_lessons_topic_id_idx" ON "daily_lessons"("topic_id");

-- CreateIndex
CREATE INDEX "unlocked_skills_user_id_idx" ON "unlocked_skills"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "unlocked_skills_user_id_skill_id_key" ON "unlocked_skills"("user_id", "skill_id");

-- CreateIndex
CREATE INDEX "classroom_quest_completions_user_id_idx" ON "classroom_quest_completions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "classroom_quest_completions_user_id_quest_id_key" ON "classroom_quest_completions"("user_id", "quest_id");

-- AddForeignKey
ALTER TABLE "redemption_logs" ADD CONSTRAINT "redemption_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "redemption_logs" ADD CONSTRAINT "redemption_logs_redemption_code_id_fkey" FOREIGN KEY ("redemption_code_id") REFERENCES "redemption_codes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "games" ADD CONSTRAINT "games_developer_id_fkey" FOREIGN KEY ("developer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_scores" ADD CONSTRAINT "game_scores_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_scores" ADD CONSTRAINT "game_scores_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cyber_cats" ADD CONSTRAINT "cyber_cats_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_lessons" ADD CONSTRAINT "daily_lessons_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "admin_configs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "unlocked_skills" ADD CONSTRAINT "unlocked_skills_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classroom_quest_completions" ADD CONSTRAINT "classroom_quest_completions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classroom_quest_completions" ADD CONSTRAINT "classroom_quest_completions_quest_id_fkey" FOREIGN KEY ("quest_id") REFERENCES "admin_configs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

