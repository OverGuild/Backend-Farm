-- ==================== BADGES SYSTEM ====================
-- Run this in Supabase SQL Editor

-- 1. Create badges table
CREATE TABLE IF NOT EXISTS badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    image_url TEXT,
    requirements JSONB,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_badges_slug ON badges(slug);
CREATE INDEX IF NOT EXISTS idx_badges_is_active ON badges(is_active);

-- 2. Create user_badges table
CREATE TABLE IF NOT EXISTS user_badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    badge_id UUID NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'LOCKED', -- LOCKED, CAN_CLAIM, PENDING, CLAIMED
    proof TEXT,
    claimed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, badge_id)
);

CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON user_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_status ON user_badges(status);

-- 3. Triggers for updated_at
CREATE OR REPLACE FUNCTION update_badges_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_badges_updated_at ON badges;
CREATE TRIGGER trigger_badges_updated_at
    BEFORE UPDATE ON badges
    FOR EACH ROW
    EXECUTE FUNCTION update_badges_updated_at();

DROP TRIGGER IF EXISTS trigger_user_badges_updated_at ON user_badges;
CREATE TRIGGER trigger_user_badges_updated_at
    BEFORE UPDATE ON user_badges
    FOR EACH ROW
    EXECUTE FUNCTION update_badges_updated_at();

-- 4. Insert Cardano Expert badge
INSERT INTO badges (slug, name, description, image_url, requirements, is_active)
VALUES (
    'cardano-expert',
    'Cardano Expert',
    '🎓 Hoàn thành xuất sắc bài Quiz về Cardano Blockchain (5/5 câu đúng)',
    'https://raw.githubusercontent.com/cardano-foundation/cf-identity-wallet/main/public/img/cardano-logo.png',
    '{"quiz_slug": "cardano-basics", "perfect_score": true}',
    true
)
ON CONFLICT (slug) DO NOTHING;

SELECT 'Badges tables created with Cardano Expert badge!' as result;

