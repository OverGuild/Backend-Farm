// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface INativeQueryVerifier {
    struct MerkleProofEntry {
        bytes32 digest;
        bool isLeft;
    }

    function verifyMerkleProof(
        bytes32 merkleRoot,
        MerkleProofEntry[] calldata siblings,
        bytes32 lowerEndpointDigest
    ) external view returns (bool);
}

contract CyberCatReputationUSC {
    address public constant VERIFIER = 0x0000000000000000000000000000000000000FD2;

    struct ReputationProfile {
        uint256 totalVolume;         // DeFi swap volume in USD (scaled 1e18)
        uint256 liquidityProvided;   // LP positions in USD (scaled 1e18)
        uint256 borrowsPaid;         // Loan repayments count
        uint256 nftsOwned;           // NFTs currently held
        uint256 nftsSold;            // NFTs sold/transferred
        uint256 nftFloorValue;       // Floor value of held NFTs in ETH (scaled 1e18)
        uint256 totalStaked;         // Total staked in USD (scaled 1e18)
        uint256 stakingDuration;     // Cumulative staking weeks
        uint256 reputationScore;     // 0–1000
    }

    mapping(address => ReputationProfile) public profiles;
    mapping(bytes32 => bool) public processedEvents;

    event ReputationUpdated(address indexed user, uint256 score);

    function updateReputationFromEvent(
        uint64 chainKey,
        uint64 blockHeight,
        bytes calldata encodedTransaction,
        bytes32 merkleRoot,
        INativeQueryVerifier.MerkleProofEntry[] calldata siblings,
        bytes32 lowerEndpointDigest,
        bytes32[] calldata continuityRoots,
        string calldata eventType
    ) external {
        // Replay protection
        bytes32 txKey = keccak256(abi.encodePacked(chainKey, blockHeight, encodedTransaction));
        require(!processedEvents[txKey], "Event already processed");

        // Verify Merkle proof via native Creditcoin verifier
        INativeQueryVerifier verifier = INativeQueryVerifier(VERIFIER);
        require(
            verifier.verifyMerkleProof(merkleRoot, siblings, lowerEndpointDigest),
            "Invalid Merkle proof"
        );

        processedEvents[txKey] = true;

        // Decode the caller from encoded transaction (first 20 bytes = user address)
        require(encodedTransaction.length >= 20, "Invalid tx encoding");
        address user;
        assembly {
            user := shr(96, calldataload(encodedTransaction.offset))
        }

        ReputationProfile storage p = profiles[user];

        // Update profile fields based on eventType
        bytes32 eventHash = keccak256(bytes(eventType));
        if (eventHash == keccak256("SWAP")) {
            // Decode uint256 volume from last 32 bytes of encodedTransaction
            if (encodedTransaction.length >= 52) {
                uint256 vol;
                assembly {
                    vol := calldataload(add(encodedTransaction.offset, 20))
                }
                p.totalVolume += vol;
            }
        } else if (eventHash == keccak256("LP_ADD")) {
            if (encodedTransaction.length >= 52) {
                uint256 lp;
                assembly {
                    lp := calldataload(add(encodedTransaction.offset, 20))
                }
                p.liquidityProvided += lp;
            }
        } else if (eventHash == keccak256("LOAN_REPAY")) {
            p.borrowsPaid += 1;
        } else if (eventHash == keccak256("NFT_BUY")) {
            if (encodedTransaction.length >= 52) {
                uint256 floor;
                assembly {
                    floor := calldataload(add(encodedTransaction.offset, 20))
                }
                p.nftsOwned += 1;
                p.nftFloorValue += floor;
            }
        } else if (eventHash == keccak256("NFT_SELL")) {
            if (p.nftsOwned > 0) p.nftsOwned -= 1;
            p.nftsSold += 1;
        } else if (eventHash == keccak256("STAKE")) {
            if (encodedTransaction.length >= 84) {
                uint256 amount;
                uint256 weeks_;
                assembly {
                    amount := calldataload(add(encodedTransaction.offset, 20))
                    weeks_ := calldataload(add(encodedTransaction.offset, 52))
                }
                p.totalStaked += amount;
                p.stakingDuration += weeks_;
            }
        }

        // Recompute score
        p.reputationScore = _computeScore(p);

        emit ReputationUpdated(user, p.reputationScore);
    }

    function _computeScore(ReputationProfile storage p) internal view returns (uint256) {
        uint256 score;

        // DeFi component (max 400)
        uint256 defi;
        defi += p.totalVolume / 1e20;            // +1 per 100 USD volume
        defi += p.liquidityProvided / 1e19;      // +1 per 10 USD LP
        defi += p.borrowsPaid * 10;              // +10 per repayment
        if (defi > 400) defi = 400;
        score += defi;

        // NFT component (max 300)
        uint256 nft;
        nft += p.nftsOwned * 5;
        nft += p.nftsSold * 10;
        nft += p.nftFloorValue / 1e18;           // +1 per ETH floor value
        if (nft > 300) nft = 300;
        score += nft;

        // Staking component (max 300)
        uint256 staking;
        staking += p.totalStaked / 1e19;         // +1 per 10 USD staked
        staking += p.stakingDuration;            // +1 per week
        if (staking > 300) staking = 300;
        score += staking;

        if (score > 1000) score = 1000;
        return score;
    }

    function getReputation(address user) external view returns (ReputationProfile memory) {
        return profiles[user];
    }

    function getScore(address user) external view returns (uint256) {
        return profiles[user].reputationScore;
    }
}
