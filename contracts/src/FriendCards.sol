// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";

/// @title FriendCards — Soulbound ERC-1155 NFTs (7 editions)
contract FriendCards is ERC1155 {
    uint256 public constant ORIGIN_CAT  = 1;
    uint256 public constant MYSTIC_CAT  = 2;
    uint256 public constant SCHOLAR_CAT = 3;
    uint256 public constant TIME_CAT    = 4;
    uint256 public constant NINJA_CAT   = 5;
    uint256 public constant SCOUT_CAT   = 6;
    uint256 public constant BUILDER_CAT = 7;

    mapping(address => bool) public hasClaimed;

    event FriendCardMinted(address indexed to1, address indexed to2, uint256 cardId);
    event CatMinted(address indexed user, uint256 catType);

    constructor() ERC1155("") {}

    /// @notice Mint a FriendCard to both parties when a guild invite is accepted
    function mintFriendCard(address to1, address to2, uint256 cardId) external {
        _mint(to1, cardId, 1, "");
        _mint(to2, cardId, 1, "");
        emit FriendCardMinted(to1, to2, cardId);
    }

    /// @notice Permissionless one-time cat claim (user self-mints their companion)
    function mintCat(uint256 catType) external {
        require(catType >= 1 && catType <= 7, "FriendCards: invalid cat type");
        require(!hasClaimed[msg.sender], "FriendCards: already claimed");
        hasClaimed[msg.sender] = true;
        _mint(msg.sender, catType, 1, "");
        emit CatMinted(msg.sender, catType);
    }

    function hasCard(address user, uint256 cardId) external view returns (bool) {
        return balanceOf(user, cardId) > 0;
    }

    /// @notice Returns the cat type (1-7) this user has claimed, or 0 if none
    function getCatType(address user) external view returns (uint256) {
        for (uint256 i = 1; i <= 7; i++) {
            if (balanceOf(user, i) > 0) return i;
        }
        return 0;
    }

    /// @notice Returns balances for all 7 card types for a given user
    function getCardBalances(address user) external view returns (uint256[7] memory) {
        uint256[7] memory balances;
        for (uint256 i = 0; i < 7; i++) {
            balances[i] = balanceOf(user, i + 1);
        }
        return balances;
    }

    /// @dev Soulbound: block all transfers; allow mint (from == 0) and burn (to == 0)
    function _update(
        address from,
        address to,
        uint256[] memory ids,
        uint256[] memory values
    ) internal override {
        require(from == address(0) || to == address(0), "FriendCards: soulbound");
        super._update(from, to, ids, values);
    }
}
