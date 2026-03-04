// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/SkillMarketplace.sol";

contract SkillMarketplaceTest is Test {
    SkillMarketplace market;
    address owner = address(0x100);
    address buyer = address(0x101);

    function setUp() public {
        vm.prank(owner);
        market = new SkillMarketplace();
        vm.deal(buyer, 1 ether);
    }

    function test_ListSkill() public {
        vm.prank(owner);
        market.listSkill(1, 0.05 ether);

        assertEq(market.skillPrice(1), 0.05 ether);
    }

    function test_BuySkill() public {
        vm.prank(owner);
        market.listSkill(1, 0.05 ether);

        vm.prank(buyer);
        market.buySkill{value: 0.05 ether}(1);

        assertTrue(market.hasSkill(buyer, 1));
    }

    function test_BuySkill_RefundsExcess() public {
        vm.prank(owner);
        market.listSkill(1, 0.05 ether);

        uint256 before = buyer.balance;
        vm.prank(buyer);
        market.buySkill{value: 0.1 ether}(1);

        assertEq(buyer.balance, before - 0.05 ether);
    }

    function test_BuySkill_Revert_NotListed() public {
        vm.prank(buyer);
        vm.expectRevert("Skill not listed");
        market.buySkill{value: 0.1 ether}(99);
    }

    function test_BuySkill_Revert_AlreadyOwned() public {
        vm.prank(owner);
        market.listSkill(1, 0.05 ether);

        vm.startPrank(buyer);
        market.buySkill{value: 0.05 ether}(1);
        vm.expectRevert("Already purchased");
        market.buySkill{value: 0.05 ether}(1);
        vm.stopPrank();
    }

    function test_Withdraw_SendsETHToOwner() public {
        vm.prank(owner);
        market.listSkill(1, 0.05 ether);

        vm.prank(buyer);
        market.buySkill{value: 0.05 ether}(1);

        uint256 before = owner.balance;
        vm.prank(owner);
        market.withdraw();

        assertEq(owner.balance, before + 0.05 ether);
    }

    function test_OnlyOwner_CanList() public {
        vm.prank(buyer);
        vm.expectRevert();
        market.listSkill(1, 0.05 ether);
    }
}
