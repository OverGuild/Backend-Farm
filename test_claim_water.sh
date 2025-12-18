#!/bin/bash

# Configuration
API_URL="http://localhost:3000"
WALLET_ADDRESS="0xe0239a820077c34b2628285e6e182e5ed15303fd"

echo "=== Water Claim API Test Script ==="
echo "Target: $API_URL"
echo "Wallet: $WALLET_ADDRESS"
echo ""

# 1. Login to get Access Token
echo "[1] Logging in..."
LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"walletAddress\":\"$WALLET_ADDRESS\"}")

# Extract Access Token (simple extraction for portability)
# Assumes structure {"accessToken":"...", ...}
ACCESS_TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"accessToken":"[^"]*' | cut -d'"' -f4)

if [ -z "$ACCESS_TOKEN" ]; then
  echo "Error: Failed to login. Response:"
  echo "$LOGIN_RESPONSE"
  exit 1
fi

echo "Login successful. Token acquired."
# Truncate token for display
echo "Token: ${ACCESS_TOKEN:0:10}..."
echo ""

# 2. Get Water Status (Initial)
echo "[2] Getting Water Status (Pre-claim)..."
STATUS_RESPONSE=$(curl -s -X GET "$API_URL/shop/water/status" \
  -H "Authorization: Bearer $ACCESS_TOKEN")

echo "Response:"
echo "$STATUS_RESPONSE"
echo ""

# 3. Claim Free Water
echo "[3] Claiming Free Water..."
CLAIM_RESPONSE=$(curl -s -X POST "$API_URL/shop/water/free" \
  -H "Authorization: Bearer $ACCESS_TOKEN")

echo "Response:"
echo "$CLAIM_RESPONSE"
echo ""

# 4. Get Water Status (Post-claim)
echo "[4] Getting Water Status (Post-claim)..."
FINAL_STATUS_RESPONSE=$(curl -s -X GET "$API_URL/shop/water/status" \
  -H "Authorization: Bearer $ACCESS_TOKEN")

echo "Response:"
echo "$FINAL_STATUS_RESPONSE"
echo ""

echo "=== Test Completed ==="
