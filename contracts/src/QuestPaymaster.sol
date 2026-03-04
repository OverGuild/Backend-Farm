// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/// @title QuestPaymaster — ETH pool sponsors gas for learners
contract QuestPaymaster is AccessControl {
    bytes32 public constant BACKEND_ROLE = keccak256("BACKEND_ROLE");

    uint256 public constant DAILY_BUDGET = 0.01 ether;

    mapping(address => uint256) public dailySpent;
    mapping(address => uint256) public lastResetDay;

    event Deposited(address indexed from, uint256 amount);
    event GasSponsored(address indexed user, uint256 amount);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    function deposit() external payable {
        emit Deposited(msg.sender, msg.value);
    }

    /// @notice Send gas ETH to a learner; enforces daily budget per user
    function sponsorUser(address user, uint256 amount) external onlyRole(BACKEND_ROLE) {
        uint256 today = block.timestamp / 1 days;
        if (lastResetDay[user] < today) {
            dailySpent[user] = 0;
            lastResetDay[user] = today;
        }

        require(dailySpent[user] + amount <= DAILY_BUDGET, "Daily budget exceeded");
        require(address(this).balance >= amount, "Insufficient pool balance");

        dailySpent[user] += amount;
        payable(user).transfer(amount);
        emit GasSponsored(user, amount);
    }

    function withdraw() external onlyRole(DEFAULT_ADMIN_ROLE) {
        payable(msg.sender).transfer(address(this).balance);
    }

    receive() external payable {
        emit Deposited(msg.sender, msg.value);
    }
}
