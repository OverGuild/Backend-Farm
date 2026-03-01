// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/// @title SkillMarketplace — Paywall for advanced mentor content
contract SkillMarketplace is Ownable {
    mapping(uint256 => uint256) public skillPrice;
    mapping(address => mapping(uint256 => bool)) private _owned;

    event SkillListed(uint256 indexed skillId, uint256 priceWei);
    event SkillPurchased(address indexed buyer, uint256 indexed skillId, uint256 pricePaid);

    constructor() Ownable(msg.sender) {}

    function listSkill(uint256 skillId, uint256 priceWei) external onlyOwner {
        skillPrice[skillId] = priceWei;
        emit SkillListed(skillId, priceWei);
    }

    function buySkill(uint256 skillId) external payable {
        uint256 price = skillPrice[skillId];
        require(price > 0, "Skill not listed");
        require(msg.value >= price, "Insufficient payment");
        require(!_owned[msg.sender][skillId], "Already purchased");

        _owned[msg.sender][skillId] = true;

        // Refund excess ETH
        if (msg.value > price) {
            payable(msg.sender).transfer(msg.value - price);
        }

        emit SkillPurchased(msg.sender, skillId, price);
    }

    function hasSkill(address user, uint256 skillId) external view returns (bool) {
        return _owned[user][skillId];
    }

    function withdraw() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }
}
