// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/MockUSDC.sol";

contract DeployMockUSDC is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");
        address deployerAddress = vm.envAddress("BACKEND_ADDRESS");

        vm.startBroadcast(deployerKey);

        MockUSDC mockUSDC = new MockUSDC();
        console.log("MockUSDC Deployed at: ", address(mockUSDC));

        // Mint 1000 USDC (6 decimals or 18 decimals? Mock is 18 decimals by default in OZ)
        // 1000 * 10**18
        mockUSDC.mint(deployerAddress, 1000 * 10**18);
        console.log("Minted 1000 MockUSDC to: ", deployerAddress);

        vm.stopBroadcast();
    }
}
