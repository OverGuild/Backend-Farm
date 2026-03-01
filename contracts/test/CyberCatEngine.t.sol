// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/FriendCards.sol";
import "../src/CyberCatEngine.sol";

contract CyberCatEngineTest is Test {
    FriendCards cards;
    CyberCatEngine engine;
    address owner   = address(1);
    address backend = address(2);
    address alice   = address(3);

    function setUp() public {
        vm.startPrank(owner);
        cards  = new FriendCards();
        engine = new CyberCatEngine(address(cards));
        engine.grantRole(engine.BACKEND_ROLE(), backend);
        vm.stopPrank();
    }

    function test_RecordQuestCompletion_AddsXP() public {
        vm.prank(backend);
        engine.recordQuestCompletion(alice, keccak256("tx1"));

        assertEq(engine.xp(alice), 100);
    }

    function test_GetUserLevel_Zero_WhenNoXP() public view {
        assertEq(engine.getUserLevel(alice), 0);
    }

    function test_GetUserLevel_AfterXP() public {
        vm.startPrank(backend);
        // 100 quests = 10 000 XP → sqrt(10000/100) = sqrt(100) = 10
        for (uint256 i = 0; i < 100; i++) {
            engine.recordQuestCompletion(alice, keccak256(abi.encode(i)));
        }
        vm.stopPrank();

        assertEq(engine.getUserLevel(alice), 10);
    }

    function test_LevelUp_EventEmitted() public {
        // 1 quest → level still 0; need sqrt(100/100)=1 → 1 quest
        vm.prank(backend);
        vm.expectEmit(true, false, false, true);
        emit CyberCatEngine.LevelUp(alice, 1);
        engine.recordQuestCompletion(alice, keccak256("tx"));
    }

    function test_OnlyBackend_CanRecord() public {
        vm.prank(alice);
        vm.expectRevert();
        engine.recordQuestCompletion(alice, keccak256("tx"));
    }
}
