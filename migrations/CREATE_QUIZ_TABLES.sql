-- ==================== QUIZ SYSTEM TABLES ====================
-- Run this in Supabase SQL Editor

-- 1. Create quizzes table
CREATE TABLE IF NOT EXISTS quizzes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    time_per_question INTEGER NOT NULL DEFAULT 60,
    reward_xp INTEGER NOT NULL DEFAULT 10,
    reward_gold INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quizzes_event_id ON quizzes(event_id);

-- 2. Create quiz_questions table
CREATE TABLE IF NOT EXISTS quiz_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_answer TEXT NOT NULL, -- A, B, C, or D
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz_id ON quiz_questions(quiz_id);

-- 3. Create quiz_attempts table
CREATE TABLE IF NOT EXISTS quiz_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    score INTEGER NOT NULL DEFAULT 0,
    total_questions INTEGER NOT NULL DEFAULT 0,
    correct_answers INTEGER NOT NULL DEFAULT 0,
    xp_earned INTEGER NOT NULL DEFAULT 0,
    gold_earned INTEGER NOT NULL DEFAULT 0,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    status TEXT NOT NULL DEFAULT 'IN_PROGRESS', -- IN_PROGRESS, COMPLETED, EXPIRED
    UNIQUE(user_id, quiz_id)
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_id ON quiz_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_quiz_id ON quiz_attempts(quiz_id);

-- 4. Create quiz_answers table
CREATE TABLE IF NOT EXISTS quiz_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
    answer TEXT NOT NULL, -- A, B, C, or D
    is_correct BOOLEAN NOT NULL DEFAULT false,
    answered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_quiz_answers_attempt_id ON quiz_answers(attempt_id);

-- 5. Create updated_at trigger for quizzes
CREATE OR REPLACE FUNCTION update_quiz_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_quiz_updated_at ON quizzes;
CREATE TRIGGER trigger_quiz_updated_at
    BEFORE UPDATE ON quizzes
    FOR EACH ROW
    EXECUTE FUNCTION update_quiz_updated_at();

-- ==================== SAMPLE DATA (Optional) ====================

-- Insert sample quiz for testing (make sure you have an event first)
-- Uncomment and replace EVENT_ID with actual event ID

/*
INSERT INTO quizzes (event_id, title, description, time_per_question, reward_xp, reward_gold)
VALUES (
    'YOUR_EVENT_ID_HERE',
    'Web3 Knowledge Quiz',
    'Test your knowledge about blockchain and Web3!',
    60,
    20,
    100
);

-- Get the quiz ID
-- Then insert questions:
INSERT INTO quiz_questions (quiz_id, question, option_a, option_b, option_c, option_d, correct_answer, order_index)
VALUES 
    ('QUIZ_ID', 'What is the native token of Sui blockchain?', 'SUI', 'ETH', 'BTC', 'SOL', 'A', 0),
    ('QUIZ_ID', 'What consensus mechanism does Sui use?', 'Proof of Work', 'Proof of Stake', 'Narwhal and Bullshark', 'Proof of Authority', 'C', 1),
    ('QUIZ_ID', 'What language is used for Sui smart contracts?', 'Solidity', 'Rust', 'Move', 'JavaScript', 'C', 2),
    ('QUIZ_ID', 'What is a Soulbound Token (SBT)?', 'A tradeable NFT', 'A non-transferable token', 'A stablecoin', 'A governance token', 'B', 3),
    ('QUIZ_ID', 'What does DeFi stand for?', 'Digital Finance', 'Decentralized Finance', 'Distributed Finance', 'Direct Finance', 'B', 4);
*/

SELECT 'Quiz tables created successfully!' as result;

