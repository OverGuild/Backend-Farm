-- ==================== CARDANO QUIZ + BADGE ====================
-- Run this AFTER CREATE_QUIZ_TABLES.sql
-- Perfect score (5/5) = Cardano Master Badge

-- 1. Create the Cardano Master Badge
INSERT INTO badges (slug, name, description, image_url, requirements, is_active)
VALUES (
    'cardano-master',
    'Cardano Master',
    '🏆 Awarded for achieving a perfect score (5/5) on the Cardano Blockchain Quiz',
    'https://raw.githubusercontent.com/cardano-foundation/cf-identity-wallet/main/public/img/cardano-logo.png',
    '{"quiz_slug": "cardano-basics", "perfect_score": true}',
    true
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description;

-- 2. Create the Cardano Quiz
INSERT INTO quizzes (slug, title, description, category, difficulty, time_per_question, reward_xp, reward_gold, reward_badge_slug, is_active)
VALUES (
    'cardano-basics',
    'Cardano Blockchain Quiz',
    'Test your knowledge about Cardano blockchain! Answer all 5 questions correctly to earn the Cardano Master badge.',
    'BLOCKCHAIN',
    'MEDIUM',
    60,
    20,
    100,
    'cardano-master',
    true
)
ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    reward_badge_slug = EXCLUDED.reward_badge_slug;

-- 3. Insert quiz questions (5 questions about Cardano)
WITH quiz AS (SELECT id FROM quizzes WHERE slug = 'cardano-basics')
INSERT INTO quiz_questions (quiz_id, question, option_a, option_b, option_c, option_d, correct_answer, order_index)
SELECT 
    quiz.id,
    q.question,
    q.option_a,
    q.option_b,
    q.option_c,
    q.option_d,
    q.correct_answer,
    q.order_index
FROM quiz, (VALUES
    ('What is the native cryptocurrency of Cardano?', 'ADA', 'ETH', 'BTC', 'DOT', 'A', 0),
    ('Who founded Cardano?', 'Vitalik Buterin', 'Charles Hoskinson', 'Satoshi Nakamoto', 'Gavin Wood', 'B', 1),
    ('What consensus mechanism does Cardano use?', 'Proof of Work', 'Ouroboros (Proof of Stake)', 'Delegated PoS', 'Proof of Authority', 'B', 2),
    ('What smart contract language is used on Cardano?', 'Solidity', 'Rust', 'Plutus', 'Move', 'C', 3),
    ('What is the name of Cardano mainnet?', 'Ethereum', 'Shelley', 'Mainnet', 'Byron', 'C', 4)
) AS q(question, option_a, option_b, option_c, option_d, correct_answer, order_index)
WHERE NOT EXISTS (
    SELECT 1 FROM quiz_questions WHERE quiz_id = quiz.id
);

SELECT 
    'Cardano Quiz seeded!' as result,
    (SELECT COUNT(*) FROM quiz_questions WHERE quiz_id = (SELECT id FROM quizzes WHERE slug = 'cardano-basics')) as question_count;

