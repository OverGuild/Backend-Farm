export const CYBERCAT_ENGINE_ABI = [
  "function recordQuestCompletion(address user, bytes32 txHash) external",
  "function getUserLevel(address user) external view returns (uint256)",
  "function xp(address user) external view returns (uint256)",
  "event QuestCompleted(address indexed user, bytes32 txHash, uint256 xpAwarded)",
  "event LevelUp(address indexed user, uint256 newLevel)",
] as const;

export const FRIEND_CARDS_ABI = [
  "function mintFriendCard(address to1, address to2, uint256 cardId) external",
  "function hasCard(address user, uint256 cardId) external view returns (bool)",
  "function mintCat(uint256 catType) external",
  "function hasClaimed(address user) external view returns (bool)",
  "function getCatType(address user) external view returns (uint256)",
  "function getCardBalances(address user) external view returns (uint256[7])",
  "event FriendCardMinted(address indexed to1, address indexed to2, uint256 cardId)",
  "event CatMinted(address indexed user, uint256 catType)",
] as const;

export const ANYWHERE_DOOR_RECEIVER_ABI = [
  "function getLatestReport(address user) external view returns (tuple(address userAddress, uint256 sourceChain, uint256 destChain, address token, uint256 amount, string bridgeProvider, uint256 estimatedOutput, bytes txData, address txTo, uint256 timestamp))",
  "event BridgeReportReceived(address indexed userAddress, uint256 sourceChain, uint256 destChain, string bridgeProvider, uint256 estimatedOutput)",
] as const;

export const REPUTATION_USC_ABI = [
  "function getScore(address user) external view returns (uint256)",
  "function getReputation(address user) external view returns (tuple(uint256 totalVolume, uint256 liquidityProvided, uint256 borrowsPaid, uint256 nftsOwned, uint256 nftsSold, uint256 nftFloorValue, uint256 totalStaked, uint256 stakingDuration, uint256 reputationScore))",
] as const;
