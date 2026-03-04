#!/usr/bin/env bash
set -euo pipefail

# Load env from contracts/.env if present
[ -f "$(dirname "$0")/../.env" ] && source "$(dirname "$0")/../.env"

# No block explorer verification — Creditcoin testnet lacks Etherscan-compatible verifier
forge script script/Deploy.s.sol \
  --rpc-url https://rpc.cc3-testnet.creditcoin.network \
  --chain-id 102031 \
  --broadcast \
  --skip-simulation
