// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/FriendCards.sol";

contract FriendCardsTest is Test {
    FriendCards cards;
    address owner = address(1);
    address alice = address(2);
    address bob   = address(3);

    function setUp() public {
        vm.prank(owner);
        cards = new FriendCards();
    }

    function test_MintFriendCard() public {
        vm.prank(owner);
        cards.mintFriendCard(alice, bob, 1); // ORIGIN_CAT

        assertEq(cards.balanceOf(alice, 1), 1);
        assertEq(cards.balanceOf(bob,   1), 1);
    }

    function test_HasCard() public {
        vm.prank(owner);
        cards.mintFriendCard(alice, bob, 3); // SCHOLAR_CAT

        assertTrue(cards.hasCard(alice, 3));
        assertFalse(cards.hasCard(alice, 5)); // NINJA_CAT
    }

    function test_Soulbound_RevertOnTransfer() public {
        vm.prank(owner);
        cards.mintFriendCard(alice, bob, 1); // ORIGIN_CAT

        vm.prank(alice);
        vm.expectRevert("FriendCards: soulbound");
        cards.safeTransferFrom(alice, bob, 1, 1, "");
    }

    function test_OnlyOwner_CanMint() public {
        vm.prank(alice);
        vm.expectRevert();
        cards.mintFriendCard(alice, bob, 1); // ORIGIN_CAT
    }
}
