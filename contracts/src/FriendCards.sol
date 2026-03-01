// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title FriendCards — Soulbound ERC-1155 NFTs (7 editions)
contract FriendCards is ERC1155, Ownable {
    uint256 public constant ORIGIN_CAT  = 1;
    uint256 public constant MYSTIC_CAT  = 2;
    uint256 public constant SCHOLAR_CAT = 3;
    uint256 public constant TIME_CAT    = 4;
    uint256 public constant NINJA_CAT   = 5;
    uint256 public constant SCOUT_CAT   = 6;
    uint256 public constant BUILDER_CAT = 7;

    event FriendCardMinted(address indexed to1, address indexed to2, uint256 cardId);

    constructor() ERC1155("") Ownable(msg.sender) {}

    /// @notice Mint a FriendCard to both parties when a guild invite is accepted
    function mintFriendCard(address to1, address to2, uint256 cardId) external onlyOwner {
        _mint(to1, cardId, 1, "");
        _mint(to2, cardId, 1, "");
        emit FriendCardMinted(to1, to2, cardId);
    }

    function hasCard(address user, uint256 cardId) external view returns (bool) {
        return balanceOf(user, cardId) > 0;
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
