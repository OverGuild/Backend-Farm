// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/FriendCards.sol";
import "../src/CyberCatEngine.sol";
import "../src/SkillMarketplace.sol";
import "../src/QuestPaymaster.sol";
import "../src/CyberCatReputationUSC.sol";

contract Deploy is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");
        address backendAddress = vm.envAddress("BACKEND_ADDRESS");

        vm.startBroadcast(deployerKey);

        FriendCards friendCards = new FriendCards();
        console.log("FriendCards:       ", address(friendCards));

        CyberCatEngine engine = new CyberCatEngine(address(friendCards));
        console.log("CyberCatEngine:    ", address(engine));

        SkillMarketplace marketplace = new SkillMarketplace();
        console.log("SkillMarketplace:  ", address(marketplace));

        QuestPaymaster paymaster = new QuestPaymaster();
        console.log("QuestPaymaster:    ", address(paymaster));

        CyberCatReputationUSC usc = new CyberCatReputationUSC();
        console.log("CyberCatReputationUSC:", address(usc));

        // Grant BACKEND_ROLE on engine and paymaster to the backend signer
        engine.grantRole(engine.BACKEND_ROLE(), backendAddress);
        paymaster.grantRole(paymaster.BACKEND_ROLE(), backendAddress);

        // Transfer FriendCards ownership to backend address (NestJS signer calls mintFriendCard)
        friendCards.transferOwnership(backendAddress);

        vm.stopBroadcast();
    }
}
