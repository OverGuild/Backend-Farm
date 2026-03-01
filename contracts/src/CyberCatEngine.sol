// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "./FriendCards.sol";

/// @title CyberCatEngine — XP tracking and quest recording
contract CyberCatEngine is AccessControl {
    bytes32 public constant BACKEND_ROLE = keccak256("BACKEND_ROLE");

    uint256 public constant XP_PER_QUEST = 100;

    FriendCards public immutable friendCards;
    mapping(address => uint256) public xp;

    event QuestCompleted(address indexed user, bytes32 txHash, uint256 xpAwarded);
    event LevelUp(address indexed user, uint256 newLevel);

    constructor(address _friendCards) {
        friendCards = FriendCards(_friendCards);
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    /// @notice Record a quest completion; awards XP and emits events
    function recordQuestCompletion(address user, bytes32 txHash) external onlyRole(BACKEND_ROLE) {
        uint256 prevLevel = getUserLevel(user);
        xp[user] += XP_PER_QUEST;
        emit QuestCompleted(user, txHash, XP_PER_QUEST);

        uint256 newLevel = getUserLevel(user);
        if (newLevel > prevLevel) {
            emit LevelUp(user, newLevel);
        }
    }

    /// @notice Level = floor(sqrt(xp / 100))
    function getUserLevel(address user) public view returns (uint256) {
        return _sqrt(xp[user] / 100);
    }

    function _sqrt(uint256 x) internal pure returns (uint256 y) {
        if (x == 0) return 0;
        uint256 z = (x + 1) / 2;
        y = x;
        while (z < y) {
            y = z;
            z = (x / z + z) / 2;
        }
    }
}
