<div align="center">

# 🌿 The Valley — OverGuild Backend

### *Grow. Learn. Bridge Worlds.*

<p align="center">
  <img src="https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Chainlink-375BD2?style=for-the-badge&logo=chainlink&logoColor=white" />
  <img src="https://img.shields.io/badge/Creditcoin-4CAF50?style=for-the-badge&logo=ethereum&logoColor=white" />
  <img src="https://img.shields.io/badge/Solidity-363636?style=for-the-badge&logo=solidity&logoColor=white" />
  <img src="https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white" />
  <img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white" />
  <img src="https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socket.io&logoColor=white" />
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" />
</p>

**OverGuild** is a cross-chain Web3 Social GameFi ecosystem where users grow virtual plants, forge on-chain friendships, master DeFi through AI mentors, and earn real-world phygital rewards — all powered by Chainlink's decentralized oracle network.

</div>

---

## ✨ What Makes OverGuild Unique

| Feature | Description |
|---------|-------------|
| 🌱 **Virtual Ecology** | Social-driven plant garden with harvest-based in-game economy |
| 🌉 **Chainlink Anywhere Door** | Cross-chain asset bridging via Chainlink DON + Li.Fi consensus |
| 🎓 **The Academy — Classroom** | AI Teacher/Mentor (Gemini) + daily quests + on-chain USC reputation |
| 🐈 **The Academy — CyberCat** | 7 archetype companions, each granting a learner identity on-chain |
| 🤖 **DeFi Master NPC** | AI-powered DeFi advisor + **ERC-8004 AI Agent** registration portal |
| 🐈 **Soulbound NFTs** | FriendCards (ERC-1155, non-transferable) — proof of social connection |
| 💱 **P2P Marketplace** | Real-time in-game trading and open marketplace |
| 🎁 **Phygital Rewards** | Redeem in-game resources for real-world items (iPhone, Gold, Headsets) |
| 🧩 **Blockchain Quizzes** | Knowledge quizzes with XP, Gold, and on-chain Badge NFT rewards |
| 🔮 **AI Entertainment** | Horoscope readings, Tarot card sessions powered by AI |
| 🎮 **Mini-Games** | Multiple games with score tracking and global leaderboards |

---

## 🔄 How It Works

### 1. 🌱 The Social Garden

The heart of The Valley is a **social-driven virtual garden**. Every user starts with 1 land plot and 1 companion plant ready to grow.

- **Social Watering**: Any user can water any plant — growth is a community effort
- **Growth Stages**: Plants evolve through `SPROUT → BLOOM → FRUIT` stages the more interactions they receive
- **Wilt Timer**: Plants need care within 72 hours or they go `DEAD` — a Tamagotchi-style retention loop
- **Health States**: `HEALTHY` → `WILTING` (<24h left) → `CRITICAL` (<12h left) → `DEAD`
- **Harvest**: Fully grown plants yield fruits (Trees, Mushrooms, Algae Spores) that fuel the entire in-game economy

### 2. 🌉 Cross-Chain Anywhere Door (Chainlink)

The flagship technical innovation. Users can bridge assets across chains seamlessly:

```
User calls POST /anywhere-door/bridge
         │
         ▼
  Chainlink CRE DON Workflow activated
         │
         ├─► 1. Parse BridgeRequest (sourceChain, destChain, token, amount)
         ├─► 2. HTTPClient → Li.Fi API (/v1/quote) — consensus across all DON nodes
         ├─► 3. Validate: gas ≤ $50 USD, slippage ≤ 3%, address checksum
         ├─► 4. encodeAbiParameters (viem) → runtime.report() — DON cryptographic sign
         └─► 5. EVMClient.writeReport() → AnywhereDoorReceiver.sol (on-chain)
```

The Chainlink Decentralized Oracle Network achieves **multi-node consensus** on the bridge route before committing anything on-chain — providing security by design.

### 3. 🐈 On-Chain Identity (NFTs)

Every social action on OverGuild is backed by real on-chain state:

- **CyberCat**: Claim 1 of 7 unique companions (Origin Cat, Mystic Cat, Scholar Cat, Time Cat, Ninja Cat, Scout Cat, Builder Cat). One per wallet. Permissionless, self-mint.
- **FriendCards**: Soulbound ERC-1155 NFTs minted for both parties when a friend request is accepted. Non-transferable — true social proof.
- **CyberCatEngine**: Every completed quest records XP on-chain. Level = `floor(sqrt(xp/100))`.

### 4. 🎓 The Academy — Classroom

The Valley is more than a game — it is a **Web3 learning hub** built around the belief that education and play belong together.

#### 🧑‍🏫 AI Teacher & Mentor System

Every user has access to a personal AI Teacher and AI Mentor, powered by **Gemini 2.5 Flash** and routed through the dedicated `agent.overguild.com` AI service:

- **POST `/classroom/chat`** — Chat freely with your AI Teacher or Mentor. Ask about blockchain, DeFi, smart contracts, or strategy.
- **Dual AI Mode**: The system intelligently routes between a *Teacher* (structured lessons) and a *Mentor* (contextual advice) depending on the user's need.
- **Paywall Gate**: Advanced mentor sessions are gated by USC reputation score — incentivizing learning progression.

#### 📜 Daily Lessons & Quest System

- **GET `/classroom/lesson`** — Retrieve the day's structured lesson (public, no auth required)
- **GET `/classroom/quest/active`** — View the current active quest
- **POST `/classroom/quest/complete`** — Submit quest completion and unlock skills
- **GET `/classroom/skills`** — Browse your unlocked skill tree

#### 🏅 On-Chain USC Reputation

Learning progress isn't just a database score — it lives on-chain:

- `CyberCatReputationUSC.sol` deployed on **Creditcoin Testnet** records each user's academic standing
- The backend reads this score via `ContractsClient.getReputationScore(walletAddress)` and caches it in **Redis (5 min TTL)**
- A higher USC score unlocks gated classroom features and signals trust across the ecosystem

#### 🧩 Blockchain Knowledge Quizzes

The classroom is reinforced by hands-on quiz challenges:

- One attempt per quiz — no retries, results are permanent
- Submit answers → instant grading → **XP + Gold** awarded
- **Perfect score (100%)** → earn a unique **Badge NFT** tied to the topic (e.g. `cardano-master`)
- Public leaderboard per quiz: `GET /quiz/:id/leaderboard`

---

### 5. 🐈 The Academy — CyberCat (Learner Identity)

Every learner in The Valley is represented by a **CyberCat** — a unique, on-chain AI companion that reflects their archetype and learning journey.

#### The 7 CyberCat Archetypes

| # | Type | Archetype |
|---|------|-----------|
| 1 | **Origin Cat** | The Pioneer — first movers and ecosystem builders |
| 2 | **Mystic Cat** | The Strategist — deep thinkers and researchers |
| 3 | **Scholar Cat** | The Learner — academy-focused, knowledge seekers |
| 4 | **Time Cat** | The Historian — blockchain historians and archivists |
| 5 | **Ninja Cat** | The Hacker — developers and technical contributors |
| 6 | **Scout Cat** | The Explorer — cross-chain travelers and DeFi navigators |
| 7 | **Builder Cat** | The Creator — protocol builders and DAO contributors |

#### How to Claim Your CyberCat

```bash
# 1. Register (creates your wallet identity)
POST /auth/register
  { "walletAddress": "0x...", "username": "Alice", "network": "ethereum" }

# 2. Claim your archetype (one per wallet, permissionless on-chain mint)
POST /cat/claim
  { "catType": 3 }   # 1–7 corresponding to the archetype table above

# 3. Your CyberCat is now a Soulbound NFT on-chain
# FriendCards.sol → mintCat(catType) → ERC-1155 minted to your wallet
# hasClaimed[msg.sender] = true — cannot be changed
```

Your CyberCat stats (mood, hunger, name) live on the backend and evolve as you interact with the world:
```bash
GET  /cat          # View your cat info + on-chain balance status
PATCH /cat         # Update name, mood, lastFedAt, stats
```

---

### 6. 🤖 DeFi Master NPC & ERC-8004 AI Agent Registration

The **DeFi Master** is The Valley's most powerful NPC — an AI advisor that also serves as the **gateway for registering autonomous AI agents** under the emerging **ERC-8004 standard**.

#### Ask the DeFi Master Anything

```bash
POST /defi-master/ask
Authorization: Bearer <JWT>

{
  "question": "What is the difference between a liquidity pool and an order book?"
}
```

The DeFi Master draws on **Perplexity AI** and **Gemini** to provide real-time, research-backed DeFi answers — protocol comparisons, yield strategies, risk analysis, and more.

#### 🤖 Register Your AI Agent as ERC-8004

> **ERC-8004** defines a standard interface for registering autonomous AI agents on-chain, giving them a verifiable identity, capability manifest, and trust score within The Valley's ecosystem.

To register an AI agent through the DeFi Master NPC:

```bash
# Step 1: Authenticate as the agent owner
POST /auth/login
  { "walletAddress": "0xYourAgentOwnerWallet" }
→ Returns: { "accessToken": "<JWT>" }

# Step 2: Register the agent via DeFi Master
POST /defi-master/ask
Authorization: Bearer <JWT>

{
  "question": "register agent",
  "agentManifest": {
    "name": "AlphaScout",
    "version": "1.0.0",
    "capabilities": ["yield-farming", "bridge-routing", "quest-automation"],
    "ownerAddress": "0xYourWallet",
    "standard": "ERC-8004"
  }
}
```

Once registered, the AI agent receives:
- An **on-chain identity** via `CyberCatEngine.sol` (recorded as a quest completion event)
- A **USC Reputation score** bootstrapped from the agent manifest
- Access to **autonomous API endpoints** — the agent can water plants, complete quests, and trade on behalf of its owner
- A **CyberCat archetype** (`Scout Cat` recommended for agents that traverse chains)

> 💡 The DeFi Master NPC acts as the verification layer — ensuring registered agents meet minimum knowledge standards before operating autonomously in The Valley.

---

### 7. 💰 Economy

A multi-layered in-game economy:

```
Resources:  🍄 Mushrooms  🌳 Trees  🧫 Algae Spores
Currencies: 🪙 Gold (earnable)  💎 Gem (premium)

Gold Shop   → Buy tools, water, food
Gem Shop    → Premium items
Phygital    → Real-world rewards (Tote Bags → Gold bars → iPhones)
P2P Trade   → Trade items + currency directly with other players
Marketplace → List items for Gold or Gem; anyone can buy
```

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    OverGuild Ecosystem                          │
│                                                                 │
│  Frontend (private)          CRE Chainlink DON                 │
│  phaser-fam-game ──────────► Anywhere Door Workflow ────────► │
│       │                      (Li.Fi + DON sign)    Arbitrum    │
│       │ Socket.io                                  Sepolia     │
│       ▼                                                         │
│  ┌──────────────────────────────────────────────────┐           │
│  │         NestJS Backend (39 Modules)              │           │
│  │                                                  │           │
│  │  Auth → User → Plant → Inventory → Shop          │           │
│  │  Trade → Streak → Quiz → Classroom → Game        │           │
│  │  Friend → Chat → Cat → DefiMaster → Agent        │           │
│  │  Horoscope → Tarot → Events → Missions           │           │
│  └──────┬───────────────────────────────────────────┘           │
│         │                                                       │
│  ┌──────▼─────────┐   ┌──────────┐   ┌──────────────────┐      │
│  │ PostgreSQL     │   │  Redis   │   │ Blockchain Layer  │      │
│  │ (Supabase)     │   │  Cache   │   │ (Ethers v6,      │      │
│  │ Prisma ORM     │   │  + Queue │   │  Foundry, EVM)   │      │
│  └────────────────┘   └──────────┘   └──────────────────┘      │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Running Locally

### Prerequisites

- **Node.js** 18+
- **pnpm** 8+ (`npm install -g pnpm`)
- **Redis** running on port 6379
- **Supabase** account (free tier works)
- **Foundry** (for smart contracts) — optional

### 1. Clone the Repository

```bash
git clone https://github.com/FundX-OGX/Backend-Farm.git
cd Backend-Farm
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment Variables

```bash
cp env.example .env
```

Edit `.env` with your credentials:

```env
# ─── Database (Supabase) ─────────────────────────────────────────
DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres"

# ─── Supabase ────────────────────────────────────────────────────
SUPABASE_URL="https://[PROJECT-REF].supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

# ─── Auth ─────────────────────────────────────────────────────────
JWT_SECRET="your-super-secret-jwt-key"    # openssl rand -base64 32

# ─── Redis ───────────────────────────────────────────────────────
REDIS_HOST="localhost"
REDIS_PORT="6379"
REDIS_PASSWORD=""

# ─── AI Services ─────────────────────────────────────────────────
GEMINI_API_KEY="your-gemini-api-key"
PERPLEXITY_API_KEY="your-perplexity-key"    # optional
AI_TEACHER_SERVICE_URL="https://agent.overguild.com/api/chat"

# ─── Blockchain ──────────────────────────────────────────────────
# Use 'creditcoin-testnet' for USC/academy features
# Use 'arbitrum-sepolia' for cross-chain bridge features
BLOCKCHAIN_NETWORK="creditcoin-testnet"
BLOCKCHAIN_PRIVATE_KEY="your-deployer-private-key"

# ─── CreditCoin USC ──────────────────────────────────────────────
# Address of deployed CyberCatReputationUSC on Creditcoin Testnet
USC_CONTRACT_ADDRESS="<deployed address>"

# ─── FundX Integration ───────────────────────────────────────────
FUNDX_API_URL="https://backend-fundx.onrender.com"

# ─── Server ──────────────────────────────────────────────────────
PORT=3000
ENABLE_CRON=true    # Enables plant wilt checking every hour
```

### 4. Set Up Redis

```bash
# macOS
brew install redis && brew services start redis

# Docker (recommended)
docker run -d -p 6379:6379 --name redis redis:alpine

# Verify
redis-cli ping    # → PONG
```

### 5. Initialize Database

```bash
# Generate Prisma client
pnpm prisma generate

# Pull existing schema from Supabase
pnpm prisma db pull

# Or push local schema to Supabase
pnpm prisma db push
```

### 6. Start Development Server

```bash
pnpm run start:dev
```

The API will be live at:

| URL | Description |
|-----|-------------|
| `http://localhost:3000` | API root |
| `http://localhost:3000/api` | Swagger UI (interactive docs) |
| `http://localhost:3000/health` | Health check |

### 7. Run with Docker (Alternative)

```bash
# Development
docker compose -f docker-compose.dev.yml up

# Production
docker compose -f docker-compose.prod.yml up
```

---

## 🧪 Testing

```bash
# Unit tests
pnpm run test

# Watch mode
pnpm run test:watch

# E2E tests
pnpm run test:e2e

# Coverage report
pnpm run test:cov
```

### Test the CRE Anywhere Door Workflow

```bash
# Simulate the CRE workflow (no broadcast)
cre workflow simulate ./cre/anywhere-door --target staging-settings

# Full test script
./scripts/test-cre-anywhere-door.sh
```

---

## ⛓️ Smart Contracts

Built with **Foundry**. Deployed on both **Creditcoin Testnet** (primary academy chain) and **Arbitrum Sepolia** (CRE bridge chain).

```bash
# Build contracts
forge build

# Run contract tests
forge test

# Deploy all contracts to a network
forge script contracts/script/Deploy.s.sol \
  --rpc-url <RPC_URL> \
  --broadcast \
  --private-key $PRIVATE_KEY
```

| Contract | File | What It Does |
|----------|------|--------------|
| `FriendCards.sol` | `contracts/src/FriendCards.sol` | Soulbound ERC-1155. 7 CyberCat archetypes. FriendCard minted on friendship acceptance. |
| `CyberCatEngine.sol` | `contracts/src/CyberCatEngine.sol` | XP tracking & on-chain leveling. `BACKEND_ROLE` required to call `recordQuestCompletion`. |
| `SkillMarketplace.sol` | `contracts/src/SkillMarketplace.sol` | On-chain skill trading layer |
| `QuestPaymaster.sol` | `contracts/src/QuestPaymaster.sol` | Quest payment and reward rails |
| `CyberCatReputationUSC.sol` | `contracts/src/CyberCatReputationUSC.sol` | **USC reputation on Creditcoin Testnet.** Uses native Merkle verifier precompile. Score 0–1000. |
| `AnywhereDoorReceiver.sol` | `contracts/src/AnywhereDoorReceiver.sol` | Receives Chainlink DON-signed bridge reports on Arbitrum Sepolia |

---

## 📚 Key API Endpoints

### Auth
```http
POST /auth/register   # Register with wallet address
POST /auth/login      # Login with wallet address → JWT
```

### Farming
```http
GET  /garden               # View your garden
POST /plant/plant          # Plant a seed
PATCH /plant/:id/water     # Water a plant (social action)
POST /plant/:id/harvest    # Harvest fruits
```

### Economy
```http
GET  /inventory            # Your full inventory
GET  /shop/gold            # Gold shop catalog
POST /shop/gold/purchase   # Buy with Gold
GET  /phygital/rewards     # Real-world reward catalog
POST /phygital/redeem      # Redeem for physical items
```

### Social
```http
POST /trade/request        # Send P2P trade request
POST /trade/:id/confirm    # Confirm trade (atomic swap)
GET  /trade/market/listings  # Browse marketplace
POST /trade/market/listing/:id/buy  # Buy from marketplace
```

### Cross-Chain
```http
POST /anywhere-door/bridge          # Bridge assets cross-chain (JWT)
GET  /anywhere-door/status/:address # Latest bridge status on-chain
```

### AI & Learning
```http
POST /classroom/chat              # Chat with AI Mentor
POST /defi-master/ask             # Ask your DeFi question
GET  /quiz/list                   # Available quizzes
POST /quiz/:id/submit             # Submit quiz answers
POST /horoscope/consult           # Get AI horoscope
POST /tarot/read                  # AI tarot reading
```

---

## 🔗 Deployed Contracts

### 🟣 Creditcoin Testnet (Chain ID: 102031)

> Primary academy chain. All learner identity, reputation, and quest contracts live here.
> **RPC:** `https://rpc.cc3-testnet.creditcoin.network`
> **Explorer:** [https://creditcoin-testnet.blockscout.com](https://creditcoin-testnet.blockscout.com)

| Contract | Address | Explorer Link |
|----------|---------|---------------|
| **FriendCards** (ERC-1155 Soulbound / ERC-8004 Identity) | `0xbbA5349A0Ff2bDFb5ecDA3FC341dE48462106444` | [View ↗](https://creditcoin-testnet.blockscout.com/address/0xbbA5349A0Ff2bDFb5ecDA3FC341dE48462106444) |
| **CyberCatEngine** (XP + Leveling) | `0x4B9BB9d553faEA260f8d69CB7F9Dd7503b0D8c3b` | [View ↗](https://creditcoin-testnet.blockscout.com/address/0x4B9BB9d553faEA260f8d69CB7F9Dd7503b0D8c3b) |
| **SkillMarketplace** | `0x816ce40dfB131d111F855260F681b2F465575620` | [View ↗](https://creditcoin-testnet.blockscout.com/address/0x816ce40dfB131d111F855260F681b2F465575620) |
| **QuestPaymaster** | `0x4F912a0dEaa24a67831bd933c8aA26b6ED272608` | [View ↗](https://creditcoin-testnet.blockscout.com/address/0x4F912a0dEaa24a67831bd933c8aA26b6ED272608) |
| **CyberCatReputationUSC** ⭐ USC | *(set USC_CONTRACT_ADDRESS after deploy)* | Deploy via `contracts/script/Deploy.s.sol` |

> ⭐ See the **[USC Integration section below](#-creditcoin-usc-integration-proof)** for full on-chain proof and code paths.

### 🔵 Arbitrum Sepolia (Chain ID: 421614)

> Cross-chain bridge and Chainlink CRE target chain.
> **RPC:** `https://sepolia-rollup.arbitrum.io/rpc`
> **Explorer:** [https://sepolia.arbiscan.io](https://sepolia.arbiscan.io)

| Contract | Address | Explorer Link |
|----------|---------|---------------|
| **FriendCards** (ERC-1155 Soulbound) | `0xF94bEBfC920990E284c28039A5359301578c6640` | [View ↗](https://sepolia.arbiscan.io/address/0xF94bEBfC920990E284c28039A5359301578c6640) |
| **CyberCatEngine** (XP + Leveling) | `0x4748FEB6Fb3335476154df7da978A48769509eF1` | [View ↗](https://sepolia.arbiscan.io/address/0x4748FEB6Fb3335476154df7da978A48769509eF1) |
| **SkillMarketplace** | `0xDb6cB85689e8397f419b9287d9F2DFd695944fCC` | [View ↗](https://sepolia.arbiscan.io/address/0xDb6cB85689e8397f419b9287d9F2DFd695944fCC) |
| **QuestPaymaster** | `0x6EC34b8287DC04b5f90c79DcCDD46A4Ea2C2813d` | [View ↗](https://sepolia.arbiscan.io/address/0x6EC34b8287DC04b5f90c79DcCDD46A4Ea2C2813d) |
| **AnywhereDoorReceiver** (Chainlink CRE) | `0xE113928371eE978C5535702ef07690e12F83277C` | [View ↗](https://sepolia.arbiscan.io/address/0xE113928371eE978C5535702ef07690e12F83277C) |
| **MockUSDC** (Test token) | `0x754C83162976222A70Fc258CAf941aa892F225A9` | [View ↗](https://sepolia.arbiscan.io/address/0x754C83162976222A70Fc258CAf941aa892F225A9) |

---

## 🌐 Multi-Chain Architecture

The Valley operates across two complementary chains, each with a distinct role:

```
┌─────────────────────────────┐         ┌───────────────────────────────┐
│   CREDITCOIN TESTNET        │         │   ARBITRUM SEPOLIA             │
│   Chain ID: 102031          │         │   Chain ID: 421614             │
│                             │         │                                │
│  ✅ FriendCards (ERC-1155)  │         │  ✅ FriendCards (ERC-1155)    │
│  ✅ CyberCatEngine (XP)     │         │  ✅ CyberCatEngine (XP)       │
│  ✅ SkillMarketplace        │         │  ✅ SkillMarketplace           │
│  ✅ QuestPaymaster          │         │  ✅ QuestPaymaster             │
│  ⭐ CyberCatReputationUSC   │         │  🌉 AnywhereDoorReceiver       │
│     (Creditcoin-native      │         │     (Chainlink DON target)     │
│      Merkle verifier)       │         │  🧪 MockUSDC (bridge test)     │
└─────────────────────────────┘         └───────────────────────────────┘
           │                                           │
           └─────────── NestJS Backend ───────────────┘
                    (BLOCKCHAIN_NETWORK env var
                     switches the active chain)
```

**Switching chains** is a single env var change:
```env
# Use Creditcoin for academy/reputation features
BLOCKCHAIN_NETWORK=creditcoin-testnet

# Use Arbitrum for cross-chain bridge features
BLOCKCHAIN_NETWORK=arbitrum-sepolia
```

All RPC URLs and contract addresses are managed in:
```
src/blockchain/network-configs.ts
```

---

## ⭐ Creditcoin USC Integration Proof

> **USC (Universal Score Contract)** is The Valley's on-chain learner reputation system, built natively for the Creditcoin blockchain using its unique `INativeQueryVerifier` precompile.

### 📄 Contract: `CyberCatReputationUSC.sol`

**File:** [`contracts/src/CyberCatReputationUSC.sol`](contracts/src/CyberCatReputationUSC.sol)

Key architectural feature — the contract calls Creditcoin's **native precompile verifier** to validate Merkle proofs of on-chain activity (swaps, staking, NFT trades, loan repayments) before updating a user's reputation:

```solidity
// Creditcoin-native precompile — exists only on Creditcoin chain
address public constant VERIFIER = 0x0000000000000000000000000000000000000FD2;

interface INativeQueryVerifier {
    struct MerkleProofEntry { bytes32 digest; bool isLeft; }
    function verifyMerkleProof(
        bytes32 merkleRoot,
        MerkleProofEntry[] calldata siblings,
        bytes32 lowerEndpointDigest
    ) external view returns (bool);
}
```

This means **reputation cannot be spoofed** — every score update requires a valid Merkle proof of a real on-chain event, verified by Creditcoin's consensus layer.

### 📊 Reputation Score Formula (0–1000)

```solidity
function _computeScore(ReputationProfile storage p) internal view returns (uint256) {
    // DeFi component (max 400)
    defi += p.totalVolume / 1e20;       // +1 per $100 swap volume
    defi += p.liquidityProvided / 1e19; // +1 per $10 LP
    defi += p.borrowsPaid * 10;         // +10 per loan repaid

    // NFT component (max 300)
    nft += p.nftsOwned * 5;
    nft += p.nftsSold * 10;
    nft += p.nftFloorValue / 1e18;      // +1 per ETH floor value

    // Staking component (max 300)
    staking += p.totalStaked / 1e19;   // +1 per $10 staked
    staking += p.stakingDuration;      // +1 per week staked
}
```

Supported event types for proof submission: `SWAP`, `LP_ADD`, `LOAN_REPAY`, `NFT_BUY`, `NFT_SELL`, `STAKE`.

### 🔌 Backend Integration Path

The full data flow from on-chain USC score into the AI Classroom:

```
CyberCatReputationUSC.sol (Creditcoin)
  └── getScore(walletAddress) → uint256
         │
         ▼
src/blockchain/abis.ts
  └── REPUTATION_USC_ABI = ["function getScore(address) view returns (uint256)"]
         │
         ▼
src/blockchain/contracts.client.ts
  └── ContractsClient.getReputationScore(walletAddress)
      // Reads USC_CONTRACT_ADDRESS env var
      // Uses ethers.JsonRpcProvider on Creditcoin RPC
         │
         ▼
src/classroom/classroom.service.ts  → ClassroomService.chat()
  └── 1. Fetch user.walletAddress from DB
      2. Check Redis cache key: usc_score:{walletAddress} (5min TTL)
      3. On miss → contractsClient.getReputationScore(wallet)
      4. Pass reputationScore to aiTeacherClient.chat({ agentId, message, reputationScore })
      5. AI Teacher gates advanced mentor sessions by score threshold
```

**Key files:**

| File | Role |
|------|------|
| `contracts/src/CyberCatReputationUSC.sol` | On-chain USC contract (Creditcoin-native verifier) |
| `contracts/script/Deploy.s.sol` | Deploy script (line 30: `new CyberCatReputationUSC()`) |
| `src/blockchain/abis.ts` | `REPUTATION_USC_ABI` — ABI fragment for `getScore()` + `getReputation()` |
| `src/blockchain/network-configs.ts` | `creditcoin-testnet` RPC + deployed addresses |
| `src/blockchain/contracts.client.ts` | `getReputationScore()` — reads score via ethers.js |
| `src/classroom/classroom.service.ts` | Consumes USC score, caches in Redis, gates AI mentor |

**Environment variable required:**
```env
USC_CONTRACT_ADDRESS=<deployed CyberCatReputationUSC address on Creditcoin>
BLOCKCHAIN_NETWORK=creditcoin-testnet
```

### 🤖 ERC-8004 Identity on Creditcoin

The `FriendCards.sol` contract (also deployed on Creditcoin Testnet at `0xbbA5349A0Ff2bDFb5ecDA3FC341dE48462106444`) serves as the **ERC-8004 identity layer** for both human users and registered AI agents:

- Each user (or AI agent) calls `mintCat(catType)` — one per wallet, permanently soulbound
- `hasClaimed[msg.sender] = true` prevents any re-registration
- `getCatType(address)` lets any contract or agent query the archetype of any wallet
- `getCardBalances(address)` returns the full social graph of ERC-1155 card holdings

This makes the Creditcoin deployment of `FriendCards.sol` the **on-chain registry of who's who** in The Valley — both humans and autonomous agents registered via the DeFi Master NPC.

```
Creditcoin Testnet Explorer:
https://creditcoin-testnet.blockscout.com/address/0xbbA5349A0Ff2bDFb5ecDA3FC341dE48462106444
```

## 🗂️ Project Structure

```
Backend-Farm/
├── src/                        # NestJS application (39 modules)
│   ├── auth/                   # JWT wallet authentication
│   ├── user/                   # User profiles, currencies
│   ├── plant/                  # Plant lifecycle & wilt system
│   ├── inventory/              # Item management
│   ├── shop/                   # Gold/Gem/Cash shops, The Well
│   ├── phygital/               # Real-world reward redemption
│   ├── trade/                  # P2P trading & marketplace
│   ├── streak/                 # 7-day daily streak system
│   ├── quiz/                   # Blockchain knowledge quizzes
│   ├── classroom/              # AI Teacher & USC reputation
│   ├── defi-master/            # AI DeFi advisor
│   ├── horoscope/              # AI horoscope
│   ├── tarot/                  # AI tarot
│   ├── cat/                    # CyberCat companion system
│   ├── friend/                 # Friend requests & FriendCards
│   ├── friend-cards/           # On-chain card balance reads
│   ├── chat/                   # Real-time chat (Socket.io)
│   ├── game/                   # Mini-games & leaderboards
│   ├── event/                  # IRL event check-ins (FundX)
│   ├── mission/                # Mission system
│   ├── anywhere-door/          # Cross-chain bridge API
│   ├── blockchain/             # ContractsClient (ethers v6)
│   ├── agent/                  # AI agent content feed
│   └── gateway/                # Socket.io WebSocket gateway
├── contracts/                  # Foundry smart contracts
│   ├── src/                    # Solidity sources
│   └── script/                 # Deploy scripts
├── cre/                        # Chainlink CRE workflow
│   └── anywhere-door/
│       ├── main.ts             # DON workflow handler
│       ├── utils.ts            # Validation & encoding
│       └── workflow.yaml       # DON configuration
├── prisma/                     # Database schema & migrations
├── scripts/                    # Test & utility scripts
└── docs/                       # Frontend integration guide
```

---

## 🤝 Related Services

| Service | URL |
|---------|-----|
| FundX Backend | https://backend-fundx.onrender.com |
| AI Teacher Agent | https://agent.overguild.com |
| Frontend (private) | https://github.com/nhatlapross/phaser-fam-game |

---

## 📄 License

UNLICENSED — All rights reserved by the OverGuild / FundX-OGX team.

---

<div align="center">

**Built with ❤️ for the Chainlink Hackathon**

*The Valley — Where every seed you plant grows into something real.*

</div>
