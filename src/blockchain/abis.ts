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
  "event FriendCardMinted(address indexed to1, address indexed to2, uint256 cardId)",
] as const;
