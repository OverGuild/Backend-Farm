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
    diggingHours: 48, // Mầm: 2 days (metadata)
    growingHours: 72, // Cây Non: 3 days (metadata)
    totalHours: 120, // 5 days total (2 days Digging + 3 days Growing)
    baseYield: 3,
    waterCapacityDrops: 16, // 48h capacity / 3h per drop
    stages: {
      DIGGING: { name: "Mầm", nameVi: "Mầm", duration: 0 }, // Starts at 0
      SPROUT: { name: "Nảy Mầm", nameVi: "Nảy Mầm", duration: 48 }, // Starts after 48h
      GROWING: { name: "Cây Non", nameVi: "Cây Non", duration: 84 }, // Starts after 84h
      MATURE: {
        name: "Tảo (Thu hoạch)",
        nameVi: "Tảo (Thu hoạch)",
        duration: 120, // Harvest after 120h
      },
    },
  },
  MUSHROOM: {
    name: "Nấm",
    nameVi: "Nấm",
    source: "Craft (5 Tảo)",
    diggingHours: 48, // Mầm: 2 days
    growingHours: 72, // Cây Non: 3 days
    totalHours: 120, // 5 days total
    baseYield: 5,
    craftCost: { ALGAE: 5 },
    waterCapacityDrops: 16, // 48h capacity
    stages: {
      DIGGING: { name: "Mầm", nameVi: "Mầm", duration: 0 },
      SPROUT: { name: "Nảy Mầm", nameVi: "Nảy Mầm", duration: 48 },
      GROWING: { name: "Cây Non", nameVi: "Cây Non", duration: 84 },
      MATURE: {
        name: "Nấm (Thu hoạch)",
        nameVi: "Nấm (Thu hoạch)",
        duration: 120,
      },
    },
  },
  TREE: {
    name: "Cây",
    nameVi: "Cây",
    source: "NFT Seed",
    diggingHours: 120, // Mầm: 5 days
    growingHours: 528, // 22 days (7 days Sapling + 15 days Fruit)
    totalHours: 648, // 27 days total (5 + 7 + 15)
    baseYield: 10,
    waterCapacityDrops: 16, // 48h capacity
    stages: {
      DIGGING: { name: "Mầm", nameVi: "Mầm", duration: 0 }, // Starts at 0
      SPROUT: { name: "Nảy Mầm", nameVi: "Nảy Mầm", duration: 120 }, // Starts after 120h (5 days)
      GROWING: { name: "Cây Non", nameVi: "Cây Non", duration: 204 }, // Starts after 204h
      FLOWER: { name: "Quả", nameVi: "Quả", duration: 288 }, // Starts after 288h
      MATURE: { name: "Quả Chín", nameVi: "Quả Chín", duration: 648 }, // Harvest after 648h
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
  DAILY_WATER_LIMIT: 24, // Allow frequent watering
  WILT_HOURS: 48, // Full health bar = 48 hours
  WATER_COOLDOWN_HOURS: 1,
};
