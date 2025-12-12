#!/bin/bash

# Configuration
API_URL="http://localhost:3000"
WALLET_ADDRESS="0xe0239a820077c34b2628285e6e182e5ed15303fd"
ITEM_KEY="FISH_FOOD" # Using a cheap item for testing

echo "---------------------------------------------------"
echo "Testing API: Login and Shop Purchase"
echo "---------------------------------------------------"

# 1. Login
echo ">> Step 1: Logging in with wallet $WALLET_ADDRESS..."
LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"walletAddress\": \"$WALLET_ADDRESS\"}")

# Check if login was successful
if [[ $LOGIN_RESPONSE != *"accessToken"* ]]; then
  echo "Error: Login failed."
  echo "Response: $LOGIN_RESPONSE"
  exit 1
fi

# Extract Access Token (using sed to avoid dependency on jq)
TOKEN=$(echo $LOGIN_RESPONSE | sed -n 's/.*"accessToken":"\([^"]*\)".*/\1/p')

echo "Login Successful!"
echo "Access Token: $TOKEN" 
echo ""

# 2. Buy Item
echo ">> Step 2: Buying item '$ITEM_KEY' with Gold..."
BUY_RESPONSE=$(curl -s -X POST "$API_URL/shop/gold/purchase" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"itemKey\": \"$ITEM_KEY\"}")

echo "Response: $BUY_RESPONSE"
echo ""
echo "---------------------------------------------------"
echo "Test Completed."
