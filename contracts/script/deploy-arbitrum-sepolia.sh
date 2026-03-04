#!/usr/bin/env bash
set -euo pipefail

# Load env from contracts/.env if present
[ -f "$(dirname "$0")/../.env" ] && source "$(dirname "$0")/../.env"

forge script script/Deploy.s.sol \
  --rpc-url https://sepolia-rollup.arbitrum.io/rpc \
  --chain-id 421614 \
  --broadcast --verify \
  --etherscan-api-key "${ARBISCAN_API_KEY}"
