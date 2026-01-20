-- ==================== ADD MISSING USER COLUMNS ====================
-- Run this in Supabase SQL Editor

-- Multi-chain wallet columns
ALTER TABLE users ADD COLUMN IF NOT EXISTS managed_mnemonic TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS wallet_address_evm TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS wallet_address_sui TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS wallet_address_aptos TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS wallet_address_cardano TEXT;

-- Character type (1-7)
ALTER TABLE users ADD COLUMN IF NOT EXISTS character_type INTEGER DEFAULT 1;

SELECT 'User wallet columns added!' as result;

