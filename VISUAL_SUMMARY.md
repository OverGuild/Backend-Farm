# 🎨 OverGuild Backend - Visual Summary

## 🎯 Quick Overview in 1 Image

```
┌─────────────────────────────────────────────────────────────────┐
│                    🌱 OVERGUILD BACKEND                          │
│                    Web3 GameFi Platform                          │
└─────────────────────────────────────────────────────────────────┘

┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Frontend   │────▶│  NestJS API  │────▶│   Supabase   │
│   Web/Mobile │     │  Port 3000   │     │  PostgreSQL  │
└──────────────┘     └──────────────┘     └──────────────┘
                            │
                            ├─▶ 🔐 Auth (Metamask)
                            ├─▶ 👤 User (Profile)
                            ├─▶ 📍 Event (Check-in)
                            ├─▶ 🎯 Mission (Tasks)
                            ├─▶ 🌱 Plant (Core Loop)
                            ├─▶ 🎒 Seed (Inventory)
                            └─▶ 🏡 Land (Plots)
```

## 🎮 Core Game Loop (The Heart!)

```
    🌱 PLANT              💧 WATER
    ┌────────┐          ┌────────┐
    │ Seed   │─────────▶│ 15x    │
    │ -1 seed│          │ +1 each│
    └────────┘          └────────┘
         │                   │
         │                   ▼
         │              ┌────────┐
         │              │ STAGES │
         │              ├────────┤
         │              │ SEED   │ 0
         │              │ SPROUT │ 3 💧
         │              │ BLOOM  │ 8 💧
         │              │ FRUIT  │ 15 💧
         │              └────────┘
         │                   │
         ▼                   ▼
    ┌────────┐          ┌────────┐
    │ EMPTY  │◀─────────│HARVEST │
    │ Land   │          │ +6 🍎  │
    └────────┘          └────────┘
    
    ⏱️  72h wilt timer always running!
```

## 📊 API Endpoints (20+)

```
🔐 AUTH
├─ POST /auth/challenge      → Get nonce
└─ POST /auth/login          → Login with signature

👤 USER  
├─ GET  /user/profile        → Get profile + inventory
├─ PATCH /user/profile       → Update profile
└─ GET  /user/qr             → Get QR code

🏡 GARDEN
├─ GET  /garden              → View all plants
├─ POST /plant/plant         → Plant seed
├─ PATCH /plant/:id/water    → Water plant
└─ POST /plant/:id/harvest   → Harvest fruits

📍 EVENTS
├─ GET  /events/active       → List events (from FundX)
└─ POST /events/check-in     → Check-in → +3 seeds

🎯 MISSIONS
├─ GET  /missions            → View all missions
└─ POST /missions/:id/claim  → Claim rewards
```

## 💾 Database Tables (9)

```
┌─────────────────────────────────────────────┐
│ users                                       │
│ ├─ id, walletAddress, username             │
│ ├─ xp, reputationScore                     │
│ └─ network, avatar, bio, social links      │
└─────────────────────────────────────────────┘
         │
         ├─▶ lands (1:N)
         │   └─ plotIndex, soilQuality
         │
         ├─▶ plants (via lands, 1:1)
         │   └─ type, stage, interactions
         │
         ├─▶ inventory_items (1:N)
         │   └─ itemType, amount
         │
         ├─▶ seeds (1:N)
         │   └─ type, rarity, quantity
         │
         └─▶ missions (1:N)
             └─ missionType, progress, status
```

## 🎯 Mission Types

```
📅 DAILY (Reset 00:00 UTC)
├─ DAILY_CHECKIN     → Check-in 1 event     → +10 XP, +5 REP, +1 seed
└─ DAILY_WATER       → Water 3 plants       → +20 XP, +10 REP

📆 WEEKLY (Reset Monday)
└─ WEEKLY_HARVEST    → Harvest 5 fruits     → +100 XP, +50 REP, +1 rare seed

🌙 HIDDEN (One-time)
├─ NIGHTOWL          → Check-in 10PM-2AM    → +50 XP, +25 REP, +1 rare seed
└─ EARLYBIRD         → Check-in before 10AM → +50 XP, +25 REP, +1 rare seed
```

## 📈 Growth Mechanics

```
Stage      Waters    Progress    Time (est)
────────────────────────────────────────────
SEED       0         0%          Start
  ↓        1         33%         +1h
  ↓        2         66%         +1h
SPROUT     3         100%        +1h
  ↓        4-7       37%-87%     +4h
BLOOM      8         100%        +1h
  ↓        9-14      53%-93%     +6h
FRUIT      15        100%        +1h
────────────────────────────────────────────
Total: 15 waters × 1h = 15 hours (with cooldown)
Without cooldown: Instant growth!
```

## 🎁 Reward System

```
CHECK-IN EVENT
└─▶ +3 SEED_COMMON

WATER PLANT
└─▶ +1 interaction
    └─▶ Mission progress

HARVEST PLANT (15 interactions)
├─▶ Base yield: 3 fruits
├─▶ Bonus: floor(15/5) = 3 fruits
└─▶ Total: 6 fruits 🎉

CLAIM MISSION
├─▶ +XP (10-100)
├─▶ +Reputation (5-50)
└─▶ +Items (seeds, etc)
```

## ⚠️ Wilt System

```
Timeline:
─────────────────────────────────────────────
0h                48h               72h
│                  │                 │
Plant              ⚠️ WILTING        💀 DEAD
Healthy            Warning           Game Over
                   (< 24h left)      
─────────────────────────────────────────────

Prevention:
└─▶ Water plant → Reset timer to 0h
```

## 🔄 User Flow (First Day)

```
1. CONNECT WALLET (Metamask)
   └─▶ Sign message
       └─▶ Get JWT token
           └─▶ Auto-create: 1 Land + 1 Plant (SEED)

2. VIEW GARDEN
   └─▶ See plant status
       └─▶ Progress: 0% to SPROUT
           └─▶ Health: 72h to wilt

3. CHECK-IN EVENT
   └─▶ Get 3 seeds
       └─▶ Mission progress: 1/1 ✓
           └─▶ Claim reward: +10 XP

4. WATER PLANT (15x)
   └─▶ SEED → SPROUT → BLOOM → FRUIT
       └─▶ Mission progress: 15/3 ✓
           └─▶ Claim reward: +20 XP

5. HARVEST
   └─▶ Get 6 fruits
       └─▶ Land cleared
           └─▶ Plant new seed → Repeat!
```

## 📱 Recommended UI Screens

```
1. 🏡 GARDEN VIEW (Main)
   - Grid of land plots
   - Plant status cards
   - Growth progress bars
   - Wilt timer countdown

2. 🌱 PLANT DETAIL
   - Large plant illustration
   - Stage indicator
   - Interaction history
   - Water button (big!)

3. 🎯 MISSIONS
   - Daily/Weekly tabs
   - Progress bars
   - Claim buttons
   - Reward preview

4. 📍 EVENTS MAP
   - List of nearby events
   - Check-in button
   - Distance indicator
   - Reward info

5. 👤 PROFILE
   - Avatar & username
   - XP & Reputation
   - Inventory grid
   - Social links

6. 🎒 INVENTORY
   - Seeds (by type/rarity)
   - Fruits count
   - Water & fertilizer
   - Use/Plant buttons
```

## 🎨 Color Palette Suggestions

```
Primary Colors:
├─ 🟢 Green (#4CAF50)    → Plants, Growth, Success
├─ 🔵 Blue (#2196F3)     → Water, Actions, Links
├─ 🟡 Yellow (#FFC107)   → Rewards, Fruits, Highlights
└─ 🔴 Red (#F44336)      → Wilt Warning, Errors

Secondary Colors:
├─ 🟣 Purple (#9C27B0)   → Rare items, Special
├─ 🟠 Orange (#FF9800)   → Events, Notifications
└─ ⚪ White/Gray         → Background, Text

Plant Stages:
├─ SEED: Brown (#8D6E63)
├─ SPROUT: Light Green (#8BC34A)
├─ BLOOM: Pink (#E91E63)
└─ FRUIT: Gold (#FFD700)
```

## 🚀 Quick Start for Frontend Devs

```bash
# 1. Server Info
URL: http://localhost:3000
Docs: http://localhost:3000/api

# 2. First API Call
GET /auth/challenge?walletAddress=0x...
→ Returns: {nonce, message}

# 3. Login
POST /auth/login
Body: {walletAddress, signature, nonce}
→ Returns: {accessToken, user, isNewUser}

# 4. Use Token
Headers: {Authorization: "Bearer <accessToken>"}

# 5. Get Garden
GET /garden
→ Returns: Array of lands with plants

# 6. Water Plant
PATCH /plant/:plantId/water
→ Returns: {plant, stageChanged, progress}

# 7. Harvest
POST /plant/:plantId/harvest
→ Returns: {fruitYield, message}
```

## 📊 Current Status

```
✅ COMPLETED (85%)
├─ Authentication (Metamask)
├─ User Profile Management
├─ Event Check-in System
├─ Mission System (Daily/Weekly/Hidden)
├─ Core Loop (Plant → Water → Grow → Harvest)
└─ Garden Management

🚧 TODO (15%)
├─ 72h Wilt Cron Job
├─ Mission Reset Cron Jobs
├─ Economy Service (Composting)
└─ Rate Limiting (1h cooldown)

🎯 READY FOR
├─ Frontend Integration ✓
├─ User Testing ✓
└─ Beta Deployment ✓
```

---

## 🎨 AI Image Generation Prompts (Copy & Paste)

### 1. System Overview
```
Modern tech infographic showing OverGuild backend architecture: Frontend apps at top connecting to NestJS API server in middle, which connects to 7 colorful service boxes (Auth, User, Event, Mission, Plant, Seed, Land) and Supabase database at bottom. Clean lines, tech icons, blue and green color scheme, professional style.
```

### 2. Game Loop
```
Circular game loop diagram for farming game: 4 stages clockwise - 1) Plant seed (green), 2) Water 15 times (blue droplets), 3) Growth stages SEED→SPROUT→BLOOM→FRUIT with progress bars, 4) Harvest fruits (golden). Center shows 72h timer. Colorful, game-style, with cute plant illustrations.
```

### 3. User Journey
```
Timeline infographic of user's first day: Left to right showing 5 phases - Onboarding (wallet icon), Exploration (magnifying glass), First Actions (water droplet), Social (handshake), Growth (plant growing). Each phase has icons, progress indicators, and rewards. Gradient from blue to green to gold. Modern, clean design.
```

### 4. Database Schema
```
Professional database ERD diagram: Center table "User" connected to 6 surrounding tables (Land, Plant, Inventory, Mission, Seed, SoulboundToken). Show relationships with arrows and cardinality (1:1, 1:N). Color code: blue for user, green for game entities. Clean, technical style with rounded rectangles.
```

### 5. Mobile UI Mockup
```
Mobile app screen mockup for garden view: Top bar with garden icon and user avatar, main area shows 2x2 grid of land plots, one with growing plant showing progress bar and water button, one empty. Bottom shows daily mission progress. Green and blue color scheme, modern game UI style, clean and friendly.
```


