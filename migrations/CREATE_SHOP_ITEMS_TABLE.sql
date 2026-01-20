-- ==================== SHOP ITEMS TABLE ====================
-- Run this in Supabase SQL Editor

-- Drop old table if exists (to recreate with correct column names)
DROP TABLE IF EXISTS shop_items CASCADE;

-- Create with column names matching Prisma schema
CREATE TABLE shop_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL, -- GOLD, GEM, CASH
    name TEXT NOT NULL,
    description TEXT,
    price INTEGER NOT NULL,
    currency TEXT,
    stock INTEGER NOT NULL DEFAULT -1,
    "limitConfig" JSONB, -- camelCase to match Prisma
    "rewardConfig" JSONB, -- camelCase to match Prisma
    is_visible BOOLEAN NOT NULL DEFAULT true,
    sort_order INTEGER NOT NULL DEFAULT 0,
    icon TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shop_items_type ON shop_items(type);
CREATE INDEX IF NOT EXISTS idx_shop_items_key ON shop_items(key);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_shop_items_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_shop_items_updated_at ON shop_items;
CREATE TRIGGER trigger_shop_items_updated_at
    BEFORE UPDATE ON shop_items
    FOR EACH ROW
    EXECUTE FUNCTION update_shop_items_updated_at();

SELECT 'shop_items table created with correct column names!' as result;
