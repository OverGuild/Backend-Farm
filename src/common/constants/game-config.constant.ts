export const ITEM_METADATA = {
    // Seeds
    SEED_COMMON: {
        name: "Common Seed",
        rarity: "COMMON",
        category: "SEEDS",
        icon: "🌱",
    },
    SEED_RARE: {
        name: "Rare Seed",
        rarity: "RARE",
        category: "SEEDS",
        icon: "🌿",
    },
    SEED_EPIC: {
        name: "Epic Seed",
        rarity: "EPIC",
        category: "SEEDS",
        icon: "🌳",
    },
    SEED_LEGENDARY: {
        name: "Legendary Seed",
        rarity: "LEGENDARY",
        category: "SEEDS",
        icon: "🌲",
    },

    // Fruits
    FRUIT: { name: "Fruit", rarity: "COMMON", category: "FRUITS", icon: "🍎" },
    FRUIT_ALGAE: {
        name: "Bào tử Tảo",
        rarity: "COMMON",
        category: "FRUITS",
        icon: "🧫",
    },
    FRUIT_MUSHROOM: {
        name: "Nấm",
        rarity: "RARE",
        category: "FRUITS",
        icon: "🍄",
    },
    FRUIT_TREE: {
        name: "Trái Cây",
        rarity: "EPIC",
        category: "FRUITS",
        icon: "🌳",
    },

    // Fertilizers
    FERTILIZER_COMMON: {
        name: "Common Fertilizer",
        rarity: "COMMON",
        category: "FERTILIZERS",
        icon: "💩",
    },
    FERTILIZER_RARE: {
        name: "Rare Fertilizer",
        rarity: "RARE",
        category: "FERTILIZERS",
        icon: "✨",
    },
    FERTILIZER_EPIC: {
        name: "Epic Fertilizer",
        rarity: "EPIC",
        category: "FERTILIZERS",
        icon: "💎",
    },
    FERTILIZER_LEGENDARY: {
        name: "Legendary Fertilizer",
        rarity: "LEGENDARY",
        category: "FERTILIZERS",
        icon: "👑",
    },

    // Event rewards
    EVENT_CHECKIN_REWARD: {
        name: "Event Check-in Reward",
        rarity: "COMMON",
        category: "EVENT_REWARDS",
        icon: "🎟️",
    },
};

export const PLANT_CONFIGS = {
    ALGAE: {
        name: "Tảo",
        nameVi: "Tảo",
        source: "Shop/Starter",
        diggingHours: 1,
        growingHours: 12,
        totalHours: 12,
        baseYield: 3,
        waterCapacityDrops: 3,
        stages: {
            NEW: { name: "Tảo non", nameVi: "Tảo non", duration: 0 },
            MATURE: { name: "Tảo (Thu hoạch)", nameVi: "Tảo (Thu hoạch)", duration: 12 },
        },
    },
    MUSHROOM: {
        name: "Nấm",
        nameVi: "Nấm",
        source: "Craft (5 Tảo)",
        diggingHours: 10,
        growingHours: 72,
        totalHours: 72,
        baseYield: 5,
        craftCost: { ALGAE: 5 },
        waterCapacityDrops: 5,
        stages: {
            NEW: { name: "Nấm non", nameVi: "Nấm non", duration: 0 },
            MATURE: { name: "Nấm (Thu hoạch)", nameVi: "Nấm (Thu hoạch)", duration: 72 },
        },
    },
    TREE: {
        name: "Cây",
        nameVi: "Cây",
        source: "NFT Seed",
        diggingHours: 72,
        growingHours: 720,
        totalHours: 720, // 30 Days
        baseYield: 10,
        waterCapacityDrops: 8,
        stages: {
            // Mầm (5d) + Cây Non (7d) = 12d (288h) -> Ends at 288h, so starts at 0.
            NEW: { name: "Cây Non", nameVi: "Cây Non", duration: 0 },
            // Ra Hoa at Day 12 (288h).
            FLOWER: { name: "Ra Hoa", nameVi: "Ra Hoa", duration: 288 },
            // Harvestable at Day 30 (720h)
            MATURE: { name: "Quả Chín", nameVi: "Quả Chín", duration: 720 },
        },
    },
};

export const STAGE_THRESHOLDS = {
    SEED: 0,
    SPROUT: 3,
    GROWING: 8,
    BLOOM: 12,
    FRUIT: 15,
};

export const PLANT_CONSTANTS = {
    DAILY_WATER_LIMIT: 1,
    WILT_HOURS: 72,
    WATER_COOLDOWN_HOURS: 1,
};
