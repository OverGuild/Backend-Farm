// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title AnywhereDoorReceiver
 * @notice Receives CRE workflow reports containing cross-chain bridge instructions.
 * @dev Only accepts reports from the authorized Chainlink CRE forwarder.
 */
contract AnywhereDoorReceiver {
    // ─── Types ───────────────────────────────────────────────────────

    struct BridgeReport {
        address userAddress;
        uint256 sourceChain;
        uint256 destChain;
        address token;
        uint256 amount;
        string bridgeProvider;
        uint256 estimatedOutput;
        bytes txData;
        address txTo;
        uint256 timestamp;
    }

    // ─── State ───────────────────────────────────────────────────────

    address public immutable creForwarder;
    mapping(address => BridgeReport) public latestReports;

    // ─── Events ──────────────────────────────────────────────────────

    event BridgeReportReceived(
        address indexed userAddress,
        uint256 sourceChain,
        uint256 destChain,
        string bridgeProvider,
        uint256 estimatedOutput
    );

    // ─── Errors ──────────────────────────────────────────────────────

    error UnauthorizedForwarder(address caller);

    // ─── Constructor ─────────────────────────────────────────────────

    constructor(address _creForwarder) {
        creForwarder = _creForwarder;
    }

    // ─── External ────────────────────────────────────────────────────

    /**
     * @notice Receives a CRE report with bridge route data.
     * @param report ABI-encoded BridgeReport struct from the CRE workflow.
     */
    function onReport(bytes calldata report) external {
        if (msg.sender != creForwarder) {
            revert UnauthorizedForwarder(msg.sender);
        }

        (
            address userAddress,
            uint256 sourceChain,
            uint256 destChain,
            address token,
            uint256 amount,
            string memory bridgeProvider,
            uint256 estimatedOutput,
            bytes memory txData,
            address txTo
        ) = abi.decode(
                report,
                (address, uint256, uint256, address, uint256, string, uint256, bytes, address)
            );

        latestReports[userAddress] = BridgeReport({
            userAddress: userAddress,
            sourceChain: sourceChain,
            destChain: destChain,
            token: token,
            amount: amount,
            bridgeProvider: bridgeProvider,
            estimatedOutput: estimatedOutput,
            txData: txData,
            txTo: txTo,
            timestamp: block.timestamp
        });

        emit BridgeReportReceived(
            userAddress,
            sourceChain,
            destChain,
            bridgeProvider,
            estimatedOutput
        );
    }

    // ─── Views ───────────────────────────────────────────────────────

    /**
     * @notice Returns the latest bridge report for a given user.
     * @param user The user's wallet address.
     * @return The latest BridgeReport struct.
     */
    function getLatestReport(address user) external view returns (BridgeReport memory) {
        return latestReports[user];
    }
}
