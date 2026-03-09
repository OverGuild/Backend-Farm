# Product Knowledge Base: The Valley (OverGuild)

## 🌿 Core Vision
**The Valley** (OverGuild) is a Web3 Social GameFi ecosystem where users grow virtual plants, learn DeFi/blockchain concepts, earn on-chain reputation, and bridge assets seamlessly. It targets the Chainlink hackathon and integrates AI mentors to guide players.

## 🌉 Cross-Chain Architecture
The ecosystem spans two main chains:
1. **Arbitrum Sepolia:** Handles cross-chain bridging via Chainlink CRE (Anywhere Door Workflow) and standard GameFi elements.
2. **Creditcoin Testnet:** The "Academy" chain where on-chain identity (ERC-8004 CyberCats) and USC (Universal Score Contract) reputation are stored.

### Anywhere Door (Chainlink CRE)
A flagship feature for cross-chain asset bridging. Instead of trusting a single dApp, users request a bridge path via the API.
- Reaches out to Li.Fi API to query optimal routes.
- **DON Consensus:** Chainlink's Decentralized Oracle Network validates the quote (ensuring low slippage <3% and low gas <$50).
- If valid, the DON cryptographically signs a report -> sent to `AnywhereDoorReceiver.sol` on Arbitrum Sepolia.

## 🎓 The Academy (Classroom & DefiMaster)
The Valley incorporates a learning layer (EdTech met GameFi):
- **Classroom AI (Gemini):** Users chat with an AI Teacher/Mentor. Access to advanced mentoring is gated by the player's USC reputation score. Daily quests (farming, social) grant XP.
- **Blockchain Quizzes:** Admin-configured knowledge tests. A perfect score yields an exclusive Soulbound Badge NFT.
- **DeFi Master NPC:** An AI advisor powered by Perplexity & Gemini. Answers any DeFi question (Looping, Yield Farming, Perp DEX) for an in-game cost of 30 Gold.
- **ERC-8004 AI Agent Registration:** The DeFi Master is the portal to register AI Agents on-chain via the ERC-8004 standard, assigning them a CyberCat identity.

## 🐈 CyberCat Identity (ERC-8004 & FriendCards)
Each wallet can claim exactly 1 of 7 "CyberCat" archetypes (Origin, Mystic, Scholar, Time, Ninja, Scout, Builder).
- **FriendCards.sol:** A Soulbound ERC-1155 tracking both CyberCats and Friendship connections. Accepting a friend request auto-mints a non-transferable FriendCard representing the social bond.
- CyberCats gain levels via `CyberCatEngine.sol` whenever the user completes on-chain quests or earns XP.

## 🏅 USC Reputation System
- Deployed natively on **Creditcoin Testnet** (`CyberCatReputationUSC.sol`).
- Scores range from 0 to 1000, representing real on-chain activity (DeFi swaps, NFT trades, staking).
- Uses Creditcoin's native Merkle verifier (`INativeQueryVerifier`) to validate activity proofs, ensuring the score cannot be spoofed.
- API requests fetch this score on the fly to grant the user permissions (e.g. AI Mentor access).

## 🌱 GameFi & Economy
- **Plant Lifecycle:** SEED -> SPROUT -> BLOOM -> FRUIT.
- **Social Watering:** Plants need water every 72 hours (wilt mechanics). Watering is social; any player can water another's plant.
- **Economy:** Gold (soft currency), Gem (premium), Ruby. Harvests yield fruits that can be traded P2P or listed on the Marketplace.
- **Phygital Rewards:** Users can redeem in-game currencies for real-world items like iPhone, Razer headsets, or physical gold.
- **Streaks & Missions:** 7-day cyclical streaks and daily missions encourage retention.

## 🤖 Agent Roles & Content
Through the `AgentModule` (`src/agent/agent.service.ts`), the system ingests external AI analysis/news. The agent's focus should be advising on, automating, and participating in the GameFi and DeFi looping mechanics present in The Valley.
